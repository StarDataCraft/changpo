import { Game, YEARS, AGE0, PUNCHES, PE } from './engine.js';
import { DEALS, JOBS, DREAMS, QUESTIONS, MODELS, BIAS, QUARREL, SECTORS } from './data.js';
import { icon, mister, scene, moveBall, slopeY } from './art.js';

const $ = (q, r = document) => r.querySelector(q), app = $('#app'), dlg = $('#dlg');
const store = { get(k) { try { return localStorage.getItem('changpo.' + k); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem('changpo.' + k) : localStorage.setItem('changpo.' + k, v); } catch { /* 私密模式下不保存 */ } } };
const f = x => { const a = Math.abs(x); if (a < 0.05) return '0'; const s = a >= 100 ? String(Math.round(x)) : (Math.round(x * 10) / 10).toString(); return s.replace('-', '−'); };
const pct = x => (x * 100).toFixed(x < 0.1 && x > 0 ? 1 : 0).replace(/\.0$/, '') + '%';
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let G = null, U = null; // 游戏与界面状态
let codex = JSON.parse(store.get('codex') || '[]');

// —— 声音 ——
let ac; const mute = () => store.get('mute') === '1';
function snd(kind) {
  if (mute()) return; try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime;
    const tone = (fr, at, d, v = 0.12, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = fr; g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.001, t + at + d); o.connect(g).connect(ac.destination); o.start(t + at); o.stop(t + at + d); };
    const click = (at, d, hz) => { const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); fl.type = 'bandpass'; fl.frequency.value = hz; g.gain.value = 0.5; s.buffer = b; s.connect(fl).connect(g).connect(ac.destination); s.start(t + at); };
    if (kind === 'punch') { click(0.3, 0.05, 1800); click(0.36, 0.09, 420); navigator.vibrate?.([0, 300, 25]); }
    if (kind === 'ask') click(0, 0.05, 2600);
    if (kind === 'year') click(0, 0.35, 900);
    if (kind === 'free') [523, 659, 784, 1047].forEach((x, i) => tone(x, i * 0.13, 0.7));
    if (kind === 'bad') tone(150, 0, 0.35, 0.12, 'triangle');
  } catch { /* 没有声音也能玩 */ }
}
function toast(t) { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; (dlg.open ? dlg : document.body).append(d); setTimeout(() => d.remove(), 2600); }
function persist() { if (G && U && !G.s.over) store.set('run', JSON.stringify({ g: G.save(), u: U })); const m = G ? G.s.models.filter(x => !codex.includes(x)) : []; if (m.length) { codex = [...codex, ...m]; store.set('codex', JSON.stringify(codex)); } }

// —— 封面 ——
function cover() {
  G = null; U = null; const run = store.get('run'), note = store.get('note'); let at = '';
  if (run) { try { at = JSON.parse(JSON.parse(run).g).s.year; } catch { store.set('run', null); } }
  app.innerHTML = `<div class="cover"><div class="hill">${scene()}</div><div class="in"><h1>长坡</h1>
<p class="lead">从三十岁滚到五十岁，一局大约二十分钟。让资产带来的钱，超过你每年的开销。</p>
${note ? `<div class="keep">上一局的你留了一句话：<br>${esc(note)}</div>` : ''}
<div class="go">${at ? `<button class="btn yel" data-a="resume">接着玩（第 ${at} 年）</button><button class="btn alt" data-a="new">重新开一局</button>` : `<button class="btn" data-a="new">从坡顶出发</button>`}
<div class="links"><button class="link" data-a="how">怎么玩</button><button class="link" data-a="codex">模型册 ${codex.length}/${Object.keys(MODELS).length}</button><button class="link" data-a="quarrel">三个人在哪里吵架</button><button class="link" data-a="about">关于与出处</button></div></div></div></div>`;
  moveBall(app, 7, 60, null, true); scrollTo(0, 0);
}
let pickJob = null;
function setupJob() {
  app.innerHTML = `<div class="pick"><h1>三十岁，你是谁？</h1><p class="note">收入、开销、看得懂的行业都不一样。第一次玩，选老师或厨师比较顺手。</p>${JOBS.map(j => `<button class="job" data-a="job" data-v="${j.id}"><h3>${j.n}<span class="num">一年挣 ${j.salary} 万，花 ${f(j.expense)} 万</span></h3><p>${j.d}</p><p class="note">看得懂：${j.circle.join('、')}　手上有 ${j.cash} 万</p></button>`).join('')}</div>`; scrollTo(0, 0);
}
function setupDream() {
  app.innerHTML = `<div class="pick"><h1>你为什么想自由？</h1><p class="note">选一件一直想做、没钱也没空做的事。走出轮子以后，去做它。</p>${DREAMS.map(d => `<button class="job" data-a="dream" data-v="${d.id}"><h3>${d.n}<span class="num">约 ${d.cost} 万</span></h3></button>`).join('')}</div>`; scrollTo(0, 0);
}
function start(dream) { G = new Game(pickJob, dream); U = { phase: 'intro', i: 0 }; frame(); render(); }

