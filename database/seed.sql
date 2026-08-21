-- ==============================================================================
-- HYSYS TECHNOLOGIES - INITIAL SEED DATA
-- Default Admin: admin / Admin@123456 (bcrypt hash: $2a$10$wL4PqgE9wJb9dsm2U5GvhegY8pT2BfvWjZqZ56g2uH65e6l8gB/eK)
-- ==============================================================================

-- Insert Default Administrator
INSERT INTO admins (username, email, password_hash, role)
SELECT 'admin', 'admin@hysys.com', '$2a$10$3zE2Q1Tz1l7f2dZkVy3z9uX4R9L0mQ8sA5nB7vC6xD1eF3gH5jK9y', 'superadmin'
WHERE NOT EXISTS (SELECT 1 FROM admins WHERE username = 'admin');

-- Insert Initial Categories
INSERT INTO categories (name, slug, description)
VALUES 
('Smart Automation', 'smart-automation', 'Next-generation smart automation protocols and IoT integrations for luxury spaces.'),
('Home Cinema', 'home-cinema', 'Bespoke acoustic design, projection systems, and immersive spatial cinema technology.'),
('Corporate AV', 'corporate-av', 'Enterprise conferencing, unified communications, and interactive boardrooms.'),
('Spatial Audio', 'spatial-audio', 'Dolby Atmos, high-fidelity architectural audio, and acoustic engineering.'),
('Architectural Lighting', 'architectural-lighting', 'Tunable circadian rhythm lighting, DALI control, and ambient aesthetics.')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Insert Sample Job Openings
INSERT INTO jobs (title, department, experienceLevel, location, jobType, summary, responsibilities, requirements, status, order_index)
VALUES 
(
  'Senior AV Systems Integration Engineer',
  'Engineering',
  '5+ Years',
  'Bangalore / On-site',
  'Full-time',
  'Lead high-end architectural AV and automation deployments for ultra-luxury residential and commercial projects.',
  '["Design, calibrate, and program high-end audio/video distribution systems (Crestron, Control4, Lutron, Savant).", "Perform on-site commissioning, speaker acoustic testing, and DSP configuration.", "Collaborate closely with architects, interior designers, and MEP contractors.", "Provide tier-3 technical escalation support and client handover training."]',
  '["Bachelor’s in Electrical / Electronics / Sound Engineering or equivalent experience.", "5+ years hands-on experience in high-end AV installation and control programming.", "Certifications in CTS-D, CTS-I, Crestron, or Control4 preferred.", "Deep understanding of Dante, audio DSPs, HDMI 2.1 matrixing, and DALI lighting."]',
  'published',
  1
),
(
  'Smart Automation Programmer (Crestron / KNX)',
  'Automation & Software',
  '3-5 Years',
  'Mumbai / Hybrid',
  'Full-time',
  'Develop sophisticated custom automation logic, touch-panel interfaces, and IoT protocols for flagship luxury installations.',
  '["Program Crestron SIMPL#/HTML5 and KNX automation controllers.", "Develop responsive custom UI touch panels for iOS/Android and in-wall displays.", "Integrate HVAC, smart shading, biometric security, and circadian lighting systems.", "Conduct rigorous QA and protocol testing prior to project site deployment."]',
  '["Proficiency in Crestron SIMPL Windows, SIMPL#, KNX ETS, or Lutron HomeWorks QSX.", "Strong background in networking (VLANs, multicast, IGMP snooping, TCP/IP).", "Demonstrated portfolio of completed luxury residential or corporate projects."]',
  'published',
  2
),
(
  'Acoustic Design & Spatial Audio Specialist',
  'Acoustics & Audio',
  '4+ Years',
  'Bangalore / Hyderabad',
  'Full-time',
  'Perform acoustic room modelling, reverberation decay analysis (RT60), and Dolby Atmos speaker layout calibration.',
  '["Conduct 3D acoustic simulation using EASE and Odeon software.", "Specify acoustic treatment fabrics, diffusers, bass traps, and sound isolation assemblies.", "Calibrate Dirac Live, Trinnov, and StormAudio spatial processors.", "Produce detailed acoustic reports and aesthetic integration blueprints."]',
  '["Degree in Acoustical Engineering, Physics, or Audio Production.", "Proven track record in high-end private screening rooms and studio acoustics.", "Mastery of measurement tools (SMAART, REW, Earthworks mics)."]',
  'published',
  3
)
ON DUPLICATE KEY UPDATE title=VALUES(title);

