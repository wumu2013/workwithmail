# 📋 PRD - WorkWithMail

## 1. 项目概述

| 项目 | 内容 |
|------|------|
| **项目名称** | WorkWithMail |
| **项目类型** | CLI 邮件工具 |
| **核心价值** | 为 AI Agent 提供文件系统方式的邮件访问渠道（同步、检索、发送） |
| **目标用户** | AI Agent / LLM |
| **技术栈** | Node.js + TypeScript + IMAP + SMTP |

---

## 2. 功能需求

### 2.1 核心功能

| 需求 ID | 功能 | 优先级 | 描述 |
|---------|------|--------|------|
| F001 | IMAP 增量同步 | P0 | 连接 IMAP 邮箱，持续同步新邮件到本地 EML 文件 |
| F002 | 定时同步 | P0 | 支持按间隔（如 5 分钟）自动同步 |
| F003 | 断点续传 | P0 | 记录已同步 UID，避免重复下载 |
| F004 | 邮件检索 | P0 | 按发件人、主题、日期范围过滤 |
| F005 | 邮件发送 | P0 | CLI 参数方式发送邮件 |
| F006 | 全文搜索 | P1 | 按关键词搜索邮件内容 |

### 2.2 配置管理

| 需求 ID | 功能 | 描述 |
|---------|------|------|
| F010 | 环境变量配置 | 通过环境变量传入 IMAP/SMTP 凭据 |
| F011 | YAML 配置文件 | 运行时配置保存到 config.yaml |
| F012 | CLI 参数覆盖 | CLI 参数可覆盖配置文件 |

---

## 3. 文件接口设计

### 3.1 目录结构

```
{storage_path}/
├── inbox/                    # 按日期组织的邮件目录
│   ├── 2026/
│   │   └── 03/
│   │       └── 13/
│   │           ├── 1234_订单确认.eml
│   │           └── 1235_会议通知.eml
├── index.json               # 邮件元数据索引（快速检索）
├── state.json               # 同步状态（last_uid, last_sync_time）
└── config.yaml              # 运行时配置（YAML 格式）
```

### 3.2 文件命名规则

- 格式：`{uid}_{subject}.eml`
- 非法字符处理：正则替换 `/\:*?"<>|/` 为 `_`

---

## 4. CLI 命令设计

### 4.1 同步命令

```bash
# 立即同步一次
mail sync

# 后台定时同步（每5分钟）
mail sync --daemon --interval 5m
```

### 4.2 检索命令

```bash
# 列出所有邮件
mail search

# 按发件人搜索
mail search --from "xxx@.com"

# 按主题搜索
mail search --subject "订单"

# 按日期范围搜索
mail search --since "2024-01-01" --until "2024-12-31"

# 组合搜索
mail search --from "xxx@.com" --subject "订单" --limit 50
```

### 4.3 发送命令

```bash
# 发送邮件
mail send --to "xxx@.com" --subject "主题" --body "内容"

# 从文件读取邮件正文
mail send --to "xxx@.com" --subject "主题" --file body.txt
```

### 4.4 管理命令

```bash
# 显示当前配置
mail config --show

# 显示同步状态
mail status

# 查看帮助
mail --help
```

---

## 5. 环境变量

| 变量名 | 必填 | 默认值 | 描述 |
|--------|------|--------|------|
| IMAP_HOST | 是 | - | IMAP 服务器地址 |
| IMAP_PORT | 否 | 993 | IMAP 端口 |
| IMAP_USER | 是 | - | IMAP 用户名 |
| IMAP_PASSWORD | 是 | - | IMAP 密码/授权码 |
| IMAP_TLS | 否 | true | 是否使用 TLS |
| IMAP_FOLDER | 否 | INBOX | 同步文件夹 |
| SMTP_HOST | 是 | - | SMTP 服务器地址 |
| SMTP_PORT | 否 | 465 | SMTP 端口 |
| SMTP_USER | 是 | - | SMTP 用户名 |
| SMTP_PASSWORD | 是 | - | SMTP 密码 |
| SMTP_TLS | 否 | true | 是否使用 TLS |
| STORAGE_PATH | 否 | ./mail-storage | 本地存储路径 |
| SYNC_INTERVAL | 否 | 300000 | 同步间隔（毫秒） |

---

## 6. 配置文件示例

### config.yaml

```yaml
imap:
  host: imap.example.com
  port: 993
  user: your-email@example.com
  password: your-password
  tls: true
  folder: INBOX

smtp:
  host: smtp.example.com
  port: 465
  user: your-email@example.com
  password: your-password
  tls: true

storage:
  path: ./mail-storage

sync:
  interval: 300000  # 5 minutes
  enabled: true
```

配置优先级：**CLI 参数 > 环境变量 > config.yaml > 默认值**

---

## 6. 非功能需求

| 需求 | 描述 |
|------|------|
| NF001 稳定性 | 异常捕获、日志记录、进程不崩溃 |
| NF002 性能 | 增量同步只处理新邮件 |
| NF003 安全 | 凭据通过环境变量/配置文件传入，不硬编码 |
| NF004 可扩展 | 模块化设计，便于扩展 |

---

## 7. 异常处理

| 场景 | 处理方式 |
|------|----------|
| IMAP 连接失败 | 输出错误信息，退出码 1 |
| 认证失败 | 输出错误信息，退出码 1 |
| 网络超时 | 重试 3 次后退出 |
| 文件写入失败 | 记录错误，跳过该邮件继续 |
| 配置文件缺失 | 使用默认值并提示 |
