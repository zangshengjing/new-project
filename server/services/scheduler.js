// 定时任务调度服务
import cron from 'node-cron';
import { getAllKeywords, updateKeyword, getHotspots, addHotspot, addAlert, hotspotExists } from '../db.js';
import { aggregateSearch } from './sources.js';
import { verifyHotspot } from './openrouter.js';
import { sendBatchAlertEmails } from './mailer.js';

let task = null;
let pollMinutes = 30;
let onNewAlerts = null; // 回调函数，用于 WebSocket/SSE 推送

// 质量过滤配置
const QUALITY_FILTER_CONFIG = {
  enabled: true,      // 启用质量过滤
  minQuality: 0.3,   // 最低质量分 (0-1)
};

/**
 * 启动定时监控
 * @param {number} minutes - 轮询间隔
 * @param {Function} newAlertsCallback - 新警报回调
 */
export function startScheduler(minutes = 30, newAlertsCallback = null) {
  pollMinutes = minutes;
  onNewAlerts = newAlertsCallback;

  if (task) task.stop();

  task = cron.schedule(`*/${pollMinutes} * * * *`, runCheck);
  console.log(`[Scheduler] 定时监控已启动，每 ${pollMinutes} 分钟检查一次`);
}

/**
 * 停止定时监控
 */
export function stopScheduler() {
  if (task) {
    task.stop();
    task = null;
    console.log('[Scheduler] 定时监控已停止');
  }
}

/**
 * 更新轮询间隔
 */
export function updateInterval(minutes) {
  pollMinutes = minutes;
  if (task) {
    task.stop();
    task = cron.schedule(`*/${pollMinutes} * * * *`, runCheck);
    console.log(`[Scheduler] 轮询间隔已更新为 ${pollMinutes} 分钟`);
  }
}

/**
 * 执行一次完整的检查周期
 */
async function runCheck() {
  const keywords = getAllKeywords();
  const enabled = keywords.filter(k => k.enabled);

  if (enabled.length === 0) {
    console.log('[Scheduler] 没有启用的关键词，跳过检查');
    return;
  }

  console.log(`[Scheduler] ${new Date().toLocaleString('zh-CN')} — 检查 ${enabled.length} 个关键词...`);
  const allNewAlerts = [];

  for (const kw of enabled) {
    try {
      const items = await aggregateSearch(kw.keyword, QUALITY_FILTER_CONFIG);

      if (items.length === 0) {
        updateKeyword(kw.id, { last_checked: new Date().toISOString() });
        continue;
      }

      let newCount = 0;
      for (const item of items) {
        if (item.link && hotspotExists(item.link)) continue;

        const verification = await verifyHotspot(kw.keyword, item);

        if (verification.isReal && verification.isHot) {
          const hotspotId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
          addHotspot({
            id: hotspotId,
            keyword: kw.keyword,
            title: item.title,
            description: item.description || '',
            link: item.link || '',
            source: item.source || '',
            pub_date: item.pubDate || null,
            ai_summary: verification.summary || '',
            ai_hot_score: verification.hotScore || 5,
            ai_is_real: true,
            ai_reason: verification.reason || '',
            ai_category: verification.category || kw.keyword,
          });

          const alertData = {
            id: `${hotspotId}_alert`,
            hotspot_id: hotspotId,
            keyword: kw.keyword,
            title: item.title,
            summary: verification.summary || item.title,
            hot_score: verification.hotScore || 5,
            link: item.link || '',
          };
          addAlert(alertData);
          allNewAlerts.push(alertData);
          newCount++;
        }
      }

      updateKeyword(kw.id, {
        last_checked: new Date().toISOString(),
        hit_count: (kw.hit_count || 0) + newCount,
      });

      if (newCount > 0) {
        console.log(`  ✅ "${kw.keyword}" 发现 ${newCount} 个新热点`);
      }
    } catch (e) {
      console.error(`  ❌ "${kw.keyword}" 检查失败:`, e.message);
      updateKeyword(kw.id, { last_checked: new Date().toISOString() });
    }
  }

  // 发送邮件通知
  if (allNewAlerts.length > 0) {
    try {
      await sendBatchAlertEmails(allNewAlerts);
    } catch (e) {
      console.error('[Scheduler] 邮件发送失败:', e.message);
    }
  }

  // 回调通知前端
  if (onNewAlerts && allNewAlerts.length > 0) {
    onNewAlerts(allNewAlerts);
  }
}

/**
 * 手动触发单个关键词检查（由 API 调用）
 */
export async function checkKeyword(kw) {
  const items = await aggregateSearch(kw.keyword, QUALITY_FILTER_CONFIG);
  const results = [];

  for (const item of items) {
    if (item.link && hotspotExists(item.link)) continue;

    const verification = await verifyHotspot(kw.keyword, item);

    if (verification.isReal && verification.isHot) {
      const hotspotId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      addHotspot({
        id: hotspotId,
        keyword: kw.keyword,
        title: item.title,
        description: item.description || '',
        link: item.link || '',
        source: item.source || '',
        pub_date: item.pubDate || null,
        ai_summary: verification.summary || '',
        ai_hot_score: verification.hotScore || 5,
        ai_is_real: true,
        ai_reason: verification.reason || '',
        ai_category: verification.category || kw.keyword,
      });

      const alertData = {
        id: `${hotspotId}_alert`,
        hotspot_id: hotspotId,
        keyword: kw.keyword,
        title: item.title,
        summary: verification.summary || item.title,
        hot_score: verification.hotScore || 5,
        link: item.link || '',
      };
      addAlert(alertData);

      results.push({ ...item, aiAnalysis: verification, hotspotId });
    }
  }

  updateKeyword(kw.id, {
    last_checked: new Date().toISOString(),
    hit_count: (kw.hit_count || 0) + results.length,
  });

  // 发送邮件
  if (results.length > 0) {
    const alerts = results.map(r => ({
      keyword: kw.keyword,
      title: r.title,
      summary: r.aiAnalysis?.summary || '',
      hotScore: r.aiAnalysis?.hotScore || 5,
      link: r.link || '',
    }));
    await sendBatchAlertEmails(alerts);
  }

  return results;
}
