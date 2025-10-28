const express = require('express');

const {
    getRekap,
    rekapHarianUser,
    getTransaksiByUser
} = require('../controller/rekapController')
const {verifyUser, adminOnly} = require('../middleware/userMiddleware');
const router = express.Router();
router.get('/getrekap', verifyUser,getRekap);
router.get('/rekapharianuser', verifyUser,rekapHarianUser);
router.get('/gettransaksibyuser/:uuid', verifyUser,adminOnly,getTransaksiByUser);
module.exports = router;