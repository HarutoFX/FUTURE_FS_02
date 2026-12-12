import mongoose from 'mongoose';

/**
 * Extracts non-sensitive target metadata from a MongoDB URI for safe logging.
 * Never returns credentials, query tokens, or the raw connection string.
 */
export const getSanitizedMongoTarget = (uri) => {
  if (!uri || typeof uri !== 'string') {
    return { configured: false, host: null, database: null, hasCredentials: false };
  }
  try {
    const parsed = new URL(uri);
    return {
      configured: true,
      protocol: parsed.protocol.replace(':', ''),
      host: parsed.hostname || null,
      database: parsed.pathname?.replace(/^\//, '') || '(default)',
      hasCredentials: Boolean(parsed.username || parsed.password),
    };
  } catch {
    return {
      configured: true,
      protocol: null,
      host: null,
      database: null,
      hasCredentials: false,
      invalidFormat: true,
    };
  }
};

/**
 * Connects to MongoDB Atlas using Mongoose.
 * @param {string} uri - MongoDB connection string
 * @returns {Promise<typeof mongoose>}
 */
export const connectDatabase = async (uri) => {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured. Cannot connect to MongoDB.');
  }

  const target = getSanitizedMongoTarget(uri);
  if (target.invalidFormat) {
    throw new Error('MONGODB_URI is not a valid URL format.');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB Error]', err.message);
  });

  try {
    const connection = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log(
      `MongoDB connected: host=${connection.connection.host} db=${connection.connection.name}`
    );
    return connection;
  } catch (error) {
    console.error('[MongoDB Connect Failed]', {
      host: target.host,
      database: target.database,
      hasCredentials: target.hasCredentials,
      state: getDatabaseStatus(),
      code: error.code ?? null,
      codeName: error.codeName ?? null,
      message: error.message,
    });
    throw error;
  }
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
