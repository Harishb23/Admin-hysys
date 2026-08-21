const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'hysys.sqlite');
const db = new sqlite3.Database(dbPath);

const serviceImages = {
  'av-design-consulting': 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=1200&q=80',
  'system-engineering': 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
  'av-integration': 'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1200&q=80',
  'installation-commissioning': 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1200&q=80',
  'programming-automation': 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80',
  'testing-handover': 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80',
  'support-maintenance': 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80'
};

db.serialize(() => {
  // 1. Add image column if missing
  db.run(`ALTER TABLE services ADD COLUMN image TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column')) {
      console.log('[Note] Column image check:', err.message);
    } else {
      console.log('[OK] image column verified/added in services table.');
    }

    // 2. Update existing services with their images
    const updateStmt = db.prepare(`UPDATE services SET image = ? WHERE slug = ?`);
    for (const [slug, img] of Object.entries(serviceImages)) {
      updateStmt.run([img, slug]);
    }
    updateStmt.finalize(() => {
      db.all('SELECT id, slug, title, image, badge FROM services', (qErr, rows) => {
        if (qErr) console.error(qErr);
        else {
          console.log('Services with images:');
          console.table(rows);
        }
        db.close();
      });
    });
  });
});
