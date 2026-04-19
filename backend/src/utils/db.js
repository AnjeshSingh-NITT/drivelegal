const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;

  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/drivelegal';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    isConnected = true;
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`❌ MongoDB connection failed: ${err.message}`);
    console.error('');
    console.error('💡 Fix options:');
    console.error('');
    console.error('  OPTION 1 — Start local MongoDB:');
    console.error('    Ubuntu/Debian : sudo systemctl start mongod');
    console.error('    macOS         : brew services start mongodb-community');
    console.error('    Windows       : net start MongoDB');
    console.error('');
    console.error('  OPTION 2 — Use MongoDB Atlas (free cloud, no install):');
    console.error('    1. Go to https://cloud.mongodb.com → sign up free');
    console.error('    2. Create a free M0 cluster');
    console.error('    3. Click Connect → Drivers → copy the URI');
    console.error('    4. Paste into backend/.env as MONGODB_URI=mongodb+srv://...');
    console.error('    5. Re-run: npm run seed && npm run dev');
    console.error('');
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    }
  }
};

module.exports = connectDB;
