const dotenv = require("dotenv");
const zod = require("zod");
const path = require("path");

// Load env variables
dotenv.config({ path: path.join(__dirname, "../.env") });

const envSchema = zod.object({
  PORT: zod.coerce.number().default(3000),
  MONGODB_URI: zod.string().default("mongodb://127.0.0.1:27017/EventHub"),
  JWT_SECRET: zod.string().default("verySuperSecretKey"),
  NODE_ENV: zod.enum(["development", "production", "test"]).default("development"),
  CORS_ORIGIN: zod.string().default("*"),
  RATE_LIMIT_WINDOW_MS: zod.coerce.number().default(900000),
  RATE_LIMIT_MAX: zod.coerce.number().default(100),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment configuration:", parsed.error.format());
  process.exit(1);
}

module.exports = parsed.data;
