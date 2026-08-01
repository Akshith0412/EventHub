const { Queue } = require("bullmq");
const { connection } = require("../config/redis");

const emailQueue = new Queue("email", {
    connection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            delay: 1000,
            type: "exponential",
        },
        removeOnComplete: true,
        removeOnFail: false,
    },
});

// Intercept and wrap 'add' method to prevent ECONNREFUSED from throwing and crashing APIs
const originalAdd = emailQueue.add.bind(emailQueue);
emailQueue.add = async function(...args) {
    try {
        return await originalAdd(...args);
    } catch (err) {
        console.warn("⚠️ [Email Queue] Redis is offline. Skipping email queueing:", err.message);
        return null; // Return null so callers don't fail
    }
};

module.exports = emailQueue;