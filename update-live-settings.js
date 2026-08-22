const { initDatabase, db } = require('./database/db');

async function updateLiveSettings() {
  await initDatabase();
  console.log('[DB Connected] Updating settings...');

  const settingsMap = {
    company_name: 'Hysys AV Technologies Private Limited',
    company_phone: '+91 94888 75459',
    company_email: 'info@hysys.in',
    support_email: 'support@hysys.in',
    careers_email: 'careers@hysys.in',
    office_address: '23, First Floor, Kongu Nagar, Ramanathapuram, Coimbatore, Tamil Nadu, India - 641045',
    announcement_banner_text: 'Bespoke AV Integration & Architectural Automation for Enterprise & Luxury Residences.',
    announcement_banner_link: '/experience'
  };

  for (const [key, val] of Object.entries(settingsMap)) {
    const existing = await db.getOne('SELECT key_name FROM settings WHERE key_name = ?', [key]);
    if (existing) {
      await db.execute('UPDATE settings SET key_value = ? WHERE key_name = ?', [val, key]);
    } else {
      await db.execute('INSERT INTO settings (key_name, key_value, group_name) VALUES (?, ?, ?)', [key, val, 'general']);
    }
  }

  console.log('✅ Settings successfully updated in live MySQL database!');
  process.exit(0);
}

updateLiveSettings().catch((err) => {
  console.error('Error updating settings:', err);
  process.exit(1);
});
