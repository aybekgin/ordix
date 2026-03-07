import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNewStatusTypesToEnum1772432600000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Добавляем новые значения к существующему enum типу
    await queryRunner.query(`ALTER TYPE status_type_enum ADD VALUE 'DONE'`);
    await queryRunner.query(`ALTER TYPE status_type_enum ADD VALUE 'REVIEW'`);
    await queryRunner.query(`ALTER TYPE status_type_enum ADD VALUE 'TEST'`);
    await queryRunner.query(`ALTER TYPE status_type_enum ADD VALUE 'PROGRESS'`);
    await queryRunner.query(`ALTER TYPE status_type_enum ADD VALUE 'BACKLOG'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL не поддерживает удаление отдельных значений из enum
    // Поэтому для откката нужно пересоздать тип
    // Это сложный процесс, поэтому мы просто оставляем значения в БД
    // В production среде рекомендуется выполнить миграцию вниз вручную
    console.log('Downgrade of enum values requires manual intervention in production');
  }
}
