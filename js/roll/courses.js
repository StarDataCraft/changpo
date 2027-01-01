export const JOBS = [
  { id: 'teacher', n: '中学老师', salary: 15, expense: 9, cash: 5, d: '收入稳，花得少。最顺手的一局。' },
  { id: 'chef', n: '厨师', salary: 16.5, expense: 10.2, cash: 6, d: '存得慢一点，雪堆要看得更准。' },
  { id: 'acct', n: '会计', salary: 20.5, expense: 12.5, cash: 7, d: '钱来得快一些，圈也大一些。' },
  { id: 'dev', n: '程序员', salary: 31, expense: 19.5, cash: 10, d: '挣得多，花得也多，诱惑更贵。' },
  { id: 'doctor', n: '外科医生', salary: 48, expense: 31, cash: 12, d: '人人羡慕的收入，最难填满的圈。' },
];
const T = JOBS[0];
// 一条坡只学一件事。goals 从易到难，三盏灯
export const COURSES = [
  { id: 'snow', at: 1.2, tod: [.10, .30], n: '第一场雪', learn: '先付给自己', years: 6, mix: { tempt: 1, pit: 0 }, gap: .10, first: 1.02, local: .40, rush: 3, rushP: .5, zhou: false, sis: false, weather: 0, job: { ...T, cash: 1 }, brief: '按住，把现金投进雪里。雪厚的地方，同样的钱能滚起更多雪。', goals: [['滚到坡底', m => true], ['平均不到一块钱，买到一块钱的雪', (m) => m.in / m.got < .95], ['一个诱惑都没撞上', m => m.hits === 0]], models: ['payself', 'asset', 'margin'] },
  { id: 'pit', at: 3.4, tod: [.22, .44], n: '看不见的坑', learn: '现金是氧气', years: 7, mix: { tempt: .7, pit: 1.2 }, gap: .16, first: .9, zhou: false, sis: false, weather: 0, B: 15, job: { ...T, cash: 4 }, brief: '坑不会提前说自己有多深。手里的现金够，就能搭桥过去；不够，雪球会碎一块。', goals: [['滚到坡底', () => true], ['至少搭起四座桥', m => m.pitOk >= 4], ['一块雪都没碎', m => m.lost < .01]], models: ['oxygen', 'noah', 'envy'] },
  { id: 'weather', at: 5, tod: [.34, .62], n: '市场先生的天气', learn: '别人恐惧时', years: 9, mix: { tempt: .9, pit: .8 }, gap: .22, first: .8, firstMania: 2.2, sis: true, zhou: false, weather: 1, B: 15, job: { ...T, cash: 4 }, brief: '晴天热闹，雪薄得像冰。暴风雪里没人敢动，雪却最厚。', goals: [['滚到坡底', () => true], ['三分之一以上的钱，投在暴风雪里', m => m.storm / Math.max(1, m.in) >= .333], ['比林姐滚得大', (m, r) => r.worth() > r.sis.B + r.sis.C]], models: ['mrmarket', 'greed', 'patience'] },
  { id: 'fork', at: 9, tod: [.48, .74], ring: 1, n: '岔路口', learn: '他图什么', years: 10, mix: { tempt: .8, pit: .8, book: .5 }, gap: .17, first: .8, sis: true, zhou: false, weather: 0, stops: [1.6, 4.2, 6.8], B: 25, job: { ...T, cash: 6 }, brief: '三门生意，只能选一门，也可以都不选。放大镜只有两次。', goals: [['滚到坡底', () => true], ['没有踩进陷阱', m => m.picks.every(p => !['trap', 'lot'].includes(p.kind))], ['让生意和雪球带来的钱，够付一半开销', (m, r) => r.passive() >= r.expense * .5]], models: ['incentive', 'owner', 'moat', 'deprival'] },
  { id: 'rope', at: 6.4, tod: [.66, .97], n: '老周的绳子', learn: '乘以零', years: 10, mix: { tempt: .9, pit: .7, loan: 2.6 }, gap: .22, first: .8, firstMania: 2, sis: true, zhou: true, weather: 1, B: 25, job: { ...T, cash: 6 }, brief: '老周借了钱，一下就冲到你前面。空中飘着的绳子，跳起来就能抓住。抓不抓，你定。', goals: [['滚到坡底', () => true], ['终点时比老周大', (m, r) => r.worth() > r.zhou.B + r.zhou.C - r.zhou.loan], ['没有被追过债，而且比林姐大', (m, r) => !m.called && r.worth() > r.sis.B + r.sis.C]], models: ['zero', 'gooddebt', 'envy', 'social'] },
  { id: 'long', at: .2, tod: [.02, 1], ring: 1, n: '长坡', learn: '全部用上', years: 20, mix: { tempt: 1, pit: .9, book: .35, loan: .8, double: .22 }, gap: .22, first: .7, sis: true, zhou: true, weather: 1, stops: [2.4, 6.2, 10, 13.8], brief: '二十年，一次滚完。让雪球撑满那个圈，你就自由了。自由得越早，越有空做想做的事。', goals: [['滚到五十岁', () => true], ['自由', (m, r) => !!r.free], ['四十五岁之前自由', (m, r) => r.free && r.free < 45]], models: ['compound', 'rat', 'opp', 'quadrant'], pick: 1 },
];
export const daily = d => { const k = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); return { seed: k, job: JOBS[k % 4], course: { ...COURSES[5], id: 'daily', n: '今天的坡', pick: 0 }, key: k }; };
