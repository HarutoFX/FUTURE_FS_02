import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';

const seedAdmin = async () => {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is required in server/.env to seed the admin account.');
  }
  if (!env.adminEmail || !env.adminPassword) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env before running seed:admin.'
    );
  }

  await connectDatabase(env.mongodbUri);

  const normalizedEmail = env.adminEmail.trim().toLowerCase();
  const existing = await Admin.findOne({ email: normalizedEmail });

  if (existing) {
    console.log(`Admin already exists for ${normalizedEmail}. Skipping seed.`);
    return;
  }

  const passwordHash = await Admin.hashPassword(env.adminPassword);

  await Admin.create({
    name: env.adminName,
    email: normalizedEmail,
    passwordHash,
    role: 'admin',
  });

  console.log(`Admin account created for ${normalizedEmail}.`);
};

seedAdmin()
  .catch((error) => {
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
