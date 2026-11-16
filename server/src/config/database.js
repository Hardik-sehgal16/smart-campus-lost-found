const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { MONGO_URI, NODE_ENV } = require('./env');

let memoryServer;
let usingMemoryServer = false;

const connectDB = async () => {
  try {
    let uri = MONGO_URI;

    if (!uri || uri.includes('replace-with') || uri.includes('localhost:27017')) {
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri();
      usingMemoryServer = true;
      console.log('Using in-memory MongoDB for local development');
    }

    await mongoose.connect(uri);
    console.log(`MongoDB connected in ${NODE_ENV} mode`);

    // The in-memory database is empty on every boot — seed it once so the app
    // is usable immediately (disable with SEED_ON_START=false).
    if (usingMemoryServer && NODE_ENV !== 'test' && process.env.SEED_ON_START !== 'false') {
      const User = require('../models/User');
      if ((await User.estimatedDocumentCount()) === 0) {
        const seedDatabase = require('../scripts/seedDatabase');
        await seedDatabase();
        console.log('In-memory database seeded (admin@test.com / security@test.com / alice@test.com — pw: 123456)');
      }
    }
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();

  if (memoryServer) {
    await memoryServer.stop();
  }
};

process.on('SIGINT', async () => {
  await disconnectDB();
  process.exit(0);
});

module.exports = connectDB;
module.exports.disconnectDB = disconnectDB;
