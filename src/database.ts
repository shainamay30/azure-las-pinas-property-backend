import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { entities } from './entities';

export const databaseOptions = {
  type: 'mysql' as const,
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USER ?? 'property_app',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME ?? 'property_listing',
  charset: 'utf8mb4',
  timezone: 'Z',
  entities,
  synchronize: false,
};

export const database = new DataSource(databaseOptions);

