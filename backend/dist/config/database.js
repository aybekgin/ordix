"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
exports.initializeDatabase = initializeDatabase;
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const ormconfig_1 = __importDefault(require("../ormconfig"));
exports.AppDataSource = new typeorm_1.DataSource(ormconfig_1.default);
// Инициализация подключения
async function initializeDatabase() {
    try {
        if (!exports.AppDataSource.isInitialized) {
            await exports.AppDataSource.initialize();
            console.log('Database connection initialized');
        }
        return exports.AppDataSource;
    }
    catch (error) {
        console.error('Failed to initialize database connection:', error);
        throw error;
    }
}
exports.default = exports.AppDataSource;
//# sourceMappingURL=database.js.map