import { getProjects } from './projects';

// Keep Humphrey's portfolio aligned with the TUVA LABS project feed.
export async function getPersonalProjects() {
  return getProjects();
}
