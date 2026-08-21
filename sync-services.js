const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'hysys.sqlite');
const db = new sqlite3.Database(dbPath);

const services = [
  [
    'av-design-consulting',
    'AV Design & Consulting',
    'Architectural Synergy',
    '01 / DESIGN',
    'Thoughtful technology planning that connects the requirements of the space with the right AV experience. We evaluate acoustics, sightlines, architectural constraints, and user workflows to produce comprehensive conceptual designs.',
    'Layers',
    JSON.stringify({ Deliverables: 'Acoustic modeling, sightline analysis, spatial CAD layouts', Approach: 'Human-centric architecture & AV synergy' }),
    JSON.stringify(['Space Planning', 'AV Strategy', 'System Design', 'Technology Consulting']),
    1,
    'published'
  ],
  [
    'system-engineering',
    'System Engineering',
    'Technical Precision',
    '02 / ENGINEERING',
    'Detailed engineering that transforms technology requirements into reliable, scalable and integrated systems. Our team drafts precise single-line signal flow schematics, equipment schedules, thermal calculations, and rack layout elevations.',
    'Cpu',
    JSON.stringify({ Schematics: 'Full AutoCAD / Revit signal flow & single-line diagrams', Reliability: 'Thermal load calculation & redundant power architecture' }),
    JSON.stringify(['System Architecture', 'Signal Flow', 'Equipment Planning', 'Technical Documentation']),
    2,
    'published'
  ],
  [
    'av-integration',
    'AV Integration',
    'Unified Systems',
    '03 / INTEGRATION',
    'Complete integration of displays, audio, conferencing, control and automation into one seamless technology environment. We bridge disparate hardware and software ecosystems into intuitive, single-touch interfaces.',
    'Monitor',
    JSON.stringify({ Ecosystems: 'Crestron, Q-SYS, Extron, Dante, Biamp, Shure, Lutron', Display: 'Direct-View LED, Laser Projection, Interactive Panels' }),
    JSON.stringify(['Displays', 'Audio', 'Video Conferencing', 'Control', 'Automation']),
    3,
    'published'
  ],
  [
    'installation-commissioning',
    'Installation & Commissioning',
    'Craftsmanship',
    '04 / INSTALLATION',
    'Professional installation, configuration and commissioning designed to ensure every component performs as intended. Certified technicians handle structured cabling, precision mounting, and exact acoustic/optical alignment.',
    'Tool',
    JSON.stringify({ Standards: 'InfoComm / AVIXA CTS-I certified installation', Calibration: 'ISF video calibration & Dirac Live audio DSP alignment' }),
    JSON.stringify(['Installation', 'Configuration', 'Testing', 'Commissioning']),
    4,
    'published'
  ],
  [
    'programming-automation',
    'Programming & Automation',
    'Smart Spaces',
    '05 / AUTOMATION',
    'Intelligent control experiences that make complex technology simple to use. Custom UI design for touchpanels, keypads, and automated scheduling that coordinates AV, lighting, and shading in response to human presence.',
    'Sliders',
    JSON.stringify({ Platforms: 'Crestron SIMPL#/HTML5, KNX, Control4, Savant, Lutron QSX', Features: 'One-touch meeting start, circadian rhythm scenes, occupancy triggers' }),
    JSON.stringify(['Room Control', 'Automation', 'Scenes', 'Lighting', 'AV Control']),
    5,
    'published'
  ],
  [
    'testing-handover',
    'Testing & Handover',
    'Quality Assured',
    '06 / DELIVERY',
    'Every system is rigorously tested, calibrated and prepared for a smooth handover to the people who will use it. Includes comprehensive client training, as-built documentation packages, and warranty certifications.',
    'CheckCircle',
    JSON.stringify({ Documentation: 'Full As-Built drawing set, cable schedules, IP lists, operational manuals', Training: 'End-user and facility management training sessions' }),
    JSON.stringify(['Testing', 'Calibration', 'Training', 'Documentation', 'Handover']),
    6,
    'published'
  ],
  [
    'support-maintenance',
    'Support & Maintenance',
    'Long-term Reliability',
    '07 / SUPPORT',
    'Ongoing technical support to help your technology environment perform reliably over time. Proactive remote monitoring, scheduled preventative maintenance visits, rapid SLA dispatch, and firmware lifecycle management.',
    'Headphones',
    JSON.stringify({ Coverage: '24/7 Remote telemetry monitoring & rapid on-site SLA response', Maintenance: 'Quarterly preventative maintenance, optical cleaning, firmware audits' }),
    JSON.stringify(['Technical Support', 'Maintenance', 'System Health', 'Troubleshooting', 'Upgrades']),
    7,
    'published'
  ]
];

db.serialize(() => {
  const stmt = db.prepare(`INSERT OR IGNORE INTO services (slug, title, badge, tagline, description, icon_key, specs, features, order_index, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const s of services) {
    stmt.run(s);
  }
  stmt.finalize(() => {
    db.all('SELECT id, slug, title, badge, status FROM services', (err, rows) => {
      if (err) {
        console.error('Error querying services:', err);
      } else {
        console.log(`Successfully synced! Total services in DB now: ${rows.length}`);
        console.table(rows);
      }
      db.close();
    });
  });
});
