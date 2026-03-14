export interface MailConfig {
  imap: {
    host: string;
    port: number;
    user: string;
    password: string;
    tls: boolean;
    folder: string;
  };
  smtp: {
    host: string;
    port: number;
    user: string;
    password: string;
    tls: boolean;
  };
  storage: {
    path: string;
  };
  sync: {
    interval: number; // in milliseconds
    enabled: boolean;
  };
}

export interface MailMetadata {
  uid: number;
  from: string;
  fromName: string;
  to: string;
  subject: string;
  date: string;
  filePath: string;
}

export interface SyncState {
  lastUid: number;
  lastSyncTime: string;
}

export interface SearchOptions {
  from?: string;
  to?: string;
  subject?: string;
  since?: string;
  until?: string;
  limit?: number;
}

export interface SendOptions {
  to: string;
  subject: string;
  body: string;
  from?: string;
  cc?: string;
  bcc?: string;
  attachments?: string[];
}
