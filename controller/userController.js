  const User = require('../models/userModel')
  const argon2 = require('argon2');


  exports.getUser = async (req,res) => {
    try {
        const response = await User.findAll({
            attributes: ['uuid','username','role']
          
        });
        
        res.status(200).json({
            status: 200,
            message: 'success',
            data: response
        });
    } catch (error) {
        res.status(500).json(error.message);
    }
  }

  exports.getUserByUuid = async (req,res) => {
      const {uuid} = req.params
      try {
          const user = await User.findOne({
              where:{
                  uuid
              },
              attributes:['uuid','username','role'],
              
          })
          if(!user){
              return res.status(404).json('user not found')
          }
          res.status(200).json({
              status:200,
              message:'succes',
              data:user
          })
      } catch (error) {
          res.status(500).json(error.message)
      }
  }


exports.createUser = async (req, res) => {
  const user = req.user;

  

  const { username, password, confpassword, role } = req.body;
  const existingUser = await User.findOne({
    where: {username: username}
  })
  if(existingUser){
    return res.status(400).json('data user sudah ada')
  }
  try {
    if (password !== confpassword) {
      return res.status(400).json({ message: 'Password and confirm password do not match' });
    }

    if (!['superadmin', 'admin', 'kasir', 'karyawan'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }


    const hashedPassword = await argon2.hash(password);
    const newUser = await User.create({
      username,
      password: hashedPassword,
      role
    });

    res.status(201).json({ message: 'User created successfully', user: newUser });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};


 exports.updateUser = async (req, res) => {
  try {
    const { uuid } = req.params;
    const { username, password, confpassword, role } = req.body;

    const user = await User.findOne({ where: { uuid } });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let updatedFields = {};

    if (username) updatedFields.username = username;
   
    if (role) updatedFields.role = role;

    if (password) {
      if (password !== confpassword) {
        return res.status(400).json({ message: 'Password and confirm password do not match' });
      }
      updatedFields.password = await argon2.hash(password);
    }

    await User.update(updatedFields, { where: { uuid } });

    return res.status(200).json({
      message: 'User updated successfully',
      status: 200,
      data: updatedFields
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: error.message });
  }
};


  exports.deleteUser = async (req,res) => {
      try {
          const {uuid} = req.params;
          const user = await User.findOne({where: {uuid}})
          if(!user){
            return res.status(404).json('user not found')
          }
          await User.destroy({where: {uuid}});
          return res.status(203).json({
            message: 'User deleted successfully',
            status: 203
          })
      } catch (error) {
          return res.status(500).json(error.message)
      }
  }