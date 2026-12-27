// 讲解层：只负责把话说明白，不碰任何数值。
// 一、词：文字里第一次出现的行话可以点开。二、第一次：概念在真正用到的那一刻才讲，一次只讲一个。三、图：把除法、比例、概率画出来。
export const TERMS = {
  市盈率: ['按公司现在赚钱的速度，要多少年才赚得回你付的价钱。', '市价 160 块的公司，一年赚 10 块，市盈率就是 16 倍：大约 16 年回本。数字越小越便宜。'],
  净资产: ['把你有的东西全加起来，再减去你欠的钱。', '房子值 100 万，欠银行 60 万，这套房给你带来 40 万净资产。'],
  指数基金: ['一次买下几百家大公司，每家一点点。不挑，所以也不会挑错。', '里面某一家倒了，你只少一根头发。整个市场长大，你就跟着长大。'],
  分红: ['公司把赚到的一部分钱，直接打到股东账上。', '它看的是公司赚了多少，和今天的股价没有直接关系。'],
  股票: ['一家公司切成很多份，股票就是其中一份。', '公司赚了钱，你按份数分；公司变大，你那一份也变值钱。'],
  派息: ['和分红是一回事：公司把赚到的钱分给股东。', '派息特别高时，要看是赚得多，还是在吃老本。'],
  折旧: ['机器每天都在变旧。把将来换新的钱，提前摊到每一年里。', '洗衣机 7 万块用 7 年，每年就该先扣 1 万，剩下的才算赚的。'],
  流水: ['收银台一共过了多少钱，还没有扣任何成本。', '卖 100 块的货，进价 80、运费 15，流水是 100，你只赚 5 块。'],
  毛利: ['卖价减去原料钱。房租、人工、损耗都还没扣。', '一杯奶茶卖 18 块、原料 5 块，毛利很高。扣完房租和人工，可能还亏。'],
  年化: ['换算成一年大约多少。用来比较，不等于真的能拿到。', '三个月赚 2%，年化约 8%。但后面九个月会怎样，没人保证。'],
  保本: ['承诺本钱不会少。承诺本身不值钱，要看是谁、拿什么来保。', '能保本的钱，利息通常只有三四个点。'],
  杠杆: ['用借来的钱一起投。赚的时候放大，亏的时候也放大。', '自己 30 万、借 70 万买房。房价跌一成，你的 30 万就少了 10 万，亏掉三分之一。'],
  首付: ['买房时自己先拿出来的那部分，其余向银行借。', '价格下跌时，先亏的是首付，不是银行的钱。'],
  本金: ['最开始放进去的那笔钱。', '每月拿到利息时别忘了问：本金还在吗？'],
  佣金: ['成交了才拿得到的提成。', '所以拿佣金的人最希望的，是你现在就成交。'],
  坏账: ['借出去、多半收不回来的钱。', '银行什么时候承认它是坏账，利润就什么时候变难看。'],
  增发: ['公司多印一些股票来卖。你手里的股数没变，占的份额变小了。', '一块蛋糕本来切 10 份，后来切成 15 份，你还是只有 1 份。'],
  综合成本率: ['保险公司每收 100 块保费，赔款加开销花掉多少。', '低于 100，光做保险就赚钱；高于 100，要靠投资收益补回来。'],
  现金流量表: ['只记真正进出的钱，不记“算出来的”利润。', '利润可以调，银行账户里的数字很难调。'],
  承销: ['券商帮公司把新股票卖出去，从中拿钱。', '所以同一家券商写的推荐，要打个折扣看。'],
  三期临床: ['新药上市前的最后一次大考：找很多病人，看它到底有没有用。', '走到这一步的药，仍然有不少会失败。'],
  划片: ['教育局画一条线，线里的房子能上线里的学校。', '线一改，同一套房子的价钱就变了。'],
  专利: ['一段时间里，只有你能做这个东西。', '到期那天，别人就都能做了。'],
};
const RX = new RegExp('(' + Object.keys(TERMS).sort((a, b) => b.length - a.length).join('|') + ')');
let seenTerm = new Set(); export const resetTerms = () => { seenTerm = new Set(); };
export function gloss(t) { let out = '', rest = t; for (let g = 0; g < 4; g++) { const m = rest.match(RX); if (!m) break; const k = m[1]; out += rest.slice(0, m.index); out += seenTerm.has(k) ? k : `<button class="term" data-a="term" data-v="${k}">${k}</button>`; seenTerm.add(k); rest = rest.slice(m.index + k.length); } return out + rest; }

