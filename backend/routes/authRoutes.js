const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const validate = require("../middlewares/validationMiddleware");
const {
  registerSchema,
  registerCreatorSchema,
  loginSchema,
  verifyRegisterSchema,
  verifyRegisterCreatorSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require("../validators/authValidator");
const { UniversalProtectedRoute } = require("../middlewares/authMiddleware");
const { checkUserEmailExists, checkCreatorEmailExists } = require("../middlewares/checkEmailExists");
const asyncHandler = require("../middlewares/asyncHandler");
const loginLimiter = require("../middlewares/loginLimiter");

// Registration Initial Request (Generates and sends OTP)
router.post("/register", validate(registerSchema), checkUserEmailExists, asyncHandler(authController.register));
router.post("/registerCreator", validate(registerCreatorSchema), checkCreatorEmailExists, asyncHandler(authController.registerCreator));

// OTP Verification & Completion (Verifies, hashes password, and saves user)
router.post("/register/verify", validate(verifyRegisterSchema), checkUserEmailExists, asyncHandler(authController.verifyRegister));
router.post("/registerCreator/verify", validate(verifyRegisterCreatorSchema), checkCreatorEmailExists, asyncHandler(authController.verifyRegisterCreator));

// Login & Session Management
router.post("/login", loginLimiter, validate(loginSchema), asyncHandler(authController.login));
router.post("/loginCreator", loginLimiter, validate(loginSchema), asyncHandler(authController.loginCreator));
router.post("/logout", UniversalProtectedRoute, asyncHandler(authController.logout));

// Password Recovery
router.post("/forgot-password", loginLimiter, validate(forgotPasswordSchema), asyncHandler(authController.forgotPassword));
router.post("/reset-password", validate(resetPasswordSchema), asyncHandler(authController.resetPassword));

module.exports = router;
