const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkColumns() {
  const mysqlConn = await mysql.createConnection({
    host: 'db64656.public.databaseasp.net',
    port: 3306,
    user: 'db64656',
    password: process.env.DB_PASSWORD || '201064540171@HA',
    database: 'db64656'
  });

  const [tables] = await mysqlConn.query('SHOW TABLES');
  for (const t of tables) {
    const tableName = Object.values(t)[0];
    const [cols] = await mysqlConn.query(`DESCRIBE \`${tableName}\``);
    console.log(`\n--- Table: ${tableName} ---`);
    console.table(cols.map(c => ({ Field: c.Field, Type: c.Type })));
  }

  await mysqlConn.end();
}

checkColumns();
