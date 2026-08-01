const {client} = require("../config/redis")
const emailQueue = require("../queues/emailQueue");
const generateOTP = require("../utils/generatorOtp");

// Memory store fallback when Redis is offline
const memoryStore = new Map();

async function storeOTP(email) {
    const otp = generateOTP();

    if (client.isOpen) {
        // Store OTP for 10 minutes in Redis
        await client.setEx(`otp:${email}`, 600, String(otp));
        // Reset attempts for 10 minutes
        await client.setEx(`attempt:${email}`, 600, "0");
    } else {
        // Fallback: Store OTP in-process memory
        memoryStore.set(`otp:${email}`, {
            otp: String(otp),
            attempts: 0,
            expiresAt: Date.now() + 600000 // 10 minutes
        });
        console.warn(`⚠️ [OTP Service] Redis offline. Stored OTP [${otp}] in memory for [${email}].`);
    }

    await emailQueue.add("otp-email", { email, otp });

    return {
        success: true
    };
}

async function verifyOTP(email, otp) {
    if (client.isOpen) {
        const attempts = parseInt(await client.get(`attempt:${email}`) || "0", 10);
        if (attempts >= 5) {
            return {
                success: false,
                reason: "too_many_attempts"
            };
        }

        const storedOTP = await client.get(`otp:${email}`);

        // OTP expired
        if (!storedOTP) {
            return {
                success: false,
                reason: "expired"
            };
        }

        // Wrong OTP
        if (storedOTP !== String(otp)) {
            const currentAttempts = await client.incr(`attempt:${email}`);
            if (currentAttempts >= 5) {
                return {
                    success: false,
                    reason: "too_many_attempts"
                };
            }

            return {
                success: false,
                reason: "invalid"
            };
        }

        // Correct OTP
        await client.del(`otp:${email}`);
        await client.del(`attempt:${email}`);

        return {
            success: true
        };
    } else {
        const record = memoryStore.get(`otp:${email}`);
        if (!record) {
            return {
                success: false,
                reason: "expired"
            };
        }

        if (Date.now() > record.expiresAt) {
            memoryStore.delete(`otp:${email}`);
            return {
                success: false,
                reason: "expired"
            };
        }

        if (record.attempts >= 5) {
            return {
                success: false,
                reason: "too_many_attempts"
            };
        }

        if (record.otp !== String(otp)) {
            record.attempts += 1;
            if (record.attempts >= 5) {
                return {
                    success: false,
                    reason: "too_many_attempts"
                };
            }
            return {
                success: false,
                reason: "invalid"
            };
        }

        memoryStore.delete(`otp:${email}`);
        return {
            success: true
        };
    }
}

// Add a helper for programmatically getting the OTP under test conditions
async function getOTPForTest(email) {
    if (client.isOpen) {
        return await client.get(`otp:${email}`);
    } else {
        const record = memoryStore.get(`otp:${email}`);
        return record ? record.otp : null;
    }
}
    
module.exports = {
    storeOTP,
    verifyOTP,
    getOTPForTest
};
