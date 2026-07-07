// 多源数据聚合服务
// 从 Google News / Reddit / Hacker News / 网页爬虫 / 微博 / B站 并行搜索

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

// 速率限制：每次请求间隔（毫秒）
const RATE_LIMIT_MS = 2000;
let lastRequestTime = 0;

// ========== 社交信号质量评分系统 ==========

/**
 * 统一质量阈值配置
 * 规则：浏览量 >= 500, 作者粉丝数 > 100, 点赞数 >= 50
 */
const QUALITY_CONFIG = {
  // 各平台最低质量阈值
  minThresholds: {
    'Reddit': { views: 500, likes: 50 },
    'Hacker News': { views: 500, likes: 50 },
    '微博': { views: 500, likes: 50 },
    'B站': { views: 500, likes: 50 },
    'Google News': { views: 500, likes: 50 },
    'Web Search': { views: 500, likes: 50 },
  },
  
  // 最低综合质量分 (0-1)
  minQualityScore: 0.3,
};

/**
 * 计算单条内容的社交信号质量分 (0-1)
 * @param {object} item - 包含社交信号的内容
 * @returns {number} 质量分数
 */
function calculateQualityScore(item) {
  const { source } = item;
  
  // 提取社交信号
  const score = item.score || item.points || 0;
  const comments = item.comments || 0;
  const views = item.views || 0;
  const likes = item.likes || 0;
  const reposts = item.reposts || 0;
  const danmaku = item.danmaku || 0;
  
  // 计算各维度得分 (归一化到 0-1)
  const getScore = (value, max) => Math.min(value / max, 1);
  
  // 对不同平台使用不同的评分公式
  let totalScore = 0;
  let weightSum = 0;
  
  if (score > 0 || likes > 0 || reposts > 0) {
    // 微博/Reddit 风格：点赞+评论+转发
    const likesScore = getScore(likes, Math.max(likes, 100));
    const commentsScore = getScore(comments, Math.max(comments, 20));
    const repostsScore = getScore(reposts, Math.max(reposts, 50));
    
    totalScore = likesScore * 0.4 + commentsScore * 0.35 + repostsScore * 0.25;
    weightSum = 1;
  } else if (views > 0) {
    // B站风格：播放量 + 点赞 + 弹幕
    const viewsScore = getScore(Math.log10(views + 1) / 5, 1); // 对数归一化
    const likesScore = getScore(Math.log10(likes + 1) / 4, 1);
    const danmakuScore = getScore(Math.log10(danmaku + 1) / 3, 1);
    
    totalScore = viewsScore * 0.5 + likesScore * 0.3 + danmakuScore * 0.2;
    weightSum = 1;
  } else if (source === 'Hacker News') {
    // HN 风格：points + comments
    const pointsScore = getScore(score, Math.max(score, 50));
    const commentsScore = getScore(comments, Math.max(comments, 20));
    
    totalScore = pointsScore * 0.6 + commentsScore * 0.4;
    weightSum = 1;
  } else if (source === 'Google News' || source === 'Web Search') {
    // 新闻/网页：时间权重为主
    const ageHours = item.pubDate 
      ? (Date.now() - new Date(item.pubDate).getTime()) / (1000 * 60 * 60)
      : 24;
    
    // 越新的内容分数越高
    const timeScore = Math.max(0, 1 - ageHours / 72); // 72小时内有效
    totalScore = timeScore;
    weightSum = 1;
  } else {
    totalScore = 0.5; // 默认中等质量
    weightSum = 1;
  }
  
  return Math.min(totalScore, 1);
}

/**
 * 检查内容是否满足最低质量门槛
 * 规则：浏览量 >= 500, 作者粉丝数 > 100, 点赞数 >= 50
 * @param {object} item - 内容项
 * @returns {boolean} 是否通过
 */
function passesQualityThreshold(item) {
  const { source } = item;
  const thresholds = QUALITY_CONFIG.minThresholds[source];
  
  // 提取各项指标
  const views = item.views || item.score || item.points || 0;
  const likes = item.likes || 0;
  const followers = item.followers || item.fans || 0;
  
  // 统一阈值：浏览>=500, 粉丝>100, 点赞>=50
  const passViews = views >= 500;
  const passLikes = likes >= 50;
  const passFollowers = followers > 100;
  
  // 对于没有粉丝数的平台（如 Reddit/HN/新闻），只检查浏览量和点赞
  const hasFollowers = followers > 0;
  
  if (hasFollowers) {
    // 微博/B站等有粉丝数据的平台：三项都检查
    return passViews && passLikes && passFollowers;
  } else {
    // Reddit/HN/新闻等平台：只检查浏览量和点赞
    return passViews && passLikes;
  }
}

