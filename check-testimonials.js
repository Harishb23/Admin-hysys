const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'data', 'hysys.sqlite');
const db = new sqlite3.Database(dbPath);

db.all('SELECT * FROM testimonials', (err, rows) => {
  if (err) console.error(err);
  else console.table(rows);
  db.close();
});
