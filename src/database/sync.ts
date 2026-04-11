import { execSync } from 'child_process';
import { runSeeders } from 'typeorm-extension';
import { dataSource } from './data-source';

function runCommand(command: string) {
  execSync(command, { stdio: 'inherit' });
}

async function run() {
  try {
    console.log('🛠 Generating migration...');

    const migrationName = `Migration${Date.now()}`;

    runCommand(
      `typeorm-ts-node-commonjs migration:generate src/database/migrations/${migrationName} -d src/database/data-source.ts`,
    );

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
