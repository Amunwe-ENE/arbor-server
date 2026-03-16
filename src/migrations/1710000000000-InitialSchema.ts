import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1710000000000 implements MigrationInterface {
  name = 'InitialSchema1710000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE cedar_policies (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name          VARCHAR(255) NOT NULL,
        description   TEXT DEFAULT '',
        policy_text   TEXT NOT NULL,
        is_active     BOOLEAN DEFAULT true,
        tags          JSONB DEFAULT '[]',
        created_by    VARCHAR(255) DEFAULT '',
        created_at    TIMESTAMPTZ DEFAULT now(),
        updated_at    TIMESTAMPTZ DEFAULT now()
      )
    `);

    await queryRunner.query(
      `CREATE INDEX idx_policies_active ON cedar_policies (is_active)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_policies_tags ON cedar_policies USING GIN (tags)`,
    );

    await queryRunner.query(`
      CREATE TABLE cedar_schema (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        schema_text   TEXT NOT NULL,
        updated_by    VARCHAR(255) DEFAULT '',
        updated_at    TIMESTAMPTZ DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE authz_audit_log (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        principal     VARCHAR(512) NOT NULL,
        action        VARCHAR(512) NOT NULL,
        resource      VARCHAR(512) NOT NULL,
        context_hash  VARCHAR(64) NOT NULL,
        decision      VARCHAR(10) NOT NULL,
        reasons       JSONB DEFAULT '{}',
        signed_token  TEXT NOT NULL,
        duration_ms   INTEGER DEFAULT 0,
        caller_ip     VARCHAR(45) DEFAULT '',
        created_at    TIMESTAMPTZ DEFAULT now()
      )
    `);

    await queryRunner.query(
      `CREATE INDEX idx_audit_created ON authz_audit_log (created_at DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_audit_principal ON authz_audit_log (principal)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_audit_decision ON authz_audit_log (decision)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS authz_audit_log`);
    await queryRunner.query(`DROP TABLE IF EXISTS cedar_schema`);
    await queryRunner.query(`DROP TABLE IF EXISTS cedar_policies`);
  }
}
