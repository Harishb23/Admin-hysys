/**
 * Hysys Technologies - Resilient Database Layer
 * Supports MySQL / MariaDB (production on cPanel) and SQLite (zero-config local/standalone fallback)
 */

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

let pool = null;
let sqliteDb = null;
let dbType = 'sqlite'; // 'mysql' or 'sqlite'

// Password hash for default admin 'admin' / 'Admin@123456'
const DEFAULT_ADMIN_PASS_HASH = bcrypt.hashSync('Admin@123456', 10);

async function initDatabase() {
  const preferredClient = (process.env.DB_CLIENT || 'mysql').toLowerCase();

  if (preferredClient === 'mysql') {
    try {
      const mysql = require('mysql2/promise');
      const connectionConfig = {
        host: process.env.DB_HOST || '127.0.0.1',
        port: parseInt(process.env.DB_PORT || '3306', 10),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'hysys_db',
        waitForConnections: true,
        connectionLimit: 10,
        maxIdle: 10,
        idleTimeout: 60000,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000,
        queueLimit: 0,
        charset: 'utf8mb4'
      };

      // Test connection
      pool = mysql.createPool(connectionConfig);
      const testConn = await pool.getConnection();
      testConn.release();
      dbType = 'mysql';
      console.log(`[DB] Connected successfully to MySQL database: ${connectionConfig.database}@${connectionConfig.host}`);
      
      // Auto-run schema & seed migrations
      await runMysqlMigrations();
      return;
    } catch (err) {
      console.warn(`[DB WARNING] MySQL connection failed (${err.message}). Falling back to SQLite local database for uninterrupted operation.`);
      dbType = 'sqlite';
    }
  }

  // SQLite Initialization
  await initSqlite();
}

async function initSqlite() {
  const sqlite3 = require('sqlite3').verbose();
  const dbDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const dbPath = path.join(dbDir, 'hysys.sqlite');
  dbType = 'sqlite';

  return new Promise((resolve, reject) => {
    sqliteDb = new sqlite3.Database(dbPath, async (err) => {
      if (err) {
        console.error('[DB ERROR] Failed to initialize SQLite database:', err);
        return reject(err);
      }
      console.log(`[DB] SQLite database initialized at: ${dbPath}`);
      try {
        await runSqliteMigrations();
        resolve();
      } catch (migrationErr) {
        reject(migrationErr);
      }
    });
  });
}

// MySQL Migrations runner
async function runMysqlMigrations() {
  if (!pool) return;
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sqlContent = fs.readFileSync(schemaPath, 'utf8');
      const statements = sqlContent
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      const conn = await pool.getConnection();
      try {
        for (const statement of statements) {
          await conn.query(statement);
        }
      } finally {
        conn.release();
      }
    }

    // Check if default admin exists
    const [admins] = await pool.query('SELECT COUNT(*) as count FROM admins');
    if (admins[0].count === 0) {
      const seedPath = path.join(__dirname, 'seed.sql');
      if (fs.existsSync(seedPath)) {
        const seedSql = fs.readFileSync(seedPath, 'utf8');
        const seedStatements = seedSql
          .split(';')
          .map(s => s.trim())
          .filter(s => s.length > 0);

        const conn = await pool.getConnection();
        try {
          for (const s of seedStatements) {
            await conn.query(s);
          }
          console.log('[DB] Seed data successfully applied to MySQL database.');
        } finally {
          conn.release();
        }
      }
    }
  } catch (err) {
    console.error('[DB ERROR] MySQL auto-migration error:', err.message);
  }
}

