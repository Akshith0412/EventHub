const crypto=require("crypto");

const generateOTP = function(){
    return crypto.randomInt(100000,1000000);    
}

module.exports = generateOTP;