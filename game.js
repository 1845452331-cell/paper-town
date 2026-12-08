// paper-town / game.js: the game layer over the papercraft world: a picture-book HUD (DOM over the canvas), the six
// townsfolk's quizzes (two or three questions each) at CET-4 / CET-6, the twelve folded word cards, the fox's tips, the
// guide map with path-finding, the journal (with the hot-word library) and the level / result sheets. The world itself
// is scene.js; nothing here draws 3D.
import * as THREE from 'three';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

// ---- content: the four districts, their people and their questions ---------------------------------------------------
const ZONES = {
  garden: { name: '邮亭花园', en: 'Post Garden', node: 'g1', at: [-13.4, 5.6], box: [-27, -5, -9.5, 9] },
  cafe: { name: '街角咖啡馆', en: 'Corner Cafe', node: 'c4', at: [12.9, 4.9], box: [9, 0, 19.5, 7.5] },
  library: { name: '钟楼图书馆', en: 'Clock Library', node: 'l2', at: [-2.4, -6.4], box: [-11, -14.5, 4, -5] },
  station: { name: '蒸汽车站', en: 'Steam Station', node: 's2', at: [20.4, -10.6], box: [16, -17, 27, -9] },
  future: { name: '未来实验室', en: 'Future Lab', node: 'f2', at: [8.4, -11.4], box: [5.5, -16, 14, -9.6] },
  green: { name: '全球论坛', en: 'Global Forum', node: 'h4', at: [22.4, 2.9], box: [19.6, -2, 27.5, 5] },
};
// the six levels, in order: a level opens when the one before it is finished
const LEVELS = [
  { id: 'arthur', zone: 'garden', title: '基础词汇' },
  { id: 'mia', zone: 'cafe', title: '固定搭配' },
  { id: 'clara', zone: 'library', title: '长难句拆解' },
  { id: 'henry', zone: 'station', title: '汉译英拼装' },
  { id: 'nova', zone: 'future', title: '热点 · 未来产业' },
  { id: 'leo', zone: 'green', title: '热点 · 全球治理' },
];
const QCOUNT = { arthur: 2, mia: 2, clara: 2, henry: 2, nova: 3, leo: 3 };
const TOTAL = LEVELS.reduce((s, L) => s + QCOUNT[L.id], 0);
// 2026 下半年热点词（已核对）：按主题分组，手账里的"热点词库"页
const HOTWORDS = {
  A: ['the 15th Five-Year Plan 十五五规划', 'industries of the future 未来产业', 'embodied AI 具身智能', 'humanoid robot 人形机器人', 'quantum technology 量子科技', 'biomanufacturing 生物制造', 'hydrogen and nuclear fusion energy 氢能与核聚变能', 'brain-computer interface 脑机接口', '6G 第六代移动通信', 'low-altitude economy 低空经济', 'marine economy 海洋经济', 'digital governance 数字治理', 'economic resilience 经济韧性', 'rural vitalization 乡村振兴', 'emerging industries 新兴产业', 'export credit 出口信贷', 'credit insurance 信用保险', 'CIIE 进博会', 'Canton Fair 广交会', 'CIFTIS 服贸会', 'integrated domestic-foreign trade 内外贸一体化'],
  B: ['inclusive AI AI 普惠', 'token 词元', 'slopaganda AI 低质宣传内容', 'mogging 以貌压人', 'algorithm 算法', 'AI ethics AI 伦理', 'short video industry 短视频行业', 'explosive growth 爆发式增长', 'double-edged sword 双刃剑', 'content creator 内容创作者', 'digital literacy 数字素养', 'deepfake 深度伪造'],
  C: ['carbon neutrality 碳中和', 'carbon emission 碳排放', 'carbon footprint 碳足迹', 'renewable energy 可再生能源', 'sustainable development 可持续发展', 'green transition 绿色转型', 'energy mix 能源结构'],
  D: ['BRICS 金砖国家', 'the 18th BRICS summit 金砖国家领导人第十八次会晤', 'greater BRICS cooperation 大金砖合作', 'APEC 亚太经合组织', 'the Strait of Hormuz 霍尔木兹海峡', 'reopening 重新开放', 'negotiation 谈判', 'agreement 协议', 'handover of remains 遗骸移交', 'the Hump route 驼峰航线', 'summit meeting 元首会晤', 'multilateralism 多边主义', 'the Global South 全球南方'],
  E: ['silver economy 银发经济', 'anti-aging 抗衰老', 'electronic railway invoice 铁路电子发票', 'refund / ticket change 退票 / 改签', 'population aging 人口老龄化', 'fertility rate 生育率'],
};
const HOTNAME = { A: '十五五与未来产业', B: 'AI 与数字生活', C: '绿色低碳', D: '全球治理与外交', E: '社会民生' };
const NPC = {
  arthur: { zone: 'garden', name: 'Arthur', job: '邮递员', hello: 'Good morning! 邮亭今天开门啦，来帮我分两封信吧。', bye: 'That\'s all the post for today. 谢谢你！' },
  mia: { zone: 'cafe', name: 'Mia', job: '咖啡师', hello: 'Welcome! 今天的拿铁刚煮好，先点单吧。', bye: 'Enjoy your coffee! 欢迎再来。' },
  clara: { zone: 'library', name: 'Clara', job: '馆员', hello: 'Shh... 图书馆要安静。长句子别怕，我们把它折开看。', bye: 'The lamps are all lit. 庭院亮起来了。' },
  henry: { zone: 'station', name: 'Henry', job: '站长', hello: 'Tickets, please! 列车时刻表刚换，帮我把告示译成英文。', bye: 'All aboard! 列车准点出发。' },
  nova: { zone: 'future', name: 'Nova', job: '工程师', hello: 'Hi! 欢迎来到未来实验室。先听听这台机器会读什么词。', bye: 'The future is built by those who prepare for it. 未来属于有准备的人。' },
  leo: { zone: 'green', name: 'Leo', job: '外交官', hello: 'Welcome to the Global Forum. 今天的议程是绿色低碳与全球治理。', bye: 'Thank you for your contribution. 感谢你的发言。' },
};
const QUIZ = {
  arthur: [
    { 'CET-4': { type: 'choice', lines: [['Arthur', 'Good morning! I have a parcel for you.'], ['Arthur', 'Could you ______ for it, please?']], ask: '签收包裹用哪个动词？',
        options: ['sign', 'write', 'name', 'mark'], answer: 0, why: 'sign for a parcel = 签收包裹。write 写，name 命名，mark 做标记。', key: 'sign for a parcel' },
      'CET-6': { type: 'choice', lines: [['Arthur', 'Your parcel was sent by ______ mail.'], ['Arthur', 'It should arrive in two days.']], ask: '"快递"用哪个词？',
        options: ['express', 'evident', 'exact', 'extra'], answer: 0, why: 'express mail = 快递；by express 快递寄出。evident 明显的，exact 精确的，extra 额外的。', key: 'express mail' } },
    { 'CET-4': { type: 'choice', lines: [['Arthur', 'The letter is ready to post.'], ['Arthur', 'Don\'t forget to ______ the envelope.']], ask: '把信封"封好"用哪个动词？',
        options: ['seal', 'shut', 'close', 'lock'], answer: 0, why: 'seal the envelope = 把信封封口。shut / close 是"关上"，lock 是"锁上"。', key: 'seal the envelope' },
      'CET-6': { type: 'choice', lines: [['Arthur', 'The post office has ______ a new rule.'], ['Arthur', 'Every parcel must show the sender\'s phone number.']], ask: '"制定规则"用哪个短语？',
        options: ['laid down', 'put down', 'taken down', 'turned down'], answer: 0, why: 'lay down a rule = 制定规则。put down 放下/记下，take down 拆除/记下，turn down 拒绝。', key: 'lay down a rule' } },
  ],
  mia: [
    { 'CET-4': { type: 'choice', lines: [['Mia', 'Good morning! What can I get for you?'], ['You', 'A latte, please. I\'m in a hurry — could I have it ______?']], ask: '"外带"怎么说？',
        options: ['to go', 'to come', 'for go', 'going'], answer: 0, why: 'to go = 外带（美式）；for here = 堂食。', key: 'to go' },
      'CET-6': { type: 'choice', lines: [['Mia', 'This new blend sells like hot cakes.'], ['You', 'Really? I\'d like to ______ it a try.']], ask: '"试一试"用哪个搭配？',
        options: ['give', 'make', 'take', 'do'], answer: 0, why: 'give it a try = 试一试。make / do 不与 a try 搭配。', key: 'give it a try' } },
    { 'CET-4': { type: 'choice', lines: [['Mia', 'Here\'s your latte and a muffin.'], ['You', 'Thanks! How much is it ______?']], ask: '"一共多少钱"用哪个短语？',
        options: ['in total', 'on total', 'at all', 'for all'], answer: 0, why: 'in total = 总共。at all 根本/究竟，for all 尽管。', key: 'in total' },
      'CET-6': { type: 'choice', lines: [['Mia', 'I\'m afraid we\'ve ______ out of oat milk.'], ['Mia', 'Would regular milk do?']], ask: '"用完了"用哪个搭配？',
        options: ['run', 'walked', 'gone', 'taken'], answer: 0, why: 'run out of = 用完。be out of 也可以表示"没有"。', key: 'run out of' } },
  ],
  clara: [
    { 'CET-4': { type: 'chips', sentence: 'The book that I borrowed yesterday is on the desk.', chips: ['The book', 'that I borrowed yesterday', 'is', 'on the desk'], main: [0, 2, 3], sub: [1], subName: '定语从句',
        why: '主干 = The book is on the desk；that I borrowed yesterday 是修饰 book 的定语从句。', key: 'The book that I borrowed yesterday is on the desk.' },
      'CET-6': { type: 'chips', sentence: 'The scientist whose research changed the world was born in a small village.', chips: ['The scientist', 'whose research changed the world', 'was born', 'in a small village'], main: [0, 2, 3], sub: [1], subName: '定语从句',
        why: 'whose 引导定语从句修饰 scientist；主干 = The scientist was born in a small village。', key: 'The scientist whose research changed the world was born in a small village.' } },
    { 'CET-4': { type: 'chips', sentence: 'I will call you as soon as I arrive at the station.', chips: ['I', 'will call', 'you', 'as soon as', 'I arrive at the station'], main: [0, 1, 2], sub: [3, 4], subName: '时间状语从句',
        why: '主干 = I will call you；as soon as I arrive... 是时间状语从句（一……就……）。', key: 'I will call you as soon as I arrive at the station.' },
      'CET-6': { type: 'chips', sentence: 'Although the road was steep, the hikers kept climbing until they reached the top.', chips: ['Although', 'the road was steep', 'the hikers', 'kept climbing', 'until', 'they reached the top'], main: [2, 3], sub: [0, 1], subName: '让步状语从句',
        why: '主干 = the hikers kept climbing；Although the road was steep 是让步状语从句；until they reached the top 是时间状语从句。', key: 'Although the road was steep, the hikers kept climbing until they reached the top.' } },
  ],
  henry: [
    { 'CET-4': { type: 'blocks', cn: '火车准点到达。', blocks: ['The train', 'arrives', 'on time'], answer: 'The train arrives on time.', tip: 'on time = 准时；arrive 是不及物动词，后面不加宾语。' },
      'CET-6': { type: 'blocks', cn: '我期待着很快收到你的来信。', blocks: ['I look forward to', 'hearing from you', 'soon'], answer: 'I look forward to hearing from you soon.', tip: 'look forward to 后接动名词；hear from sb = 收到某人的来信。' } },
    { 'CET-4': { type: 'blocks', cn: '请在车站入口处等我。', blocks: ['Please wait for me', 'at the station entrance'], answer: 'Please wait for me at the station entrance.', tip: 'wait for sb = 等某人；at the entrance = 在入口处。' },
      'CET-6': { type: 'blocks', cn: '正是这位站长的努力让车站保持了整洁。', blocks: ['It was', 'the stationmaster\'s effort', 'that', 'kept the station clean'], answer: 'It was the stationmaster\'s effort that kept the station clean.', tip: 'It was ... that ... 是强调句，强调"站长的努力"。' } },
  ],
  nova: [
    { 'CET-4': { type: 'listen', word: 'humanoid robot', ask: '听录音，选出你听到的词', options: ['humanoid robot', 'quantum technology', 'brain-computer interface', 'low-altitude economy'], answer: 0,
        why: 'humanoid robot = 人形机器人；2026 上半年中国出货超 4 万台，全球占比约 97%。', key: 'humanoid robot' },
      'CET-6': { type: 'listen', word: 'biomanufacturing', ask: '听录音，选出你听到的词', options: ['biomanufacturing', 'bioengineering', 'biodiversity', 'biotechnology'], answer: 0,
        why: 'biomanufacturing = 生物制造（十五五规划里的未来产业之一）。bioengineering 生物工程，biodiversity 生物多样性，biotechnology 生物技术。', key: 'biomanufacturing' } },
    { 'CET-4': { type: 'choice', lines: [['Nova', 'The 15th Five-Year Plan covers 2026 to 2030.'], ['Nova', 'It lists the industries of the ______.']], ask: '"未来产业"用哪个词？',
        options: ['future', 'coming', 'later', 'ahead'], answer: 0, why: 'industries of the future = 未来产业；ahead of time 才是"提前"。', key: 'industries of the future' },
      'CET-6': { type: 'choice', lines: [['Nova', 'Embodied AI is moving from labs into factories.'], ['Nova', 'It is seen as a new ______ of growth.']], ask: '"增长引擎"用哪个词？',
        options: ['engine', 'machine', 'motor', 'tool'], answer: 0, why: 'engine of growth = 增长引擎。machine 机器，motor 马达，tool 工具。', key: 'engine of growth' } },
    { 'CET-4': { type: 'match', ask: '把英文和中文配对（先点左边，再点右边）', pairs: [['embodied AI', '具身智能'], ['humanoid robot', '人形机器人'], ['quantum technology', '量子科技'], ['brain-computer interface', '脑机接口']],
        why: '具身智能 embodied AI；人形机器人 humanoid robot；量子科技 quantum technology；脑机接口 brain-computer interface。' },
      'CET-6': { type: 'match', ask: '把英文和中文配对（先点左边，再点右边）', pairs: [['the 15th Five-Year Plan', '十五五规划'], ['low-altitude economy', '低空经济'], ['marine economy', '海洋经济'], ['digital governance', '数字治理']],
        why: '十五五规划 the 15th Five-Year Plan；低空经济 low-altitude economy；海洋经济 marine economy；数字治理 digital governance。' } },
  ],
  leo: [
    { 'CET-4': { type: 'listen', word: 'carbon neutrality', ask: '听录音，选出你听到的词', options: ['carbon neutrality', 'carbon footprint', 'carbon emission', 'carbon tax'], answer: 0,
        why: 'carbon neutrality = 碳中和；carbon footprint 碳足迹，carbon emission 碳排放，carbon tax 碳税。', key: 'carbon neutrality' },
      'CET-6': { type: 'listen', word: 'multilateralism', ask: '听录音，选出你听到的词', options: ['multilateralism', 'unilateralism', 'bilateralism', 'multiculturalism'], answer: 0,
        why: 'multilateralism = 多边主义；unilateralism 单边主义，bilateralism 双边主义，multiculturalism 多元文化主义。', key: 'multilateralism' } },
    { 'CET-4': { type: 'choice', lines: [['Leo', 'The 18th BRICS summit was held in New Delhi in September 2026.'], ['Leo', 'The members agreed to deepen ______ cooperation.']], ask: '"大金砖合作"用哪个词？',
        options: ['greater', 'larger', 'bigger', 'higher'], answer: 0, why: 'greater BRICS cooperation = 大金砖合作；greater 是"更广、更大"的大金砖。', key: 'greater BRICS cooperation' },
      'CET-6': { type: 'choice', lines: [['Leo', 'After weeks of talks, the two sides reached an ______.'], ['Leo', 'The Strait of Hormuz reopened in August 2026.']], ask: '"协议"用哪个词？',
        options: ['agreement', 'argument', 'arrangement', 'appointment'], answer: 0, why: 'reach an agreement = 达成协议。argument 争论，arrangement 安排，appointment 预约。', key: 'reach an agreement' } },
    { 'CET-4': { type: 'match', ask: '把英文和中文配对（先点左边，再点右边）', pairs: [['carbon neutrality', '碳中和'], ['renewable energy', '可再生能源'], ['green transition', '绿色转型'], ['the Global South', '全球南方']],
        why: '碳中和 carbon neutrality；可再生能源 renewable energy；绿色转型 green transition；全球南方 the Global South。' },
      'CET-6': { type: 'match', ask: '把英文和中文配对（先点左边，再点右边）', pairs: [['BRICS', '金砖国家'], ['multilateralism', '多边主义'], ['summit meeting', '元首会晤'], ['handover of remains', '遗骸移交']],
        why: '金砖国家 BRICS；多边主义 multilateralism；元首会晤 summit meeting；遗骸移交 handover of remains（2026-11-10 成都）。' } },
  ],
};
const CARD = {
  sign: { ph: '/saɪn/', cn: 'n. 标志；v. 签名', ex: 'Please sign here.' },
  parcel: { ph: '/ˈpɑːsl/', cn: 'n. 包裹', ex: 'The parcel arrived this morning.' },
  library: { ph: '/ˈlaɪbrəri/', cn: 'n. 图书馆', ex: 'She studies in the library.' },
  coffee: { ph: '/ˈkɒfi/', cn: 'n. 咖啡', ex: 'A cup of coffee, please.' },
  platform: { ph: '/ˈplætfɔːm/', cn: 'n. 站台', ex: 'The train leaves from platform 1.' },
  bridge: { ph: '/brɪdʒ/', cn: 'n. 桥', ex: 'We walked across the bridge.' },
  embodied: { term: 'embodied AI', ph: '/ɪmˈbɒdid eɪ aɪ/', cn: '具身智能', ex: 'Embodied AI is moving from labs into factories.' },
  humanoid: { term: 'humanoid robot', ph: '/ˈhjuːmənɔɪd ˈrəʊbɒt/', cn: '人形机器人', ex: 'A humanoid robot can sort parcels.' },
  fiveyear: { term: 'the 15th Five-Year Plan', ph: '/ðə ˌfɪftiːnθ ˈfaɪv jɪə plæn/', cn: '十五五规划', ex: 'The 15th Five-Year Plan covers 2026 to 2030.' },
  brics: { term: 'BRICS', ph: '/brɪks/', cn: '金砖国家', ex: 'The 18th BRICS summit was held in New Delhi.' },
  carbon: { term: 'carbon neutrality', ph: '/ˈkɑːbən ˌnjuːtrəˈlɪti/', cn: '碳中和', ex: 'Carbon neutrality means net-zero emissions.' },
  hormuz: { term: 'the Strait of Hormuz', ph: '/ðə streɪt əv ˈhɔːmʊz/', cn: '霍尔木兹海峡', ex: 'The Strait of Hormuz reopened in August 2026.' },
};
const TIPS = [
  ['Practice makes perfect.', '熟能生巧。'],
  ['Every day is a new page.', '每一天都是新的一页。'],
  ['Look before you leap.', '三思而后行。'],
  ['Slow and steady wins the race.', '稳扎稳打。'],
];
const THINGS = {
  postbox: ['邮筒 POST', 'post 作名词是"邮件"，作动词是"邮寄"：post a letter 寄信。'],
  signpost: ['路标 SIGNPOST', 'sign 是"标志 / 签名"，post 是"柱子"：路标就是一根带标志的柱子。'],
  board: ['语法公告栏', '定语从句常由 that / which / who / whose 引导；看到 whose，就找它修饰的那个名词。'],
};
// the guide map's footpath graph: every node is a spot the hero can stand on, every edge a straight walk between two
const NODES = { g0: [-11.6, 7.6], g1: [-13.4, 5.6], b0: [-6, 6.4], b1: [-2.2, 5.2], b2: [4, -3.2], e0: [9, -5.8], e1: [13.5, -9.5], s0: [16.4, -12.4], s1: [18.0, -11.4], s2: [20.4, -10.6],
  c0: [11.2, -5.6], c1: [9.8, -1.4], c2: [10.4, 3.0], c3: [12.2, 4.4], c4: [12.9, 4.9], l0: [1.6, -5.6], l1: [-0.6, -6.8], l2: [-2.4, -6.4],
  f0: [9.2, -7.4], f1: [9.5, -10.2], f2: [8.6, -11.2], r0: [17.6, -8.8], h0: [19.3, -6.4], h1: [19.6, -2.6], h2: [19.9, 0.8], h3: [20.9, 2.6], h4: [22.4, 3.0] };
