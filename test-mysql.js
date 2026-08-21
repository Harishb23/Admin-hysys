const mysql = require('mysql2/promise');
require('dotenv').config();

async function testMonsterAspMysql() {
  const host = 'db64656.public.databaseasp.net';
  const user = 'db64656';
  const password = process.env.DB_PASSWORD || '201064540171@HA';
  const database = 'db64656';
  const port = 3306;

  console.log('--- Testing MonsterASP MySQL with Public Host (No SSL) ---');

  try {
    const startTime = Date.now();
    const connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
      database,
      connectTimeout: 15000
    });

    const latency = Date.now() - startTime;
    console.log(`\n🎉 SUCCESS! Connected directly to MonsterASP MySQL database! (Latency: ${latency}ms)`);

    // 1. Show tables
    const [tables] = await connection.query('SHOW TABLES');
    console.log('\n--- Existing Tables in MonsterASP MySQL ---');
    console.table(tables);

    for (const tableObj of tables) {
      const tableName = Object.values(tableObj)[0];
      try {
        const [rows] = await connection.query(`SELECT COUNT(*) as count FROM \`${tableName}\``);
        console.log(`Table '${tableName}': ${rows[0].count} rows`);
      } catch (tErr) {
        console.log(`Table '${tableName}': Error (${tErr.message})`);
      }
    }

    await connection.end();
    console.log('\n✅ MonsterASP MySQL is 100% WORKING AND ONLINE!');
  } catch (err) {
    console.error('\n❌ MySQL Connection Error:', err.message);
    console.error('Code:', err.code);
  }
}

testMonsterAspMysql();
