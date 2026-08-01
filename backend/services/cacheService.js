const { client } = require("../config/redis");

async function setCache(key, value, ttl) {
    if (!client.isOpen) return;
    const serializedValue = JSON.stringify(value);
    if (ttl) {
        await client.setEx(key, ttl, serializedValue);
    } else {
        await client.set(key, serializedValue);
    }
}

async function getCache(key) {
    if (!client.isOpen) return null;
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
}

async function deleteCache(key) {
    if (!client.isOpen) return;
    if (key) {
        await client.del(key);
    }
}

async function deletePattern(pattern) {
    if (!client.isOpen) return;
    try {
        const keys = await client.keys(pattern);
        if (keys && keys.length > 0) {
            for (const key of keys) {
                if (key) {
                    await client.del(key);
                }
            }
        }
    } catch (err) {
        console.error("Error in deletePattern:", err.message);
    }
}

module.exports = {
    setCache,
    getCache,
    deleteCache,
    deletePattern,
};
