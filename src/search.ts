import * as fs from 'fs';
import * as path from 'path';
import { Config } from './config';
import { MailMetadata, SearchOptions } from './types';

export class MailSearch {
  private storagePath: string;

  constructor(storagePath: string) {
    this.storagePath = storagePath;
  }

  search(options: SearchOptions): MailMetadata[] {
    const index = this.loadIndex();
    let results = index;

    if (options.from) {
      const fromLower = options.from.toLowerCase();
      results = results.filter(
        (m) =>
          m.from.toLowerCase().includes(fromLower) ||
          m.fromName.toLowerCase().includes(fromLower)
      );
    }

    if (options.to) {
      const toLower = options.to.toLowerCase();
      results = results.filter((m) => m.to.toLowerCase().includes(toLower));
    }

    if (options.subject) {
      const subjectLower = options.subject.toLowerCase();
      results = results.filter((m) => m.subject.toLowerCase().includes(subjectLower));
    }

    if (options.since) {
      const sinceDate = new Date(options.since);
      results = results.filter((m) => new Date(m.date) >= sinceDate);
    }

    if (options.until) {
      const untilDate = new Date(options.until);
      results = results.filter((m) => new Date(m.date) <= untilDate);
    }

    results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (options.limit && options.limit > 0) {
      results = results.slice(0, options.limit);
    }

    return results;
  }

  getByUid(uid: number): MailMetadata | null {
    const index = this.loadIndex();
    return index.find((m) => m.uid === uid) || null;
  }

  getEmailContent(filePath: string): string | null {
    if (!fs.existsSync(filePath)) {
      return null;
    }
    return fs.readFileSync(filePath, 'utf-8');
  }

  list(limit: number = 100): MailMetadata[] {
    return this.search({ limit });
  }

  private loadIndex(): MailMetadata[] {
    const indexPath = Config.getIndexPath(this.storagePath);
    if (fs.existsSync(indexPath)) {
      return JSON.parse(fs.readFileSync(indexPath, 'utf-8'));
    }
    return [];
  }

  getStats(): { total: number; storagePath: string; lastSync?: string } {
    const index = this.loadIndex();
    const state = Config.loadState(this.storagePath);

    return {
      total: index.length,
      storagePath: this.storagePath,
      lastSync: state.lastSyncTime,
    };
  }
}
