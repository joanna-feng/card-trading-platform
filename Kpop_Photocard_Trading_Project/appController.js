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
        res.status(500).json({ data: [] });
    }
});

// Reset AppUser table (drop + recreate)
router.post('/initiate-appuser', async (req, res) => {
    const created = await appService.resetAppUserTableAndWishList();
    if (created) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// Insert a new AppUser
router.post("/insert-appuser", async (req, res) => {
    const { userID, username, email, address } = req.body;

    const insertResult = await appService.insertAppUser(userID, username, email, address);

    if (insertResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

/**
 * Insert into HasWishList.
 * Requirement: userID must exist in AppUser.
 * If not, return clear error message.
 */

router.post("/insertWishlist", async (req, res) => {
    const { userID, cardID, preferenceRanking } = req.body;

    const result = await appService.insertHasWishList(
        userID,
        cardID,
        preferenceRanking
    );

    if (result) {
        return res.json({ success: true });
    } else {
        return res.status(400).json({
            success: false,
            message: "Insert failed: The userID or the cardID does NOT exist in AppUser."
        });
    }
});

router.get('/fetch-haswishlist', async (req, res) => {
    try {
        const data = await appService.fetchHasWishList();
        res.json({ data });
    } catch (err) {
        console.error(err);
        res.status(500).json({ data: [] });
    }
});


// Projection endpoint
router.post('/project-appuser', async (req, res) => {
    const { columns } = req.body;

    if (!Array.isArray(columns) || columns.length === 0) {
        return res.status(400).json({ error: 'No columns provided for projection' });
    }

    try {
        const data = await appService.projectionAppUser(columns);
        res.json({ data });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error fetching projected data' });
    }
});

// ----------------------------------------------------------
// Aggregation with GROUP BY: number of cards per user
router.get('/user-card-count', async (req, res) => {
    try {
        const data = await appService.fetchUserCardCount(); 
        res.json({ data });
    } catch (err) {
        console.error(err);
        res.status(500).json({ data: [] });
    }
});

router.get('/fetch-hascollection', async (req, res) => {
    try {
        const data = await appService.fetchHasCollection();
        res.json({ data });
    } catch (err) {
        console.error(err);
        res.status(500).json({ data: [] });
    }
});


module.exports = router;