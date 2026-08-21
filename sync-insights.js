const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'hysys.sqlite');
const db = new sqlite3.Database(dbPath);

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
  ]
];

db.serialize(() => {
  const stmt = db.prepare(`INSERT OR IGNORE INTO insights (slug, title, category, categorySlug, date, readTime, featuredImage, isFeatured, excerpt, content, toc, seoTitle, seoDescription, status, views_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const art of articles) {
    stmt.run(art);
  }
  stmt.finalize(() => {
    db.all('SELECT id, slug, title, category, status FROM insights', (err, rows) => {
      if (err) {
        console.error('Error querying insights:', err);
      } else {
        console.log(`Successfully synced! Total insights in DB now: ${rows.length}`);
        console.table(rows);
      }
      db.close();
    });
  });
});
