/**
 * Shanti Pickles & Foods — MongoDB Seed Script
 * 
 * Drops existing collections and inserts fresh seed data.
 * Run: node db/seed.js
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { User, Category, Product, Address } = require('../models');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/shanti_pickles';
const isDirectRun = require.main === module;

async function seed() {
  try {
    // Only connect if running directly (not imported by server.js which already has a connection)
    if (isDirectRun || mongoose.connection.readyState === 0) {
      console.log('Connecting to MongoDB...');
      await mongoose.connect(MONGODB_URI);
      console.log('✅ Connected\n');
    }

    // Drop existing data
    console.log('Dropping existing collections...');
    const collections = ['users', 'categories', 'products', 'addresses', 'cartitems', 'orders', 'reviews'];
    for (const col of collections) {
      try { await mongoose.connection.db.dropCollection(col); } catch (e) { /* ignore if doesn't exist */ }
    }

    // ============================================
    // CATEGORIES
    // ============================================
    console.log('Seeding categories...');
    const categories = await Category.insertMany([
      {
        name: 'Pickles', slug: 'pickles',
        description: 'Authentic Telugu pickles made with traditional recipes and sun-cured ingredients',
        image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?q=80&w=800',
      },
      {
        name: 'Snacks', slug: 'snacks',
        description: 'Crispy handmade snacks perfect for tea-time and celebrations',
        image_url: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=800',
      },
      {
        name: 'Powders', slug: 'powders',
        description: 'Freshly ground spice powders and podi for everyday cooking',
        image_url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?q=80&w=800',
      },
      {
        name: 'Chutneys', slug: 'chutneys',
        description: 'Ready-to-eat chutneys and pastes with bold South Indian flavors',
        image_url: 'https://images.unsplash.com/photo-1625944230945-1b7dd3b949ab?q=80&w=800',
      },
      {
        name: 'Combos', slug: 'combos',
        description: 'Value packs and gift sets — perfect for gifting or stocking up',
        image_url: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?q=80&w=800',
      },
    ]);

    // Build category map by slug
    const catMap = {};
    categories.forEach(c => { catMap[c.slug] = c._id; });

    // ============================================
    // PRODUCTS
    // ============================================
    console.log('Seeding products...');
    await Product.insertMany([
      // Pickles
      {
        name: 'Avakaya Mango Pickle', telugu_name: 'ఆవకాయ', slug: 'avakaya-mango-pickle',
        description: 'The king of Telugu pickles. Raw mango pieces marinated in mustard powder, Guntur red chilli, and cold-pressed sesame oil. Sun-cured for 3 days for that authentic tangy-spicy kick. No vinegar, no preservatives.',
        price_250g: 249, price_500g: 449, price_1kg: 849,
        category: catMap['pickles'], spice_level: 'hot',
        image_url: 'https://images.unsplash.com/photo-1626544827763-d516dce335e2?q=80&w=800',
        tags: ['bestseller', 'no-vinegar', 'sun-cured', 'vegetarian'], rating: 4.9, review_count: 127,
      },
      {
        name: 'Gongura Pickle', telugu_name: 'గొంగూర పచ్చడి', slug: 'gongura-pickle',
        description: 'Andhra classic made with fresh sorrel leaves (gongura), tempered with mustard and fenugreek seeds. A tangy, slightly sour pickle that pairs beautifully with hot rice and ghee.',
        price_250g: 269, price_500g: 489, price_1kg: 899,
        category: catMap['pickles'], spice_level: 'medium',
        image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?q=80&w=800',
        tags: ['andhra-classic', 'cold-pressed-oil', 'vegetarian'], rating: 4.8, review_count: 98,
      },
      {
        name: 'Lemon Pickle', telugu_name: 'నిమ్మకాయ పచ్చడి', slug: 'lemon-pickle',
        description: 'Whole lemons sun-cured with rock salt, turmeric, and a hint of fenugreek. Zesty, tangy, and perfect as a side with any South Indian meal. Matures beautifully over weeks.',
        price_250g: 239, price_500g: 429, price_1kg: 799,
        category: catMap['pickles'], spice_level: 'mild',
        image_url: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=800',
        tags: ['sun-cured', 'tangy', 'mild', 'vegetarian'], rating: 4.7, review_count: 85,
      },
      {
        name: 'Tomato Pickle', telugu_name: 'టమాట పచ్చడి', slug: 'tomato-pickle',
        description: 'Ripe tomatoes cooked down with garlic, red chilli, and mustard in cold-pressed oil. A family favorite with a slightly sweet and spicy taste. Available with or without garlic.',
        price_250g: 229, price_500g: 409, price_1kg: 749,
        category: catMap['pickles'], spice_level: 'medium',
        image_url: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?q=80&w=800',
        tags: ['family-favorite', 'garlic-option', 'vegetarian'], rating: 4.6, review_count: 73,
      },
      {
        name: 'Garlic Pickle', telugu_name: 'వెల్లుల్లి పచ్చడి', slug: 'garlic-pickle',
        description: 'Whole garlic cloves marinated in a fiery blend of red chilli, tamarind, and sesame oil. Bold, pungent, and deeply satisfying. Known for its immune-boosting properties.',
        price_250g: 279, price_500g: 509, price_1kg: 949,
        category: catMap['pickles'], spice_level: 'extra_hot',
        image_url: 'https://images.unsplash.com/photo-1626544827763-d516dce335e2?q=80&w=800',
        tags: ['immune-boost', 'extra-spicy', 'vegetarian'], rating: 4.8, review_count: 64,
      },
      {
        name: 'Mixed Vegetable Pickle', telugu_name: 'కూరగాయల పచ్చడి', slug: 'mixed-vegetable-pickle',
        description: 'A medley of carrots, raw mango, green chillies, and ginger in a mustard-fenugreek masala. Crunchy, colorful, and bursting with flavor. Great for those who love variety.',
        price_250g: 259, price_500g: 469, price_1kg: 869,
        category: catMap['pickles'], spice_level: 'medium',
        image_url: 'https://images.unsplash.com/photo-1625944230945-1b7dd3b949ab?q=80&w=800',
        tags: ['crunchy', 'colorful', 'variety', 'vegetarian'], rating: 4.5, review_count: 52,
      },
      // Snacks
      {
        name: 'Andhra Mixture', telugu_name: null, slug: 'andhra-mixture',
        description: 'Crispy, spicy mixture made with besan sev, peanuts, curry leaves, and a secret spice blend. Roasted to perfection — the ultimate tea-time companion.',
        price_250g: 199, price_500g: 359, price_1kg: 669,
        category: catMap['snacks'], spice_level: 'hot',
        image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?q=80&w=800',
        tags: ['crispy', 'tea-time', 'roasted', 'vegetarian'], rating: 4.7, review_count: 91,
      },
      {
        name: 'Murukku / Chakli', telugu_name: null, slug: 'murukku-chakli',
        description: 'Spiral-shaped crispy snack made with rice flour and urad dal flour, seasoned with cumin and sesame. Light, crunchy, and addictively good. Handmade in small batches.',
        price_250g: 189, price_500g: 339, price_1kg: 629,
        category: catMap['snacks'], spice_level: 'mild',
        image_url: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=800',
        tags: ['handmade', 'crispy', 'light', 'vegetarian'], rating: 4.6, review_count: 78,
      },
      {
        name: 'Banana Chips', telugu_name: null, slug: 'banana-chips',
        description: 'Thin-sliced raw bananas deep-fried in coconut oil with a pinch of salt and turmeric. Perfectly crispy with a natural sweetness. Kerala-style, made fresh.',
        price_250g: 179, price_500g: 319, price_1kg: 589,
        category: catMap['snacks'], spice_level: 'mild',
        image_url: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?q=80&w=800',
        tags: ['kerala-style', 'coconut-oil', 'crispy', 'vegetarian'], rating: 4.5, review_count: 45,
      },
      // Powders
      {
        name: 'Kandi Podi', telugu_name: 'కంది పొడి', slug: 'kandi-podi',
        description: 'Roasted toor dal powder tempered with red chillies, garlic, and curry leaves. Mix with rice and ghee for the simplest, most satisfying meal. A Telugu kitchen staple.',
        price_250g: 149, price_500g: 269, price_1kg: 499,
        category: catMap['powders'], spice_level: 'medium',
        image_url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?q=80&w=800',
        tags: ['staple', 'dal-powder', 'everyday', 'vegetarian'], rating: 4.8, review_count: 112,
      },
      {
        name: 'Idli Karam Podi', telugu_name: 'ఇడ్లీ కారం', slug: 'idli-karam-podi',
        description: 'Coarsely ground red chilli and urad dal powder. The perfect accompaniment for idli, dosa, and even bread. Add sesame oil and you have breakfast sorted.',
        price_250g: 139, price_500g: 249, price_1kg: 459,
        category: catMap['powders'], spice_level: 'hot',
        image_url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?q=80&w=800',
        tags: ['breakfast', 'versatile', 'coarse-ground', 'vegetarian'], rating: 4.7, review_count: 96,
      },
      {
        name: 'Curry Leaf Powder', telugu_name: 'కరివేపాకు పొడి', slug: 'curry-leaf-powder',
        description: 'Sun-dried curry leaves ground with roasted chana dal, red chillies, and a touch of asafoetida. Aromatic, nutritious, and packed with iron. Mix with hot rice for instant flavor.',
        price_250g: 159, price_500g: 289, price_1kg: 529,
        category: catMap['powders'], spice_level: 'mild',
        image_url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?q=80&w=800',
        tags: ['nutritious', 'iron-rich', 'aromatic', 'vegetarian'], rating: 4.6, review_count: 67,
      },
      // Chutneys
      {
        name: 'Ginger Chutney', telugu_name: 'అల్లం పచ్చడి', slug: 'ginger-chutney',
        description: 'Fresh ginger cooked with tamarind, jaggery, and red chillies. A sweet-sour-spicy relish that adds zing to any meal. Store in the fridge for up to 2 months.',
        price_250g: 199, price_500g: 359, price_1kg: null,
        category: catMap['chutneys'], spice_level: 'medium',
        image_url: 'https://images.unsplash.com/photo-1625944230945-1b7dd3b949ab?q=80&w=800',
        tags: ['sweet-sour', 'relish', 'fresh', 'vegetarian'], rating: 4.5, review_count: 38,
      },
      {
        name: 'Coconut Chutney Powder', telugu_name: 'కొబ్బరి పచ్చడి పొడి', slug: 'coconut-chutney-powder',
        description: 'Dry coconut chutney powder with roasted chana dal and red chillies. Just add water for instant chutney, or sprinkle over idli/dosa for extra crunch. Travel-friendly!',
        price_250g: 169, price_500g: 299, price_1kg: 549,
        category: catMap['chutneys'], spice_level: 'mild',
        image_url: 'https://images.unsplash.com/photo-1625944230945-1b7dd3b949ab?q=80&w=800',
        tags: ['instant', 'travel-friendly', 'versatile', 'vegetarian'], rating: 4.4, review_count: 29,
      },
      // Combos
      {
        name: 'Pickle Trio Box', telugu_name: null, slug: 'pickle-trio-box',
        description: 'A curated gift box with 3 bestselling pickles: Avakaya, Gongura, and Lemon. Each jar is 250g. Perfect for gifting or trying our range. Beautifully packed in a craft box.',
        price_250g: 699, price_500g: null, price_1kg: null,
        category: catMap['combos'], spice_level: 'medium',
        image_url: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?q=80&w=800',
        tags: ['gift-box', 'trio', 'bestsellers', 'vegetarian'], rating: 4.9, review_count: 34,
      },
    ]);

    // ============================================
    // DEMO USERS (password: demo1234)
    // ============================================
    console.log('Seeding demo users...');
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('demo1234', salt);

    const users = await User.insertMany([
      { name: 'Demo User', email: 'demo@shantipickles.com', password_hash: hash, phone: '9876543210', role: 'customer' },
      { name: 'Admin', email: 'admin@shantipickles.com', password_hash: hash, phone: '9876543211', role: 'admin' },
    ]);

    // ============================================
    // DEMO ADDRESS
    // ============================================
    console.log('Seeding demo address...');
    await Address.create({
      user: users[0]._id,
      label: 'Home',
      name: 'Demo User',
      phone: '9876543210',
      address_line1: '42, Jubilee Hills',
      address_line2: 'Road No. 5, Near KBR Park',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500033',
      is_default: true,
    });

    console.log('\n🫙 Database seeded successfully!');
    console.log(`   • ${categories.length} categories`);
    console.log(`   • 15 products`);
    console.log(`   • ${users.length} users`);
    console.log(`   • 1 address\n`);

  } catch (err) {
    console.error('❌ Seed error:', err);
    throw err; // Re-throw so calling code (e.g. /api/seed route) can handle it
  } finally {
    // Only disconnect if running directly
    if (isDirectRun) {
      await mongoose.disconnect();
    }
  }
}

// Run directly or import as module
if (isDirectRun) {
  seed();
}

module.exports = seed;
