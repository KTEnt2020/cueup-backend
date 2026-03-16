/**
 * User Model
 * Represents customers and barbers with role-based access
 */

const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      lowercase: true,
      validate: {
        isEmail: true
      }
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
      set(value) {
        if (value) {
          const hash = bcrypt.hashSync(value, 10);
          this.setDataValue('password', hash);
        }
      }
    },
    firstName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    lastName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    phone: {
      type: DataTypes.STRING,
      validate: {
        is: /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/
      }
    },
    profileImage: {
      type: DataTypes.STRING
    },
    role: {
      type: DataTypes.ENUM('customer', 'barber', 'admin'),
      defaultValue: 'customer',
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'suspended'),
      defaultValue: 'active'
    },
    verificationToken: DataTypes.STRING,
    emailVerifiedAt: DataTypes.DATE,
    passwordResetToken: DataTypes.STRING,
    passwordResetExpiresAt: DataTypes.DATE,
    lastLoginAt: DataTypes.DATE,
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    timestamps: true,
    paranoid: true, // soft delete
    hooks: {
      beforeUpdate(user) {
        user.updatedAt = new Date();
      }
    }
  });

  // Instance methods
  User.prototype.comparePassword = function(plainPassword) {
    return bcrypt.compareSync(plainPassword, this.password);
  };

  User.prototype.getPublicProfile = function() {
    const { password, passwordResetToken, verificationToken, ...publicData } = this.toJSON();
    return publicData;
  };

  return User;
};
