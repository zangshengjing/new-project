import { useState, useEffect, useCallback } from 'react';
import { getKeywords, addKeyword, deleteKeyword, toggleKeyword } from '../api';

export default function MonitorTab({ addToast }) {
  const [keywords, setKeywords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const [category, setCategory] = useState('AI');
  const [submitting, setSubmitting] = useState(false);

  const categories = ['AI', '编程', '科技', '产品', '安全', '创业', '其他'];

  const fetchKeywords = useCallback(async () => {
    try {
      const data = await getKeywords();
      setKeywords(data.keywords || []);
    } catch (e) {
      addToast('加载关键词失败: ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchKeywords();
  }, [fetchKeywords]);

  const handleAdd = async () => {
    const kw = input.trim();
    if (!kw) return;
    setSubmitting(true);
    try {
      await addKeyword(kw, category);
      setInput('');
      addToast(`已添加关键词: ${kw}`, 'success');
      await fetchKeywords();
    } catch (e) {
      addToast('添加失败: ' + e.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteKeyword(id);
      addToast('关键词已删除', 'info');
      fetchKeywords();
    } catch (e) {
      addToast('删除失败: ' + e.message, 'error');
    }
  };

  const handleToggle = async (id) => {
    try {
      await toggleKeyword(id);
      fetchKeywords();
    } catch (e) {
      addToast('操作失败: ' + e.message, 'error');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleAdd();
  };

  return (
    <div className="space-y-6">
      {/* 添加关键词卡片 */}
      <div className="card p-6 animate-in">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-text-primary">添加监控关键词</h2>
            <p className="text-xs text-text-muted">系统将定时搜索相关热点，AI 验证后发送通知</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入关键词，如 GPT-5、Sora..."
            className="input flex-1 min-w-[200px]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input w-auto min-w-[120px] cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            onClick={handleAdd}
            disabled={submitting || !input.trim()}
            className="btn btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <span className="spinner" />
                添加中...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                添加监控
              </>
            )}
          </button>
        </div>
      </div>

      {/* 关键词列表 */}
      <div className="card p-6 animate-in" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <svg className="w-4 h-4 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h2 className="text-base font-semibold text-text-primary">监控列表</h2>
          </div>
          <span className="badge badge-primary">
            {keywords.length} 个关键词
          </span>
        </div>

        {loading ? (
          <div className="flex items-center gap-3 py-8 justify-center">
            <span className="spinner" />
            <span className="text-text-muted text-sm">加载中...</span>
          </div>
        ) : keywords.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-card flex items-center justify-center">
              <svg className="w-8 h-8 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <p className="text-text-secondary font-medium">暂无监控关键词</p>
            <p className="text-text-muted text-sm mt-1">添加关键词开始监控热点</p>
          </div>
        ) : (
          <div className="space-y-2">
            {keywords.map((kw, index) => (
              <div
                key={kw.id}
                className="flex items-center justify-between p-4 rounded-xl bg-dark-surface border border-dark-border hover:border-primary-500/30 transition-all group animate-in"
                style={{ animationDelay: `${(index + 1) * 50}ms` }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  {/* 开关 */}
                  <button
                    onClick={() => handleToggle(kw.id)}
                    className={`toggle flex-shrink-0 ${kw.enabled ? 'active' : ''}`}
                    aria-label={kw.enabled ? '禁用' : '启用'}
                  />

                  {/* 关键词信息 */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-text-primary font-medium truncate">
                        {kw.keyword}
                      </span>
                      {!kw.enabled && (
                        <span className="badge bg-dark-border/50 text-text-muted text-[10px]">
                          已暂停
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5">
                      <span className="badge badge-primary text-[10px] px-1.5 py-0.5">{kw.category}</span>
                      <span>创建于 {new Date(kw.created_at).toLocaleDateString('zh-CN')}</span>
                    </div>
                  </div>
                </div>

                {/* 删除按钮 */}
                <button
                  onClick={() => handleDelete(kw.id)}
                  className="opacity-0 group-hover:opacity-100 transition-all btn btn-secondary px-3 py-1.5 text-xs text-error border-error/30 hover:bg-error/10 hover:border-error/50"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  删除
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
