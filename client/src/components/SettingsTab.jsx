import { useState, useEffect } from 'react';
import { getSettings, updateSettings, checkHealth } from '../api';

export default function SettingsTab({ addToast }) {
  const [settings, setSettings] = useState({
    openRouterApiKey: '',
    openRouterModel: 'google/gemini-2.5-flash',
    pollInterval: '30',
    smtpHost: '',
    smtpPort: '587',
    smtpUser: '',
    smtpPass: '',
    smtpSecure: 'false',
    alertEmail: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    Promise.all([
      getSettings().catch(() => ({})),
      checkHealth().catch(() => null),
    ]).then(([s, h]) => {
      if (s && Object.keys(s).length) {
        setSettings((prev) => ({ ...prev, ...s }));
      }
      setHealth(h);
      setLoading(false);
    });
  }, []);

  const handleChange = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings(settings);
      addToast('设置已保存', 'success');
    } catch (e) {
      addToast('保存失败: ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-12 justify-center">
        <span className="spinner" />
        <span className="text-text-muted text-sm">加载设置...</span>
      </div>
    );
  }

  const Section = ({ title, icon, children }) => (
    <div className="card p-6 animate-in">
      <h3 className="text-base font-semibold text-text-primary mb-4 flex items-center gap-2">
        <span className="text-primary-400">{icon}</span> {title}
      </h3>
      {children}
    </div>
  );

  const Field = ({ label, hint, children }) => (
    <div className="mb-4 last:mb-0">
      <label className="block text-sm text-text-secondary mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-xs text-text-muted mt-1">{hint}</p>}
    </div>
  );

  return (
    <div className="space-y-6 animate-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-text-primary">系统设置</h2>
            <p className="text-xs text-text-muted">配置 AI 和通知参数</p>
          </div>
        </div>
        {health && (
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-dark-surface border border-dark-border text-xs">
            <span className={`status-dot ${health.status === 'ok' ? 'status-online' : 'status-offline'}`} />
            <span className="text-text-secondary">
              {health.status === 'ok' ? '● 在线' : '○ 离线'}
            </span>
          </span>
        )}
      </div>

      {/* AI Settings */}
      <Section title="OpenRouter AI 配置" icon="🤖">
        <Field
          label="API Key"
          hint="从 openrouter.ai/keys 获取你的 API Key"
        >
          <div className="flex gap-2">
            <input
              type={showApiKey ? 'text' : 'password'}
              value={settings.openRouterApiKey || ''}
              onChange={(e) => handleChange('openRouterApiKey', e.target.value)}
              placeholder="sk-or-v1-..."
              className="input flex-1"
            />
            <button
              onClick={() => setShowApiKey(!showApiKey)}
              className="btn btn-secondary px-3"
            >
              {showApiKey ? '隐藏' : '显示'}
            </button>
          </div>
        </Field>
        <Field label="模型" hint="推荐 google/gemini-2.5-flash (免费)">
          <input
            type="text"
            value={settings.openRouterModel || ''}
            onChange={(e) => handleChange('openRouterModel', e.target.value)}
            className="input"
          />
        </Field>
      </Section>

      {/* 数据源说明 */}
      <Section title="数据源配置" icon="📡">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-dark-surface border border-dark-border">
            <div className="w-8 h-8 rounded-lg bg-error/10 flex items-center justify-center text-lg">🔴</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-text-primary font-medium">微博热搜</p>
              <p className="text-xs text-text-muted">公开 API，无需配置</p>
            </div>
            <span className="status-dot status-online flex-shrink-0" />
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-dark-surface border border-dark-border">
            <div className="w-8 h-8 rounded-lg bg-pink-500/10 flex items-center justify-center text-lg">📺</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-text-primary font-medium">B站 (Bilibili)</p>
              <p className="text-xs text-text-muted">公开 API，无需配置</p>
            </div>
            <span className="status-dot status-online flex-shrink-0" />
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-dark-surface border border-dark-border">
            <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center text-lg">📰</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-text-primary font-medium">Google/Reddit/HN</p>
              <p className="text-xs text-text-muted">海外多源，自动搜索</p>
            </div>
            <span className="status-dot status-online flex-shrink-0" />
          </div>
        </div>
      </Section>

      {/* Poll Interval */}
      <Section title="检测频率" icon="⏱">
        <Field label="轮询间隔（分钟）" hint="默认 30 分钟，范围 1-60 分钟">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="1"
              max="60"
              value={settings.pollInterval || '30'}
              onChange={(e) => handleChange('pollInterval', e.target.value)}
              className="flex-1 accent-primary-500"
            />
            <span className="badge badge-primary min-w-[60px] justify-center">
              {settings.pollInterval || '30'} min
            </span>
          </div>
        </Field>
      </Section>

      {/* Email Settings */}
      <Section title="邮件通知" icon="📧">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="SMTP 服务器" hint="如 smtp.gmail.com">
            <input
              type="text"
              value={settings.smtpHost || ''}
              onChange={(e) => handleChange('smtpHost', e.target.value)}
              placeholder="smtp.gmail.com"
              className="input"
            />
          </Field>
          <Field label="端口">
            <input
              type="text"
              value={settings.smtpPort || '587'}
              onChange={(e) => handleChange('smtpPort', e.target.value)}
              className="input"
            />
          </Field>
        </div>
        <Field label="安全连接">
          <select
            value={settings.smtpSecure || 'false'}
            onChange={(e) => handleChange('smtpSecure', e.target.value)}
            className="input cursor-pointer"
          >
            <option value="false">关闭 (STARTTLS)</option>
            <option value="true">开启 (SSL/TLS)</option>
          </select>
        </Field>
        <Field label="邮箱账号">
          <input
            type="text"
            value={settings.smtpUser || ''}
            onChange={(e) => handleChange('smtpUser', e.target.value)}
            placeholder="your@email.com"
            className="input"
          />
        </Field>
        <Field label="邮箱密码/授权码" hint="Gmail 需使用应用专用密码">
          <input
            type="password"
            value={settings.smtpPass || ''}
            onChange={(e) => handleChange('smtpPass', e.target.value)}
            placeholder="授权码"
            className="input"
          />
        </Field>
        <Field label="接收通知邮箱">
          <input
            type="email"
            value={settings.alertEmail || ''}
            onChange={(e) => handleChange('alertEmail', e.target.value)}
            placeholder="alert@your.com"
            className="input"
          />
        </Field>
      </Section>

      {/* Save Button */}
      <div className="flex justify-end animate-in">
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn btn-primary px-8 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? (
            <>
              <span className="spinner" />
              保存中...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
              保存设置
            </>
          )}
        </button>
      </div>
    </div>
  );
}