/**
 * 添加质量分数到内容项
 */
function addQualityScore(items) {
  return items.map(item => ({
    ...item,
    qualityScore: calculateQualityScore(item),
    isQuality: passesQualityThreshold(item),
  }));
}

async function rateLimitedFetch(url, options = {}) {
  const now = Date.now();
  const wait = Math.max(0, RATE_LIMIT_MS - (now - lastRequestTime));
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastRequestTime = Date.now();
  return fetch(url, { ...options, headers: { ...options.headers, 'User-Agent': UA } });
}

/**
 * 从 Google News RSS 搜索
 */
async function searchGoogleNews(query) {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;
    const res = await rateLimitedFetch(url);
    const text = await res.text();
    const items = text.match(/<item>[\s\S]*?<\/item>/g) || [];
    return items.slice(0, 6).map(item => {
      const title = (item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/) || item.match(/<title>(.*?)<\/title>/) || [])[1] || '';
      const link = (item.match(/<link>(.*?)<\/link>/) || [])[1] || '';
      const pubDate = (item.match(/<pubDate>(.*?)<\/pubDate>/) || [])[1] || '';
      const desc = ((item.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>/) || item.match(/<description>(.*?)<\/description>/) || [])[1] || '')
        .replace(/<[^>]*>/g, '').slice(0, 400);
      return { title, link, pubDate, description: desc, source: 'Google News' };
    }).filter(i => i.title);
  } catch (e) {
    console.error('Google News error:', e.message);
    return [];
  }
}

/**
 * 从 Reddit 搜索
 */
async function searchReddit(query) {
  try {
    const url = `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&sort=new&limit=6`;
    const res = await rateLimitedFetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.data?.children || []).map(post => ({
      title: post.data.title,
      link: `https://reddit.com${post.data.permalink}`,
      pubDate: new Date(post.data.created_utc * 1000).toISOString(),
      description: (post.data.selftext || '').slice(0, 400),
      source: 'Reddit',
      score: post.data.score,
      comments: post.data.num_comments,
    }));
  } catch (e) {
    console.error('Reddit error:', e.message);
    return [];
  }
}

/**
 * 从 Hacker News Algolia API 搜索
 */
async function searchHackerNews(query) {
  try {
    const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&hitsPerPage=6&tags=story`;
    const res = await rateLimitedFetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.hits || []).map(hit => ({
      title: hit.title,
      link: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      pubDate: hit.created_at,
      description: (hit.story_text || '').slice(0, 400),
      source: 'Hacker News',
      points: hit.points,
      comments: hit.num_comments,
    }));
  } catch (e) {
    console.error('HN error:', e.message);
    return [];
  }
}

/**
 * 网页爬虫搜索（DuckDuckGo HTML 版，无需 API key）
 * 控制频率：每次请求间隔至少 2 秒
 */
async function searchWebScraper(query) {
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await rateLimitedFetch(url);
    const html = await res.text();

    const results = [];
    const linkRegex = /<a[^>]*class="result__a"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
    const snippetRegex = /<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;

    const links = [...html.matchAll(linkRegex)];
    const snippets = [...html.matchAll(snippetRegex)];

    for (let i = 0; i < Math.min(links.length, snippets.length, 6); i++) {
      const title = links[i][2].replace(/<[^>]*>/g, '').trim();
      const link = links[i][1];
      const desc = snippets[i][1].replace(/<[^>]*>/g, '').trim();
      if (title && link) {
        results.push({ title, link, pubDate: new Date().toISOString(), description: desc.slice(0, 400), source: 'Web Search' });
      }
    }
    return results;
  } catch (e) {
    console.error('Web scraper error:', e.message);
    return [];
  }
}

/**
 * 从微博热搜搜索
 * 使用微博热搜 API（无需登录）
 */
async function searchWeibo(query) {
  try {
    // 微博搜索接口
    const url = `https://m.weibo.cn/api/container/getIndex?containerid=100103type%3D1%26q%3D${encodeURIComponent(query)}&page_type=searchall`;
    const res = await rateLimitedFetch(url, {
      headers: {
        'Accept': 'application/json',
        'Referer': 'https://m.weibo.cn/',
      },
    });

    if (!res.ok) return [];
    const data = await res.json();

    const cards = data?.data?.cards || [];
    const results = [];

    for (const card of cards) {
      if (card.card_group) {
        for (const item of card.card_group) {
          const mblog = item.mblog;
          if (mblog && mblog.text) {
            const title = mblog.text.replace(/<[^>]*>/g, '').trim().slice(0, 150);
            const link = mblog.id ? `https://weibo.com/${mblog.user?.id || ''}/${mblog.id}` : '';
            results.push({
              title: title || '(无标题)',
              link: link || `https://s.weibo.com/weibo?q=${encodeURIComponent(query)}`,
              pubDate: mblog.created_at || new Date().toISOString(),
              description: title,
              source: '微博',
              reposts: mblog.reposts_count || 0,
              comments: mblog.comments_count || 0,
              likes: mblog.attitudes_count || 0,
            });
          }
        }
      }
    }

    return results.slice(0, 6);
  } catch (e) {
    console.error('Weibo error:', e.message);
    return [];
  }
}

