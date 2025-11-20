import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import dotenv from 'dotenv';
import * as schema from './schema';

dotenv.config();

const connectionString = process.env.DATABASE_URL;

// Debug: Log connection string (remove password for security)
if (!connectionString) {
    console.error('❌ DATABASE_URL is not defined in environment variables');
    process.exit(1);
}

console.log('🔌 Connecting to database...');
console.log('Connection string format:', connectionString.replace(/:[^:@]+@/, ':****@'));

// Create postgres client pool
const pool = new Pool({
    connectionString,
});

// Create drizzle instance
export const db = drizzle(pool, { schema });

export type Database = typeof db;
