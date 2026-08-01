const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Users = require("../models/UserModel");
const Creators = require("../models/creatorModel");
const env = require("../config/environment");
const admin = require("../models/AdminModel");
const loginLimiter = require("../middlewares/loginLimiter");
const otpService = require("../services/otpService");
const emailQueue = require("../queues/emailQueue");

exports.register = async (req, res) => {
    const { email } = req.body;
    await otpService.storeOTP(email);
    return res.status(200).send("OTP Sent Successfully");
};

exports.registerCreator = async (req, res) => {
    const { email } = req.body;
    await otpService.storeOTP(email);
    return res.status(200).send("OTP Sent Successfully");
};

exports.verifyRegister = async (req, res) => {
    const { name, email, password, otp } = req.body;

    const result = await otpService.verifyOTP(email, otp);
    if (!result.success) {
        if (result.reason === "expired") {
            return res.status(400).send("OTP Expired");
        }
        if (result.reason === "too_many_attempts") {
            return res.status(400).send("Too Many Attempts");
        }
        return res.status(400).send("Invalid OTP");
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = new Users({
        email: email,
        name: name,
        password: hashed,
        verified: true,
    });
    await user.save();

    await emailQueue.add("welcome-email", { user });

    return res.status(200).send("Registerd Successfully"); // Preserved typo in response
};

exports.verifyRegisterCreator = async (req, res) => {
    const { name, email, password, companyId, otp } = req.body;

    const result = await otpService.verifyOTP(email, otp);
    if (!result.success) {
        if (result.reason === "expired") {
            return res.status(400).send("OTP Expired");
        }
        if (result.reason === "too_many_attempts") {
            return res.status(400).send("Too Many Attempts");
        }
        return res.status(400).send("Invalid OTP");
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = new Creators({
        email: email,
        name: name,
        password: hashed,
        companyID: companyId,
        verified: false,
    });
    await user.save();

    await emailQueue.add("welcome-email", { user });

    return res.status(200).send("Registerd Successfully"); // Preserved typo in response
};

exports.login = async (req, res) => {
    const { email, password } = req.body;
    let matched = await Users.findOne({ email: email });
    let role = "customer";
    if (matched === null) {
        matched = await admin.findOne({ email: email });
        role = "admin";
    }
    if (matched === null) {
        return res.status(404).send("User Doesn't Exists");
    }

    const original = matched.password;
    const hashed = await bcrypt.compare(password, original);
    if (!hashed) {
        return res.status(400).send("Invalid Password");
    }

    const token = jwt.sign({ email: email, role: role }, env.JWT_SECRET, { expiresIn: "7d" });
    res.cookie("token", token, {
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "lax",
    });
    loginLimiter.resetKey(`${email}-${req.ip}`);
    return res.status(200).send("Logged In Successfully");
};

exports.loginCreator = async (req, res) => {
    const { email, password } = req.body;
    const matched = await Creators.findOne({ email: email });
    if (matched === null) {
        return res.status(404).send("User Doesn't Exists");
    }

    const original = matched.password;
    const hashed = await bcrypt.compare(password, original);
    if (!hashed) {
        return res.status(400).send("Invalid Password");
    }

    const token = jwt.sign({ email: email, role: "creator" }, env.JWT_SECRET, { expiresIn: "7d" });
    res.cookie("token", token, {
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "lax",
    });
    loginLimiter.resetKey(`${email}-${req.ip}`);
    return res.status(200).send("Logged In Successfully");
};

exports.logout = async (req, res) => {
    res.clearCookie("token");
    return res.status(200).send("Success");
};

exports.forgotPassword = async (req, res) => {
    const { email } = req.body;

    // Check if user, creator, or admin exists
    const user = await Users.findOne({ email });
    const creator = await Creators.findOne({ email });
    const adminUser = await admin.findOne({ email });
    if (!user && !creator && !adminUser) {
        return res.status(404).send("User Doesn't Exists");
    }

    await otpService.storeOTP(email);
    return res.status(200).send("OTP Sent Successfully");
};

exports.resetPassword = async (req, res) => {
    const { email, otp, newPassword } = req.body;

    const result = await otpService.verifyOTP(email, otp);
    if (!result.success) {
        if (result.reason === "expired") {
            return res.status(400).send("OTP Expired");
        }
        if (result.reason === "too_many_attempts") {
            return res.status(400).send("Too Many Attempts");
        }
        return res.status(400).send("Invalid OTP");
    }

    const hashed = await bcrypt.hash(newPassword, 10);

    // Update password across collections
    let account = await Users.findOne({ email });
    if (account) {
        account.password = hashed;
        await account.save();
    } else {
        account = await Creators.findOne({ email });
        if (account) {
            account.password = hashed;
            await account.save();
        } else {
            account = await admin.findOne({ email });
            if (account) {
                account.password = hashed;
                await account.save();
            } else {
                return res.status(404).send("User Doesn't Exists");
            }
        }
    }

    return res.status(200).send("Password Reset Successfully");
};
