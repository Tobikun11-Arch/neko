import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import {AdminModel} from '../api/models/Admin.model';

/**
 * Creates Neko's Super Admin from SEED_ADMIN_* in .env.
 * The Super Admin is the only account that can't be created from the dashboard;
 * it then creates every Admin and Staff account.
 */
dotenv.config();

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('MONGO_URI is not defined in .env');
  process.exit(1);
}

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const ADMIN_FIRST_NAME = process.env.SEED_ADMIN_FIRST_NAME || 'Super';
const ADMIN_LAST_NAME = process.env.SEED_ADMIN_LAST_NAME || 'Admin';

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env first.');
  process.exit(1);
}

async function seed() {
  try {
    await mongoose.connect(MONGO_URI!);
    console.log('Connected to MongoDB');

    const existing = await AdminModel.findOne({email: ADMIN_EMAIL!.toLowerCase()});
    if (existing) {
      // Accounts seeded before roles existed get upgraded to Super Admin.
      await AdminModel.updateOne(
        {_id: existing._id},
        {role: 'super_admin', department: null, isActive: true, isVerified: true}
      );
      console.log(`"${ADMIN_EMAIL}" already exists. Made sure it is the Super Admin.`);
      await mongoose.disconnect();
      return;
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD!, 10);

    await AdminModel.create({
      firstName: ADMIN_FIRST_NAME,
      lastName: ADMIN_LAST_NAME,
      email: ADMIN_EMAIL,
      passwordHash,
      role: 'super_admin',
      department: null,
      isVerified: true,
      isActive: true,
      mustChangePassword: false
    });

    console.log(`Super Admin created: ${ADMIN_EMAIL}`);
    console.log('Log in with the password from SEED_ADMIN_PASSWORD, then change it.');

    await mongoose.disconnect();
  } catch (error) {
    console.error('Seed failed:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
