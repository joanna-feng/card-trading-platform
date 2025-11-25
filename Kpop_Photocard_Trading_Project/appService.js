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

async function fetchDemotableFromDb() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT * FROM DEMOTABLE');
        return result.rows;
    }).catch(() => {
        return [];
    });
}

async function initiateDemotable() {
    return await withOracleDB(async (connection) => {
        try {
            await connection.execute(`DROP TABLE DEMOTABLE`);
        } catch(err) {
            console.log('Table might not exist, proceeding to create...');
        }

        const result = await connection.execute(`
            CREATE TABLE DEMOTABLE (
                id NUMBER PRIMARY KEY,
                name VARCHAR2(20)
            )
        `);
        return true;
    }).catch(() => {
        return false;
    });
}

async function insertDemotable(id, name) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO DEMOTABLE (id, name) VALUES (:id, :name)`,
            [id, name],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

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

async function deletePhotocard(cardID){
    return await withOracleDB(async (connection) => {
        const deleteResult = await connection.execute(
            'DELETE FROM Photocard WHERE cardID = :cardID',
            [cardID],
            {autoCommit:true}
        );

        const deleted = deleteResult.rowsAffected && deleteResult.rowsAffected > 0;
        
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
    }).catch(() => {
        return [];
    });
}

async function fetchActiveTraders(minTrades = 3) {
    return await withOracleDB(async (connection) => {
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
    }).catch(() => {
        return [];
    });
}


async function updateNameDemotable(oldName, newName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE DEMOTABLE SET name=:newName where name=:oldName`,
            [newName, oldName],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

async function countDemotable() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT Count(*) FROM DEMOTABLE');
        return result.rows[0][0];
    }).catch(() => {
        return -1;
    });
}

module.exports = {
    testOracleConnection,
    fetchDemotableFromDb,
    initiateDemotable, 
    insertDemotable, 
    updateNameDemotable, 
    countDemotable,
    fetchPhotocards,
    deletePhotocard,
    fetchGroupsByType,
    fetchActiveTraders
};