const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  product_name: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  size: {
    type: String,
    enum: ['250g', '500g', '1kg'],
    required: true,
  },
  unit_price: {
    type: Number,
    required: true,
  },
  total_price: {
    type: Number,
    required: true,
  },
}, { _id: true });

const orderSchema = new mongoose.Schema({
  order_number: {
    type: String,
    required: true,
    unique: true,
    maxlength: 20,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  address: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Address',
    default: null,
  },
  subtotal: {
    type: Number,
    required: true,
  },
  shipping_cost: {
    type: Number,
    default: 0,
  },
  discount: {
    type: Number,
    default: 0,
  },
  tax: {
    type: Number,
    default: 0,
  },
  total: {
    type: Number,
    required: true,
  },
  coupon_code: {
    type: String,
    default: null,
  },
  payment_method: {
    type: String,
    enum: ['upi', 'card', 'netbanking', 'cod'],
    required: true,
  },
  payment_status: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
  order_status: {
    type: String,
    enum: ['placed', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'],
    default: 'placed',
  },
  delivery_type: {
    type: String,
    enum: ['standard', 'express'],
    default: 'standard',
  },
  estimated_delivery: {
    type: Date,
    default: null,
  },
  delivered_at: {
    type: Date,
    default: null,
  },
  notes: {
    type: String,
    default: null,
  },
  items: [orderItemSchema],
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

orderSchema.index({ user: 1 });
orderSchema.index({ order_status: 1 });

module.exports = mongoose.model('Order', orderSchema);
