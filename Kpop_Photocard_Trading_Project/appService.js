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
async function projectionAppUser(columns) {
    return await withOracleDB(async (connection) => {
        const query = `SELECT ${columns.join(', ')} FROM AppUser`;
        const result = await connection.execute(query);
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


module.exports = {
    testOracleConnection,
    fetchAppUser,
    initiateAppUser,  
    // updateNameDemotable, 
    // countDemotable,
    insertAppUser, // 1
    insertHasWishList,
    fetchHasWishList,
    resetAppUserTableAndWishList,
    fetchUserCardCount,
    projectionAppUser, // 5
    fetchHasCollection
};