const mongoose = require('mongoose');
const { Order, CartItem, Address, Product } = require('../models');
const { generateOrderNumber, getEstimatedDelivery } = require('../utils/helpers');

/**
 * POST /api/orders
 * Body: { address_id, payment_method, delivery_type, coupon_code, notes }
 */
async function placeOrder(req, res, next) {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const { address_id, payment_method, delivery_type = 'standard', coupon_code, notes } = req.body;

    if (!address_id || !payment_method) {
      return res.status(400).json({ error: 'Address and payment method are required.' });
    }

    // Verify address belongs to user
    const address = await Address.findOne({ _id: address_id, user: req.user._id }).session(session);
    if (!address) {
      return res.status(400).json({ error: 'Invalid address.' });
    }

    // Get cart items
    const cartItems = await CartItem.find({ user: req.user._id })
      .populate('product', 'name price_250g price_500g price_1kg in_stock')
      .session(session);

    if (cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty.' });
    }

    // Calculate prices
    let subtotal = 0;
    const orderItems = cartItems.map(item => {
      const p = item.product;
      let unitPrice;
      switch (item.size) {
        case '500g': unitPrice = p.price_500g || p.price_250g * 2; break;
        case '1kg': unitPrice = p.price_1kg || p.price_250g * 4; break;
        default: unitPrice = p.price_250g;
      }
      const totalPrice = unitPrice * item.quantity;
      subtotal += totalPrice;
      return {
        product: p._id,
        product_name: p.name,
        quantity: item.quantity,
        size: item.size,
        unit_price: unitPrice,
        total_price: totalPrice,
      };
    });

    // Shipping
    const shipping_cost = delivery_type === 'express' ? 99.00 : (subtotal >= 500 ? 0 : 49.00);

    // Discount (demo coupons)
    let discount = 0;
    if (coupon_code) {
      const code = coupon_code.toUpperCase();
      if (code === 'SPICY10') discount = subtotal * 0.10;
      else if (code === 'FIRST20') discount = subtotal * 0.20;
      else if (code === 'FLAT50') discount = Math.min(50, subtotal);
    }

    // Tax (5% GST)
    const tax = (subtotal - discount) * 0.05;
    const total = subtotal + shipping_cost - discount + tax;

    const order_number = generateOrderNumber();
    const estimated_delivery = getEstimatedDelivery(delivery_type);

    // Create order with embedded items
    const [order] = await Order.create([{
      order_number,
      user: req.user._id,
      address: address_id,
      subtotal: parseFloat(subtotal.toFixed(2)),
      shipping_cost: parseFloat(shipping_cost.toFixed(2)),
      discount: parseFloat(discount.toFixed(2)),
      tax: parseFloat(tax.toFixed(2)),
      total: parseFloat(total.toFixed(2)),
      coupon_code: coupon_code || null,
      payment_method,
      payment_status: 'paid',
      order_status: 'placed',
      delivery_type,
      estimated_delivery,
      notes: notes || null,
      items: orderItems,
    }], { session });

    // Clear cart
    await CartItem.deleteMany({ user: req.user._id }).session(session);

    await session.commitTransaction();

    res.status(201).json({
      message: 'Order placed successfully!',
      order: {
        id: order._id,
        order_number,
        total: parseFloat(total.toFixed(2)),
        estimated_delivery,
        item_count: orderItems.length,
      },
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
}

/**
 * GET /api/orders
 */
async function getOrders(req, res, next) {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { user: req.user._id };

    if (status) {
      filter.order_status = status;
    }

    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.max(1, parseInt(limit) || 10);
    const skip = (parsedPage - 1) * parsedLimit;

    const orders = await Order.find(filter)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean();

    // Add item_count and id alias
    const shaped = orders.map(o => ({
      ...o,
      id: o._id,
      item_count: o.items?.length || 0,
    }));

    res.json({ orders: shaped });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/orders/:id
 */
async function getOrderById(req, res, next) {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).lean();

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    order.id = order._id;

    // Populate product images for order items
    const productIds = order.items.map(i => i.product);
    const products = await Product.find({ _id: { $in: productIds } }).select('image_url slug').lean();
    const productMap = {};
    products.forEach(p => { productMap[p._id.toString()] = p; });

    const items = order.items.map(item => ({
      ...item,
      id: item._id,
      product_id: item.product,
      image_url: productMap[item.product?.toString()]?.image_url || null,
      slug: productMap[item.product?.toString()]?.slug || null,
    }));

    // Get address
    const addr = order.address
      ? await Address.findById(order.address).lean()
      : null;

    res.json({ order, items, address: addr });
  } catch (err) {
    next(err);
  }
}

module.exports = { placeOrder, getOrders, getOrderById };
