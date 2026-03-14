# WorkWithMail

Mail management tool for AI Agents - access emails via filesystem.

## Features

- 📥 **Mail Sync** - Incrementally sync emails from IMAP server to local Markdown files
- 🔍 **Mail Search** - Search emails by sender, subject, date
- 📤 **Send Email** - Send emails via CLI arguments
- ⏰ **Scheduled Sync** - Background periodic sync
- 📖 **Readable** - Emails saved as Markdown with Base64 auto-decoded

## Quick Start

### 1. Install

```bash
npm install -g workwithmail
```

Or use directly:

```bash
npx workwithmail
```

### 2. Config

Copy the config template and edit:

```bash
cp config.yaml.example config.yaml
```

Edit `config.yaml` with your email credentials:

```yaml
imap:
  host: imap.qq.com
  port: 993
  user: your-email@qq.com
  password: your-authorization-code
  tls: true
  folder: INBOX

smtp:
  host: smtp.qq.com
  port: 465
  user: your-email@qq.com
  password: your-authorization-code
  tls: true

storage:
  path: ./mail-storage
```

### 3. Usage

```bash
# Sync emails
workwithmail sync

# Search emails
workwithmail search --from "xxx@.com"
workwithmail search --subject "order"
workwithmail search --since "2024-01-01"

# Send email
workwithmail send --to "xxx@.com" --subject "subject" --body "content"

# Check status
workwithmail status

# Daemon mode (periodic sync)
workwithmail sync --daemon --interval 5m
```

## Agent File Interface

Agents can manage emails via filesystem. Storage structure:

```
mail-storage/
├── inbox/
│   ├── 2026/
│   │   └── 03/
│   │       └── 14/
│   │           ├── 1_welcome.md
│   │           └── 2_order_confirm.md
├── index.json      # Email index
├── state.json      # Sync state
└── config.yaml     # Configuration
```

### Agent Usage Examples

#### 1. Read Email List

```bash
# View all emails
cat mail-storage/index.json

# Search specific emails
workwithmail search --from "customer@shop.com" --limit 10
```

#### 2. Read Email Content

```bash
# Read Markdown file directly
cat mail-storage/inbox/2026/03/14/1_welcome.md

# Content example:
# ---
# uid: 1
# from: "Sender" <sender@example.com>
# to: me@example.com
# subject: Welcome
# date: 2026-03-14T10:30:00.000Z
# ---
#
# Hello, thanks for subscribing!
```

#### 3. Send Email

```bash
# Send simple email
workwithmail send \
  --to "recipient@example.com" \
  --subject "Hello" \
  --body "Hello World"

# Send from file
workwithmail send \
  --to "recipient@example.com" \
  --subject "Report" \
  --file /path/to/body.txt
```

#### 4. Check Sync Status

```bash
workwithmail status
# Output:
# Sync Status:
#   Storage Path: ./mail-storage
#   Total Emails: 197
#   Last Sync: 2026-03-14T02:54:38.792Z
```

## CLI Commands

| Command | Description | Example |
|---------|-------------|---------|
| `sync` | Sync emails | `workwithmail sync` |
| `sync --daemon` | Background sync | `workwithmail sync --daemon --interval 5m` |
| `search` | Search emails | `workwithmail search --from "xxx@.com"` |
| `send` | Send email | `workwithmail send --to "x@.com" --subject "test" --body "hi"` |
| `status` | Check status | `workwithmail status` |

## Environment Variables

| Variable | Description |
|----------|-------------|
| `IMAP_HOST` | IMAP server |
| `IMAP_USER` | IMAP username |
| `IMAP_PASSWORD` | IMAP password |
| `SMTP_HOST` | SMTP server |
| `SMTP_USER` | SMTP username |
| `SMTP_PASSWORD` | SMTP password |
| `STORAGE_PATH` | Storage path |

## Notes

- Use **authorization code** instead of login password
- First run will sync all historical emails
- Subsequent runs only sync new emails (incremental sync)
