import type { EntityManager } from 'typeorm';
import { type AuditAction, AuditEvent } from './audit-event.entity.js';

/** Adds one line to the audit log. */
export function audit(
  manager: EntityManager,
  actorUserId: string,
  action: AuditAction,
  subjectUserId: string | null = null,
  detail: string | null = null,
) {
  return manager
    .getRepository(AuditEvent)
    .insert({ actorUserId, subjectUserId, action, detail });
}
