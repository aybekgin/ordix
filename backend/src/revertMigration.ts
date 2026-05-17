// SPDX-License-Identifier: AGPL-3.0-only

import 'reflect-metadata';
import { AppDataSource } from './config/database';

async function revertMigration() {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }

    console.log('Reverting last migration...');
    await AppDataSource.undoLastMigration();
    console.log('Migration reverted successfully!');

    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('Revert failed:', error);
    process.exit(1);
  }
}

revertMigration();
