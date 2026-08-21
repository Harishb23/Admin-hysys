const mysql = require('mysql2/promise');
require('dotenv').config();

async function seedTestimonials() {
  const mysqlConn = await mysql.createConnection({
    host: 'db64656.public.databaseasp.net',
    port: 3306,
    user: 'db64656',
    password: process.env.DB_PASSWORD || '201064540171@HA',
    database: 'db64656'
  });

  const testimonials = [
    [
      'Rajesh Varma',
      'Architect & Principal, Studio Forma',
      'Hysys Technologies transformed our luxury villa project. Their precision in acoustic integration without compromising the interior aesthetics was world-class.',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      5,
      'Residential Architecture',
      1,
      'published'
    ],
    [
      'Meera Krishnan',
      'Chief Technology Officer, Horizon Enterprises',
      'Our flagship boardroom upgrade was executed flawlessly. The beamforming ceiling audio and one-touch Teams integration eliminated all meeting friction.',
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
      5,
      'Corporate Solutions',
      2,
      'published'
    ],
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

  for (const t of testimonials) {
    await mysqlConn.execute(
      `INSERT INTO testimonials (name, role, quote, avatar, rating, department, order_index, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      t
    );
  }

  const [rows] = await mysqlConn.query('SELECT COUNT(*) as count FROM testimonials');
  console.log(`Testimonials count in MonsterASP: ${rows[0].count}`);

  await mysqlConn.end();
}

seedTestimonials();
