require('dotenv').config();
const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const problemsPart1 = require('./problemsPart1');
const problemsPart2 = require('./problemsPart2');

const allProblems = [...problemsPart1, ...problemsPart2];

async function seedProblems() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    let upserted = 0;
    for (const problemData of allProblems) {
      await Problem.findOneAndUpdate(
        { slug: problemData.slug },
        { $set: problemData },
        { upsert: true, new: true, runValidators: true }
      );
      upserted += 1;
    }

    console.log(`Successfully seeded ${upserted} DSA problems across all topics and difficulties.`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding problems:', error);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
}

seedProblems();
