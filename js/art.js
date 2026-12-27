// 所有图画都是代码画的
const P = {
  餐饮: '<path d="M9 24h30a15 13 0 0 1-9 12v3H18v-3a15 13 0 0 1-9-12z"/><path d="M18 9c-3 4 3 6 0 11M25 7c-3 4 3 7 0 13M32 9c-3 4 3 6 0 11" class="l"/>',
  消费: '<path d="M10 17h28l-3 23H13z"/><path d="M17 20v-5a7 7 0 0 1 14 0v5" class="l"/>',
  房产: '<path d="M24 7 6 23h5v17h10V29h6v11h10V23h5z"/>',
  科技: '<path d="M14 14h20v20H14z"/><path d="M19 8v6M24 8v6M29 8v6M19 34v6M24 34v6M29 34v6M8 19h6M8 24h6M8 29h6M34 19h6M34 24h6M34 29h6" class="l"/><path d="M20 20h8v8h-8z" class="h"/>',
  医疗: '<path d="M18 8h12v10h10v12H30v10H18V30H8V18h10z"/>',
  教育: '<path d="M6 12c7-3 13-2 17 1v26c-4-3-10-4-17-1zM42 12c-7-3-13-2-17 1v26c4-3 10-4 17-1z"/>',
  金融: '<path d="M24 6 6 17v3h36v-3zM9 23h5v12H9zM18 23h5v12h-5zM27 23h5v12h-5zM36 23h4v12h-4zM6 37h36v5H6z"/>',
  实业: '<path d="M6 40V22l10 6v-6l10 6v-6l8 5V8h7v32z"/>',
  life: '<circle cx="24" cy="13" r="7"/><path d="M10 41c0-12 6-18 14-18s14 6 14 18z"/>',
};
export const icon = (n, cls = '') => `<svg class="pic ${cls}" viewBox="0 0 48 48" aria-hidden="true">${P[n] || P.life}</svg>`;

// 市场先生：圆脸，礼帽，表情跟着行情走
export function mister(m) {
  const mouth = { mania: 'M34 66q16 20 32 0z', warm: 'M36 67q14 11 28 0', calm: 'M38 70h24', cool: 'M37 73q13-8 26 0', panic: 'M36 77q14-17 28 0z' }[m];
  const brow = { mania: 'M29 40l12-5M59 35l12 5', warm: 'M30 41h11M59 41h11', calm: 'M30 42h11M59 42h11', cool: 'M30 40l11 4M59 44l11-4', panic: 'M29 44l12-8M59 36l12 8' }[m];
  return `<svg class="mister ${m}" viewBox="0 0 100 100" role="img" aria-label="市场先生"><circle cx="50" cy="57" r="33" class="face"/><path d="M27 29h46v4H27zM33 6h34v24H33z" class="hat"/><path d="M33 23h34v5H33z" class="band"/><circle cx="37" cy="51" r="${m === 'panic' || m === 'mania' ? 5 : 3.4}" class="eye"/><circle cx="63" cy="51" r="${m === 'panic' || m === 'mania' ? 5 : 3.4}" class="eye"/><path d="${brow}" class="ln"/><path d="${mouth}" class="${m === 'mania' || m === 'panic' ? 'mo' : 'ln'}"/>${m === 'panic' ? '<path d="M80 40q6 9 0 12-6-3 0-12z" class="sweat"/>' : ''}</svg>`;
}

const W = 1000, H = 260, VH = 222;
export const slopeY = x => 62 + 128 * (x / W) ** 0.82 + 7 * Math.sin(x / 95);
const ridge = (a, b, c, seed) => { let d = `M0 ${H}`; for (let x = 0; x <= W; x += 40) { const y = a + b * Math.abs(Math.sin(x / c + seed)) * -1 + 10 * Math.sin(x / 31 + seed); d += `L${x} ${y.toFixed(1)}`; } return d + `L${W} ${H}Z`; };
const pine = (x, s) => { const y = slopeY(x) + 4; return `<path d="M${x} ${y - 34 * s}l${9 * s} ${15 * s}h${-4 * s}l${7 * s} ${15 * s}h${-24 * s}l${7 * s} ${-15 * s}h${-4 * s}z"/>`; };
const slopePath = () => { let d = `M0 ${slopeY(0).toFixed(1)}`; for (let x = 10; x <= W; x += 10) d += `L${x} ${slopeY(x).toFixed(1)}`; return d; };

