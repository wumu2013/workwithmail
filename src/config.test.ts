import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { Config } from './config';

describe('Config', () => {
  let tempDir: string;
  let originalCwd: string;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'config-test-'));
    originalCwd = process.cwd();
    originalEnv = { ...process.env };
    // Clear all mail-related env vars
    delete process.env.IMAP_HOST;
    delete process.env.IMAP_PORT;
    delete process.env.IMAP_USER;
    delete process.env.IMAP_PASSWORD;
    delete process.env.IMAP_TLS;
    delete process.env.IMAP_FOLDER;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASSWORD;
    delete process.env.SMTP_TLS;
    delete process.env.STORAGE_PATH;
    delete process.env.SYNC_INTERVAL;
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    process.env = originalEnv;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  describe('loadConfig', () => {
    it('should return default config when no config file exists', () => {
      const config = new Config();
      const cfg = config.get();
      
      // Config should have required structure
      expect(cfg.imap).toBeDefined();
      expect(cfg.imap.port).toBe(993);
      expect(cfg.smtp).toBeDefined();
      expect(cfg.storage).toBeDefined();
    });

    it('should load config from yaml file', () => {
      const configContent = `
imap:
  host: imap.test.com
  port: 993
  user: test@test.com
  password: secret
smtp:
  host: smtp.test.com
  port: 465
storage:
  path: ./my-mails
`;
      fs.writeFileSync(path.join(tempDir, 'config.yaml'), configContent);

      const config = new Config();
      const cfg = config.get();

      expect(cfg.imap.host).toBe('imap.test.com');
      expect(cfg.imap.user).toBe('test@test.com');
      expect(cfg.storage.path).toBe('./my-mails');
    });

    it('should merge partial config with defaults', () => {
      const configContent = `
imap:
  host: imap.test.com
`;
      fs.writeFileSync(path.join(tempDir, 'config.yaml'), configContent);

      const config = new Config();
      const cfg = config.get();

      expect(cfg.imap.host).toBe('imap.test.com');
      expect(cfg.imap.port).toBe(993); // default
    });
  });

  describe('getStoragePath', () => {
    it('should return storage path from config', () => {
      const configContent = `
storage:
  path: /custom/path
`;
      fs.writeFileSync(path.join(tempDir, 'config.yaml'), configContent);

      const config = new Config();
      expect(config.getStoragePath()).toBe('/custom/path');
    });
  });

  describe('set', () => {
    it('should update config values', () => {
      const config = new Config();
      config.set('imap.host', 'new.host.com');
      
      expect(config.get().imap.host).toBe('new.host.com');
    });
  });

  describe('static methods', () => {
    it('should load state', () => {
      const statePath = path.join(tempDir, 'state.json');
      fs.writeFileSync(statePath, JSON.stringify({ lastUid: 100, lastSyncTime: '2026-01-01T00:00:00Z' }));

      const state = Config.loadState(tempDir);
      expect(state.lastUid).toBe(100);
    });

    it('should return default state when no state file', () => {
      const state = Config.loadState(tempDir);
      expect(state.lastUid).toBe(0);
      expect(state.lastSyncTime).toBe('');
    });

    it('should save state', () => {
      Config.saveState(tempDir, { lastUid: 200, lastSyncTime: '2026-02-01T00:00:00Z' });

      const state = Config.loadState(tempDir);
      expect(state.lastUid).toBe(200);
    });
  });
});
