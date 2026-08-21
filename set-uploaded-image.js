const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'data', 'hysys.sqlite');
const db = new sqlite3.Database(dbPath);

const uploadedImg = '/uploads/images/img-1787257210106-388b8422d0a3067d31472e5b.jpg';

db.run(`UPDATE services SET image = ? WHERE slug = 'installation-commissioning'`, [uploadedImg], function (err) {
  if (err) {
    console.error('Update error:', err);
  } else {
    console.log(`Updated rows: ${this.changes}. installation-commissioning set to: ${uploadedImg}`);
  }

  db.all('SELECT id, slug, title, image FROM services', (qErr, rows) => {
    if (qErr) console.error(qErr);
    else console.table(rows);
    db.close();
  });
});
