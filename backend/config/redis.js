const {createClient}=require("redis");


const client=createClient({
        url:process.env.REDIS_URI
})

client.on("error",(err)=>{
    console.log(err);
})

const connectRedis = async function(){
    await client.connect();
    console.log("Redis Server Connected");
}

const connection = {
    host:"127.0.0.1",
    port:6379
}

module.exports = {client , connectRedis , connection};