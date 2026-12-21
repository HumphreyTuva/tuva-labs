import { OWNER } from './config';
const H = { Accept: 'application/vnd.github+json', 'User-Agent': 'tuva-portfolio', ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) };
// Screenshot lookup order: these files in the repo, then the first image in the README, then a screenshot of the live site.
const IMG = ['preview.png', 'screenshot.png', 'preview.jpg', 'screenshot.jpg', 'preview.webp', 'docs/preview.png', 'docs/screenshot.png', 'assets/preview.png', 'assets/screenshot.png', 'public/preview.png', 'screenshots/home.png'];
const STATUS = { production: 'In production', live: 'Live', 'in-development': 'In active development', completed: 'Completed' };
const raw = (r, b, p) => `https://raw.githubusercontent.com/${OWNER}/${r}/${b}/${p}`;
const exists = async (u) => {
  try {
    return (await fetch(u, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(5000) })).ok;
  } catch {
    return false;
  }
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const title = (n) => n.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const normalizeUrl = (url) => {
  const value = (url || '').trim();
  if (!value || /\s/.test(value)) return null;
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
};
const dedupeLanguages = (list) => {
  const seen = new Set();
  return list.filter((item) => {
    if (!item) return false;
    const key = item.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

async function findImage(r, b, live, isPrivate = false) {
  if (!isPrivate) {
    const hits = await Promise.all(IMG.map((p) => exists(raw(r, b, p))));
    const i = hits.indexOf(true);
    if (i >= 0) return raw(r, b, IMG[i]);
    try {
      const res = await fetch(raw(r, b, 'README.md'), { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const t = await res.text();
        const found = [...t.matchAll(/!\[[^\]]*\]\(([^)\s]+)|<img[^>]+src=["']([^"']+)/g)]
          .map((x) => x[1] || x[2])
          .find((url) => !/shields\.io|badge|\.svg(\?|$)|^(data:|#|mailto:)/i.test(url));
        if (found) return /^https?:\/\//i.test(found) ? found : raw(r, b, found.replace(/^\.?\//, ''));
      }
    } catch {}
  }
  if (!live) return null;
  // Live sites may render their shell before async API data is ready. Ask the
  // screenshot service to wait after its page-load event before capturing.
  // Thum.io's wait modifier requires a plan that supports delayed captures.
  const wait = Math.max(0, Math.min(30, Number.parseInt(process.env.SCREENSHOT_WAIT_SECONDS || '30', 10) || 0));
  return `https://image.thum.io/get/maxAge/1/wait/${wait}/width/1200/crop/750/${live}`;
}

export async function portfolioRepos(topic = 'portfolio') {
  // /users/{username}/repos only returns public repositories. Use the
  // authenticated user's endpoint when a token is configured so authorized
  // private repositories are included in the same sync.
  const base = process.env.GITHUB_TOKEN
    ? 'https://api.github.com/user/repos?per_page=100&sort=pushed&affiliation=owner'
    : `https://api.github.com/users/${OWNER}/repos?per_page=100&sort=pushed`;
  const repos = [];
  for (let page = 1; ; page += 1) {
    const separator = base.includes('?') ? '&' : '?';
    const res = await fetch(`${base}${separator}page=${page}`, { headers: H, cache: 'no-store' });
    if (!res.ok) throw new Error('GitHub API ' + res.status);
    const batch = await res.json();
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos.filter((r) => {
    const topics = r.topics || [];
    const personalOnly = topics.includes('personal-portfolio');
    return r.owner?.login?.toLowerCase() === OWNER.toLowerCase() && !r.fork && !r.archived && topics.includes(topic)
      && (topic === 'personal-portfolio' || !personalOnly);
  });
}

export async function toProject(r) {
  const t = r.topics || [];
  const skip = ['portfolio', 'personal-portfolio', 'featured', ...Object.keys(STATUS)];
  const liveUrl = normalizeUrl(r.homepage);
  return {
    slug: r.name.toLowerCase(), title: title(r.name), description: r.description || '',
    languages: dedupeLanguages([r.language, ...t.filter((x) => !skip.includes(x)).map(cap)]),
    status: STATUS[t.find((x) => STATUS[x])] || null,
    live_url: liveUrl, repo_url: r.private ? null : r.html_url,
    image_url: await findImage(r.name, r.default_branch, liveUrl, Boolean(r.private)),
    pushed_at: r.pushed_at, featured: t.includes('featured'),
  };
}
