const { Address } = require('../models');

/**
 * GET /api/addresses
 */
async function getAddresses(req, res, next) {
  try {
    const addresses = await Address.find({ user: req.user._id })
      .sort({ is_default: -1, created_at: -1 })
      .lean();

    // Add id alias
    const shaped = addresses.map(a => ({ ...a, id: a._id }));
    res.json({ addresses: shaped });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/addresses
 */
async function addAddress(req, res, next) {
  try {
    const { label, name, phone, address_line1, address_line2, city, state, pincode, is_default } = req.body;

    if (!name || !phone || !address_line1 || !city || !state || !pincode) {
      return res.status(400).json({ error: 'Name, phone, address, city, state, and pincode are required.' });
    }

    // If setting as default, unset other defaults first
    if (is_default) {
      await Address.updateMany({ user: req.user._id }, { is_default: false });
    }

    const newAddr = await Address.create({
      user: req.user._id,
      label: label || 'Home',
      name,
      phone,
      address_line1,
      address_line2: address_line2 || null,
      city,
      state,
      pincode,
      is_default: is_default || false,
    });

    const address = newAddr.toObject();
    address.id = address._id;
    res.status(201).json({ message: 'Address added.', address });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/addresses/:id
 */
async function updateAddress(req, res, next) {
  try {
    const { label, name, phone, address_line1, address_line2, city, state, pincode, is_default } = req.body;

    // Verify ownership
    const existing = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) {
      return res.status(404).json({ error: 'Address not found.' });
    }

    if (is_default) {
      await Address.updateMany({ user: req.user._id }, { is_default: false });
    }

    await Address.updateOne(
      { _id: req.params.id, user: req.user._id },
      {
        label: label || existing.label,
        name: name || existing.name,
        phone: phone || existing.phone,
        address_line1: address_line1 || existing.address_line1,
        address_line2: address_line2 !== undefined ? address_line2 : existing.address_line2,
        city: city || existing.city,
        state: state || existing.state,
        pincode: pincode || existing.pincode,
        is_default: is_default !== undefined ? is_default : existing.is_default,
      }
    );

    res.json({ message: 'Address updated.' });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/addresses/:id
 */
async function deleteAddress(req, res, next) {
  try {
    const result = await Address.deleteOne({ _id: req.params.id, user: req.user._id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Address not found.' });
    }
    res.json({ message: 'Address deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAddresses, addAddress, updateAddress, deleteAddress };
