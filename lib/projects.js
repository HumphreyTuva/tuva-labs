import { cache } from 'react';
import { anon, hasDb } from './supabase';
import { SEED } from './seed';

export const getProjects = cache(async function getProjects() {
  if (hasDb) {
    try {
      const { data, error } = await anon().from('projects').select('*')
        .order('featured', { ascending: false, nullsFirst: false })
        .order('sort', { ascending: true, nullsFirst: false })
        .order('pushed_at', { ascending: false, nullsFirst: false });
      if (error) {
        console.error('[getProjects] Supabase error:', error.message);
      } else if (data?.length) {
        return data;
      }
    } catch (err) {
      console.error('[getProjects] Supabase fetch failed:', err);
    }
  }
  return SEED;
});

export async function getProject(slug) { return (await getProjects()).find((p) => p.slug === slug); }
