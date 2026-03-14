import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { MailSearch } from './search';
import { Config } from './config';

describe('MailSearch', () => {
  let tempDir: string;
  let search: MailSearch;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mailsearch-test-'));
    search = new MailSearch(tempDir);
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  describe('search', () => {
    it('should return empty array when no index exists', () => {
      const results = search.search({});
      expect(results).toEqual([]);
    });

    it('should filter by from address', () => {
      const indexPath = Config.getIndexPath(tempDir);
      fs.mkdirSync(path.dirname(indexPath), { recursive: true });
      fs.writeFileSync(indexPath, JSON.stringify([
        { uid: 1, from: 'test1@example.com', fromName: 'Test1', to: 'me@test.com', subject: 'Test 1', date: '2026-01-01T00:00:00.000Z', filePath: '/test/1.md' },
        { uid: 2, from: 'test2@example.com', fromName: 'Test2', to: 'me@test.com', subject: 'Test 2', date: '2026-01-02T00:00:00.000Z', filePath: '/test/2.md' },
      ]));

      const results = search.search({ from: 'test1' });
      expect(results).toHaveLength(1);
      expect(results[0].uid).toBe(1);
    });

    it('should filter by subject', () => {
      const indexPath = Config.getIndexPath(tempDir);
      fs.mkdirSync(path.dirname(indexPath), { recursive: true });
      fs.writeFileSync(indexPath, JSON.stringify([
        { uid: 1, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Hello World', date: '2026-01-01T00:00:00.000Z', filePath: '/test/1.md' },
        { uid: 2, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Goodbye', date: '2026-01-02T00:00:00.000Z', filePath: '/test/2.md' },
      ]));

      const results = search.search({ subject: 'Hello' });
      expect(results).toHaveLength(1);
      expect(results[0].subject).toContain('Hello');
    });

    it('should filter by date range', () => {
      const indexPath = Config.getIndexPath(tempDir);
      fs.mkdirSync(path.dirname(indexPath), { recursive: true });
      fs.writeFileSync(indexPath, JSON.stringify([
        { uid: 1, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Email 1', date: '2026-01-01T00:00:00.000Z', filePath: '/test/1.md' },
        { uid: 2, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Email 2', date: '2026-06-15T00:00:00.000Z', filePath: '/test/2.md' },
        { uid: 3, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Email 3', date: '2026-12-31T00:00:00.000Z', filePath: '/test/3.md' },
      ]));

      const results = search.search({ since: '2026-06-01', until: '2026-06-30' });
      expect(results).toHaveLength(1);
      expect(results[0].uid).toBe(2);
    });

    it('should respect limit', () => {
      const indexPath = Config.getIndexPath(tempDir);
      fs.mkdirSync(path.dirname(indexPath), { recursive: true });
      fs.writeFileSync(indexPath, JSON.stringify([
        { uid: 1, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Email 1', date: '2026-01-01T00:00:00.000Z', filePath: '/test/1.md' },
        { uid: 2, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Email 2', date: '2026-01-02T00:00:00.000Z', filePath: '/test/2.md' },
        { uid: 3, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Email 3', date: '2026-01-03T00:00:00.000Z', filePath: '/test/3.md' },
      ]));

      const results = search.search({ limit: 2 });
      expect(results).toHaveLength(2);
    });

    it('should sort by date descending', () => {
      const indexPath = Config.getIndexPath(tempDir);
      fs.mkdirSync(path.dirname(indexPath), { recursive: true });
      fs.writeFileSync(indexPath, JSON.stringify([
        { uid: 1, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Old', date: '2026-01-01T00:00:00.000Z', filePath: '/test/1.md' },
        { uid: 2, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'New', date: '2026-01-03T00:00:00.000Z', filePath: '/test/2.md' },
      ]));

      const results = search.search({});
      expect(results[0].subject).toBe('New');
      expect(results[1].subject).toBe('Old');
    });
  });

  describe('getStats', () => {
    it('should return correct stats', () => {
      const indexPath = Config.getIndexPath(tempDir);
      fs.mkdirSync(path.dirname(indexPath), { recursive: true });
      fs.writeFileSync(indexPath, JSON.stringify([
        { uid: 1, from: 'test@example.com', fromName: 'Test', to: 'me@test.com', subject: 'Test', date: '2026-01-01T00:00:00.000Z', filePath: '/test/1.md' },
      ]));

      const stats = search.getStats();
      expect(stats.total).toBe(1);
      expect(stats.storagePath).toBe(tempDir);
    });
  });
});
