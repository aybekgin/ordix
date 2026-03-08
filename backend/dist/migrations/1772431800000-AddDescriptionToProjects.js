"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddDescriptionToProjects1772431800000 = void 0;
const typeorm_1 = require("typeorm");
class AddDescriptionToProjects1772431800000 {
    async up(queryRunner) {
        await queryRunner.addColumn('projects', new typeorm_1.TableColumn({
            name: 'description',
            type: 'text',
            isNullable: true,
            default: null,
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropColumn('projects', 'description');
    }
}
exports.AddDescriptionToProjects1772431800000 = AddDescriptionToProjects1772431800000;
//# sourceMappingURL=1772431800000-AddDescriptionToProjects.js.map