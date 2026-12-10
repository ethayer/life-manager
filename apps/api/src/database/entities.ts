import { AuditEvent } from '../audit/audit-event.entity.js';
import { Affirmation } from '../affirmations/affirmation.entity.js';
import { EmailToken } from '../auth/email-token.entity.js';
import { Session } from '../auth/session.entity.js';
import { Attachment } from '../attachments/attachment.entity.js';
import { Category } from '../categories/category.entity.js';
import { Message } from '../conversations/message.entity.js';
import { Goal } from '../goals/goal.entity.js';
import { Invite } from '../invites/invite.entity.js';
import { Household } from '../households/household.entity.js';
import { ServerSetting } from '../server-settings/server-setting.entity.js';
import { Change } from '../sync/change.entity.js';
import { Tag } from '../tags/tag.entity.js';
import { Completion } from '../tasks/entities/completion.entity.js';
import { DayPlacement } from '../tasks/entities/day-placement.entity.js';
import { SubTask } from '../tasks/entities/sub-task.entity.js';
import { TaskRequest } from '../tasks/entities/task-request.entity.js';
import { TaskTag } from '../tasks/entities/task-tag.entity.js';
import { Task } from '../tasks/entities/task.entity.js';
import { AuthChallenge } from '../two-factor/auth-challenge.entity.js';
import { RecoveryCode } from '../two-factor/recovery-code.entity.js';
import { Passkey } from '../users/passkey.entity.js';
import { User } from '../users/user.entity.js';

/** Every entity, listed so the app, the CLI and tests load the same set. */
export const entities = [
  Household,
  User,
  Passkey,
  Session,
  EmailToken,
  AuthChallenge,
  RecoveryCode,
  ServerSetting,
  Invite,
  Category,
  Tag,
  Goal,
  Task,
  SubTask,
  TaskTag,
  Completion,
  DayPlacement,
  TaskRequest,
  Message,
  Attachment,
  Affirmation,
  Change,
  AuditEvent,
];
