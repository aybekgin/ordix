// SPDX-License-Identifier: AGPL-3.0-only

import { DataSourceOptions } from 'typeorm';
import dotenv from 'dotenv';

dotenv.config();

const ormconfig: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'ordix_user',
  password: process.env.DB_PASSWORD || 'ordix_password',
  database: process.env.DB_NAME || 'ordix_db',
  synchronize: false, // используем миграции
  logging: process.env.NODE_ENV === 'development',
  entities: ['src/entities/**/*.ts'],
  migrations: ['src/migrations/**/*.ts'],
  subscribers: ['src/subscribers/**/*.ts'],
  migrationsRun: false,
};

export default ormconfig;
