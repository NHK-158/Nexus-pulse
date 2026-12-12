/**
 * NHK Pulse — Automated Live Feed Updater (Node.js 20+, zero npm dependencies)
 * Runs every 30 minutes via .github/workflows/hourly-refresh.yml
 *
 * Fetches:
 * 1. 25 live RSS/Atom news feeds (AU, World, VN, Sport) WITH article thumbnails/photos & timestamps
 * 2. Live European Football scores, fixtures & competition standings + club crests (ESPN API)
 * 3. Live UFC events, results, fighter headshots, flags & records (ESPN MMA API)
 * 4. Live Combat Sports Photo Wire (ESPN UFC News + Sky Sports Boxing + BadLeftHook + MMA Fighting)
 * 5. Boxing fighter portraits (Wikipedia REST API)
 *
 * Writes ./data/live-feed.json for instant hydration on page load & periodic refresh.
 */
import fs from 'node:fs/promises';

const USER_AGENT = 'Mozilla/5.0 (compatible; NexusPulseBot/2.0; +https://nhk-158.github.io/Nexus-pulse/)';

const FEEDS = {
  au: [
    { rank: '01', outlet: '7NEWS', siteUrl: 'https://7news.com.au/', domain: '7news.com.au', rss: 'https://7news.com.au/rss' },
    { rank: '02', outlet: 'Sydney Morning Herald', siteUrl: 'https://www.smh.com.au/', domain: 'smh.com.au', rss: 'https://www.smh.com.au/rss/feed.xml' },
    { rank: '03', outlet: 'The Guardian Australia', siteUrl: 'https://www.theguardian.com/au', domain: 'theguardian.com/au', rss: 'https://www.theguardian.com/au/rss' },
    { rank: '04', outlet: 'ABC News', siteUrl: 'https://www.abc.net.au/news', domain: 'abc.net.au/news', rss: 'https://www.abc.net.au/news/feed/2942460/rss.xml' },
    { rank: '05', outlet: 'The Age', siteUrl: 'https://www.theage.com.au/', domain: 'theage.com.au', rss: 'https://www.theage.com.au/rss/feed.xml' },
    { rank: '06', outlet: 'The Conversation AU', siteUrl: 'https://theconversation.com/au', domain: 'theconversation.com/au', rss: 'https://theconversation.com/au/articles.atom' }
  ],
  world: [
    { rank: '01', outlet: 'BBC World News', siteUrl: 'https://www.bbc.com/news/world', domain: 'bbc.com/news', rss: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
    { rank: '02', outlet: 'The New York Times', siteUrl: 'https://www.nytimes.com/section/world', domain: 'nytimes.com', rss: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml' },
    { rank: '03', outlet: 'Al Jazeera', siteUrl: 'https://www.aljazeera.com/', domain: 'aljazeera.com', rss: 'https://www.aljazeera.com/xml/rss/all.xml' },
    { rank: '04', outlet: 'The Guardian (World)', siteUrl: 'https://www.theguardian.com/world', domain: 'theguardian.com/world', rss: 'https://www.theguardian.com/world/rss' },
    { rank: '05', outlet: 'Channel NewsAsia (CNA)', siteUrl: 'https://www.channelnewsasia.com/', domain: 'channelnewsasia.com', rss: 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml' },
    { rank: '06', outlet: 'France 24', siteUrl: 'https://www.france24.com/en/', domain: 'france24.com', rss: 'https://www.france24.com/en/rss' }
  ],
  vn: [
    { rank: '01', outlet: 'VnExpress', siteUrl: 'https://vnexpress.net/', domain: 'vnexpress.net', rss: 'https://vnexpress.net/rss/tin-moi-nhat.rss' },
    { rank: '02', outlet: 'Tuổi Trẻ', siteUrl: 'https://tuoitre.vn/', domain: 'tuoitre.vn', rss: 'https://tuoitre.vn/rss/tin-moi-nhat.rss' },
    { rank: '03', outlet: 'BBC News Tiếng Việt', siteUrl: 'https://www.bbc.com/vietnamese', domain: 'bbc.com/vietnamese', rss: 'https://feeds.bbci.co.uk/vietnamese/rss.xml' },
    { rank: '04', outlet: 'Dân Trí', siteUrl: 'https://dantri.com.vn/', domain: 'dantri.com.vn', rss: 'https://dantri.com.vn/rss/home.rss' },
    { rank: '05', outlet: 'Thanh Niên', siteUrl: 'https://thanhnien.vn/', domain: 'thanhnien.vn', rss: 'https://thanhnien.vn/rss/home.rss' },
    { rank: '06', outlet: 'Kênh14', siteUrl: 'https://kenh14.vn/', domain: 'kenh14.vn', rss: 'https://kenh14.vn/rss/home.rss' },
           { rank: '07', outlet: 'Tinhte.vn', siteUrl: 'https://tinhte.vn/', domain: 'tinhte.vn', rss: 'https://tinhte.vn/rss' }
  ],
  sport: [
    { rank: '01', outlet: 'ABC Sport AU', siteUrl: 'https://www.abc.net.au/news/sport', domain: 'abc.net.au/sport', rss: 'https://www.abc.net.au/news/feed/45924/rss.xml' },
    { rank: '02', outlet: 'Sky Sports', siteUrl: 'https://www.skysports.com/', domain: 'skysports.com', rss: 'https://www.skysports.com/rss/12040' },
    { rank: '03', outlet: 'BBC Sport', siteUrl: 'https://www.bbc.com/sport', domain: 'bbc.com/sport', rss: 'https://feeds.bbci.co.uk/sport/rss.xml' },
    { rank: '04', outlet: 'The Guardian Sport', siteUrl: 'https://www.theguardian.com/sport', domain: 'theguardian.com/sport', rss: 'https://www.theguardian.com/sport/rss' },
    { rank: '05', outlet: 'CBS Sports', siteUrl: 'https://www.cbssports.com/', domain: 'cbssports.com', rss: 'https://www.cbssports.com/rss/headlines/' },
    { rank: '06', outlet: 'Yahoo Sports', siteUrl: 'https://sports.yahoo.com/', domain: 'sports.yahoo.com', rss: 'https://sports.yahoo.com/rss/' }
  ]
};

const FOOTBALL_LEAGUE_DEFS = [
  { id: 'epl', espn: 'eng.1', name: 'Premier League', badge: 'ENG • 2026–27', accent: 'text-fuchsia-300 border-fuchsia-500/30 bg-fuchsia-500/10', sourceName: 'ESPN / Sky Sports', sourceUrl: 'https://www.espn.com/soccer/scoreboard/_/league/eng.1', tableUrl: 'https://www.espn.com/soccer/standings/_/league/eng.1', topCut: 4, relStart: 18 },
  { id: 'laliga', espn: 'esp.1', name: 'La Liga', badge: 'ESP • 2026–27', accent: 'text-amber-300 border-amber-500/30 bg-amber-500/10', sourceName: 'ESPN / Sky Sports', sourceUrl: 'https://www.espn.com/soccer/scoreboard/_/league/esp.1', tableUrl: 'https://www.espn.com/soccer/standings/_/league/esp.1', topCut: 4, relStart: 18 },
  { id: 'bundesliga', espn: 'ger.1', name: 'Bundesliga', badge: 'GER • 2026–27', accent: 'text-rose-300 border-rose-500/30 bg-rose-500/10', sourceName: 'ESPN / Sky Sports', sourceUrl: 'https://www.espn.com/soccer/scoreboard/_/league/ger.1', tableUrl: 'https://www.espn.com/soccer/standings/_/league/ger.1', topCut: 4, relStart: 16 },
  { id: 'seriea', espn: 'ita.1', name: 'Serie A', badge: 'ITA • 2026–27', accent: 'text-sky-300 border-sky-500/30 bg-sky-500/10', sourceName: 'ESPN / Sky Sports', sourceUrl: 'https://www.espn.com/soccer/scoreboard/_/league/ita.1', tableUrl: 'https://www.espn.com/soccer/standings/_/league/ita.1', topCut: 4, relStart: 18 },
  { id: 'ligue1', espn: 'fra.1', name: 'Ligue 1', badge: 'FRA • 2026–27', accent: 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10', sourceName: 'ESPN / Sky Sports', sourceUrl: 'https://www.espn.com/soccer/scoreboard/_/league/fra.1', tableUrl: 'https://www.espn.com/soccer/standings/_/league/fra.1', topCut: 4, relStart: 16 },
  { id: 'ucl', espn: 'uefa.champions', name: 'UEFA Champions League', badge: 'EUR • 2026–27', accent: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10', sourceName: 'ESPN / UEFA', sourceUrl: 'https://www.espn.com/soccer/scoreboard/_/league/uefa.champions', tableUrl: 'https://www.espn.com/soccer/standings/_/league/uefa.champions', topCut: 8, relStart: 25 }
];

const BOXING_WIKI_FIGHTERS = [
  'Agit Kabayel', 'Tyson Fury', 'Anthony Joshua', 'Dmitry Bivol',
  'Callum Smith', 'David Benavidez', 'Daniel Dubois', 'Joseph Parker',
  'Masamichi Yabuki', 'Andy Cruz', 'Michal Cieslak', 'Canelo Alvarez'
];

const BOXING_WATCHLIST_UPCOMING = [
  {
    id: 'box-bivol-smith-2026',
    org: 'boxing',
    isoDate: '2026-12-12T16:00:00Z',
    sydneyDayKey: '2026-12-13',
    sydneyDayLabel: 'Sunday, 13 Dec 2026',
    sydneyTag: 'FIGHT DAY DOUBLE-HEADER',
    sydneySortTime: '03:00',
    sydneyTime: 'Sydney NSW: Est. ring walk ~3:00 AM AEDT',
    localTime: 'Sat 12 Dec • Yekaterinburg (DAZN)',
    event: 'Light Heavyweight 3-Belt Title Bout',
    venue: 'UMMC Arena, Yekaterinburg, Russia',
    fighterA: 'Dmitry Bivol',
    fighterB: 'Callum Smith',
    fighterARecord: '24-1 (12 KOs)',
    fighterBRecord: '31-2 (22 KOs)',
    division: 'WBA, IBF & WBO Light Heavyweight World Titles',
    isTitle: true,
    source: 'DAZN / Sky Sports',
    url: 'https://www.skysports.com/boxing'
  },
  {
    id: 'box-dubois-parker-2027',
    org: 'boxing',
    isoDate: '2027-01-30T22:30:00Z',
    sydneyDayKey: '2027-01-31',
    sydneyDayLabel: 'Sunday, 31 Jan 2027',
    sydneyTag: 'HEAVYWEIGHT TITLE BOUT',
    sydneySortTime: '09:30',
    sydneyTime: 'Sydney NSW: Est. ring walk ~9:30 AM AEDT',
    localTime: 'Sat 30 Jan • Est. 10:30 PM GMT (Manchester)',
    event: 'WBO Heavyweight World Championship',
    venue: 'Co-op Live, Manchester, England, UK',
    fighterA: 'Daniel Dubois',
    fighterB: 'Joseph Parker',
    fighterARecord: '22-3 (21 KOs)',
    fighterBRecord: '36-3 (24 KOs)',
    division: 'WBO Heavyweight World Title',
    isTitle: true,
    source: 'DAZN / Sky Sports',
    url: 'https://www.skysports.com/boxing'
  }
];

const BOXING_VERIFIED_RESULTS = [
  {
    id: 'box-joshua-fury-2026',
    org: 'boxing',
    isoDate: '2026-12-12T01:00:00Z',
    event: 'Battle of Britain — Heavyweight',
    sydneyDate: 'Sat, 12 Dec 2026 (Sydney AEDT)',
    localDate: 'Fri 11 Dec / Sat 12 Dec (Cardiff, Wales)',
    fighterA: 'Anthony Joshua',
    fighterB: 'Tyson Fury',
    fighterARecord: '29-4 (25 KOs)',
    fighterBRecord: '34-3-1 (24 KOs)',
    winner: 'Anthony Joshua',
    division: "Vacant WBA 'Super' Heavyweight World Title (Won)",
    isTitle: true,
    method: 'Majority Decision (116–112, 116–112, 114–114) • Rd 12',
    source: 'ESPN / Sky Sports',
    url: 'https://www.skysports.com/boxing'
  },
  {
    id: 'box-benavidez-cieslak-2026',
    org: 'boxing',
    isoDate: '2026-12-06T01:00:00Z',
    event: 'Cruiserweight 3-Belt Unification',
    sydneyDate: 'Sun, 6 Dec 2026 (Sydney AEDT)',
    localDate: 'Sat, 5 Dec 2026 (Glendale, AZ)',
    fighterA: 'David Benavidez',
    fighterB: 'Michał Cieślak',
    fighterARecord: '33-0 (27 KOs)',
    fighterBRecord: '28-3 (22 KOs)',
    winner: 'David Benavidez',
    division: 'WBA, WBC & WBO Cruiserweight World Titles (Unified)',
    isTitle: true,
    method: 'TKO • Rd 3 (2:19)',
    source: 'PBC / ESPN Boxing',
    url: 'https://www.espn.com/boxing/'
  },
  {
    id: 'box-r0',
    org: 'boxing',
    isoDate: '2026-11-28T22:00:00Z',
    event: 'WBC Heavyweight Championship',
    sydneyDate: 'Sun, 29 Nov 2026 (Sydney AEDT)',
    localDate: 'Sat, 28 Nov 2026 (Düsseldorf)',
    fighterA: 'Agit Kabayel',
    fighterB: 'Nelson Hysa',
    fighterARecord: '28-0 (20 KOs)',
    fighterBRecord: '25-1',
    winner: 'Agit Kabayel',
    division: 'WBC Heavyweight World Title (Retained)',
    isTitle: true,
    method: 'TKO (Corner Stoppage) • Rd 2 (2:42)',
    source: 'Sky Sports / BoxingScene',
    url: 'https://www.skysports.com/boxing'
  },
  {
    id: 'box-r1',
    org: 'boxing',
    isoDate: '2026-11-28T03:00:00Z',
    event: 'IBF World Lightweight Championship',
    sydneyDate: 'Sat, 28 Nov 2026 (Sydney AEDT)',
    localDate: 'Fri, 27 Nov 2026 (Local)',
    fighterA: 'Andy Cruz',
    fighterB: 'Artur Subkhankulov',
    winner: 'Andy Cruz',
    division: 'Vacant IBF Lightweight Title (135 lbs • Won)',
    isTitle: true,
    method: 'Split Decision (116–110, 116–110, 112–114) • Rd 12',
    source: 'BoxingScene',
    url: 'https://www.boxingscene.com/articles/andy-cruz-drops-artur-subkhankulov-twice-claims-vacant-ibf-135lbs-title'
  },
  {
    id: 'box-r2',
    org: 'boxing',
    isoDate: '2026-11-26T11:00:00Z',
    event: 'IBF World Flyweight Championship',
    sydneyDate: 'Thu, 26 Nov 2026 (Sydney AEDT)',
    localDate: 'Thu, 26 Nov 2026 (Japan JST)',
    fighterA: 'Masamichi Yabuki',
    fighterB: 'Miel Fajardo',
    winner: 'Masamichi Yabuki',
    division: 'IBF Flyweight World Title (112 lbs • Retained)',
    isTitle: true,
    method: 'Unanimous Decision • Rd 12',
    source: 'The Ring',
    url: 'https://www.ringmagazine.com/news/1Q3cfBb70ZAw4CU8We6aVs'
  },
  {
    id: 'box-r3',
    org: 'boxing',
    isoDate: '2026-11-01T03:00:00Z',
    event: 'WBC Super Middleweight Championship',
    sydneyDate: 'Sun, 1 Nov 2026 (Sydney AEDT)',
    localDate: 'Sat, 31 Oct 2026 (US)',
    fighterA: 'Saúl "Canelo" Álvarez',
    fighterB: 'Christian Mbilli',
    winner: 'Saúl "Canelo" Álvarez',
    division: 'WBC Super Middleweight Title (168 lbs • Won)',
    isTitle: true,
    method: 'Unanimous Decision (117–110, 116–111, 115–112) • Rd 12',
    source: 'BoxingScene',
    url: 'https://www.boxingscene.com/events/alvarez-vs-mbilli'
  }
];

function decodeEntities(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function stripTags(str = '') {
  const unescaped = decodeEntities(str.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'));
  return decodeEntities(unescaped.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function normalizeImageUrl(url = '') {
  if (!url) return '';
  let clean = decodeEntities(url).trim();
  if (clean.startsWith('//')) clean = 'https:' + clean;
  if (!/^https?:\/\//i.test(clean)) return '';
  return clean;
}

function extractImageFromBlock(block) {
  // Prefer highest-width media:content if multiple exist
  const mediaMatches = [...block.matchAll(/<media:(?:content|thumbnail)[^>]+>/gi)];
  let bestUrl = '';
  let bestWidth = -1;
  for (const m of mediaMatches) {
    const tag = m[0];
    const urlM = tag.match(/url=["']([^"']+)["']/i);
    if (!urlM) continue;
    const u = urlM[1];
    if (/\.(mp4|m3u8|mp3)(\?|$)/i.test(u)) continue;
    const wM = tag.match(/width=["'](\d+)["']/i);
    const w = wM ? Number(wM[1]) : 0;
    if (w > bestWidth) {
      bestWidth = w;
      bestUrl = u;
    }
  }
  if (bestUrl) return normalizeImageUrl(bestUrl);

  const enc = block.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]*>/i);
  if (enc && !/\.(mp3|mp4|wav)(\?|$)/i.test(enc[1])) return normalizeImageUrl(enc[1]);

  const img1 = block.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (img1) return normalizeImageUrl(img1[1]);

  const img2 = block.match(/&lt;img[^&]+src=(?:&quot;|["'])([^&"']+)/i);
  if (img2) return normalizeImageUrl(img2[1]);

  return '';
}

async function fetchOgImage(articleUrl) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(articleUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' }
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const html = (await res.text()).slice(0, 40000);
    const og =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
      html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
    return og ? normalizeImageUrl(og[1]) : '';
  } catch {
    return '';
  }
}

function getSydneyTzLabel(dateObj = new Date()) {
  return new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney',
    timeZoneName: 'short'
  }).formatToParts(dateObj).find(p => p.type === 'timeZoneName')?.value || 'AEDT';
}

function formatSydneyDate(dateObj) {
  if (!dateObj || isNaN(dateObj)) return 'Today';
  return new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(dateObj) + ' ' + getSydneyTzLabel(dateObj);
}

function parseFeedItems(xml, prefix, limit = 10) {
  const items = [];
  const isAtom = !/<item[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);
  const regex = isAtom ? /<entry[^>]*>([\s\S]*?)<\/entry>/gi : /<item[^>]*>([\s\S]*?)<\/item>/gi;
  let match;
  let idx = 1;
  while ((match = regex.exec(xml)) !== null && items.length < limit) {
    const block = match[1];
    const title = stripTags((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    let link = '';
    if (isAtom) {
      const linkM = block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i) ||
                    block.match(/<link[^>]+href=["']([^"']+)["']/i);
      link = linkM ? decodeEntities(linkM[1]).trim() : '';
    } else {
      link = stripTags((block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '');
    }
    const pubDateRaw = stripTags(
      (block.match(/<(?:pubDate|published|updated|dc:date)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated|dc:date)>/i) || [])[1] || ''
    );
    const descRaw = (block.match(/<(?:description|summary|content)[^>]*>([\s\S]*?)<\/(?:description|summary|content)>/i) || [])[1] || '';
    const summary = stripTags(descRaw).slice(0, 160);
    const image = extractImageFromBlock(block);

    if (title && link) {
      const dateObj = pubDateRaw ? new Date(pubDateRaw) : new Date();
      const validDate = !isNaN(dateObj);
      items.push({
        id: `${prefix}-${idx++}`,
        title,
        url: link,
        date: validDate ? formatSydneyDate(dateObj) : 'Today',
        publishedAt: validDate ? dateObj.toISOString() : new Date().toISOString(),
        summary: summary.length >= 160 ? summary.replace(/\s+\S*$/, '') + '…' : summary,
        image
      });
    }
  }
  return items;
}

async function fetchWithTimeout(url, ms = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT }
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNewsCategory(cat) {
  const results = await Promise.all(FEEDS[cat].map(async src => {
    try {
      const res = await fetchWithTimeout(src.rss, 10000);
      if (!res.ok) return null;
      const xml = await res.text();
      const stories = parseFeedItems(xml, `${cat}-${src.rank}`, 10);
      if (!stories.length) return null;

      // Fill missing lead/thumbnail images via og:image (fast parallel cap)
      const missing = stories.filter(s => !s.image).slice(0, 5);
      if (missing.length) {
        await Promise.all(missing.map(async s => {
          s.image = await fetchOgImage(s.url);
        }));
      }

      return {
        rank: src.rank,
        outlet: src.outlet,
        siteUrl: src.siteUrl,
        domain: src.domain,
        stories
      };
    } catch {
      return null;
    }
  }));
  return results.filter(Boolean);
}

async function fetchFootballLeague(def) {
  try {
    const [stRes, sbRes] = await Promise.all([
      fetchWithTimeout(`https://site.api.espn.com/apis/v2/sports/soccer/${def.espn}/standings`, 10000),
      fetchWithTimeout(`https://site.api.espn.com/apis/site/v2/sports/soccer/${def.espn}/scoreboard`, 10000)
    ]);

    const standings = [];
    if (stRes.ok) {
      const stData = await stRes.json();
      const entries = stData?.children?.[0]?.standings?.entries || [];
      for (const e of entries) {
        const statMap = Object.fromEntries((e.stats || []).map(s => [s.name, s.displayValue ?? String(s.value ?? '')]));
        const gdVal = statMap.pointDifferential || '0';
        standings.push({
          pos: Number(statMap.rank) || standings.length + 1,
          team: e.team?.displayName || e.team?.name || 'Club',
          logo: e.team?.logos?.[0]?.href || '',
          mp: Number(statMap.gamesPlayed) || 0,
          w: Number(statMap.wins) || 0,
          d: Number(statMap.ties) || 0,
          l: Number(statMap.losses) || 0,
          gd: gdVal.startsWith('+') || gdVal.startsWith('-') || gdVal === '0' ? gdVal : (Number(gdVal) > 0 ? '+' + gdVal : gdVal),
          pts: Number(statMap.points) || 0
        });
      }
      standings.sort((a, b) => a.pos - b.pos);
    }

    const eventMap = new Map();
    const ingestEvents = (events = []) => {
      for (const ev of events) {
        if (!ev?.id || eventMap.has(ev.id)) continue;
        const comp = ev.competitions?.[0];
        if (!comp) continue;
        const homeC = comp.competitors?.find(c => c.homeAway === 'home') || comp.competitors?.[0];
        const awayC = comp.competitors?.find(c => c.homeAway === 'away') || comp.competitors?.[1];
        if (!homeC || !awayC) continue;
        const stType = comp.status?.type || {};
        eventMap.set(ev.id, {
          id: ev.id,
          isoDate: ev.date,
          home: homeC.team?.displayName || homeC.team?.shortDisplayName || 'Home',
          away: awayC.team?.displayName || awayC.team?.shortDisplayName || 'Away',
          homeLogo: homeC.team?.logo || '',
          awayLogo: awayC.team?.logo || '',
          homeScore: homeC.score ?? '',
          awayScore: awayC.score ?? '',
          state: stType.state || 'pre', // 'pre' | 'in' | 'post'
          detail: stType.shortDetail || stType.description || '',
          url: ev.links?.[0]?.href || def.sourceUrl
        });
      }
    };

    if (sbRes.ok) {
      const sbData = await sbRes.json();
      ingestEvents(sbData.events);
      const calendar = (sbData.leagues?.[0]?.calendar || [])
        .map(c => typeof c === 'string' ? c.slice(0, 10) : '')
        .filter(Boolean);
      const todayKey = new Date().toISOString().slice(0, 10);
      const pastDates = calendar.filter(d => d <= todayKey).slice(-3);
      const nextDates = calendar.filter(d => d > todayKey).slice(0, 3);
      const targetDates = [...new Set([...pastDates, ...nextDates])];

      await Promise.all(targetDates.map(async dStr => {
        try {
          const ymd = dStr.replace(/-/g, '');
          const r = await fetchWithTimeout(`https://site.api.espn.com/apis/site/v2/sports/soccer/${def.espn}/scoreboard?dates=${ymd}`, 8000);
          if (r.ok) {
            const j = await r.json();
            ingestEvents(j.events);
          }
        } catch {}
      }));
    }

    const allMatches = Array.from(eventMap.values());
    const live = allMatches.filter(m => m.state === 'in').sort((a, b) => a.isoDate.localeCompare(b.isoDate));
    const results = allMatches.filter(m => m.state === 'post').sort((a, b) => b.isoDate.localeCompare(a.isoDate)).slice(0, 10);
    const upcoming = allMatches.filter(m => m.state === 'pre').sort((a, b) => a.isoDate.localeCompare(b.isoDate)).slice(0, 10);

    return {
      ...def,
      badge: `${def.badge} (${standings.length || 20} Clubs)`,
      standings: standings.slice(0, 20),
      live,
      results,
      upcoming
    };
  } catch {
    return null;
  }
}

async function fetchUfcEvents() {
  try {
    const now = new Date();
    const start = new Date(now.getTime() - 45 * 86400000);
    const end = new Date(now.getTime() + 90 * 86400000);
    const fmt = d => d.toISOString().slice(0, 10).replace(/-/g, '');
    const url = `https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard?dates=${fmt(start)}-${fmt(end)}`;
    const res = await fetchWithTimeout(url, 10000);
    if (!res.ok) return { upcoming: [], results: [] };
    const data = await res.json();

    const upcoming = [];
    const results = [];

    for (const ev of (data.events || [])) {
      const comps = ev.competitions || [];
      if (!comps.length) continue;
      const main = comps[comps.length - 1];
      const fighters = main.competitors || [];
      if (fighters.length < 2) continue;

      const fA = fighters[0];
      const fB = fighters[1];
      const athA = fA.athlete || {};
      const athB = fB.athlete || {};
      const nameA = athA.displayName || 'TBA';
      const nameB = athB.displayName || 'TBA';
      const idA = fA.id || athA.id || '';
      const idB = fB.id || athB.id || '';
      const st = main.status || ev.status || {};
      const evSt = ev.status || {};
      const isPost = st.type?.state === 'post' || st.type?.completed === true ||
        evSt.type?.state === 'post' || evSt.type?.completed === true;
      const isLive = !isPost && (st.type?.state === 'in' || evSt.type?.state === 'in');
      const stateStr = isPost ? 'post' : (isLive ? 'in' : 'pre');
      const venue = main.venue?.fullName || ev.venues?.[0]?.fullName || 'Venue TBA';
      const city = main.venue?.address?.city || ev.venues?.[0]?.address?.city || '';
      const country = main.venue?.address?.country || ev.venues?.[0]?.address?.country || '';
      const fullVenue = [venue, city, country].filter(Boolean).join(', ');
      const division = main.type?.abbreviation || 'Main Event';
      const isTitle = /championship|title|bmf/i.test(`${ev.name} ${division}`) ||
        (main.notes || []).some(n => /title|championship/i.test(n.headline || ''));

      const baseObj = {
        id: `ufc-${ev.id}`,
        org: 'ufc',
        isoDate: ev.date,
        event: ev.name || ev.shortName || 'UFC Event',
        venue: fullVenue,
        fighterA: nameA,
        fighterB: nameB,
        fighterAImg: idA ? `https://a.espncdn.com/i/headshots/mma/players/full/${idA}.png` : '',
        fighterBImg: idB ? `https://a.espncdn.com/i/headshots/mma/players/full/${idB}.png` : '',
        fighterAFlag: athA.flag?.href || '',
        fighterBFlag: athB.flag?.href || '',
        fighterARecord: fA.records?.[0]?.summary || '',
        fighterBRecord: fB.records?.[0]?.summary || '',
        division: /main event/i.test(division) ? division : `${division} Main Event`,
        isTitle,
        state: stateStr,
        liveClock: stateStr === 'in' ? `Rd ${st.period || 1} • ${st.displayClock || 'LIVE'}` : '',
        source: 'ESPN / UFC',
        url: ev.links?.[0]?.href || 'https://www.ufc.com/events'
      };

      if (stateStr === 'post') {
        const winnerObj = fA.winner ? nameA : fB.winner ? nameB : 'Draw / NC';
        const detText = [
          ...(main.details || []).map(d => d.type?.text || ''),
          st.type?.detail || '',
          st.type?.description || '',
          evSt.type?.detail || ''
        ].join(' ');
        let methodType = 'Decision';
        if (/kotko|\bko\b|\btko\b|knockout/i.test(detText)) methodType = 'KO / TKO';
        else if (/sub/i.test(detText)) methodType = 'Submission';
        else if (/split/i.test(detText)) methodType = 'Split Decision';
        else if (/majority/i.test(detText)) methodType = 'Majority Decision';
        else if (/unanimous/i.test(detText)) methodType = 'Unanimous Decision';
        else if (/draw/i.test(detText)) methodType = 'Draw';
        const roundStr = st.period ? `Rd ${st.period}${st.displayClock ? ` (${st.displayClock})` : ''}` : '';
        results.push({
          ...baseObj,
          winner: winnerObj,
          method: [methodType, roundStr].filter(Boolean).join(' • ')
        });
      } else {
        upcoming.push(baseObj);
      }
    }

    upcoming.sort((a, b) => a.isoDate.localeCompare(b.isoDate));
    results.sort((a, b) => b.isoDate.localeCompare(a.isoDate));
    return { upcoming, results };
  } catch {
    return { upcoming: [], results: [] };
  }
}

function detectCombatOrg(title = '', defaultOrg = 'ufc') {
  const t = title.toLowerCase();
  const isBoxing = /\b(boxing|heavyweight title|cruiserweight|light heavyweight|fury|joshua|bivol|callum smith|benavidez|cieslak|wilder|bakole|usyk|canelo|dubois|joseph parker|tszyu|inoue|wba|wbc|wbo|ibf|ring magazine)\b/i.test(t);
  const isUfc = /\b(ufc|mma|octagon|dana white|bellator|pfl|oliveira|lopes|adesanya|kopylov|pereira|pavlovich)\b/i.test(t);
  if (isBoxing && !isUfc) return 'boxing';
  if (isUfc && !isBoxing) return 'ufc';
  return defaultOrg;
}

function surnameOf(name = '') {
  const clean = name.replace(/"[^"]+"\s*/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const parts = clean.split(/\s+/);
  return (parts[parts.length - 1] || clean).toLowerCase();
}

function parseBoxingHeadlineResult(ev, articles = []) {
  const lastA = surnameOf(ev.fighterA);
  const lastB = surnameOf(ev.fighterB);
  const evTime = Date.parse(ev.isoDate);
  const winVerbs = '(?:defeats|def\\.?|beats|stops|knocks out|kos|tkos|upsets|retains(?:\\s+\\w+){0,3}\\s+(?:against|over|vs\\.?)|outpoints|decisions|edges|dominates|demolishes|dismantles|halts|finishes|tops)';
  const passiveVerbs = '(?:knocked out by|stopped by|beaten by|defeated by|loses to|upset by|falls to)';

  for (const art of articles) {
    const pubMs = Date.parse(art.publishedAt || '');
    if (!isNaN(evTime) && !isNaN(pubMs) && pubMs < evTime - 6 * 3600000) continue;
    const text = `${art.title || ''} ${art.summary || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const low = text.toLowerCase();
    if (!low.includes(lastA) || !low.includes(lastB)) continue;
    if (/\b(prediction|predictions|preview|odds|how to watch|weigh-in|face-off|live blog|live updates|round-by-round)\b/i.test(art.title || '') &&
        !new RegExp(winVerbs, 'i').test(art.title || '')) continue;

    let winner = null;
    if (new RegExp(`\\b${lastA}\\b[^.!?;]{0,55}\\b${winVerbs}\\b[^.!?;]{0,55}\\b${lastB}\\b`, 'i').test(text) ||
        new RegExp(`\\b${lastB}\\b[^.!?;]{0,45}\\b${passiveVerbs}\\b[^.!?;]{0,45}\\b${lastA}\\b`, 'i').test(text)) {
      winner = ev.fighterA;
    } else if (new RegExp(`\\b${lastB}\\b[^.!?;]{0,55}\\b${winVerbs}\\b[^.!?;]{0,55}\\b${lastA}\\b`, 'i').test(text) ||
        new RegExp(`\\b${lastA}\\b[^.!?;]{0,45}\\b${passiveVerbs}\\b[^.!?;]{0,45}\\b${lastB}\\b`, 'i').test(text)) {
      winner = ev.fighterB;
    } else if (/\b(draw|split draw|majority draw)\b/i.test(art.title || '')) {
      winner = 'Draw';
    }
    if (!winner) continue;

    let method = 'Result Confirmed';
    if (/\b(tko|technical knockout|stops|stopped|halts|corner stoppage)\b/i.test(text)) method = 'KO / TKO';
    else if (/\b(ko|knockout|knocks out|knocked out)\b/i.test(text)) method = 'KO';
    else if (/\bunanimous decision\b/i.test(text)) method = 'Unanimous Decision';
    else if (/\bmajority decision\b/i.test(text)) method = 'Majority Decision';
    else if (/\bsplit decision\b/i.test(text)) method = 'Split Decision';
    else if (/\b(decision|points|outpoints)\b/i.test(text)) method = 'Decision';
    else if (winner === 'Draw') method = 'Draw';

    const rdM = text.match(/\b(?:round|rd\.?)\s*(\d{1,2})\b/i);
    if (rdM && !method.includes('Rd')) method += ` • Rd ${rdM[1]}`;

    return {
      winner,
      method,
      source: art.source || ev.source,
      url: art.url || ev.url
    };
  }
  return null;
}

function resolveBoxingEvents(articles = []) {
  const nowMs = Date.now();
  const upcoming = [];
  const results = [...BOXING_VERIFIED_RESULTS];

  for (const ev of BOXING_WATCHLIST_UPCOMING) {
    const evMs = Date.parse(ev.isoDate);
    const detected = (!isNaN(evMs) && nowMs >= evMs - 3600000) ? parseBoxingHeadlineResult(ev, articles) : null;
    if (detected) {
      results.push({
        id: ev.id,
        org: 'boxing',
        isoDate: ev.isoDate,
        event: ev.event,
        sydneyDate: `${ev.sydneyDayLabel} (Sydney ${getSydneyTzLabel(new Date(evMs))})`,
        localDate: ev.localTime || ev.venue,
        fighterA: ev.fighterA,
        fighterB: ev.fighterB,
        fighterARecord: ev.fighterARecord || '',
        fighterBRecord: ev.fighterBRecord || '',
        winner: detected.winner,
        division: ev.division,
        isTitle: ev.isTitle,
        method: detected.method,
        source: detected.source,
        url: detected.url
      });
    } else if (!isNaN(evMs) && nowMs >= evMs + 6 * 3600000) {
      // Bout finished (>6h past scheduled start) — move out of Upcoming so it never goes stale
      results.push({
        id: ev.id,
        org: 'boxing',
        isoDate: ev.isoDate,
        event: ev.event,
        sydneyDate: `${ev.sydneyDayLabel} (Sydney ${getSydneyTzLabel(new Date(evMs))})`,
        localDate: ev.localTime || ev.venue,
        fighterA: ev.fighterA,
        fighterB: ev.fighterB,
        fighterARecord: ev.fighterARecord || '',
        fighterBRecord: ev.fighterBRecord || '',
        winner: 'Result Pending',
        division: ev.division,
        isTitle: ev.isTitle,
        method: 'Bout Completed — See Live Fight Wire',
        source: ev.source,
        url: ev.url
      });
    } else {
      const isLive = !isNaN(evMs) && nowMs >= evMs - 30 * 60000 && nowMs < evMs + 6 * 3600000;
      upcoming.push({
        ...ev,
        state: isLive ? 'in' : 'pre',
        liveClock: isLive ? 'FIGHT NIGHT LIVE' : ''
      });
    }
  }

  upcoming.sort((a, b) => (a.isoDate || '').localeCompare(b.isoDate || ''));
  results.sort((a, b) => (b.isoDate || '').localeCompare(a.isoDate || ''));
  return { upcoming, results };
}

async function fetchCombatPhotoWire() {
  const items = [];
  const allBoxingArticles = [];
  // 1. ESPN UFC News JSON (rich 16:9 action photography)
  try {
    const res = await fetchWithTimeout('https://site.api.espn.com/apis/site/v2/sports/mma/ufc/news?limit=6', 8000);
    if (res.ok) {
      const data = await res.json();
      for (const a of (data.articles || [])) {
        const img = a.images?.[0]?.url || '';
        if (a.headline && img) {
          items.push({
            id: `wire-ufc-${a.dataSourceIdentifier || items.length}`,
            org: detectCombatOrg(a.headline, 'ufc'),
            source: 'ESPN MMA',
            title: a.headline,
            url: a.links?.web?.href || 'https://www.espn.com/mma/',
            image: img,
            publishedAt: a.published || new Date().toISOString()
          });
        }
      }
    }
  } catch {}

  // 2. ESPN Boxing, Sky Sports Boxing, Bad Left Hook & MMA Fighting RSS
  const wireFeeds = [
    { org: 'boxing', source: 'ESPN Boxing', rss: 'https://www.espn.com/espn/rss/boxing/news', limit: 12 },
    { org: 'boxing', source: 'Sky Sports Boxing', rss: 'https://www.skysports.com/rss/12183', limit: 10 },
    { org: 'boxing', source: 'Bad Left Hook', rss: 'https://www.badlefthook.com/rss/current.xml', limit: 10 },
    { org: 'ufc', source: 'MMA Fighting', rss: 'https://www.mmafighting.com/rss/current.xml', limit: 6 }
  ];

  await Promise.all(wireFeeds.map(async f => {
    try {
      const res = await fetchWithTimeout(f.rss, 8000);
      if (!res.ok) return;
      const xml = await res.text();
      const parsed = parseFeedItems(xml, `wire-${f.org}`, f.limit || 6);
      let wireCount = 0;
      for (const st of parsed) {
        const org = detectCombatOrg(st.title, f.org);
        if (org === 'boxing') {
          allBoxingArticles.push({ ...st, source: f.source, org: 'boxing' });
        }
        if (st.image && wireCount < 4) {
          items.push({
            id: `${st.id}-${f.source.replace(/\s+/g, '').toLowerCase()}`,
            org,
            source: f.source,
            title: st.title,
            url: st.url,
            image: st.image,
            publishedAt: st.publishedAt
          });
          wireCount++;
        }
      }
    } catch {}
  }));

  items.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  allBoxingArticles.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  return { photoWire: items.slice(0, 12), boxingArticles: allBoxingArticles };
}

async function fetchFighterPortraits() {
  const portraits = {};
  await Promise.all(BOXING_WIKI_FIGHTERS.map(async name => {
    try {
      const slug = encodeURIComponent(name.replace(/\s+/g, '_'));
      const res = await fetchWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, 6000);
      if (!res.ok) return;
      const data = await res.json();
      if (data.thumbnail?.source) {
        portraits[name] = data.thumbnail.source;
      }
    } catch {}
  }));
  return portraits;
}

const WMO_LABELS = {
  0: ['Clear Sky', 'sun'], 1: ['Mostly Clear', 'sun'], 2: ['Partly Cloudy', 'cloud-sun'], 3: ['Overcast', 'cloud'],
  45: ['Fog', 'cloud-fog'], 48: ['Rime Fog', 'cloud-fog'],
  51: ['Light Drizzle', 'cloud-drizzle'], 53: ['Drizzle', 'cloud-drizzle'], 55: ['Heavy Drizzle', 'cloud-drizzle'],
  61: ['Light Rain', 'cloud-rain'], 63: ['Moderate Rain', 'cloud-rain'], 65: ['Heavy Rain', 'cloud-rain'],
  80: ['Showers', 'cloud-rain'], 81: ['Heavy Showers', 'cloud-rain'], 82: ['Violent Showers', 'cloud-lightning'],
  95: ['Thunderstorm', 'cloud-lightning'], 96: ['Storm + Hail', 'cloud-lightning'], 99: ['Severe Storm', 'cloud-lightning']
};

async function fetchAustralWeather() {
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=-33.9268&longitude=150.8083' +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max' +
      '&timezone=Australia%2FSydney&forecast_days=5';
    const res = await fetchWithTimeout(url, 8000);
    if (!res.ok) return null;
    const data = await res.json();
    const daily = data.daily || {};
    const forecast = (daily.time || []).map((t, i) => {
      const d = new Date(t + 'T12:00:00+11:00');
      const dayLabel = i === 0 ? 'Today' : new Intl.DateTimeFormat('en-AU', {
        timeZone: 'Australia/Sydney', weekday: 'short', day: 'numeric', month: 'short'
      }).format(d);
      const code = daily.weather_code?.[i] ?? 2;
      const [cond, icon] = WMO_LABELS[code] || ['Partly Cloudy', 'cloud-sun'];
      const rainNum = Math.round(daily.precipitation_probability_max?.[i] ?? 0);
      return {
        day: dayLabel,
        minC: Math.round(daily.temperature_2m_min?.[i] ?? 16),
        maxC: Math.round(daily.temperature_2m_max?.[i] ?? 26),
        rain: `${rainNum}%`,
        rainNum,
        uv: String(Math.round(daily.uv_index_max?.[i] ?? 8)),
        cond,
        icon
      };
    });
    const curCode = data.current?.weather_code ?? 2;
    const [curCond] = WMO_LABELS[curCode] || ['Partly Cloudy', 'cloud-sun'];
    return {
      tempC: data.current?.temperature_2m,
      feelsC: data.current?.apparent_temperature,
      humidity: data.current?.relative_humidity_2m,
      windKmh: data.current?.wind_speed_10m,
      condition: curCond,
      obsMinC: forecast[0]?.minC,
      obsMaxC: forecast[0]?.maxC,
      forecastMaxC: forecast[0]?.maxC,
      forecast
    };
  } catch {
    return null;
  }
}

async function main() {
  const [au, world, vn, sport, weather, ufc, combatWireData, fighterPortraits, footballList] = await Promise.all([
    fetchNewsCategory('au'),
    fetchNewsCategory('world'),
    fetchNewsCategory('vn'),
    fetchNewsCategory('sport'),
    fetchAustralWeather(),
    fetchUfcEvents(),
    fetchCombatPhotoWire(),
    fetchFighterPortraits(),
    Promise.all(FOOTBALL_LEAGUE_DEFS.map(fetchFootballLeague))
  ]);

  const boxing = resolveBoxingEvents(combatWireData.boxingArticles || []);
  const now = new Date();
  const updatedAtIso = now.toISOString();
  const updatedAtAedt = formatSydneyDate(now);

  const payload = {
    updatedAtIso,
    updatedAtAedt,
    weather,
    news: { au, world, vn, sport },
    football: footballList.filter(Boolean),
    combat: {
      ufcUpcoming: ufc.upcoming,
      ufcResults: ufc.results,
      boxingUpcoming: boxing.upcoming,
      boxingResults: boxing.results,
      photoWire: combatWireData.photoWire || [],
      fighterPortraits
    }
  };

  await fs.mkdir('./data', { recursive: true });
  await fs.writeFile('./data/live-feed.json', JSON.stringify(payload, null, 2), 'utf-8');
  console.log('Updated ./data/live-feed.json at', updatedAtAedt);
}

main();
