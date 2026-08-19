const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { MONGO_URI, NODE_ENV } = require('./env');

let memoryServer;

const connectDB = async () => {
  try {
    let uri = MONGO_URI;

    if (!uri || uri.includes('replace-with') || uri.includes('localhost:27017')) {
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri();
      console.log('Using in-memory MongoDB for local development');
    }

    await mongoose.connect(uri);
    console.log(`MongoDB connected in ${NODE_ENV} mode`);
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
