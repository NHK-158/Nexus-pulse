/**
 * NEXUS // PULSE — Hourly Live Feed Updater (Node.js 20+, zero npm dependencies)
 * Fetches live Austral NSW weather (Open-Meteo) + RSS feeds for AU, World, VN & Sport news
 * and writes ./data/live-feed.json for the PWA to hydrate automatically.
 *
 * Run locally:  node scripts/refresh-feeds.mjs
 * Automated:    Runs every hour via .github/workflows/hourly-refresh.yml
 */
import fs from 'node:fs/promises';

const FEEDS = {
  au: [
    { rank: '01', outlet: '7NEWS', siteUrl: 'https://7news.com.au/', domain: '7news.com.au', rss: 'https://7news.com.au/rss' },
    { rank: '02', outlet: '9News', siteUrl: 'https://www.9news.com.au/', domain: '9news.com.au', rss: 'https://www.9news.com.au/rss' },
    { rank: '03', outlet: 'The Guardian Australia', siteUrl: 'https://www.theguardian.com/au', domain: 'theguardian.com/au', rss: 'https://www.theguardian.com/au/rss' },
    { rank: '04', outlet: 'Sydney Morning Herald', siteUrl: 'https://www.smh.com.au/', domain: 'smh.com.au', rss: 'https://www.smh.com.au/rss/feed.xml' },
    { rank: '05', outlet: 'Sky News Australia (News24)', siteUrl: 'https://www.skynews.com.au/', domain: 'skynews.com.au', rss: 'https://www.skynews.com.au/rss' },
    { rank: '06', outlet: 'ABC News', siteUrl: 'https://www.abc.net.au/news', domain: 'abc.net.au/news', rss: 'https://www.abc.net.au/news/feed/2942460/rss.xml' }
  ],
  world: [
    { rank: '01', outlet: 'Associated Press (AP)', siteUrl: 'https://apnews.com/', domain: 'apnews.com', rss: 'https://feeds.apnews.com/rss/apf-topnews' },
    { rank: '02', outlet: 'Al Jazeera', siteUrl: 'https://www.aljazeera.com/', domain: 'aljazeera.com', rss: 'https://www.aljazeera.com/xml/rss/all.xml' },
    { rank: '03', outlet: 'CNN', siteUrl: 'https://www.cnn.com/', domain: 'cnn.com', rss: 'http://rss.cnn.com/rss/edition_world.rss' },
    { rank: '04', outlet: 'The Guardian (World)', siteUrl: 'https://www.theguardian.com/world', domain: 'theguardian.com/world', rss: 'https://www.theguardian.com/world/rss' },
    { rank: '05', outlet: 'Channel NewsAsia (CNA)', siteUrl: 'https://www.channelnewsasia.com/', domain: 'channelnewsasia.com', rss: 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml' },
    { rank: '06', outlet: 'Deutsche Welle (DW)', siteUrl: 'https://www.dw.com/en/', domain: 'dw.com', rss: 'https://rss.dw.com/rdf/rss-en-world' }
  ],
  vn: [
    { rank: '01', outlet: 'VnExpress', siteUrl: 'https://vnexpress.net/', domain: 'vnexpress.net', rss: 'https://vnexpress.net/rss/tin-moi-nhat.rss' },
    { rank: '02', outlet: 'Tuổi Trẻ', siteUrl: 'https://tuoitre.vn/', domain: 'tuoitre.vn', rss: 'https://tuoitre.vn/rss/tin-moi-nhat.rss' },
    { rank: '03', outlet: 'BBC News Tiếng Việt', siteUrl: 'https://www.bbc.com/vietnamese', domain: 'bbc.com/vietnamese', rss: 'https://feeds.bbci.co.uk/vietnamese/rss.xml' },
    { rank: '04', outlet: 'Znews', siteUrl: 'https://znews.vn/', domain: 'znews.vn', rss: 'https://znews.vn/rss/tin-moi-nhat.rss' },
    { rank: '05', outlet: 'Tinh tế', siteUrl: 'https://tinhte.vn/', domain: 'tinhte.vn', rss: 'https://tinhte.vn/rss' },
    { rank: '06', outlet: 'Kênh14', siteUrl: 'https://kenh14.vn/', domain: 'kenh14.vn', rss: 'https://kenh14.vn/rss/home.rss' }
  ],
  sport: [
    { rank: '01', outlet: 'Fox Sports Australia', siteUrl: 'https://www.foxsports.com.au/', domain: 'foxsports.com.au', rss: 'https://www.foxsports.com.au/content-feeds/all-sports/' },
    { rank: '02', outlet: 'The Guardian Sport', siteUrl: 'https://www.theguardian.com/sport', domain: 'theguardian.com/sport', rss: 'https://www.theguardian.com/sport/rss' },
    { rank: '03', outlet: 'Sky Sports', siteUrl: 'https://www.skysports.com/', domain: 'skysports.com', rss: 'https://www.skysports.com/rss/12040' },
    { rank: '04', outlet: 'TSN', siteUrl: 'https://www.tsn.ca/', domain: 'tsn.ca', rss: 'https://www.tsn.ca/rss' },
    { rank: '05', outlet: 'CBS Sports', siteUrl: 'https://www.cbssports.com/', domain: 'cbssports.com', rss: 'https://www.cbssports.com/rss/headlines/' },
    { rank: '06', outlet: 'beIN SPORTS', siteUrl: 'https://www.beinsports.com/en-au', domain: 'beinsports.com', rss: 'https://www.beinsports.com/en-au/rss' }
  ]
};

function stripTags(str = '') {
  return str.replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function parseRssItems(xml, prefix) {
  const items = [];
  const regex = /<item[^>]*>([\s\S]*?)<\/item>/gi;
  let match;
  let idx = 1;
  while ((match = regex.exec(xml)) !== null && items.length < 5) {
    const block = match[1];
    const title = stripTags((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const link = stripTags((block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '');
    const pubDateRaw = stripTags((block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || '');
    if (title && link) {
      const dateObj = pubDateRaw ? new Date(pubDateRaw) : new Date();
      const dateStr = isNaN(dateObj) ? 'Today' : new Intl.DateTimeFormat('en-AU', {
        timeZone: 'Australia/Sydney', day: '2-digit', month: 'short', year: 'numeric'
      }).format(dateObj);
      items.push({ id: `${prefix}-${idx++}`, title, url: link, date: dateStr });
    }
  }
  return items;
}

async function fetchCategory(cat) {
  const results = [];
  for (const src of FEEDS[cat]) {
    try {
      const res = await fetch(src.rss, { headers: { 'User-Agent': 'NexusPulsePWA/1.0' } });
      if (!res.ok) continue;
      const xml = await res.text();
      const stories = parseRssItems(xml, `${cat}-${src.rank}`);
      if (stories.length) {
        results.push({ rank: src.rank, outlet: src.outlet, siteUrl: src.siteUrl, domain: src.domain, stories });
      }
    } catch {
      // Skip unreachable feed gracefully
    }
  }
  return results;
}

async function fetchAustralWeather() {
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=-33.9268&longitude=150.8083&current=temperature_2m,apparent_temperature&timezone=Australia%2FSydney';
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      tempC: data.current?.temperature_2m,
      feelsC: data.current?.apparent_temperature
    };
  } catch {
    return null;
  }
}

async function main() {
  const [au, world, vn, sport, weather] = await Promise.all([
    fetchCategory('au'),
    fetchCategory('world'),
    fetchCategory('vn'),
    fetchCategory('sport'),
    fetchAustralWeather()
  ]);

  const updatedAtAedt = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney',
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date()) + ' AEDT';

  const payload = { updatedAtAedt, weather, news: { au, world, vn, sport } };
  await fs.mkdir('./data', { recursive: true });
  await fs.writeFile('./data/live-feed.json', JSON.stringify(payload, null, 2), 'utf-8');
  console.log('Updated ./data/live-feed.json at', updatedAtAedt);
}

main();
