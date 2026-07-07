// 邮件通知服务 (Nodemailer)
// API 文档: https://nodemailer.com/

import nodemailer from 'nodemailer';

let transporter = null;
let config = {};

/**
 * 初始化/更新邮件配置
 * @param {object} opts - { host, port, secure, user, pass, to }
 */
export function configureMailer(opts) {
  config = { ...config, ...opts };
  if (config.host && config.user && config.pass) {
    transporter = nodemailer.createTransport({
      host: config.host,
      port: parseInt(config.port) || 587,
      secure: config.secure === true || config.secure === 'true' || parseInt(config.port) === 465,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });
    console.log('[Mailer] 邮件服务已配置');
  }
}

/**
 * 获取邮件配置（隐藏密码）
 */
export function getMailerConfig() {
  return {
    host: config.host || '',
    port: config.port || '',
    secure: config.secure || false,
    user: config.user || '',
    to: config.to || '',
    hasPass: !!config.pass,
  };
}

/**
 * 发送热点通知邮件
 * @param {object} alert - { keyword, title, summary, hotScore, link }
 */
export async function sendAlertEmail(alert) {
  if (!transporter || !config.to) {
    console.log('[Mailer] 邮件未配置或接收地址为空，跳过发送');
    return { sent: false, reason: '未配置' };
  }

  const hotEmoji = alert.hotScore >= 8 ? '🔥🔥🔥' : alert.hotScore >= 6 ? '🔥🔥' : '🔥';
  const subject = `${hotEmoji} [热点警报] ${alert.keyword}: ${alert.title.slice(0, 60)}`;

  const html = `
    <div style="max-width:600px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,sans-serif;
      background:#0a0e17;color:#e2e8f0;padding:24px;border-radius:12px;border:1px solid rgba(0,255,196,0.2);">
      <h2 style="color:#00ffc4;margin:0 0 16px;">🔥 ZSJ Hot Monitor — 热点警报</h2>
      <div style="background:rgba(0,255,196,0.08);padding:16px;border-radius:8px;margin-bottom:16px;
        border-left:3px solid #00ffc4;">
        <p style="margin:0 0 8px;color:#94a3b8;font-size:13px;">监控关键词: <strong style="color:#e2e8f0;">${alert.keyword}</strong></p>
        <h3 style="margin:0 0 8px;color:#e2e8f0;">${alert.title}</h3>
        <p style="margin:0;color:#94a3b8;font-size:14px;line-height:1.6;">${alert.summary || ''}</p>
      </div>
      <div style="display:flex;gap:16px;align-items:center;">
        <span style="background:rgba(239,68,68,0.15);color:#ef4444;padding:4px 12px;border-radius:12px;font-size:13px;">
          热度: ${alert.hotScore}/10
        </span>
        <span style="color:#64748b;font-size:12px;">${new Date().toLocaleString('zh-CN')}</span>
      </div>
      ${alert.link ? `<p style="margin-top:16px;"><a href="${alert.link}" style="color:#00ffc4;text-decoration:none;">查看详情 →</a></p>` : ''}
      <hr style="border-color:rgba(255,255,255,0.06);margin:16px 0;" />
      <p style="color:#475569;font-size:11px;">此邮件由 ZSJ Hot Monitor 自动发送 · 可在设置中关闭邮件通知</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"ZSJ Hot Monitor" <${config.user}>`,
      to: config.to,
      subject,
      html,
    });
    console.log(`[Mailer] 邮件已发送: ${subject}`);
    return { sent: true };
  } catch (e) {
    console.error('[Mailer] 发送失败:', e.message);
    return { sent: false, reason: e.message };
  }
}

/**
 * 批量发送热点通知邮件
 */
export async function sendBatchAlertEmails(alerts) {
  const results = [];
  for (const alert of alerts) {
    const result = await sendAlertEmail(alert);
    results.push({ ...alert, emailResult: result });
  }
  return results;
}
