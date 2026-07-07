import { useState, useEffect, useCallback } from 'react';
import ParticleBg from './components/ParticleBg';
import TabBar from './components/TabBar';
import MonitorTab from './components/MonitorTab';
import DiscoverTab from './components/DiscoverTab';
import HotspotsTab from './components/HotspotsTab';
import AlertsTab from './components/AlertsTab';
import SettingsTab from './components/SettingsTab';
import Toast from './components/Toast';
import { getAlerts, checkHealth } from './api';

// 系统设置开关
const ENABLE_SETTINGS_TAB = false;

const TABS = [
  { id: 'monitor', label: '关键词监控', icon: '◎' },
  { id: 'discover', label: '热点发现', icon: '◆' },
  { id: 'hotspots', label: '热点列表', icon: '▣' },
  { id: 'alerts', label: '通知中心', icon: '◈' },
  ...(ENABLE_SETTINGS_TAB ? [{ id: 'settings', label: '系统设置', icon: '⚙' }] : []),
];

export default function App() {
  const [activeTab, setActiveTab] = useState('monitor');
  const [toasts, setToasts] = useState([]);
  const [serverStatus, setServerStatus] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Check server health
  useEffect(() => {
    checkHealth()
      .then((d) => setServerStatus(d))
      .catch(() => setServerStatus({ status: 'offline' }));
  }, []);

  // Poll unread alerts count
  useEffect(() => {
    const poll = () => {
      getAlerts({ unreadOnly: 'true', limit: '1' })
        .then((d) => {
          setUnreadCount(d.alerts?.length > 0 ? 1 : 0);
        })
        .catch(() => {});
    };
    poll();
    const id = setInterval(poll, 30000);
    return () => clearInterval(id);
  }, []);

  const renderTab = () => {
    switch (activeTab) {
      case 'monitor':
        return <MonitorTab addToast={addToast} />;
      case 'discover':
        return <DiscoverTab addToast={addToast} />;
      case 'hotspots':
        return <HotspotsTab addToast={addToast} />;
      case 'alerts':
        return <AlertsTab addToast={addToast} onRead={() => setUnreadCount(0)} />;
      case 'settings':
        return <SettingsTab addToast={addToast} />;
      default:
        return null;
    }
  };

  return (
    <div className="relative h-screen flex flex-col bg-dark-bg bg-grid-pattern overflow-hidden">
      {/* 背景光效 */}
      <div className="fixed inset-0 bg-gradient-radial pointer-events-none" />
      <ParticleBg />

      {/* Header */}
      <header className="relative z-10 border-b border-dark-border/50 bg-dark-surface/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo 区域 */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/20">
                    <span className="text-white font-bold text-lg">Z</span>
                  </div>
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary-500/20 to-primary-400/20 rounded-xl blur opacity-60 -z-10" />
                </div>
                <div>
                  <span className="text-xl font-bold bg-gradient-to-r from-primary-400 to-primary-300 bg-clip-text text-transparent">
                    ZSJ HOT
                  </span>
                  <p className="text-[10px] text-text-muted -mt-0.5 tracking-widest uppercase">AI 热点雷达</p>
                </div>
              </div>
            </div>

            {/* 状态区域 */}
            <div className="flex items-center gap-4">
              {serverStatus && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-dark-card/50 border border-dark-border/50">
                  <span className={`status-dot ${serverStatus.status === 'ok' ? 'status-online' : 'status-offline'}`} />
                  <span className="text-xs text-text-secondary">
                    {serverStatus.status === 'ok' ? '服务在线' : '服务离线'}
                  </span>
                  {serverStatus.model && (
                    <span className="hidden md:inline text-xs text-text-muted border-l border-dark-border pl-2">
                      {serverStatus.model}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Tab Bar */}
      <TabBar
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        unreadCount={unreadCount}
      />

      {/* Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 py-6 flex-1 min-h-0 flex flex-col w-full">
        {renderTab()}
      </main>

      {/* Toast Container */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <Toast key={t.id} message={t.message} type={t.type} />
        ))}
      </div>
    </div>
  );
}
