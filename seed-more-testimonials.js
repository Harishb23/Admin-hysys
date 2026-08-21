const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'data', 'hysys.sqlite');
const db = new sqlite3.Database(dbPath);

const extra = [
  [
    'Vikramaditya Roy',
    'Managing Director, Apex Luxury Living',
    'From custom acoustic baffles to automated 4K projection screens that disappear into ceiling coves, HYSYS delivered sheer architectural magic for our private estate.',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    5,
    'Private Screening Theatres',
    3,
    'published'
  ],
  [
    'Ananya Deshmukh',
    'Lead Interior Architect, Atelier Vert',
    'Working with HYSYS was a breath of fresh air. They respect architectural sightlines, integrate zero-bezel displays seamlessly, and back everything up with meticulous engineering.',
    'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80',
    5,
    'Hospitality & Commercial',
    4,
    'published'
  ]
];

db.serialize(() => {
  const stmt = db.prepare(`INSERT OR IGNORE INTO testimonials (name, role, quote, avatar, rating, department, order_index, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const t of extra) {
    stmt.run(t);
  }
  stmt.finalize(() => {
    db.all('SELECT id, name, role, department, rating, status FROM testimonials', (err, rows) => {
      if (err) console.error(err);
      else {
        console.log(`Total testimonials in DB: ${rows.length}`);
        console.table(rows);
      }
      db.close();
    });
  });
});
