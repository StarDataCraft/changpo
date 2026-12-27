// 财务回归：固定种子、固定决策，逐年记录全部数值并算指纹。美术改动后指纹必须不变。
import { createHash } from 'node:crypto'; import { writeFileSync } from 'node:fs';
const root = process.argv[2] || new URL('..', import.meta.url).pathname; const { Game } = await import(root + '/js/engine.js'); const { JOBS } = await import(root + '/js/data.js');
const out = []; for (const J of JOBS) for (let k = 0; k < 60; k++) {
  const g = new Game(J.id, 'sea', k * 104729 + 7); let q = k * 31 + 5; const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647;
  while (true) { const o = g.nextYear(); if (o.over) break;
    for (const c of g.queue) { if (c.type === 'life') { const os = g.lifeOpts(c).filter(o => !o.off); g.choose(c, os[Math.floor(rnd() * os.length)].i); }
      else { for (const a of ['zhang', 'gu', 'fan', 'he', 'ren']) if (rnd() < .4) g.ask(c, a); const t = g.terms(c), loan = !!t.loan && rnd() < .6, need = t.flex ? 0 : loan ? t.down : t.price; if (rnd() < .5 && need <= g.s.cash) g.buy(c, { frac: [.25, .5, .9][Math.floor(rnd() * 3)], loan }); else g.pass(c, rnd() < .4); } }
    if (rnd() < .5) g.buyFund(g.s.cash * .4); if (rnd() < .1) g.sellFund(g.fundValue() * .5); if (rnd() < .3) g.sidejob();
    out.push([J.id, k, g.s.year, g.s.cash, g.worth(), g.passive(), g.outgo(), g.s.energy, g.s.holds.length].map(x => typeof x === 'number' ? +x.toFixed(9) : x).join()); }
  const r = g.report(); out.push([r.W, r.sis, r.zhou, r.free, r.judge, r.dodged.length, r.missed.length].join()); }
const h = createHash('sha256').update(out.join('\n')).digest('hex'); console.log(out.length, '行', h); if (process.argv[3]) writeFileSync(process.argv[3], h);
