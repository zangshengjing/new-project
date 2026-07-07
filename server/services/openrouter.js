// OpenRouter AI 调用服务
// API 文档: https://openrouter.ai/docs/api-reference/overview

let apiKey = '';
let model = 'google/gemini-2.5-flash';

export function configureAI({ apiKey: key, model: m }) {
  if (key) apiKey = key;
  if (m) model = m;
}

export function getAIConfig() {
  return { hasApiKey: !!apiKey, model };
}

/**
 * 调用 OpenRouter AI 进行热点真假识别
 * @param {string} keyword - 监控关键词
 * @param {object} item - 新闻/推文内容 { title, description, source, pubDate, qualityScore, likes, comments, views, etc. }
 * @returns {object} { isReal, isHot, hotScore, summary, reason, category }
 */
export async function verifyHotspot(keyword, item) {
  if (!apiKey) {
    // 无 AI 时，基于社交信号判断
    const baseScore = item.qualityScore ? Math.round(item.qualityScore * 10) : 5;
    return { 
      isReal: true, 
      isHot: baseScore >= 5, 
      hotScore: baseScore, 
      summary: 'AI 未配置，基于社交信号评估', 
      reason: `质量分: ${item.qualityScore?.toFixed(2) || 'N/A'}`,
      category: keyword 
    };
  }

  // 构建社交信号摘要
  const socialSignals = [];
  if (item.likes) socialSignals.push(`点赞: ${item.likes}`);
  if (item.comments) socialSignals.push(`评论: ${item.comments}`);
  if (item.views) socialSignals.push(`浏览: ${item.views}`);
  if (item.score || item.points) socialSignals.push(`评分: ${item.score || item.points}`);
  if (item.reposts) socialSignals.push(`转发: ${item.reposts}`);
  
  const socialText = socialSignals.length > 0 
    ? `\n社交信号数据: ${socialSignals.join(', ')}` 
    : '\n社交信号数据: 无';

  const systemPrompt = `你是一个专业的热点新闻分析助手。请分析以下内容是否是真实且值得关注的热点新闻。

分析要点：
1. 内容是否与关键词"${keyword}"真正相关（排除标题党、蹭热度但内容无关的）
2. 是否是真正有价值的新闻/更新（排除广告、SEO垃圾、重复搬运内容）
3. 是否是近期的新内容（过时内容不算热点）
4. 社交信号评估：结合点赞、评论、浏览量等判断内容质量和社会关注度
5. 给出热度评分（1-10，越高越热）

返回纯 JSON：
{
  "isReal": true/false,
  "isHot": true/false,
  "hotScore": 1-10,
  "summary": "一句话中文总结",
  "reason": "判断理由（结合内容质量和社交信号）",
  "category": "内容分类"
}`;

  const prompt = `分析以下内容：
标题：${item.title}
描述：${(item.description || '').slice(0, 500)}
来源：${item.source}
日期：${item.pubDate || '未知'}
监控关键词：${keyword}${socialText}
内容质量分：${(item.qualityScore || 0).toFixed(2)}/1.0`;

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://zsj-hot-monitor.local',
        'X-Title': 'ZSJ Hot Monitor',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: 512,
        temperature: 0.3,
        response_format: { type: 'json_object' },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`OpenRouter API ${res.status}: ${errText}`);
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;
    try {
      return JSON.parse(text);
    } catch {
      return { isReal: true, isHot: true, hotScore: 5, summary: text?.slice(0, 200) || '', reason: '', category: keyword };
    }
  } catch (e) {
    console.error('AI verify error:', e.message);
    return { isReal: true, isHot: true, hotScore: 5, summary: 'AI 调用失败，默认通过', reason: e.message, category: keyword };
  }
}

/**
 * 调用 AI 发现领域热点并筛选排序
 * @param {string} domain - 领域名称
 * @param {Array} items - 搜索到的内容列表
 * @returns {object} { topics: [...] }
 */
export async function discoverTrending(domain, items) {
  if (!apiKey || items.length === 0) {
    return {
      topics: items.slice(0, 8).map(item => ({
        title: item.title,
        summary: (item.description || '').slice(0, 200),
        hotScore: 5,
        isTrending: true,
        category: domain,
        link: item.link,
        source: item.source,
      })),
    };
  }

  const systemPrompt = `你是一个专业的热点趋势分析师。请分析以下搜索到的内容，筛选出真正属于"${domain}"领域的热点话题。

要求：
1. 只保留与"${domain}"领域真正相关的热点
2. 排除广告、软文、SEO垃圾内容
3. 排除重复或高度相似的内容（只保留最早/最全的那条）
4. 按热度从高到低排序，最多保留 8 条
5. 给每个热点一个简洁的中文摘要（20-50字）

返回纯 JSON：
{
  "topics": [
    {
      "title": "热点标题",
      "summary": "中文摘要",
      "hotScore": 1-10,
      "isTrending": true/false,
      "category": "细分分类",
      "sourceIndex": 原始内容序号
    }
  ]
}`;

  const itemsText = items.map((n, i) =>
    `[${i}] 标题: ${n.title}\n描述: ${(n.description || '').slice(0, 300)}\n来源: ${n.source}\n日期: ${n.pubDate || '未知'}`
  ).join('\n\n');

  const prompt = `搜索"${domain}"得到以下内容，请分析筛选热点：\n\n${itemsText}`;

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://zsj-hot-monitor.local',
        'X-Title': 'ZSJ Hot Monitor',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: 2048,
        temperature: 0.3,
        response_format: { type: 'json_object' },
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenRouter API ${res.status}`);
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;
    const result = JSON.parse(text);

    // 将 sourceIndex 映射回原始数据
    if (result.topics) {
      result.topics = result.topics.map(t => {
        const idx = t.sourceIndex;
        const original = idx != null ? items[idx] : null;
        return {
          ...t,
          link: original?.link || t.link || '',
          source: original?.source || t.source || 'AI 发现',
        };
      });
    }
    return result;
  } catch (e) {
    console.error('AI discover error:', e.message);
    return {
      topics: items.slice(0, 8).map(item => ({
        title: item.title,
        summary: (item.description || '').slice(0, 200),
        hotScore: 5,
        isTrending: true,
        category: domain,
        link: item.link,
        source: item.source,
      })),
    };
  }
}