-- Insert Sample Insights & Articles
INSERT INTO insights (slug, title, category, categorySlug, date, readTime, featuredImage, isFeatured, excerpt, content, toc, seoTitle, seoDescription, status, views_count)
VALUES 
(
  'the-evolution-of-dolby-atmos-in-private-cinemas',
  'The Evolution of Dolby Atmos in Private Cinemas: Acoustic Precision & Spatial Calibration',
  'Home Cinema',
  'home-cinema',
  'August 15, 2026',
  '6 min read',
  'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1200&q=80',
  1,
  'Discover how modern private cinemas leverage 3D audio object mapping, active room calibration, and discrete multi-subwoofer arrays to recreate reference master sound.',
  '# The Evolution of Dolby Atmos in Luxury Private Cinemas\n\nIn the realm of high-end home cinema, achieving truly immersive audio requires far more than placing additional speakers around a room. **Dolby Atmos** represents an object-based paradigm shift where audio engineers place sound objects precisely in 3D coordinate space.\n\n## 1. Object-Based Audio vs. Traditional Channel Beds\nUnlike legacy 5.1 or 7.1 channel-based audio where audio is mixed strictly for specific speakers, object-based audio treats individual sonic elements (a helicopter circling overhead, rain falling on a canopy) as discrete metadata tracks.\n\n> "Reference cinema is not about sheer volume; it is about absolute dynamic fidelity and micro-detail resolution."\n\n## 2. Multi-Subwoofer Acoustic Calibration & WaveForming\nLow-frequency standing waves create destructive room modes and uneven bass response. Modern installations incorporate:\n\n- **Trinnov WaveForming** active acoustic cancellation\n- Balanced **Double Bass Array (DBA)** configurations\n- High-resolution DSP room calibration\n\n## 3. The Future of Immersive Architecture\nAs architectural audio transducers blend invisibly behind fabric walls and acoustic plaster, the listening experience becomes completely unobtrusive yet intensely cinematic.',
  '[{"id":"1-object-based-audio-vs-traditional-channel-beds","title":"1. Object-Based Audio vs Channel Beds","level":2},{"id":"2-multi-subwoofer-acoustic-calibration","title":"2. Acoustic Calibration & Bass Arrays","level":2},{"id":"3-the-future-of-immersive-architecture","title":"3. The Future of Immersive Architecture","level":2}]',
  'Dolby Atmos in Private Cinemas | Hysys Technologies',
  'Learn how Hysys Technologies engineers bespoke private cinemas with Dolby Atmos spatial calibration and advanced acoustics.',
  'published',
  142
),
(
  'smart-home-automation-trends-2026',
  'Architectural Smart Automation: Matter, KNX, and AI-Driven Circadian Environments',
  'Smart Automation',
  'smart-automation',
  'August 08, 2026',
  '5 min read',
  'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80',
  1,
  'Explore how unified control protocols and predictive AI are transforming modern luxury estates into responsive, intuitive living spaces.',
  '# Architectural Smart Automation: The 2026 Paradigm\n\nLuxury living environments are transitioning from reactive systems (tapping a screen to turn on a light) to **context-aware predictive environments**.\n\n## Seamless Protocol Unification\nWith the convergence of **Matter, Thread, and robust wired KNX/DALI backbones**, modern smart homes achieve enterprise-grade reliability with zero latency.\n\n## Circadian Rhythm Lighting\nBy dynamically shifting color temperature from warm 2200K morning amber to 5000K daylight and back to candle-warm evening tones, human wellness and sleep cycles are naturally enhanced.',
  '[{"id":"seamless-protocol-unification","title":"Seamless Protocol Unification","level":2},{"id":"circadian-rhythm-lighting","title":"Circadian Rhythm Lighting","level":2}]',
  'Architectural Smart Automation Trends | Hysys',
  'Explore smart automation trends, Matter protocol integration, and circadian lighting systems with Hysys Technologies.',
  'published',
  98
)
ON DUPLICATE KEY UPDATE title=VALUES(title);

