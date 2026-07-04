const { Product, Category, Review } = require('../models');

/**
 * GET /api/products
 * Query params: category, spice, search, sort, page, limit
 */
async function getProducts(req, res, next) {
  try {
    const { category, spice, search, sort, page = 1, limit = 20, in_stock } = req.query;
    const filter = {};

    if (category) {
      // Look up category by slug
      const cat = await Category.findOne({ slug: category });
      if (cat) {
        filter.category = cat._id;
      } else {
        return res.json({ products: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } });
      }
    }
    if (spice) {
      filter.spice_level = spice;
    }
    if (in_stock !== undefined) {
      filter.in_stock = in_stock === 'true';
    }
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { name: regex },
        { telugu_name: regex },
        { description: regex },
      ];
    }

    // Sorting
    let sortOption = { review_count: -1 }; // default: popularity
    switch (sort) {
      case 'price-asc': sortOption = { price_250g: 1 }; break;
      case 'price-desc': sortOption = { price_250g: -1 }; break;
      case 'rating': sortOption = { rating: -1 }; break;
      case 'newest': sortOption = { created_at: -1 }; break;
      case 'name': sortOption = { name: 1 }; break;
    }

    // Pagination
    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.max(1, parseInt(limit) || 20);
    const skip = (parsedPage - 1) * parsedLimit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort(sortOption)
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    // Shape response to match existing API contract
    const parsed = products.map(p => ({
      ...p,
      id: p._id,
      category_name: p.category?.name || null,
      category_slug: p.category?.slug || null,
      category_id: p.category?._id || null,
    }));

    res.json({
      products: parsed,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        totalPages: Math.ceil(total / parsedLimit),
      },
    });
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
    // Aggregate to include product count per category
    const categories = await Category.aggregate([
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: 'category',
          as: 'products',
        },
      },
      {
        $project: {
          _id: 1,
          id: '$_id',
          name: 1,
          slug: 1,
          description: 1,
          image_url: 1,
          product_count: { $size: '$products' },
        },
      },
      { $sort: { name: 1 } },
    ]);

    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProducts, getProductBySlug, getCategories };
