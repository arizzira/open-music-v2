require('dotenv').config();

module.exports = {
    dir: 'migrations',
    driver: 'pg',
    connectionString: process.env.DATABASE_URL,
};
