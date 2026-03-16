import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('authz_audit_log')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 512 })
  principal: string;

  @Column({ length: 512 })
  action: string;

  @Column({ length: 512 })
  resource: string;

  @Column({ name: 'context_hash', length: 64 })
  contextHash: string;

  @Column({ length: 10 })
  decision: string;

  @Column({ type: 'jsonb', default: {} })
  reasons: Record<string, any>;

  @Column({ name: 'signed_token', type: 'text' })
  signedToken: string;

  @Column({ name: 'duration_ms', default: 0 })
  durationMs: number;

  @Column({ name: 'caller_ip', length: 45, default: '' })
  callerIp: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
