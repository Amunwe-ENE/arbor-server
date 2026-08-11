import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * context_hash stores an algorithm-prefixed digest ("sha256:" + 64 hex chars =
 * 71 characters), which never fit the original VARCHAR(64). Every audit insert
 * failed with SQLSTATE 22001 and was swallowed by the fire-and-forget catch in
 * AuditService, so no authorization decision was ever recorded.
 *
 * Widened to 255 so a longer algorithm prefix or digest (e.g. sha512, 135
 * characters) does not reintroduce the same failure.
 */
export class WidenAuditContextHash1786451400000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE authz_audit_log ALTER COLUMN context_hash TYPE VARCHAR(255)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Rows written after `up` will not fit VARCHAR(64); truncate so the revert
    // cannot fail on existing data.
    await queryRunner.query(
      `UPDATE authz_audit_log SET context_hash = LEFT(context_hash, 64)`,
    );
    await queryRunner.query(
      `ALTER TABLE authz_audit_log ALTER COLUMN context_hash TYPE VARCHAR(64)`,
    );
  }
}
