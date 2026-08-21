const mysql = require('mysql2/promise');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const n = (val, fallback = null) => (val === undefined || val === null ? fallback : val);

async function syncAllToMonsterAsp() {
  console.log('--- Syncing Local Data to MonsterASP MySQL Database ---');

  const mysqlConn = await mysql.createConnection({
    host: 'db64656.public.databaseasp.net',
    port: 3306,
    user: 'db64656',
    password: process.env.DB_PASSWORD || '201064540171@HA',
    database: 'db64656'
  });

  const sqliteDb = new sqlite3.Database(path.join(__dirname, 'data', 'hysys.sqlite'));

  const getSqliteRows = (query) => {
    return new Promise((resolve, reject) => {
      sqliteDb.all(query, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  };

  try {
    // 1. Sync Categories
    const categories = await getSqliteRows('SELECT * FROM categories');
    console.log(`Syncing ${categories.length} categories...`);
    for (const c of categories) {
      await mysqlConn.execute(
        `INSERT INTO categories (id, name, slug, description) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description)`,
        [n(c.id), n(c.name), n(c.slug), n(c.description, '')]
      );
    }

    // 2. Sync Insights
    const insights = await getSqliteRows('SELECT * FROM insights');
    console.log(`Syncing ${insights.length} insights articles...`);
    for (const i of insights) {
      const catSlug = i.categorySlug || i.category_slug || (i.category ? i.category.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'home-cinema');
      const readTime = i.readTime || i.read_time || '5 min read';
      const featImg = i.featuredImage || i.featured_image || 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=1200&q=80';
      const isFeat = i.isFeatured !== undefined ? i.isFeatured : (i.is_featured !== undefined ? i.is_featured : 0);
      const seoTitle = i.seoTitle || i.seo_title || i.title;
      const seoDesc = i.seoDescription || i.seo_description || (i.excerpt || '').slice(0, 160);

      await mysqlConn.execute(
        `INSERT INTO insights (id, slug, title, category, categorySlug, date, readTime, featuredImage, isFeatured, excerpt, content, seoTitle, seoDescription, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE title=VALUES(title), category=VALUES(category), categorySlug=VALUES(categorySlug), date=VALUES(date), readTime=VALUES(readTime), featuredImage=VALUES(featuredImage), isFeatured=VALUES(isFeatured), excerpt=VALUES(excerpt), content=VALUES(content), status=VALUES(status)`,
        [
          n(i.id),
          n(i.slug),
          n(i.title),
          n(i.category, 'Home Cinema'),
          catSlug,
          n(i.date, 'August 2026'),
          readTime,
          featImg,
          isFeat ? 1 : 0,
          n(i.excerpt, ''),
          n(i.content, ''),
          seoTitle,
          seoDesc,
          n(i.status, 'published')
        ]
      );
    }

    // 3. Sync Services
    const services = await getSqliteRows('SELECT * FROM services');
    console.log(`Syncing ${services.length} services...`);
    for (const s of services) {
      await mysqlConn.execute(
        `INSERT INTO services (id, slug, title, badge, tagline, description, image, icon_key, specs, features, order_index, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE title=VALUES(title), badge=VALUES(badge), tagline=VALUES(tagline), description=VALUES(description), image=VALUES(image), icon_key=VALUES(icon_key), specs=VALUES(specs), features=VALUES(features), order_index=VALUES(order_index), status=VALUES(status)`,
        [
          n(s.id),
          n(s.slug),
          n(s.title),
          n(s.badge, 'Engineering Excellence'),
          n(s.tagline, '01 / DESIGN'),
          n(s.description, ''),
          n(s.image, ''),
          n(s.icon_key, 'Cpu'),
          typeof s.specs === 'string' ? s.specs : JSON.stringify(s.specs || {}),
          typeof s.features === 'string' ? s.features : JSON.stringify(s.features || []),
          n(s.order_index, 0),
          n(s.status, 'published')
        ]
      );
    }

    // 4. Sync Testimonials
    const testimonials = await getSqliteRows('SELECT * FROM testimonials');
    console.log(`Syncing ${testimonials.length} testimonials...`);
    for (const t of testimonials) {
      await mysqlConn.execute(
        `INSERT INTO testimonials (id, name, role, quote, avatar, rating, department, order_index, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name=VALUES(name), role=VALUES(role), quote=VALUES(quote), avatar=VALUES(avatar), rating=VALUES(rating), department=VALUES(department), status=VALUES(status)`,
        [
          n(t.id),
          n(t.name),
          n(t.role, ''),
          n(t.quote, ''),
          n(t.avatar, ''),
          n(t.rating, 5),
          n(t.department, 'Architecture'),
          n(t.order_index, 0),
          n(t.status, 'published')
        ]
      );
    }

    // 5. Sync Inquiries
    const inquiries = await getSqliteRows('SELECT * FROM inquiries');
    console.log(`Syncing ${inquiries.length} inquiries...`);
    for (const inq of inquiries) {
      await mysqlConn.execute(
        `INSERT INTO inquiries (id, name, email, phone, service, message, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status=VALUES(status)`,
        [n(inq.id), n(inq.name), n(inq.email), n(inq.phone, null), n(inq.service, 'General'), n(inq.message, ''), n(inq.status, 'New')]
      );
    }

    console.log('\n🎉 ALL DATA SUCCESSFULLY SYNCED TO MONSTERASP MYSQL DATABASE!');

    // Show row counts
    const [tCounts] = await mysqlConn.query('SHOW TABLES');
    for (const tableObj of tCounts) {
      const tableName = Object.values(tableObj)[0];
      const [rows] = await mysqlConn.query(`SELECT COUNT(*) as count FROM \`${tableName}\``);
      console.log(`MonsterASP Table '${tableName}': ${rows[0].count} rows`);
    }

  } catch (err) {
    console.error('Sync error:', err);
  } finally {
    sqliteDb.close();
    await mysqlConn.end();
  }
}

syncAllToMonsterAsp();
