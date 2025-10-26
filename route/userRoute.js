const express = require('express');
const {
    getUser,
    getUserByUuid,
    createUser,
    updateUser,
    deleteUser
} = require('../controller/userController')
const {verifyUser, adminOnly} = require('../middleware/userMiddleware');
const router = express.Router();

router.get('/getuser', verifyUser,getUser);
router.get('/getuser/:uuid',verifyUser, getUserByUuid);
router.post('/createuser',verifyUser, adminOnly,createUser);
router.put('/updateuser/:uuid',verifyUser,adminOnly, updateUser);
router.delete('/deleteuser/:uuid',verifyUser,adminOnly, deleteUser);
module.exports = router;