export function scene() {
  const flakes = Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 137) % W}" cy="${(i * 53) % 120 - 20}" r="${2 + i % 3}" style="animation-delay:-${(i % 9) * 0.45}s;animation-duration:${2.4 + (i % 5) * 0.4}s"/>`).join('');
  const cable = 'M0 6 L330 44 L660 82 L1000 122';
  const pylon = (x, t) => `<path d="M${x - 11} ${t}h22M${x} ${t}V${slopeY(x)}"/>`;
  return `<svg class="scene" viewBox="0 0 ${W} ${VH}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<rect class="sky" width="${W}" height="${H}"/><circle class="sun" cx="800" cy="52" r="24"/>
<path class="far" d="${ridge(120, 62, 120, 1)}"/><path class="mid" d="${ridge(158, 48, 85, 2.4)}"/>
<g class="lift">${pylon(330, 40)}${pylon(660, 78)}<path d="${cable}"/>${[0, 1, 2, 3, 4, 5].map(i => `<g class="chair" style="animation-delay:-${i * 7}s"><path d="M0 0v15h-9v9h18"/></g>`).join('')}</g>
<path class="snow" d="${slopePath()}L${W} ${H}L0 ${H}Z"/>
<g class="pines">${[[70, 1], [96, .72], [270, .9], [292, 1.15], [468, .8], [560, 1.1], [588, .8], [745, 1.2], [775, .85], [905, 1], [935, 1.3], [962, .8]].map(a => pine(...a)).join('')}</g>
<path class="track" id="track" d=""/><g id="flag" style="display:none"><path d="M0 0V-46" class="pole"/><path d="M0 -46l25 8-25 9z" class="cloth"/></g>
<g id="ball"><circle r="1" class="b0"/><path d="M-.62 .2A.68.68 0 0 1 -.15 -.62M.1 .66A.7.7 0 0 0 .64 .1M-.2 .28A.35.35 0 0 1 -.1 -.25" class="b1"/></g>
<g class="flakes">${flakes}</g></svg>`;
}
let raf, cur = { x: 34, r: 8, a: 0 };
export function moveBall(root, year, worth, freeYear, instant) {
  const ball = root.querySelector('#ball'); if (!ball) return;
  const svg = ball.ownerSVGElement, bx = svg.getBoundingClientRect(), vis = Math.min(W, VH * bx.width / Math.max(1, bx.height)), x0 = (W - vis) / 2 + vis * 0.08, span = vis * 0.8;
  const to = { x: x0 + (year / 20) * span, r: Math.min(46, 7 + 6.4 * Math.log1p(Math.max(0, worth) / 14) ** 1.15) }, from = { ...cur };
  const track = root.querySelector('#track'), flag = root.querySelector('#flag');
  if (freeYear) { const fx = x0 + (freeYear / 20) * span; flag.style.display = ''; flag.setAttribute('transform', `translate(${fx} ${slopeY(fx) + 3})`); } else flag.style.display = 'none';
  const draw = () => { const y = slopeY(cur.x) - cur.r + 3; ball.setAttribute('transform', `translate(${cur.x.toFixed(1)} ${y.toFixed(1)}) rotate(${cur.a.toFixed(0)}) scale(${cur.r.toFixed(2)})`); let d = 'M0 ' + (slopeY(0) + 3); for (let x = 10; x <= cur.x; x += 10) d += `L${x} ${(slopeY(x) + 3).toFixed(1)}`; track.setAttribute('d', d); track.style.strokeWidth = Math.max(3, cur.r * 0.28); };
  cancelAnimationFrame(raf);
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { cur = { ...to, a: to.x }; return draw(); }
  const t0 = performance.now(), dur = 900;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3; cur.x = from.x + (to.x - from.x) * e; cur.r = from.r + (to.r - from.r) * e; cur.a = from.a + (to.x - from.x) / to.r * 57 * e; draw(); if (k < 1) raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
}
