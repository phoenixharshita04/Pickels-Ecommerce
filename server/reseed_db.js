/**
 * Shanti Pickles & Foods — Database Re-seed Script
 * 
 * Drops existing data and re-seeds with fresh seed data.
 * Run: node reseed_db.js
 */
const seed = require('./db/seed');
seed();
