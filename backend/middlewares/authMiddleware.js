const jwt = require("jsonwebtoken");
const env = require("../config/environment");
const Users = require("../models/UserModel");
const Creators = require("../models/creatorModel");
const admin = require("../models/AdminModel");

async function UniversalProtectedRoute(req, res, next) {
    const token = req.cookies.token;
    if (!token) {
        return res.status(400).send("Invalid Login");
    }

    try {
        const decoded = jwt.verify(token, env.JWT_SECRET);
        let user;

        switch (decoded.role) {
            case "customer":
                user = await Users.findOne({ email: decoded.email });
                break;

            case "creator":
                user = await Creators.findOne({ email: decoded.email });
                break;

            case "admin":
                user = await admin.findOne({ email: decoded.email });  
                break;

            default:
                return res.status(401).send("Invalid Login");
        }

        if (user === null) {
            res.clearCookie("token");
            return res.status(400).send("Invalid Login");
        }

        req.user = user;
        next();
    } catch (err) {
        res.clearCookie("token");
        return res.status(400).send("Invalid Login");
    }
}

async function CustomerProtectedRoute(req, res, next) {
    const token = req.cookies.token;
    if (!token) {
        return res.status(400).send("Invalid Login");
    }

    try {
        const decoded = jwt.verify(token, env.JWT_SECRET);
        if (decoded.role !== "customer") {
            return res.status(400).send("Invalid Login");
        }
        const email = decoded.email;
        const user = await Users.findOne({ email: email });

        if (user === null) {
            res.clearCookie("token");
            return res.status(400).send("Invalid Login");
        }

        req.user = user;
        next();
    } catch (err) {
        res.clearCookie("token");
        return res.status(400).send("Invalid Login");
    }
}

async function CreatorProtectedRoute(req, res, next) {
    const token = req.cookies.token;
    if (!token) {
        return res.status(400).send("Unauthorized Access");
    }

    try {
        const decoded = jwt.verify(token, env.JWT_SECRET);
        if (decoded.role !== "creator") {
            return res.status(400).send("Unauthorized Access");
        }
        const email = decoded.email;
        const user = await Creators.findOne({ email: email });

        if (user === null) {
            res.clearCookie("token");
            return res.status(400).send("Invalid Login");
        }

        req.user = user;
        next();
    } catch (err) {
        res.clearCookie("token");
        return res.status(400).send("Unauthorized Access");
    }
}

async function AdminProtectedRoute(req, res, next) {
    const token = req.cookies.token;
    if (!token) {
        return res.status(400).send("Unauthorized Access");
    }

    try {
        const decoded = jwt.verify(token, env.JWT_SECRET);
        if (decoded.role !== "admin") {
            return res.status(400).send("Unauthorized Access");
        }
        const email = decoded.email;
        const user = await admin.findOne({ email: email });

        if (user === null) {
            res.clearCookie("token");
            return res.status(400).send("Invalid Login");
        }

        req.user = user;
        next();
    } catch (err) {
        res.clearCookie("token");
        return res.status(400).send("Unauthorized Access");
    }
}

module.exports = {
    UniversalProtectedRoute,
    CustomerProtectedRoute,
    CreatorProtectedRoute,
    AdminProtectedRoute,
};
