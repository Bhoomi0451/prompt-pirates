const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error('MongoDB connection error: MONGO_URI is not defined in backend/.env');
    process.exit(1);
  }

  if (uri.includes('<db_password>')) {
    console.error(
      'MongoDB connection error: Replace <db_password> in backend/.env with your actual MongoDB Atlas password.'
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB Atlas connected successfully: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`MongoDB Atlas connection failed: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