// —— 主框架 ——
function frame() {
  app.innerHTML = `<div class="game"><div class="hill top">${scene()}</div><div class="stat" id="stat"></div>
<div class="tabs"><button data-a="ledger">账本</button><button data-a="market">市场先生</button><button data-a="codex">模型册</button></div>
<div class="cols"><main class="main" id="main" tabindex="-1"></main><aside class="side led" id="side" aria-label="账本"></aside></div></div>`;
}
function stat() {
  const s = G.s, p = Math.max(0, G.passive()), o = G.outgo(), y = Math.max(1, s.year);
  $('#stat').innerHTML = `<div class="yr">第 ${y} 年<small>${AGE0 + y - 1} 岁，共 ${YEARS} 年</small></div>
<div class="gate"><div class="bar" role="img" aria-label="资产收入占开销的 ${Math.round(p / o * 100)}%"><i style="width:${Math.min(100, p / o * 100)}%"></i></div><small class="num"><span>资产收入 ${f(p)}</span><span>开销 ${f(o)}</span></small></div>
<div class="cash num">${f(s.cash)} 万<small>现金</small></div>`;
  $('.hill.top').className = 'hill top m-' + (s.mood || 'calm'); $('#side').innerHTML = ledgerHTML(true);
  moveBall($('.hill.top'), s.year, G.worth(), s.freeYear, !U.moved); U.moved = 1;
}
function ticket(now) { const n = G.s.punches; return `<div class="ticket"><p><span>出手的机会</span><span class="num">还剩 ${PUNCHES - n} 次</span></p><div class="holes" role="img" aria-label="十个孔，已经打了 ${n} 个">${Array.from({ length: PUNCHES }, (_, i) => `<i class="${i < n ? 'x' : ''} ${now && i === n - 1 ? 'now' : ''}"></i>`).join('')}</div></div>`; }
const pips = () => `<span class="pips" aria-label="精力还剩 ${G.s.energy}">精力 ${Array.from({ length: Math.max(G.s.energyMax || 3, G.s.energy) }, (_, i) => `<i class="${i < G.s.energy ? 'on' : ''}"></i>`).join('')}</span>`;
const lens = L => `<div class="lens">${[['k', '看现金流', '清崎'], ['b', '看价值', '巴菲特'], ['m', '反过来看', '芒格']].map(([k, a, b]) => `<div><b>${a}<small>${b}</small></b><span>${L[k]}</span></div>`).join('')}</div>`;
const gotModels = ids => `<p class="got">模型册：${ids.map(i => `<button data-a="model" data-v="${i}">${MODELS[i].n}</button>`).join('')}</p>`;

function render(top = true) {
  if (!$('#main')) frame(); stat(); const m = $('#main');
  m.innerHTML = ({ intro, bill, free, card, out, end })[U.phase](); persist();
  if (top) { const st = $('.tabs').getBoundingClientRect().bottom + scrollY; if (scrollY > 0 || U.phase !== 'intro') scrollTo(0, Math.min(scrollY, Math.max(0, st - innerHeight * 0.32))); m.focus({ preventScroll: true }); }
}
function intro() {
  const j = JOBS.find(x => x.id === G.s.job), d = DREAMS.find(x => x.id === G.s.dream);
  return `<div class="card"><div class="body"><h2>出发之前</h2><p>你是${j.n}，一年能剩下 ${f(j.salary - j.expense)} 万。你想${d.n}。</p>
<ul class="rules"><li><b>先跑出轮子</b>工资停了就没有了，资产不会。等上面那条黄线填满，你就自由了。</li>
<li><b>一辈子只出手十次</b>买一门生意、一套房、一只股票，都要在票上打一个孔，打完就没有了。指数基金不用打孔，随时能在「市场先生」那里买。</li>
<li><b>精力比钱还紧</b>每年大约三点。多问一个问题，就多看清一分。手头太紧、欠债太多时，精力会变少。</li></ul>
<div style="margin-top:16px">${ticket()}</div><div class="acts"><button class="btn" data-a="next">开始第一年</button></div></div></div>`;
}
const MOOD = {
  mania: ['市场先生满面红光，报了一个高得离谱的价钱，还问你要不要再加一点。', '老周把头像换成了红色的箭头。他说工作已经没什么意思了。'],
  warm: ['市场先生心情很好，见谁都递烟。价钱比平时贵一些。', '老周说他借了点钱，“这种行情不借钱是傻子”。'],
  calm: ['市场先生报了一个平平常常的价钱，打了个哈欠。', null],
  cool: ['市场先生有点没精神，价钱给得比平时低。', '老周最近不怎么发朋友圈。'],
  panic: ['市场先生缩在椅子里发抖，什么价都肯卖，只求你把东西拿走。', '老周的电话打不通。他太太说，他三天没睡了。'],
};
function bill() {
  const o = U.o, b = o.bill, s = G.s; let rows = '';
  if (b) {
    const ins = [['工资', b.salary], ['生意和房租', b.flows], ['基金分红', b.div], ['银行利息', b.bank]].filter(x => x[1] > 0.05), outs = [['过日子', b.expense], ['买资产的贷款', b.li], ['别的利息', b.own], ['还车贷', b.car || 0], ['还信用卡', b.card || 0]].filter(x => x[1] > 0.05);
    const mx = Math.max(...[...ins, ...outs].map(x => x[1])), net = ins.reduce((a, x) => a + x[1], 0) - outs.reduce((a, x) => a + x[1], 0);
    const R = x => `<div class="row"><span>${x[0]}</span><i style="width:${x[1] / mx * 100}%"></i><span class="num">${f(x[1])}</span></div>`;
    rows = `<div class="bill num"><div class="in">${ins.map(R).join('')}</div><div class="outg">${outs.map(R).join('')}</div><p class="sum"><span>${net >= 0 ? '去年剩下' : '去年倒贴'}</span><span>${f(Math.abs(net))} 万</span></p></div>`;
  }
  const z = s.sis, sis = s.year % 4 === 1 && s.year > 1 ? `<p>林姐还是老样子：发了工资就买指数基金，然后去跳舞。她现在有 ${f(z.cash + z.fund * s.F)} 万，你有 ${f(G.worth())} 万。</p>` : '';
  const zh = MOOD[o.mood][1];
  return `<div class="card"><div class="body"><h2>${s.year === 1 ? '第一年' : `${AGE0 + s.year - 1} 岁`}</h2>${rows}
${o.news.length ? `<ul class="news">${o.news.map(n => `<li class="${n.tone}">${n.t}</li>`).join('')}</ul>` : ''}
<div class="quote">${mister(o.mood)}<p>${MOOD[o.mood][0]}<br><span class="note">指数市盈率 ${PE(s.r)} 倍，平常是 15 倍上下</span></p></div>
${zh || sis ? `<div class="folks">${zh ? `<p>${zh}</p>` : ''}${sis}</div>` : ''}
${o.energy.why.length ? `<p class="note" style="margin-top:12px">今年精力 ${o.energy.e} 点。${o.energy.why.map(w => `${w[1]} ${w[0]}`).join('，')}。</p>` : ''}
<div class="acts"><button class="btn" data-a="next">看看今年遇到什么</button></div></div></div>`;
}
function free() {
  const d = DREAMS.find(x => x.id === G.s.dream), c = G.dreamCost(), ok = G.s.cash >= c;
  return `<div class="card"><div class="band" style="background:var(--red)">${icon('life')}<span>第 ${G.s.year} 年，${AGE0 + G.s.year - 1} 岁</span></div><div class="body"><h2>你走出轮子了</h2><p>今年资产带来 ${f(G.passive())} 万，你一年花 ${f(G.outgo())} 万。从现在起，上不上班由你决定。</p>
<div class="acts"><button class="opt" data-a="stay">接着上班<small>工资照拿，雪球滚得更快</small></button><button class="opt" data-a="quit">辞掉工作<small>每年多两点精力，但不再有工资</small></button></div>
<p class="note" style="margin-top:14px">${d.n}，现在大约要 ${f(c)} 万。${ok ? '你付得起。' : '现金还不够，可以先攒一攒。'}随时可以在账本里去做这件事。</p></div></div>`;
}
const claimTxt = (t, c) => t.flex && !t.claim ? '<div><dt>他说一年派多少</dt><dd>不派息，只说会涨</dd></div>' : t.flex ? `<div><dt>每投 10 万，他说一年派</dt><dd class="num">${c.asked.zhang ? `<s>${f(t.claim * 10)} 万</s>${f(t.real * 10)} 万` : `${f(t.claim * 10)} 万`}</dd></div>`
  : `<div><dt>要价</dt><dd class="num">${f(t.price)} 万</dd></div><div><dt>${c.asked.zhang ? '一年真能落袋' : '他说一年收'}</dt><dd class="num">${c.asked.zhang ? `<s>${f(t.cflow)} 万</s>${f(t.flow)} 万` : `${f(t.cflow)} 万`}</dd></div><div><dt>合每年</dt><dd class="num">${c.asked.zhang ? `<s>${pct(t.claim)}</s>${pct(t.real)}` : pct(t.claim)}</dd></div>`;
