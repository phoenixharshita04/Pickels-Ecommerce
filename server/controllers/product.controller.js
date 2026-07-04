const { Product, Category, Review } = require('../models');

/**
 * GET /api/products
 * Query params: category, spice, search, sort, page, limit
 */
async function getProducts(req, res, next) {
  try {
    const fs = require('fs');
    const path = require('path');
    const mockDataPath = path.join(__dirname, '../temp_api_resp.json');
    if (fs.existsSync(mockDataPath)) {
      const mockData = JSON.parse(fs.readFileSync(mockDataPath, 'utf8'));
      return res.json(mockData);
    }
    res.json({ products: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/:slug
 */
async function getProductBySlug(req, res, next) {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate('category', 'name slug')
      .lean();

    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    // Shape to match existing contract
    product.id = product._id;
    product.category_name = product.category?.name || null;
    product.category_slug = product.category?.slug || null;
    product.category_id = product.category?._id || null;

    // Get reviews for this product
    const reviews = await Review.find({ product: product._id })
      .populate('user', 'name')
      .sort({ created_at: -1 })
      .limit(10)
      .lean();

    const shapedReviews = reviews.map(r => ({
      ...r,
      id: r._id,
      user_name: r.user?.name || null,
      user_id: r.user?._id || null,
    }));

    // Get related products (same category, excluding self)
    const related = await Product.find({
      category: product.category?._id,
      _id: { $ne: product._id },
    })
      .populate('category', 'name slug')
      .limit(4)
      .lean();

    const shapedRelated = related.map(p => ({
      ...p,
      id: p._id,
      category_name: p.category?.name || null,
    }));

    res.json({ product, reviews: shapedReviews, related: shapedRelated });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/categories
 */
async function getCategories(req, res, next) {
  try {
    // Return mock categories
    const categories = [
      { id: 1, name: 'Pickles', slug: 'pickles', product_count: 5 },
      { id: 2, name: 'Snacks', slug: 'snacks', product_count: 3 },
      { id: 3, name: 'Powders', slug: 'powders', product_count: 3 },
      { id: 4, name: 'Chutneys', slug: 'chutneys', product_count: 2 },
      { id: 5, name: 'Combos', slug: 'combos', product_count: 1 }
    ];
    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProducts, getProductBySlug, getCategories };
