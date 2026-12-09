import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 3,
    queueLimit: 0,
    allowPublicKeyRetrieval: true,

});

console.log(process.env.DB_HOST,
    process.env.DB_PORT,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    process.env.DB_NAME)

export const connectDB = async () => {
    const connection = await pool.getConnection();

    try {
        await connection.ping();
        console.log("MySQL connected successfully");
    } finally {
        connection.release();
    }
};

export default pool;