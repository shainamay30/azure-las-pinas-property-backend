import { database } from './database';
import { Role, User } from './entities';
import { passwordHash } from './auth';

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in .env.');
  }
  const hashed = await passwordHash(password);
  await database.initialize();
  try {
    const users = database.getRepository(User);
    const existing = await users.findOneBy({ email });
    if (existing && existing.userRole !== Role.Admin) throw new Error('Email already belongs to a non-admin account.');
    if (!existing) await users.insert({ email, passwordHash: hashed, fullName: 'Property Administrator', userRole: Role.Admin });
    console.log(existing ? 'Administrator already exists.' : 'Administrator created.');
  } finally {
    await database.destroy();
  }
}
main().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });

