const { User } = require('../models');
const bcrypt = require('bcryptjs');
const { sanitizeUser } = require('../utils/helpers');

/**
 * GET /api/profile
 */
async function getProfile(req, res) {
  res.json({ user: req.user });
}

/**
 * PUT /api/profile
 * Body: { name, phone, avatar_url }
 */
async function updateProfile(req, res, next) {
  try {
    const { name, phone, avatar_url } = req.body;

    const update = {};
    if (name) update.name = name;
    if (phone) update.phone = phone;
    if (avatar_url) update.avatar_url = avatar_url;

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: update },
      { new: true }
    ).lean();

    res.json({ message: 'Profile updated.', user: sanitizeUser(updatedUser) });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/profile/password
 * Body: { current_password, new_password }
 */
async function changePassword(req, res, next) {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Current and new passwords are required.' });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    // Verify current password
    const user = await User.findById(req.user._id).select('password_hash');
    const isMatch = await bcrypt.compare(current_password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(new_password, salt);

    await User.updateOne({ _id: req.user._id }, { password_hash: hash });
    res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProfile, updateProfile, changePassword };
