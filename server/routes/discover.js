import { Router } from 'express';
import { aggregateSearch } from '../services/sources.js';
import { discoverTrending } from '../services/openrouter.js';
import { addHotspot } from '../db.js';

const router = Router();

// POST /api/discover — 领域热点发现
router.post('/', async (req, res) => {
  try {
    const { domain, query, category } = req.body;
    const searchTerm = (query || domain || category || '').trim();
    if (!searchTerm) {
      return res.status(400).json({ error: '请指定热点领域' });
    }

    // 聚合搜索
    const items = await aggregateSearch(searchTerm);

    // AI 筛选排序
    const result = await discoverTrending(searchTerm, items);

    // 将 topics 映射为 hotspots（统一前端字段名）
    const hotspots = (result.topics && Array.isArray(result.topics))
      ? result.topics.map(topic => ({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          title: topic.title,
          summary: topic.summary || '',
          url: topic.link || '',
          source: topic.source || 'AI 发现',
          level: topic.hotScore >= 8 ? 'hot' : topic.hotScore >= 5 ? 'trending' : 'normal',
          relevance: topic.hotScore ? topic.hotScore * 10 : 50,
        }))
      : [];

    // 保存发现的热点
    for (const topic of hotspots) {
      addHotspot({
        id: topic.id,
        keyword: searchTerm,
        title: topic.title,
        description: topic.summary || '',
        link: topic.url || '',
        source: topic.source || 'AI 发现',
        pub_date: new Date().toISOString(),
        ai_summary: topic.summary || '',
        ai_hot_score: Math.round((topic.relevance || 50) / 10),
        ai_is_real: true,
        ai_reason: '',
        ai_category: searchTerm,
      });
    }

    res.json({ hotspots, summary: result.summary || '' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
