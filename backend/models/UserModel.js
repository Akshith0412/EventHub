const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  profilePic: {
    type: String,
    default: "../defaults/profilePic",
  },
  verified: {
    type: Boolean,
    default: false,
  }
});

const userModel = mongoose.model("User", userSchema);

module.exports = userModel;