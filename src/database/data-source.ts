import { DataSource } from 'typeorm';
import { config } from 'dotenv';

config(); // Load environment variables manually for the CLI

export default new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST_DEV,
  port: Number(process.env.DB_PORT_DEV),
  username: process.env.DB_USERNAME_DEV,
  password: process.env.DB_PASSWORD_DEV,
  database: process.env.DEV_DB,
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
  migrationsRun: true,
  migrationsTableName: 'migrations',
  migrationsTransactionMode: 'all',
});
