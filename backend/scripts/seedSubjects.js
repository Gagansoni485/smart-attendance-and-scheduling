import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import Subject from '../models/Subject.js';
import connectDB from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: resolve(__dirname, '../.env') });

const subjects = [
  { name: 'BCEM', code: 'BCEM', department: 'Engineering' },
  { name: 'DSA', code: 'DSA', department: 'Computer Science' },
  { name: 'Computer Networks', code: 'CN', department: 'Computer Science' },
  { name: 'Thermodynamics', code: 'THERMO', department: 'Mechanical' },
];

(async () => {
  try {
    await connectDB();
    for (const s of subjects) {
      await Subject.updateOne(
        { code: s.code },
        { $setOnInsert: s },
        { upsert: true }
      );
      console.log(`✔ ensured subject: ${s.name} (${s.code})`);
    }
    console.log('Seed complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
})();

