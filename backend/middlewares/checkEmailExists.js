const Users = require("../models/UserModel");
const Creators = require("../models/creatorModel");

const checkUserEmailExists = async (req, res, next) => {
    try {
        const { email } = req.body;
        const doesUser = await Users.findOne({ email: email });
        if (doesUser) {
            return res.status(400).send("Email Already Exists!");
        }
        next();
    } catch (error) {
        next(error);
    }
};

const checkCreatorEmailExists = async (req, res, next) => {
    try {
        const { email } = req.body;
        const doesUser = await Creators.findOne({ email: email });
        if (doesUser) {
            return res.status(400).send("Email Already Exists!");
        }
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = {
    checkUserEmailExists,
    checkCreatorEmailExists,
};
