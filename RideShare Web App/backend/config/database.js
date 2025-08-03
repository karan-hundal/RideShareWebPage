const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
require('dotenv').config();


const schemaPath = path.join(__dirname, '../../schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf8');
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'rideshare_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const promisePool = pool.promise();

async function initializeDatabase() {
  try {
    // Check if database exists
    const dbName = process.env.DB_NAME || 'rideshare_db';
    const [rows] = await promisePool.query(`SHOW DATABASES LIKE ?`, [dbName]);

    if (rows.length === 0) {
      console.log(`Database "${dbName}" does not exist. Creating and initializing...`);

      // Create database
      await promisePool.query(`CREATE DATABASE \`${dbName}\``);

      // Use the newly created database
      await promisePool.query(`USE \`${dbName}\``);

      // Split and run all schema statements
      const statements = schema
        .split(/;\s*$/m)
        .map(s => s.trim())
        .filter(s => s.length > 0);

      for (const stmt of statements) {
        await promisePool.query(stmt);
      }

      console.log('Database and schema created successfully.');
    } else {
      console.log(`Database "${dbName}" already exists. Skipping creation.`);
      // Just switch connection pool to use this database
      pool.config.connectionConfig.database = dbName;
    }
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

// Run initialization once on startup
initializeDatabase();

module.exports = promisePool;


