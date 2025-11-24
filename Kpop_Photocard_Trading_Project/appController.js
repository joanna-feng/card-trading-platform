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

router.get('/demotable', async (req, res) => {
    const tableContent = await appService.fetchDemotableFromDb();
    res.json({data: tableContent});
});

router.post("/initiate-demotable", async (req, res) => {
    const initiateResult = await appService.initiateDemotable();
    if (initiateResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.post("/insert-demotable", async (req, res) => {
    const { id, name } = req.body;
    const insertResult = await appService.insertDemotable(id, name);
    if (insertResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.post("/update-name-demotable", async (req, res) => {
    const { oldName, newName } = req.body;
    const updateResult = await appService.updateNameDemotable(oldName, newName);
    if (updateResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.get('/count-demotable', async (req, res) => {
    const tableCount = await appService.countDemotable();
    if (tableCount >= 0) {
        res.json({ 
            success: true,  
            count: tableCount
        });
    } else {
        res.status(500).json({ 
            success: false, 
            count: tableCount
        });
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
    const created = await appService.initiateAppUser();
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

module.exports = router;