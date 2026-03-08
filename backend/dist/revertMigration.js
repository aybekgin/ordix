"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const database_1 = require("./config/database");
async function revertMigration() {
    try {
        if (!database_1.AppDataSource.isInitialized) {
            await database_1.AppDataSource.initialize();
        }
        console.log('Reverting last migration...');
        await database_1.AppDataSource.undoLastMigration();
        console.log('Migration reverted successfully!');
        await database_1.AppDataSource.destroy();
        process.exit(0);
    }
    catch (error) {
        console.error('Revert failed:', error);
        process.exit(1);
    }
}
revertMigration();
//# sourceMappingURL=revertMigration.js.map