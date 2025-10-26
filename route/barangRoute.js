const express = require('express');
const { getBarang,
     getBarangByUuid,
      createBarang,
       updateBarang, 
       deleteBarang } = require('../controller/barangController');
const {verifyUser, adminOnly} = require('../middleware/userMiddleware');
const router = express.Router();

router.get('/getbarang', verifyUser,getBarang);
router.get('/getbarang/:uuid',verifyUser, getBarangByUuid);
router.post('/createbarang',verifyUser, adminOnly,createBarang);
router.put('/updatebarang/:uuid',verifyUser,adminOnly, updateBarang);
router.delete('/deletebarang/:uuid',verifyUser,adminOnly, deleteBarang);

module.exports = router;