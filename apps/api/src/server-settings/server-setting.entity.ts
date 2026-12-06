import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { JSON_TEXT } from '../database/columns.js';

/** Server-wide settings an admin changes in the app, such as SMTP. */
@Entity('server_settings')
export class ServerSetting {
  @PrimaryColumn('varchar', { length: 64 })
  key: string;

  @Column(JSON_TEXT)
  value: unknown;

  @UpdateDateColumn()
  updatedAt: Date;
}
