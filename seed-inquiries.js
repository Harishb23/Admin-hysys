const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'data', 'hysys.sqlite');
const db = new sqlite3.Database(dbPath);

const sampleInquiries = [
  [
    'Arjun Mehta',
    'arjun.mehta@oberoigroup.com',
    '+91 98765 43210',
    'Corporate AV & Video Walls',
    'Company / Organization: Oberoi Hotels & Resorts\nProject Location: Bangalore, Karnataka\nIndustry Sector: Hospitality\nRoom Type / Architecture: Executive Boardrooms & Conference Center\n\nMessage / Requirements:\nLooking for complete turnkey AV integration for 4 conference rooms and a high-resolution direct-view LED video wall in our main lobby.',
    'New'
  ],
  [
    'Dr. Sanjay Kapoor',
    'dr.kapoor@manipal.edu',
    '+91 98234 56789',
    'Private Screening Theatres',
    'Company / Organization: Private Residence\nProject Location: Jubilee Hills, Hyderabad\nIndustry Sector: Luxury Residential\nRoom Type / Architecture: Dedicated Cinema Room (12 Seater)\n\nMessage / Requirements:\nInterested in a 9.4.6 Dolby Atmos acoustic design, 4K laser projection, and motorized acoustic velvet wall treatment for a new private villa.',
    'Contacted'
  ]
];

db.serialize(() => {
  const stmt = db.prepare(`INSERT OR IGNORE INTO inquiries (name, email, phone, service, message, status) VALUES (?, ?, ?, ?, ?, ?)`);
  for (const inq of sampleInquiries) {
    stmt.run(inq);
  }
  stmt.finalize(() => {
    db.all('SELECT id, name, email, phone, service, status, created_at FROM inquiries', (err, rows) => {
      if (err) console.error(err);
      else {
        console.log(`Total inquiries in DB now: ${rows.length}`);
        console.table(rows);
      }
      db.close();
    });
  });
});
