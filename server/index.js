import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { getSettings, saveSetting } from './db.js';
import { configureAI, getAIConfig } from './services/openrouter.js';
import { configureMailer } from './services/mailer.js';
import { startScheduler } from './services/scheduler.js';

import keywordsRouter from './routes/keywords.js';
import hotspotsRouter from './routes/hotspots.js';
import alertsRouter from './routes/alerts.js';
import discoverRouter from './routes/discover.js';
import settingsRouter from './routes/settings.js';
import statsRouter from './routes/stats.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3456;

// ==================== 中间件 ====================
app.use(cors());
app.use(express.json());

// ==================== 初始化配置 ====================
function initConfig() {
  const settings = getSettings();

  // 从 .env 环境变量补充缺失的配置（数据库优先，.env 作为后备）
  const env = {
    openRouterApiKey: process.env.OPENROUTER_API_KEY,
    openRouterModel: process.env.OPENROUTER_MODEL,
    mailHost: process.env.SMTP_HOST,
    mailPort: process.env.SMTP_PORT,
    mailSecure: process.env.SMTP_SECURE,
    mailUser: process.env.SMTP_USER,
    mailPass: process.env.SMTP_PASS,
    mailTo: process.env.ALERT_EMAIL,
    pollInterval: process.env.POLL_INTERVAL,
  };

  // 将 .env 中定义但数据库中没有的配置写入数据库
  for (const [key, value] of Object.entries(env)) {
    if (value && !settings[key]) {
      saveSetting(key, value);
      settings[key] = value;
      console.log(`[Config] 从 .env 加载: ${key}`);
    }
  }

  // OpenRouter
  if (settings.openRouterApiKey) {
    configureAI({
      apiKey: settings.openRouterApiKey,
      model: settings.openRouterModel || 'google/gemini-2.5-flash',
    });
  }

  // 邮件
  if (settings.mailHost && settings.mailUser) {
    configureMailer({
      host: settings.mailHost,
      port: settings.mailPort || '587',
      secure: settings.mailSecure === 'true',
      user: settings.mailUser,
      pass: settings.mailPass || '',
      to: settings.mailTo || '',
    });
  }

  // 定时任务
  const interval = parseInt(settings.pollInterval) || 30;
  startScheduler(interval);
}

// ==================== 路由 ====================
app.use('/api/keywords', keywordsRouter);
app.use('/api/hotspots', hotspotsRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/discover', discoverRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/stats', statsRouter);
app.get('/api/health', (req, res) => {
  const settings = getSettings();
  res.json({
    status: 'ok',
    model: settings.openRouterModel || 'google/gemini-2.5-flash',
    hasAI: !!settings.openRouterApiKey,
    hasWeibo: true,
    hasBilibili: true,
    pollInterval: settings.pollInterval || '30',
    time: new Date().toISOString(),
  });
});

// ==================== 启动 ====================
initConfig();

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║        🔥 ZSJ Hot Monitor v1.0.0            ║
║        AI 驱动热点监控已启动                   ║
║        地址: http://localhost:${PORT}            ║
║        API:  http://localhost:${PORT}/api/health ║
╚══════════════════════════════════════════════╝
  `);
});
