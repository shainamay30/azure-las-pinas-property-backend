import { database } from './database';
import { PropertyStatus, ViewingStatus } from './entities';
import { Table, TableColumn } from 'typeorm';

async function main() {
  await database.initialize();
  const runner = database.createQueryRunner();
  try {
    const tables: unknown[] = await runner.query('SHOW TABLES');
    if (tables.length > 0) {
      const users = await runner.getTable('users');
      const inquiries = await runner.getTable('inquiries');
      const properties = await runner.getTable('properties');
      if (!users || !inquiries || !properties || !(await runner.hasTable('agents'))) {
        throw new Error('Select a property listing database before running setup.');
      }
      if (!users.findColumnByName('isActive')) {
        await runner.addColumn(users, new TableColumn({ name: 'isActive', type: 'tinyint', default: 1 }));
      }
      if (!inquiries.findColumnByName('reply')) {
        await runner.addColumn(inquiries, new TableColumn({ name: 'reply', type: 'text', isNullable: true }));
      }
      const status = properties.findColumnByName('propertyStatus');
      if (status?.enum?.join(',') === 'Available,Unavailable') {
        const updated = status.clone();
        updated.enum = Object.values(PropertyStatus);
        await runner.changeColumn(properties, status, updated);
      }
      await runner.createTable(new Table({
        name: 'viewings',
        columns: [
          { name: 'viewingId', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'userId', type: 'int' },
          { name: 'propertyId', type: 'int' },
          { name: 'scheduledAt', type: 'datetime' },
          { name: 'requestedAt', type: 'datetime', isNullable: true },
          { name: 'status', type: 'enum', enum: Object.values(ViewingStatus), default: "'Pending'" },
        ],
        foreignKeys: [
          { columnNames: ['userId'], referencedTableName: 'users', referencedColumnNames: ['userId'], onDelete: 'RESTRICT', onUpdate: 'NO ACTION' },
          { columnNames: ['propertyId'], referencedTableName: 'properties', referencedColumnNames: ['propertyId'], onDelete: 'RESTRICT', onUpdate: 'NO ACTION' },
        ],
      }), true);
      const changes = await database.driver.createSchemaBuilder().log();
      if (changes.upQueries.length > 0) {
        throw new Error('Schema differs from the entities. Import the SQL export into a new database or apply a reviewed migration.');
      }
      await runner.query("UPDATE users INNER JOIN agents ON agents.userId = users.userId SET users.userRole = 'Agent' WHERE users.userRole = 'Seeker'");
      console.log('MySQL schema is ready for Admin, Agent, and Seeker.');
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

