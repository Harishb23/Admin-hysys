const express = require('express');
const router = express.Router();
const { db } = require('../database/db');
const { sendSuccess, sendError } = require('../middleware/errorHandler');
const { authenticateToken, requireRole } = require('../middleware/auth');

function parseJson(val, fallback = []) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch (e) {
    return fallback;
  }
}

function formatArticle(art) {
  if (!art) return null;
  return {
    ...art,
    isFeatured: Boolean(art.isFeatured),
    toc: parseJson(art.toc, [])
  };
}

function generateSlug(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

/* ==========================================================================
   PUBLIC INSIGHTS / BLOG ENDPOINTS
   ========================================================================== */

/**
 * GET /api/insights/categories
 * List all categories
 */
router.get('/categories', async (req, res, next) => {
  try {
    const categories = await db.getAll('SELECT * FROM categories ORDER BY name ASC');
    return sendSuccess(res, categories, 'Categories retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/insights
 * List published articles with pagination, category filter, and search
 */
router.get('/', async (req, res, next) => {
  try {
    const { category, categorySlug, search, isFeatured, page = 1, limit = 9 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);

    let baseSql = `FROM insights WHERE status = 'published'`;
    const params = [];

    if (category) {
      baseSql += ` AND (LOWER(category) = LOWER(?) OR LOWER(categorySlug) = LOWER(?))`;
      params.push(category, category);
    } else if (categorySlug) {
      baseSql += ` AND LOWER(categorySlug) = LOWER(?)`;
      params.push(categorySlug);
    }

    if (isFeatured !== undefined) {
      baseSql += ` AND isFeatured = ?`;
      params.push(isFeatured === 'true' || isFeatured === '1' ? 1 : 0);
    }

    if (search) {
      baseSql += ` AND (LOWER(title) LIKE LOWER(?) OR LOWER(excerpt) LIKE LOWER(?) OR LOWER(content) LIKE LOWER(?))`;
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    const countRow = await db.getOne(`SELECT COUNT(*) as total ${baseSql}`, params);
    const total = countRow ? countRow.total : 0;

    const dataSql = `
      SELECT id, slug, title, category, categorySlug, date, readTime, 
             featuredImage, isFeatured, excerpt, toc, seoTitle, seoDescription, 
             status, views_count, created_at, updated_at
      ${baseSql}
      ORDER BY isFeatured DESC, created_at DESC
      LIMIT ${parseInt(limit, 10)} OFFSET ${offset}
    `;

    const articles = await db.getAll(dataSql, params);
    const formatted = articles.map(formatArticle);

    return sendSuccess(
      res,
      formatted,
      'Insights articles retrieved successfully.',
      200,
      {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)) || 1
      }
    );
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/insights/:slug
 * Fetch single article by slug and increment view count
 */
router.get('/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params;
    const article = await db.getOne('SELECT * FROM insights WHERE slug = ?', [slug]);

    if (!article) {
      return sendError(res, 'Article not found.', 404);
    }

    // Increment view count asynchronously
    db.execute('UPDATE insights SET views_count = views_count + 1 WHERE id = ?', [article.id]).catch(() => { });

    return sendSuccess(res, formatArticle(article), 'Article details retrieved.');
  } catch (err) {
    next(err);
  }
});

/* ==========================================================================
   ADMIN INSIGHTS ENDPOINTS (JWT Protected)
   ========================================================================== */

/**
 * GET /api/admin/insights
 * List all articles for CMS management
 */
router.get('/admin/all', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { status, category, search, page = 1, limit = 50 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);

    let baseSql = `FROM insights WHERE 1=1`;
    const params = [];

    if (status && status !== 'all') {
      baseSql += ` AND status = ?`;
      params.push(status);
    }

    if (category) {
      baseSql += ` AND (categorySlug = ? OR category = ?)`;
      params.push(category, category);
    }

    if (search) {
      baseSql += ` AND (LOWER(title) LIKE LOWER(?) OR LOWER(excerpt) LIKE LOWER(?))`;
      const s = `%${search}%`;
      params.push(s, s);
    }

    const countRow = await db.getOne(`SELECT COUNT(*) as total ${baseSql}`, params);
    const total = countRow ? countRow.total : 0;

    const dataSql = `SELECT * ${baseSql} ORDER BY created_at DESC LIMIT ${parseInt(limit, 10)} OFFSET ${offset}`;
    const articles = await db.getAll(dataSql, params);

    return sendSuccess(
      res,
      articles.map(formatArticle),
      'All articles retrieved for administration.',
      200,
      {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)) || 1
      }
    );
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/insights/:id
 * Retrieve single article for CMS editor
 */
router.get('/admin/:id', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const article = await db.getOne('SELECT * FROM insights WHERE id = ?', [req.params.id]);
    if (!article) {
      return sendError(res, 'Article not found.', 404);
    }
    return sendSuccess(res, formatArticle(article), 'Article details retrieved for editing.');
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/insights
 * Create a new article
 */
router.post('/admin/create', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const {
      title,
      slug: customSlug,
      category,
      categorySlug: customCatSlug,
      date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      readTime = '5 min read',
      featuredImage,
      isFeatured = 0,
      excerpt,
      content,
      toc = [],
      seoTitle,
      seoDescription,
      status = 'published'
    } = req.body;

    if (!title || !category || !content) {
      return sendError(res, 'Title, category, and content are required.', 400);
    }

    const slug = customSlug ? generateSlug(customSlug) : generateSlug(title);
    const categorySlug = customCatSlug ? generateSlug(customCatSlug) : generateSlug(category);

    // Check slug uniqueness
    const existing = await db.getOne('SELECT id FROM insights WHERE slug = ?', [slug]);
    const finalSlug = existing ? `${slug}-${Date.now()}` : slug;

    const tocStr = Array.isArray(toc) ? JSON.stringify(toc) : (toc || '[]');

    const result = await db.execute(
      `INSERT INTO insights (
        slug, title, category, categorySlug, date, readTime,
        featuredImage, isFeatured, excerpt, content, toc,
        seoTitle, seoDescription, status, views_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        finalSlug,
        title,
        category,
        categorySlug,
        date,
        readTime,
        featuredImage || null,
        isFeatured ? 1 : 0,
        excerpt || '',
        content,
        tocStr,
        seoTitle || title,
        seoDescription || excerpt || '',
        status
      ]
    );

    const created = await db.getOne('SELECT * FROM insights WHERE id = ?', [result.insertId]);
    return sendSuccess(res, formatArticle(created), 'Article created successfully.', 201);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/insights/:id
 * Update existing article
 */
router.put('/admin/:id', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await db.getOne('SELECT * FROM insights WHERE id = ?', [id]);
    if (!existing) {
      return sendError(res, 'Article not found.', 404);
    }

    const {
      title = existing.title,
      slug: customSlug,
      category = existing.category,
      categorySlug: customCatSlug,
      date = existing.date,
      readTime = existing.readTime,
      featuredImage = existing.featuredImage,
      isFeatured = existing.isFeatured,
      excerpt = existing.excerpt,
      content = existing.content,
      toc,
      seoTitle = existing.seoTitle,
      seoDescription = existing.seoDescription,
      status = existing.status
    } = req.body;

    const slug = customSlug ? generateSlug(customSlug) : existing.slug;
    const categorySlug = customCatSlug ? generateSlug(customCatSlug) : generateSlug(category);
    const tocStr = toc !== undefined ? (Array.isArray(toc) ? JSON.stringify(toc) : toc) : existing.toc;

    await db.execute(
      `UPDATE insights SET
        slug = ?, title = ?, category = ?, categorySlug = ?, date = ?, readTime = ?,
        featuredImage = ?, isFeatured = ?, excerpt = ?, content = ?, toc = ?,
        seoTitle = ?, seoDescription = ?, status = ?
       WHERE id = ?`,
      [
        slug,
        title,
        category,
        categorySlug,
        date,
        readTime,
        featuredImage,
        isFeatured ? 1 : 0,
        excerpt,
        content,
        tocStr,
        seoTitle,
        seoDescription,
        status,
        id
      ]
    );

    const updated = await db.getOne('SELECT * FROM insights WHERE id = ?', [id]);
    return sendSuccess(res, formatArticle(updated), 'Article updated successfully.');
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/insights/:id
 * Delete article
 */
router.delete('/admin/:id', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await db.getOne('SELECT * FROM insights WHERE id = ?', [id]);
    if (!existing) {
      return sendError(res, 'Article not found.', 404);
    }

    await db.execute('DELETE FROM insights WHERE id = ?', [id]);
    return sendSuccess(res, null, 'Article deleted successfully.');
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/insights/categories
 * Add category
 */
router.post('/admin/categories', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { name, slug, description } = req.body;
    if (!name) {
      return sendError(res, 'Category name is required.', 400);
    }

    const catSlug = slug ? generateSlug(slug) : generateSlug(name);
    const result = await db.execute(
      'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)',
      [name, catSlug, description || '']
    );

    const created = await db.getOne('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    return sendSuccess(res, created, 'Category created successfully.', 201);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
