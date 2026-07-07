/**
 * 种子脚本：插入 200 条测试热点数据用于验证虚拟列表
 * 用法：node server/seed.js
 */
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'data', 'hot-monitor.db');

const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// 确保表存在
db.exec(`
  CREATE TABLE IF NOT EXISTS hotspots (
    id TEXT PRIMARY KEY,
    keyword TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    link TEXT DEFAULT '',
    source TEXT DEFAULT '',
    pub_date TEXT,
    ai_summary TEXT DEFAULT '',
    ai_hot_score INTEGER DEFAULT 0,
    ai_is_real INTEGER DEFAULT 1,
    ai_reason TEXT DEFAULT '',
    ai_category TEXT DEFAULT '',
    discovered_at TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0
  );
`);

const sources = ['Google News', 'Reddit', 'Hacker News', '微博', 'B站', '知乎', 'GitHub'];
const categories = ['AI大模型', '开源', '安全', '产品', '研究', '硬件', '自动驾驶', '机器人'];
const keywords = ['AI', 'LLM', 'GPT', 'Claude', 'Gemini', '开源', '大模型', 'Agent'];
const levels = ['hot', 'trending', 'normal'];

// 不同长度的标题以产生不同卡牌高度
const titles = [
  'GPT-5 发布重大更新：多模态能力全面提升',
  'Meta 开源 Llama-4 模型，性能超越闭源竞品',
  'AI 编程助手市场格局变化：多款新品发布',
  '深度解析：Transformer 架构的下一步演进方向',
  'Google DeepMind 发布最新研究成果',
  'AI Agent 在企业级应用中的实际落地案例',
  '机器人学习新突破：零样本任务泛化能力大幅提升',
  '自动驾驶安全性评估标准更新',
  '开源社区热议：AI 模型的开放性 vs 安全性',
  '英伟达发布新一代 AI 计算芯片架构',
  '欧盟 AI 监管法案正式实施对企业的影响分析',
  '多模态大模型在医疗诊断中的应用前景',
  'AI 生成内容的版权归属问题最新判例',
  '量子计算与 AI 融合的最新研究进展',
  '边缘 AI 芯片市场快速增长',
  'AI 安全研究：对抗攻击防御新方法',
  '开源 RAG 框架对比评测',
  '视觉语言模型在工业检测中的实践',
  'AI 辅助药物研发取得突破性进展',
  '向量数据库性能基准测试报告',
];

const summaries = [
  '本次更新带来了革命性的多模态融合能力，文本、图像、音频理解在统一架构下实现，并且推理速度提升了 3 倍。',
  'Meta 宣布将其最新一代大语言模型完全开源，采用 Apache 2.0 许可证，社区反响热烈。',
  '多家 AI 编程工具厂商相继发布重大更新，市场竞争进入白热化阶段，开发者迎来更多选择。',
  '',
  'DeepMind 团队发布了一项关于强化学习与语言模型融合的突破性研究，在多个基准测试中创下新纪录。',
  '多家企业分享了 AI Agent 在生产环境中的部署经验，涵盖了客服、数据分析、流程自动化等场景。',
  '',
  '新标准引入了更多真实场景测试用例，并对安全性评估提出了更严格的要求。',
  '围绕 AI 模型开源策略的讨论持续升温，业界专家就开放与安全的平衡展开了深入辩论。',
  '',
  '',
  '报告详细分析了 AI 在影像诊断、药物研发、病历分析等方面的应用价值与挑战。',
  '法院就 AI 生成内容的版权问题作出了重要判决，为行业发展提供了法律参考。',
  '',
  '随着 IoT 设备智能化需求增长，边缘 AI 芯片出货量同比大幅提升，多家厂商加速布局。',
  '',
  '五款主流开源 RAG 框架在准确率、延迟、易用性等方面的横向对比结果出炉。',
  '',
  '研究团队利用 AI 技术加速了新药发现流程，将传统需要数年的筛选过程缩短至数月。',
  '',
];

const insert = db.prepare(`
  INSERT OR REPLACE INTO hotspots (id, keyword, title, description, link, source, pub_date, ai_summary, ai_hot_score, ai_is_real, ai_reason, ai_category, discovered_at, is_read)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertMany = db.transaction(() => {
  // 先清空
  db.exec('DELETE FROM hotspots');

  for (let i = 0; i < 200; i++) {
    const id = crypto.randomUUID();
    const kw = keywords[i % keywords.length];
    const title = titles[i % titles.length] + (i >= titles.length ? ` (${Math.floor(i / titles.length) + 1})` : '');
    const summary = summaries[i % summaries.length];
    const source = sources[i % sources.length];
    const category = categories[i % categories.length];
    const score = Math.floor(Math.random() * 100);
    const level = score >= 80 ? 'hot' : score >= 50 ? 'trending' : 'normal';
    const date = new Date(Date.now() - i * 3600000).toISOString();
    const link = `https://example.com/hotspot/${i + 1}`;

    insert.run(
      id, kw, title, summary, link, source, date,
      summary, score, 1, `AI 自动分析: ${level} 级别热点`, category, date, 0
    );
  }
});

insertMany();
console.log(`✅ 已插入 200 条测试热点数据到 ${DB_PATH}`);
db.close();
