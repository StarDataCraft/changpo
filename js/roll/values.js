// 先问这个人想要什么。什么叫“赢”，由他的回答决定，不由游戏决定
const real = r => r.worth() / 1.03 ** (r.x / 1850);
const FAM = ['陪爸妈去看海', '给妈妈过六十大寿', '教孩子骑车', '孩子的第一场演出', '全家开车走一圈', '听爸爸讲他年轻时候', '和孩子搭一座树屋', '陪孩子参加毕业礼', '带爸妈回老家住一阵'];
// 一局里，五种想要的各得了多少
export const vals = r => ({ time: r.passive() / Math.max(.1, r.expense), days: r.m.lived.length + r.m.wish, calm: Math.max(0, r.x / 1850 - r.m.worry), love: r.m.love, family: Math.max(0, real(r)) / r.job.expense });
export const broke = r => ({ debt: r.m.took.loan > 0, kin: r.m.gone.filter(n => FAM.includes(n)).length > 2, job: r.m.off > .35, none: false });
export const isKin = n => FAM.includes(n);
// ok：算过上了；more：过得更满；cap：雪堆横轴的尽头
export const GOALS = [
  { id: 'time', say: '不用定闹钟，今天做什么，自己说了算', n: '时间归自己', ok: 1, more: 1.5, cap: 2.6, unit: '资产够付开销的几成', f: v => `${Math.round(v * 100)}%`, tip: '让雪球撑满那个圈。资产带来的钱够付开销，时间就是你的了。' },
  { id: 'days', say: '该陪的人都陪到了，该过的日子都过了', n: '日子没错过', ok: 6, more: 9, cap: 16, unit: '过了几个好日子', f: v => `${Math.round(v)} 个`, tip: '金色的日子，跳起来就能过上。手里要留一点钱，不然来了也接不住。' },
  { id: 'calm', say: '不管出什么事，心里都不慌', n: '睡得安稳', ok: 15, more: 17.5, cap: 20, unit: '睡得安稳的年数', f: v => `${v.toFixed(1)} 年`, tip: '手里一直留着一个多月的开销，别摔，别欠债。钱少一点没关系。' },
  { id: 'love', say: '在做自己喜欢的事，挣多挣少无所谓', n: '做喜欢的事', ok: 7, more: 10, cap: 16, unit: '做喜欢的事的年数', f: v => `${v.toFixed(1)} 年`, tip: '圈小一半：资产够付一半开销，你就能换去喜欢的工作，工资只剩六成。' },
  { id: 'family', say: '爸妈和孩子，都不用为钱发愁', n: '家人有靠', ok: 22, more: 35, cap: 50, unit: '留下的钱，够家人用几年', f: v => `${Math.round(v)} 年`, tip: '雪球要大，也要稳。最后算的是扣掉涨价以后，真正留下的钱。' },
];
// 二十年滚完，用他自己的尺子说话
export const NEED = { time: ['资产带来的钱，够付全部开销', '够付一倍半'], days: ['过了至少六个好日子', '九个'], calm: ['至少十五年，睡得安稳', '十七年半'], love: ['至少七年，在做喜欢的事', '十年'], family: ['留下的钱，够家人用二十二年', '三十五年'] };
export const headline = (g, v, r) => ({ time: () => r.free ? `${Math.floor(r.free)} 岁，时间归你了` : `五十岁，资产够付 ${Math.round(Math.max(0, v) * 100)}% 的开销`, days: () => v ? `过了 ${v} 个好日子` : '一个好日子都没过上', calm: () => `二十年里，${v.toFixed(0)} 年睡得安稳`, love: () => v ? `做了 ${v.toFixed(0)} 年喜欢的事` : '一直没能去做喜欢的事', family: () => `留下的钱，够家人用 ${Math.round(v)} 年` })[g]();
export const FLOORS = [
  { id: 'debt', say: '不欠别人钱', n: '不欠债', hurt: '你说过，绝不欠债' }, { id: 'kin', say: '爸妈和孩子的大日子', n: '家人的大日子', hurt: '你说过，家人的日子不能丢' }, { id: 'job', say: '手上的工作，不能断太久', n: '工作不断', hurt: '你说过，工作不能断' }, { id: 'none', say: '真要选，都可以让一让', n: '都能让', hurt: '' },
];
export const TEMPERS = [
  { id: 'lazy', say: '懒得管，最好别让我操心' }, { id: 'scared', say: '一听到坏消息就慌，不敢动' }, { id: 'spend', say: '忍不住花，月底总没剩' }, { id: 'wait', say: '喜欢等便宜，愿意花心思' }, { id: 'rush', say: '敢冒险，想快一点' },
];
// 走法：用大白话说。背后是谁的主意，想知道再点开
export const WAYS = {
  bogle: ['省心', '不挑时候，工资到手自动投', '你也就没机会捡到特别便宜的'], graham: ['等便宜', '便宜时下重手，贵了就是不买', '热闹的几年，只能看着'], buffett: ['认准几样', '选准几门好生意，拿很久', '其中一家出事，会很疼'], munger: ['先躲开傻事', '陷阱会提前露馅，诱惑伤得轻', '一辈子只能买两门生意'], kiyosaki: ['多几份收入', '每门生意，每年多付你一些', '雪球自己长得慢一点'],
  dalio: ['哪头都不押死', '好年坏年，起伏都小一些', '特别便宜的时候，也便宜得有限'], kelly: ['敢借，但只借一点', '绳子一次只借两成半，不容易被追债', '借了就有利息'], taleb: ['先留后路', '过坑只付六成，再拿一点去试运气', '平常的年份，长得慢'], marks: ['看冷热', '能看见现在是冷是热，冷的时候多买', '平常的日子，少买一点'], soros: ['赶热闹', '热的时候疯长，破的那一下要跳开', '跳晚了碎掉两成，现实里大多数人都跳晚了'],
  thaler: ['管住手', '过坑的钱自动留好，诱惑伤得轻', '投钱的手慢一些'], baigui: ['热时卖，冷时买', '人人都在买时，自动卖掉一点', '得忍着看别人继续赚'], perkins: ['日子优先', '好日子只花一半的钱，错过的还会再来一次', '雪球长得慢'],
};
