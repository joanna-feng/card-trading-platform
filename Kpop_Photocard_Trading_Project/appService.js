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

async function fetchAppUser() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT * FROM AppUser');
        return result.rows;
    }).catch(() => {
        return [];
    });
}

async function initiateAppUser() {
    return await withOracleDB(async (connection) => {
        try {
            await connection.execute(`DROP TABLE AppUser`);
        } catch(err) {
            console.log('Table might not exist, proceeding to create...');
        }

        const result = await connection.execute(`
            CREATE TABLE AppUser (
                userID NUMBER PRIMARY KEY,
                username VARCHAR2(50),
                email VARCHAR2(100),
                address VARCHAR2(200)
            )
        `);
        return true;
    }).catch(() => {
        return false;
    });
}


// ----------------------------------------------------------
// AppUser related functions
// 1. Insert
async function insertAppUser(userID, username, email, address) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO AppUser(userID, username, email, address) 
             VALUES (:userID, :username, :email, :address)`,
            { userID, username, email, address },
            { autoCommit: true }
        );
        return { 
            success: result.rowsAffected && result.rowsAffected > 0,
            message: "User inserted successfully"
        };
    }).catch((err) => {
        console.error('Insert AppUser error:', err);
        return { 
            success: false, 
            error: err.message || "Failed to insert user" 
        };
    });
}


async function insertHasWishList(userID, cardID, preferenceRanking) {
    return await withOracleDB(async (connection) => {
        try {
            // First, check if UserID exists in AppUser
            const userCheck = await connection.execute(
                'SELECT COUNT(*) as count FROM AppUser WHERE userID = :userID',
                { userID },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            
            // Check if CardID exists in Photocard
            const cardCheck = await connection.execute(
                'SELECT COUNT(*) as count FROM Photocard WHERE cardID = :cardID',
                { cardID },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            
            const userExists = userCheck.rows[0].COUNT > 0;
            const cardExists = cardCheck.rows[0].COUNT > 0;
            
            // Provide specific error messages based on which ID is missing
            if (!userExists && !cardExists) {
                return {
                    success: false,
                    error: "Both UserID and CardID do not exist"
                };
            } else if (!userExists) {
                return {
                    success: false, 
                    error: "UserID does not exist in AppUser"
                };
            } else if (!cardExists) {
                return {
                    success: false,
                    error: "CardID does not exist in Photocard"
                };
            }
            
            // If both IDs exist, proceed with the insertion
            const result = await connection.execute(
                `INSERT INTO HasWishList(userID, cardID, preferenceRanking)
                 VALUES (:userID, :cardID, :prefRank)`,
                { 
                    userID, 
                    cardID, 
                    prefRank: preferenceRanking 
                },
                { autoCommit: true }
            );
            
            return { 
                success: result.rowsAffected && result.rowsAffected > 0,
                message: "Wishlist item inserted successfully!"
            };
            
        } catch (error) {
            let errorMessage = "Failed to insert into wishlist";
            
            // Handle other types of errors
            if (error.message.includes("ORA-00001")) {
                errorMessage = "Duplicate entry: This user already has this card in their wishlist";
            } else if (error.message.includes("ORA-01400")) {
                errorMessage = "Required fields missing: UserID and CardID cannot be null";
            } else if (error.message.includes("ORA-02291")) {
                // This shouldn't happen with our pre-checks, but just in case
                errorMessage = "Foreign key violation: UserID or CardID does not exist";
            }
            
            return { 
                success: false, 
                error: errorMessage 
            };
        }
    });
}

async function fetchHasWishList() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT * FROM HasWishList');
        return result.rows;
    }).catch(() => {
        return [];
    });
}

async function resetAppUserTableAndWishList() {
    return await withOracleDB(async (connection) => {
        try {
            // Clear HasWishList first (child table)
            await connection.execute(`DELETE FROM HasWishList`);
            
            // Then clear AppUser (parent table)
            await connection.execute(`DELETE FROM AppUser`);
            
            await connection.commit();
            return true;
        } catch (err) {
            console.error('Error resetting AppUser and HasWishList:', err);
            return false;
        }
    });
}


// 5. Projection
// Fetch specific columns from AppUser table
async function projectionAppUser(tableName, columns) {
    return await withOracleDB(async (connection) => {
        if (!tableName || !Array.isArray(columns) || columns.length === 0) {
            return {
                success: false,
                error: "Table name and at least one column are required.",
                data: []
            };
        }

        const upperTable = tableName.toUpperCase();

        const tableCheck = await connection.execute(
            `SELECT table_name 
             FROM user_tables 
             WHERE table_name = :t`,
            { t: upperTable },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (tableCheck.rows.length === 0) {
            return {
                success: false,
                error: "Invalid table name.",
                data: []
            };
        }

        const colResult = await connection.execute(
            `SELECT column_name
             FROM user_tab_columns
             WHERE table_name = :t`,
            { t: upperTable },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const validCols = colResult.rows.map(r => r.COLUMN_NAME);

        const selectedCols = columns
            .map(c => String(c).toUpperCase())
            .filter(c => validCols.includes(c));

        if (selectedCols.length === 0) {
            return {
                success: false,
                error: "Selected columns are not valid for this table.",
                data: []
            };
        }

        const sql = `SELECT ${selectedCols.join(', ')} FROM ${upperTable}`;
        const result = await connection.execute(sql);

        return {
            success: true,
            data: result.rows,
            message: "Projection completed successfully"
        };
    }).catch((err) => {
        console.error('Error fetching projection:', err);
        return { 
            success: false, 
            error: "Error fetching projected data: " + err.message,
            data: [] 
        };
    });
}




//----------------------------------------------------------
// 7. Aggregation with GROUP BY
async function fetchUserCardCount() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT u.userID,
                   u.username,
                   COUNT(c.cardID) AS numOwned
            FROM AppUser u
                 LEFT JOIN HasCollection c ON u.userID = c.userID
            GROUP BY u.userID, u.username
            ORDER BY numOwned DESC, u.userID
        `);
        
        return {
            success: true,
            data: result.rows,
            message: "User card count retrieved successfully"
        };
    }).catch((err) => {
        console.error('Error fetching user card count:', err);
        return { 
            success: false, 
            data: [],
            error: "Error fetching user card count: " + err.message
        };
    });
}
async function fetchHasCollection() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT *
            FROM HasCollection
        `);
        return result.rows;
    }).catch(() => {
        return [];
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
            
                case "postID":
                    expr = `p.postID = :${bindName}`;
                    break;
            
                case "offerCardID":
                    expr = `ot.cardID = :${bindName}`;
                    break;
            
                case "askCardID":
                    expr = `af.cardID = :${bindName}`;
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

//----------------------------------------------------------
// 3. DELETE
// Fetch the Photocard table
async function fetchPhotocards() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            'SELECT cardID, album, releaseDate FROM Photocard ORDER BY cardID',
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        return result.rows;
    }).catch(() => {
        return [];
    });
}

// Delete a photocard
async function deletePhotocard(cardID){
    return await withOracleDB(async (connection) => {
        const deleteResult = await connection.execute(
            'DELETE FROM Photocard WHERE cardID = :cardID',
            [cardID],
            {autoCommit:true}
        );

        const deleted = deleteResult.rowsAffected > 0;
        
        if (deleted) {
            console.log(`DELETE PC: Successfully deleted photocard with ID ${cardID}`);
        } else {
            console.log(`DELETE PC: No card found with ID ${cardID}`);
        }
        return deleted;

    }).catch((error) => {
        console.error("DELETE PC: Failed", error);
        return false;
    });
}

// 6. JOIN
// JOIN all three kinds of kpopgroups then filter out some of them using WHERE values
async function fetchGroupsByType(groupTypes = ['Female', 'Male', 'Mixed']) {
    return await withOracleDB(async (connection) => {
        const typeMap = {
            'Female': 'f',
            'Male': 'm',
            'Mixed': 'mx'
        };
        
        const selectedTypes = groupTypes.filter(type => typeMap[type]);
        const typesToQuery = selectedTypes.length > 0 ? selectedTypes : Object.keys(typeMap);
        
        const conditions = typesToQuery.map(type => `${typeMap[type]}.groupName IS NOT NULL`);
        
        const sql = `
            SELECT 
                k.groupName,
                k.debutDate,
                k.generation,
                k.company,
                CASE
                    WHEN f.groupName IS NOT NULL THEN 'Female'
                    WHEN m.groupName IS NOT NULL THEN 'Male'
                    WHEN mx.groupName IS NOT NULL THEN 'Mixed'
                    ELSE 'Unknown'
                END as groupType
            FROM KpopGroup k
            LEFT JOIN FemaleGroup f ON k.groupName = f.groupName
            LEFT JOIN MaleGroup m ON k.groupName = m.groupName
            LEFT JOIN MixGroup mx ON k.groupName = mx.groupName
            WHERE ${conditions.join(' OR ')}
            ORDER BY k.debutDate
        `;
        
        const result = await connection.execute(sql, [], { outFormat: oracledb.OUT_FORMAT_OBJECT });
        return result.rows;
    }).catch((error) => {
        console.error("FETCH GROUP BY TYPE ERROR:", error.message);
        return [];
    });
}

// 8. Aggregation with HAVING
// Find the most active traders by filtering users based on their number of pending trades
async function fetchActiveTraders(minTrades = 1) {
    return await withOracleDB(async (connection) => {
        minTrades = Number(minTrades);

        if (!Number.isInteger(minTrades) || minTrades < 1) {
            console.warn(`Invalid minTrades: ${minTrades}, defaulting to 1`);
            minTrades = 1;
        }
        const result = await connection.execute(
            `SELECT u.userID, u.username, COUNT(*) AS trade_count
            FROM AppUser u
            JOIN ParticipateInTrade t 
                ON u.userID = t.userID1 OR u.userID = t.userID2
            WHERE t.status = 'pending'
            GROUP BY u.userID, u.username
            HAVING COUNT(*) >= :minTrades
            ORDER BY COUNT(*) DESC`,
            [minTrades],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        return result.rows;
    }).catch((error) => {
        console.error("FETCH ACTIVE TRADERS ERROR:", error.message);
        return [];
    });
}

// --- Schema helpers for Query 5 ---

async function fetchSchemaTables() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT table_name 
             FROM user_tables
             ORDER BY table_name`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        return result.rows.map(r => r.TABLE_NAME);
    }).catch((err) => {
        console.error("Error fetching schema tables:", err);
        return [];
    });
}

async function fetchTableColumns(tableName) {
    return await withOracleDB(async (connection) => {
        if (!tableName || !/^[A-Za-z0-9_]+$/.test(tableName)) {
            return [];
        }

        const result = await connection.execute(
            `SELECT column_name
             FROM user_tab_columns
             WHERE table_name = :t
             ORDER BY column_id`,
            { t: tableName.toUpperCase() },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        return result.rows.map(r => r.COLUMN_NAME);
    }).catch((err) => {
        console.error("Error fetching table columns:", err);
        return [];
    });
}


module.exports = {
    testOracleConnection,
    fetchAppUser,
    initiateAppUser,  
    insertAppUser, // 1
    insertHasWishList,
    fetchHasWishList,
    resetAppUserTableAndWishList,
    fetchUserCardCount,
    projectionAppUser, // 5
    fetchHasCollection,
    updateAppUser,
    searchPosts,
    nestedAggregationPosts,     
    usersWithAllTwiceCards,
    fetchPhotocards,
    deletePhotocard,
    fetchGroupsByType,
    fetchActiveTraders,
    fetchSchemaTables,
    fetchTableColumns 
};