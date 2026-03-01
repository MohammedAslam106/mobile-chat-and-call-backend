import {drizzle} from 'drizzle-orm/node-postgres'
import dotenv from 'dotenv'
import {Pool, Client} from 'pg'

dotenv.config({
    path:'.env'
})

export const pool = new Pool({
    connectionString:process.env.DATABASE_URL!
})


export const db = drizzle(process.env.DATABASE_URL!)

