const oracledb = require('oracledb');
const loadEnvFile = require('./utils/envUtil');

const envVariables = loadEnvFile('./.env'); 

// Database configuration setup. Ensure your .env file has the required database credentials.
const dbConfig = {
    user: envVariables.ORACLE_USER,
    password: envVariables.ORACLE_PASS,
    connectString: `${envVariables.ORACLE_HOST}:${envVariables.ORACLE_PORT}/${envVariables.ORACLE_DBNAME}`,
    poolMin: 1,
    poolMax: 3,
    poolIncrement: 1,
    poolTimeout: 60
};

// initialize connection pool
async function initializeConnectionPool() {
    try {
        await oracledb.createPool(dbConfig);
        console.log('Connection pool started');
    } catch (err) {
        console.error('Initialization error: ' + err.message);
    }
}

async function closePoolAndExit() {
    console.log('\nTerminating');
    try {
        await oracledb.getPool().close(10); // 10 seconds grace period for connections to finish
        console.log('Pool closed');
        process.exit(0);
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
}

initializeConnectionPool();

process
    .once('SIGTERM', closePoolAndExit)
    .once('SIGINT', closePoolAndExit);


// ----------------------------------------------------------
// Wrapper to manage OracleDB actions, simplifying connection handling.
async function withOracleDB(action) {
    let connection;
    try {
        connection = await oracledb.getConnection(); // Gets a connection from the default pool 
        return await action(connection);
    } catch (err) {
        console.error(err);
        throw err;
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (err) {
                console.error(err);
            }
        }
    }
}


// ----------------------------------------------------------
// Core functions for database operations
// Modify these functions, especially the SQL queries, based on your project's requirements and design.
async function testOracleConnection() {
    return await withOracleDB(async (connection) => {
        return true;
    }).catch(() => {
        return false;
    });
}

// Query 2: Update AppUser with optional updates
async function updateAppUser(userID, username, email, address) {
    return await withOracleDB(async (connection) => {

        // 1. Check if user exists
        const checkUser = await connection.execute(
            `SELECT username, email, address 
             FROM AppUser 
             WHERE userID = :userID`,
            { userID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (checkUser.rows.length === 0) {
            return { success: false, reason: "NO_SUCH_USER" };
        }

        const old = checkUser.rows[0];

        // 2. Compute new values (blank = keep old value)
        const newUsername = (username && username.trim() !== "") ? username : old.USERNAME;
        const newEmail    = (email && email.trim() !== "") ? email : old.EMAIL;
        const newAddress  = (address && address.trim() !== "") ? address : old.ADDRESS;

        // 3. If email changed, ensure it's unique
        if (newEmail !== old.EMAIL) {
            const emailCheck = await connection.execute(
                `SELECT COUNT(*) AS CNT
                 FROM AppUser
                 WHERE email = :email
                   AND userID <> :userID`,
                { email: newEmail, userID },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            if (emailCheck.rows[0].CNT > 0) {
                return { success: false, reason: "EMAIL_TAKEN" };
            }
        }

        const result = await connection.execute(
            `UPDATE AppUser
             SET username = :username,
                 email    = :email,
                 address  = :address
             WHERE userID = :userID`,
            {
                userID,
                username: newUsername,
                email: newEmail,
                address: newAddress
            },
            { autoCommit: true }
        );

        return { success: true };
    });
}

// Query 4: flexible selection on posts with AND/OR conditions
async function searchPosts(payload) {
    return await withOracleDB(async (connection) => {

        const baseSql = `
            SELECT
                p.postID,
                p.status,
                TRUNC(p.dateTime) AS postDate,
                p.userID,
                p.region,
                ot.cardID AS offerCardID,
                af.cardID AS askForCardID
            FROM CreatesPostAndListsIn p
                 JOIN OfferToTradeOn ot ON p.postID = ot.postID
                 JOIN AskFor        af ON p.postID = af.postID
            WHERE 1 = 1
        `;

        const conditions = payload.conditions || [];

        let whereSql = "";
        const binds = {};
        let bindIndex = 0;

        for (let i = 0; i < conditions.length; i++) {
            const cond = conditions[i];
            if (!cond || !cond.attr || !cond.value) continue;

            const connector = (i === 0)
                ? " AND "
                : ` ${ (cond.connector === "OR") ? "OR" : "AND" } `;

            const bindName = `v${bindIndex++}`;
            let expr;

            switch (cond.attr) {
                case "region":
                    expr = `UPPER(p.region) = UPPER(:${bindName})`;
                    break;
                case "status":
                    expr = `UPPER(p.status) = UPPER(:${bindName})`;
                    break;
                case "userID":
                    expr = `p.userID = :${bindName}`;
                    break;
                case "postDate":
                    expr = `TRUNC(p.dateTime) = TO_DATE(:${bindName}, 'YYYY-MM-DD')`;
                    break;
                default:
                    continue;
            }

            binds[bindName] = cond.value;
            whereSql += connector + expr;
        }

        const finalSql = baseSql + whereSql + `
            ORDER BY postDate DESC, p.postID
        `;

        const result = await connection.execute(
            finalSql,
            binds,
            { outFormat: oracledb.OUT_FORMAT_ARRAY }
        );

        return result;
    });
}

// Query 9: Nested Aggregation + GROUP BY
async function nestedAggregationPosts() {
    return await withOracleDB(async (connection) => {
        const sql = `
            SELECT t.region,
                   AVG(t.posts_per_user) AS avg_posts_per_user
            FROM  (
                      SELECT p.region,
                             p.userID,
                             COUNT(*) AS posts_per_user
                      FROM   CreatesPostAndListsIn p
                      GROUP BY p.region, p.userID
                  ) t
            GROUP BY t.region
            HAVING AVG(t.posts_per_user) >
                   (
                       SELECT AVG(inner_t.posts_per_user)
                       FROM   (
                                  SELECT p2.userID,
                                         COUNT(*) AS posts_per_user
                                  FROM   CreatesPostAndListsIn p2
                                  GROUP BY p2.userID
                              ) inner_t
                   )
            ORDER BY avg_posts_per_user DESC
        `;

        const options = { outFormat: oracledb.OUT_FORMAT_ARRAY };
        const result  = await connection.execute(sql, {}, options);
        return result;
    }).catch(() => ({ rows: [] }));
}

// Query 10: Division via MINUS
async function usersWithAllTwiceCards() {
    return await withOracleDB(async (connection) => {
        const sql = `
            SELECT u.userID, u.username
            FROM   AppUser u
            MINUS
            SELECT DISTINCT u2.userID, u2.username
            FROM   AppUser u2
                   CROSS JOIN (
                        SELECT DISTINCT pc.cardID
                        FROM   Photocard       pc
                               JOIN Features        f  ON f.cardID   = pc.cardID
                               JOIN MemberBelongsTo mb ON mb.memberID = f.memberID
                        WHERE  mb.groupName = 'TWICE'
                   ) requiredCards
                   LEFT JOIN HasCollection hc
                          ON hc.userID = u2.userID
                         AND hc.cardID = requiredCards.cardID
            WHERE  hc.cardID IS NULL
        `;

        const options = { outFormat: oracledb.OUT_FORMAT_ARRAY };
        const result  = await connection.execute(sql, {}, options);
        return result;
    }).catch(() => ({ rows: [] }));
}

module.exports = {
    testOracleConnection,
    updateAppUser,
    searchPosts,
    nestedAggregationPosts,     
    usersWithAllTwiceCards   
};