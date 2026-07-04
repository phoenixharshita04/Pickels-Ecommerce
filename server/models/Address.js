const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  label: {
    type: String,
    default: 'Home',
    maxlength: 50,
  },
  name: {
    type: String,
    required: true,
    maxlength: 100,
  },
  phone: {
    type: String,
    required: true,
    maxlength: 15,
  },
  address_line1: {
    type: String,
    required: true,
    maxlength: 255,
  },
  address_line2: {
    type: String,
    default: null,
    maxlength: 255,
  },
  city: {
    type: String,
    required: true,
    maxlength: 100,
  },
  state: {
    type: String,
    required: true,
    maxlength: 100,
  },
  pincode: {
    type: String,
    required: true,
    maxlength: 10,
  },
  is_default: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

addressSchema.index({ user: 1 });

module.exports = mongoose.model('Address', addressSchema);