// SQLite Migrations runner
function runSqliteMigrations() {
  return new Promise((resolve, reject) => {
    sqliteDb.serialize(() => {
      sqliteDb.run(`
        CREATE TABLE IF NOT EXISTS admins (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL UNIQUE,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          role TEXT DEFAULT 'admin',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      sqliteDb.run(`
        CREATE TABLE IF NOT EXISTS jobs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          department TEXT NOT NULL,
          experienceLevel TEXT NOT NULL,
          location TEXT NOT NULL,
          jobType TEXT DEFAULT 'Full-time',
          summary TEXT,
          responsibilities TEXT,
          requirements TEXT,
          status TEXT DEFAULT 'published',
          order_index INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      sqliteDb.run(`
        CREATE TABLE IF NOT EXISTS applications (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          job_id INTEGER NULL,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone_number TEXT,
          portfolio_url TEXT,
          area_of_interest TEXT,
          experience_level TEXT,
          location_preference TEXT,
          cover_note TEXT,
          resume_path TEXT NOT NULL,
          resume_original_name TEXT,
          resume_mime_type TEXT,
          resume_size INTEGER,
          status TEXT DEFAULT 'New',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      sqliteDb.run(`
        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          description TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      sqliteDb.run(`
        CREATE TABLE IF NOT EXISTS insights (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          slug TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          category TEXT NOT NULL,
          categorySlug TEXT NOT NULL,
          date TEXT,
          readTime TEXT,
          featuredImage TEXT,
          isFeatured INTEGER DEFAULT 0,
          excerpt TEXT,
          content TEXT,
          toc TEXT,
          seoTitle TEXT,
          seoDescription TEXT,
          status TEXT DEFAULT 'published',
          views_count INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      sqliteDb.run(`
        CREATE TABLE IF NOT EXISTS services (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          slug TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          badge TEXT,
          tagline TEXT,
          description TEXT,
          image TEXT,
          icon_key TEXT,
          specs TEXT,
          features TEXT,
          order_index INTEGER DEFAULT 0,
          status TEXT DEFAULT 'published',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Ensure missing columns in existing SQLite files
      sqliteDb.run(`ALTER TABLE services ADD COLUMN image TEXT;`, () => {});

      sqliteDb.run(`
        CREATE TABLE IF NOT EXISTS testimonials (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          role TEXT,
          quote TEXT NOT NULL,
          avatar TEXT,
          rating INTEGER DEFAULT 5,
          department TEXT,
          order_index INTEGER DEFAULT 0,
          status TEXT DEFAULT 'published',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      sqliteDb.run(`
        CREATE TABLE IF NOT EXISTS inquiries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT,
          service TEXT,
          message TEXT NOT NULL,
          status TEXT DEFAULT 'New',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      sqliteDb.run(`
        CREATE TABLE IF NOT EXISTS settings (
          key_name TEXT PRIMARY KEY,
          key_value TEXT,
          group_name TEXT DEFAULT 'general',
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `, (err) => {
        if (err) return reject(err);

        // Always ensure seed records exist without duplicating (INSERT OR IGNORE)
        seedSqliteData();
        resolve();
      });
    });
  });
}

function seedSqliteData() {
  console.log('[DB] Seeding default records into SQLite database...');

  // 1. Clean demo placeholder jobs
  sqliteDb.run(`DELETE FROM jobs WHERE title IN ('Senior AV Systems Integration Engineer', 'Smart Automation Programmer (Crestron / KNX)', 'Acoustic Design & Spatial Audio Specialist')`);

  // 2. Default admin: admin / Admin@123456
  sqliteDb.run(
    `INSERT OR IGNORE INTO admins (username, email, password_hash, role) VALUES (?, ?, ?, ?)`,
    ['admin', 'admin@hysys.com', DEFAULT_ADMIN_PASS_HASH, 'superadmin']
  );

  // Default Categories
  const categories = [
    ['Smart Automation', 'smart-automation', 'Next-generation smart automation protocols and IoT integrations.'],
    ['Home Cinema', 'home-cinema', 'Bespoke acoustic design, projection systems, and immersive spatial cinema.'],
    ['Corporate AV', 'corporate-av', 'Enterprise conferencing, unified communications, and interactive boardrooms.'],
    ['Spatial Audio', 'spatial-audio', 'Dolby Atmos, high-fidelity architectural audio, and acoustic engineering.'],
    ['Architectural Lighting', 'architectural-lighting', 'Tunable circadian rhythm lighting, DALI control, and ambient aesthetics.']
  ];
  for (const cat of categories) {
    sqliteDb.run(`INSERT OR IGNORE INTO categories (name, slug, description) VALUES (?, ?, ?)`, cat);
  }

  // Default Jobs - Start clean (No placeholder jobs)
  // Jobs can be added via the Admin CMS "+ Post New Job" console

  // Default Insights (Synced with Frontend & Admin CMS)
  const articles = [
    [
      'new-home-cinema-construction',
      'New Home Cinema Construction',
      'Home Cinema',
      'home-cinema',
      '5 July 2021',
      '6 min read',
      'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1200&q=80',
      1,
      'A practical, engineering-led look at constructing a dedicated private cinema from bare studs to final acoustic calibration and 4K projection.',
      '# Building Beyond the Screen: The Anatomy of a Private Cinema\n\nConstructing a dedicated home cinema requires an intricate harmony between architectural room shaping, sound isolation, and precision audiovisual engineering. Long before projectors are unboxed or speakers positioned, the structural shell of the room dictates the limits of acoustic performance.\n\n> "A true cinema experience is not determined by screen size alone, but by how completely the room disappears when the lights go down."\n\n## 1. Room Geometry and Acoustic Isolation\nParallel walls create standing sound waves and flutter echoes that muddy dialogue and degrade bass response. By constructing decoupled stud walls, installing resilient channel dampeners, and applying dual-layer drywall with acoustic compound, we ensure low-frequency vibrations remain inside the room without disturbing adjacent living areas.\n\n## 2. Sightline Geometry and Display Optimization\nWhether deploying a micro-perforated acoustically transparent screen with behind-display speaker arrays or a high-contrast ambient-light-rejecting (ALR) laser projection system, seating tiers and viewing angles must adhere to SMPTE and THX immersion standards.\n\n## 3. Hidden Architectural Acoustics & Integrated Control\nCustom fabric-wrapped acoustic panels, bass traps, and quadratic diffusers are integrated flush into wall architecture. Combined with single-touch automation keypads, initiating a movie smoothly closes motorized blackout drapery, sets the HVAC to silent whisper mode, and gently dims floor pathway illumination.',
      JSON.stringify([
        { id: "anatomy", title: "Anatomy of a Private Cinema", level: 1 },
        { id: "acoustics", title: "1. Room Geometry & Isolation", level: 2 },
        { id: "sightlines", title: "2. Sightline Geometry & Display", level: 2 },
        { id: "integration", title: "3. Hidden Acoustics & Control", level: 2 }
      ]),
      'New Home Cinema Construction | Hysys Insights',
      'A practical, engineering-led look at constructing a dedicated private cinema from bare studs to final acoustic calibration and 4K projection.',
      'published',
      245
    ],
    [
      'home-cinema-matching-acoustics-interior-solution',
      'Home Cinema with Matching Acoustics & Interior Solution',
      'Home Cinema',
      'home-cinema',
      '22 May 2021',
      '5 min read',
      'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80',
      0,
      'How custom fabric acoustic wall treatments and interior styling can deliver studio-grade sound without compromising on interior luxury.',
      '# Seamless Aesthetic and Acoustic Fusion\n\nHistorically, acoustic treatment meant unsightly foam wedges or industrial panels that clashed with high-end residential interiors. Today, HYSYS designs bespoke acoustic wall systems engineered to match exact interior palette choices, architectural moldings, and hidden lighting coves.\n\n> "High-performance audio treatment should elevate the visual elegance of a room, not compromise it."\n\n## Engineered Reflection and Absorption\nBy mapping the early reflection points of multi-channel Dolby Atmos configurations, acoustic absorption panels are positioned precisely where they absorb harsh high-frequency reflections, while diffusers scatter sound energy evenly across luxury seating rows.',
      JSON.stringify([
        { id: "fusion", title: "Aesthetic & Acoustic Fusion", level: 1 },
        { id: "reflection", title: "Engineered Reflection & Absorption", level: 2 }
      ]),
      'Home Cinema with Matching Acoustics | Hysys Insights',
      'How custom fabric acoustic wall treatments and interior styling can deliver studio-grade sound without compromising on interior luxury.',
      'published',
      180
    ],
    [
      'intelligent-meeting-rooms-changing-pace-of-work',
      'How intelligent meeting rooms are changing the pace of work',
      'AV Technology',
      'av-technology',
      '04 August 2026',
      '4 min read',
      'https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=1200&q=80',
      0,
      'Frictionless one-touch conferencing, intelligent beamforming microphones, and AI auto-framing cameras are removing technological friction from hybrid enterprise collaboration.',
      '# The Modern Hybrid Workplace Demands Simplicity\n\nEnterprise teams lose an estimated 10 to 12 minutes at the start of every meeting fumbling with adapters, audio settings, and display sources. Intelligent meeting rooms eliminate this latency through automated room presence detection and native Teams / Zoom Rooms touch controls.\n\n> "When meeting room technology works seamlessly, teams focus entirely on decision-making rather than troubleshooting."\n\n## Intelligent Audio Beamforming and Auto-Tracking\nCeiling tile microphone arrays with dynamic steerable pickup zones isolate speech while ignoring keyboard clicks and HVAC rumble. Paired with PTZ cameras that follow the active speaker, remote participants enjoy the same visual intimacy as in-person attendees.',
      JSON.stringify([
        { id: "simplicity", title: "Hybrid Workplace Simplicity", level: 1 },
        { id: "beamforming", title: "Beamforming & Auto-Tracking", level: 2 }
      ]),
      'Intelligent Meeting Rooms | Hysys Insights',
      'Frictionless one-touch conferencing, intelligent beamforming microphones, and AI auto-framing cameras for hybrid collaboration.',
      'published',
      165
    ],
    [
      'beyond-convenience-considered-approach-to-home-automation',
      'Beyond convenience: a considered approach to home automation',
      'Smart Home',
      'smart-home',
      '04 August 2026',
      '5 min read',
      'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80',
      0,
      'Why smart home automation should anticipate human needs through scheduled circadian lighting, motorized shading, and unified architectural keypads.',
      '# Automation That Anticipates, Rather Than Distracts\n\nSmart home systems shouldn’t mean managing a dozen disconnected phone apps. A truly intelligent residence operates in the background, subtly adjusting color temperatures according to the sun’s angle and gently lowering motorized solar shades during peak heat hours.\n\n> "True luxury in smart automation is defined by how effortlessly a home adapts to your daily routine without requiring manual intervention."\n\n## Unified Keypads Replacing Wall Clutter\nBy replacing banks of switches and thermostat dials with custom-engraved architectural keypads, homeowners enjoy single-touch scenes such as "Good Morning", "Entertain", and "Goodnight".',
      JSON.stringify([
        { id: "anticipation", title: "Anticipatory Automation", level: 1 },
        { id: "keypads", title: "Unified Architectural Keypads", level: 2 }
      ]),
      'Considered Home Automation | Hysys Insights',
      'Why smart home automation should anticipate human needs through scheduled circadian lighting and unified keypads.',
      'published',
      192
    ],
    [
      'what-turns-a-cinema-room-into-a-true-private-theatre',
      'What turns a cinema room into a true private theatre',
      'Home Cinema',
      'home-cinema',
      '04 August 2026',
      '5 min read',
      'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1200&q=80',
      0,
      'The critical difference between hanging a large television and engineering an immersive private theater with calibrated DCI-P3 color and multi-subwoofer bass management.',
      '# The Precision of Cinema Engineering\n\nCreating the emotional resonance of a true cinematic experience requires exacting standards: zero-glare acoustic velvet finishes, calibrated multi-subwoofer DSP tuning for uniform bass across all seats, and reference-level sound pressure without distortion.\n\n> "Cinema is about emotional immersion. When sound and image align with reference fidelity, you are transported into the story."',
      JSON.stringify([
        { id: "precision", title: "Cinema Engineering Precision", level: 1 }
      ]),
      'Private Theatre Engineering | Hysys Insights',
      'The critical difference between hanging a large TV and engineering an immersive private theater.',
      'published',
      155
    ],
    [
      'the-evolution-of-dolby-atmos-in-private-cinemas',
      'The Evolution of Dolby Atmos in Private Cinemas: Acoustic Precision & Spatial Calibration',
      'Home Cinema',
      'home-cinema',
      'August 15, 2026',
      '6 min read',
      'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1200&q=80',
      1,
      'Discover how modern private cinemas leverage 3D audio object mapping, active room calibration, and discrete multi-subwoofer arrays to recreate reference master sound.',
      '# The Evolution of Dolby Atmos in Luxury Private Cinemas\n\nIn the realm of high-end home cinema, achieving truly immersive audio requires far more than placing additional speakers around a room. **Dolby Atmos** represents an object-based paradigm shift where audio engineers place sound objects precisely in 3D coordinate space.\n\n## 1. Object-Based Audio vs. Traditional Channel Beds\nUnlike legacy 5.1 or 7.1 channel-based audio where audio is mixed strictly for specific speakers, object-based audio treats individual sonic elements as discrete metadata tracks.\n\n> "Reference cinema is not about sheer volume; it is about absolute dynamic fidelity and micro-detail resolution."\n\n## 2. Multi-Subwoofer Acoustic Calibration & WaveForming\nLow-frequency standing waves create destructive room modes and uneven bass response. Modern installations incorporate Trinnov WaveForming and active acoustic cancellation.',
      JSON.stringify([
        { id: "1-object-based-audio-vs-traditional-channel-beds", title: "1. Object-Based Audio vs Channel Beds", level: 2 },
        { id: "2-multi-subwoofer-acoustic-calibration", title: "2. Acoustic Calibration & Bass Arrays", level: 2 }
      ]),
      'Dolby Atmos in Private Cinemas | Hysys Technologies',
      'Learn how Hysys Technologies engineers bespoke private cinemas with Dolby Atmos spatial calibration and advanced acoustics.',
      'published',
      142
    ],
    [
      'smart-home-automation-trends-2026',
      'Architectural Smart Automation: Matter, KNX, and AI-Driven Circadian Environments',
      'Smart Automation',
      'smart-automation',
      'August 08, 2026',
      '5 min read',
      'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80',
      1,
      'Explore how unified control protocols and predictive AI are transforming modern luxury estates into responsive, intuitive living spaces.',
      '# Architectural Smart Automation: The 2026 Paradigm\n\nLuxury living environments are transitioning from reactive systems to context-aware predictive environments.\n\n## Seamless Protocol Unification\nWith the convergence of Matter, Thread, and robust wired KNX/DALI backbones, modern smart homes achieve enterprise-grade reliability with zero latency.',
      JSON.stringify([
        { id: "seamless-protocol-unification", title: "Seamless Protocol Unification", level: 2 }
      ]),
      'Architectural Smart Automation Trends | Hysys',
      'Explore smart automation trends, Matter protocol integration, and circadian lighting systems with Hysys Technologies.',
      'published',
      98
    ]
  ];
  for (const art of articles) {
    sqliteDb.run(
      `INSERT OR IGNORE INTO insights (slug, title, category, categorySlug, date, readTime, featuredImage, isFeatured, excerpt, content, toc, seoTitle, seoDescription, status, views_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      art
    );
  }

  // Default Services & Solutions Catalog
  const services = [
    [
      'av-design',
      'AV Design & Consulting',
      'Architectural Synergy',
      'Thoughtful technology planning connecting space requirements with sensory experience.',
      'Comprehensive technology planning evaluating acoustics, sightlines, architectural constraints, and user workflows to produce detailed conceptual schematics.',
      'https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=1200&q=80',
      'design',
      JSON.stringify(['Space Planning', 'AV Strategy', 'System Design', 'Technology Consulting']),
      1,
      'published'
    ],
    [
      'system-engineering',
      'System Engineering',
      'Technical Precision',
      'Transforming technology requirements into reliable, scalable systems.',
      'Detailed engineering delivering single-line signal flow schematics, equipment schedules, thermal calculations, and rack layout elevations.',
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
      'engineering',
      JSON.stringify(['System Architecture', 'Signal Flow', 'Equipment Planning', 'Technical Documentation']),
      2,
      'published'
    ],
    [
      'av-integration',
      'AV Integration',
      'Unified Systems',
      'Fusing displays, audio, conferencing, control and automation into one environment.',
      'Complete integration bridging disparate hardware and software ecosystems into intuitive, single-touch interfaces.',
      'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1200&q=80',
      'integration',
      JSON.stringify(['Displays', 'Audio', 'Video Conferencing', 'Control', 'Automation']),
      3,
      'published'
    ],
    [
      'installation-commissioning',
      'Installation & Commissioning',
      'Craftsmanship',
      'Precision physical installation and acoustic/optical calibration.',
      'Certified technicians handle structured cabling, precision mounting, and exact acoustic/optical alignment ensuring components perform as intended.',
      'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80',
      'installation',
      JSON.stringify(['Installation', 'Configuration', 'Testing', 'Commissioning']),
      4,
      'published'
    ],
    [
      'programming-automation',
      'Programming & Automation',
      'Smart Spaces',
      'Intelligent control experiences that make complex technology effortless to operate.',
      'Custom UI design for touchpanels, keypads, and automated scheduling coordinating AV, lighting, and shading in response to human presence.',
      'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80',
      'automation',
      JSON.stringify(['Room Control', 'Automation', 'Scenes', 'Lighting', 'AV Control']),
      5,
      'published'
    ],
    [
      'testing-handover',
      'Testing & Handover',
      'Quality Assured',
      'Rigorous calibration, documentation, and client team onboarding.',
      'Every system is tested, calibrated, and prepared for handover with as-built documentation packages and warranty certifications.',
      'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80',
      'testing',
      JSON.stringify(['Testing', 'Calibration', 'Training', 'Documentation', 'Handover']),
      6,
      'published'
    ],
    [
      'support-maintenance',
      'Support & Maintenance',
      'Long-term Reliability',
      'Proactive system monitoring and dedicated technical assistance.',
      'Ongoing preventative maintenance, SLA support agreements, rapid dispatch, and lifecycle firmware management.',
      'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1200&q=80',
      'support',
      JSON.stringify(['Technical Support', 'Maintenance', 'System Health', 'Troubleshooting', 'Upgrades']),
      7,
      'published'
    ],
    [
      'home-cinema',
      'Private Screening Rooms & Home Cinema',
      'Cinematic Excellence',
      'Reference-grade 4K/8K HDR visuals and Dolby Atmos spatial audio calibrated to studio precision.',
      'Immersive projection, reference architectural audio, and acoustic isolation engineered around the ultimate luxury private cinema experience.',
      'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1200&q=80',
      'cinema',
      JSON.stringify(['Architectural 3D Acoustic Simulation', 'Commercial-Grade Sound Isolation', 'Concealed High-Fidelity Audio Enclosures']),
      8,
      'published'
    ],
    [
      'corporate-av',
      'Corporate AV & Boardroom Integration',
      'Enterprise Collaboration',
      'Mission-critical conferencing and collaboration environments designed for clarity.',
      'Unified enterprise communications, beamforming ceiling audio arrays, and seamless one-touch Microsoft Teams / Zoom Room integrations.',
      'https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=1200&q=80',
      'corporate',
      JSON.stringify(['Intelligent Camera Tracking', 'Beamforming Microphone Arrays', 'One-Touch Meeting Start']),
      9,
      'published'
    ],
    [
      'lighting-solutions',
      'Intelligent Architectural Lighting',
      'Atmospheric Luxury',
      'Circadian rhythm lighting and automated scene recall transforming how spaces feel.',
      'Tunable white, DALI-2 protocols, and architectural fixture automation synchronized with natural daylight cycles.',
      'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80',
      'lighting',
      JSON.stringify(['Circadian Rhythm Tuning', 'DALI-2 Protocol Integration', 'Architectural Scene Presets']),
      10,
      'published'
    ],
    [
      'video-walls',
      'High-Impact Video Walls',
      'Visual Scale',
      'Direct-view LED and ultra-narrow bezel displays engineered for command and retail impact.',
      'High-density microLED video walls delivering ultra-high contrast, zero-latency processing, and 24/7 mission-critical reliability.',
      'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80',
      'videowall',
      JSON.stringify(['Direct-View MicroLED Displays', 'Zero-Latency Video Processing', '24/7 Mission-Critical Reliability']),
      11,
      'published'
    ]
  ];
  // Ensure image column exists on services table before inserting
  sqliteDb.run(`ALTER TABLE services ADD COLUMN image TEXT;`, () => {
    for (const s of services) {
      sqliteDb.run(
        `INSERT OR REPLACE INTO services (slug, title, badge, tagline, description, image, icon_key, features, order_index, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        s
      );
    }
  });

  // Default Testimonials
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
    ]
  ];
  for (const t of testimonials) {
    sqliteDb.run(
      `INSERT OR IGNORE INTO testimonials (name, role, quote, avatar, rating, department, order_index, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      t
    );
  }

  // Official Global Settings
  const settings = [
    ['company_name', 'Hysys AV Technologies Private Limited', 'general'],
    ['company_phone', '+91 94888 75459', 'general'],
    ['company_email', 'info@hysys.in', 'general'],
    ['support_email', 'support@hysys.in', 'general'],
    ['careers_email', 'careers@hysys.in', 'general'],
    ['office_address', '23, First Floor, Kongu Nagar, Ramanathapuram, Coimbatore, Tamil Nadu, India - 641045', 'general'],
    ['announcement_banner_enabled', 'true', 'general'],
    ['announcement_banner_text', 'Bespoke AV Integration & Architectural Automation for Enterprise & Luxury Residences.', 'general'],
    ['announcement_banner_link', '/experience', 'general'],
    ['stat1_num', '10+', 'stats'],
    ['stat1_label', 'Years Engineering Mastery', 'stats'],
    ['stat1_desc', 'Specialized in mission-critical commercial & luxury residential spaces.', 'stats'],
    ['stat2_num', '500+', 'stats'],
    ['stat2_label', 'Enterprise & Luxury Spaces', 'stats'],
    ['stat2_desc', 'Boardrooms, NOCs, private screening theatres and automated architectural estates.', 'stats'],
    ['stat3_num', '100%', 'stats'],
    ['stat3_label', 'Certified Global Protocols', 'stats'],
    ['stat3_desc', 'Certified across Crestron Master, KNX International, Dante Level 3 and THX.', 'stats'],
    ['stat4_num', '24/7', 'stats'],
    ['stat4_label', 'Proactive System Monitoring', 'stats'],
    ['stat4_desc', 'Telemetry diagnostics, remote management and dedicated field engineering.', 'stats']
  ];
  for (const st of settings) {
    sqliteDb.run(`INSERT OR REPLACE INTO settings (key_name, key_value, group_name) VALUES (?, ?, ?)`, st);
  }
}

/**
 * Universal Unified Query API
 */
const db = {
  getDbType() {
    return dbType;
  },

  async query(sql, params = []) {
    if (dbType === 'mysql') {
      try {
        const [rows] = await pool.query(sql, params);
        return rows;
      } catch (err) {
        if (err.code === 'ECONNRESET' || err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ETIMEDOUT') {
          console.warn('[DB] Connection dropped, retrying query...');
          const [rows] = await pool.query(sql, params);
          return rows;
        }
        throw err;
      }
    }

    // SQLite
    return new Promise((resolve, reject) => {
      // Normalize parameterized queries for sqlite if needed (both use ? by default)
      const trimmed = sql.trim().toUpperCase();
      if (trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA') || trimmed.startsWith('EXPLAIN')) {
        sqliteDb.all(sql, params, (err, rows) => {
          if (err) return reject(err);
          resolve(rows);
        });
      } else {
        sqliteDb.run(sql, params, function (err) {
          if (err) return reject(err);
          resolve({ insertId: this.lastID, affectedRows: this.changes });
        });
      }
    });
  },

  async getOne(sql, params = []) {
    const rows = await this.query(sql, params);
    return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  },

  async getAll(sql, params = []) {
    const rows = await this.query(sql, params);
    return Array.isArray(rows) ? rows : [];
  },

  async execute(sql, params = []) {
    return this.query(sql, params);
  }
};

module.exports = {
  initDatabase,
  db
};
