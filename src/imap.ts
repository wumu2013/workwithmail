import Imap from 'imap';
import { MailConfig } from './types';

export class ImapClient {
  private imap: Imap;
  private config: MailConfig['imap'];

  constructor(config: MailConfig['imap']) {
    this.config = config;
    this.imap = new Imap({
      user: config.user,
      password: config.password,
      host: config.host,
      port: config.port,
      tls: config.tls,
      connTimeout: 30000,
      authTimeout: 15000,
    });
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.imap.once('ready', () => {
        console.log('[IMAP] Connected');
        resolve();
      });
      this.imap.once('error', (err: Error) => {
        console.error('[IMAP] Connection error:', err.message);
        reject(err);
      });
      this.imap.connect();
    });
  }

  close(): void {
    this.imap.end();
    console.log('[IMAP] Disconnected');
  }

  async openFolder(folder: string = 'INBOX'): Promise<void> {
    return new Promise((resolve, reject) => {
      this.imap.openBox(folder, false, (err, box) => {
        if (err) {
          reject(err);
        } else {
          console.log(`[IMAP] Opened box: ${folder}, messages: ${box.messages.total}`);
          resolve();
        }
      });
    });
  }

  async searchSince(since: Date): Promise<any[]> {
    return new Promise((resolve, reject) => {
      this.imap.search([['SINCE', since]], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  async searchByUid(minUid: number): Promise<any[]> {
    return new Promise((resolve, reject) => {
      this.imap.search([['UID', `${minUid}:*`]], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  async fetchMessagesRaw(messages: any[]): Promise<Map<number, string>> {
    if (messages.length === 0) return new Map();

    return new Promise((resolve, reject) => {
      const rawMap = new Map<number, string>();
      const fetch = this.imap.fetch(messages, {
        bodies: '',
        markSeen: false,
      });

      fetch.on('message', (msg: any) => {
        let uid = 0;
        let rawEmail = '';

        msg.on('body', (stream: NodeJS.ReadableStream) => {
          let buffer = '';
          stream.on('data', (chunk: Buffer) => {
            buffer += chunk.toString('utf8');
          });
          stream.on('end', () => {
            rawEmail = buffer;
          });
        });

        msg.once('attributes', (attrs: any) => {
          uid = attrs.uid;
        });

        msg.once('end', () => {
          if (uid && rawEmail) {
            rawMap.set(uid, rawEmail);
          }
        });
      });

      fetch.once('error', reject);
      fetch.once('end', () => {
        resolve(rawMap);
      });
    });
  }

  async getNewEmails(minUid: number): Promise<Map<number, string>> {
    const messages = await this.searchByUid(minUid);
    return this.fetchMessagesRaw(messages);
  }
}
