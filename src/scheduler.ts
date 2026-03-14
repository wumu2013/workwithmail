import { ImapClient } from './imap';
import { MailSync } from './sync';

export class Scheduler {
  private intervalId: NodeJS.Timeout | null = null;
  private client: ImapClient;
  private sync: MailSync;
  private interval: number;

  constructor(client: ImapClient, sync: MailSync, interval: number = 300000) {
    this.client = client;
    this.sync = sync;
    this.interval = interval;
  }

  async start(intervalMs?: number): Promise<void> {
    const ms = intervalMs || this.interval;

    console.log(`[Scheduler] Starting daemon mode, interval: ${ms}ms`);

    await this.runSync();

    this.intervalId = setInterval(async () => {
      await this.runSync();
    }, ms);

    process.on('SIGINT', () => this.stop());
    process.on('SIGTERM', () => this.stop());
  }

  private async runSync(): Promise<void> {
    try {
      await this.client.connect();
      await this.sync.sync();
    } catch (error) {
      console.error('[Scheduler] Sync error:', error);
    } finally {
      this.client.close();
    }
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('[Scheduler] Stopped');
    }
  }

  static parseInterval(intervalStr: string): number {
    const match = intervalStr.match(/^(\d+)(s|m|h)?$/);
    if (!match) {
      return 300000;
    }

    const value = parseInt(match[1]);
    const unit = match[2] || 'm';

    switch (unit) {
      case 's':
        return value * 1000;
      case 'm':
        return value * 60 * 1000;
      case 'h':
        return value * 60 * 60 * 1000;
      default:
        return 300000;
    }
  }
}
