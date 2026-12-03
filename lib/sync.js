import { admin } from './supabase';
import { portfolioRepos, toProject } from './github';
// Pulls every repo tagged "portfolio" into Supabase. Fields listed in a row's `overrides` column are never overwritten.
export async function syncAll() {
  const db = admin();
  const repos = await portfolioRepos();
  const { data: existing } = await db.from('projects').select('slug,overrides');
  const ov = Object.fromEntries((existing || []).map((e) => [e.slug, e.overrides || []]));
  const slugs = [];
  for (const r of repos) {
    const p = await toProject(r);
    (ov[p.slug] || []).forEach((k) => delete p[k]);
    slugs.push(p.slug);
    const { error } = await db.from('projects').upsert({ ...p, source: 'github', updated_at: new Date().toISOString() }, { onConflict: 'slug' });
    if (error) throw new Error(error.message);
  }
  if (slugs.length) await db.from('projects').delete().eq('source', 'github').not('slug', 'in', `(${slugs.join(',')})`);
  return { synced: slugs.length, slugs };
}
