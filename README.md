# ZSJ Hot Monitor — AI 驱动热点雷达

> 版本: v1.0 | 日期: 2026-06-08 | 状态: 设计中

---

## 一、项目概述

作为一个 AI 编程博主，需要第一时间获取热点信息（如 AI 大模型更新），不能依赖人工手动搜索。本项目利用工具自动发现和验证热点变化，及时发送通知，让用户走在吃瓜第一线。

轻量级工具类项目，采用敏捷开发方式。

---

## 二、功能需求

### 2.1 关键词监控
- 用户手动输入要监控的关键词
- 当关键词相关内容出现时，通过 AI 识别是否为真正的热点（排除假冒、标题党、广告等）
- 发现真实热点后第一时间发送通知

### 2.2 领域热点发现
- 用户输入指定领域范围（如"AI编程"）
- 每隔一段时间自动搜集该领域内的热点
- AI 筛选和排序后展示给用户

### 2.3 通知推送
- 浏览器桌面通知（Web Notification API）
- 页面内 Toast 实时提示
- 邮件通知（SMTP）

### 2.4 产品形式
- 响应式兼容的 Web 页面
- 后续封装成 Agent Skills，可交给其他 AI 使用

---

## 三、技术方案

### 3.1 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **前端** | React 18 + Vite + Tailwind CSS | 现代 SPA，响应式布局 |
| **后端** | Node.js + Express | RESTful API 服务 |
| **AI 服务** | OpenRouter API | 统一接入多种 LLM，JSON 结构化输出 |
| **数据存储** | SQLite (better-sqlite3) | 嵌入式数据库，零配置，高性能同步 API |
| **定时任务** | node-cron | 轮询调度 |
| **邮件** | Nodemailer | SMTP 发送邮件 |
| **数据源** | 多源聚合 | Google News RSS / Reddit API / Hacker News API / 网页爬虫 / Twitter API |

### 3.2 项目结构

```
zsj-hot-monitor/
├── server/                   # 后端服务
│   ├── package.json
│   ├── index.js              # Express 入口
│   ├── db.js                 # SQLite 数据库初始化与操作
│   ├── routes/
│   │   ├── keywords.js       # 关键词 CRUD + 监控触发
│   │   ├── hotspots.js       # 热点查询
│   │   ├── alerts.js         # 通知/警报
│   │   ├── discover.js       # 领域热点发现
│   │   ├── settings.js       # 设置管理
│   │   └── stats.js          # 统计
│   ├── services/
│   │   ├── openrouter.js     # OpenRouter AI 调用
│   │   ├── sources.js        # 多源数据聚合（Google News/Reddit/HN/爬虫/Twitter）
│   │   ├── mailer.js         # 邮件发送（Nodemailer）
│   │   └── scheduler.js      # 定时任务调度
│   └── data/                 # SQLite 数据库文件
├── client/                   # 前端
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api.js            # API 请求封装
│       ├── components/
│       │   ├── Header.jsx
│       │   ├── TabNav.jsx
│       │   ├── Toast.jsx
│       │   └── ...
│       └── pages/
│           ├── Monitor.jsx   # 关键词监控
│           ├── Discover.jsx  # 热点发现
│           ├── Hotspots.jsx  # 热点列表
│           ├── Alerts.jsx    # 通知中心
│           └── Settings.jsx  # 设置
└── README.md
```

### 3.3 数据源方案

| 数据源 | 方式 | 端点/说明 |
|------|------|---------|
| **Google News** | RSS 抓取 | `https://news.google.com/rss/search?q={keyword}&hl=zh-CN` |
| **Reddit** | 免费 API | `https://www.reddit.com/search.json?q={keyword}&sort=new` |
| **Hacker News** | Algolia API | `https://hn.algolia.com/api/v1/search?query={keyword}` |
| **网页爬虫** | 后端 fetch | 爬取搜索引擎结果页，控制频率避免封禁 |
| **Twitter (X)** | twitterapi.io | `GET /twitter/tweet/advanced_search?query={keyword}&queryType=Latest`，Header: `X-API-Key` |

> **注意**：所有数据源并行请求，AI 统一去重和筛选。

### 3.4 OpenRouter AI 集成

