const { CartItem, Product } = require('../models');

/**
 * GET /api/cart
 */
async function getCart(req, res, next) {
  try {
    const items = await CartItem.find({ user: req.user._id })
      .populate('product', 'name telugu_name slug image_url in_stock price_250g price_500g price_1kg')
      .sort({ created_at: -1 })
      .lean();

    // Calculate price for each item based on size
    const cartItems = items.map(item => {
      const p = item.product;
      let unitPrice;
      switch (item.size) {
        case '500g': unitPrice = p.price_500g || p.price_250g * 2; break;
        case '1kg': unitPrice = p.price_1kg || p.price_250g * 4; break;
        default: unitPrice = p.price_250g;
      }
      return {
        id: item._id,
        product_id: p._id,
        name: p.name,
        telugu_name: p.telugu_name,
        slug: p.slug,
        image_url: p.image_url,
        size: item.size,
        quantity: item.quantity,
        unit_price: unitPrice,
        total_price: unitPrice * item.quantity,
        in_stock: p.in_stock,
      };
    });

    const subtotal = cartItems.reduce((sum, item) => sum + item.total_price, 0);

    res.json({
      items: cartItems,
      count: cartItems.length,
      subtotal: parseFloat(subtotal.toFixed(2)),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/cart
 * Body: { product_id, quantity, size }
 */
async function addToCart(req, res, next) {
  try {
    const { product_id, quantity = 1, size = '250g' } = req.body;

    if (!product_id) {
      return res.status(400).json({ error: 'Product ID is required.' });
    }

    // Verify product exists and is in stock
    const product = await Product.findById(product_id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    if (!product.in_stock) {
      return res.status(400).json({ error: 'Product is out of stock.' });
    }

    // Upsert: if item already in cart with same size, increment quantity
    await CartItem.findOneAndUpdate(
      { user: req.user._id, product: product_id, size },
      { $inc: { quantity } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ message: `${product.name} added to cart.` });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/cart/:id
 * Body: { quantity }
 */
async function updateCartItem(req, res, next) {
  try {
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ error: 'Quantity must be at least 1.' });
    }

    const result = await CartItem.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { quantity },
      { new: true }
    );

    if (!result) {
      return res.status(404).json({ error: 'Cart item not found.' });
    }

    res.json({ message: 'Cart updated.' });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/cart/:id
 */
async function removeFromCart(req, res, next) {
  try {
    const result = await CartItem.deleteOne({ _id: req.params.id, user: req.user._id });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Cart item not found.' });
    }

    res.json({ message: 'Item removed from cart.' });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/cart
 * Clear entire cart
 */
async function clearCart(req, res, next) {
  try {
    await CartItem.deleteMany({ user: req.user._id });
    res.json({ message: 'Cart cleared.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
