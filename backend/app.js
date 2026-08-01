const express = require("express");
const http = require("http");
const path = require("path");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const compression = require("compression");
const rateLimit = require("express-rate-limit");

const env = require("./config/environment");
const connectDB = require("./config/db");
const {connectRedis} = require("./config/redis");
const errorHandler = require("./middlewares/errorHandler");
const { init: initSocket } = require("./config/socket");

// Start BullMQ Worker
require("./workers/emailWorker");

const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

// Establish Database Connection
connectDB();

//Establish Redis Connection
connectRedis();

// 1. Security HTTP Headers
app.use(helmet());

// 2. CORS Setup
app.use(cors({
    origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
    credentials: true
}));

// 3. Request Logging (Morgan)
if (env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
}

// 4. Rate Limiting for DDoS / Brute Force Mitigation
const limiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
    message: "Too many requests from this IP, please try again later",
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false,  // Disable the `X-RateLimit-*` headers
});
app.use(limiter);

// 5. Response Compression
app.use(compression());

// 6. Request Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve uploaded static assets
app.use("/uploads", express.static(path.join(__dirname, "public/uploads")));

// Mount API Routes
app.use(authRoutes);
app.use(eventRoutes);
app.use(adminRoutes);

// Root Health Route
app.get("/", async function (req, res) {
    res.send("Hello");
});

// Centralized Error Handling Middleware
app.use(errorHandler);

// Start Application Server
const server = http.createServer(app);

// Initialize Socket.IO
initSocket(server);

server.listen(env.PORT, () => {
    console.log(`Server Started on Port ${env.PORT}`);
});

module.exports = app; // Export for testing