- **端点**: `POST https://openrouter.ai/api/v1/chat/completions`
- **认证**: `Authorization: Bearer <API_KEY>`
- **推荐模型**: `google/gemini-2.5-flash` (性价比高)
- **结构化输出**: `response_format: { type: "json_object" }`
- **Headers**: `HTTP-Referer`, `X-Title` 用于应用标识

### 3.5 SQLite 数据库设计

```sql
-- 关键词表
CREATE TABLE keywords (
  id TEXT PRIMARY KEY,
  keyword TEXT NOT NULL UNIQUE,
  enabled INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  last_checked TEXT,
  hit_count INTEGER DEFAULT 0
);

-- 热点表
CREATE TABLE hotspots (
  id TEXT PRIMARY KEY,
  keyword TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  link TEXT,
  source TEXT,
  ai_summary TEXT,
  ai_hot_score INTEGER,
  ai_is_real INTEGER DEFAULT 1,
  ai_reason TEXT,
  pub_date TEXT,
  discovered_at TEXT NOT NULL,
  is_read INTEGER DEFAULT 0
);

-- 通知表
CREATE TABLE alerts (
  id TEXT PRIMARY KEY,
  hotspot_id TEXT,
  keyword TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  hot_score INTEGER,
  created_at TEXT NOT NULL,
  is_read INTEGER DEFAULT 0
);

-- 设置表
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

### 3.6 通知方案

| 方式 | 实现 | 说明 |
|------|------|------|
| **浏览器通知** | Web Notification API | 需用户授权，切换窗口也能收到 |
| **页面 Toast** | React 组件 | 页面内实时弹出 |
| **邮件通知** | Nodemailer + SMTP | 支持 Gmail/QQ邮箱/企业邮箱等 |

邮件配置（用户在设置页填写）：
- SMTP Host / Port
- 邮箱账号 / 授权码
- 接收邮箱

### 3.7 检测频率

- 默认：**30 分钟**
- 范围：1 - 60 分钟
- 用户在设置页自定义
- 后端 node-cron 按配置轮询

---

## 四、API 设计

### 4.1 关键词
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/keywords` | 获取所有关键词 |
| POST | `/api/keywords` | 添加关键词 |
| PUT | `/api/keywords/:id` | 更新关键词（启用/禁用） |
| DELETE | `/api/keywords/:id` | 删除关键词 |
| POST | `/api/keywords/:id/check` | 手动触发检查 |

### 4.2 热点
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/hotspots` | 获取热点列表（支持 keyword/limit/unread 筛选） |
| PUT | `/api/hotspots/:id/read` | 标记已读 |
| PUT | `/api/hotspots/read-all` | 全部已读 |

### 4.3 通知
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/alerts` | 获取通知列表 |
| PUT | `/api/alerts/:id/read` | 标记已读 |

### 4.4 发现
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/discover` | 领域热点发现 |

### 4.5 设置
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/settings` | 获取设置 |
| POST | `/api/settings` | 保存设置 |

### 4.6 统计
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/stats` | 获取统计信息 |
| GET | `/api/health` | 健康检查 |

---

## 五、UI 设计风格

- **赛博朋克霓虹科技风**
- 深色背景 (`#0a0e17`)
- 霓虹配色：青色 `#00ffc4`、紫色 `#a855f7`、粉色 `#ff2d95`
- 毛玻璃卡片效果
- 动态粒子背景 + 网格线 overlay
- 5 个 Tab：关键词监控 / 热点发现 / 热点列表 / 通知中心 / 设置
- 响应式适配：手机 / 平板 / 桌面

---

## 六、开发步骤

| 步骤 | 内容 | 状态 |
|------|------|------|
| Step 1 | 搭建 Express 后端 + SQLite + 所有 API + 多源数据聚合 + AI 识别 + 邮件通知 | 待开始 |
| Step 2 | React + Vite + Tailwind 前端页面（5 Tab + 赛博朋克霓虹风） | 待开始 |
| Step 3 | 安装依赖 + 联调测试 + 验证完整流程 | 待开始 |
| Step 4 | 封装为 Agent Skills | 待开始 |

---

## 七、注意事项

1. 前端页面要足够独特，不要千篇一律
2. 先完成网页版、确保功能正常使用之后，再开发 Agent Skills
3. 利用 OpenRouter 对接 AI 服务
4. 多数据源并行聚合，避免单一信息源偏差
5. 网页爬虫需控制请求频率，避免被封禁
