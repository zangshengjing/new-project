import { Router } from 'express';
import { getAlerts, markAlertRead, getDb } from '../db.js';

const router = Router();

// GET /api/alerts — 获取通知列表
router.get('/', (req, res) => {
  try {
    const { limit, unread, unreadOnly } = req.query;
    const isUnread = unread === 'true' || unreadOnly === 'true';
    const alerts = getAlerts({
      limit: parseInt(limit) || 20,
      unread: isUnread,
    });
    // Map DB fields to frontend-friendly field names
    const mapped = alerts.map(a => ({
      id: a.id,
      keyword: a.keyword,
      title: a.title,
      message: a.summary || a.title,
      summary: a.summary,
      type: a.hot_score >= 80 ? 'hot' : a.hot_score >= 50 ? 'trending' : 'normal',
      read: a.is_read === 1,
      created_at: a.created_at,
    }));
    res.json({ alerts: mapped });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PATCH /api/alerts/:id/read — 标记已读
router.patch('/:id/read', (req, res) => {
  try {
    markAlertRead(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PATCH /api/alerts/read-all — 全部已读
router.patch('/read-all', (req, res) => {
  try {
    getDb().prepare('UPDATE alerts SET is_read = 1').run();
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
