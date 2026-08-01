const zod = require("zod");

const registerSchema = zod.object({
  body: zod.object({
    name: zod.string({ required_error: "Name is required" }).min(3, "Name cannot be empty"),
    email: zod.string({ required_error: "Email is required" }).email("Invalid email address"),
    password: zod.string({ required_error: "Password is required" }).min(8, "Password must be at least 6 characters"),
  }),
});

const registerCreatorSchema = zod.object({
  body: zod.object({
    name: zod.string({ required_error: "Name is required" }).min(3, "Name cannot be empty"),
    email: zod.string({ required_error: "Email is required" }).email("Invalid email address"),
    password: zod.string({ required_error: "Password is required" }).min(8, "Password must be at least 6 characters"),
    companyId: zod.string({ required_error: "Company ID is required" }).min(8, "Company ID cannot be empty"),
  }),
});

const loginSchema = zod.object({
  body: zod.object({
    email: zod.string({ required_error: "Email is required" }).email("Invalid email address"),
    password: zod.string({ required_error: "Password is required" }).min(8, "Password cannot be empty"),
  }),
});

const verifyRegisterSchema = zod.object({
  body: registerSchema.shape.body.extend({
    otp: zod.coerce.string().length(6, "OTP must be a 6-digit code"),
  }),
});

const verifyRegisterCreatorSchema = zod.object({
  body: registerCreatorSchema.shape.body.extend({
    otp: zod.coerce.string().length(6, "OTP must be a 6-digit code"),
  }),
});

const forgotPasswordSchema = zod.object({
  body: zod.object({
    email: zod.string({ required_error: "Email is required" }).email("Invalid email address"),
  }),
});

const resetPasswordSchema = zod.object({
  body: zod.object({
    email: zod.string({ required_error: "Email is required" }).email("Invalid email address"),
    otp: zod.coerce.string().length(6, "OTP must be a 6-digit code"),
    newPassword: zod.string({ required_error: "New password is required" }).min(8, "Password must be at least 8 characters"),
  }),
});

module.exports = {
  registerSchema,
  registerCreatorSchema,
  loginSchema,
  verifyRegisterSchema,
  verifyRegisterCreatorSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
