import { Router } from 'express';
import { getSettings, saveSetting } from '../db.js';
import { configureAI, getAIConfig } from '../services/openrouter.js';
import { configureMailer, getMailerConfig } from '../services/mailer.js';
import { updateInterval, startScheduler } from '../services/scheduler.js';

const router = Router();

// GET /api/settings — 获取设置
router.get('/', (req, res) => {
  try {
    const settings = getSettings();
    const aiConfig = getAIConfig();
    const mailConfig = getMailerConfig();

    const mailHost = mailConfig.host || settings.mailHost || '';
    const mailPort = mailConfig.port || settings.mailPort || '587';
    const mailSecure = mailConfig.secure || settings.mailSecure || 'false';
    const mailUser = mailConfig.user || settings.mailUser || '';
    const mailTo = mailConfig.to || settings.mailTo || '';

    res.json({
      openRouterApiKey: settings.openRouterApiKey
        ? settings.openRouterApiKey.slice(0, 8) + '...' + settings.openRouterApiKey.slice(-4)
        : '',
      openRouterModel: settings.openRouterModel || 'google/gemini-2.5-flash',
      pollInterval: settings.pollInterval || '30',
      // Both naming conventions for frontend compatibility
      mailHost, mailPort, mailSecure, mailUser, mailTo,
      smtpHost: mailHost,
      smtpPort: mailPort,
      smtpSecure: mailSecure,
      smtpUser: mailUser,
      smtpPass: '',
      alertEmail: mailTo,
      hasMailPass: !!settings.mailPass,
      hasAI: aiConfig.hasApiKey,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

function saveSettingsBody(body) {
  const {
    openRouterApiKey, openRouterModel,
    pollInterval,
    mailHost, mailPort, mailSecure, mailUser, mailPass, mailTo,
    // Frontend uses smtpXxx naming
    smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass, alertEmail,
  } = body;

  // Resolve to canonical names
  const host = mailHost || smtpHost;
  const port = mailPort || smtpPort;
  const secure = mailSecure !== undefined ? mailSecure : smtpSecure;
  const user = mailUser || smtpUser;
  const pass = mailPass || smtpPass;
  const to = mailTo || alertEmail;

  // OpenRouter 配置
  if (openRouterApiKey && !openRouterApiKey.includes('...')) {
    saveSetting('openRouterApiKey', openRouterApiKey);
    configureAI({ apiKey: openRouterApiKey });
  }
  if (openRouterModel) {
    saveSetting('openRouterModel', openRouterModel);
    configureAI({ model: openRouterModel });
  }

  // 轮询间隔
  if (pollInterval) {
    saveSetting('pollInterval', String(pollInterval));
    updateInterval(parseInt(pollInterval) || 30);
  }

  // 邮件配置
  if (host) saveSetting('mailHost', host);
  if (port) saveSetting('mailPort', String(port));
  if (secure !== undefined) saveSetting('mailSecure', String(secure));
  if (user) saveSetting('mailUser', user);
  if (pass && pass.trim()) saveSetting('mailPass', pass);
  if (to) saveSetting('mailTo', to);

  // 重新初始化邮件服务
  const s = getSettings();
  configureMailer({
    host: host || s.mailHost,
    port: port || s.mailPort,
    secure: secure !== undefined ? secure : s.mailSecure,
    user: user || s.mailUser,
    pass: pass && pass.trim() ? pass : s.mailPass,
    to: to || s.mailTo,
  });
}

// POST /api/settings — 保存设置
router.post('/', (req, res) => {
  try {
    saveSettingsBody(req.body);
    res.json({ success: true, message: '设置已保存' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/settings — 保存设置（兼容前端 PUT）
router.put('/', (req, res) => {
  try {
    saveSettingsBody(req.body);
    res.json({ success: true, message: '设置已保存' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/settings/test-email — 测试邮件
router.post('/test-email', async (req, res) => {
  try {
    const { sendAlertEmail } = await import('../services/mailer.js');
    const result = await sendAlertEmail({
      keyword: '测试',
      title: '这是一封测试邮件',
      summary: '如果你收到这封邮件，说明邮件通知配置成功！',
      hotScore: 10,
      link: '',
    });
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
