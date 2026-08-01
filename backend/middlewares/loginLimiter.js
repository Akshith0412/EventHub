const rateLimit=require("express-rate-limit");

const loginLimiter=rateLimit({
    windowMs:5*60*1000,
    max:5,
    message:"Too Many Incorrect Attempts! Please try again later",
    standardHeaders:true,
    legacyHeaders:false,
    validate: { keyGeneratorIpFallback: false },
    keyGenerator: (req) => `${req.body?.email || ""}-${req.ip}`,
});

module.exports=loginLimiter;