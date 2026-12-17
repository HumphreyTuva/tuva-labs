// Projects presented on Humphrey's personal portfolio. Keep this list separate
// from TUVA LABS' client and company work in lib/seed.js / Supabase.
const github = 'https://github.com/HumphreyTuva/';

export const PERSONAL_PROJECTS = [
  {
    slug: '8tech-solutions',
    title: '8Tech Solutions',
    description: 'A student services platform bringing hostels, a marketplace and learning resources together.',
    languages: ['Django', 'PostgreSQL'],
    live_url: 'https://8techsolutions.netlify.app',
    repo_url: `${github}8-tech-solutions`,
  },
  {
    slug: 'pesaiq',
    title: 'PesaIQ',
    description: 'An Android app that reads M-Pesa SMS messages to track transactions and manage budgets.',
    languages: ['Kotlin', 'Android', 'Room'],
    repo_url: `${github}PesaIQ`,
  },
  {
    slug: 'hope-educators',
    title: 'Hope Educators',
    description: 'A school management and information platform built to support educators and school communities.',
    languages: ['Django', 'Python'],
    repo_url: `${github}hope-educators`,
  },
];
