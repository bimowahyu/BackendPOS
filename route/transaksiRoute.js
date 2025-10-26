const express = require('express');
const {
    getTransaksi,
    getTransaksiByUuid,
    createTransaksi,
    updateTransaksi,
    deleteTransaksi

} = require('../controller/transaksiController')
const {verifyUser, adminOnly} = require('../middleware/userMiddleware');
const router = express.Router();

router.get('/gettransaksi', verifyUser,getTransaksi);
router.get('/gettransaksi/:uuid',verifyUser, getTransaksiByUuid);
router.post('/createtransaksi',verifyUser, adminOnly,createTransaksi);
router.put('/updatetransaksi/:uuid',verifyUser,adminOnly, updateTransaksi);
router.delete('/deletetransaksi/:uuid',verifyUser,adminOnly, deleteTransaksi);
module.exports = router;