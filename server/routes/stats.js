import { Router } from 'express';
import { getStats, getSettings } from '../db.js';
import { getAIConfig } from '../services/openrouter.js';

const router = Router();

// GET /api/stats — 获取统计信息
router.get('/', (req, res) => {
  try {
    const stats = getStats();
    const aiConfig = getAIConfig();
    res.json({
      ...stats,
      hasAI: aiConfig.hasApiKey,
      model: aiConfig.model,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/health — 健康检查
router.get('/health', (req, res) => {
  try {
    const aiConfig = getAIConfig();
    const settings = getSettings();
    res.json({
      status: 'ok',
      hasAI: aiConfig.hasApiKey,
      model: aiConfig.model,
      hasWeibo: true,
      hasBilibili: true,
      pollInterval: settings.pollInterval || '30',
      time: new Date().toISOString(),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
