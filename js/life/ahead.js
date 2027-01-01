// 在后台往后看：两条路各过几百遍，只用今天知道的事
import { onward, GOALS } from './mirror.js?v=12';
let now = 0; self.onmessage = async ({ data: { k, th, snap, goal, N } }) => { now = k; const g = GOALS.find(g => g.id === goal), hit = Array(snap.card.o.length).fill(0); for (let n = 1; n <= N; n++) { for (let i = 0; i < hit.length; i++) if (onward(th, snap, i, n, null, 1)[goal] >= g.ok) hit[i]++; if (n % 20 === 0) { self.postMessage({ k, n, hit, N }); await new Promise(r => setTimeout(r)); if (now !== k) return; } } };
