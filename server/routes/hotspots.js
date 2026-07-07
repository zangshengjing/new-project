import { Router } from 'express';
import { getHotspots, markHotspotRead, markAllHotspotsRead } from '../db.js';

const router = Router();

// GET /api/hotspots — 获取热点列表
router.get('/', (req, res) => {
  try {
    const { keyword, limit, unread, level, page } = req.query;
    const hotspots = getHotspots({
      keyword: keyword || undefined,
      limit: parseInt(limit) || 50,
      unread: unread === 'true',
    });
    // Map DB fields to frontend-friendly field names
    const mapped = hotspots.map(h => ({
      id: h.id,
      keyword: h.keyword,
      title: h.title,
      summary: h.ai_summary || h.description,
      description: h.description,
      url: h.link,
      source: h.source,
      pub_date: h.pub_date,
      relevance: h.ai_hot_score,
      is_real: h.ai_is_real,
      reason: h.ai_reason,
      category: h.ai_category,
      level: h.ai_hot_score >= 80 ? 'hot' : h.ai_hot_score >= 50 ? 'trending' : 'normal',
      is_read: h.is_read,
      created_at: h.discovered_at,
    }));
    res.json({ hotspots: mapped });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/hotspots/:id — 获取单个热点详情
router.get('/:id', (req, res) => {
  try {
    const all = getHotspots({ limit: 500 });
    const h = all.find(x => x.id === req.params.id);
    if (!h) return res.status(404).json({ error: '热点不存在' });
    res.json({
      id: h.id, keyword: h.keyword, title: h.title,
      summary: h.ai_summary || h.description, url: h.link,
      source: h.source, pub_date: h.pub_date,
      relevance: h.ai_hot_score, category: h.ai_category,
      level: h.ai_hot_score >= 80 ? 'hot' : h.ai_hot_score >= 50 ? 'trending' : 'normal',
      created_at: h.discovered_at,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PATCH /api/hotspots/:id/read — 标记已读
router.patch('/:id/read', (req, res) => {
  try {
    markHotspotRead(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PATCH /api/hotspots/read-all — 全部已读
router.patch('/read-all', (req, res) => {
  try {
    markAllHotspotsRead();
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