/**
 * 从 B站 (Bilibili) 搜索
 * 使用 B站公开搜索 API（无需登录）
 */
async function searchBilibili(query) {
  try {
    // B站搜索接口
    const url = `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(query)}&order=pubdate&duration=0&page=1`;
    const res = await rateLimitedFetch(url, {
      headers: {
        'Accept': 'application/json',
        'Referer': 'https://www.bilibili.com/',
      },
    });

    if (!res.ok) return [];
    const data = await res.json();

    if (data.code !== 0) {
      console.error('Bilibili API error:', data.message);
      return [];
    }

    const items = data?.data?.result || [];
    return items.slice(0, 6).map(item => ({
      title: item.title?.replace(/<[^>]*>/g, '').trim() || '(无标题)',
      link: `https://www.bilibili.com/video/${item.bvid || item.aid || ''}`,
      pubDate: new Date((item.pubdate || Date.now() / 1000) * 1000).toISOString(),
      description: (item.description || '').slice(0, 400),
      source: 'B站',
      views: item.play || 0,
      danmaku: item.danmaku || 0,
      likes: item.like || 0,
      author: item.author || '',
    }));
  } catch (e) {
    console.error('Bilibili error:', e.message);
    return [];
  }
}

/**
 * 并行聚合所有数据源，去重 + 质量过滤
 * @param {string} query - 搜索关键词
 * @param {object} options - 配置选项
 * @param {boolean} options.qualityFilter - 是否启用质量过滤 (默认 true)
 * @param {number} options.minQuality - 最低质量分 (默认 0.3)
 * @returns {Array} 过滤后的内容列表
 */
export async function aggregateSearch(query, options = {}) {
  const { qualityFilter = true, minQuality = 0.3 } = options;
  
  const [googleNews, reddit, hackerNews, webScraper, weibo, bilibili] = await Promise.allSettled([
    searchGoogleNews(query),
    searchReddit(query),
    searchHackerNews(query),
    searchWebScraper(query),
    searchWeibo(query),
    searchBilibili(query),
  ]);

  const all = [
    ...(googleNews.value || []),
    ...(reddit.value || []),
    ...(hackerNews.value || []),
    ...(webScraper.value || []),
    ...(weibo.value || []),
    ...(bilibili.value || []),
  ];

  // 添加质量分数
  const withQuality = addQualityScore(all);

  // 基于 link 去重
  const seen = new Set();
  const unique = [];
  for (const item of withQuality) {
    const key = item.link || item.title;
    if (key && !seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }

  // 质量过滤
  let filtered = unique;
  if (qualityFilter) {
    filtered = unique.filter(item => {
      // 必须通过阈值检查
      if (!item.isQuality) return false;
      // 综合质量分数必须达标
      if (item.qualityScore < minQuality) return false;
      return true;
    });
  }

  // 按质量分数排序
  filtered.sort((a, b) => b.qualityScore - a.qualityScore);

  const passedCount = filtered.length;
  const filteredCount = unique.length - passedCount;
  
  console.log(`[Sources] "${query}": Found=${unique.length}, Passed=${passedCount}, Filtered=${filteredCount}`);
  console.log(`  Top sources:`, filtered.slice(0, 3).map(i => `${i.source}(${i.qualityScore.toFixed(2)})`).join(', '));
  
  return filtered;
}
