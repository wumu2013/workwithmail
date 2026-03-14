# WorkWithMail

为 AI Agent 设计的邮件管理工具，通过文件系统访问邮件。

## 功能

- 📥 **邮件同步** - 从 IMAP 服务器增量同步邮件到本地 Markdown 文件
- 🔍 **邮件检索** - 按发件人、主题、日期搜索邮件
- 📤 **邮件发送** - 通过 CLI 参数发送邮件
- ⏰ **定时同步** - 支持后台定时同步
- 📖 **可读性** - 邮件保存为 Markdown 格式，Base64 自动解码

## 快速开始

### 1. 安装

```bash
npm install -g workwithmail
```

或直接使用：

```bash
npx workwithmail
```

### 2. 配置

复制配置模板并编辑：

```bash
cp config.yaml.example config.yaml
```

编辑 `config.yaml`，填入邮箱信息：

```yaml
imap:
  host: imap.qq.com
  port: 993
  user: your-email@qq.com
  password: your-authorization-code  # QQ邮箱需使用授权码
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

### 3. 使用

```bash
# 同步邮件
workwithmail sync

# 搜索邮件
workwithmail search --from "xxx@.com"
workwithmail search --subject "订单"
workwithmail search --since "2024-01-01"

# 发送邮件
workwithmail send --to "xxx@.com" --subject "主题" --body "内容"

# 查看状态
workwithmail status

# 定时同步（后台运行）
workwithmail sync --daemon --interval 5m
```

## Agent 文件接口

Agent 可以通过文件系统管理邮件，存储结构如下：

```
mail-storage/
├── inbox/
│   ├── 2026/
│   │   └── 03/
│   │       └── 14/
│   │           ├── 1_欢迎订阅.md
│   │           └── 2_订单确认.md
├── index.json      # 邮件索引
├── state.json      # 同步状态
└── config.yaml     # 配置
```

### Agent 使用示例

#### 1. 读取邮件列表

```bash
# 查看所有邮件
cat mail-storage/index.json

# 搜索特定邮件
workwithmail search --from "customer@shop.com" --limit 10
```

#### 2. 读取邮件内容

```bash
# 直接读取 Markdown 文件
cat mail-storage/inbox/2026/03/14/1_欢迎订阅.md

# 内容示例：
# ---
# uid: 1
# from: "Sender" <sender@example.com>
# to: me@example.com
# subject: 欢迎订阅
# date: 2026-03-14T10:30:00.000Z
# ---
#
# 您好，感谢您的订阅！
```

#### 3. 发送邮件

```bash
# 发送简单邮件
workwithmail send \
  --to "recipient@example.com" \
  --subject "Hello" \
  --body "Hello World"

# 从文件读取内容发送
workwithmail send \
  --to "recipient@example.com" \
  --subject "Report" \
  --file /path/to/body.txt
```

#### 4. 检查同步状态

```bash
workwithmail status
# 输出：
# Sync Status:
#   Storage Path: ./mail-storage
#   Total Emails: 197
#   Last Sync: 2026-03-14T02:54:38.792Z
```

## CLI 命令

| 命令 | 说明 | 示例 |
|------|------|------|
| `sync` | 同步邮件 | `workwithmail sync` |
| `sync --daemon` | 后台定时同步 | `workwithmail sync --daemon --interval 5m` |
| `search` | 搜索邮件 | `workwithmail search --from "xxx@.com"` |
| `send` | 发送邮件 | `workwithmail send --to "x@.com" --subject "test" --body "hi"` |
| `status` | 查看状态 | `workwithmail status` |

## 环境变量

| 变量 | 说明 |
|------|------|
| `IMAP_HOST` | IMAP 服务器 |
| `IMAP_USER` | IMAP 用户名 |
| `IMAP_PASSWORD` | IMAP 密码 |
| `SMTP_HOST` | SMTP 服务器 |
| `SMTP_USER` | SMTP 用户名 |
| `SMTP_PASSWORD` | SMTP 密码 |
| `STORAGE_PATH` | 存储路径 |

## 注意事项

- 使用**授权码**而非登录密码
- 首次运行会同步全部历史邮件
- 后续运行只同步新邮件（增量同步）