function answer(c, k, t) {
  const d = t.d; if (k !== 'gu') { let em = ''; if (k === 'zhang') em = t.flex ? `每投 10 万，一年真能到手 ${f(t.real * 10)} 万。` : `${c.scale > 1 ? '合计' : ''}一年落袋 ${f(t.flow)} 万，是要价的 ${pct(t.real)}。`; return d.clue[k] + (em ? `<em class="num">${em}</em>` : ''); }
  const r = G.range(c); if (!r) return '你算了三遍，得出三个相差十倍的数。<em>算不出来，本身就是答案。</em>';
  const say = r[0] > 1 ? '最保守的算法也高过要价，有安全边际。' : r[1] < 1 ? '最乐观的算法也不值这个价。' : '要价落在你估的范围里，没有多少余地。';
  return (t.flex ? `市价 100 块的东西，你估它值 ${Math.round(r[0] * 100)} 到 ${Math.round(r[1] * 100)} 块。` : `你估它值 ${f(r[0] * t.price)} 到 ${f(r[1] * t.price)} 万，对方要 ${f(t.price)} 万。`) + `<em>${say}</em>${t.inC ? '' : '<span class="note">你不在这一行，只能估个大概。</span>'}`;
}
function card() {
  const c = G.queue[U.i], s = G.s;
  if (c.type === 'life') {
    const L = G.lifeCard(c), txt = typeof L.text === 'function' ? L.text(s) : L.text;
    return `<div class="card"><div class="band life">${icon('life')}<span>生活</span></div><div class="body"><h2>${L.n}</h2><p class="pitch">${txt}</p><div class="acts">${G.lifeOpts(c).map(o => `<button class="opt" data-a="choose" data-v="${o.i}" ${o.off ? 'disabled' : ''}>${o.t}${o.off ? '<small>现金不够</small>' : ''}</button>`).join('')}</div></div></div>`;
  }
  const t = G.terms(c), d = t.d;
  return `<div class="card"><div class="band">${icon(d.s)}<span>${d.s}</span><span class="r">${t.inC ? '你懂这一行' : '在你的能力圈外面'}</span></div><div class="body"><h2>${d.n}${c.scale > 1 ? `，${c.scale} ${d.unit}` : ''}</h2><p class="pitch">${d.pitch}</p>
${d.rush && !U.rushed ? '<div class="rush" id="rush">限时！马上截止！<i></i></div>' : d.rush ? '<div class="rush">时间到了。对方又发来消息：“名额帮你留到明天。”</div>' : ''}
<dl class="facts">${claimTxt(t, c)}${t.flex ? '<p class="flexnote">股票和理财可以自己决定投多少。</p>' : c.scale > 1 ? `<p class="flexnote">上面是 ${c.scale} ${d.unit}合计。下面的回答，说的是每一${d.unit}。</p>` : ''}</dl>
${t.inC ? `<div class="know"><b>行内人看得见的：</b>${d.insight}</div>` : ''}
<div class="asks"><h3>问清楚再说 ${pips()}</h3>${Object.entries(QUESTIONS).map(([k, q]) => c.asked[k] ? `<div class="ans ${U.last === k ? 'new' : ''}"><b>${q.n}</b>${answer(c, k, t)}</div>` : `<button class="ask" data-a="ask" data-v="${k}" ${s.energy < 1 ? 'disabled' : ''}>${q.n}<span>花 1 点精力</span></button>`).join('')}</div>
<div class="acts two"><button class="btn yel" data-a="buy">买，打一个孔</button><button class="btn alt" data-a="pass">不买</button><button class="btn alt" data-a="hard">太难了</button></div><p class="note" style="margin-top:9px">「太难了」会记进清单，以后学这一行更省力。</p></div></div>`;
}
function out() {
  const r = U.r, last = U.i >= G.queue.length - 1, next = `<div class="acts"><button class="btn" data-a="next">${last ? '收拾一下今年' : '接着往下走'}</button></div>`;
  if (r.type === 'life') { const L = G.lifeCard({ id: r.id }); return `<div class="card"><div class="band life">${icon('life')}<span>${L.n}</span></div><div class="body"><p class="picked">${L.opts[r.i].t}</p><p class="out">${r.txt}</p>${r.news?.length ? `<ul class="news">${r.news.map(n => `<li>${n.t}</li>`).join('')}</ul>` : ''}${lens(L.lens)}${gotModels(L.models)}${next}</div></div>`; }
  const d = DEALS.find(x => x.id === r.id);
  return `${r.type === 'buy' ? `<div style="margin-bottom:12px">${ticket(U.fresh)}</div>` : ''}<div class="card"><div class="band">${icon(d.s)}<span>${d.n}</span></div><div class="body"><p class="out">${r.txt}</p>${lens(d.lens)}${gotModels(d.models)}${next}</div></div>`;
}
function end() {
  const s = G.s, left = SECTORS.filter(x => !s.circle.includes(x)), idle = s.cash - s.expense * 0.5, side = s.base.salary * 0.045 * 1.03 ** s.year;
  return `<div class="card"><div class="body"><h2>过年之前</h2>${s.energy > 0 ? `<p>还剩一点精力，可以用掉，也可以歇着。 ${pips()}</p>` : `<p>今年的精力用完了。</p>`}
<div class="acts">${s.energy > 0 && !s.quit ? `<button class="opt" data-a="side">接点私活<small>花 1 点精力，多挣 ${f(side)} 万</small></button>` : ''}
${left.map(x => ({ x, c: G.studyCost(x) })).filter(o => o.c <= s.energy).sort((a, b) => a.c - b.c).slice(0, U.more ? 8 : 3).map(o => `<button class="opt" data-a="study" data-v="${o.x}">学懂「${o.x}」这一行<small>花 ${o.c} 点精力，以后遇到能多看见一条线索${o.c < 3 ? '。你在“太难了”里记过它，省力了' : ''}</small></button>`).join('')}
${idle > 2 ? `<button class="opt" data-a="market">手上闲着 ${f(idle)} 万，去见市场先生<small>已经替你留出半年开销</small></button>` : ''}</div>
<div class="acts"><button class="btn" data-a="next">${s.year >= YEARS ? '走到坡底' : '过年，长一岁'}</button>${s.dreamYear ? '<button class="btn alt" data-a="stop">就到这里，看看这一路</button>' : ''}</div></div></div>`;
}

