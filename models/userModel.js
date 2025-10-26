const Sequelize = require('sequelize');
const db = require('../config/database.js')
const {DataTypes} = Sequelize

const User = db.define('User', {
  uuid: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  username: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM( 'admin', 'kasir'),
    allowNull: false,
  }
}, {
  timestamps: true,
  tableName: 'users',
});

module.exports = User;
