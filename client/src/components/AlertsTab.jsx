import { useState, useEffect, useCallback } from 'react';
import { getAlerts, markAlertRead, markAllAlertsRead } from '../api';

export default function AlertsTab({ addToast, onRead }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchAlerts = useCallback(async () => {
    try {
      const params = { limit: '50' };
      if (filter === 'unread') params.unreadOnly = 'true';
      const data = await getAlerts(params);
      setAlerts(data.alerts || []);
    } catch (e) {
      addToast('加载通知失败: ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, addToast]);

  useEffect(() => {
    setLoading(true);
    fetchAlerts();
  }, [fetchAlerts]);

  const handleMarkRead = async (id) => {
    try {
      await markAlertRead(id);
      fetchAlerts();
      onRead?.();
    } catch (e) {
      addToast('操作失败: ' + e.message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAlertsRead();
      addToast('全部已读', 'success');
      fetchAlerts();
      onRead?.();
    } catch (e) {
      addToast('操作失败: ' + e.message, 'error');
    }
  };

  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex items-center justify-between flex-wrap gap-4 animate-in">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-500 to-accent-600 flex items-center justify-center shadow-lg shadow-accent-500/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-text-primary">通知中心</h2>
            {unreadCount > 0 && (
              <p className="text-xs text-accent-500">{unreadCount} 条未读通知</p>
            )}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center gap-2">
          {/* 过滤器 */}
          <div className="flex gap-1 p-1 rounded-xl bg-dark-surface border border-dark-border">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                filter === 'all'
                  ? 'bg-primary-500 text-white'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              全部
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all relative ${
                filter === 'unread'
                  ? 'bg-primary-500 text-white'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              未读
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-accent-500 text-white text-[10px] flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* 全部已读 */}
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="btn btn-secondary text-xs"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              全部已读
            </button>
          )}
        </div>
      </div>

      {/* 列表 */}
      {loading ? (
        <div className="card p-12 text-center">
          <div className="flex flex-col items-center gap-4">
            <span className="spinner w-8 h-8" />
            <span className="text-text-muted text-sm">加载中...</span>
          </div>
        </div>
      ) : alerts.length === 0 ? (
        <div className="card p-12 text-center animate-in">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-card flex items-center justify-center">
            <svg className="w-8 h-8 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
          </div>
          <p className="text-text-secondary font-medium">
            {filter === 'unread' ? '没有未读通知' : '暂无通知'}
          </p>
          <p className="text-text-muted text-sm mt-1">当监控到新热点时会自动推送通知</p>
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.map((alert, index) => (
            <div
              key={alert.id}
              className={`card p-4 transition-all hover:border-primary-500/30 animate-in ${
                !alert.read 
                  ? 'border-l-2 border-l-accent-500 bg-gradient-to-r from-accent-500/5 to-transparent' 
                  : 'opacity-70'
              }`}
              style={{ animationDelay: `${index * 40}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {/* 元信息行 */}
                  <div className="flex items-center gap-2 mb-2">
                    {!alert.read && (
                      <span className="w-2 h-2 rounded-full bg-accent-500 animate-pulse flex-shrink-0" />
                    )}
                    <span className={`badge text-[10px] ${
                      alert.type === 'hot'
                        ? 'badge-hot'
                        : alert.type === 'trending'
                          ? 'badge-trending'
                          : 'badge-primary'
                    }`}>
                      {alert.type === 'hot'
                        ? '🔥 热门'
                        : alert.type === 'trending'
                          ? '📈 上升'
                          : '📰 新热点'}
                    </span>
                    <span className="text-xs text-text-muted">
                      {alert.created_at
                        ? new Date(alert.created_at).toLocaleString('zh-CN')
                        : ''}
                    </span>
                  </div>

                  {/* 消息内容 */}
                  <p className="text-text-primary text-sm leading-relaxed">
                    {alert.message}
                  </p>

                  {/* 关键词 */}
                  {alert.keyword && (
                    <div className="flex items-center gap-1 mt-2">
                      <span className="badge badge-accent text-[10px]">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                        {alert.keyword}
                      </span>
                    </div>
                  )}
                </div>

                {/* 已读按钮 */}
                {!alert.read && (
                  <button
                    onClick={() => handleMarkRead(alert.id)}
                    className="btn btn-secondary px-3 py-1.5 text-xs flex-shrink-0"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    已读
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
