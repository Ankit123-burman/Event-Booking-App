import pool from "../config/db.js";

export const findUserByEmail = async (email) => {
    const [rows] = await pool.execute(
        "SELECT * FROM users WHERE email = ?",
        [email]
    );

    return rows[0];
};

export const createUser = async (user) => {
    const {
        name, email, password,
        phone, logo_url, description
    } = user;

    const [result] = await pool.execute(
        `INSERT INTO users 
        (name, email, password, phone, logo_url, description, role)
        VALUES (?, ?, ?, ?, ?, ?, 'organizer')`,
        [
            name, email, password,
            phone, logo_url, description
        ]
    );

    return result;
};

export const findUserById = async (id) => {
    const [rows] = await pool.execute(
        `SELECT id, name, email, phone, logo_url,
                description, role
         FROM users WHERE id = ?`,
        [id]
    );

    return rows[0];
};