const EDGES = [['g0', 'g1'], ['g0', 'b0'], ['g1', 'b0'], ['b0', 'b1'], ['b1', 'b2'], ['b2', 'e0'], ['e0', 'e1'], ['e1', 's0'], ['s0', 's1'], ['s1', 's2'], ['e1', 'c0'], ['c0', 'c1'], ['c1', 'c2'], ['c2', 'c3'], ['c3', 'c4'], ['b2', 'l0'], ['l0', 'l1'], ['l1', 'l2'],
  ['e0', 'f0'], ['f0', 'f1'], ['f1', 'f2'], ['e1', 'r0'], ['r0', 'h0'], ['h0', 'h1'], ['h1', 'h2'], ['h2', 'h3'], ['h3', 'h4']];

export function createGame(H, { interact, cards, lamps, halos = [], train, railLine, lines, life, flags }) {
  const Q = new URLSearchParams(location.search);
  const CAPTURE = Q.has('capture') && !Q.has('hud');       // captures and measurements see the bare world
  const hud = $('#hud'), cover = $('#cover'), bubble = $('#bubble'), quiz = $('#quiz'), panel = $('#panel'), result = $('#result'), actBtn = $('#act');
  const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const KEY = TOUCH ? '点右下角红钮' : '按 <kbd>E</kbd>';
  const state = { level: Q.get('lv') === 'CET-6' ? 'CET-6' : 'CET-4', score: 0, done: { arthur: 0, mia: 0, clara: 0, henry: 0, nova: 0, leo: 0 }, got: [], tips: [], sound: true, zone: 'garden', started: false, lamps: 0, finished: false, sel: 0 };
  const levelIndex = (id) => LEVELS.findIndex((L) => L.id === id);
  const unlocked = (i) => LEVELS.slice(0, i).every((L) => state.done[L.id] >= QCOUNT[L.id]);
  const firstOpen = () => { const i = LEVELS.findIndex((L, k) => unlocked(k) && state.done[L.id] < QCOUNT[L.id]); return i < 0 ? LEVELS.length - 1 : i; };
  const canSpeak = 'speechSynthesis' in window;
  const hero = () => H.hero.group.position;
  let qz = null, bubbleTimer = 0, bubbleSticky = '', routeState = null, near = null, foxCool = 0, zoneClock = 0, trainT = -1, mapDot = null, typing = false;
  const railZ = (x) => { const p = railLine.pts; for (let i = 0; i < p.length - 1; i++) if (x <= p[i + 1][0]) { const t = Math.min(1, Math.max(0, (x - p[i][0]) / Math.max(1e-6, p[i + 1][0] - p[i][0]))); return p[i][1] + (p[i + 1][1] - p[i][1]) * t; } return p[p.length - 1][1]; };
  const railOff = train ? train.h.group.position.z - railZ(train.h.group.position.x) : 0;

  // ---- sound: Web Speech for the English, two tiny Web Audio blips; the harness's paper flaps are muted with the toggle
  let AC = null;
  const blip = (freq, dur = 0.16, type = 'sine') => {
    if (!state.sound || CAPTURE) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(AC.destination); o.start(); o.stop(t + dur + 0.03);
    } catch { /* no audio device: play on silently */ }
  };
  const speak = (text) => { if (!state.sound || CAPTURE || !('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.9; speechSynthesis.speak(u); } catch { /* unsupported */ } };
  const flap0 = H.recordFlap, step0 = H.recordStep;
  H.recordFlap = (e) => { if (state.sound && flap0) flap0(e); };
  H.recordStep = (e) => { if (state.sound && step0) step0(e); };

  // ---- the bubble (one line of picture-book narration) and the status capsule -----------------------------------------
  const say = (html, sec = 4.6) => { bubble.innerHTML = html; bubble.hidden = false; bubbleTimer = sec; bubbleSticky = ''; };
  const sticky = (html) => { if (bubbleTimer > 0 || quiz.hidden === false || !hudOn()) return; if (bubbleSticky !== html) { bubbleSticky = html; bubble.innerHTML = html; bubble.hidden = false; } };
  const clearSticky = () => { if (bubbleSticky) { bubbleSticky = ''; bubble.hidden = true; } };
  const progress = () => LEVELS.reduce((s, L) => s + state.done[L.id], 0);
  const refresh = () => {
    $('#zone').textContent = ZONES[state.zone].name;
    const lv = $('#lv'); lv.textContent = state.level; lv.classList.toggle('cet6', state.level === 'CET-6');
    const L = LEVELS[state.sel] || LEVELS[0];
    $('#prog').textContent = `第 ${state.sel + 1} 关 ${state.done[L.id]}/${QCOUNT[L.id]}`;
    $('#cards').textContent = `${state.got.length}/${cards.length}`;
    $('#score').textContent = state.score;
    $('[data-act="sound"]').classList.toggle('off', !state.sound);
  };
  const hudOn = () => !CAPTURE && state.started;

  // ---- the quiz panel ------------------------------------------------------------------------------------------------
  const setLamps = (n) => {
    const was = state.lamps; state.lamps = n;
    lamps.forEach((h, i) => h.pivot.children[0].traverse((m) => m.userData.setGlow?.(i < n ? 1.9 : 0.02)));
    halos.forEach((o, i) => { o.to = i < n ? 1 : 0; });
    if (n > was) { H.recordFlap({ size: 0.2, up: true, distance: 5 }); blip(880, 0.22, 'triangle'); }
  };
  const startTrain = () => { if (trainT >= 0) return; trainT = 0; if (life && train.node.userData.chimney) life.puffs({ at: [train.node.userData.chimney], perEmitter: 9, life: 3.4, rise: 0.95, size: [0.3, 1.0], drift: 0.5, colors: ['#fbf6ea', '#efe6d4'] }); };
  const finish = () => {
    state.finished = true;
    result.innerHTML = `<div class="sheet paper"><h2>漫游完成</h2><p>六个街区、${TOTAL} 道关卡全部通过。</p>
      <div class="nums"><span><b>${state.score}</b>积分</span><span><b>${state.got.length}/${cards.length}</b>词卡</span><span><b>${state.level}</b>难度</span></div>
      <p>折纸蒸汽小火车已经鸣笛出发，<br>回到蒸汽车站看看它吧。</p>
      <div class="row" style="justify-content:center;margin-top:10px"><button class="big" data-act="again">再逛逛</button></div>
      <div id="stamp">${state.level}<br>PASS<small>纸上小镇</small></div></div>`;
    result.hidden = false; blip(660, 0.3, 'triangle'); setTimeout(() => blip(880, 0.4, 'triangle'), 180);
  };
  const levelDone = (i) => {                               // one level finished: the sheet offers the next one
    const L = LEVELS[i], next = LEVELS[i + 1];
    if (!next) return finish();
    H.hero.moods?.cheer?.(1.1);
    result.innerHTML = `<div class="sheet paper"><h2>第 ${i + 1} 关完成</h2><p>${L.title} · ${ZONES[L.zone].name}（${NPC[L.id].name}）</p>
      <div class="nums"><span><b>${state.score}</b>积分</span><span><b>${state.got.length}/${cards.length}</b>词卡</span></div>
      <p>下一关：<b>${next.title}</b><br>${ZONES[next.zone].name} · 去找 ${NPC[next.id].name}</p>
      <div class="row" style="justify-content:center;margin-top:10px"><button class="big" data-act="tonext">去下一关</button><button class="big ghost" data-act="again">再逛逛</button></div></div>`;
    result.hidden = false; blip(660, 0.3, 'triangle'); setTimeout(() => blip(880, 0.4, 'triangle'), 180);
  };
  const closeQuiz = () => { qz = null; quiz.hidden = true; refresh(); };
  const nextQuestion = () => {
    const id = qz.id;
    if (id === 'review') {
      if (qz.n + 1 >= qz.review.length) { closeQuiz(); H.hero.moods?.cheer?.(1); say('复习完成！<em>中文 → 英文</em> 这一轮全过了。', 4); return; }
      qz = { ...qz, n: qz.n + 1, first: true, step: 0, pick: [], solved: false, wrong: [] };
      return drawQuiz();
    }
    if (state.done[id] >= QCOUNT[id]) {
      const i = levelIndex(id);
      closeQuiz(); say(`${NPC[id].name}：${NPC[id].bye}`);
      if (!state.finished) setTimeout(() => levelDone(i), 900);
      return;
    }
    qz = { id, n: state.done[id], first: true, step: 0, pick: [], solved: false, wrong: [] };
    drawQuiz();
  };
  const reward = () => {                                   // one question solved: score it, then the district's own finale
    const id = qz.id, gain = qz.first ? 40 : 20;
    state.score += gain;
    if (id !== 'review') {
      state.done[id]++;
      if (id === 'clara') setLamps(state.lamps + 1);
      if (id === 'henry' && state.done.henry >= QCOUNT.henry) startTrain();
    }
    H.hero.moods?.happy?.(2.2);
    qz.solved = true; qz.gain = gain; refresh();
  };
  const qOf = () => (qz.id === 'review' ? qz.review[qz.n] : QUIZ[qz.id][qz.n][state.level]);
  const shuffled = (n, seed) => {                              // a fixed shuffle, so the right-hand column never changes under the player
    const a = [...Array(n).keys()]; let s = seed * 2654435761 % 2147483647;
    for (let i = n - 1; i > 0; i--) { s = (s * 1103515245 + 12345) & 0x7fffffff; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a.every((v, i) => v === i) ? a.slice(1).concat(a[0]) : a;
  };
  const drawQuiz = () => {
    const id = qz.id, q = qOf(), who = id === 'review' ? { name: '复习', job: '中文 → 英文' } : NPC[id], total = id === 'review' ? qz.review.length : QCOUNT[id];
    const head = `<h3><span>${who.name} · ${who.job}</span><span>第 ${qz.n + 1}/${total} 题 · ${state.level}</span></h3>`;
    const row = (extra = '') => `<div class="row">${extra}<button class="ghost" data-act="close">离开</button></div>`;
    let body = '';
    if (q.type === 'choice' || q.type === 'listen') {
      body = `${(q.lines || []).map(([s, t]) => `<p>${s === 'You' ? '<i>You</i>' : esc(s)}: ${esc(t).replace('______', '<span class="blank">______</span>')}</p>`).join('')}
        ${q.type === 'listen' ? `<p>${canSpeak ? '听录音作答；点"再听一次"可以重听。' : `你的浏览器不支持朗读，词形是：<b>${esc(q.word)}</b>`}</p>` : ''}</div><div class="ask">${esc(q.ask)}</div>
        ${q.type === 'listen' ? '<div class="row" style="justify-content:center;margin:0 0 8px"><button class="ghost" data-act="listen">再听一次</button></div>' : ''}
        <div class="opts">${q.options.map((o, i) => `<button class="opt" data-i="${i}"><b>${'ABCD'[i]}</b>${esc(o)}</button>`).join('')}</div>`;
      body = `<div class="say">${body}`;
    } else if (q.type === 'match') {
      if (!qz.right) { qz.right = shuffled(q.pairs.length, id.length * 31 + qz.n * 7 + state.level.length); qz.left = -1; qz.rightPick = -1; qz.matched = []; }
      body = `<div class="ask">${esc(q.ask)}</div><div class="matchwrap">
        <div class="match">${q.pairs.map(([en], i) => `<button class="blk${qz.left === i ? ' on' : ''}${qz.matched.includes(i) ? ' ok' : ''}" data-l="${i}"${qz.matched.includes(i) ? ' disabled' : ''}>${esc(en)}</button>`).join('')}</div>
        <div class="match">${qz.right.map((j) => `<button class="blk${qz.rightPick === j ? ' on' : ''}${qz.matched.includes(j) ? ' ok' : ''}" data-r="${j}"${qz.matched.includes(j) ? ' disabled' : ''}>${esc(q.pairs[j][1])}</button>`).join('')}</div></div>`;
    } else if (q.type === 'chips') {
      const ask = qz.step === 0 ? '第 1 步：点出主干（主语 + 谓语 + 宾语 / 表语）' : `第 2 步：点出${q.subName}`;
      body = `<div class="say"><p>${esc(q.sentence)}</p></div><div class="ask">${ask}</div>
        <div class="chips">${q.chips.map((c, i) => `<button class="chip${qz.pick.includes(i) ? ' on' : ''}${qz.wrong.includes(i) ? ' no' : ''}" data-i="${i}">${esc(c)}</button>`).join('')}</div>`;
    } else {
      const pool = q.blocks.map((b, i) => ({ b, i })).filter(({ i }) => !qz.pick.includes(i));
      body = `<div class="say"><p>中文：${esc(q.cn)}</p></div><div class="ask">${typing ? '手打模式：把英文句子打出来' : '点词块拼成英文句子（点一下放回 / 取回）'}</div>
        ${typing ? `<input id="typed" value="${esc(qz.pick.map((i) => q.blocks[i]).join(' '))}" placeholder="type the English sentence" autocomplete="off" spellcheck="false">`
    : `<div class="blocks pick">${qz.pick.map((i) => `<button class="blk on" data-i="${i}">${esc(q.blocks[i])}</button>`).join('') || '<i style="color:#a8998a;font-size:14px">把词块点到这里</i>'}</div>
        <div class="blocks">${pool.map(({ b, i }) => `<button class="blk" data-i="${i}">${esc(b)}</button>`).join('')}</div>`}`;
    }
    const direct = q.type === 'choice' || q.type === 'listen' || q.type === 'match';
    const tail = qz.solved ? `<div class="why">${esc(q.why || q.tip)} <b>+${qz.gain}</b></div>${row('<button data-act="next">继续</button>')}`
      : row(direct ? '' : `${q.type === 'blocks' ? `<button class="ghost" data-act="mode">${typing ? '词块模式' : '手打模式'}</button>` : ''}<button data-act="check">确认</button>`);
    quiz.innerHTML = head + body + tail;
    if (typing) { const inp = $('#typed'); inp?.focus(); inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); e.stopPropagation(); }); }
  };
  const check = () => {
    const q = qOf();
    if (q.type === 'chips') {
      const want = qz.step === 0 ? q.main : q.sub, got = qz.pick.slice().sort((a, b) => a - b);
      if (got.length === want.length && want.every((v, i) => got[i] === v)) { qz.pick = []; qz.wrong = []; blip(620); if (qz.step === 0) { qz.step = 1; qz.first = qz.first && true; drawQuiz(); say(`主干找对了。再点出${q.subName}。`, 3.2); } else { reward(); drawQuiz(); speak(q.key); } }
      else { qz.wrong = qz.pick.slice(); qz.pick = []; qz.first = false; blip(180, 0.2, 'triangle'); drawQuiz(); }
      return;
    }
    const text = typing ? ($('#typed')?.value || '') : qz.pick.map((i) => q.blocks[i]).join(' ');
    if (norm(text) === norm(q.answer)) { reward(); drawQuiz(); speak(q.answer); blip(620); }
    else { qz.first = false; blip(180, 0.2, 'triangle'); drawQuiz(); say(`还差一点：语序或词形再想想（中文：${esc(q.cn)}）。`, 3.4); }
  };
  quiz.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !qz) return;
    const q = qOf(), act = b.dataset.act, i = b.dataset.i == null ? -1 : +b.dataset.i;
    if (act === 'close') return closeQuiz();
    if (act === 'next') return nextQuestion();
    if (act === 'check') return check();
    if (act === 'listen') return speak(q.word);
    if (act === 'mode') { typing = !typing; if (typing) qz.pick = []; return drawQuiz(); }
    if (qz.solved) return;
    if (q.type === 'choice' || q.type === 'listen') {
      if (i === q.answer) { b.classList.add('ok'); quiz.querySelectorAll('.opt').forEach((o) => (o.disabled = true)); reward(); blip(620); speak(q.key || q.word); quiz.querySelector('.row').insertAdjacentHTML('afterbegin', '<button data-act="next">继续</button>'); quiz.querySelector('.opts').insertAdjacentHTML('afterend', `<div class="why">${esc(q.why)} <b>+${qz.gain}</b></div>`); }
      else { b.classList.add('no'); qz.first = false; blip(180, 0.2, 'triangle'); }
    } else if (q.type === 'match') {
      const l = b.dataset.l == null ? -1 : +b.dataset.l, r = b.dataset.r == null ? -1 : +b.dataset.r;
      if (l >= 0) { if (qz.matched.includes(l)) return; qz.left = qz.left === l ? -1 : l; }
      else if (r >= 0) { if (qz.matched.includes(r)) return; qz.rightPick = r; }
      blip(420, 0.06);
      if (qz.left >= 0 && qz.rightPick >= 0) {
        if (qz.left === qz.rightPick) { qz.matched.push(qz.left); blip(620); speak(q.pairs[qz.left][0]); if (qz.matched.length === q.pairs.length) { reward(); say('全部配对正确！', 2.6); } }
        else { qz.first = false; blip(180, 0.2, 'triangle'); say('这一对不对，换一个试试。', 2.4); }
        qz.left = -1; qz.rightPick = -1;
      }
      drawQuiz();
    } else if (q.type === 'chips') {
      if (qz.pick.includes(i)) qz.pick = qz.pick.filter((v) => v !== i); else qz.pick.push(i);
      qz.wrong = []; blip(420, 0.06); drawQuiz();
    } else {
      if (qz.pick.includes(i)) qz.pick = qz.pick.filter((v) => v !== i); else qz.pick.push(i);
      blip(420, 0.06); drawQuiz();
    }
  });
  const openQuiz = (id) => {
    const li = levelIndex(id);
    if (li > 0 && !unlocked(li)) { const L = LEVELS[li - 1]; say(`这一关还没开放：先完成 <em>第 ${li} 关 · ${L.title}</em>（${NPC[L.id].name}）。`, 4.4); return; }
    if (state.done[id] >= QCOUNT[id]) { say(`${NPC[id].name}：${NPC[id].bye}`); if (id === 'henry') startTrain(); return; }
    const n = state.done[id];
    qz = { id, n, first: true, step: 0, pick: [], solved: false, wrong: [] };
    typing = false; bubble.hidden = true; bubbleSticky = ''; panel.hidden = true;
    const q = qOf();
    if (q.type === 'listen') speak(q.word);
    else if (q.type !== 'blocks') speak(q.type === 'chips' ? q.sentence : q.lines.map(([, t]) => t.replace('______', 'hmm')).join(' '));
    drawQuiz(); quiz.hidden = false;
  };
  // ---- the review round: five "Chinese -> English" questions drawn from the word cards picked up so far ---------------
  const openReview = () => {
    const pool = (state.got.length >= 5 ? state.got : Object.keys(CARD)).slice();
    const pickd = [];
    for (let i = 0; i < 5 && pool.length; i++) pickd.push(pool.splice(Math.floor((state.tips.length + i * 7 + state.score) % pool.length), 1)[0]);
    const others = Object.keys(CARD);
    const review = pickd.map((w, k) => {
      const term = CARD[w].term || w, wrong = others.filter((o) => o !== w).sort((a, b) => ((a.charCodeAt(0) + k * 13) % 7) - ((b.charCodeAt(0) + k * 13) % 7)).slice(0, 3).map((o) => CARD[o].term || o);
      const options = [term, ...wrong], shift = (k * 3 + 1) % 4, answer = shift;   // the right one is not always A
      return { type: 'choice', ask: `「${CARD[w].cn}」的英文是？`, options: options.map((_, i) => options[(i + shift) % 4]), answer, why: `${term} ${CARD[w].ph} ${CARD[w].cn}。${CARD[w].ex}`, key: term };
    });
    if (!review.length) return;
    qz = { id: 'review', n: 0, first: true, step: 0, pick: [], solved: false, wrong: [], review };
    typing = false; bubble.hidden = true; bubbleSticky = ''; panel.hidden = true;
    drawQuiz(); quiz.hidden = false;
  };

  // ---- the journal (collected word cards and tips) and the guide map ---------------------------------------------------
  const drawBook = () => {
    const rows = state.got.map((w) => `<div class="card"><b>${esc(CARD[w].term || w)}</b> <i>${CARD[w].ph}</i> ${esc(CARD[w].cn)}<br><i>${esc(CARD[w].ex)}</i></div>`).join('');
    const tips = state.tips.map((t) => `<div class="card">${esc(TIPS[t][0])}<br><i>${esc(TIPS[t][1])}</i></div>`).join('');
    const prog = LEVELS.map((L, i) => `<div class="card">第 ${i + 1} 关 · ${L.title} <i>（${ZONES[L.zone].name} · ${NPC[L.id].name}）</i>：${state.done[L.id]}/${QCOUNT[L.id]}${unlocked(i) ? '' : ' <i>· 未解锁</i>'}</div>`).join('');
    const hot = Object.keys(HOTWORDS).map((k) => `<div class="card"><b>${k} · ${HOTNAME[k]}</b><br>${HOTWORDS[k].map((w) => esc(w)).join('；')}</div>`).join('');
    panel.innerHTML = `<h3><span>纸艺手账</span><button data-act="close">关闭</button></h3>${prog}${rows || '<div class="empty">还没有词卡：走近发光的折纸词卡就会自动拾取。</div>'}${tips}<h3 style="margin-top:10px"><span>热点词库 · 2026 下半年</span></h3>${hot}`;
  };
  const mapSvg = () => {
    const poly = (pts, stroke, w, extra = '') => `<polyline points="${pts.map(([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
    const L = lines, dots = Object.keys(ZONES).map((k) => { const [x, z] = ZONES[k].at, n = LEVELS.find((l) => l.zone === k).id;
      return `<g data-zone="${k}" style="cursor:pointer"><circle cx="${x}" cy="${z - 2}" r="2.6" fill="${state.done[n] >= QCOUNT[n] ? '#8fb06a' : '#c23a2c'}" stroke="#fbf4e6" stroke-width="0.6"/><text x="${x}" y="${z - 4.6}" font-size="2.3" text-anchor="middle" fill="#3b2616">${ZONES[k].name}</text></g>`; }).join('');
    const cs = cards.map((c) => `<rect x="${c.x - 0.8}" y="${c.z - 2 - 0.8}" width="1.6" height="1.6" transform="rotate(45 ${c.x} ${c.z - 2})" fill="${state.got.includes(c.word) ? '#c9c0ae' : '#f2c14a'}" stroke="#3b2616" stroke-width="0.25"/>`).join('');
    return `<svg viewBox="-27 -23 60 38" xmlns="http://www.w3.org/2000/svg">${poly(L.stream.pts, '#62aaa3', 4.2)}${poly(L.rail.pts, '#6e5c52', 0.7, 'stroke-dasharray="1.4 0.9"')}
      ${[L.west, L.east, L.branch, L.cafe, L.library, L.future, L.green].map((l) => poly(l.pts, '#f0e6ca', 2.6)).join('')}${cs}${dots}<circle id="mapdot" cx="0" cy="0" r="1.3" fill="#3f74ad" stroke="#fbf4e6" stroke-width="0.5"/></svg>`;
  };
  const drawMap = () => {
    panel.innerHTML = `<h3><span>小镇导览 · 寻路</span><button data-act="close">关闭</button></h3>${mapSvg()}
      <div class="zones">${LEVELS.map((l, i) => `<button class="zone${state.done[l.id] >= QCOUNT[l.id] ? ' done' : ''}" data-zone="${l.zone}">${i + 1}. ${ZONES[l.zone].name}<small>${l.title} · 去找 ${NPC[l.id].name}${unlocked(i) ? '' : '（未解锁）'}</small></button>`).join('')}</div>`;
    mapDot = panel.querySelector('#mapdot');
  };
  const route = (from, to) => {                              // Dijkstra over the footpath graph
    const dist = {}, prev = {}, open = new Set(Object.keys(NODES));
    for (const k of open) dist[k] = Infinity;
    dist[from] = 0;
    while (open.size) {
      let u = null; for (const k of open) if (u === null || dist[k] < dist[u]) u = k;
      open.delete(u); if (u === to) break;
      for (const [a, b] of EDGES) { const v = a === u ? b : b === u ? a : null; if (!v || !open.has(v)) continue; const d = dist[u] + Math.hypot(NODES[u][0] - NODES[v][0], NODES[u][1] - NODES[v][1]); if (d < dist[v]) { dist[v] = d; prev[v] = u; } }
    }
    const out = []; for (let k = to; k; k = prev[k]) out.unshift(NODES[k]);
    return out;
  };
  const goTo = (zone) => {
    const p = hero(), start = Object.keys(NODES).reduce((a, k) => (Math.hypot(NODES[k][0] - p.x, NODES[k][1] - p.z) < Math.hypot(NODES[a][0] - p.x, NODES[a][1] - p.z) ? k : a), 'g0');
    routeState = { pts: route(start, ZONES[zone].node), i: 0, t: 0, x: p.x, z: p.z, zone };
    panel.hidden = true; say(`跟着石板路去 <em>${ZONES[zone].name}</em>，按任意方向键可以自己走。`, 3.6);
  };
  panel.addEventListener('click', (e) => {
    const z = e.target.closest('[data-zone]')?.dataset.zone; if (z) return goTo(z);
    if (e.target.closest('[data-act="close"]')) panel.hidden = true;
  });

  // ---- the things you can talk to ---------------------------------------------------------------------------------------
  const promptOf = (it) => it.kind === 'npc' ? `${KEY} 与 <em>${NPC[it.id].name}</em> 对话 · ${NPC[it.id].job}（${state.done[it.id]}/${QCOUNT[it.id]}）`
    : it.kind === 'fox' ? '小狐狸在看你：再走近一点，它会跳起来说一句英文' : `${KEY} 看看 <em>${THINGS[it.id][0]}</em>`;
  const cheer = () => {
    const it = interact.find((q) => q.id === 'fox'); if (!it) return;
    const t = state.tips.length % TIPS.length; state.tips.push(t); foxCool = 9;
    say(`小狐狸：<em>${esc(TIPS[t][0])}</em> <i>${esc(TIPS[t][1])}</i>`, 5); speak(TIPS[t][0]); blip(520, 0.12, 'triangle');
    it.cheer = 0.75;
  };
  const act = (it) => {
    if (!it) return;
    if (it.kind === 'npc') return openQuiz(it.id);
    if (it.kind === 'fox') return cheer();
    say(`<em>${esc(THINGS[it.id][0])}</em>：${esc(THINGS[it.id][1])}`, 6);
  };
  const pick = (c) => {
    const i = cards.indexOf(c); if (i < 0 || state.got.includes(c.word)) return;
    const w = CARD[c.word].term || c.word;
    state.got.push(c.word); state.score += 30; H.fold(c.h, false, 0);
    H.hero.moods?.happy?.(2.4);
    say(`拾取词卡 <em>${esc(w)}</em> <i>${CARD[c.word].ph} ${esc(CARD[c.word].cn)}</i> — ${esc(CARD[c.word].ex)} <b>+30</b>`, 6);
    speak(`${w}. ${CARD[c.word].ex}`); blip(700, 0.2, 'triangle'); refresh();
  };

  // ---- input: E for the nearest thing, a click on a thing, the tool buttons --------------------------------------------
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!quiz.hidden) closeQuiz(); panel.hidden = true; return; }
    if (['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { routeState = null; window.__papercraft?.steer(null); }
    if ((e.key === 'e' || e.key === 'E') && hudOn() && quiz.hidden) act(near);
  });
  const v = new THREE.Vector3();
  let down = null;
  addEventListener('pointerdown', (e) => { down = e.target === H.renderer?.domElement ? [e.clientX, e.clientY] : null; });
  addEventListener('pointerup', (e) => {
    if (!hudOn() || !down || e.target !== H.renderer?.domElement || !quiz.hidden || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    let best = null, bd = 52;
    for (const it of interact) { const y = it.kind === 'npc' ? 2.4 : 1.1; v.set(it.x, y, it.z).project(H.camera); const sx = (v.x * 0.5 + 0.5) * innerWidth, sy = (-v.y * 0.5 + 0.5) * innerHeight, d = Math.hypot(sx - e.clientX, sy - e.clientY); if (d < bd) { bd = d; best = it; } }
    if (best) act(best);
  });
  // ---- touch: the paper stick steers him, the round button is the E key (tapping a townsperson on the canvas works too)
  const stick = $('#stick');
  if (TOUCH && stick && actBtn) {
    const knob = stick.querySelector('i');
    let sid = null, cx = 0, cy = 0;
    const move = (e) => {
      const dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy), k = l ? Math.min(l, 38) / l : 0;
      knob.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`;
      routeState = null;                                    // a hand on the stick ends the guide route
      if (l < 8) window.__papercraft?.steer(null); else window.__papercraft?.steer(dx, dy);
    };
    stick.addEventListener('pointerdown', (e) => { sid = e.pointerId; try { stick.setPointerCapture(sid); } catch { /* older browsers */ } const b = stick.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; move(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === sid) { move(e); e.preventDefault(); } });
    const end = (e) => { if (e.pointerId !== sid) return; sid = null; knob.style.transform = ''; window.__papercraft?.steer(null); };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    actBtn.addEventListener('click', () => { if (hudOn() && quiz.hidden) act(near); });
  }
  $('#tools').addEventListener('click', (e) => {
    const act2 = e.target.closest('button')?.dataset.act; if (!act2) return;
    if (act2 === 'map') { if (panel.hidden || !panel.querySelector('svg')) drawMap(); panel.hidden = !panel.hidden; }
    else if (act2 === 'book') { if (panel.hidden || panel.querySelector('svg')) drawBook(); panel.hidden = !panel.hidden; }
    else if (act2 === 'sound') { state.sound = !state.sound; if (!state.sound) { try { speechSynthesis?.cancel(); } catch { /* none */ } } refresh(); }
    else if (act2 === 'review') openReview();
    else if (act2 === 'cover') { paintCover(); cover.hidden = false; }
  });
  $('#lv').addEventListener('click', () => { state.level = state.level === 'CET-4' ? 'CET-6' : 'CET-4'; refresh(); say(`难度切换为 <em>${state.level}</em>：还没答的题会换成${state.level === 'CET-6' ? '六级' : '四级'}版本。`, 3.6); });
  result.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="again"]')) result.hidden = true;
    else if (e.target.closest('[data-act="tonext"]')) {
      result.hidden = true; const next = LEVELS[state.sel + 1];
      if (next) { state.sel = levelIndex(next.id); refresh(); goTo(next.zone); }
    }
  });
  // the cover: six level buttons (a locked one is greyed out), then "开始漫游" walks him to the chosen district
  const paintCover = () => {
    const box = $('#levels'); if (!box) return;
    box.innerHTML = LEVELS.map((L, i) => `<button data-level="${i}" class="${i === state.sel ? 'on' : ''}${unlocked(i) ? '' : ' locked'}"${unlocked(i) ? '' : ' disabled'}><b>${i + 1}</b>${L.title}<small>${ZONES[L.zone].name}${state.done[L.id] >= QCOUNT[L.id] ? ' ✓' : ''}</small></button>`).join('');
    const go = $('#go'); if (go) go.textContent = `开始漫游 · 第 ${state.sel + 1} 关`;
  };
  cover.addEventListener('click', (e) => {
    const lv = e.target.closest('[data-lv]')?.dataset.lv;
    if (lv) { state.level = lv; cover.querySelectorAll('[data-lv]').forEach((b) => b.classList.toggle('on', b.dataset.lv === lv)); refresh(); return; }
    const lb = e.target.closest('[data-level]');
    if (lb) { const i = +lb.dataset.level; if (unlocked(i)) { state.sel = i; paintCover(); refresh(); } return; }
    if (e.target.closest('#go')) {
      cover.hidden = true; state.started = true; hud.hidden = false; refresh();
      const L = LEVELS[state.sel];
      say(`${TOUCH ? '拖动左下摇杆行走，拖动画面环顾' : 'WASD / 方向键 行走，拖动环顾'}。第 ${state.sel + 1} 关：<em>${L.title}</em>，跟着石板路去找 <em>${NPC[L.id].name}</em>。`, 7);
      goTo(L.zone);
    }
  });

  // ---- every frame: the prompt, the pickups, the fox, the turning cards, the train, the route --------------------------
  H.onStep((t, dt) => {
    const p = hero();
    if (bubbleTimer > 0) { bubbleTimer -= dt; if (bubbleTimer <= 0) { bubble.hidden = true; bubbleSticky = ''; } }
    // the folded word cards turn and bob; walking up to one picks it up
    for (const c of cards) {
      const node = c.h.pivot.children[0];
      if (!state.got.includes(c.word)) { node.rotation.y += dt * 1.3; node.position.y = 0.25 + Math.sin(t * 2.2 + c.x) * 0.12; if (Math.hypot(p.x - c.x, p.z - c.z) < 1.5) pick(c); }
    }
    // the fox hops when it cheers
    for (const it of interact) if (it.cheer > 0) { it.cheer -= dt; it.h.pivot.position.y = Math.max(0, Math.abs(Math.sin(it.cheer * 9)) * 0.55 * (it.cheer / 0.75)); if (it.cheer <= 0) it.h.pivot.position.y = 0; }
    // the courtyard lamps' halos pop open (and shut again) with a little overshoot
    for (const o of halos) {
      if (o.k === o.to) continue;
      o.k = o.to > o.k ? Math.min(o.to, o.k + dt * 3.2) : Math.max(o.to, o.k - dt * 4.5);
      const t = o.k, e = t <= 0 ? 0 : 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;   // easeOutBack
      o.g.scale.setScalar(Math.max(0.001, e));
    }
    if (!hudOn()) return;
    // the nearest thing to talk to
    let best = null, bd = 1e9;
    for (const it of interact) { const d = Math.hypot(p.x - it.x, p.z - it.z), r = it.kind === 'npc' ? 3.0 : it.kind === 'fox' ? 3.4 : 2.6; if (d < r && d < bd) { bd = d; best = it; } }
    if (best !== near) { near = best; if (near) sticky(promptOf(near)); else clearSticky(); } else if (near && quiz.hidden) sticky(promptOf(near));
    actBtn?.classList.toggle('off', !near);
    foxCool -= dt;
    if (near && near.kind === 'fox' && foxCool <= 0 && quiz.hidden) cheer();
    // the zone name follows the hero
    zoneClock -= dt;
    if (zoneClock <= 0) {
      zoneClock = 0.3;
      const z = Object.keys(ZONES).find((k) => { const b = ZONES[k].box; return p.x > b[0] && p.x < b[2] && p.z > b[1] && p.z < b[3]; });   // inside a district's ground
      if (z && z !== state.zone) {
        state.zone = z;
        const li = LEVELS.findIndex((l) => l.zone === z);
        if (li >= 0 && unlocked(li)) state.sel = li;      // the HUD follows him to the district he walked into
        refresh();
      }
      if (mapDot) { mapDot.setAttribute('cx', p.x.toFixed(1)); mapDot.setAttribute('cy', (p.z - 2).toFixed(1)); }
    }
    // the steam train: it puffs and rolls east along the rails, then waits at the station
    if (trainT >= 0 && trainT < 1) {
      trainT = Math.min(1, trainT + dt / 11);
      const e = trainT * trainT * (3 - 2 * trainT), x = 14 + 11 * e, g = train.h.group;
      g.position.x = x; g.position.z = railZ(x) + railOff; g.rotation.y = Math.atan2(-(railZ(x + 0.5) - railZ(x - 0.5)), 1);
      train.node.position.y = Math.abs(Math.sin(t * 9)) * 0.05; train.node.rotation.z = Math.sin(t * 6.5) * 0.012;
    }
    // the guide map's route: steer along the waypoints, give up if he is stuck
    if (routeState) {
      const [tx, tz] = routeState.pts[routeState.i];
      if (Math.hypot(tx - p.x, tz - p.z) < 0.7) { routeState.i++; if (routeState.i >= routeState.pts.length) { routeState = null; window.__papercraft?.steer(null); say(`到了：<em>${ZONES[state.zone].name}</em>。`, 3); } }
      else window.__papercraft?.steer(tx - p.x, tz - p.z);
      if (!routeState) return;                                  // he has arrived (the route is over)
      routeState.t += dt;
      if (routeState && routeState.t > 1.5) { if (Math.hypot(p.x - routeState.x, p.z - routeState.z) < 0.25) { routeState = null; window.__papercraft?.steer(null); say('路被挡住了，换个位置再试一次。', 3); } else { routeState.t = 0; routeState.x = p.x; routeState.z = p.z; } }
    }
  });

  setLamps(0); state.sel = firstOpen(); paintCover(); refresh();
  cover.querySelectorAll('[data-lv]').forEach((b) => b.classList.toggle('on', b.dataset.lv === state.level));
  $('#hint')?.remove();                                          // the cover and the first bubble teach the keys
  if (CAPTURE) { cover.hidden = true; hud.hidden = true; }
}
