const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const env = require("./environment");
const Users = require("../models/UserModel");
const Creators = require("../models/creatorModel");
const Admin = require("../models/AdminModel");

let io = null;

/**
 * Robust helper to parse HTTP Cookie header.
 * Parses strings like: "token=xyz; otherCookie=abc"
 */
const parseCookies = (cookieString) => {
    if (!cookieString) return {};
    const cookies = {};
    const pairs = cookieString.split(";");
    for (const pair of pairs) {
        const index = pair.indexOf("=");
        if (index !== -1) {
            const key = pair.substring(0, index).trim();
            const val = pair.substring(index + 1).trim();
            cookies[key] = decodeURIComponent(val);
        }
    }
    return cookies;
};

/**
 * Initialize Socket.IO Server.
 * @param {http.Server} server - The HTTP server instance.
 */
function init(server) {
    io = new Server(server, {
        cors: {
            origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
            credentials: true
        }
    });

    // JWT Authentication during socket handshake
    io.use(async (socket, next) => {
        try {
            const cookieHeader = socket.handshake.headers.cookie;
            const cookies = parseCookies(cookieHeader);
            const token = cookies.token;

            if (!token) {
                return next(new Error("Authentication error: No token provided"));
            }

            // Verify using the existing JWT secret
            const decoded = jwt.verify(token, env.JWT_SECRET);
            let user = null;

            // Fetch the user based on role to align with authMiddleware logic
            switch (decoded.role) {
                case "customer":
                    user = await Users.findOne({ email: decoded.email });
                    break;
                case "creator":
                    user = await Creators.findOne({ email: decoded.email });
                    break;
                case "admin":
                    user = await Admin.findOne({ email: decoded.email });
                    break;
                default:
                    return next(new Error("Authentication error: Invalid role"));
            }

            if (!user) {
                return next(new Error("Authentication error: User not found"));
            }

            // Attach the decoded user and role to socket
            socket.user = user;
            socket.userRole = decoded.role;
            next();
        } catch (err) {
            return next(new Error(`Authentication error: ${err.message}`));
        }
    });

    // Handle connection events
    io.on("connection", (socket) => {
        console.log(`[Socket] Connected: ${socket.id} (User: ${socket.user.email}, Role: ${socket.userRole})`);

        // Automatically join the creator to their dedicated room
        if (socket.userRole === "creator") {
            const creatorId = socket.user._id || socket.user.id;
            const roomIdentifier = creatorId ? creatorId.toString() : socket.user.email;
            const roomName = `creator_${roomIdentifier}`;

            socket.join(roomName);
            console.log(`[Socket] Creator ${socket.user.email} joined room: ${roomName}`);
        }

        socket.on("disconnect", () => {
            console.log(`[Socket] Disconnected: ${socket.id}`);
        });
    });

    return io;
}

/**
 * Retrieve the initialized Socket.IO server instance.
 * @returns {Server}
 */
function getIO() {
    return io;
}

module.exports = {
    init,
    getIO
};
