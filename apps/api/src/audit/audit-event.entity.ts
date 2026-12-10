import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../database/base/base.entity.js';

/** Things worth a record of who did what to whom, such as viewing as someone. */
export const AuditAction = {
  ViewAsStarted: 'viewAs.started',
  ViewAsEnded: 'viewAs.ended',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

@Entity('audit_events')
@Index('IDX_audit_events_actor', ['actorUserId'])
@Index('IDX_audit_events_subject', ['subjectUserId'])
export class AuditEvent extends BaseEntity {
  /** Who did it. */
  @Column('uuid')
  actorUserId: string;

  /** Who it was done to, if anyone. */
  @Column('uuid', { nullable: true })
  subjectUserId: string | null;

  @Column('varchar', { length: 40 })
  action: AuditAction;

  /** A short note, such as why it ended ("exit", "timed out"). */
  @Column('varchar', { length: 200, nullable: true })
  detail: string | null;
}