function advance() {
  const p = U.phase; snd('year');
  if (p === 'intro' || p === 'end') { const o = G.nextYear(); if (o.over) return finish(); U = { phase: 'bill', i: 0, o, moved: 1 }; if (o.news.some(n => n.tone === 'down')) snd('bad'); }
  else if (p === 'bill') { U.phase = U.o.freed ? 'free' : G.queue.length ? 'card' : 'end'; if (U.o.freed) { snd('free'); G.learn('rat'); } }
  else if (p === 'free') U.phase = G.queue.length ? 'card' : 'end';
  else if (p === 'out') { U.i++; U.r = null; U.fresh = 0; U.last = null; U.rushed = 0; U.phase = U.i < G.queue.length ? 'card' : 'end'; }
  render(); if (U.phase === 'card') armRush();
}
function armRush() { const el = $('#rush'); if (!el) return; const id = U.i, y = G.s.year; setTimeout(() => { if (U && U.phase === 'card' && U.i === id && G.s.year === y && $('#rush')) { U.rushed = 1; $('#rush').textContent = '时间到了。对方又发来消息：“名额帮你留到明天。”'; $('#rush').id = ''; } }, 20000); }

// —— 抽屉 ——
function sheet(title, html) { dlg.innerHTML = `<div class="dh"><h2 id="dlgt">${title}</h2><button data-a="close">关上</button></div><div class="db">${html}</div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
function buySheet() {
  const c = G.queue[U.i], t = G.terms(c), s = G.s, need = s.expense, mon = x => Math.max(0, Math.floor(x / need * 12));
  const leftTxt = x => `买完剩 ${f(x)} 万现金，够花 ${mon(x)} 个月`; let h = '';
  if (s.punches >= PUNCHES) h = '<p>票上的孔已经打完了。</p>';
  else if (t.flex) h = [[0.25, '试一点'], [0.5, '放一半'], [0.9, '下重注']].map(([x, n]) => `<button class="opt" data-a="dobuy" data-v="${x}" style="margin-top:9px" ${s.cash < 1 ? 'disabled' : ''}>${n}：${f(s.cash * x)} 万<small>${leftTxt(s.cash * (1 - x))}</small></button>`).join('');
  else {
    const row = (n, pay, loan, extra) => { const gap = pay - s.cash, can = gap <= 0.001, fund = !can && G.fundValue() - s.marginLoan >= gap; return `<button class="opt" data-a="dobuy" data-v="${loan ? 'loan' : 'cash'}" data-gap="${fund ? gap : 0}" style="margin-top:9px" ${can || fund ? '' : 'disabled'}>${n}：现在付 ${f(pay)} 万<small>${can ? leftTxt(s.cash - pay) : fund ? `现金差 ${f(gap)} 万，先卖基金凑齐。${leftTxt(0)}` : `还差 ${f(gap)} 万`}${extra}</small></button>`; };
    h = (t.loan ? row('贷款', t.down, 1, `。借 ${f(t.loan)} 万，每年利息 ${f(t.loan * t.d.rate)} 万`) : '') + row('全款', t.price, 0, '');
  }
  sheet(`买「${t.d.n}」`, `${ticket()}<div style="margin-top:14px">${h}</div>${Object.keys(c.asked).length ? '' : '<p class="note" style="margin-top:14px">你还一个问题都没问。</p>'}`);
}
function ledgerHTML(side) {
  const s = G.s, o = G.outgo(), ip = G.interestParts(); const L = (a, b, c = '') => `<div class="lr num ${c}"><span>${a}</span><span class="n">${b}</span></div>`;
  const holds = s.holds.map(h => { const q = G.quote(h), net = h.flow - h.loan * h.rate; return `<div class="hold num"><b>${h.n}</b><p>第 ${h.bought} 年花 ${f(h.cost)} 万买的，每年进账 ${f(net)} 万${h.loan ? `（已扣利息），贷款 ${f(h.loan)} 万` : ''}。现在有人出 ${f(q)} 万。</p><div class="mini"><button data-a="sell" data-v="${h.hid}">卖掉，到手 ${f(q - h.loan)} 万</button>${h.loan > 0.1 && s.cash > 1 ? `<button data-a="payloan" data-v="${h.hid}">还贷款</button>` : ''}</div></div>`; }).join('');
  const d = DREAMS.find(x => x.id === s.dream), c = G.dreamCost(), debts = s.debt + (s.card || 0) + s.marginLoan;
  return `<h3>一年里进来的</h3>${s.quit ? '' : L('工资', f(s.salary))}${L('资产带来的', f(G.passive()))}<h3>一年里出去的</h3>${L('过日子', f(s.expense))}${ip.own > 0.05 ? L('还在付的利息', f(ip.own)) : ''}
<h3>往口袋里放钱的</h3>${holds || (s.fund > 0.01 ? '' : '<p class="note">还没有。买下第一份资产，这里就会有东西。</p>')}${s.fund > 0.01 ? `<div class="hold num"><b>指数基金</b><p>每年分红 ${f(s.fund * s.F * 0.04)} 万。市场先生今天出 ${f(G.fundValue())} 万。</p></div>` : ''}
<h3>从口袋里掏钱的</h3>${s.home ? L('自己住的房子，还欠', f(s.home.loan) + ' 万') : ''}${s.debt > 0.05 ? L('车贷', f(s.debt) + ' 万') : ''}${s.card > 0.05 ? L('信用卡，年息 15%', f(s.card) + ' 万') : ''}${s.marginLoan > 0.05 ? L('券商借款，年息 8%', f(s.marginLoan) + ' 万') : ''}${!s.home && debts < 0.05 ? '<p class="note">没有坏债。很好。</p>' : ''}${debts > 0.05 && s.cash > 1 ? '<div class="mini"><button data-a="paydebt">用现金还债</button></div>' : ''}
${L('净资产', f(G.worth()) + ' 万', 't')}<p class="note">按东西真实值多少算，不按市场先生今天的脸色算。</p>
<h3>票</h3>${ticket()}<h3>看得懂的行业</h3><p>${s.circle.join('、')}</p>${s.hard.length ? `<p class="note">太难了：${s.hard.map(h => h.n).join('、')}</p>` : ''}
<h3>想做的事</h3><p>${d.n}${s.dreamYear ? `。第 ${s.dreamYear} 年，你做到了。` : `，约 ${f(c)} 万`}</p>${s.dreamYear ? '' : `<div class="mini"><button data-a="dodream" ${s.freeYear && s.cash >= c ? '' : 'disabled'}>${!s.freeYear ? '走出轮子以后再说' : s.cash >= c ? '现在就去做' : '现金还不够'}</button></div>`}
${s.freeYear && !s.quit ? '<div class="mini"><button data-a="quit2">辞掉工作</button></div>' : ''}`;
}
const ledger = () => sheet('账本', `<div class="led">${ledgerHTML()}</div>`);
function spark() {
  const h = G.s.hist, w = 340, ht = 120, x = i => 28 + i * (w - 40) / 19, y = v => ht - 18 - (v - 6) / 24 * (ht - 34);
  return `<svg class="chart" viewBox="0 0 ${w} ${ht}" role="img" aria-label="历年市盈率：${h.map(p => PE(p.r)).join('、')}"><path d="M28 ${y(15)}H${w - 12}" stroke="#B9CBD8" stroke-width="1"/><text x="0" y="${y(15) + 5}">15</text><path d="${h.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(PE(p.r)).toFixed(1)).join('')}" fill="none" stroke="#12263A" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(h.length - 1)}" cy="${y(PE(h.at(-1).r))}" r="5" fill="#12263A"/><text class="lab" text-anchor="${h.length > 16 ? 'end' : 'start'}" x="${x(h.length - 1) + (h.length > 16 ? -9 : 9)}" y="${y(PE(h.at(-1).r)) - 6}">${PE(h.at(-1).r)} 倍</text><text x="28" y="${ht - 1}">第 1 年</text><text x="${w - 12}" y="${ht - 1}" text-anchor="end">第 20 年</text></svg>`;
}
function market() {
  const s = G.s; if (!s.year) return sheet('市场先生', '<p>他还没来上班。先开始第一年吧。</p>');
  const v = G.fundValue(), chips = (max, a) => [[0.25, '四分之一'], [0.5, '一半'], [1, '全部']].map(([k, n]) => `<button data-a="${a}" data-v="${max * k}" ${max < 0.1 ? 'disabled' : ''}>${n}，${f(max * k)} 万</button>`).join(''), idle = Math.max(0, s.cash - s.expense * 0.5);
  sheet('市场先生', `<div class="quote" style="margin-top:0">${mister(s.mood)}<p>${MOOD[s.mood][0]}</p></div><h3>指数市盈率</h3>${spark()}<p class="note">你为每一块钱的年利润付多少钱。越低越便宜，平常在 15 倍上下。</p>
<h3>指数基金</h3><p class="num">你有 ${f(v)} 万。它把几百家公司各买一点，每年分红，不用打孔。</p><p class="num" style="margin-top:12px">买进。留出半年开销后，能动用 ${f(idle)} 万</p><div class="mini num">${chips(idle, 'fbuy')}</div><p style="margin-top:14px">卖出</p><div class="mini num">${chips(v, 'fsell')}</div>`);
}
function codexSheet(focus) {
  const names = { k: '清崎：钱往哪里流', b: '巴菲特和他的老师格雷厄姆：东西值多少', m: '芒格：人为什么犯错' }, all = new Set([...codex, ...(G ? G.s.models : [])]);
  if (focus) { const m = MODELS[focus]; return sheet(m.n, `<p class="out">${m.d}</p><p class="note" style="margin-top:12px">${m.src}</p><div class="mini"><button data-a="codex">打开整本模型册</button></div>`); }
  sheet('模型册', `<p class="note">玩的时候遇到一个，就收进来一个。现在有 ${all.size} 个，一共 ${Object.keys(MODELS).length} 个。</p>${Object.entries(names).map(([g, n]) => `<h3>${n}</h3>${Object.entries(MODELS).filter(([, m]) => m.g === g).map(([k, m]) => all.has(k) ? `<div class="mod"><b>${m.n}</b>${m.d}<small>${m.src}</small></div>` : `<div class="mod off"><b>${m.n}</b></div>`).join('')}`).join('')}`);
}
const how = () => sheet('怎么玩', `<ul class="rules" style="margin-top:0"><li><b>目标</b>让资产每年带来的钱，超过你每年的开销。游戏里叫“走出轮子”。然后去做你开局选的那件事。</li><li><b>一年怎么过</b>先看账单，再遇到一两件事：一门生意，或者一段生活。最后用剩下的精力学点东西，过年。</li><li><b>五个问题</b>每个花一点精力。问到第几个就动手，由你决定。</li><li><b>能力圈</b>在你懂的行业里，你会多看见一条线索，估价也更准。别的行业可以学。</li><li><b>打孔</b>一局十次。基金、还债、过日子都不算。</li><li><b>结局</b>会把“做得对不对”和“结果好不好”分开算。有些钱是靠运气赚的，有些亏不怪你。</li></ul><div class="mini"><button data-a="mute">${mute() ? '打开声音' : '关掉声音'}</button></div>`);
const quarrel = () => sheet('三个人在哪里吵架', `<p>把他们放进同一局游戏，不等于他们意见一致。这几处分歧值得自己想一想。</p><div style="margin-top:14px">${QUARREL.map(q => `<div class="vs"><h3 style="margin:0">${q.t}</h3><p><b>清崎：</b>${q.k}</p><p><b>巴菲特：</b>${q.b}</p><p class="note">${q.g}</p></div>`).join('')}</div>`);
const about = () => sheet('关于与出处', `<p>《长坡》是一款独立制作的学习游戏。清崎、巴菲特、芒格和他们的公司都没有参与，也没有授权或推荐它。</p><p style="margin-top:10px">每张卡后面的三行点评，是照着他们公开讲过的思路写的，不是他们的原话。模型册里每一条都注明了出处。</p><p style="margin-top:10px">游戏里的公司、价格、涨跌和概率全是编的，为了二十分钟能玩完，做了很大的简化。这里没有投资建议，真要用钱的时候，请自己查清楚，或者去问有资质、不靠你成交赚钱的人。</p><p style="margin-top:10px">进度只存在你自己的浏览器里，不上传，也不收集任何信息。</p><p class="note" style="margin-top:14px">标题字体裁自思源黑体（SIL OFL 1.1）。画面和声音都由代码生成。</p>`);

