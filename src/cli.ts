import * as fs from 'fs';
import * as path from 'path';
import { ImapClient } from './imap';
import { MailSync } from './sync';
import { MailSearch } from './search';
import { MailSend } from './send';
import { Scheduler } from './scheduler';
import { Config } from './config';
import { SendOptions } from './types';

const yargs = require('yargs');

export interface Arguments {
  _: string[];
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  storage?: string;
  interval?: string;
  daemon?: boolean;
  from?: string;
  to?: string;
  subject?: string;
  body?: string;
  file?: string;
  since?: string;
  until?: string;
  limit?: number;
  show?: boolean;
  help?: boolean;
}

export async function run(): Promise<void> {
  const argv = yargs
    .command('sync', 'Sync emails from IMAP server')
    .command('search', 'Search emails by from/subject/date (or use find/grep in storage path to search content)')
    .command('send', 'Send an email')
    .command('config', 'Manage configuration')
    .command('status', 'Show sync status')
    .option('host', { alias: 'h', type: 'string', description: 'IMAP server host' })
    .option('port', { alias: 'p', type: 'number', description: 'IMAP server port' })
    .option('user', { alias: 'u', type: 'string', description: 'IMAP username' })
    .option('password', { alias: 'P', type: 'string', description: 'IMAP password' })
    .option('storage', { alias: 's', type: 'string', description: 'Storage path' })
    .option('interval', { alias: 'i', type: 'string', description: 'Sync interval (e.g., 5m, 10m)' })
    .option('daemon', { alias: 'd', type: 'boolean', description: 'Run as daemon' })
    .option('from', { type: 'string', description: 'From address' })
    .option('to', { type: 'string', description: 'To address' })
    .option('subject', { type: 'string', description: 'Email subject' })
    .option('body', { type: 'string', description: 'Email body' })
    .option('file', { type: 'string', description: 'Read body from file' })
    .option('since', { type: 'string', description: 'Search since date' })
    .option('until', { type: 'string', description: 'Search until date' })
    .option('limit', { type: 'number', default: 100, description: 'Limit results' })
    .option('show', { type: 'boolean', description: 'Show configuration' })
    .help()
    .alias('help', 'H')
    .parseSync() as Arguments;

  const config = new Config();

  if (argv.host) config.set('imap.host', argv.host);
  if (argv.port) config.set('imap.port', argv.port);
  if (argv.user) config.set('imap.user', argv.user);
  if (argv.password) config.set('imap.password', argv.password);
  if (argv.storage) config.set('storage.path', argv.storage);

  const cfg = config.get();

  const command = argv._[0];

  switch (command) {
    case 'sync':
      await handleSync(cfg, config, argv);
      break;
    case 'search':
      handleSearch(cfg, argv);
      break;
    case 'send':
      await handleSend(cfg, argv);
      break;
    case 'config':
      handleConfig(config, argv);
      break;
    case 'status':
      handleStatus(cfg);
      break;
    default:
      yargs.showHelp();
  }
}

async function handleSync(cfg: any, config: Config, argv: Arguments): Promise<void> {
  const storagePath = config.getStoragePath();

  if (!fs.existsSync(storagePath)) {
    fs.mkdirSync(storagePath, { recursive: true });
  }

  const client = new ImapClient(cfg.imap);
  const sync = new MailSync(client, storagePath);

  if (argv.daemon) {
    const intervalStr = argv.interval || '5m';
    const intervalMs = Scheduler.parseInterval(intervalStr);
    const scheduler = new Scheduler(client, sync, intervalMs);
    await scheduler.start();
  } else {
    try {
      await client.connect();
      await sync.sync();
    } finally {
      client.close();
    }
  }
}

function handleSearch(cfg: any, argv: Arguments): void {
  const storagePath = cfg.storage.path;
  const search = new MailSearch(storagePath);

  const options = {
    from: argv.from,
    to: argv.to,
    subject: argv.subject,
    since: argv.since,
    until: argv.until,
    limit: argv.limit,
  };

  const results = search.search(options);

  if (results.length === 0) {
    console.log('No emails found');
    return;
  }

  console.log(`Found ${results.length} emails:\n`);
  results.forEach((email, index) => {
    console.log(`${index + 1}. [${email.date}] ${email.fromName} <${email.from}>`);
    console.log(`   Subject: ${email.subject}`);
    console.log(`   UID: ${email.uid}`);
    console.log(`   File: ${email.filePath}\n`);
  });
}

async function handleSend(cfg: any, argv: Arguments): Promise<void> {
  if (!argv.to || !argv.subject) {
    console.error('Error: --to and --subject are required');
    process.exit(1);
  }

  let body = argv.body || '';

  if (argv.file) {
    if (!fs.existsSync(argv.file)) {
      console.error(`Error: File not found: ${argv.file}`);
      process.exit(1);
    }
    body = fs.readFileSync(argv.file, 'utf-8');
  }

  const sendOptions: SendOptions = {
    to: argv.to,
    subject: argv.subject,
    body,
    from: argv.from || cfg.smtp.user,
  };

  const sender = new MailSend(cfg.smtp);
  await sender.send(sendOptions);
}

function handleConfig(config: Config, argv: Arguments): void {
  if (argv.show) {
    const cfg = config.get();
    const safeConfig = {
      ...cfg,
      imap: { ...cfg.imap, password: '***' },
      smtp: { ...cfg.smtp, password: '***' },
    };
    console.log(JSON.stringify(safeConfig, null, 2));
  }
}

function handleStatus(cfg: any): void {
  const storagePath = cfg.storage.path;
  const search = new MailSearch(storagePath);
  const stats = search.getStats();

  console.log('Sync Status:');
  console.log(`  Storage Path: ${stats.storagePath}`);
  console.log(`  Total Emails: ${stats.total}`);
  console.log(`  Last Sync: ${stats.lastSync || 'Never'}`);
}
