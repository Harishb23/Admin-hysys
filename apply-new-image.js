const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'data', 'hysys.sqlite');
const db = new sqlite3.Database(dbPath);

const newImg = '/uploads/images/img-1787257494095-edb3a029e0664a003a9d3025.png';

db.run(`UPDATE services SET image = ? WHERE slug = 'installation-commissioning'`, [newImg], function (err) {
  if (err) {
    console.error('Update error:', err);
  } else {
    console.log(`Updated rows: ${this.changes}. installation-commissioning set to: ${newImg}`);
  }

  db.all('SELECT id, slug, title, image FROM services', (qErr, rows) => {
    if (qErr) console.error(qErr);
    else console.table(rows);
    db.close();
  });
});
