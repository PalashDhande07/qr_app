const mongoose = require('mongoose');

let dbConnected = false;

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * Falls back gracefully to local JSON storage if MongoDB is unavailable.
 */
async function connectDatabase() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || !mongoUri.trim()) {
    console.warn('[DB] MONGO_URI is not set. Running in local JSON store fallback mode.');
    dbConnected = false;
    return false;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 4000,
    });
    dbConnected = true;
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);

    mongoose.connection.on('disconnected', () => {
      dbConnected = false;
      console.warn('[DB] MongoDB disconnected.');
    });

    mongoose.connection.on('reconnected', () => {
      dbConnected = true;
      console.log('[DB] MongoDB reconnected.');
    });

    return true;
  } catch (error) {
    dbConnected = false;
    console.warn(
      `[DB] Could not connect to MongoDB (${error.message}). Using local JSON store fallback.`
    );
    return false;
  }
}

function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

module.exports = {
  connectDatabase,
  isDbConnected,
};
