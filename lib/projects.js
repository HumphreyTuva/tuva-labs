import { anon, hasDb } from './supabase';
import { SEED } from './seed';
export async function getProjects() {
  if (hasDb) {
    try {
      const { data, error } = await anon().from('projects').select('*')
        .order('featured', { ascending: false }).order('sort', { ascending: true }).order('pushed_at', { ascending: false });
      if (!error && data?.length) return data;
    } catch {}
  }
  return SEED;
}
export async function getProject(slug) { return (await getProjects()).find((p) => p.slug === slug); }
