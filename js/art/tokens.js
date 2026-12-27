// 设计变量：基础色、一天的光线、天气。界面用 CSS 里的同名变量。
export const C = { snow: '#F7F7F2', paper: '#F3F0E8', glacier: '#C8DDE6', distant: '#8FAEBD', alpine: '#527B91', navy: '#20394B', ink: '#182D3B', pine: '#31594E', sage: '#8CA79A', gold: '#D6A660', amber: '#E7BC7D', rose: '#D7A59B', vermilion: '#B95343', lavender: '#A7A6BB' };
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const css = (c, a = 1) => a === 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// 三十岁是黎明之前，五十岁是黄昏。中间全部连续插值
const K = [
  { t: 0, top: '#717692', mid: '#A5A4BA', hor: '#DDB3A4', lit: '#EDC09B', half: '#B3B4CA', shade: '#8590AE', deep: '#66769A', rockL: '#97818A', rockS: '#44526E', haze: '#BDB6C8', near: '#D5D8E4', nearS: '#99A6C2', pine: '#2B4150', pineL: '#4B6470', sun: '#F6D2A8', page: '#EDECF0', az: 1.12, el: .10, line: .60, hz: .50, len: 2.6, sh: .20, glow: .55, stars: .55 },
  { t: .12, top: '#8399B0', mid: '#B9C4D2', hor: '#F0CFB4', lit: '#F9DBB4', half: '#C6CEDC', shade: '#90A5BE', deep: '#6D86A2', rockL: '#AE968C', rockS: '#48607A', haze: '#D0CFD8', near: '#ECEAEC', nearS: '#A9BACF', pine: '#2D4C50', pineL: '#557872', sun: '#FBE0B4', page: '#F2F0EE', az: 1.0, el: .26, line: .30, hz: .44, len: 2.1, sh: .24, glow: .6, stars: .08 },
  { t: .27, top: '#7FA9BF', mid: '#BFD8E2', hor: '#F3E6D0', lit: '#FCF2DF', half: '#CDDEE8', shade: '#93B1C6', deep: '#6B8DA7', rockL: '#AB9E90', rockS: '#486377', haze: '#D5E1E5', near: '#F6F4EE', nearS: '#B4CADA', pine: '#2E5349', pineL: '#5B8172', sun: '#FFF0CC', page: '#F5F4EF', az: .74, el: .52, line: 0, hz: .36, len: 1.35, sh: .27, glow: .35, stars: 0 },
  { t: .5, top: '#4F809B', mid: '#8EB7CA', hor: '#D3E5E9', lit: '#FAFAF5', half: '#D6E5EC', shade: '#8FB0C5', deep: '#5E86A0', rockL: '#9B9C97', rockS: '#3E5D71', haze: '#C9DEE6', near: '#F9F9F5', nearS: '#BAD1DE', pine: '#2C5247', pineL: '#578070', sun: '#FFFBEA', page: '#F7F7F2', az: .46, el: .86, line: 0, hz: .28, len: .55, sh: .30, glow: .1, stars: 0 },
  { t: .75, top: '#7BA0B1', mid: '#C2D3D0', hor: '#F2DFBB', lit: '#FCEBCB', half: '#DEDAD3', shade: '#9FB1C0', deep: '#70879C', rockL: '#B59C7D', rockS: '#4C5C6B', haze: '#DFDCCF', near: '#F9F2E4', nearS: '#C0C7D0', pine: '#38543F', pineL: '#75876A', sun: '#FFE9B8', page: '#F6F3EA', az: -.72, el: .46, line: 0, hz: .38, len: 1.7, sh: .27, glow: .45, stars: 0 },
  { t: .9, top: '#7288A0', mid: '#BDB9BE', hor: '#EFC69B', lit: '#F5CB9C', half: '#CDBFC0', shade: '#8F98B0', deep: '#667591', rockL: '#B28672', rockS: '#444F66', haze: '#D3C1BB', near: '#F0E4DC', nearS: '#ABB0C5', pine: '#34473F', pineL: '#74786A', sun: '#FBD69C', page: '#F3EEE8', az: -.98, el: .24, line: .26, hz: .46, len: 2.5, sh: .25, glow: .7, stars: 0 },
  { t: 1, top: '#59698A', mid: '#A698AE', hor: '#E6B08C', lit: '#EBB08B', half: '#B9A7B5', shade: '#7E87A5', deep: '#58688B', rockL: '#A8786F', rockS: '#3A455F', haze: '#BFA9B1', near: '#DDD5DD', nearS: '#959EBC', pine: '#2C3B45', pineL: '#5F6670', sun: '#F4BF8C', page: '#EEEAEA', az: -1.12, el: .10, line: .52, hz: .54, len: 3, sh: .22, glow: .75, stars: .3 },
].map(k => Object.fromEntries(Object.entries(k).map(([n, v]) => [n, typeof v === 'string' ? hex(v) : v])));
const STORM = Object.fromEntries(Object.entries({ top: '#66757F', mid: '#93A0A8', hor: '#B5BEC2', lit: '#C6CFD3', half: '#A9B5BC', shade: '#84939E', deep: '#6A7A87', rockL: '#7E8A91', rockS: '#4A5A67', haze: '#A9B4BA', near: '#DDE2E4', nearS: '#A3B1BC', pine: '#34474D', pineL: '#5E7074', sun: '#C9D1D4', page: '#EEF0EF' }).map(([k, v]) => [k, hex(v)]));
const WARM = Object.fromEntries(Object.entries({ hor: '#F6CF93', mid: '#E2CBA6', lit: '#FFE3AE', haze: '#EBD2A9', sun: '#FFD98A' }).map(([k, v]) => [k, hex(v)]));
const ease = k => k * k * (3 - 2 * k);
export function lightAt(t, storm = 0, warm = 0) {
  t = clamp(t); let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++; const a = K[i], b = K[i + 1], k = ease((t - a.t) / (b.t - a.t)), o = {};
  for (const n in a) o[n] = Array.isArray(a[n]) ? mix(a[n], b[n], k) : lerp(a[n], b[n], k);
  if (storm > 0) { for (const n in STORM) o[n] = mix(o[n], STORM[n], storm * (n === 'page' ? .5 : .86)); o.hz = lerp(o.hz, .86, storm); o.sh *= 1 - storm * .85; o.glow *= 1 - storm; o.stars *= 1 - storm; }
  if (warm > 0) { for (const n in WARM) o[n] = mix(o[n], WARM[n], warm * .6); o.glow = lerp(o.glow, .8, warm * .6); }
  o.t = t; o.storm = storm; o.lamps = clamp(smooth(.8, .97, t) + (1 - smooth(0, .1, t)) * .8 + storm * .55); return o;
}
// 市场心情如何影响天气：恐慌是暴风雪，低迷是阴天，狂热是过分好的天气
export const WEATHER = { panic: [1, 0], cool: [.45, 0], calm: [0, 0], warm: [0, .45], mania: [0, 1] };
