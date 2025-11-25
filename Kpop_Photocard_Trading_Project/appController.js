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

router.get('/photocards', async (req, res) => {
    const photocards = await appService.fetchPhotocards();
    res.json({ data: photocards });
});

router.post("/delete-photocard", async (req, res) => {
    const { cardID } = req.body;
    const deleteResult = await appService.deletePhotocard(cardID);
    if (deleteResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.get("/groups/by-type", async (req, res) => {

    const groupTypesParam = req.query.groupTypes;
    
    let groupTypes;
    
    if (groupTypesParam) {
        groupTypes = groupTypesParam.split(',').map(type => type.trim());
    }
    
    const groups = await appService.fetchGroupsByType(groupTypes);
    res.json({ data: groups });
});

router.get("/users/active-traders", async (req, res) => {
    const minTrades = parseInt(req.query.minTrades) || 3;
    const traders = await appService.fetchActiveTraders(minTrades);
    res.json({ data: traders });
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


module.exports = router;