-- Insert Services
INSERT INTO services (slug, title, badge, tagline, description, icon_key, specs, features, order_index, status)
VALUES 
(
  'home-cinema-acoustics',
  'Private Screening Rooms & Home Cinema',
  'Cinematic Excellence',
  'Reference-grade 4K/8K HDR visuals and Dolby Atmos spatial audio calibrated to studio precision.',
  'We engineer turnkey private screening rooms with custom acoustic modeling, bespoke ergonomic seating, motorized masking screens, and laser projection.',
  'Film',
  '{"Visuals":"Native 4K / 8K Laser Projection","Audio":"Dolby Atmos 9.4.6 / 11.4.8 Layouts","Calibration":"Dirac Live & Trinnov Optimizer","Acoustics":"Bespoke Fabric Walls & Bass Traps"}',
  '["Architectural 3D Acoustic Simulation","Commercial-Grade Sound Isolation Assemblies","Concealed High-Fidelity Audio Enclosures","Custom Automated Lighting & Motorized Seating Integration"]',
  1,
  'published'
),
(
  'smart-home-automation',
  'Intelligent Home Automation',
  'Seamless Living',
  'Intuitive centralized control orchestrating lighting, climate, entertainment, and biometric security.',
  'Unify every system in your estate through bespoke touchscreen interfaces, mobile dashboards, and intelligent schedule automation.',
  'Cpu',
  '{"Protocols":"KNX, Crestron, Lutron, Matter","Interface":"Custom In-Wall Glass Panels & Mobile Apps","Security":"Encrypted Local Bus Architecture"}',
  '["One-touch scene recall (Cinema, Dinner, Goodnight, Away)","Smart HVAC and motorized shading synchronicity","Multi-zone whole-home high-res audio distribution","Automated power management and energy optimization"]',
  2,
  'published'
),
(
  'corporate-av-solutions',
  'Enterprise & Corporate AV Integration',
  'Unified Collaboration',
  'Frictionless video conferencing, immersive boardrooms, and networked digital signage.',
  'Empower modern global teams with crystal-clear audio conferencing, AI-powered camera tracking, and ultra-reliable presentation systems.',
  'Briefcase',
  '{"Platform":"Microsoft Teams Rooms / Zoom Rooms certified","Video":"4K Ultra-HD Laser Interactive Displays","Audio":"Beamforming Ceiling Microphone Arrays"}',
  '["Acoustically tuned executive boardrooms","Zero-touch wireless presentation & screen sharing","Centralized IT device management and remote monitoring","Scalable town hall and auditorium AV systems"]',
  3,
  'published'
)
ON DUPLICATE KEY UPDATE title=VALUES(title);

-- Insert Testimonials
INSERT INTO testimonials (name, role, quote, avatar, rating, department, order_index, status)
VALUES 
(
  'Rajesh Varma',
  'Architect & Principal, Studio Forma',
  'Hysys Technologies transformed our luxury villa project. Their precision in acoustic integration without compromising the interior aesthetics was truly world-class.',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
  5,
  'Residential Architecture',
  1,
  'published'
),
(
  'Meera Krishnan',
  'Chief Technology Officer, Horizon Enterprises',
  'Our flagship boardroom upgrade was executed flawlessly. The beamforming ceiling audio and one-touch Teams integration have eliminated every hybrid meeting friction.',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
  5,
  'Corporate Solutions',
  2,
  'published'
)
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Insert Site Settings
INSERT INTO settings (key_name, key_value, group_name)
VALUES 
('company_name', 'Hysys Technologies Pvt. Ltd.', 'company'),
('company_phone', '+91 (80) 4567-8900', 'contact'),
('company_email', 'contact@hysys.com', 'contact'),
('support_email', 'support@hysys.com', 'contact'),
('careers_email', 'careers@hysys.com', 'contact'),
('office_address', 'Level 4, Hysys Tech Park, Outer Ring Road, Bangalore - 560103, India', 'contact'),
('announcement_banner_enabled', 'true', 'banner'),
('announcement_banner_text', '✨ Experience our newly launched Bangalore Experience Centre - Book a Private Demo', 'banner'),
('announcement_banner_link', '/contact', 'banner'),
('metric_projects_completed', '450+', 'metrics'),
('metric_luxury_cinemas', '180+', 'metrics'),
('metric_client_satisfaction', '99.4%', 'metrics'),
('metric_industry_awards', '24', 'metrics'),
('social_linkedin', 'https://linkedin.com/company/hysys-technologies', 'social'),
('social_instagram', 'https://instagram.com/hysys_technologies', 'social'),
('social_youtube', 'https://youtube.com/@hysystechnologies', 'social')
ON DUPLICATE KEY UPDATE key_value=VALUES(key_value);
