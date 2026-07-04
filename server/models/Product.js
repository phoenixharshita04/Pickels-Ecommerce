const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    maxlength: 200,
  },
  telugu_name: {
    type: String,
    default: null,
    maxlength: 200,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    maxlength: 200,
  },
  description: {
    type: String,
    required: true,
  },
  price_250g: {
    type: Number,
    required: true,
  },
  price_500g: {
    type: Number,
    default: null,
  },
  price_1kg: {
    type: Number,
    default: null,
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
  },
  spice_level: {
    type: String,
    enum: ['mild', 'medium', 'hot', 'extra_hot'],
    default: 'medium',
  },
  image_url: {
    type: String,
    required: true,
  },
  tags: {
    type: [String],
    default: [],
  },
  in_stock: {
    type: Boolean,
    default: true,
  },
  rating: {
    type: Number,
    default: 0.0,
  },
  review_count: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

productSchema.index({ category: 1 });
productSchema.index({ in_stock: 1 });

module.exports = mongoose.model('Product', productSchema);