// —— 结局 ——
function verdict(r) {
  const fr = r.free, j = r.judge, luck = r.quad.luck.length;
  if (r.bankrupt && !fr) return ['乘过一次零', '前面攒下的数字，被一个零清掉了。你后来又站起来继续滚，这比数字难得。下一局，先想怎样不会出局。'];
  if (fr && r.dream) return j >= 0.65 ? ['自由，而且没有白自由', `第 ${fr} 年走出轮子，第 ${r.dream} 年去做了一直想做的事。多数人把这两件事的顺序想反了，或者只做到前一半。`] : ['你到了，路上有点险', '轮子走出来了，想做的事也做了。不过有几次是风把你推过去的。下面那张表会告诉你是哪几次。'];
  if (fr && fr <= 13) return ['早早听见了风声', `第 ${fr} 年，资产就追上了开销。剩下的坡，都是你自己的时间。`];
  if (fr && luck >= 2 && luck >= r.quad.skill.length) return ['运气不错的人', '你自由了。只是有好几笔钱，按当时手上的线索不该赚到。同样的动作再来十次，结果会不一样。'];
  if (fr) return ['坐得住的人', `第 ${fr} 年，资产追上了开销。没有哪一年特别精彩，这正是它能成的原因。`];
  if (r.W > r.sis * 1.05) return ['雪球很大，轮子没停', '论净资产，你走到了很多人前面。可是开销和资产收入之间还差一截，所以明天早上你还得去上班。看看是哪一边该动。'];
  if (r.punches <= 2) return ['一直在等', '你几乎没有出过手。等待是本事，但它是为了那几次出手准备的。票上还剩很多孔。'];
  if (j >= 0.6) return ['慢，但方向是对的', '你大多数判断都站得住，只是时间不够，或者机会来时手头正紧。这条坡再长十年，结局会不同。'];
  return ['还在轮子里', '跑了二十年，风景差不多。好消息是，下面列出的每一个错误，都已经在一局游戏里付过钱了。'];
}
function finish() { G.s.over = true; store.set('run', null); store.set('games', String(+(store.get('games') || 0) + 1)); const m = G.s.models.filter(x => !codex.includes(x)); codex = [...codex, ...m]; store.set('codex', JSON.stringify(codex)); report(); }
let R;
function report() {
  R = G.report(); const r = R, s = G.s, v = verdict(r), li = (a, e) => a.length ? `<ul>${a.map(l => `<li>${l.n}<br><span class="hd num">投 ${f(l.cost)}，${l.held ? '连本带利值' : '一共拿回'} ${f(Math.max(0, l.back))}</span></li>`).join('')}</ul>` : `<p class="hd">${e}</p>`;
  const vsSis = r.W >= r.sis ? `你比林姐多 ${f(r.W - r.sis)} 万。她每年花在投资上的时间，大约是十分钟。你多出来的这些，值不值你花的心思，只有你知道。` : `林姐比你多 ${f(r.sis - r.W)} 万。她什么也没研究，发了工资就买指数，然后忘掉。很多专业人士也输给了她。`;
  const buys = r.list.filter(l => l.v !== 'right' && l.v !== 'even').slice(0, 5), games = +(store.get('games') || 1);
  app.innerHTML = `<div class="hill top m-calm">${scene()}</div><div class="rep"><h1>${v[0]}</h1><p class="out">${v[1]}</p>
<dl class="kv num"><div><dt>净资产</dt><dd>${f(r.W)} 万</dd></div><div><dt>走出轮子</dt><dd>${r.free ? `第 ${r.free} 年` : '还没有'}</dd></div><div><dt>资产收入／开销</dt><dd>${f(Math.max(0, r.passive))}／${f(r.outgo)}</dd></div><div><dt>判断站得住的</dt><dd>${Math.round(r.judge * 100)}%</dd></div></dl>
<section><h2>你、林姐和老周</h2><p>同样的起点。林姐只买指数，老周借钱追热门。</p><p class="leg" style="margin-top:8px"><span><i style="background:var(--you)"></i>你</span><span><i style="background:var(--lin)"></i>林姐</span><span><i style="background:var(--zhou)"></i>老周</span></p>${lineChart()}<p class="tip num" id="tip">点一下图，看某一年</p><p>${vsSis}${r.zhouBust ? ` 老周爆过 ${r.zhouBust} 次仓。` : ''}</p><details><summary>看每一年的数字</summary><div class="num">${s.hist.map(h => `<div class="lr"><span>第 ${h.y} 年</span><span class="n">你 ${f(h.w)}　林姐 ${f(h.sis)}　老周 ${f(h.zhou)}</span></div>`).join('')}</div></details></section>
<section><h2>本事和运气</h2><p>判断只看你当时能看到的线索，不看后来涨没涨。</p><div class="quad"><div class="q1"><h3>判断对，也赚了</h3>${li(r.quad.skill, '这一格留给下一局。')}</div><div class="q2"><h3>判断错，却赚了</h3>${li(r.quad.luck, '没有。运气没帮过你，也没骗过你。')}</div><div class="q3"><h3>判断对，但没赚到</h3>${li(r.quad.unlucky, '没有。')}</div><div class="q4"><h3>判断错，也没赚到</h3>${li(r.quad.fair, '一个都没有，难得。')}</div></div><p class="note" style="margin-top:10px">右上角最危险。它会让人下次把注下得更大。</p></section>
${buys.length ? `<section><h2>回头看这几次出手</h2>${buys.map(l => `<p class="why"><b>第 ${l.y} 年，${l.n}</b><br>${l.why}</p>`).join('')}</section>` : ''}
<section><h2>没有写进账本的</h2><p>你躲开了 ${r.dodged.length} 个坑${r.dodged.length ? `：${r.dodged.map(l => l.n).slice(0, 8).join('、')}` : ''}。</p><p style="margin-top:8px">${r.missed.length ? `你也放走了 ${r.missed.length} 个好机会：${r.missed.map(l => l.n).slice(0, 6).join('、')}。当时你买得起，价钱也合适。巴菲特说，他有些最糟的错误正是这一类。` : '买得起的好机会，你没有放走过。'}</p></section>
${r.biases.length ? `<section><h2>你最容易在哪里滑倒</h2>${r.biases.slice(0, 3).map(([b, n]) => `<p class="why"><b>${BIAS[b][0]}</b>，${n} 次<br>${BIAS[b][1]}</p>`).join('')}</section>` : ''}
<section><h2>坡还很长</h2><p>假设从五十岁起，不再添一分钱，也不取。每年长 8%，扣掉 3% 的物价。</p><div class="hillbox" id="hb"></div><label class="num" id="agel" for="age"></label><input type="range" id="age" min="50" max="90" value="50" aria-label="年龄"></section>
<section><h2>给下一局的自己留一句话</h2><p class="note">只存在这台设备上，下次打开就能看见。</p><textarea id="note" maxlength="80" aria-label="留给自己的一句话" placeholder="比如：别人催我的时候，先睡一觉。">${esc(store.get('note') || '')}</textarea></section>
<section class="acts"><button class="btn" data-a="new">再滑一次</button><button class="btn alt" data-a="share">把结果发给朋友</button><button class="btn alt" data-a="codex">翻翻模型册，${codex.length}/${Object.keys(MODELS).length}</button><button class="link" data-a="home">回到封面</button>${games === 1 ? '<p class="note">换个职业会是另一局。外科医生挣得最多，也最难走出轮子。</p>' : ''}</section></div>`;
  moveBall(app, YEARS, r.W, r.free, true); scrollTo(0, 0); aging(50);
  $('#age').addEventListener('input', e => aging(+e.target.value)); $('#note').addEventListener('input', e => store.set('note', e.target.value.trim() || null));
  const ch = $('#lc'); ch.addEventListener('pointermove', e => tip(e)); ch.addEventListener('pointerdown', e => tip(e));
}
function aging(a) {
  const w = Math.max(0, R.W) * 1.05 ** (a - 50), rad = 7 + 58 * Math.sqrt(1.05 ** (a - 50) / 1.05 ** 40), x = 40 + (a - 50) / 40 * 230, y = 88 + (x / 390) * 66;
  $('#hb').innerHTML = `<svg viewBox="0 0 390 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 88L390 154V190H0z" fill="#fff"/><circle cx="${x}" cy="${y - rad + 2}" r="${rad}" fill="#fff" stroke="#35526B" stroke-width="3"/></svg>`;
  $('#agel').textContent = `${a} 岁，相当于今天的 ${f(w)} 万${a > 50 ? `，是五十岁时的 ${f(1.05 ** (a - 50))} 倍` : '。往右拖动试试'}`;
}
const CW = 360, CH = 210; let cx, cy;
function lineChart() {
  const h = G.s.hist, mx = Math.max(...h.flatMap(p => [p.w, p.sis, p.zhou])) * 1.06, mn = Math.min(0, ...h.flatMap(p => [p.w, p.zhou])); cx = i => 34 + i * (CW - 78) / Math.max(1, h.length - 1); cy = v => CH - 22 - (v - mn) / (mx - mn) * (CH - 34);
  const step = [10, 20, 50, 100, 200, 500, 1000, 2000].find(x => mx / x <= 4.5) || 5000; let grid = ''; for (let v = 0; v <= mx; v += step) grid += `<path d="M34 ${cy(v)}H${CW - 44}" stroke="#D3E2EC"/><text x="28" y="${cy(v) + 4}" text-anchor="end">${v}</text>`;
  const S = [['sis', '#0E9F7A', '林姐'], ['zhou', '#D9432A', '老周'], ['w', '#2A6FD6', '你']], ends = S.map(x => ({ n: x[2], y: cy(h.at(-1)[x[0]]) })).sort((a, b) => a.y - b.y); ends.forEach((e, i) => { if (i && e.y - ends[i - 1].y < 16) e.y = ends[i - 1].y + 16; }); const over = ends.at(-1).y - (CH - 14); if (over > 0) ends.forEach(e => e.y -= over);
  return `<svg class="chart" id="lc" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="二十年净资产曲线，单位万">${grid}${S.map(([k, c]) => `<path d="${h.map((p, i) => (i ? 'L' : 'M') + cx(i).toFixed(1) + ' ' + cy(p[k]).toFixed(1)).join('')}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}${ends.map(e => `<text class="lab" x="${CW - 38}" y="${e.y + 5}">${e.n}</text>`).join('')}<path id="cur" d="" stroke="#12263A"/><text x="34" y="${CH - 3}">30 岁</text><text x="${cx(h.length - 1)}" y="${CH - 3}" text-anchor="end">${AGE0 + h.length - 1} 岁</text></svg>`;
}
function tip(e) { const b = $('#lc').getBoundingClientRect(), h = G.s.hist, x = (e.clientX - b.left) / b.width * CW, i = Math.max(0, Math.min(h.length - 1, Math.round((x - 34) / ((CW - 78) / Math.max(1, h.length - 1))))), p = h[i]; $('#cur').setAttribute('d', `M${cx(i)} 8V${CH - 22}`); $('#tip').textContent = `第 ${p.y} 年：你 ${f(p.w)}，林姐 ${f(p.sis)}，老周 ${f(p.zhou)}（万）`; }
async function share() {
  const v = verdict(R), j = JOBS.find(x => x.id === G.s.job), t = `我在《长坡》里从三十岁滚到五十岁。\n${j.n}，${R.free ? `第 ${R.free} 年走出轮子` : '还没走出轮子'}，净资产 ${f(R.W)} 万，${R.W >= R.sis ? '赢了' : '输给了'}只买指数的林姐。\n结局：${v[0]}`, url = 'https://stardatacraft.github.io/changpo/';
  try { if (navigator.share) return await navigator.share({ title: '长坡', text: t, url }); await navigator.clipboard.writeText(t + '\n' + url); toast('已经复制，可以去粘贴了'); } catch (e) { if (e.name !== 'AbortError') toast('没能复制，请截图分享'); }
}

