import mongoose from 'mongoose';

/**
 * Connects to MongoDB Atlas using Mongoose.
 * @param {string} uri - MongoDB connection string
 * @returns {Promise<typeof mongoose>}
 */
export const connectDatabase = async (uri) => {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured. Cannot connect to MongoDB.');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB Error]', err.message);
  });

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
};

/**
 * Gracefully closes the active MongoDB connection.
 */
export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};

/**
 * Returns a human-readable Mongoose connection state for health checks.
 */
export const getDatabaseStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};
