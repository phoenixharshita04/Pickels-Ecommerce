const { Review, Product } = require('../models');

/**
 * POST /api/reviews
 * Body: { product_id, rating, comment }
 */
async function addReview(req, res, next) {
  try {
    const { product_id, rating, comment } = req.body;

    if (!product_id || !rating) {
      return res.status(400).json({ error: 'Product ID and rating are required.' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    // Check if product exists
    const product = await Product.findById(product_id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    // Upsert: create or update review
    await Review.findOneAndUpdate(
      { user: req.user._id, product: product_id },
      { rating, comment: comment || null },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Update product rating stats
    const stats = await Review.aggregate([
      { $match: { product: product._id } },
      { $group: { _id: null, avg_rating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    if (stats.length > 0) {
      await Product.updateOne(
        { _id: product_id },
        { rating: parseFloat(stats[0].avg_rating.toFixed(1)), review_count: stats[0].count }
      );
    }

    res.status(201).json({ message: 'Review submitted.' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/:id/reviews
 */
async function getProductReviews(req, res, next) {
  try {
    const reviews = await Review.find({ product: req.params.id })
      .populate('user', 'name avatar_url')
      .sort({ created_at: -1 })
      .lean();

    const shaped = reviews.map(r => ({
      ...r,
      id: r._id,
      user_name: r.user?.name || null,
      avatar_url: r.user?.avatar_url || null,
      user_id: r.user?._id || null,
    }));

    res.json({ reviews: shaped });
  } catch (err) {
    next(err);
  }
}

module.exports = { addReview, getProductReviews };
