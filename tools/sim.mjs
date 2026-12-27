import { Game, YEARS } from '../js/engine.js'; import { JOBS, DEALS } from '../js/data.js';
const bots = {
  随便买: { deal: (g, c, t) => g.rnd() < 0.5, frac: .5, loan: 1, life: 'rand', fund: 0 },
  看宣传买: { deal: (g, c, t) => t.claim > .08 || c.id === 'coin' || c.id === 'evhot', frac: .7, loan: 1, life: 'bad', fund: 0 },
  只买指数: { deal: () => false, life: 'ok', fund: .9 },
  会判断: { deal: (g, c, t) => { const G = g.grade(c); ['zhang', 'gu', 'fan'].forEach(k => g.ask(c, k)); return G === 'good' || (G === 'ok' && g.s.punches < 4 && t.real > .07); }, frac: .7, loan: 1, life: 'good', fund: .5 },
  完美: { deal: (g, c, t) => { const G = g.grade(c); ['zhang', 'gu'].forEach(k => g.ask(c, k)); return G === 'good' || (G === 'ok' && g.s.punches < 6 && t.real > .06); }, frac: .9, loan: 1, life: 'good', fund: .8 },
};
const N = +process.argv[2] || 600; let bad = 0;
for (const [name, b] of Object.entries(bots)) for (const J of JOBS) {
  let free = 0, fy = 0, W = [], beat = 0, bank = 0, cards = 0, deals = 0, good = 0;
  for (let i = 0; i < N; i++) {
    const g = new Game(J.id, 'sea', i * 7919 + 13);
    while (true) {
      const o = g.nextYear(); if (o.over) break; const s = g.s;
      for (const c of g.queue) { cards++;
        if (c.type === 'life') { const os = g.lifeOpts(c).filter(o => !o.off); let p = os.find(o => o.j === b.life) || os.find(o => o.j === 'ok') || os[0]; if (b.life === 'rand') p = os[Math.floor(g.rnd() * os.length)]; g.choose(c, p.i); }
        else { deals++; if (g.grade(c) === 'good') good++; const t = g.terms(c); if (b.deal(g, c, t)) { const l = b.loan && t.loan > 0 && t.d.cls !== 'toxic' && t.real > (t.d.rate || 0); const need = t.flex ? 0 : l ? t.down : t.price; if (need > s.cash) g.sellFund((need - s.cash) + 1); if (need <= s.cash) g.buy(c, { frac: b.frac, loan: l }); else g.pass(c); } else g.pass(c); } }
      if (b.fund) { const a = (s.cash - s.expense * .5) * b.fund; if (a > 0) g.buyFund(a); }
      for (const k of ['cash', 'fund', 'expense', 'F']) if (!Number.isFinite(s[k]) || s[k] < -1e-6) { bad++; }
      if (i % 50 === 0) { const h = Game.load(g.save()); if (Math.abs(h.worth() - g.worth()) > 1e-9 || h.rnd() !== g.rnd()) bad++; }
    }
    const r = g.report(); if (r.free) { free++; fy += r.free; } W.push(r.W); if (r.W > r.sis) beat++; bank += r.bankrupt > 0;
  }
  W.sort((a, b) => a - b); console.log(name.padEnd(6, '　'), J.n.padEnd(5, '　'), '自由', (free / N * 100).toFixed(0).padStart(3) + '%', '平均第', (fy / (free || 1)).toFixed(1), '年 | 净值中位', W[N >> 1].toFixed(0).padStart(4), '| 赢林姐', (beat / N * 100).toFixed(0) + '%', '| 破产', (bank / N * 100).toFixed(0) + '%', '| 卡/局', (cards / N).toFixed(1), '生意', (deals / N).toFixed(1), '好', (good / N).toFixed(1));
}
console.log('异常', bad); if (bad) process.exit(1);
