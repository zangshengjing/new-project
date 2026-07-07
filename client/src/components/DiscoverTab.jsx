import { useState, useMemo } from 'react';
import { triggerDiscover } from '../api';
import { useVirtualList } from '../hooks/useVirtualList';

const PRESET_DOMAINS = [
  'AI 大模型',
  'AI 编程',
  'AI Agent',
  '开源 LLM',
  'AI 安全',
  'AI 产品发布',
  '机器人',
  '自动驾驶',
];

export default function DiscoverTab({ addToast }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);

  // 稳定 items 引用，避免 useVirtualList 内部 useEffect 无限循环
  const discoverItems = useMemo(() => results?.hotspots || [], [results]);

  const {
    containerRef,
    containerStyle,
    wrapperStyle,
    visibleItems,
    measureRef,
    handleScroll,
  } = useVirtualList({
    items: discoverItems,
    estimateHeight: 150,
    overscan: 3,
    gap: 12,
  });

  const handleSearch = async (q) => {
    const searchQuery = q || query.trim();
    if (!searchQuery) return;

    setLoading(true);
    setResults(null);
    try {
      const data = await triggerDiscover(searchQuery);
      setResults(data);
      if (data.hotspots?.length === 0) {
        addToast('未发现相关热点，请尝试其他关键词', 'warning');
      } else {
        addToast(
          `发现 ${data.hotspots?.length || 0} 个热点，已通过 AI 验证`,
          'success'
        );
      }
    } catch (e) {
      addToast('搜索失败: ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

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
        return <span className="badge badge-hot">🔥 热门</span>;
      case 'trending':
        return <span className="badge badge-trending">📈 上升</span>;
      default:
        return <span className="badge badge-primary">📰 普通</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* 搜索卡片 */}
      <div className="card p-6 animate-in">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-500 to-accent-600 flex items-center justify-center shadow-lg shadow-accent-500/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-text-primary">发现领域热点</h2>
            <p className="text-xs text-text-muted">AI 多源搜索，自动验证去重</p>
          </div>
        </div>

        {/* 预设领域标签 */}
        <div className="flex flex-wrap gap-2 mb-4">
          {PRESET_DOMAINS.map((domain) => (
            <button
              key={domain}
              onClick={() => {
                setQuery(domain);
                handleSearch(domain);
              }}
              disabled={loading}
              className="badge badge-secondary bg-dark-surface text-text-secondary hover:bg-primary-500/10 hover:text-primary-400 hover:border-primary-500/30 border border-dark-border transition-all disabled:opacity-50 cursor-pointer"
            >
              {domain}
            </button>
          ))}
        </div>

        {/* 搜索输入框 */}
        <div className="flex gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="自定义领域，如：量子计算..."
            className="input flex-1"
          />
          <button
            onClick={() => handleSearch()}
            disabled={loading || !query.trim()}
            className="btn btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <span className="spinner" style={{ borderColor: 'rgba(255,255,255,0.3)', borderTopColor: '#fff' }} />
                搜索中
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                开始发现
              </>
            )}
          </button>
        </div>
      </div>

      {/* 加载状态 */}
      {loading && !results && (
        <div className="card p-12 text-center animate-in">
          <div className="inline-flex flex-col items-center gap-4">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-primary-400 animate-pulse" />
              <span className="w-2 h-2 rounded-full bg-primary-400 animate-pulse" style={{ animationDelay: '0.2s' }} />
              <span className="w-2 h-2 rounded-full bg-primary-400 animate-pulse" style={{ animationDelay: '0.4s' }} />
            </div>
            <div>
              <p className="text-primary-300 font-medium text-lg">AI 正在多源搜索并验证热点...</p>
              <p className="text-text-secondary text-sm mt-1">
                搜索 Google News / Reddit / HN / 微博 / B站
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 搜索结果 */}
      {results && (
        <div className="space-y-4 animate-in">
          {/* 结果头部 */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center">
                <svg className="w-4 h-4 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-base font-semibold text-text-primary">
                发现结果
                <span className="ml-2 badge badge-success">{results.hotspots?.length || 0} 个</span>
              </h2>
            </div>
          </div>

          {/* AI 分析摘要 */}
          {results.summary && (
            <div className="card p-4 bg-gradient-to-r from-primary-500/5 to-transparent border-l-2 border-l-primary-500 animate-in">
              <p className="text-sm text-text-secondary">
                <span className="text-primary-400 font-medium">AI 分析：</span>
                {results.summary}
              </p>
            </div>
          )}

          {/* 结果列表 */}
          {results.hotspots?.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-card flex items-center justify-center">
                <svg className="w-8 h-8 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-text-secondary font-medium">未发现相关热点</p>
              <p className="text-text-muted text-sm mt-1">请尝试其他关键词</p>
            </div>
          ) : (
            <div
              ref={containerRef}
              onScroll={handleScroll}
              style={containerStyle}
              className="h-[55vh] min-h-[300px] rounded-xl"
            >
              <div style={wrapperStyle}>
                {visibleItems.map(({ item, index, style }) => (
                  <div key={item.id || index} style={style}>
                    <div
                      ref={measureRef(index)}
                      className={`card p-5 ${getLevelClass(item.level)} animate-in cursor-pointer hover:scale-[1.01] transition-transform`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            {getLevelBadge(item.level)}
                            <span className="badge bg-dark-surface text-text-muted text-[10px]">
                              {item.source || 'Web'}
                            </span>
                          </div>
                          <h3 className="text-text-primary font-medium text-sm mb-2 leading-relaxed">
                            {item.title}
                          </h3>
                          {item.summary && (
                            <p className="text-text-muted text-xs leading-relaxed line-clamp-2">
                              {item.summary}
                            </p>
                          )}
                        </div>
                        {item.relevance && (
                          <div className="flex-shrink-0 text-center px-3 py-2 rounded-lg bg-primary-500/10">
                            <div className="text-lg font-bold text-primary-400">{item.relevance}%</div>
                            <div className="text-[10px] text-text-muted">相关度</div>
                          </div>
                        )}
                      </div>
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
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
