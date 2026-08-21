const { db, initDatabase } = require('./database/db');

async function testInit() {
  await initDatabase();
  console.log(`Database Type in use: ${db.type}`);
  const insights = await db.getAll('SELECT id, slug, title, category FROM insights');
  console.log(`Retrieved ${insights.length} insights from active DB (${db.type}):`);
  console.table(insights);
  process.exit(0);
}

testInit();
