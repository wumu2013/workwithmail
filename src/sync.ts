import * as fs from 'fs';
import * as path from 'path';
import { simpleParser } from 'mailparser';
import { ImapClient } from './imap';
import { Config } from './config';
import { MailMetadata, SyncState } from './types';

export class MailSync {
  private client: ImapClient;
  private storagePath: string;

  constructor(client: ImapClient, storagePath: string) {
    this.client = client;
    this.storagePath = storagePath;
  }

  async sync(): Promise<void> {
    const state = Config.loadState(this.storagePath);
    const lastUid = state.lastUid;

    console.log(`[Sync] Starting sync, last UID: ${lastUid}`);

    try {
      await this.client.openFolder();

      const emails = await this.client.getNewEmails(lastUid + 1);

      if (emails.size === 0) {
        console.log('[Sync] No new emails');
        this.updateState(lastUid);
        return;
      }

      console.log(`[Sync] Found ${emails.size} new emails`);

      let savedCount = 0;
      const index = this.loadIndex();

      for (const [uid, rawEmail] of emails) {
        try {
          await this.saveEmail(uid, rawEmail, index);
          savedCount++;
          if (uid > lastUid) {
            state.lastUid = uid;
          }
        } catch (err) {
          console.error(`[Sync] Failed to save email UID ${uid}:`, err);
        }
      }

      this.saveIndex(index);
      this.updateState(state.lastUid);

      console.log(`[Sync] Saved ${savedCount} emails`);
    } catch (error) {
      console.error('[Sync] Sync failed:', error);
      throw error;
    }
  }

  private async saveEmail(uid: number, rawEmail: string, index: MailMetadata[]): Promise<void> {
    const parsed = await simpleParser(rawEmail);

    const fromObj = parsed.from?.value[0];
    const toObj = parsed.to?.value[0];

    const fromName = fromObj?.name || '';
    const from = fromObj?.address || '';
    const to = toObj?.address || '';
    const subject = parsed.subject || '(No Subject)';
    const date = parsed.date ? parsed.date.toISOString() : new Date().toISOString();
    const textBody = parsed.text || '(无正文)';
    const htmlBody = parsed.html || '';

    const frontmatter = `---
uid: ${uid}
from: "${fromName}" <${from}>
to: ${to}
subject: ${subject}
date: ${date}
---

${textBody}
`;

    const emailPath = this.parseEmailPath(parsed.date, uid, subject);
    const dir = path.dirname(emailPath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(emailPath, frontmatter, 'utf8');

    index.push({
      uid,
      from,
      fromName,
      to,
      subject,
      date,
      filePath: emailPath,
    });
  }

  private parseEmailPath(date: Date | null, uid: number, subject: string): string {
    let dateObj: Date;
    if (date && !isNaN(date.getTime())) {
      dateObj = date;
    } else {
      dateObj = new Date();
    }

    const year = dateObj.getFullYear().toString();
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const day = dateObj.getDate().toString().padStart(2, '0');

    const fileName = `${uid}_${this.sanitizeFileName(subject)}.md`;
    return path.join(this.storagePath, 'inbox', year, month, day, fileName);
  }

  private sanitizeFileName(name: string): string {
    return name
      .replace(/[\/\\:*?"<>|]/g, '_')
      .replace(/\s+/g, '_')
      .substring(0, 100);
  }

  private loadIndex(): MailMetadata[] {
    const indexPath = Config.getIndexPath(this.storagePath);
    if (fs.existsSync(indexPath)) {
      return JSON.parse(fs.readFileSync(indexPath, 'utf-8'));
    }
    return [];
  }

  private saveIndex(index: MailMetadata[]): void {
    const indexPath = Config.getIndexPath(this.storagePath);
    const dir = path.dirname(indexPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));
  }

  private updateState(lastUid: number): void {
    const state: SyncState = {
      lastUid,
      lastSyncTime: new Date().toISOString(),
    };
    Config.saveState(this.storagePath, state);
  }
}
