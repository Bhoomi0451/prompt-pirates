require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const PlatformSettings = require('../models/PlatformSettings');

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const email = (process.env.ADMIN_EMAIL || 'admin@codearmada.dev').toLowerCase().trim();
    const username = process.env.ADMIN_USERNAME || 'armada_admin';
    const password = process.env.ADMIN_PASSWORD || 'Admin@12345';

    let admin = await User.findOne({ email });
    if (!admin) {
      admin = await User.create({
        username,
        email,
        password,
        role: 'admin',
        status: 'active',
        bio: 'Code Armada Platform Administrator',
      });
      console.log(`Admin account created: ${admin.email} (${admin.username})`);
    } else {
      admin.role = 'admin';
      admin.status = 'active';
      await admin.save();
      console.log(`Admin account verified: ${admin.email}`);
    }

    await PlatformSettings.getGlobal();
    console.log('Global PlatformSettings initialized.');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
}

seedAdmin();
