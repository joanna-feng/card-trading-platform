const express = require('express');
const appService = require('./appService');

const router = express.Router();

// ----------------------------------------------------------
// API endpoints
// Modify or extend these routes based on your project's needs.
router.get('/check-db-connection', async (req, res) => {
    const isConnect = await appService.testOracleConnection();
    if (isConnect) {
        res.send('connected');
    } else {
        res.send('unable to connect');
    }
});


// ----------------------------------------------------------
// AppUser TABLE operations

// Fetch all users (full table)
router.get('/fetch-appuser', async (req, res) => {
    try {
        const data = await appService.fetchAppUser();
        res.json({ data });
    } catch (err) {
        console.error(err);
        res.status(500).json({ data: [], message: "Internal error fetching AppUser." });
    }
});

// Reset AppUser table (drop + recreate)
router.post('/initiate-appuser', async (req, res) => {
    const created = await appService.resetAppUserTableAndWishList();
    if (created) {
        res.json({ success: true, message: "AppUser table reset successfully." });
    } else {
        res.status(500).json({ success: false, message: "Failed to reset AppUser table." });
    }
});

// Insert a new AppUser
router.post("/insert-appuser", async (req, res) => {
    const { userID, username, email, address } = req.body;

    try {
        const result = await appService.insertAppUser(userID, username, email, address);
        if (result.success) {
            res.json({ 
                success: true, 
                message: result.message || "Successfully inserted new user!" 
            });
        } else {
            res.status(400).json({ 
                success: false, 
                message: result.error || "Failed to insert user" 
            });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ 
            success: false, 
            message: "Unknown error inserting AppUser." 
        });
    }
});


/**
 * Insert into HasWishList.
 * Requirement: userID must exist in AppUser.
 * If not, return clear error message.
 */

router.post("/insertWishlist", async (req, res) => {
    const { userID, cardID, preferenceRanking } = req.body;

    try {
        const result = await appService.insertHasWishList(userID, cardID, preferenceRanking);

        if (result.success) {
            return res.json({ 
                success: true, 
                message: result.message || "Successfully inserted into HasWishList!" 
            });
        }

        return res.status(400).json({
            success: false,
            message: result.error || "Failed to insert into wishlist"
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Unknown error inserting into HasWishList."
        });
    }
});

router.get('/fetch-haswishlist', async (req, res) => {
    try {
        const data = await appService.fetchHasWishList();
        res.json({ data });
    } catch (err) {
        console.error(err);
        res.status(500).json({ data: [], message: "Error fetching HasWishList." });
    }
});


// Projection endpoint
router.post('/project-appuser', async (req, res) => {
    const { tableName, columns } = req.body;

    if (!tableName || !Array.isArray(columns) || columns.length === 0) {
        return res.status(400).json({
            success: false,
            message: "Please choose a table and at least one attribute to project."
        });
    }

    try {
        const result = await appService.projectionAppUser(tableName, columns);

        if (result.success) {
            return res.json({
                success: true,
                message: result.message || "Projection completed successfully.",
                data: result.data || []
            });
        } else {
            return res.status(400).json({
                success: false,
                message: result.error || "Error fetching projected data.",
                data: []
            });
        }

    } catch (err) {
        console.error(err);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching projected data." 
        });
    }
});


// ----------------------------------------------------------
// Aggregation with GROUP BY: number of cards per user
router.get('/user-card-count', async (req, res) => {
    try {
        const result = await appService.fetchUserCardCount();

        if (result.success) {
            if (!result.data || result.data.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "The table doesn't contain any user data.",
                    data: []
                });
            }

            return res.json({
                success: true,
                message: result.message || "Aggregated user card count retrieved successfully.",
                data: result.data
            });
        } else {
            return res.status(500).json({
                success: false,
                message: result.error || "Error fetching aggregation.",
                data: []
            });
        }

    } catch (err) {
        console.error(err);
        res.status(500).json({ 
            success: false,
            message: "Unexpected error fetching aggregation.",
            data: [] 
        });
    }
});



