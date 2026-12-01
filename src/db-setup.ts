import { database } from './database';

async function main() {
  await database.initialize();
  const runner = database.createQueryRunner();
  try {
    const tables: unknown[] = await runner.query('SHOW TABLES');
    if (tables.length > 0) {
      const changes = await database.driver.createSchemaBuilder().log();
      if (changes.upQueries.length > 0) {
        throw new Error('Schema differs from the entities. Import the SQL export into a new database or apply a reviewed migration.');
      }
      console.log('Existing MySQL schema matches the entities.');
      return;
    }
    await database.synchronize();
    console.log('MySQL schema provisioned from TypeORM entities.');
  } finally {
    await runner.release();
    await database.destroy();
  }
}
main().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });

