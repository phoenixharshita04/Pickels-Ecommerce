const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  quantity: {
    type: Number,
    default: 1,
    min: 1,
  },
  size: {
    type: String,
    enum: ['250g', '500g', '1kg'],
    default: '250g',
  },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

// Same item (user + product + size) can only appear once in cart
cartItemSchema.index({ user: 1, product: 1, size: 1 }, { unique: true });
cartItemSchema.index({ user: 1 });

module.exports = mongoose.model('CartItem', cartItemSchema);
