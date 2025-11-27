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

module.exports = router;