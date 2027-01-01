// 后台线程：让“另一个你”去滚很多条坡
import { life } from './twin.js?v=5'; import { COURSES } from './courses.js?v=5';
let stopAt = -1; onmessage = e => { const d = e.data; if (d.stop) { stopAt = d.id; return; } run(d); };
async function run(d) { const c = COURSES.find(c => c.id === d.course) || COURSES.at(-1); let buf = [], t = performance.now(); for (const [h, s] of d.list) { if (stopAt >= d.id) return; buf.push([h, s, life(c, d.job, d.b, h, s)]); if (performance.now() - t > 60) { postMessage({ id: d.id, out: buf }); buf = []; await new Promise(r => setTimeout(r)); t = performance.now(); } } postMessage({ id: d.id, out: buf, done: 1 }); }
