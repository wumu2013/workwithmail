import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { MailConfig, SyncState } from './types';

const DEFAULT_CONFIG: MailConfig = {
  imap: {
    host: process.env.IMAP_HOST || '',
    port: parseInt(process.env.IMAP_PORT || '993'),
    user: process.env.IMAP_USER || '',
    password: process.env.IMAP_PASSWORD || '',
    tls: process.env.IMAP_TLS !== 'false',
    folder: process.env.IMAP_FOLDER || 'INBOX',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '465'),
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASSWORD || '',
    tls: process.env.SMTP_TLS !== 'false',
  },
  storage: {
    path: process.env.STORAGE_PATH || './mail-storage',
  },
  sync: {
    interval: parseInt(process.env.SYNC_INTERVAL || '300000'),
    enabled: true,
  },
};

export class Config {
  private config: MailConfig;
  private configPath: string;

  constructor() {
    const possiblePaths = [
      path.join(process.cwd(), 'config.yaml'),
      path.join(process.cwd(), 'mail-storage', 'config.yaml'),
      path.join(__dirname, '..', 'config.yaml'),
      path.join(__dirname, '..', 'mail-storage', 'config.yaml'),
    ];

    this.configPath = possiblePaths.find(p => fs.existsSync(p)) || possiblePaths[0];
    this.config = this.loadConfig();
  }

  private loadConfig(): MailConfig {
    const envConfig = DEFAULT_CONFIG;
    if (fs.existsSync(this.configPath)) {
      const fileContent = fs.readFileSync(this.configPath, 'utf-8');
      const fileConfig = yaml.load(fileContent) as Partial<MailConfig>;
      return this.mergeConfig(envConfig, fileConfig);
    }
    return envConfig;
  }

  private mergeConfig(defaultConfig: MailConfig, fileConfig: Partial<MailConfig>): MailConfig {
    const result: MailConfig = { ...defaultConfig };

    if (fileConfig.imap) {
      result.imap = { ...result.imap, ...fileConfig.imap };
    }
    if (fileConfig.smtp) {
      result.smtp = { ...result.smtp, ...fileConfig.smtp };
    }
    if (fileConfig.storage) {
      result.storage = { ...result.storage, ...fileConfig.storage };
    }
    if (fileConfig.sync) {
      result.sync = { ...result.sync, ...fileConfig.sync };
    }

    return result;
  }

  get(): MailConfig {
    return this.config;
  }

  getStoragePath(): string {
    return this.config.storage.path;
  }

  getImapConfig() {
    return this.config.imap;
  }

  getSmtpConfig() {
    return this.config.smtp;
  }

  set(key: string, value: any): void {
    const keys = key.split('.');
    let obj: any = this.config;
    for (let i = 0; i < keys.length - 1; i++) {
      obj = obj[keys[i]];
    }
    obj[keys[keys.length - 1]] = value;
    this.save();
  }

  save(): void {
    const dir = path.dirname(this.configPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.configPath, yaml.dump(this.config, { indent: 2 }), 'utf-8');
  }

  static getStatePath(storagePath: string): string {
    return path.join(storagePath, 'state.json');
  }

  static getIndexPath(storagePath: string): string {
    return path.join(storagePath, 'index.json');
  }

  static loadState(storagePath: string): SyncState {
    const statePath = this.getStatePath(storagePath);
    if (fs.existsSync(statePath)) {
      return JSON.parse(fs.readFileSync(statePath, 'utf-8'));
    }
    return { lastUid: 0, lastSyncTime: '' };
  }

  static saveState(storagePath: string, state: SyncState): void {
    const statePath = this.getStatePath(storagePath);
    const dir = path.dirname(statePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
  }
}
