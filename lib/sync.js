import { admin } from './supabase';
import { portfolioRepos, toProject } from './github';

const LOCKED_KEYS = new Set(['slug', 'source', 'updated_at']);

// Pull every repo tagged "portfolio" into Supabase without overwriting manual fields.
export async function syncAll() {
  const db = admin();
  const repos = await portfolioRepos();

  const { data: existing, error: readError } = await db
    .from('projects')
    .select('slug,overrides,source');
  if (readError) throw new Error(readError.message);

  const rows = existing || [];
  const overridesBySlug = Object.fromEntries(
    rows.map((row) => [
      row.slug,
      Array.isArray(row.overrides) ? row.overrides : [],
    ])
  );

  // Finish GitHub lookups before writing, so a conversion error cannot leave a partial sync.
  const projects = [];
  for (const repo of repos) {
    const project = await toProject(repo);
    if (project?.slug) projects.push(project);
  }

  const slugs = [];
  const now = new Date().toISOString();
  for (const project of projects) {
    const row = { ...project };
    for (const key of overridesBySlug[project.slug] || []) {
      if (typeof key === 'string' && !LOCKED_KEYS.has(key)) delete row[key];
    }

    slugs.push(project.slug);
    const { error } = await db
      .from('projects')
      .upsert({ ...row, source: 'github', updated_at: now }, { onConflict: 'slug' });
    if (error) throw new Error(error.message);
  }

  let deleted = 0;
  if (slugs.length) {
    const keep = new Set(slugs);
    const stale = rows
      .filter((row) => row.source === 'github' && !keep.has(row.slug))
      .map((row) => row.slug);

    if (stale.length) {
      const { error: deleteError } = await db
        .from('projects')
        .delete()
        .eq('source', 'github')
        .in('slug', stale);
      if (deleteError) throw new Error(deleteError.message);
      deleted = stale.length;
    }
  }

  return { synced: slugs.length, deleted, slugs };
}
