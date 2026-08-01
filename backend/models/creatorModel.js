const mongoose = require("mongoose");

const creatorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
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
  pofilePic: {
    type: String,
    default: "../defaults/profilePic.js"
  },
  companyID: {
    type: String,
    required: true,
    unique: true,
  },
  verified: {
    type: Boolean,
    default: false,
  }
});

const creatorModel = mongoose.model("Creator", creatorSchema);

module.exports = creatorModel;