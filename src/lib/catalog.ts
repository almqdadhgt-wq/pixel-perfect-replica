import hero from '@/assets/hero.asset.json';
import racing from '@/assets/racing.asset.json';
import fantasy from '@/assets/fantasy.asset.json';
import pixel from '@/assets/pixel.asset.json';
export const art = { hero: hero.url, racing: racing.url, fantasy: fantasy.url, pixel: pixel.url };
export type Project = { id: string; title: string; developer: string; type: 'game' | 'app' | 'project'; category: string; image: string; rating: number; downloads: number; tags: string[]; description: string; date: string; color: string };
export const projects: Project[] = [
 { id:'echoes-of-aether', title:'Echoes of Aether', developer:'Aether Studios', type:'game', category:'Adventure', image:art.hero, rating:4.9, downloads:24800, tags:['Adventure','RPG','Browser'], description:'Step beyond the known. Explore a breathtaking fractured world, uncover the secrets of an ancient civilization, and find your own path through the Aether.', date:'2026-12-20', color:'violet' },
 { id:'neon-drift', title:'Neon Drift', developer:'PixelForge', type:'game', category:'Racing', image:art.racing, rating:4.8, downloads:18200, tags:['Racing','Arcade','Browser'], description:'Own the midnight streets. Master precision drifting through a neon-drenched city in this high-speed arcade racer.', date:'2026-12-22', color:'cyan' },
 { id:'verdant-realms', title:'Verdant Realms', developer:'Wildlight Games', type:'game', category:'RPG', image:art.fantasy, rating:4.9, downloads:15600, tags:['RPG','Adventure','Browser'], description:'A quiet journey into an extraordinary world of floating islands, forgotten kingdoms, and unexpected friendships.', date:'2026-12-18', color:'green' },
 { id:'orbital-shift', title:'Orbital Shift', developer:'Nova Interactive', type:'game', category:'Strategy', image:art.pixel, rating:4.7, downloads:12100, tags:['Strategy','Pixel art','Browser'], description:'Find your way home. Solve intricate puzzles and bring an abandoned orbital station back to life.', date:'2026-12-23', color:'orange' },
 { id:'aether-quest', title:'Aether Quest', developer:'Aether Studios', type:'game', category:'Action', image:art.hero, rating:4.6, downloads:9600, tags:['Action','RPG','Browser'], description:'Discover new stories in the Aether universe with a challenging combat adventure.', date:'2026-12-15', color:'violet' },
 { id:'pixel-frontier', title:'Pixel Frontier', developer:'Nova Interactive', type:'game', category:'Puzzle', image:art.pixel, rating:4.8, downloads:8300, tags:['Puzzle','Casual','Browser'], description:'Build, explore and solve your way across the pixel frontier.', date:'2026-12-16', color:'orange' },
 { id:'flowspace', title:'Flowspace', developer:'Studio North', type:'app', category:'Productivity', image:'', rating:4.9, downloads:32000, tags:['Productivity','Web','Free'], description:'Your ideas, beautifully organized. A focused workspace for notes, tasks, and everyday creativity.', date:'2026-12-21', color:'violet' },
 { id:'codecraft', title:'CodeCraft', developer:'Dev Collective', type:'app', category:'Development', image:'', rating:4.8, downloads:26400, tags:['Development','Desktop','Free'], description:'A thoughtful coding workspace with powerful editing, project navigation and developer-friendly tools.', date:'2026-12-19', color:'cyan' },
 { id:'lumina', title:'Lumina', developer:'Lightbox Labs', type:'app', category:'Creativity', image:'', rating:4.7, downloads:19000, tags:['Creativity','Android','Free'], description:'Transform everyday photos into something extraordinary with an intuitive creative toolkit.', date:'2026-12-23', color:'orange' },
 { id:'nexus-kit', title:'Nexus UI Kit', developer:'Dev Collective', type:'project', category:'Developer tools', image:'', rating:4.9, downloads:7200, tags:['React','Open source','Web'], description:'An accessible, composable interface toolkit for building your next great idea.', date:'2026-12-24', color:'cyan' },
 { id:'open-orbit', title:'Open Orbit', developer:'Nova Interactive', type:'project', category:'Open source', image:art.pixel, rating:4.6, downloads:5100, tags:['TypeScript','Open source','Web'], description:'An open-source experiment in generative pixel worlds and interactive storytelling.', date:'2026-12-22', color:'orange' },
];
export const developers = [
 { name:'Aether Studios', username:'aether', initials:'AS', color:'violet', bio:'Building worlds worth getting lost in. Independent adventure game studio.', followers:'12.4K', projects:8 },
 { name:'PixelForge', username:'pixelforge', initials:'PF', color:'cyan', bio:'Small team. Big ideas. Crafting the next generation of arcade experiences.', followers:'8.2K', projects:6 },
 { name:'Wildlight Games', username:'wildlight', initials:'WG', color:'green', bio:'Stories, wonder, and a little bit of magic. Creators of Verdant Realms.', followers:'6.8K', projects:4 },
 { name:'Nova Interactive', username:'nova', initials:'NI', color:'orange', bio:'Experimental games and open tools from the edges of the universe.', followers:'5.6K', projects:7 },
 { name:'Dev Collective', username:'devcollective', initials:'DC', color:'cyan', bio:'Open tools for a more creative web.', followers:'4.1K', projects:5 },
 { name:'Studio North', username:'north', initials:'SN', color:'violet', bio:'Less friction, more flow. Thoughtful apps for everyday work.', followers:'3.2K', projects:3 },
];
export function filterProjects(items: Project[], query = '', category = 'All', type = 'all', sort = 'popular') {
 const q = query.trim().toLowerCase();
 return items.filter(p => (!q || `${p.title} ${p.developer} ${p.tags.join(' ')} ${p.description}`.toLowerCase().includes(q)) && (category === 'All' || p.category === category || p.tags.includes(category)) && (type === 'all' || p.type === type)).sort((a,b) => sort === 'newest' ? b.date.localeCompare(a.date) : sort === 'rating' ? b.rating-a.rating : b.downloads-a.downloads);
}
export function formatCount(value: number) { return value >= 1000 ? `${(value / 1000).toFixed(1)}K` : String(value); }
export function validatePublish(name: string, description: string, version: string, url: string) {
 if (name.trim().length < 3) return 'Project name must be at least 3 characters.';
 if (description.trim().length < 20) return 'Description must be at least 20 characters.';
 if (!/^\d+\.\d+\.\d+$/.test(version)) return 'Use a version such as 1.0.0.';
 if (url && !isSafeUrl(url)) return 'Use a valid HTTPS URL.';
 return '';
}
export function isSafeUrl(url: string) { try { const u = new URL(url); return u.protocol === 'https:' && !u.username && !u.password && u.hostname !== 'localhost' && !/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname); } catch { return false; } }
export function pageHead(title: string) { const description = `${title} on NEXORA. Discover independent games, innovative applications, and the developers behind them.`; return { meta:[{ title:`${title} — NEXORA` },{ name:'description', content:description },{ property:'og:title', content:`${title} — NEXORA` },{ property:'og:description',content:description },{ property:'og:type',content:'website' },{ name:'twitter:card',content:'summary_large_image' }] }; }