router.get('/fetch-hascollection', async (req, res) => {
    try {
        const result = await appService.fetchHasCollection();
        if (result.success) {
            res.json({ data: result.data });
        } else {
            res.status(500).json({ 
                data: [], 
                message: result.error || "Error fetching HasCollection." 
            });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ data: [], message: "Error fetching HasCollection." });
    }
});

router.post('/update-user', async (req, res) => {
    const { userID, username, email, address } = req.body;

    try {
        const result = await appService.updateAppUser(userID, username, email, address);

        if (result.success) {
            return res.json({ success: true });
        }

        if (result.reason === 'NO_SUCH_USER') {
            return res.status(404).json({
                success: false,
                reason: 'NO_SUCH_USER',
                message: 'UserID does not exist.'
            });
        }

        if (result.reason === 'EMAIL_TAKEN') {
            return res.status(400).json({
                success: false,
                reason: 'EMAIL_TAKEN',
                message: 'Email is already used by another user.'
            });
        }

        return res.status(500).json({
            success: false,
            reason: result.reason || 'UNKNOWN',
            message: 'Failed to update user.'
        });
    } catch (err) {
        console.error('Error in /update-user:', err);
        return res.status(500).json({
            success: false,
            reason: 'SERVER_ERROR',
            message: 'Internal server error.'
        });
    }
});

// Search posts
router.post('/search-posts', async (req, res) => {
    try {
        const result = await appService.searchPosts(req.body);
        res.json({ success: true, rows: result.rows });
    } catch (err) {
        console.error('Error in /search-posts:', err);
        res.status(500).json({
            success: false,
            error: 'Search failed. Please try again later.'
        });
    }
});

// Query 9: Nested Aggregation + GROUP BY
router.get('/analytics/region-posts', async (req, res) => {
    try {
        const result = await appService.nestedAggregationPosts();
        res.json({ success: true, rows: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: 'Failed to fetch region activity.' });
    }
});

// Query 10: Division (users who own all TWICE cards)
router.get('/analytics/twice-collectors', async (req, res) => {
    try {
        const result = await appService.usersWithAllTwiceCards();
        res.json({ success: true, rows: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: 'Failed to fetch TWICE collectors.' });
    }
});

// 3. DELETE
// Fetch the Photocard table
router.get('/photocards', async (req, res) => {
    const photocards = await appService.fetchPhotocards();
    res.json({ data: photocards });
});

// Delete a photocard
router.post("/delete-photocard", async (req, res) => {
    const { cardID } = req.body;
    const deleteResult = await appService.deletePhotocard(cardID);
    if (deleteResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// 6. JOIN
// JOIN all three kinds of kpopgroups then filter out some of them using WHERE values
router.get("/groups/by-type", async (req, res) => {
    const groupTypesParam = req.query.groupTypes;
    
    let groupTypes;
    
    if (groupTypesParam) {
        groupTypes = groupTypesParam.split(',').map(type => type.trim());
    }
    
    try {
        const groups = await appService.fetchGroupsByType(groupTypes);
        res.json({ data: groups });
    } catch (error) {
        console.error("Controller error:", error);
        res.json({ data: [] });
    }
});


// 8. Aggregation with HAVING
// Find the most active traders by filtering users based on their number of pending trades
router.get("/users/active-traders", async (req, res) => {
    const minTrades = parseInt(req.query.minTrades) || 1;
    const traders = await appService.fetchActiveTraders(minTrades);
    res.json({ data: traders });
});

router.get('/schema/tables', async (req, res) => {
    try {
        const tables = await appService.fetchSchemaTables();
        res.json({ success: true, tables });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, tables: [], message: "Error fetching tables." });
    }
});

router.get('/schema/columns', async (req, res) => {
    const tableName = req.query.table;
    if (!tableName) {
        return res.status(400).json({
            success: false,
            columns: [],
            message: "Table name is required."
        });
    }

    try {
        const columns = await appService.fetchTableColumns(tableName);
        res.json({ success: true, columns });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            success: false,
            columns: [],
            message: "Error fetching columns."
        });
    }
});




module.exports = router;