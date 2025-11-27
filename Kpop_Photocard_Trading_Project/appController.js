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


module.exports = router;