import {createClient} from 'redis'

const redisClient =  createClient({
    url:process.env.REDIS_URL
})

redisClient.on('error', (err)=>{
    console.log('Redis client error', err)
})

await redisClient.connect();

export {redisClient};

// TODO: HOW TO QUERY REDIS DATABASE FROM THE TERMINAL
// Insert new entry to db: redis-cli set key value
// Get the value by key: redis-cli get key

// Set and Get hash values
// Hashes are the equivalent of dictionaries (dicts or hash maps). 
// Insert new hash value: redis-cli hSet <key> <hasKey> <hasValue>
// Get the hash value by key and hasKey: redis-cli hGet <key> <hashKey>
// Get all hash values by key: redis-cli hGetAll <key>