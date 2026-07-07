import { useState, useEffect, useCallback, useMemo } from 'react';
import { getHotspots } from '../api';
import { useVirtualList } from '../hooks/useVirtualList';

/** 热点卡片组件 — 抽离以支持 ref 测量 */
function HotspotCard({ item, index, measureRef }) {
  const getLevelClass = (level) => {
    switch (level) {
      case 'hot': return 'level-hot';
      case 'trending': return 'level-trending';
      default: return 'level-normal';
    }
  };

  const getLevelBadge = (level) => {
    switch (level) {
      case 'hot':
        return <span className="badge badge-hot">🔥 HOT</span>;
      case 'trending':
        return <span className="badge badge-trending">📈 上升</span>;
      default:
        return <span className="badge badge-primary">📰 普通</span>;
    }
  };

  return (
    <div
      ref={measureRef(index)}
      className={`card p-5 ${getLevelClass(item.level)} animate-in hover:scale-[1.005] transition-all cursor-pointer`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {/* 元信息行 */}
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            {getLevelBadge(item.level)}
            <span className="badge bg-dark-surface text-text-muted text-[10px]">
              {item.source || 'Web'}
            </span>
            {item.category && (
              <span className="badge bg-dark-surface text-text-muted text-[10px]">
                #{item.category}
              </span>
            )}
            <span className="text-[10px] text-text-muted">
              {item.created_at
                ? new Date(item.created_at).toLocaleString('zh-CN')
                : ''}
            </span>
          </div>

          {/* 标题 */}
          <h3 className="text-text-primary font-medium text-sm mb-2 leading-relaxed">
            {item.title}
          </h3>

          {/* 摘要 */}
          {item.summary && (
            <p className="text-text-muted text-xs leading-relaxed line-clamp-2">
              {item.summary}
            </p>
          )}

          {/* 关键词标签 */}
          {item.keyword && (
            <span className="inline-flex items-center gap-1 mt-2 badge badge-accent text-[10px]">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              {item.keyword}
            </span>
          )}
        </div>

        {/* 相关度 */}
        {item.relevance && (
          <div className="flex-shrink-0 text-center px-3 py-2 rounded-lg bg-primary-500/10">
            <div className="text-lg font-bold text-primary-400">{item.relevance}</div>
            <div className="text-[10px] text-text-muted">相关度</div>
          </div>
        )}
      </div>

      {/* 链接 */}
      {item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300 mt-3 transition-colors"
        >
          查看原文
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      )}
    </div>
  );
}

export default function HotspotsTab({ addToast }) {
  const [hotspots, setHotspots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchHotspots = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getHotspots({ limit: '500' });
      setHotspots(data.hotspots || []);
    } catch (e) {
      addToast('加载热点失败: ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchHotspots();
  }, [fetchHotspots]);

  // 前端按级别过滤
  const filteredHotspots = useMemo(() => {
    if (filter === 'all') return hotspots;
    return hotspots.filter((h) => h.level === filter);
  }, [hotspots, filter]);

  const {
    containerRef,
    containerStyle,
    wrapperStyle,
    visibleItems,
    measureRef,
    handleScroll,
  } = useVirtualList({
    items: filteredHotspots,
    estimateHeight: 150,
    overscan: 3,
    gap: 12,
  });

  const filters = [
    { id: 'all', label: '全部' },
    { id: 'hot', label: '🔥 热门' },
    { id: 'trending', label: '📈 上升' },
    { id: 'normal', label: '📰 普通' },
  ];

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* 头部 */}
      <div className="flex items-center justify-between flex-wrap gap-4 animate-in flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-text-primary">热点列表</h2>
            <p className="text-xs text-text-muted">
              共 {filteredHotspots.length} 条{filter !== 'all' ? ` · ${filters.find(f=>f.id===filter)?.label}` : ''}
            </p>
          </div>
        </div>

        {/* 过滤器 */}
        <div className="flex gap-1.5 p-1 rounded-xl bg-dark-surface border border-dark-border">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                filter === f.id
                  ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                  : 'text-text-muted hover:text-text-secondary hover:bg-dark-card'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* 虚拟列表区域 */}
      {loading ? (
        <div className="card p-12 text-center flex-1">
          <div className="flex flex-col items-center gap-4">
            <span className="spinner w-8 h-8" />
            <span className="text-text-muted text-sm">加载中...</span>
          </div>
        </div>
      ) : filteredHotspots.length === 0 ? (
        <div className="card p-12 text-center flex-1 animate-in">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-card flex items-center justify-center">
            <svg className="w-8 h-8 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
            </svg>
          </div>
          <p className="text-text-secondary font-medium">暂无热点记录</p>
          <p className="text-text-muted text-sm mt-1">添加关键词监控或使用热点发现功能</p>
        </div>
      ) : (
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 min-h-0 rounded-xl"
          style={{
            ...containerStyle,
            scrollbarWidth: 'thin',
            scrollbarGutter: 'stable',
          }}
        >
          <div style={wrapperStyle}>
            {visibleItems.map(({ item, index, style }) => (
              <div key={item.id || index} style={style}>
                <HotspotCard item={item} index={index} measureRef={measureRef} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
