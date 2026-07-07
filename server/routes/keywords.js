import { Router } from 'express';
import { getAllKeywords, addKeyword, updateKeyword, deleteKeyword, getKeywordById } from '../db.js';
import { checkKeyword } from '../services/scheduler.js';

const router = Router();

// GET /api/keywords — 获取所有关键词
router.get('/', (req, res) => {
  try {
    const keywords = getAllKeywords();
    // Map to frontend-friendly format
    const mapped = keywords.map(kw => ({
      id: kw.id,
      keyword: kw.keyword,
      category: kw.category,
      enabled: !!kw.enabled,
      active: !!kw.enabled,
      created_at: kw.created_at,
      last_checked: kw.last_checked,
      hit_count: kw.hit_count,
    }));
    res.json({ keywords: mapped });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/keywords — 添加关键词
router.post('/', (req, res) => {
  try {
    const { keyword, category, enabled } = req.body;
    if (!keyword || !keyword.trim()) {
      return res.status(400).json({ error: '关键词不能为空' });
    }
    const kw = addKeyword({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      keyword: keyword.trim(),
      category: category || '',
      enabled: enabled !== false ? 1 : 0,
    });
    res.status(201).json(kw);
  } catch (e) {
    if (e.message?.includes('UNIQUE')) {
      return res.status(409).json({ error: '关键词已存在' });
    }
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/keywords/:id — 更新关键词
router.put('/:id', (req, res) => {
  try {
    const kw = getKeywordById(req.params.id);
    if (!kw) return res.status(404).json({ error: '关键词不存在' });
    const updated = updateKeyword(req.params.id, req.body);
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PATCH /api/keywords/:id/toggle — 启用/禁用关键词
router.patch('/:id/toggle', (req, res) => {
  try {
    const kw = getKeywordById(req.params.id);
    if (!kw) return res.status(404).json({ error: '关键词不存在' });
    const updated = updateKeyword(req.params.id, { enabled: !kw.enabled });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/keywords/:id — 删除关键词
router.delete('/:id', (req, res) => {
  try {
    const kw = getKeywordById(req.params.id);
    if (!kw) return res.status(404).json({ error: '关键词不存在' });
    deleteKeyword(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/keywords/:id/check — 手动触发检查
router.post('/:id/check', async (req, res) => {
  try {
    const kw = getKeywordById(req.params.id);
    if (!kw) return res.status(404).json({ error: '关键词不存在' });
    const results = await checkKeyword(kw);
    res.json({ success: true, found: results.length, items: results });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