// —— 动作 ——
const A = {
  new() { if (store.get('run') && !U && !confirmNew) { confirmNew = 1; return sheet('重新开一局', '<p>现在这一局会被覆盖。</p><div class="acts"><button class="btn" data-a="new">重新开始</button><button class="btn alt" data-a="close">先不要</button></div>'); } confirmNew = 0; dlg.close(); setupJob(); },
  resume() { try { const o = JSON.parse(store.get('run')); G = Game.load(o.g); U = o.u; U.moved = 0; U.fresh = 0; frame(); render(); if (U.phase === 'card') armRush(); } catch { store.set('run', null); cover(); toast('这一局没能读出来，请重新开始'); } },
  job(v) { pickJob = v; setupDream(); }, dream(v) { start(v); }, home() { cover(); },
  next: advance, how, quarrel, about, ledger, market, codex() { codexSheet(); }, model(v) { codexSheet(v); }, close() { confirmNew = 0; dlg.close(); }, share,
  mute() { store.set('mute', mute() ? null : '1'); how(); },
  ask(v) { const y = scrollY; if (G.ask(G.queue[U.i], v)) { U.last = v; snd('ask'); render(false); scrollTo(0, y); $('.ans.new')?.scrollIntoView({ block: 'nearest' }); } },
  buy() { buySheet(); },
  dobuy(v, b) { const c = G.queue[U.i], gap = +b.dataset.gap || 0; if (gap) G.sellFund(gap + 0.001); const loan = v === 'loan', r = G.buy(c, loan || v === 'cash' ? { loan } : { frac: +v }); if (!r) return toast('现金不够'); dlg.close(); const t = G.terms(c); U.r = { type: 'buy', id: c.id, txt: t.flex ? `你投了 ${f(r.pay)} 万。票上多了一个孔。它会怎样，要过几年才知道。` : `你付了 ${f(r.pay)} 万${r.h.loan ? `，借了 ${f(r.h.loan)} 万` : ''}。票上多了一个孔。它会怎样，要过几年才知道。` }; U.phase = 'out'; U.fresh = 1; snd('punch'); render(); U.fresh = 0; persist(); },
  pass(_, __, hard) { const c = G.queue[U.i], r = G.pass(c, hard); U.r = { type: 'pass', id: c.id, txt: hard ? `你把它放进了“太难了”那一堆。${G.s.circle.includes(G.terms(c).d.s) ? '' : `以后学「${G.terms(c).d.s}」这一行，会省一点力。`}` : '你说了不。孔还在，钱也还在。' }; U.phase = 'out'; render(); },
  hard() { A.pass(null, null, true); },
  choose(v) { const c = G.queue[U.i], r = G.choose(c, +v); U.r = { type: 'life', id: c.id, i: +v, txt: r.txt, news: r.news }; U.phase = 'out'; render(); },
  stay() { advance(); }, quit() { G.quitJob(); G.s.energy += 2; G.s.energyMax = G.s.energy; advance(); }, quit2() { G.quitJob(); dlg.close(); toast('你交了辞职信。明年起每年多两点精力'); render(false); },
  side() { const a = G.sidejob(); toast(`到账 ${f(a)} 万`); render(false); },
  study(v) { if (G.study(v)) { toast(`你弄懂了「${v}」这一行`); render(false); } },
  sell(v) { const h = G.s.holds.find(x => x.hid === +v); G.sell(+v); after(`卖掉了「${h.n}」`); }, payloan(v) { const a = G.payLoan(+v); after(`还了 ${f(a)} 万`); }, paydebt() { const a = G.payDebt(); after(`还了 ${f(a)} 万`); },
  dodream() { if (G.doDream()) { snd('free'); after('去做吧。回来的时候，雪球还在滚'); } },
  fbuy(v) { const a = G.buyFund(+v); after(`买进 ${f(a)} 万`, market); }, fsell(v) { const a = G.sellFund(+v); after(`卖出 ${f(a)} 万`, market); },
  stop() { finish(); },
};
let confirmNew = 0;
function after(msg, again = ledger) { const y = dlg.scrollTop, was = dlg.open; render(false); if (was) { again(); dlg.scrollTop = y; } toast(msg); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset.v, b); else if (e.target === dlg) A.close(); });
window.__cp = { get G() { return G; }, get U() { return U; } };
cover();
