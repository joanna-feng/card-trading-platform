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

router.post('/update-user', async (req, res) => {
    const { userID, username, email, address } = req.body;
    const ok = await appService.updateAppUser(userID, username, email, address);

    if (ok) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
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

module.exports = router;