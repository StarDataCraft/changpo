// 用不同手法的机器人滚几百局：手法好坏必须拉得开差距，否则就不算游戏
import { Run, YEAR, SPEED, radius } from '../js/roll/sim.js?v=6'; import { COURSES, JOBS } from '../js/roll/courses.js';
const N = +process.argv[2] || 200, rnd = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
const near = (r, k, a, b) => r.O.find(o => !o.done && k.includes(o.k) && o.x - r.x > a && o.x - r.x < b);
const B = {
  一直按着: { hold: () => 1, hop: .0, pick: 'say' },
  从来不按: { hold: () => 0, hop: .9, pick: null },
  乱按: { hold: (r, q) => q.w ?? 0, hop: .5, pick: 'rand', rand: 1 },
  刚学会: { hold: r => r.price(r.x - 30) < .95, hop: .72, pick: 'peek1' },
  熟练: { hold: r => { const p = r.price(r.x - 12), M = r.macro(r.x), pit = near(r, ['pit'], 0, 520), keep = Math.max(r.expense * .22, pit ? r.cost(pit) : 0); return r.C > keep && (M > 1.25 ? p < .9 : p < .88); }, hop: .9, pick: 'peek' },
  高手: { hold: r => { const p = r.price(r.x), M = r.macro(r.x), pit = near(r, ['pit'], 0, 560), keep = Math.max(r.expense * (M < .72 ? .2 : .3), pit ? r.cost(pit) : 0); return r.C > keep && p < (M < .75 ? .66 : .78); }, hop: .97, pick: 'best' },
  借钱冲: { hold: r => r.price(r.x) < 1, hop: .85, pick: 'peek1', loan: 1 },
};
function play(b, course, seed, job) {
  const r = new Run(course, seed, job), q = rnd(seed * 31 + 7), w = {}; let n = 0, acts = 0, ph = 0, tgt = null, will = 0;
  while (!r.over && n++ < 60000) {
    if (r.stop) { const s = r.stop, good = c => c.kind === 'cash' ? c.real + (c.g || 0) : c.kind === 'grow' ? c.grow * 6.5 : c.kind === 'guard' ? 9 : 0; let i = null; if (b.pick === 'say') i = s.cards.map((c, i) => [c.c.say, i]).sort((a, b) => b[0] - a[0])[0][1]; if (b.pick === 'rand') i = Math.floor(q() * s.cards.length); if (b.pick === 'peek' || b.pick === 'peek1') { const k = b.pick === 'peek' ? 2 : 1; for (let j = 0; j < k; j++) r.peek(Math.floor(q() * 3)); const a = s.cards.map((c, i) => [c.seen ? good(c.c) : c.c.say > 25 ? 3 : 7.5, i]).sort((a, b) => b[0] - a[0])[0]; i = a[0] > 5 ? a[1] : null; } if (b.pick === 'best') i = s.cards.map((c, i) => [good(c.c), i]).sort((a, b) => b[0] - a[0])[0][1]; r.choose(i); continue; }
    if (b.rand && n % 40 === 0) w.w = q() < .5; const want = ['tempt']; if (b.hop > .6) want.push('book', 'wish', 'moment', 'skill'); if (b.loan) want.push('loan'); const o = near(r, want, 0, 150 + radius(r.B) * .3); let hop = false; if (o && o !== tgt) { tgt = o; will = q() < b.hop; } const d = o ? o.x - r.x : 0; if (o && will && !r.hop && d / (1 + (o.v2 || 0) / SPEED) < 92) { hop = true; acts++; } const bad = near(r, ['loan'], 0, 130); void bad; const h = b.hold(r, w) && !hop; if (h !== ph) { acts++; ph = h; } r.step(h, hop); r.ev.length = 0;
  } return { r, acts };
}
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const c of COURSES) { console.log(`\n【${c.n}】${c.years} 年，约 ${Math.round(c.years * YEAR / SPEED)} 秒`); for (const [n, b] of Object.entries(B)) { const J = c.job || JOBS[0], a = Array.from({ length: N }, (_, i) => play(b, c, i + 1, J)); const g = c.goals.map(([, f]) => Math.round(a.filter(({ r }) => f(r.m, r)).length / N * 100)); const fr = a.filter(({ r }) => r.free); console.log(n.padEnd(5, '　'), '连对', med(a.map(({ r }) => r.m.best)), '日子', med(a.map(({ r }) => r.m.wish + r.m.lived.length)), '失业', (a.reduce((s, { r }) => s + r.m.off, 0) / a.length).toFixed(1), '净值', String(Math.round(med(a.map(({ r }) => r.worth())))).padStart(4), '三盏灯', g.map(x => String(x).padStart(3) + '%').join(' '), fr.length ? `自由 ${med(fr.map(({ r }) => r.free)).toFixed(1)}岁` : '', '赢林姐', Math.round(a.filter(({ r }) => r.worth() > r.sis.B + r.sis.C).length / N * 100) + '%', '每秒操作', (med(a.map(x => x.acts)) / (c.years * YEAR / SPEED)).toFixed(2)); } }
console.log('\n【长坡，各职业的高手】'); for (const J of JOBS) { const a = Array.from({ length: N }, (_, i) => play(B.高手, COURSES.at(-1), i + 1, J)), k = Array.from({ length: N }, (_, i) => play(B.熟练, COURSES.at(-1), i + 1, J)), f = a => a.filter(({ r }) => r.free); console.log(J.n.padEnd(5, '　'), '高手自由', Math.round(f(a).length / N * 100) + '%', (f(a).length ? med(f(a).map(({ r }) => r.free)) : 0).toFixed(1), '熟练', Math.round(f(k).length / N * 100) + '%', '林姐自由', Math.round(a.filter(({ r }) => r.sis.free).length / N * 100) + '%', '老周爆仓', (a.reduce((s, { r }) => s + r.zhou.busts, 0) / N).toFixed(1)); }
