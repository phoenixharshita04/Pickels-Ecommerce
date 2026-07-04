const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    maxlength: 100,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    maxlength: 100,
  },
  description: {
    type: String,
    default: null,
  },
  image_url: {
    type: String,
    default: null,
  },
});

module.exports = mongoose.model('Category', categorySchema);
