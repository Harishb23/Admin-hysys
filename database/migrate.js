const { initDatabase, db } = require('./db');

async function main() {
  console.log('[MIGRATE] Running database migrations...');
  try {
    await initDatabase();
    console.log(`[MIGRATE] Database migrated successfully! Engine: ${db.getDbType()}`);
    process.exit(0);
  } catch (err) {
    console.error('[MIGRATE ERROR]', err);
    process.exit(1);
  }
}

main();
