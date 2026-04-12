import { runSeeders } from 'typeorm-extension';
import { dataSource } from './data-source';

async function run() {
  try {
    console.log('🚀 Running migrations...');

    await dataSource.initialize();
    await dataSource.runMigrations();

    console.log('🌱 Running seeds...');
    await runSeeders(dataSource);

    console.log('✅ Database synced successfully');

    await dataSource.destroy();
  } catch (error) {
    console.error('❌ Sync failed:', error);
    process.exit(1);
  }
}

run();
