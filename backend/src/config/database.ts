// SPDX-License-Identifier: AGPL-3.0-only

import 'reflect-metadata';
import { DataSource } from 'typeorm';
import ormconfig from '../ormconfig';

export const AppDataSource = new DataSource(ormconfig);

// Инициализация подключения
export async function initializeDatabase() {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log('Database connection initialized');
    }
    return AppDataSource;
  } catch (error) {
    console.error('Failed to initialize database connection:', error);
    throw error;
  }
}

export default AppDataSource;