// —— 图 ——
const N = '#20394B', A = '#527B91', T = '#8FAEBD', G = '#C8DDE6', P = '#31594E', E = '#8CA79A', O = '#D6A660', V = '#B95343', I = '#182D3B', M = '#4B6272';
export const f = x => { const a = Math.abs(x); if (a < .05) return '0'; const s = a >= 100 ? Math.round(a).toLocaleString('en-US') : (Math.round(a * 10) / 10).toString(); return (x < 0 ? '−' : '') + s; };
const tx = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${o}>${s}</text>`, rc = (x, y, w, h, c, o = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${h}" fill="${c}" ${o}/>`;
const fig = (w, h, body, label) => `<svg class="viz" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
// 回本：一格一年
export function payback(price, flow) { const y = flow > 0 ? price / flow : Infinity, n = Math.min(40, Math.ceil(y)); if (y > 60) return `<p class="vcap">按这个速度，一辈子也赚不回买价。</p>`; let b = ''; for (let i = 0; i < 40; i++) { const x = 1 + i % 20 * 16.4, Y = 2 + (i / 20 | 0) * 16.4; b += rc(x, Y, 13, 13, i < n ? (i + 1 > y ? G : A) : 'none', i < n ? '' : `stroke="${T}" stroke-width=".8" opacity=".55"`); } return fig(330, 34, b, `约${Math.round(y)}年回本`) + `<p class="vcap">一格是一年。只靠落袋的钱，大约 <b class="num">${y < 10 ? f(y) : Math.round(y)}</b> 年赚回买价。</p>`; }
// 他说的，和真正落袋的
export function falls(claim, real, unit = '万') { const m = Math.max(claim, real, .01), W = 236; return fig(330, 50, tx(0, 15, '他说的') + rc(56, 4, claim / m * W, 13, 'none', `stroke="${M}" stroke-width="1" stroke-dasharray="3 2.500"`) + tx(62 + claim / m * W, 15, f(claim), 'class="num"') + tx(0, 39, '落袋的') + rc(56, 28, Math.max(1.500, real / m * W), 13, P) + tx(62 + Math.max(1.500, real / m * W), 39, f(real) + ' ' + unit, 'class="num b"'), `他说一年${f(claim)}，真正落袋${f(real)}${unit}`); }
// 估值尺：你估的范围，和对方要的价
export function ruler(lo, hi, price, unit) { const mx = Math.max(hi, price) * 1.12, W = 322, X = v => 4 + v / mx * W, st = [1, 2, 5, 10, 20, 50, 100, 200].find(s => mx / s <= 6) || 500; let b = `<path d="M4 44H${4 + W}" stroke="${N}" stroke-width="1"/>`; for (let v = 0; v <= mx; v += st) b += `<path d="M${X(v)} 44v4" stroke="${N}" stroke-width="1"/>` + tx(X(v), 59, v, 'text-anchor="middle" class="num s"'); b += rc(X(lo), 32, X(hi) - X(lo), 12, A); if (price < lo) b += rc(X(price), 32, X(lo) - X(price), 12, G) + tx((X(price) + X(lo)) / 2, 27, X(lo) - X(price) > 40 ? '余地' : '', 'text-anchor="middle" class="s"'); const px = X(price), an = px > 250 ? 'end' : px < 60 ? 'start' : 'middle'; b += `<path d="M${px} 18V50" stroke="${V}" stroke-width="2"/>` + tx(px + (an === 'end' ? 2 : an === 'start' ? -2 : 0), 12, `要价 ${f(price)}`, `text-anchor="${an}" class="num b"`); return fig(330, 62, b, `你估它值${f(lo)}到${f(hi)}${unit}，要价${f(price)}${unit}`) + `<p class="vcap">蓝色是你估的价值范围，红线是要价。红线在蓝色左边，才有余地。</p>`; }
// 杠杆：跌两成以后，你的那一份还剩多少
export function lever(price, down) { const W = 326, a = down / price, d = .2, left = Math.max(0, down - price * d); return fig(330, 78, tx(2, 11, '现在') + rc(2, 16, a * W, 15, P) + rc(2 + a * W, 16, (1 - a) * W, 15, T) + tx(6, 28, `你的 ${f(down)}`, 'class="num w s"') + tx(2 + a * W + 5, 28, `银行的 ${f(price - down)}`, 'class="num s"') + tx(2, 48, '价格跌两成') + rc(2, 53, left / price * W, 15, P) + rc(2 + left / price * W, 53, (1 - a) * W, 15, T) + rc(2 + (left / price + 1 - a) * W, 53, Math.min(d, 1 - (left / price + 1 - a)) * W, 15, 'none', `stroke="${V}" stroke-dasharray="3 2.500"`) + (left / price * W > 58 ? tx(6, 65, `你剩 ${f(left)}`, 'class="num w s"') : ''), `价格跌两成，你的${f(down)}万剩${f(left)}万`) + `<p class="vcap">价格跌两成，亏的全是你的那份：<b class="num">${f(down)} 万剩 ${f(left)} 万</b>。银行的一分不少。</p>`; }
// 一年大约多少：落袋 + 长大，和随手能买的指数比
export function yearly(real, g) { const mx = Math.max(.16, real + Math.max(0, g) + .01), W = 250, k = v => v / mx * W, tot = real + g; return fig(330, 58, tx(0, 15, '这一笔') + rc(50, 4, k(Math.max(0, real)), 14, P) + rc(50 + k(real), 4, k(Math.max(0, g)), 14, E) + tx(56 + k(real + Math.max(0, g)), 15, `${(tot * 100).toFixed(0)}%`, 'class="num b"') + tx(0, 43, '指数') + rc(50, 32, k(.04), 14, P) + rc(50 + k(.04), 32, k(.04), 14, E) + tx(56 + k(.08), 43, '8%', 'class="num"'), `这一笔每年约${(tot * 100).toFixed(0)}%，指数约8%`) + `<p class="vcap"><i style="background:${P}"></i>到手的钱 <i style="background:${E}"></i>东西自己变大${g < 0 ? `。它每年缩小 ${Math.abs(g * 100).toFixed(0)}%，已经扣掉` : ''}</p>`; }
// 恐慌年：价钱掉了，分红没掉
export function calmDiv(r0, r1) { const W = 236, m = Math.max(r0, r1, 1); return fig(330, 50, tx(0, 15, '报价') + rc(56, 4, r0 / m * W, 13, 'none', `stroke="${T}" stroke-dasharray="3 2.500"`) + rc(56, 4, r1 / m * W, 13, V) + tx(62 + r0 / m * W, 15, `−${Math.round((1 - r1 / r0) * 100)}%`, 'class="num b"') + tx(0, 39, '分红') + rc(56, 28, .62 * W, 13, P) + tx(62 + .62 * W, 39, '照常', 'class="b"'), '报价大跌，分红照常'); }
// 十次里几次：把概率画成点，再把期望值算出来
export function odds(list) { // [{p, vm}]
  const s = [...list].sort((a, b) => b.vm - a.vm), up = Math.round(s[0].p * 20), ev = s.reduce((a, o) => a + o.p * o.vm, 0), n = v => v === 0 ? '归零' : v < 1 ? `剩 ${Math.round(v * 10)} 成` : `变成 ${f(v)} 倍`; let b = ''; for (let i = 0; i < 20; i++) b += `<circle cx="${8 + i * 16.2}" cy="9" r="6" fill="${i < up ? O : 'none'}" stroke="${i < up ? O : T}" stroke-width="1.2"/>`; return fig(326, 18, b, `二十次里约${up}次成`) + `<p class="vcap">二十个这样的机会，大约 <b class="num">${up}</b> 个${n(s[0].vm)}，<b class="num">${20 - up}</b> 个${n(s.at(-1).vm)}。</p><p class="sum num">${s.map(o => `${Math.round(o.p * 100)}% × ${f(o.vm)}`).join(' + ')} = <b>${f(ev)}</b></p><p class="vcap">平均每投 1 块，回来 ${f(ev)} 块。${ev > 1.02 ? '看着划算，但那是玩很多次的平均。你只玩这一次，多半落在没成的那一边。' : '连平均都不赚，更不用说只玩一次。'}</p>`; }
export function dots(n, of, c = O) { let b = ''; for (let i = 0; i < of; i++) b += `<circle cx="${11 + i * 24}" cy="11" r="8" fill="${i < n ? c : 'none'}" stroke="${i < n ? c : T}" stroke-width="1.200"/>`; return fig(of * 24 + 4, 22, b, `${of} 次里大约 ${n} 次`); }

// —— 第一次遇到时讲一次 ——
export const LESSONS = {
  pe: ['市盈率，就是几年回本', '市场先生是个比方：把整个股市想成一个人，天天来报价，报多少全看心情。怎么知道他报得贵不贵？算一算：按公司现在赚钱的速度，几年能赚回买价。16 倍就是 16 年。他高兴时要你等 26 年，害怕时只要 9 年，公司还是同一批公司。'],
  payback: ['先问：多少年能赚回来？', '价钱除以一年落袋的钱，就是回本的年数。12 万的洗衣房一年落袋 1.5 万，要 8 年。这一个除法，能挡住大半的坏主意。'],
  pocket: ['收入、利润、落袋，是三件事', '收银台过的钱是流水。扣掉进货和房租是利润。再扣掉将来换机器、修屋顶的钱，才是能放进你口袋的。只有最后这个数，能替你付生活费。'],
  value: ['价格是你付的，价值是你得到的', '价值没有标准答案，只能估一个范围。懂行的人范围窄，外行的范围宽。所以不要求估得准，只要求要价比范围的下沿还低。差出来的那一截，就是允许自己看错的空间。'],
  loan: ['借钱会把结果放大', '借来的部分，涨跌都算在你头上。先别想涨的时候，看看下面这张图：价格只跌两成，你的本钱会剩多少。'],
  cushion: ['现金垫，用“月”来量', '别看剩多少万，看它够花几个月。够半年，坏消息来了你还能慢慢想；只够一个月，你就只能贱卖东西。'],
  worth: ['两把尺子量两件事', '净资产量的是“你有多少”，资产收入量的是“不上班能活多久”。有人净资产很高，却一天也不敢停下来。走出轮子看的是第二把尺子。'],
  infl: ['同样的日子，每年贵一点', '就算一分钱都没多花，开销每年也会自己涨 3%。反过来，钱放着不动，每年能买到的东西就少 3%。所以光存钱走不出轮子，钱得去干活。'],
  panic: ['价格掉了，公司没掉', '你的基金报价少了一大截，可里面的公司照常开门，今年的分红一分没少。报价是有人愿意出多少，分红是公司真的赚了多少。'],
  dear: ['贵，不等于明天就跌', '市盈率二十几倍，意思是你付的价钱里有一大截是兴奋。它还能再涨，涨多久没人知道。能确定的只有一件事：买得越贵，往后很多年的回报就越薄。这时候看见别人赚得快，是正常的，难受也是正常的。'],
  call: ['为什么会被“强行平仓”', '券商借钱给你，拿你的基金作抵押。基金跌到快要不够还债时，它不会等你，直接替你卖掉还它自己的钱。所以借钱投资的人，会在最低点被迫卖出，哪怕他看对了将来。'],
  growth: ['现在给得少，不等于差', '回报有两部分：每年到手的钱，加上东西自己变大的速度。派 2.5%、每年长 9% 的公司，二十年后分给你的，会超过派 8% 却不长的那一家。'],
  circle: ['看不懂，也是一种答案', '你不在这一行，估价只能估个大概。可以花精力问，可以花精力学，也可以放进“太难了”。最贵的选择，是没看懂却当作看懂了。'],
  punch: ['票上的孔，比钱更少', '钱花掉还会再来，孔打掉就没有了。所以每次都要比较：它是不是比手边最好的那个选择更好？随时能买的指数基金，就是那把及格线，长期大约每年 8%。'],
  odds: ['算概率，别猜故事', '故事越精彩，越要数一数：十个这样的，最后成了几个？把每种结果乘上它的机会，再加起来，就是“期望值”。可是期望值说的是玩一百次的平均，你只玩一次。所以就算算出来划算，也只能放输得起的钱。'],
};
export const TIER = { asset: 1, rat: 1, payself: 1, punch: 1, index: 1, opp: 1, noah: 1, car: 1, envy: 1, deprival: 1, incentive: 1, oxygen: 1, compound: 1, social: 1, frontpage: 1, circle: 1, quadrant: 2, gooddebt: 2, mrmarket: 2, margin: 2, moat: 2, owner: 2, zero: 2, greed: 2, boat: 2, liking: 2, recip: 2, denial: 2, overopt: 2, contrast: 2, authority: 2, toohard: 2, patience: 2, scorecard: 2, selfpity: 2, wonderful: 3, cigar: 3, productive: 3, omission: 3, invert: 3, consistency: 3, stress: 3, availability: 3, twaddle: 3, lolla: 3, worldly: 3 };
export const TIERN = ['', '入门', '进阶', '深水'];
