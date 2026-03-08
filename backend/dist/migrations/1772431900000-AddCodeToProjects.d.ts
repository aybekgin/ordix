import { MigrationInterface, QueryRunner } from 'typeorm';
export declare class AddCodeToProjects1772431900000 implements MigrationInterface {
    up(queryRunner: QueryRunner): Promise<void>;
    down(queryRunner: QueryRunner): Promise<void>;
    private cyrillicToLatinMap;
    private transliterate;
    private generateProjectCode;
    private generateUniqueProjectCode;
}
//# sourceMappingURL=1772431900000-AddCodeToProjects.d.ts.map