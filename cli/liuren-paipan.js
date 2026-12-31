#!/usr/bin/env node
/**
 * 大六壬零依赖离线精准排盘引擎 (CLI + 浏览器同构内核)
 * ---------------------------------------------------------------------------
 * 严格遵循《六壬大全》《大六壬指南》正统古法：
 *  1. 1900–2100 高精度天文二十四节气/中气交节时刻（Meeus VSOP87 精简太阳视黄经 + 均时差真太阳时）
 *  2. 精准年（立春换年）/月（十二节换月）/日（支持晚子换日柱与子正换日柱）/时四柱、旬空、四大空亡
 *  3. 月将（默认交中气换将，支持交节换将与手动指定）加占时顺布天地盘
 *  4. 十干寄宫铁律（甲寅乙辰丙戊巳，丁己未庚申辛戌壬亥癸丑，不用四正神）与四课生克
 *  5. 九宗门完整发三传（贼克/比用/涉害含孟仲季复等与孟仲直取备注/遥克/昴星/别责/八专/伏吟杜传/返吟无依井栏射）
 *     并输出「发传推导透明步骤」供教学学习
 *  6. 十二天将（支持《六壬大全》甲戊庚牛羊与「甲羊戊庚牛」双口径、昼夜贵自动/手动切换、按地盘亥~辰顺/巳~戌逆）
 *  7. 旬遁天干、六亲、月建旺相休囚死、本命行年（男一岁丙寅顺行/女一岁壬申逆行）、核心神煞与《毕法赋》常见课格
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LiurenEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // =========================================================================
  // 1. 基础常量与干支五行编码
  // =========================================================================
  const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const ELEMS = ['木', '火', '土', '金', '水'];

  // 五行索引：0木 1火 2土 3金 4水
  const STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  const BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

  // 十干寄宫：甲寅 乙辰 丙巳 丁未 戊巳 己未 庚申 辛戌 壬亥 癸丑（不用子午卯酉四正）
  const STEM_JIGONG = [2, 4, 5, 7, 5, 7, 8, 10, 11, 1];

  // 地盘每宫所寄天干（涉害计算地盘寄宫克数必用）
  const EARTH_HOSTED_STEMS = [
    [],       // 0 子
    [9],      // 1 丑：癸
    [0],      // 2 寅：甲
    [],       // 3 卯
    [1],      // 4 辰：乙
    [2, 4],   // 5 巳：丙戊
    [],       // 6 午
    [3, 5],   // 7 未：丁己
    [6],      // 8 申：庚
    [],       // 9 酉
    [7],      // 10 戌：辛
    [8]       // 11 亥：壬
  ];

  // 十二月将名（按地支索引 0子~11亥）
  const YUEJIANG_NAMES = [
    '神后', '大吉', '功曹', '太冲', '天罡', '太乙',
    '胜光', '小吉', '传送', '从魁', '河魁', '登明'
  ];

  // 十二月将大白话象义
  const YUEJIANG_DESC = [
    { name: '神后', title: '子水 · 妇人/暗昧/智慧/变动', plain: '代表灵动变通、暗中筹划、水边/夜间之事、女性或隐私流动；旺则聪慧顺畅，衰空则忧疑反复。' },
    { name: '大吉', title: '丑土 · 贵人/田宅/长辈/迟滞', plain: '代表稳重积蓄、房产田园、年长贵人、桥梁道路；也带几分迟缓保守，宜守正积攒不宜急躁。' },
    { name: '功曹', title: '寅木 · 文书/官方/林木/启动', plain: '代表公文合同、职场晋升、官方机构、新项目萌发启动；做事有章法条理，利签约谈判。' },
    { name: '太冲', title: '卯木 · 车船/门户/出行/变动', plain: '代表交通出行、门户变动、快递往来、私下约定；动作敏捷节奏快，主走动与格局打开。' },
    { name: '天罡', title: '辰土 · 争讼/刚强/库藏/旧事', plain: '代表强硬原则、是非争辩、仓库旧物、收尾清算；见之多主阻力较硬或需打破僵局（斩关）。' },
    { name: '太乙', title: '巳火 · 文书/虚惊/口舌/变化', plain: '代表轻快变通、书信信息、梦想策划，也主虚惊怪异、反复多变；宜核实细节防口舌误会。' },
    { name: '胜光', title: '午火 · 光明/名声/公文/急迫', plain: '代表公开透明、名气声望、官方信息、热情急切；事情容易摆上台面，宜趁热推进但防焦躁。' },
    { name: '小吉', title: '未土 · 酒食/宴会/医药/柔和', plain: '代表聚会宴请、饮食医药、服饰礼物、温和调解；气氛融洽利人情走动，亦主细水长流。' },
    { name: '传送', title: '申金 · 道路/信息/迁移/果断', plain: '代表远行差旅、消息传递、岗位调动、金属器械；行动力强、说干就干，主快速流转。' },
    { name: '从魁', title: '酉金 · 钱财/门户/阴私/精致', plain: '代表金银钱财、精致器物、女性贵人、门户私事；重细节与体面，利谈价收款与精雕细琢。' },
    { name: '河魁', title: '戌土 · 印信/印章/聚众/阻隔', plain: '代表印章权限、旧账聚众、城墙边界、迟缓堵塞；逢生合则掌权盖章（铸印），逢克冲防卡壳。' },
    { name: '登明', title: '亥水 · 天门/恩泽/祈愿/暗流', plain: '代表高阶庇佑、暗中机遇、玄学思考、水产物流；贵人临此为「贵登天门」，百事易逢暗助。' }
  ];

  // 十二天将
  const GENERALS = ['贵人', '螣蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'];
  const GENERALS_SHORT = ['贵', '蛇', '雀', '合', '勾', '龙', '空', '虎', '常', '玄', '阴', '后'];
  const GENERALS_ELEM = [2, 1, 1, 0, 2, 0, 2, 3, 2, 4, 3, 4]; // 贵土 蛇火 雀火 合木 勾土 龙木 空土 虎金 常土 玄水 阴金 后水
  const GENERALS_JI_XIONG = ['吉', '凶', '凶', '吉', '凶', '吉', '凶', '凶', '吉', '凶', '吉', '吉'];

  const GENERALS_DESC = [
    { name: '贵人', nature: '吉将 · 土', plain: '大老板、关键决策人、权威背书与体面贵助。旺相顺行主得力提携；落空或入狱（辰戌）则贵人无力或暂不表态。' },
    { name: '螣蛇', nature: '凶将 · 火', plain: '焦虑纠结、虚惊怪梦、反复拉扯、突发变卦。事情往往“自己吓自己”居多，遇之宜稳住心神、查清事实。' },
    { name: '朱雀', nature: '凶将 · 火', plain: '文书合同、电话消息、口舌争辩、舆论考试。旺相主好消息或文书落定；克身或受冲则防沟通误会、嘴炮扯皮。' },
    { name: '六合', nature: '吉将 · 木', plain: '合作签约、牵线搭桥、婚姻情感、多方撮合、中介交易。主“合得来、有商量”，利谈合作与人脉链接。' },
    { name: '勾陈', nature: '凶将 · 土', plain: '拖延卡顿、房产田土、公门纠纷、硬碰硬拉锯。做事像踩泥潭容易慢半拍，宜提前留出缓冲期与书面证据。' },
    { name: '青龙', nature: '吉将 · 木', plain: '正财进账、晋升喜庆、体面体量、生机勃发。十二将中最旺财喜之神，旺相不空主实质利好与增长。' },
    { name: '天空', nature: '凶将 · 土', plain: '画饼落空、虚言承诺、服务中介、空壳思路。谈钱谈项目见之，务必落实定金与条款，防口头支票。' },
    { name: '白虎', nature: '凶将 · 金', plain: '雷厉风行、刚烈突发、血光疾病、道路安全、权威施压。吉用则魄力极强推进神速，凶克则防意外冲突与急症。' },
    { name: '太常', nature: '吉将 · 土', plain: '衣食住行、聚餐酒席、常规稳定、资质证照、礼节馈赠。主平顺踏实、按部就班拿稳结果，偏保守但靠谱。' },
    { name: '玄武', nature: '凶将 · 水', plain: '信息不透明、暗箱操作、偷盗遗失、暧昧模糊、私下交易。见之切忌轻信表面话术，要多留心眼查底细。' },
    { name: '太阴', nature: '吉将 · 金', plain: '幕后女贵人、私密策划、细致隐蔽、暗中帮忙。适合低调推进、找懂行的女性/前辈私下支招，忌大张旗鼓。' },
    { name: '天后', nature: '吉将 · 水', plain: '包容呵护、家宅后勤、温和贤助、暗中庇佑。主事有退路与缓冲，利家庭和睦、求稳守成与柔性沟通。' }
  ];

  // 贵人双口径：[昼贵地支, 夜贵地支]
  // 口径1：《六壬大全》「甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸蛇兔藏，六辛逢马虎」
  const GUIREN_DAQUAN = [
    [1, 7],   // 甲：昼丑 夜未
    [0, 8],   // 乙：昼子 夜申
    [11, 9],  // 丙：昼亥 夜酉
    [11, 9],  // 丁：昼亥 夜酉
    [1, 7],   // 戊：昼丑 夜未
    [0, 8],   // 己：昼子 夜申
    [1, 7],   // 庚：昼丑 夜未
    [6, 2],   // 辛：昼午 夜寅
    [5, 3],   // 壬：昼巳 夜卯
    [5, 3]    // 癸：昼巳 夜卯
  ];
  // 口径2：「甲羊戊庚牛，乙猴己鼠求，丙鸡丁猪位，壬兔癸蛇游，六辛逢虎马」
  const GUIREN_JIAYANG = [
    [7, 1],   // 甲：昼未 夜丑
    [8, 0],   // 乙：昼申 夜子
    [9, 11],  // 丙：昼酉 夜亥
    [11, 9],  // 丁：昼亥 夜酉
    [1, 7],   // 戊：昼丑 夜未
    [0, 8],   // 己：昼子 夜申
    [1, 7],   // 庚：昼丑 夜未
    [2, 6],   // 辛：昼寅 夜午
    [3, 5],   // 壬：昼卯 夜巳
    [5, 3]    // 癸：昼巳 夜卯
  ];

  // 三刑表（《六壬大全》：子卯互刑，寅刑巳、巳刑申、申刑寅，丑刑戌、戌刑未、未刑丑，辰午酉亥自刑）
  const XING_MAP = [3, 10, 5, 0, 4, 8, 6, 1, 2, 9, 7, 11];
  const SELF_XING = new Set([4, 6, 9, 11]); // 辰午酉亥
  const MENG_SET = new Set([2, 5, 8, 11]);  // 寅巳申亥（四孟）
  const ZHONG_SET = new Set([0, 3, 6, 9]);  // 子卯午酉（四仲）

  // 六合与六害
  const LIUHE_MAP = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  const LIUHAI_MAP = [7, 6, 5, 4, 3, 2, 1, 0, 11, 10, 9, 8];

  // 日德、日禄、羊刃、日墓
  const RI_DE = [2, 8, 5, 11, 5, 2, 8, 5, 11, 5];
  const RI_LU = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const YANG_REN = [3, 4, 6, 7, 6, 7, 9, 10, 0, 1];
  const ELEM_MU = [7, 10, 10, 1, 4]; // 木未 火戌 土戌 金丑 水辰

  // 24 节气名称与黄经（0°=春分）
  const SOLAR_TERMS_24 = [
    { deg: 0, name: '春分', isJie: false },
    { deg: 15, name: '清明', isJie: true },
    { deg: 30, name: '谷雨', isJie: false },
    { deg: 45, name: '立夏', isJie: true },
    { deg: 60, name: '小满', isJie: false },
    { deg: 75, name: '芒种', isJie: true },
    { deg: 90, name: '夏至', isJie: false },
    { deg: 105, name: '小暑', isJie: true },
    { deg: 120, name: '大暑', isJie: false },
    { deg: 135, name: '立秋', isJie: true },
    { deg: 150, name: '处暑', isJie: false },
    { deg: 165, name: '白露', isJie: true },
    { deg: 180, name: '秋分', isJie: false },
    { deg: 195, name: '寒露', isJie: true },
    { deg: 210, name: '霜降', isJie: false },
    { deg: 225, name: '立冬', isJie: true },
    { deg: 240, name: '小雪', isJie: false },
    { deg: 255, name: '大雪', isJie: true },
    { deg: 270, name: '冬至', isJie: false },
    { deg: 285, name: '小寒', isJie: true },
    { deg: 300, name: '大寒', isJie: false },
    { deg: 315, name: '立春', isJie: true },
    { deg: 330, name: '雨水', isJie: false },
    { deg: 345, name: '惊蛰', isJie: true }
  ];

  // 时辰中文别名表
  const SHICHEN_LABELS = [
    { key: 'early_zi', name: '早子', branch: 0, range: '00:00–00:59', repHour: 0, repMin: 30, isLateZi: false },
    { key: 'chou', name: '丑时', branch: 1, range: '01:00–02:59', repHour: 2, repMin: 0, isLateZi: false },
    { key: 'yin', name: '寅时', branch: 2, range: '03:00–04:59', repHour: 4, repMin: 0, isLateZi: false },
    { key: 'mao', name: '卯时', branch: 3, range: '05:00–06:59', repHour: 6, repMin: 0, isLateZi: false },
    { key: 'chen', name: '辰时', branch: 4, range: '07:00–08:59', repHour: 8, repMin: 0, isLateZi: false },
    { key: 'si', name: '巳时', branch: 5, range: '09:00–10:59', repHour: 10, repMin: 0, isLateZi: false },
    { key: 'wu', name: '午时', branch: 6, range: '11:00–12:59', repHour: 12, repMin: 0, isLateZi: false },
    { key: 'wei', name: '未时', branch: 7, range: '13:00–14:59', repHour: 14, repMin: 0, isLateZi: false },
    { key: 'shen', name: '申时', branch: 8, range: '15:00–16:59', repHour: 16, repMin: 0, isLateZi: false },
    { key: 'you', name: '酉时', branch: 9, range: '17:00–18:59', repHour: 18, repMin: 0, isLateZi: false },
    { key: 'xu', name: '戌时', branch: 10, range: '19:00–20:59', repHour: 20, repMin: 0, isLateZi: false },
    { key: 'hai', name: '亥时', branch: 11, range: '21:00–22:59', repHour: 22, repMin: 0, isLateZi: false },
    { key: 'late_zi', name: '晚子', branch: 0, range: '23:00–23:59', repHour: 23, repMin: 30, isLateZi: true }
  ];

  // 常见城市经度（用于真太阳时换算）
  const CITY_LONGITUDES = [
    { name: '东经120°（北京时间标准）', lon: 120.0 },
    { name: '北京', lon: 116.40 },
    { name: '上海', lon: 121.47 },
    { name: '广州', lon: 113.26 },
    { name: '深圳', lon: 114.06 },
    { name: '杭州', lon: 120.15 },
    { name: '南京', lon: 118.78 },
    { name: '成都', lon: 104.07 },
    { name: '重庆', lon: 106.55 },
    { name: '武汉', lon: 114.30 },
    { name: '西安', lon: 108.94 },
    { name: '厦门', lon: 118.09 },
    { name: '长沙', lon: 112.94 },
    { name: '郑州', lon: 113.62 },
    { name: '香港', lon: 114.17 },
    { name: '台北', lon: 121.56 },
    { name: '乌鲁木齐', lon: 87.62 }
  ];

  // =========================================================================
  // 2. 高精度天文历法（Meeus 1900–2100 太阳视黄经、节气、均时差与干支）
  // =========================================================================
  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function norm360(deg) {
    return mod(deg, 360);
  }

  function norm180(deg) {
    let d = mod(deg + 180, 360) - 180;
    return d;
  }

  // Delta-T (TT - UT) in seconds (Espenak & Meeus polynomial, 1900-2100)
  function deltaTSeconds(decimalYear) {
    const y = decimalYear;
    if (y >= 2005 && y <= 2050) {
      const t = y - 2000;
      return 62.92 + 0.32217 * t + 0.005589 * t * t;
    }
    if (y > 2050) {
      const u = (y - 1820) / 100;
      return -20 + 32 * u * u - 0.5628 * (2150 - y);
    }
    if (y >= 1986) {
      const t = y - 2000;
      return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t * t * t + 0.000651814 * Math.pow(t, 4) + 0.00002373599 * Math.pow(t, 5);
    }
    if (y >= 1961) {
      const t = y - 1975;
      return 45.45 + 1.067 * t - t * t / 260 - t * t * t / 718;
    }
    if (y >= 1941) {
      const t = y - 1950;
      return 29.07 + 0.407 * t - t * t / 233 + t * t * t / 2547;
    }
    if (y >= 1920) {
      const t = y - 1920;
      return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t * t * t;
    }
    // 1900-1920
    const t = y - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t * t * t - 0.000197 * Math.pow(t, 4);
  }

  // Gregorian UTC to Julian Day
  function gregorianToJD(year, month, day, hourFrac) {
    let y = year;
    let m = month;
    if (m <= 2) {
      y -= 1;
      m += 12;
    }
    const A = Math.floor(y / 100);
    const B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + (hourFrac || 0) / 24 + B - 1524.5;
  }

  // Julian Day (UTC) to Gregorian {year, month, day, hour, minute, second} in UTC+8
  function jdToBeijingDate(jdUTC) {
    const jdLocal = jdUTC + 8 / 24;
    const Z = Math.floor(jdLocal + 0.5);
    const F = jdLocal + 0.5 - Z;
    let A = Z;
    if (Z >= 2299161) {
      const alpha = Math.floor((Z - 1867216.25) / 36524.25);
      A = Z + 1 + alpha - Math.floor(alpha / 4);
    }
    const B = A + 1524;
    const C = Math.floor((B - 122.1) / 365.25);
    const D = Math.floor(365.25 * C);
    const E = Math.floor((B - D) / 30.6001);
    const day = B - D - Math.floor(30.6001 * E);
    const month = E < 14 ? E - 1 : E - 13;
    const year = month > 2 ? C - 4716 : C - 4715;
    const totalSec = Math.round(F * 86400);
    let sec = totalSec % 60;
    let min = Math.floor(totalSec / 60) % 60;
    let hr = Math.floor(totalSec / 3600);
    if (hr >= 24) {
      return jdToBeijingDate(jdUTC + 1 / 86400);
    }
    return { year, month, day, hour: hr, minute: min, second: sec };
  }

  function formatDateTime(dt) {
    const p = (n) => (n < 10 ? '0' + n : '' + n);
    return `${dt.year}-${p(dt.month)}-${p(dt.day)} ${p(dt.hour)}:${p(dt.minute)}`;
  }

  // Sun apparent ecliptic longitude (degrees) & Equation of Time (minutes) for JD_UTC
  function sunState(jdUTC) {
    const approxYear = 2000 + (jdUTC - 2451545.0) / 365.25;
    const jdTT = jdUTC + deltaTSeconds(approxYear) / 86400;
    const T = (jdTT - 2451545.0) / 36525.0;
    const T2 = T * T;

    const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T2);
    const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T2);
    const Mrad = M * RAD;

    const C =
      (1.914602 - 0.004817 * T - 0.000014 * T2) * Math.sin(Mrad) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * Mrad) +
      0.000289 * Math.sin(3 * Mrad);

    const sunTrueLon = L0 + C;
    const Omega = 125.04 - 1934.136 * T;
    const apparentLon = norm360(sunTrueLon - 0.00569 - 0.00478 * Math.sin(Omega * RAD));

    // Equation of Time (minutes, Meeus Ch. 28)
    const eps0 = 23.439291 - 0.0130042 * T;
    const eps = eps0 + 0.00256 * Math.cos(Omega * RAD);
    const y = Math.pow(Math.tan((eps / 2) * RAD), 2);
    const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T2;
    const L0rad = L0 * RAD;
    const E =
      y * Math.sin(2 * L0rad) -
      2 * e * Math.sin(Mrad) +
      4 * e * y * Math.sin(Mrad) * Math.cos(2 * L0rad) -
      0.5 * y * y * Math.sin(4 * L0rad) -
      1.25 * e * e * Math.sin(2 * Mrad);
    const eotMinutes = E * DEG * 4;

    return { apparentLon, eotMinutes };
  }

  // Find exact JD_UTC when Sun apparent longitude equals targetDeg (0..345) near given year
  function findSolarTermJD(year, targetDeg) {
    // 0 deg (春分) is around March 20 of `year`; 285..345 deg (小寒~惊蛰) occur Jan–Mar of `year`
    let approxDayFromVerEquinox = targetDeg / 0.98564736;
    if (targetDeg >= 280) {
      // 小寒(285), 大寒(300), 立春(315), 雨水(330), 惊蛰(345) fall in Jan-Mar of `year`
      approxDayFromVerEquinox = (targetDeg - 360) / 0.98564736;
    }
    let jd = gregorianToJD(year, 3, 20.5, 0) + approxDayFromVerEquinox;
    for (let i = 0; i < 8; i++) {
      const lon = sunState(jd).apparentLon;
      const diff = norm180(targetDeg - lon);
      jd += diff / 0.98564736;
      if (Math.abs(diff) < 1e-8) break;
    }
    return jd;
  }

  // Compute Four Pillars, Xunkong, Solar Term Context & Yuejiang for a Beijing date-time
  function computeCalendar(opts) {
    const year = opts.year;
    const month = opts.month;
    const day = opts.day;
    const hour = opts.hour;
    const minute = opts.minute || 0;
    const useTrueSolar = !!opts.useTrueSolar;
    const longitude = typeof opts.longitude === 'number' && Number.isFinite(opts.longitude) ? opts.longitude : 120.0;
    const lateZiMode = opts.lateZiMode === 'sameDay' ? 'sameDay' : 'nextDay';

    // Beijing time (UTC+8) converted to JD_UTC
    const jdUTC = gregorianToJD(year, month, day, hour + minute / 60 - 8);
    const sun = sunState(jdUTC);

    // True solar time offset (minutes)
    const lonOffsetMin = (longitude - 120.0) * 4;
    const totalSolarOffsetMin = useTrueSolar ? lonOffsetMin + sun.eotMinutes : 0;

    // Effective local civil clock for hour/day pillar
    const effJdLocal = jdUTC + 8 / 24 + totalSolarOffsetMin / 1440;
    const effDt = jdToBeijingDate(effJdLocal - 8 / 24);
    const effHour = effDt.hour;
    const effMinute = effDt.minute;

    // 1. Determine Year Pillar (changes at 立春 315° exact moment)
    const lichunJD = findSolarTermJD(year, 315);
    const ganZhiYear = jdUTC >= lichunJD ? year : year - 1;
    const yearIdx60 = mod(ganZhiYear - 4, 60);
    const yearStem = yearIdx60 % 10;
    const yearBranch = yearIdx60 % 12;

    // 2. Determine Month Pillar (changes at 12 Jie exact moments: 315° 立春 -> 寅月)
    // Shift longitude so 315° becomes 0°; each 30° is one Jie-month (0=寅, 1=卯, ..., 11=丑)
    const lonFromLichun = norm360(sun.apparentLon - 315);
    const monthOffsetFromYin = Math.floor(lonFromLichun / 30); // 0..11
    const monthBranch = mod(2 + monthOffsetFromYin, 12);
    const monthStem = mod((yearStem % 5) * 2 + 2 + monthOffsetFromYin, 10);

    // 3. Determine Hour Branch & Late Zi handling
    const isLateZi = effHour === 23;
    const hourBranch = effHour === 23 ? 0 : Math.floor((effHour + 1) / 2) % 12;

    // 4. Determine Day Pillar (using JDN of effective date)
    // Epoch check: 2000-01-01 (JDN 2451545) = 戊午 (54), (2451545 + 49) % 60 = 54
    const baseJDN = Math.floor(gregorianToJD(effDt.year, effDt.month, effDt.day, 12) + 0.5);
    const dayShift = isLateZi && lateZiMode === 'nextDay' ? 1 : 0;
    const dayIdx60 = mod(baseJDN + dayShift + 49, 60);
    const dayStem = dayIdx60 % 10;
    const dayBranch = dayIdx60 % 12;

    // Hour Stem via 五鼠遁
    // 若晚子不换日柱(sameDay)，按当日或次日五鼠遁？传统子正换日柱下晚子时仍用次日子时干（或当日晚子）；
    // 这里统一按「换日柱用次日干、不换日柱按当日五鼠遁起子」并明示规则
    const hourStem = mod((dayStem % 5) * 2 + hourBranch, 10);

    // 5. Find current Zhongqi & Jieqi names and boundaries
    const zhongqiIdx = Math.floor(sun.apparentLon / 30); // 0=春分..11=雨水
    const yuejiangZhongqi = mod(10 - zhongqiIdx, 12);    // 正统交中气换将
    const yuejiangJieqi = mod(13 - monthBranch, 12);     // 交节换将（月建六合）

    const currentTermIdx = Math.floor(sun.apparentLon / 15);
    const currentTerm = SOLAR_TERMS_24[currentTermIdx];
    const currentZhongqiDeg = zhongqiIdx * 30;
    const currentZhongqiTerm = SOLAR_TERMS_24[zhongqiIdx * 2];
    const nextZhongqiDeg = mod(currentZhongqiDeg + 30, 360);
    const nextZhongqiTerm = SOLAR_TERMS_24[mod(zhongqiIdx * 2 + 2, 24)];

    // Find exact crossing times for current & next zhongqi around jdUTC
    let curZqYear = year;
    if (currentZhongqiDeg >= 270 && month <= 2) curZqYear = currentZhongqiDeg === 270 ? year - 1 : year;
    if (currentZhongqiDeg < 30 && month === 12) curZqYear = year + 1;
    let curZqJD = findSolarTermJD(curZqYear, currentZhongqiDeg);
    if (curZqJD > jdUTC + 1) curZqJD = findSolarTermJD(curZqYear - 1, currentZhongqiDeg);
    if (jdUTC - curZqJD > 40) curZqJD = findSolarTermJD(curZqYear + 1, currentZhongqiDeg);

    let nextZqJD = findSolarTermJD(curZqYear, nextZhongqiDeg);
    if (nextZqJD <= curZqJD + 10) nextZqJD = findSolarTermJD(curZqYear + 1, nextZhongqiDeg);

    // Four Pillars Xunkong
    const pillarInfo = (s, b) => {
      const xb = mod(b - s, 12);
      return {
        stem: s,
        branch: b,
        text: STEMS[s] + BRANCHES[b],
        xunHead: '甲' + BRANCHES[xb],
        xunBranch: xb,
        kong: [mod(xb + 10, 12), mod(xb + 11, 12)],
        kongText: BRANCHES[mod(xb + 10, 12)] + BRANCHES[mod(xb + 11, 12)]
      };
    };

    const pYear = pillarInfo(yearStem, yearBranch);
    const pMonth = pillarInfo(monthStem, monthBranch);
    const pDay = pillarInfo(dayStem, dayBranch);
    const pHour = pillarInfo(hourStem, hourBranch);

    // 四大空亡（按日柱所在旬）
    let sidaKong = '无（五行俱全）';
    let sidaKongElem = -1;
    if (pDay.xunBranch === 0 || pDay.xunBranch === 6) {
      sidaKong = '水空（甲子/甲午旬纳音缺水）';
      sidaKongElem = 4;
    } else if (pDay.xunBranch === 2 || pDay.xunBranch === 8) {
      sidaKong = '金空（甲寅/甲申旬纳音缺金）';
      sidaKongElem = 3;
    }

    return {
      inputDateTime: formatDateTime({ year, month, day, hour, minute }),
      effectiveDateTime: formatDateTime(effDt),
      useTrueSolar,
      longitude,
      eotMinutes: Math.round(sun.eotMinutes * 10) / 10,
      totalSolarOffsetMin: Math.round(totalSolarOffsetMin * 10) / 10,
      lateZiMode,
      isLateZi,
      sunApparentLon: Math.round(sun.apparentLon * 1000) / 1000,
      ganZhiYear,
      pillars: { year: pYear, month: pMonth, day: pDay, hour: pHour },
      sidaKong,
      sidaKongElem,
      currentTermName: currentTerm.name,
      currentZhongqiName: currentZhongqiTerm.name,
      currentZhongqiTime: formatDateTime(jdToBeijingDate(curZqJD)),
      nextZhongqiName: nextZhongqiTerm.name,
      nextZhongqiTime: formatDateTime(jdToBeijingDate(nextZqJD)),
      yuejiangZhongqi,
      yuejiangJieqi
    };
  }

  // =========================================================================
  // 3. 大六壬核心排盘算理（天地盘、四课、九宗门、十二天将、神煞格局）
  // =========================================================================
  function controls(aElem, bElem) {
    return (aElem + 2) % 5 === bElem;
  }

  function generates(aElem, bElem) {
    return (aElem + 1) % 5 === bElem;
  }

  function getLiuqin(dayStem, branch) {
    const de = STEM_ELEM[dayStem];
    const be = BRANCH_ELEM[branch];
    if (be === de) return '兄弟';
    if (generates(be, de)) return '父母';
    if (generates(de, be)) return '子孙';
    if (controls(be, de)) return '官鬼';
    return '妻财';
  }

  function getWangShuai(monthBranch, branch) {
    const me = BRANCH_ELEM[monthBranch];
    const be = BRANCH_ELEM[branch];
    if (be === me) return { state: '旺', level: 5, note: '当令最旺，气势充足' };
    if (generates(me, be)) return { state: '相', level: 4, note: '得月令相生，次旺有力' };
    if (generates(be, me)) return { state: '休', level: 3, note: '生月令而泄气，平缓退守' };
    if (controls(be, me)) return { state: '囚', level: 2, note: '克月令而受困，力不从心' };
    return { state: '死', level: 1, note: '被月令所克，气弱难行' };
  }

  function getYiMa(branch) {
    return [2, 11, 8, 5][branch % 4]; // 申子辰寅 巳酉丑亥 寅午戌申 亥卯未巳
  }

  function getTaoHua(branch) {
    return [9, 6, 3, 0][branch % 4]; // 申子辰酉 巳酉丑午 寅午戌卯 亥卯未子
  }

  function getJieSha(branch) {
    return [5, 2, 11, 8][branch % 4]; // 申子辰巳 巳酉丑寅 寅午戌亥 亥卯未申
  }

  function getHuaGai(branch) {
    return [4, 1, 10, 7][branch % 4]; // 申子辰辰 巳酉丑丑 寅午戌戌 亥卯未未
  }

  function getDunGan(xunBranch, branch) {
    const off = mod(branch - xunBranch, 12);
    if (off >= 10) return { stem: -1, text: '空', isKong: true };
    return { stem: off, text: STEMS[off], isKong: false };
  }

  function getPalaceSeasonType(earthBranch) {
    if (MENG_SET.has(earthBranch)) return { rank: 3, label: '四孟' };
    if (ZHONG_SET.has(earthBranch)) return { rank: 2, label: '四仲' };
    return { rank: 1, label: '四季' };
  }

  // 涉害深浅精确计算：天盘神 H 从所临地盘 E 顺行归回本家 H，统计地盘支+寄宫天干受克/克他次数
  function computeShehaiDepth(heavenBranch, earthStart, mode) {
    // mode: 'zei' (下贼上，地盘及寄干克天盘 H) | 'ke' (上克下，天盘 H 克地盘及寄干)
    const hElem = BRANCH_ELEM[heavenBranch];
    let depth = 0;
    const hits = [];
    const path = [];
    let cur = earthStart;
    for (let step = 0; step < 12; step++) {
      path.push(BRANCHES[cur]);
      const eElem = BRANCH_ELEM[cur];
      if (mode === 'zei') {
        if (controls(eElem, hElem)) {
          depth++;
          hits.push(`地盘${BRANCHES[cur]}(${ELEMS[eElem]})克${BRANCHES[heavenBranch]}`);
        }
        for (const st of EARTH_HOSTED_STEMS[cur]) {
          if (controls(STEM_ELEM[st], hElem)) {
            depth++;
            hits.push(`${BRANCHES[cur]}寄${STEMS[st]}(${ELEMS[STEM_ELEM[st]]})克${BRANCHES[heavenBranch]}`);
          }
        }
      } else {
        if (controls(hElem, eElem)) {
          depth++;
          hits.push(`${BRANCHES[heavenBranch]}克地盘${BRANCHES[cur]}(${ELEMS[eElem]})`);
        }
        for (const st of EARTH_HOSTED_STEMS[cur]) {
          if (controls(hElem, STEM_ELEM[st])) {
            depth++;
            hits.push(`${BRANCHES[heavenBranch]}克${BRANCHES[cur]}寄${STEMS[st]}(${ELEMS[STEM_ELEM[st]]})`);
          }
        }
      }
      if (cur === heavenBranch) break;
      cur = (cur + 1) % 12;
    }
    return { depth, hits, path };
  }

  // 核心九宗门发三传引擎（带完整学习推导轨迹）
  function deriveSanChuan(ctx) {
    const { dayStem, dayBranch, yuejiang, zhanShi, heavenOn, earthUnder, siKe } = ctx;
    const isYangDay = dayStem % 2 === 0;
    const S1 = siKe[0].top;
    const S2 = siKe[1].top;
    const S3 = siKe[2].top;
    const S4 = siKe[3].top;
    const steps = [];
    const offset = mod(yuejiang - zhanShi, 12);

    const isFuyin = offset === 0;
    const isFanyin = offset === 6;

    // 统计四课上下贼克（按唯一天盘上神去重，保留最先出现课序）
    const zeiList = [];
    const keList = [];
    const seenZei = new Set();
    const seenKe = new Set();
    for (const k of siKe) {
      if (k.rel === 'zei' && !seenZei.has(k.top)) {
        seenZei.add(k.top);
        zeiList.push(k);
      } else if (k.rel === 'ke' && !seenKe.has(k.top)) {
        seenKe.add(k.top);
        keList.push(k);
      }
    }

    // 统计四课实际独立课数（去重）
    const distinctPairs = new Set(siKe.map((k) => `${k.bottomBranch}-${k.top}`));
    const distinctCount = distinctPairs.size;

    let zongmen = '';
    let subType = '';
    let summary = '';
    let extraNote = '';
    let c1 = 0, c2 = 0, c3 = 0;

    // 内部工具：比用 + 涉害判定（返回初传与详细推导）
    function resolveMultiKe(pool, mode) {
      const modeName = mode === 'zei' ? '下贼上' : '上克下';
      steps.push(`四课有 ${pool.length} 组不同「${modeName}」候选（${pool.map((x) => `第${x.index}课${BRANCHES[x.top]}`).join('、')}），进入【比用门】。`);

      // 比用：与日干阴阳相同者
      const dayYY = dayStem % 2;
      const matched = pool.filter((x) => (x.top % 2) === dayYY);
      const dayYYLabel = dayYY === 0 ? '阳' : '阴';

      if (matched.length === 1) {
        zongmen = '比用';
        subType = '知一课';
        const pick = matched[0];
        steps.push(`日干${STEMS[dayStem]}属${dayYYLabel}，候选中仅「${BRANCHES[pick.top]}」同属${dayYYLabel}（与日干比和），其余阴阳相异。`);
        steps.push(`依【比用·知一法】取「${BRANCHES[pick.top]}」为初传，再顺递其天盘上神得中末传。`);
        summary = `多${modeName}中唯独「${BRANCHES[pick.top]}」与日干阴阳相合（知一），意指纷乱之中需择同类相投者为主线。`;
        return pick.top;
      }

      const shehaiPool = matched.length > 1 ? matched : pool;
      const biStatus = matched.length > 1 ? `皆与日干同属${dayYYLabel}（俱比）` : `皆与日干阴阳相异（俱不比）`;
      steps.push(`比用检验：候选${biStatus}，无法凭阴阳单定，转入【涉害门】逐宫计较归家受克深浅。`);

      const scored = shehaiPool.map((item) => {
        const res = computeShehaiDepth(item.top, item.bottomBranch, mode);
        const pType = getPalaceSeasonType(item.bottomBranch);
        return { item, ...res, pType };
      });

      for (const sc of scored) {
        steps.push(
          `· 候选「${BRANCHES[sc.item.top]}」（临地盘${BRANCHES[sc.item.bottomBranch]}·${sc.pType.label}）：归家路 ${sc.path.join('→')}，计 ${sc.depth} 重克（${sc.hits.join('；') || '无'}）。`
        );
      }

      // 孟仲直取口径备注（陈公献《大六壬指南》孟仲法）
      const mengZhongDirectSorted = [...scored].sort((a, b) => b.pType.rank - a.pType.rank);
      const mzTop = mengZhongDirectSorted[0];
      const mzSame = mengZhongDirectSorted.filter((x) => x.pType.rank === mzTop.pType.rank);

      // 正统《六壬大全》深浅法：先比 depth，深浅相同再比 孟(3) > 仲(2) > 季(1)，再相同阳日干上/阴日支上
      const maxDepth = Math.max(...scored.map((s) => s.depth));
      const deepest = scored.filter((s) => s.depth === maxDepth);

      let chosen = null;
      if (deepest.length === 1) {
        chosen = deepest[0];
        zongmen = '涉害';
        subType = '涉害深浅格';
        steps.push(`「${BRANCHES[chosen.item.top]}」涉害最深（${chosen.depth} 重），独冠诸神，取为初传。`);
        summary = `历经多重克战后以涉害最深的「${BRANCHES[chosen.item.top]}」发用，主事多曲折磨砺，宜步步为营。`;
      } else {
        // 深浅相同，按地盘落宫孟→仲→季
        const maxRank = Math.max(...deepest.map((s) => s.pType.rank));
        const byRank = deepest.filter((s) => s.pType.rank === maxRank);
        if (byRank.length === 1 && maxRank === 3) {
          chosen = byRank[0];
          zongmen = '涉害';
          subType = '见机课（涉害同深取四孟）';
          steps.push(`深浅同为 ${maxDepth} 重，依古法先查地盘落宫：唯「${BRANCHES[chosen.item.top]}」临四孟（${BRANCHES[chosen.item.bottomBranch]}），取为初传【见机】。`);
          summary = `涉害深浅相当，择地盘四孟「${BRANCHES[chosen.item.top]}」发用（见机），提醒见微知著、抢占先机。`;
        } else if (byRank.length === 1 && maxRank === 2) {
          chosen = byRank[0];
          zongmen = '涉害';
          subType = '察微课（无孟取四仲）';
          steps.push(`深浅同为 ${maxDepth} 重且均无四孟，次查四仲：唯「${BRANCHES[chosen.item.top]}」临四仲（${BRANCHES[chosen.item.bottomBranch]}），取为初传【察微】。`);
          summary = `涉害同深无孟而取四仲「${BRANCHES[chosen.item.top]}」发用（察微），主于细节中洞察变局。`;
        } else {
          // 缀瑕 / 复等：阳日取干上神，阴日取支上神
          const fallbackTop = isYangDay ? S1 : S3;
          chosen = deepest.find((s) => s.item.top === fallbackTop) || deepest[0];
          zongmen = '涉害';
          subType = '复等/缀瑕课';
          steps.push(`深浅同为 ${maxDepth} 重且地盘孟仲季亦难分高下（复等/缀瑕），依古法「阳日取干上、阴日取支上」，取「${BRANCHES[fallbackTop]}」为初传。`);
          summary = `涉害深浅与孟仲俱等（复等），${isYangDay ? '阳日取干上' : '阴日取支上'}「${BRANCHES[fallbackTop]}」定局。`;
          return fallbackTop;
        }
      }

      if (mzSame.length === 1 && mzTop.item.top !== chosen.item.top) {
        extraNote = `【孟仲直取口径备注】若按《大六壬指南》不数深浅、直接以地盘「四孟＞四仲＞四季」优先取用，则该课初传会取「${BRANCHES[mzTop.item.top]}」（临${mzTop.pType.label}${BRANCHES[mzTop.item.bottomBranch]}）。本引擎默认遵循《六壬大全》正统深浅法。`;
      } else {
        extraNote = `【口径印证】《六壬大全》深浅法与《指南》孟仲直取法在此课结果一致（均取「${BRANCHES[chosen.item.top]}」）。`;
      }
      return chosen.item.top;
    }

    // -----------------------------------------------------------------------
    // 宗门 ⑧：伏吟课（月将与占时同支，天地盘不动）
    // -----------------------------------------------------------------------
    if (isFuyin) {
      zongmen = '伏吟';
      steps.push(`月将「${BRANCHES[yuejiang]}」加临占时「${BRANCHES[zhanShi]}」，天地盘重合不动，直入【伏吟门】。`);
      const hasL1Ke = siKe[0].rel === 'zei' || siKe[0].rel === 'ke';
      let isZiren = false;

      if (hasL1Ke) {
        // 仅乙日（乙克辰，下贼上）与癸日（丑克癸，上克下）有克
        c1 = S1;
        subType = siKe[0].rel === 'zei' ? '不虞格（阴日有贼）' : '不虞格（阴日有克）';
        steps.push(`第一课「${BRANCHES[S1]}/${STEMS[dayStem]}」存在${siKe[0].rel === 'zei' ? '下贼上' : '上克下'}，有克先取有克之干上神「${BRANCHES[c1]}」为初传。`);
      } else if (isYangDay) {
        c1 = S1;
        isZiren = true;
        subType = '自任格（阳日伏吟）';
        steps.push(`阳日伏吟无贼克，依「自任格」取第一课干上神「${BRANCHES[c1]}」为初传。`);
      } else {
        c1 = S3;
        subType = '自信格（阴日无克伏吟）';
        steps.push(`阴日伏吟无贼克，依「自信格」取第三课支上神「${BRANCHES[c1]}」为初传。`);
      }

      // 中传与末传：逢刑则进，逢自刑或互刑死循环走「杜传」（借支上/干上，再逢自刑/回头则取冲）
      if (SELF_XING.has(c1)) {
        c2 = c1 === S1 ? S3 : S1;
        subType += ' · 杜传';
        steps.push(`初传「${BRANCHES[c1]}」属辰午酉亥自刑，不能自刑发中传，按「杜传法」改取${c1 === S1 ? '支上神' : '干上神'}「${BRANCHES[c2]}」为中传。`);
        if (SELF_XING.has(c2) || XING_MAP[c2] === c1) {
          c3 = mod(c2 + 6, 12);
          steps.push(`中传「${BRANCHES[c2]}」复遇${SELF_XING.has(c2) ? '自刑' : '互刑回初传'}，取中传六冲「${BRANCHES[c3]}」为末传。`);
        } else {
          c3 = XING_MAP[c2];
          steps.push(`末传取中传「${BRANCHES[c2]}」所刑之「${BRANCHES[c3]}」。`);
        }
      } else {
        c2 = XING_MAP[c1];
        steps.push(`中传取初传「${BRANCHES[c1]}」所刑之「${BRANCHES[c2]}」。`);
        if (SELF_XING.has(c2) || XING_MAP[c2] === c1) {
          c3 = mod(c2 + 6, 12);
          subType += ' · 杜传取冲';
          steps.push(`中传「${BRANCHES[c2]}」${SELF_XING.has(c2) ? '逢自刑' : `与初传「${BRANCHES[c1]}」互刑死循环`}，依古法取中传六冲「${BRANCHES[c3]}」为末传。`);
        } else {
          c3 = XING_MAP[c2];
          steps.push(`末传取中传「${BRANCHES[c2]}」所刑之「${BRANCHES[c3]}」。`);
        }
      }
      summary = `伏吟主静、拖延、原地踏步与内心煎熬（${isZiren ? '阳日自任宜主动破局' : '宜静守蓄势待冲开'}），切忌急躁盲动。`;
    }
    // -----------------------------------------------------------------------
    // 宗门 ⑨：返吟课（月将与占时六冲，天地盘对冲）
    // -----------------------------------------------------------------------
    else if (isFanyin) {
      steps.push(`月将「${BRANCHES[yuejiang]}」与占时「${BRANCHES[zhanShi]}」六冲对撞，入【返吟门】。`);
      if (zeiList.length > 0 || keList.length > 0) {
        const mode = zeiList.length > 0 ? 'zei' : 'ke';
        const pool = zeiList.length > 0 ? zeiList : keList;
        if (pool.length === 1) {
          c1 = pool[0].top;
          steps.push(`返吟有唯一${mode === 'zei' ? '下贼上' : '上克下'}（第${pool[0].index}课「${BRANCHES[c1]}」），取为初传。`);
        } else {
          c1 = resolveMultiKe(pool, mode);
        }
        c2 = heavenOn(c1);
        c3 = heavenOn(c2);
        zongmen = '返吟';
        subType = '无依格（有克返吟）';
        steps.push(`中传取初传天盘上神「${BRANCHES[c2]}」（即对冲），末传再冲回「${BRANCHES[c3]}」，成来回往复之象。`);
        summary = `返吟无依主事多反复、来回折腾、变动突兀或去而复返，利快速了结旧事，不利求长久安稳。`;
      } else {
        // 六无克返吟（丁丑、丁未、己丑、己未、辛丑、辛未）：井栏射格
        zongmen = '返吟';
        subType = '井栏射格（无克返吟）';
        c1 = getYiMa(dayBranch);
        c2 = S3;
        c3 = S1;
        steps.push(`返吟四课全无贼克（六墓无克返吟），依【井栏射格】：取日支「${BRANCHES[dayBranch]}」驿马「${BRANCHES[c1]}」为初传，支上神「${BRANCHES[c2]}」为中传，干上神「${BRANCHES[c3]}」为末传。`);
        summary = `返吟无克成「井栏射」，驿马发动冲破停滞，主远动奔波、事出意外转折，成败系于动中求变。`;
      }
    }
    // -----------------------------------------------------------------------
    // 宗门 ①②③：贼克 → 比用 → 涉害
    // -----------------------------------------------------------------------
    else if (zeiList.length > 0 || keList.length > 0) {
      const mode = zeiList.length > 0 ? 'zei' : 'ke';
      const pool = zeiList.length > 0 ? zeiList : keList;
      if (pool.length === 1) {
        c1 = pool[0].top;
        zongmen = '贼克';
        subType = mode === 'zei' ? '重审课（一下贼上）' : '元首课（一上克下）';
        steps.push(
          mode === 'zei'
            ? `四课中唯第${pool[0].index}课存在「下贼上」（下克上，贼克优先于上克下），依【贼克·重审法】取「${BRANCHES[c1]}」为初传。`
            : `四课无下贼上，唯第${pool[0].index}课存在「上克下」，依【贼克·元首法】取「${BRANCHES[c1]}」为初传。`
        );
        summary =
          mode === 'zei'
            ? `重审课由下犯上发用，主事多由基层/内部/被动触发，宜反复核查细节再拍板。`
            : `元首课顺理成章、纲举目张，主名正言顺、上层推动顺遂，是最端正有力的发传格局。`;
      } else {
        c1 = resolveMultiKe(pool, mode);
      }
      c2 = heavenOn(c1);
      c3 = heavenOn(c2);
      steps.push(`中传取初传「${BRANCHES[c1]}」之天盘上神「${BRANCHES[c2]}」，末传取中传「${BRANCHES[c2]}」之天盘上神「${BRANCHES[c3]}」。`);
    }
    // -----------------------------------------------------------------------
    // 宗门 ⑦：八专课（仅备两课且无贼克，古法不查遥克直入八专！）
    // -----------------------------------------------------------------------
    else if (distinctCount === 2) {
      zongmen = '八专';
      steps.push(`日干「${STEMS[dayStem]}」寄宫「${BRANCHES[STEM_JIGONG[dayStem]]}」与日支同位，四课仅备两课且无上下贼克，依古法不查遥克，直入【八专门】。`);
      if (isYangDay) {
        c1 = mod(S1 + 2, 12);
        c2 = S1;
        c3 = S1;
        subType = '阳日八专（帷簿不修）';
        steps.push(`阳日从第一课干上神「${BRANCHES[S1]}」在天盘顺数三神（${BRANCHES[S1]}→${BRANCHES[mod(S1 + 1, 12)]}→${BRANCHES[c1]}）得初传「${BRANCHES[c1]}」，中末传俱取干上神「${BRANCHES[S1]}」。`);
      } else {
        c1 = mod(S4 - 2, 12);
        c2 = S1;
        c3 = S1;
        subType = c1 === S1 ? '阴日八专 · 独足格' : '阴日八专（帷簿不修）';
        steps.push(`阴日从第四课支阴「${BRANCHES[S4]}」在天盘逆数三神（${BRANCHES[S4]}→${BRANCHES[mod(S4 - 1, 12)]}→${BRANCHES[c1]}）得初传「${BRANCHES[c1]}」，中末传俱取干上神「${BRANCHES[S1]}」。`);
      }
      summary = c1 === S1
        ? `八专独足格（三传皆「${BRANCHES[c1]}」），力量高度集中于一点，宜专一深耕，忌三心二意。`
        : `八专干支同位主事聚焦自我或关系纠缠不清，宜守边界、防私心偏执。`;
    }
    // -----------------------------------------------------------------------
    // 宗门 ④：遥克课（四课无贼克，查二三四课上神与日干相克：先神克干蒿矢，后干克神弹射）
    // -----------------------------------------------------------------------
    else {
      const yaokeCandidates = [siKe[1], siKe[2], siKe[3]];
      const haoshi = [];
      const danshe = [];
      const seenH = new Set();
      const seenD = new Set();
      const de = STEM_ELEM[dayStem];

      for (const k of yaokeCandidates) {
        const te = BRANCH_ELEM[k.top];
        if (controls(te, de) && !seenH.has(k.top)) {
          seenH.add(k.top);
          haoshi.push(k);
        } else if (controls(de, te) && !seenD.has(k.top)) {
          seenD.add(k.top);
          danshe.push(k);
        }
      }

      if (haoshi.length > 0 || danshe.length > 0) {
        const isHaoshi = haoshi.length > 0;
        const pool = isHaoshi ? haoshi : danshe;
        steps.push(`四课上下无贼克，转查【遥克门】：二三四课上神中发现${isHaoshi ? '神克日干（蒿矢）' : '日干克神（弹射）'}候选（${pool.map((x) => `第${x.index}课${BRANCHES[x.top]}`).join('、')}）。`);

        if (pool.length === 1) {
          c1 = pool[0].top;
          zongmen = '遥克';
          subType = isHaoshi ? '蒿矢课（神遥克日）' : '弹射课（日遥克神）';
          steps.push(`遥克唯一，取「${BRANCHES[c1]}」为初传。`);
        } else {
          // 多遥克走比用（若俱比/俱不比再以涉害/先见定）
          const dayYY = dayStem % 2;
          const matched = pool.filter((x) => (x.top % 2) === dayYY);
          if (matched.length === 1) {
            c1 = matched[0].top;
            zongmen = '遥克';
            subType = isHaoshi ? '蒿矢课（遥克比用）' : '弹射课（遥克比用）';
            steps.push(`多神遥克走比用：唯「${BRANCHES[c1]}」与日干${STEMS[dayStem]}阴阳相同，取为初传。`);
          } else {
            const subPool = matched.length > 1 ? matched : pool;
            c1 = resolveMultiKe(subPool, isHaoshi ? 'ke' : 'zei');
            zongmen = '遥克';
            subType = isHaoshi ? '蒿矢课（遥克涉害）' : '弹射课（遥克涉害）';
          }
        }
        c2 = heavenOn(c1);
        c3 = heavenOn(c2);
        steps.push(`中传取初传天盘上神「${BRANCHES[c2]}」，末传取中传天盘上神「${BRANCHES[c3]}」。`);
        summary = isHaoshi
          ? `蒿矢课如蓬蒿作箭，虽有外部克制/压力传来，但力道偏虚，不必过度惊慌（见金则力实）。`
          : `弹射课如持弹打鸟，主我方主动向外争取谋求，须看目标旺衰与是否落空，防费力扑空。`;
      }
      // ---------------------------------------------------------------------
      // 宗门 ⑥：别责课（四课缺一仅备三课，无贼克无遥克）
      // ---------------------------------------------------------------------
      else if (distinctCount === 3) {
        zongmen = '别责';
        steps.push(`四课重见一课仅备三课（不备），且上下无贼克、二三四课无遥克，入【别责门】。`);
        if (isYangDay) {
          const heStem = (dayStem + 5) % 10;
          const heJigong = STEM_JIGONG[heStem];
          c1 = heavenOn(heJigong);
          c2 = S1;
          c3 = S1;
          subType = '阳日别责（芜淫/干合发用）';
          steps.push(`阳日「${STEMS[dayStem]}」五合「${STEMS[heStem]}」，「${STEMS[heStem]}」寄宫于「${BRANCHES[heJigong]}」，取地盘「${BRANCHES[heJigong]}」上神「${BRANCHES[c1]}」为初传，中末传俱取干上神「${BRANCHES[S1]}」。`);
        } else {
          // 正统《六壬大全》720课铁律：阴日取日支三合前一位本支（落天盘取神将遁干）为初传，中末取干上神
          c1 = mod(dayBranch + 4, 12);
          c2 = S1;
          c3 = S1;
          subType = '阴日别责（支前三合发用）';
          steps.push(`阴日取日支「${BRANCHES[dayBranch]}」三合前一位（支前四位）「${BRANCHES[c1]}」落天盘取其神将遁干为初传，中末传俱取干上神「${BRANCHES[S1]}」。`);
        }
        summary = `别责课主自身条件尚缺一环，需借外力/合伙人/第三方斡旋成事，忌孤军奋战。`;
      }
      // ---------------------------------------------------------------------
      // 宗门 ⑤：昴星课（四课俱全，无贼克无遥克）
      // ---------------------------------------------------------------------
      else {
        zongmen = '昴星';
        steps.push(`四课俱全（四课皆不同），且全无贼克、全无遥克，依古法入【昴星门】（酉为从魁昴星之位）。`);
        if (isYangDay) {
          c1 = heavenOn(9); // 仰视地盘酉上神
          c2 = S3;
          c3 = S1;
          subType = '虎视转蓬（阳日昴星）';
          steps.push(`阳日「仰视」地盘酉宫天盘上神「${BRANCHES[c1]}」为初传，中传取支上神「${BRANCHES[c2]}」，末传取干上神「${BRANCHES[c3]}」。`);
          summary = `阳昴星「虎视转蓬」主表面平静、暗藏机锋，远行宜慎、居家宜防暗中变动。`;
        } else {
          c1 = earthUnder(9); // 俯视天盘酉下地盘神
          c2 = S1;
          c3 = S3;
          subType = '冬蛇掩目（阴日昴星）';
          steps.push(`阴日「俯视」天盘酉神脚下之地盘宫「${BRANCHES[c1]}」为初传，中传取干上神「${BRANCHES[c2]}」，末传取支上神「${BRANCHES[c3]}」。`);
          summary = `阴昴星「冬蛇掩目」主藏锋守拙、不宜高调张扬，适合暗中筹谋、避开明面风头。`;
        }
      }
    }

    return {
      zongmen,
      subType,
      summary,
      extraNote,
      steps,
      branches: [c1, c2, c3],
      distinctLessonsCount: distinctCount,
      isFuyin,
      isFanyin
    };
  }

  // 检测经典课体与《毕法赋》常见格局
  function detectPatterns(chart) {
    const tags = [];
    const { sanChuan, siKe, guiren, pillars, shensha, heavenOn, earthUnder } = chart;
    const [c1, c2, c3] = sanChuan.map((t) => t.branch);
    const dayStem = pillars.day.stem;
    const dayBranch = pillars.day.branch;
    const S1 = siKe[0].top;
    const S3 = siKe[2].top;

    // 1. 联茹格（顺进茹 / 逆退茹 / 间传）
    if (mod(c2 - c1, 12) === 1 && mod(c3 - c2, 12) === 1) {
      tags.push({ name: '进茹格', level: 'good', desc: `三传「${BRANCHES[c1]}${BRANCHES[c2]}${BRANCHES[c3]}」顺次递进，主步步推进、连绵发展，利顺势扩张。` });
    } else if (mod(c1 - c2, 12) === 1 && mod(c2 - c3, 12) === 1) {
      tags.push({ name: '退茹格', level: 'warn', desc: `三传「${BRANCHES[c1]}${BRANCHES[c2]}${BRANCHES[c3]}」逆次退行，主退守收缩、回溯旧案，利收尾止损。` });
    } else if (mod(c2 - c1, 12) === 2 && mod(c3 - c2, 12) === 2) {
      tags.push({ name: '顺间传', level: 'info', desc: `三传隔位顺进，节奏明快跳跃，主跨越式推进。` });
    } else if (mod(c1 - c2, 12) === 2 && mod(c2 - c3, 12) === 2) {
      tags.push({ name: '逆间传', level: 'info', desc: `三传隔位逆退，主节节回退、反复修正。` });
    }

    // 2. 三合局
    const scSet = new Set([c1, c2, c3]);
    if (scSet.size === 3) {
      if (scSet.has(8) && scSet.has(0) && scSet.has(4)) tags.push({ name: '润下格（申子辰水局）', level: 'info', desc: '三传合水局，主流通变动、人脉汇流，事宜顺势而为。' });
      if (scSet.has(2) && scSet.has(6) && scSet.has(10)) tags.push({ name: '炎上格（寅午戌火局）', level: 'info', desc: '三传合火局，主声势浩大、急促曝光，防虎头蛇尾。' });
      if (scSet.has(5) && scSet.has(9) && scSet.has(1)) tags.push({ name: '从革格（巳酉丑金局）', level: 'info', desc: '三传合金局，主果断革新、切割重组，利改制破旧。' });
      if (scSet.has(11) && scSet.has(3) && scSet.has(7)) tags.push({ name: '曲直格（亥卯未木局）', level: 'good', desc: '三传合木局，主生发伸展、仁和合作，利长期孵化。' });
    }

    // 3. 铸印 / 斫轮 / 轩盖 / 斩关
    if (scSet.has(5) && scSet.has(10) && scSet.has(3)) {
      tags.push({ name: '铸印格', level: 'good', desc: '三传巳（炉）戌（印）卯（模）齐备，大吉之象，利晋升、签大单、掌实权。' });
    }
    if (heavenOn(8) === 3 || heavenOn(3) === 8 || (scSet.has(3) && (scSet.has(8) || scSet.has(9)))) {
      if (c1 === 3 && (earthUnder(3) === 8 || earthUnder(3) === 9)) {
        tags.push({ name: '斫轮格', level: 'good', desc: '卯木临申酉金发用（斧斤斫木成车轮），主得贵人雕琢、技能变现、谋事成器。' });
      }
    }
    if (scSet.has(6) && scSet.has(3) && scSet.has(0)) {
      tags.push({ name: '轩盖格', level: 'good', desc: '胜光(午)、太冲(卯)、神后(子)三传俱全，古称「轩盖乘风」，主出行顺遂、名利双收。' });
    }
    if ((c1 === 4 || c1 === 10) && (c1 === S1 || c1 === S3)) {
      tags.push({ name: '斩关格', level: 'warn', desc: `魁罡（${BRANCHES[c1]}）临干支发用，如刀斩关隘，利破冰、跳槽、脱困，不利守旧。` });
    }

    // 4. 三奇 / 六仪
    const xunB = pillars.day.xunBranch;
    const xunQi = (xunB === 0 || xunB === 10) ? 1 : (xunB === 8 || xunB === 6) ? 0 : 11; // 甲子甲戌丑 甲申甲午子 甲辰甲寅亥
    if (scSet.has(xunQi)) {
      tags.push({ name: '旬奇入传', level: 'good', desc: `本旬旬奇「${BRANCHES[xunQi]}」入三传，主关键时刻常有奇招解困。` });
    }
    if (scSet.has(xunB)) {
      tags.push({ name: '六仪入传', level: 'good', desc: `本旬旬首六仪「${BRANCHES[xunB]}」入三传，主有规矩章法与正统助力。` });
    }

    // 5. 度厄 / 无禄 / 绝嗣
    const zeiCount = siKe.filter((k) => k.rel === 'zei').length;
    const keCount = siKe.filter((k) => k.rel === 'ke').length;
    if (keCount >= 3) {
      tags.push({ name: '无禄格（三上克下）', level: 'risk', desc: '四课三处以上「上克下」，外部约束与上层压力偏重，宜低调避锋芒。' });
    }
    if (zeiCount >= 3) {
      tags.push({ name: '绝嗣格（三下贼上）', level: 'risk', desc: '四课三处以上「下贼上」，内部耗损或下属/基层反噬风险高，宜安内为先。' });
    }

    // 6. 贵人特殊状态
    if (guiren.earthBranch === 11) {
      tags.push({ name: '贵登天门', level: 'good', desc: '天乙贵人临地盘亥宫（天门），诸煞退避，谋事极易逢高层暗助。' });
    } else if (guiren.earthBranch === 4 || guiren.earthBranch === 10) {
      tags.push({ name: '贵人入狱', level: 'warn', desc: `天乙贵人临地盘${BRANCHES[guiren.earthBranch]}（天罗地网），贵人自身受困，暂难第一时间出手。` });
    }

    // 7. 闭口课（旬尾加旬首）
    const xunTail = mod(xunB + 9, 12);
    if (heavenOn(xunB) === xunTail) {
      tags.push({ name: '闭口课', level: 'warn', desc: `旬尾「${BRANCHES[xunTail]}」加临旬首「${BRANCHES[xunB]}」，主口风紧、对方隐瞒实情或交易卡住。` });
    }

    // 8. 空亡与德禄
    const allKong = sanChuan.every((t) => t.isKong);
    if (allKong) {
      tags.push({ name: '三传全空', level: 'risk', desc: '初、中、末三传皆落旬空，主事情雷声大雨点小，或时机未熟需待出空。' });
    } else if (sanChuan[0].isKong) {
      tags.push({ name: '初传落空', level: 'warn', desc: '发用初传落空亡，主开局虚浮、最初想法容易生变，宜看中末落实。' });
    } else if (sanChuan[2].isKong) {
      tags.push({ name: '末传落空', level: 'warn', desc: '末传归宿落空亡，主虎头蛇尾、后劲不足，宜见好就收及时落袋。' });
    }

    if (S1 === shensha.riDe || c1 === shensha.riDe) {
      tags.push({ name: '日德临用', level: 'good', desc: `日德「${BRANCHES[shensha.riDe]}」临干上或初传，自带逢凶化吉之气。` });
    }
    if (S1 === shensha.riLu || c1 === shensha.riLu) {
      tags.push({ name: '日禄临用', level: 'good', desc: `日禄「${BRANCHES[shensha.riLu]}」临干上或初传，主有稳定收益与实打实回报。` });
    }

    return tags;
  }

  // 主排盘入口（支持日期时间起课，也支持直接传入四柱/月将/占时用于黄金校验）
  function castChart(options) {
    const opts = options || {};
    let cal;
    if (opts.direct) {
      // 直接指定干支与月将占时（供经典古例校验及手动定课）
      const d = opts.direct;
      const mkP = (s, b) => {
        const xb = mod(b - s, 12);
        return {
          stem: s,
          branch: b,
          text: STEMS[s] + BRANCHES[b],
          xunHead: '甲' + BRANCHES[xb],
          xunBranch: xb,
          kong: [mod(xb + 10, 12), mod(xb + 11, 12)],
          kongText: BRANCHES[mod(xb + 10, 12)] + BRANCHES[mod(xb + 11, 12)]
        };
      };
      const pDay = mkP(d.dayStem, d.dayBranch);
      const pMonth = mkP(d.monthStem != null ? d.monthStem : 0, d.monthBranch != null ? d.monthBranch : 2);
      const pYear = mkP(d.yearStem != null ? d.yearStem : 0, d.yearBranch != null ? d.yearBranch : 0);
      const pHour = mkP(mod((d.dayStem % 5) * 2 + d.zhanShi, 10), d.zhanShi);
      let sidaKong = '无（五行俱全）';
      if (pDay.xunBranch === 0 || pDay.xunBranch === 6) sidaKong = '水空（甲子/甲午旬纳音缺水）';
      else if (pDay.xunBranch === 2 || pDay.xunBranch === 8) sidaKong = '金空（甲寅/甲申旬纳音缺金）';
      cal = {
        inputDateTime: d.label || '直接定课',
        effectiveDateTime: d.label || '直接定课',
        useTrueSolar: false,
        longitude: 120.0,
        eotMinutes: 0,
        totalSolarOffsetMin: 0,
        lateZiMode: 'nextDay',
        isLateZi: false,
        sunApparentLon: 0,
        ganZhiYear: d.ganZhiYear || 2026,
        pillars: { year: pYear, month: pMonth, day: pDay, hour: pHour },
        sidaKong,
        currentTermName: '手动定课',
        currentZhongqiName: '手动定课',
        currentZhongqiTime: '-',
        nextZhongqiName: '-',
        nextZhongqiTime: '-',
        yuejiangZhongqi: d.yuejiang,
        yuejiangJieqi: d.yuejiang
      };
    } else {
      cal = computeCalendar(opts);
    }

    const dayStem = cal.pillars.day.stem;
    const dayBranch = cal.pillars.day.branch;
    const monthBranch = cal.pillars.month.branch;
    const yearBranch = cal.pillars.year.branch;
    const xunBranch = cal.pillars.day.xunBranch;

    // 占时（默认取时柱地支，支持活时手动/抽签覆盖）
    const zhanShi = opts.zhanShi != null ? mod(opts.zhanShi, 12) : cal.pillars.hour.branch;
    const zhanShiSource = opts.zhanShi != null && opts.zhanShi !== cal.pillars.hour.branch ? '活时指定' : '正时起课';

    // 月将口径：zhongqi（默认正统交中气）| jieqi（交节换将）| manual（手动指定）
    const yuejiangMode = opts.yuejiangMode || 'zhongqi';
    let yuejiang = cal.yuejiangZhongqi;
    if (yuejiangMode === 'jieqi') {
      yuejiang = cal.yuejiangJieqi;
    } else if (yuejiangMode === 'manual' && opts.manualYuejiang != null) {
      yuejiang = mod(opts.manualYuejiang, 12);
    }

    // 天地盘映射
    const heavenOn = (earth) => mod(yuejiang + (earth - zhanShi), 12);
    const earthUnder = (heaven) => mod(zhanShi + (heaven - yuejiang), 12);

    // 十二天将（贵人顺逆铁律）
    const guirenFormula = opts.guirenFormula === 'jiayang' ? 'jiayang' : 'daquan';
    const guirenTable = guirenFormula === 'jiayang' ? GUIREN_JIAYANG : GUIREN_DAQUAN;
    const autoIsDay = zhanShi >= 3 && zhanShi <= 8; // 卯~申为昼，酉~寅为夜
    const dayNightMode = opts.dayNight === 'day' || opts.dayNight === 'night' ? opts.dayNight : 'auto';
    const isDayGui = dayNightMode === 'auto' ? autoIsDay : dayNightMode === 'day';

    // 贵人乘于天盘 guiHeaven，看其所临地盘 guiEarth 定顺逆：亥子丑寅卯辰顺行，巳午未申酉戌逆行
    const guiHeaven = guirenTable[dayStem][isDayGui ? 0 : 1];
    const guiEarth = earthUnder(guiHeaven);
    const guiForward = guiEarth === 11 || guiEarth <= 4; // 亥(11), 子(0), 丑(1), 寅(2), 卯(3), 辰(4)

    // 每个天盘地支对应的天将索引 (0..11)
    const generalOfHeaven = new Array(12);
    for (let i = 0; i < 12; i++) {
      const h = guiForward ? mod(guiHeaven + i, 12) : mod(guiHeaven - i, 12);
      generalOfHeaven[h] = i;
    }

    // 天地盘十二宫详表（按地盘 0子~11亥）
    const palaces = [];
    for (let e = 0; e < 12; e++) {
      const h = heavenOn(e);
      const genIdx = generalOfHeaven[h];
      const dun = getDunGan(xunBranch, h);
      const ws = getWangShuai(monthBranch, h);
      palaces.push({
        earth: e,
        earthName: BRANCHES[e],
        heaven: h,
        heavenName: BRANCHES[h],
        heavenElem: ELEMS[BRANCH_ELEM[h]],
        yuejiangName: YUEJIANG_NAMES[h],
        generalIdx: genIdx,
        generalName: GENERALS[genIdx],
        generalShort: GENERALS_SHORT[genIdx],
        generalNature: GENERALS_JI_XIONG[genIdx],
        dunGan: dun.text,
        isKong: dun.isKong,
        liuqin: getLiuqin(dayStem, h),
        wangShuai: ws,
        hostedStems: EARTH_HOSTED_STEMS[e].map((st) => STEMS[st])
      });
    }

    // 排四课
    const jigong = STEM_JIGONG[dayStem];
    const S1 = heavenOn(jigong);
    const S2 = heavenOn(S1);
    const S3 = heavenOn(dayBranch);
    const S4 = heavenOn(S3);

    function buildLesson(idx, label, bottomText, bottomBranch, bottomElem, topBranch) {
      const topElem = BRANCH_ELEM[topBranch];
      let rel = 'none';
      let relText = '无克';
      if (controls(bottomElem, topElem)) {
        rel = 'zei';
        relText = '下贼上';
      } else if (controls(topElem, bottomElem)) {
        rel = 'ke';
        relText = '上克下';
      } else if (generates(bottomElem, topElem)) {
        relText = '下生上';
      } else if (generates(topElem, bottomElem)) {
        relText = '上生下';
      } else if (topElem === bottomElem) {
        relText = '比和';
      }
      const genIdx = generalOfHeaven[topBranch];
      const dun = getDunGan(xunBranch, topBranch);
      return {
        index: idx,
        label,
        bottomText,
        bottomBranch,
        bottomElem: ELEMS[bottomElem],
        top: topBranch,
        topName: BRANCHES[topBranch],
        topElem: ELEMS[topElem],
        yuejiangName: YUEJIANG_NAMES[topBranch],
        generalIdx: genIdx,
        generalName: GENERALS[genIdx],
        generalShort: GENERALS_SHORT[genIdx],
        generalNature: GENERALS_JI_XIONG[genIdx],
        dunGan: dun.text,
        isKong: dun.isKong,
        liuqin: getLiuqin(dayStem, topBranch),
        wangShuai: getWangShuai(monthBranch, topBranch),
        rel,
        relText
      };
    }

    const siKe = [
      buildLesson(1, '第一课（干阳）', STEMS[dayStem], jigong, STEM_ELEM[dayStem], S1),
      buildLesson(2, '第二课（干阴）', BRANCHES[S1], S1, BRANCH_ELEM[S1], S2),
      buildLesson(3, '第三课（支阳）', BRANCHES[dayBranch], dayBranch, BRANCH_ELEM[dayBranch], S3),
      buildLesson(4, '第四课（支阴）', BRANCHES[S3], S3, BRANCH_ELEM[S3], S4)
    ];

    // 九宗门发三传
    const derivation = deriveSanChuan({
      dayStem,
      dayBranch,
      yuejiang,
      zhanShi,
      heavenOn,
      earthUnder,
      siKe
    });

    const sanChuanLabels = ['初传（发用）', '中传（过程）', '末传（归宿）'];
    const sanChuan = derivation.branches.map((b, i) => {
      const genIdx = generalOfHeaven[b];
      const dun = getDunGan(xunBranch, b);
      const eUnder = earthUnder(b);
      return {
        step: i + 1,
        label: sanChuanLabels[i],
        branch: b,
        branchName: BRANCHES[b],
        branchElem: ELEMS[BRANCH_ELEM[b]],
        earthUnder: eUnder,
        earthUnderName: BRANCHES[eUnder],
        yuejiangName: YUEJIANG_NAMES[b],
        generalIdx: genIdx,
        generalName: GENERALS[genIdx],
        generalShort: GENERALS_SHORT[genIdx],
        generalNature: GENERALS_JI_XIONG[genIdx],
        dunGan: dun.text,
        isKong: dun.isKong,
        liuqin: getLiuqin(dayStem, b),
        wangShuai: getWangShuai(monthBranch, b)
      };
    });

    // 32 核心神煞完整计算（严格按《六壬大全》《御定六壬直指》）
    const mOff = mod(monthBranch - 2, 12); // 0正月寅 .. 11腊月丑
    const seasonIdx = Math.floor(mOff / 3); // 0春 1夏 2秋 3冬
    const shensha = {
      riDe: RI_DE[dayStem],
      riLu: RI_LU[dayStem],
      ganMa: getYiMa(jigong),
      yiMa: getYiMa(dayBranch),
      tianMa: mod(6 + mOff * 2, 12),
      dingMa: mod(xunBranch + 3, 12),
      huangShu: [2, 5, 8, 11][seasonIdx],
      huangEn: [10, 1, 4, 7, 3, 9, 0, 6, 11, 2, 5, 8][mOff],
      tianZhao: mod(11 + mOff, 12),
      xinShen: [8, 10, 2, 1, 11, 4, 5, 7, 6, 9, 0, 3][mOff],
      tianYi: mod(4 + mOff, 12),
      diYi: mod(mOff, 12),
      huoYao: [8, 5, 2, 11][dayBranch % 4],
      shengQi: mod(mOff, 12),
      siQi: mod(6 + mOff, 12),
      sangMen: mod(yearBranch + 2, 12),
      diaoKe: mod(yearBranch + 10, 12),
      feiLian: [10, 5, 6, 7, 2, 3, 4, 11, 0, 1, 8, 9][mOff],
      daSha: mod(10 - mOff, 12),
      taoHua: getTaoHua(dayBranch),
      guChen: [5, 8, 11, 2][seasonIdx],
      guaSu: [1, 4, 7, 10][seasonIdx],
      tianXi: [10, 1, 4, 7][seasonIdx],
      hongLuan: mod(3 - yearBranch, 12),
      xunKong: cal.pillars.day.kong[0],
      sidaKong: -1,
      tianMu: [4, 7, 10, 1][seasonIdx],
      diEr: [10, 1, 4, 7][seasonIdx],
      jieSha: getJieSha(dayBranch),
      huaGai: getHuaGai(dayBranch),
      yangRen: YANG_REN[dayStem],
      riMu: ELEM_MU[STEM_ELEM[dayStem]]
    };

    const shenshaOrder = [
      'riDe', 'riLu', 'ganMa', 'yiMa', 'tianMa', 'dingMa',
      'huangShu', 'huangEn', 'tianZhao', 'xinShen', 'tianYi', 'diYi',
      'huoYao', 'shengQi', 'siQi', 'sangMen', 'diaoKe', 'feiLian',
      'daSha', 'taoHua', 'guChen', 'guaSu', 'tianXi', 'hongLuan',
      'xunKong', 'sidaKong', 'tianMu', 'diEr', 'jieSha', 'huaGai',
      'yangRen', 'riMu'
    ];

    const shenshaList = shenshaOrder.map((key) => {
      const meta = SHENSHA_META[key];
      const b = shensha[key];
      if (key === 'xunKong') {
        return {
          key, name: meta.name, nature: meta.nature, branch: b,
          branchName: cal.pillars.day.kongText,
          heavenOnIt: cal.pillars.day.kong.map((x) => BRANCHES[heavenOn(x)]).join('/'),
          earthUnderIt: cal.pillars.day.kong.map((x) => BRANCHES[earthUnder(x)]).join('/'),
          note: meta.plain, formula: meta.formula, classical: meta.classical
        };
      }
      if (key === 'sidaKong') {
        return {
          key, name: meta.name, nature: meta.nature, branch: -1,
          branchName: cal.sidaKong.split('（')[0],
          heavenOnIt: '-', earthUnderIt: '-',
          note: meta.plain, formula: meta.formula, classical: meta.classical
        };
      }
      return {
        key, name: meta.name, nature: meta.nature, branch: b,
        branchName: BRANCHES[b],
        heavenOnIt: BRANCHES[heavenOn(b)],
        earthUnderIt: BRANCHES[earthUnder(b)],
        note: meta.plain, formula: meta.formula, classical: meta.classical
      };
    });

    // 为十二宫与三传挂载高频核心神煞标签（供盘面芯片直点下钻）
    const INLINE_SS_KEYS = ['riDe', 'riLu', 'yiMa', 'tianMa', 'dingMa', 'huangShu', 'tianYi', 'shengQi', 'siQi', 'tianXi', 'hongLuan', 'taoHua', 'guChen', 'guaSu', 'jieSha', 'riMu'];
    const ssByBranch = Array.from({ length: 12 }, () => []);
    for (const key of INLINE_SS_KEYS) {
      const b = shensha[key];
      if (b >= 0 && b < 12) ssByBranch[b].push({ key, name: SHENSHA_META[key].name, nature: SHENSHA_META[key].nature });
    }
    palaces.forEach((p) => { p.shenshaTags = ssByBranch[p.heaven]; });
    sanChuan.forEach((t) => { t.shenshaTags = ssByBranch[t.branch]; });

    // 本命与行年（可选）
    let mingNian = null;
    if (opts.birthYear && Number.isFinite(Number(opts.birthYear))) {
      const by = Math.floor(Number(opts.birthYear));
      const gender = opts.gender === '女' ? '女' : '男';
      const bmIdx60 = mod(by - 4, 60);
      const bmStem = bmIdx60 % 10;
      const bmBranch = bmIdx60 % 12;
      const virtualAge = cal.ganZhiYear - by + 1;
      // 男一岁丙寅(idx 2)顺行，女一岁壬申(idx 8)逆行
      const xnIdx60 = gender === '男'
        ? mod(2 + (virtualAge - 1), 60)
        : mod(8 - (virtualAge - 1), 60);
      const xnStem = xnIdx60 % 10;
      const xnBranch = xnIdx60 % 12;
      const bmTop = heavenOn(bmBranch);
      const xnTop = heavenOn(xnBranch);
      mingNian = {
        birthYear: by,
        gender,
        virtualAge,
        benming: {
          text: STEMS[bmStem] + BRANCHES[bmBranch],
          branch: bmBranch,
          branchName: BRANCHES[bmBranch],
          top: bmTop,
          topName: BRANCHES[bmTop],
          generalName: GENERALS[generalOfHeaven[bmTop]],
          generalShort: GENERALS_SHORT[generalOfHeaven[bmTop]],
          liuqin: getLiuqin(dayStem, bmTop)
        },
        xingnian: {
          text: STEMS[xnStem] + BRANCHES[xnBranch],
          branch: xnBranch,
          branchName: BRANCHES[xnBranch],
          top: xnTop,
          topName: BRANCHES[xnTop],
          generalName: GENERALS[generalOfHeaven[xnTop]],
          generalShort: GENERALS_SHORT[generalOfHeaven[xnTop]],
          liuqin: getLiuqin(dayStem, xnTop)
        }
      };
    }

    const chart = {
      question: opts.question || '',
      calendar: cal,
      pillars: cal.pillars,
      yuejiang,
      yuejiangBranchName: BRANCHES[yuejiang],
      yuejiangName: YUEJIANG_NAMES[yuejiang],
      yuejiangMode,
      zhanShi,
      zhanShiName: BRANCHES[zhanShi],
      zhanShiSource,
      guiren: {
        formula: guirenFormula,
        formulaLabel: guirenFormula === 'jiayang' ? '甲羊戊庚牛' : '《六壬大全》甲戊庚牛羊',
        dayNightMode,
        isDayGui,
        dayNightLabel: isDayGui ? '昼贵' : '夜贵',
        heavenBranch: guiHeaven,
        heavenName: BRANCHES[guiHeaven],
        earthBranch: guiEarth,
        earthName: BRANCHES[guiEarth],
        forward: guiForward,
        directionLabel: guiForward ? '阳顺行（亥~辰）' : '阴逆行（巳~戌）'
      },
      heavenOn,
      earthUnder,
      palaces,
      siKe,
      sanChuan,
      derivation,
      shensha,
      shenshaList,
      mingNian
    };

    chart.patterns = detectKeti64(chart);
    chart.zhizhiRichen = buildZhizhiRichen(chart);
    chart.bifafu = detectBifafu(chart);
    chart.qimen = buildQimenAnalysis(chart);
    chart.yingqi = buildYingqiAnalysis(chart);
    return chart;
  }

  // 生成大白话象义组合解读（用于点传/点课/点宫下钻面板）
  function explainCombination(chart, targetBranch, roleTitle, extraContext) {
    const genIdx = chart.palaces[chart.earthUnder(targetBranch)].generalIdx;
    const genInfo = GENERALS_DESC[genIdx];
    const yjInfo = YUEJIANG_DESC[targetBranch];
    const pDay = chart.pillars.day;
    const dun = getDunGan(pDay.xunBranch, targetBranch);
    const liuqin = getLiuqin(pDay.stem, targetBranch);
    const ws = getWangShuai(chart.pillars.month.branch, targetBranch);
    const eUnder = chart.earthUnder(targetBranch);

    const liuqinPlain = {
      '官鬼': '代表压力、上司、官方考核、竞争对手或疾病烦忧；旺相逢吉将则化压力为权柄名气。',
      '父母': '代表长辈贵人、合同证件、房产单位、庇护助力；也代表操心劳碌与前期筹备。',
      '兄弟': '代表平辈朋友、同事合伙、同行竞争；旺则有人帮衬，凶克则防分财争利。',
      '子孙': '代表解忧制鬼、创意输出、客户下属、自由落袋；逢官鬼压力时最喜子孙救应。',
      '妻财': '代表真金白银、利润营收、感情对象、物资资源；忌落空亡或被兄弟劫夺。'
    }[liuqin];

    const kongTip = dun.isKong
      ? '【落旬空提醒】此支落入日柱旬空，当前像“有影无形”或计划尚未落地，需待出空（填实或冲实之时）方见真实兑现。'
      : `旬遁天干为「${dun.text}」，气机实在无空亡。`;

    // 关联宫位（六冲、三合、三刑、六害）
    const chong = mod(targetBranch + 6, 12);
    const sanhe1 = mod(targetBranch + 4, 12);
    const sanhe2 = mod(targetBranch + 8, 12);
    const xing = XING_MAP[targetBranch];
    const hai = LIUHAI_MAP[targetBranch];
    const he = LIUHE_MAP[targetBranch];

    return {
      roleTitle,
      heavenName: BRANCHES[targetBranch],
      earthUnderName: BRANCHES[eUnder],
      yuejiangName: yjInfo.name,
      yuejiangTitle: yjInfo.title,
      yuejiangPlain: yjInfo.plain,
      generalName: genInfo.name,
      generalNature: genInfo.nature,
      generalPlain: genInfo.plain,
      liuqin,
      liuqinPlain,
      wangShuai: ws,
      dunGan: dun.text,
      isKong: dun.isKong,
      kongTip,
      extraContext: extraContext || '',
      relations: {
        chong, chongName: BRANCHES[chong],
        sanhe: [sanhe1, sanhe2], sanheNames: [BRANCHES[sanhe1], BRANCHES[sanhe2]],
        he, heName: BRANCHES[he],
        xing, xingName: BRANCHES[xing],
        hai, haiName: BRANCHES[hai]
      }
    };
  }

  // 生成纯文本课盘（发给书童断课 / CLI 输出）
  function formatPlainText(chart) {
    const p = chart.pillars;
    const lines = [];
    lines.push('【大六壬极简课盘】');
    if (chart.question) lines.push(`占问：${chart.question}`);
    lines.push(`时间：${chart.calendar.inputDateTime}${chart.calendar.useTrueSolar ? `（真太阳时 ${chart.calendar.effectiveDateTime}，经度 ${chart.calendar.longitude}°）` : ''}`);
    lines.push(`四柱：${p.year.text}年  ${p.month.text}月  ${p.day.text}日  ${p.hour.text}时（${p.day.xunHead}旬 · 旬空${p.day.kongText}）`);
    lines.push(`节气：${chart.calendar.currentTermName} ｜ 中气：${chart.calendar.currentZhongqiName}（${chart.calendar.currentZhongqiTime}）`);
    lines.push(`月将：${chart.yuejiangBranchName}将（${chart.yuejiangName}）加 ${chart.zhanShiName}时（${chart.zhanShiSource}）`);
    lines.push(`贵人：${chart.guiren.dayNightLabel}（${chart.guiren.formulaLabel}）· 贵人乘天盘${chart.guiren.heavenName}临地盘${chart.guiren.earthName} → ${chart.guiren.directionLabel}`);
    lines.push(`宗门：${chart.derivation.zongmen} · ${chart.derivation.subType}`);
    if (chart.patterns.length > 0) {
      lines.push(`课格：${chart.patterns.map((t) => t.name).join('、')}`);
    }
    if (chart.calendar.sidaKong && !chart.calendar.sidaKong.startsWith('无')) {
      lines.push(`四大空亡：${chart.calendar.sidaKong}`);
    }
    if (chart.mingNian) {
      const m = chart.mingNian;
      lines.push(`命年：${m.birthYear}年生（${m.gender} · ${m.virtualAge}虚岁）本命${m.benming.text}（上神${m.benming.topName}/${m.benming.generalShort}） · 行年${m.xingnian.text}（上神${m.xingnian.topName}/${m.xingnian.generalShort}）`);
    }

    lines.push('');
    lines.push('一、三传（初 · 中 · 末）');
    for (const t of chart.sanChuan) {
      const tag = t.isKong ? '【空】' : '';
      lines.push(`  ${t.label}：${t.liuqin}  ${t.isKong ? '○' : t.dunGan}${t.branchName}（${t.yuejiangName}）  ${t.generalName}  [${t.wangShuai.state}]${tag}`);
    }

    lines.push('');
    lines.push('二、四课（右起第一课至第四课）');
    const k4 = chart.siKe[3], k3 = chart.siKe[2], k2 = chart.siKe[1], k1 = chart.siKe[0];
    lines.push(`  天将：  ${k4.generalShort}    ${k3.generalShort}    ${k2.generalShort}    ${k1.generalShort}`);
    lines.push(`  上神：  ${k4.topName}    ${k3.topName}    ${k2.topName}    ${k1.topName}`);
    lines.push(`  下神：  ${k4.bottomText}    ${k3.bottomText}    ${k2.bottomText}    ${k1.bottomText}`);
    lines.push(`  课序：四课  三课  二课  一课`);
    const keNotes = chart.siKe.filter((k) => k.rel !== 'none').map((k) => `第${k.index}课${k.topName}/${k.bottomText}(${k.relText})`);
    lines.push(`  生克：${keNotes.length ? keNotes.join('，') : '四课上下无贼克'}`);

    lines.push('');
    lines.push('三、天地盘（巳午未申顶排标准式）');
    const cell = (e) => {
      const pal = chart.palaces[e];
      return `${pal.generalShort}${pal.heavenName}/${pal.earthName}`;
    };
    lines.push(`  ${cell(5)}  ${cell(6)}  ${cell(7)}  ${cell(8)}`);
    lines.push(`  ${cell(4)}              ${cell(9)}`);
    lines.push(`  ${cell(3)}              ${cell(10)}`);
    lines.push(`  ${cell(2)}  ${cell(1)}  ${cell(0)}  ${cell(11)}`);

    lines.push('');
    lines.push('四、发传推导');
    chart.derivation.steps.forEach((s, idx) => {
      lines.push(`  ${idx + 1}. ${s}`);
    });
    if (chart.derivation.extraNote) {
      lines.push(`  ※ ${chart.derivation.extraNote}`);
    }

    lines.push('');
    lines.push(`五、《御定六壬直指》日辰总断：${chart.zhizhiRichen.plain}`);
    if (chart.bifafu && chart.bifafu.length) {
      lines.push(`六、《毕法赋》命中（${chart.bifafu.length}条）：${chart.bifafu.map((b) => `第${b.code}法「${b.title}」`).join('、')}`);
    }
    if (chart.qimen) {
      lines.push(`七、《壬归》七门主客：${chart.qimen.balanceVerdict}`);
    }
    if (chart.yingqi) {
      lines.push(`八、快慢应期定级：${chart.yingqi.speedLevel} — ${chart.yingqi.horizonHint}`);
    }
    const coreSS = chart.shenshaList.slice(0, 14).map((s) => `${s.name}:${s.branchName}`).join('  ');
    lines.push(`九、核心神煞：${coreSS}`);
    return lines.join('\n');
  }

  // =========================================================================
  // 3.5 古籍典籍全百科词库（《御定六壬直指》《六壬大全》《毕法赋》《壬归》）
  // =========================================================================

  // ① 《御定六壬直指》官方 64 课体全典（原断提要 + 纯日常白话 + 出处）
  const KETI_64_DICT = {
    '元首': { name: '元首课', cat: '九宗门·贼克', level: 'good', zhizhi: '一上克下为元首，天制地、君制臣，顺理成章，纲举目张。百事端正光明，公谋大利，迁官进职顺遂。', plain: '上层主动定调、名正言顺的好局，按规矩正大光明推进最容易成事。', source: '《御定六壬直指·课经·元首》' },
    '重审': { name: '重审课', cat: '九宗门·贼克', level: 'warn', zhizhi: '一下贼上为重审，下犯上、逆而起用，凡事须再三审度，不可轻举。先难后易，利女占与后发制人。', plain: '事情由基层、内部或被动压力触发，先别急着拍板，反复核查细节再出手更稳。', source: '《御定六壬直指·课经·重审》' },
    '知一': { name: '知一课', cat: '九宗门·比用', level: 'info', zhizhi: '两三贼克并见，择与日干阴阳相比者发用，曰知一。事虽多歧，择其同气相投者专任之，一意可成。', plain: '眼下头绪或选项多，抓准和你步调一致、气场相合的那条主线专心做即可。', source: '《御定六壬直指·课经·知一》' },
    '涉害': { name: '涉害课', cat: '九宗门·涉害', level: 'warn', zhizhi: '俱比俱不比，历地盘受克最深者发用，名涉害。主经涉艰险，先苦后甘，宜防小人暗伤与奔波劳碌。', plain: '过程曲折磨人、需要趟水过关，切忌图快，做好拉锯和风控才能过关。', source: '《御定六壬直指·课经·涉害》' },
    '见机': { name: '见机课', cat: '九宗门·涉害', level: 'info', zhizhi: '涉害同深，先取地盘四孟（寅巳申亥）为用，曰见机。机微方动，见几而作，不俟终日，利抢占先手。', plain: '矛盾势均力敌时谁先看出苗头谁占先机，宜敏锐反应、尽早布局。', source: '《御定六壬直指·课经·涉害》' },
    '察微': { name: '察微课', cat: '九宗门·涉害', level: 'info', zhizhi: '涉害同深无孟，次取地盘四仲（子卯午酉）发用，曰察微。门户微动，宜明察秋毫，谨防细节生变。', plain: '关键藏在不起眼的细节和门户接口里，把细账和边界查清楚就能破局。', source: '《御定六壬直指·课经·涉害》' },
    '复等': { name: '复等/缀瑕课', cat: '九宗门·涉害', level: 'warn', zhizhi: '涉害孟仲俱等无以分轻重，阳日取干上、阴日取支上，名复等（亦称缀瑕）。主事有小疵纠葛，宜以主定客。', plain: '几边扯平难分高下，按“阳日盯自己主动、阴日看对方环境”来定夺。', source: '《御定六壬直指·课经·涉害》' },
    '蒿矢': { name: '蒿矢课', cat: '九宗门·遥克', level: 'warn', zhizhi: '四课无克，神遥克日干如蓬蒿作箭，射人无力；若遥克神属金则如箭带铁簇，不可轻视。', plain: '远处传来压力或质疑，多半雷声大雨点小，但若带金属刚性（申酉/白虎）须当真防范。', source: '《御定六壬直指·课经·遥克》' },
    '弹射': { name: '弹射课', cat: '九宗门·遥克', level: 'info', zhizhi: '四课无克，日干遥克他神如持弹打鸟，主我方主动远图谋求；中则得利，虚空则费力扑空。', plain: '你主动向外够一个目标，成不成全看目标是否实在（不空不衰），避免白费力气。', source: '《御定六壬直指·课经·遥克》' },
    '虎视转蓬': { name: '虎视转蓬（阳昴星）', cat: '九宗门·昴星', level: 'warn', zhizhi: '阳日无克仰视酉上发用，中支末干。如猛虎俯视、飞蓬转徙，外静内惊，远行宜慎，居家防虚惊变动。', plain: '表面风平浪静，暗地里盯得很紧，出门办事或重大决定务必多留后手。', source: '《御定六壬直指·课经·昴星》' },
    '冬蛇掩目': { name: '冬蛇掩目（阴昴星）', cat: '九宗门·昴星', level: 'warn', zhizhi: '阴日无克俯视酉下发用，中干末支。如冬蛇蛰伏掩目，宜藏锋守拙、隐忍待时，忌张扬露白。', plain: '眼下不适合高调出头，像冬眠蓄力一样低调把内功做好，避开明面风头。', source: '《御定六壬直指·课经·昴星》' },
    '别责': { name: '别责课', cat: '九宗门·别责', level: 'warn', zhizhi: '四课不备唯三课且无克，阳取干合上神、阴取支前三合，中末归干上。主事力不足，须假借他人之力方成。', plain: '单靠自己条件缺一环，必须找外援、合伙人或第三方牵线搭桥才能落地。', source: '《御定六壬直指·课经·别责》' },
    '八专': { name: '八专课', cat: '九宗门·八专', level: 'warn', zhizhi: '干支同位仅备两课无克，阳顺阴逆取三神发用。古称帷簿不修，主事涉私情纠缠或全凭一己专断。', plain: '人我边界粘连、容易情绪化或自说自话，谈感情防暧昧失界，办事忌一意孤行。', source: '《御定六壬直指·课经·八专》' },
    '独足': { name: '独足格', cat: '九宗门·八专', level: 'info', zhizhi: '八专阴日逆数三神复归干上，初中末三传一神独峙，名独足。力聚一点，守专则立，旁骛则倾。', plain: '全部筹码压在一个点上，只许聚焦深耕一件事，千万别东一榔头西一棒子。', source: '《御定六壬直指·课经·八专》' },
    '自任': { name: '自任格（阳伏吟）', cat: '九宗门·伏吟', level: 'warn', zhizhi: '阳日伏吟无克，取干上神发用，刑递中末。天地不动，主迟滞沉吟，唯靠己身担当破局。', plain: '局面僵住不动、外部推不动，想要破冰只能自己扛起责任慢慢撬动。', source: '《御定六壬直指·课经·伏吟》' },
    '自信': { name: '自信格（阴伏吟）', cat: '九宗门·伏吟', level: 'warn', zhizhi: '阴日伏吟无克，取支上神发用，刑递中末。主静守不动、信心内敛，宜安常待变，动则反生忧悔。', plain: '现在动不如静，先稳住基本盘、别瞎折腾，等外部信号松动再说。', source: '《御定六壬直指·课经·伏吟》' },
    '杜传': { name: '杜传格（伏吟逢自刑）', cat: '九宗门·伏吟', level: 'warn', zhizhi: '伏吟发用或中传逢辰午酉亥自刑，气塞不通，借支干互取或取冲为末，名杜传。主中途梗阻，须借冲开。', plain: '原本流程走到一半卡死自耗，必须换条路子或借外力冲击才能打通。', source: '《御定六壬直指·课经·伏吟》' },
    '无依': { name: '无依格（有克返吟）', cat: '九宗门·返吟', level: 'risk', zhizhi: '天地对冲而有贼克发用，初冲中、中冲末复归初，往来无定，名无依。主反覆无常、去而复返、难安其所。', plain: '事情像乒乓球一样来回拉扯反悔，适合速战速决了断旧账，不利求长久安稳。', source: '《御定六壬直指·课经·返吟》' },
    '井栏射': { name: '井栏射格（无克返吟）', cat: '九宗门·返吟', level: 'warn', zhizhi: '六墓无克返吟，以日支驿马发用，支上为中、干上为末。如箭出井栏，动中求生，主远行迁变而有转机。', plain: '僵局里突然冒出奔波变动，别怕折腾，主动跑动或换个环境反而能撞出转机。', source: '《御定六壬直指·课经·返吟》' },
    '三交': { name: '三交课', cat: '六十四课体', level: 'warn', zhizhi: '四仲（子午卯酉）加四仲，日辰发用交错临阴私之位，名三交。主内外暗通、人际交错、事涉隐秘勾连。', plain: '各方私下串通、明暗关系交织，台面下的沟通比台面上更关键，小心泄密。', source: '《御定六壬直指·课经·三交》' },
    '乱首': { name: '乱首课', cat: '六十四课体', level: 'risk', zhizhi: '日支加日干之上克干，或日干加日支之上受支克，上下倒置尊卑失序，名乱首。百事违逆，防卑犯尊、事起萧墙。', plain: '上下级或主客位置颠倒，容易以下犯上或自乱阵脚，务必先立规矩再谈合作。', source: '《御定六壬直指·课经·乱首》' },
    '赘婿': { name: '赘婿课', cat: '六十四课体', level: 'warn', zhizhi: '日干寄宫加临日支之上而被支克，或支加干上受干克，主客易位如男就女家，名赘婿。谋事仰人鼻息，利依附求成。', plain: '主场在对方手里，我方得放低身段配合借势，硬拗主导权反而吃亏。', source: '《御定六壬直指·课经·赘婿》' },
    '冲破': { name: '冲破课', cat: '六十四课体', level: 'risk', zhizhi: '干支上神相冲，或三传冲克日辰，名冲破。主谋事半途拆散、意见不合，唯占解忧脱讼反主速散。', plain: '正面对撞、容易谈崩或临时改期；但若是想摆脱麻烦、甩掉包袱反而干脆利落。', source: '《御定六壬直指·课经·冲破》' },
    '淫泆': { name: '淫泆课', cat: '六十四课体', level: 'warn', zhizhi: '天盘卯酉加临干支，或天后六合带桃花发用，主情欲流荡、心志不专、事多私情纠缠，名淫泆。', plain: '容易分心贪玩或卷入暧昧人情纠葛，谈公事别掺杂私情，守住底线。', source: '《御定六壬直指·课经·淫泆》' },
    '芜淫': { name: '芜淫课', cat: '六十四课体', level: 'risk', zhizhi: '四课干支上神彼此交互相克，夫妇各怀异心、宾主互相猜忌，名芜淫。主合作离心、家宅不睦。', plain: '双方各怀鬼胎、互相提防，合作或感情容易貌合神离，需摊开底牌重新对齐。', source: '《御定六壬直指·课经·芜淫》' },
    '解离': { name: '解离课', cat: '六十四课体', level: 'warn', zhizhi: '干支上神互相克绝或年命相冲，主亲者疏、合者散，名解离。利解约脱身，不利结盟合婚。', plain: '缘分或绑定正在松动解体，适合解约止损、各自单飞，强行捆绑反而难受。', source: '《御定六壬直指·课经·解离》' },
    '孤寡': { name: '孤寡课', cat: '六十四课体', level: 'warn', zhizhi: '孤辰寡宿临干支入三传，或干支休囚孤立无助，名孤寡。主独行寡合、求援难应，宜自立自强。', plain: '眼下帮手少、容易觉得孤立无援，别指望别人救场，靠自己独立稳住局面。', source: '《御定六壬直指·课经·孤寡》' },
    '度厄': { name: '度厄课', cat: '六十四课体', level: 'risk', zhizhi: '四课三上克下或三下贼上，克战重重如人过险关，名度厄。主内忧外患并至，唯谨守正道可度厄运。', plain: '四面承压、踩雷点偏多，当前以防守保命、稳过难关为第一目标，切忌冒进。', source: '《御定六壬直指·课经·度厄》' },
    '无禄': { name: '无禄课', cat: '六十四课体', level: 'risk', zhizhi: '四课三上克下唯有一课无克，且日禄不现或受制，名无禄。主上压过重、财禄难继、男占尤忌。', plain: '上面管得太死、回报却跟不上，别盲目加码投入，先保现金流与退路。', source: '《御定六壬直指·课经·无禄》' },
    '绝嗣': { name: '绝嗣课', cat: '六十四课体', level: 'risk', zhizhi: '四课三下贼上唯有一课无贼，下叛上侵、基业耗散，名绝嗣。主内部反噬、后继乏力、女占家宅尤须防。', plain: '内部漏洞或下属反弹消耗太大，先止血整顿内部，防止根基被掏空。', source: '《御定六壬直指·课经·绝嗣》' },
    '龙战': { name: '龙战课', cat: '六十四课体', level: 'risk', zhizhi: '卯酉日卯酉发用（或卯酉加临干支克战），门户往来争斗不休，名龙战。主事多反复争执，动摇难宁。', plain: '在关键出入口或方案交接处爆发拉锯战，反复修改折腾，需强力定规则止争。', source: '《御定六壬直指·课经·龙战》' },
    '灾厄': { name: '灾厄/殃咎课', cat: '六十四课体', level: 'risk', zhizhi: '三传递克日干、神将相战或干支乘墓带凶煞，名灾厄（殃咎）。主麻烦接踵，宜退避修省、以静制动。', plain: '连锁小麻烦容易扎堆找上门，近期降低动作幅度，别硬刚、把安全垫拉满。', source: '《御定六壬直指·课经·殃咎》' },
    '天狱': { name: '天狱课', cat: '六十四课体', level: 'risk', zhizhi: '日干墓神发用，或日本身坐墓又乘死囚凶将，名天狱。主行动受制、蒙蔽难伸，占讼防羁押、占病防沉重。', plain: '像被罩住一样视野受限、手脚施展不开，别签模糊协议，耐心等破墓出局。', source: '《御定六壬直指·课经·天狱》' },
    '天网': { name: '天网课', cat: '六十四课体', level: 'risk', zhizhi: '占时与发用克日，或魁罡辰戌加临干支克身，四面遮拦名天网。主进退维谷、谋事受阻，利守不利攻。', plain: '四周掣肘多、像撞上无形天花板，硬闯容易碰壁，宜收缩防线静候网开一面。', source: '《御定六壬直指·课经·天网》' },
    '天寇': { name: '天寇课', cat: '六十四课体', level: 'risk', zhizhi: '月离分至节气之日（四立分至）或玄武劫煞克日发用，名天寇。主途路失脱、小人暗算、合作防被截胡。', plain: '当心半路杀出程咬金或信息/钱财被截胡，出门与交易务必管好财物和底牌。', source: '《御定六壬直指·课经·天寇》' },
    '魄化': { name: '魄化课', cat: '六十四课体', level: 'risk', zhizhi: '日鬼死气临干支发用，或白虎乘日死神克日，名魄化。占病主危重，常占主精气神涣散、计划流产。', plain: '精力透支或项目气数已尽、推进无力，该休养就休养、该及时止损就别硬撑。', source: '《御定六壬直指·课经·魄化》' },
    '三奇': { name: '三奇格', cat: '六十四课体', level: 'good', zhizhi: '旬奇（甲子甲戌丑、甲申甲午子、甲辰甲寅亥）或天三奇入三传，名三奇。主遇难呈祥、奇谋解厄、意外惊喜。', plain: '关键时刻常有“神来之笔”或意外奇招救场，哪怕遇卡点也能柳暗花明。', source: '《御定六壬直指·课经·三奇》' },
    '六仪': { name: '六仪格', cat: '六十四课体', level: 'good', zhizhi: '当旬旬首（六甲所在之支）入三传，名六仪。尊崇端正，主事有章法、得正统支持与体面背书。', plain: '正统合规、有靠山有章法，走正规流程和官方通道最省力。', source: '《御定六壬直指·课经·六仪》' },
    '铸印': { name: '铸印格', cat: '六十四课体', level: 'good', zhizhi: '三传巳（火炉）戌（印模）卯（印坯）齐备，乃大吉官印之课。利升官掌权、签约立业、大单定锤。', plain: '实权落地、签约盖章的大吉象，特别适合推进晋升、拿资质或签核心大合同。', source: '《御定六壬直指·课经·铸印》' },
    '斫轮': { name: '斫轮格', cat: '六十四课体', level: 'good', zhizhi: '太冲卯木加临申酉金发用，如良工持斧斫木成轮。主雕琢成器、以技立身、虽经打磨终成大用。', plain: '经一番严格打磨修剪后反成精品，特别利专业技能变现、产品迭代和职场提拔。', source: '《御定六壬直指·课经·斫轮》' },
    '轩盖': { name: '轩盖格', cat: '六十四课体', level: 'good', zhizhi: '胜光午、太冲卯、神后子入传（尤喜乘龙贵），古称轩盖乘风。主高车驷马、名利双收、远行大吉。', plain: '体面风光、出行顺风顺水，利出差拜访大客户、对外亮相和提升个人名望。', source: '《御定六壬直指·课经·轩盖》' },
    '官爵': { name: '官爵格', cat: '六十四课体', level: 'good', zhizhi: '年命、日禄、驿马或太岁、月建、官星旺相齐入三传乘吉将，名官爵。主升迁拜爵、权重位高。', plain: '职场跃升和拿更高头衔的强信号，主动争取核心岗位和汇报展示很加分。', source: '《御定六壬直指·课经·官爵》' },
    '富贵': { name: '富贵格', cat: '六十四课体', level: 'good', zhizhi: '干支上神见日禄、驿马、贵人旺相不空，或天乙坐旺临财禄，名富贵。主财官两旺、资源丰厚。', plain: '人脉资源和真金白银双在线，既有贵人撑腰又有实打实的收益回报。', source: '《御定六壬直指·课经·富贵》' },
    '斩关': { name: '斩关格', cat: '六十四课体', level: 'warn', zhizhi: '魁罡（辰、戌）临干支发用，如持利刃斩破关隘，名斩关。利脱困、逃离、跳槽与破冰，不利固守旧摊。', plain: '快刀斩乱麻的破局象，非常适合跳槽、切赛道、撕开僵局，不适合原地死守。', source: '《御定六壬直指·课经·斩关》' },
    '闭口': { name: '闭口课', cat: '六十四课体', level: 'warn', zhizhi: '旬尾（六癸支）加临旬首（六甲支），首尾相衔不见其口，名闭口。主沉默难言、藏密不露、交易卡壳、占病忌绝食。', plain: '对方口风紧、藏着话不直说，或流程卡在沟通关口，别逼问，换侧面渠道核实。', source: '《御定六壬直指·课经·闭口》' },
    '游子': { name: '游子课', cat: '六十四课体', level: 'info', zhizhi: '季神（辰戌丑未）加孟神发用并带驿马丁马，或三传见马游动不止，名游子。主奔波在外、迁移变动、难安一处。', plain: '近期跑动多、出差或换环境概率高，心里也闲不住，适合外拓业务而非宅家。', source: '《御定六壬直指·课经·游子》' },
    '励德': { name: '励德课', cat: '六十四课体', level: 'good', zhizhi: '天乙贵人立于卯酉二门（日出日入之关），立身行德以召贵助，名励德。君子进德修业大吉，小人防改弦更张。', plain: '站在门户转折点上，靠口碑、诚信和专业度最容易打动关键贵人。', source: '《御定六壬直指·课经·励德》' },
    '盘珠': { name: '盘珠格', cat: '六十四课体', level: 'good', zhizhi: '四课三传支神紧相连贯如珠走盘，生生不息，名盘珠。主顺滑流畅、一气呵成、人脉资金周转灵动。', plain: '整件事丝滑连贯、环环相扣，像滚雪球一样顺畅推进，顺势借力即可。', source: '《御定六壬直指·课经·连茹盘珠》' },
    '全局曲直': { name: '全局·曲直格（亥卯未木局）', cat: '五行全局', level: 'good', zhizhi: '三传亥卯未全合木局，主仁和生发、枝叶舒展、合作共赢，利文教创意、农林与长线孵化。', plain: '温和成长、抱团共赢的节奏，适合长期培育项目和拓展人脉生态。', source: '《御定六壬直指·课经·全局》' },
    '全局炎上': { name: '全局·炎上格（寅午戌火局）', cat: '五行全局', level: 'info', zhizhi: '三传寅午戌全合火局，主声势赫奕、迅猛传播、礼乐文名，惟忌燥烈过盛、虎头蛇尾。', plain: '热度高、传播快、节奏猛，利公关曝光和快速冲量，但要防情绪上头或后劲不足。', source: '《御定六壬直指·课经·全局》' },
    '全局稼穑': { name: '全局·稼穑格（辰戌丑未土局）', cat: '五行全局', level: 'info', zhizhi: '三传纯见辰戌丑未四土，主厚重沉稳、田宅积蓄、踏实耕耘，惟防迟滞固执、周转偏慢。', plain: '重资产、稳扎稳打的实干节奏，利房产基建与沉淀积累，别指望一夜暴富。', source: '《御定六壬直指·课经·全局》' },
    '全局从革': { name: '全局·从革格（巳酉丑金局）', cat: '五行全局', level: 'info', zhizhi: '三传巳酉丑全合金局，主刚毅果断、改革裁撤、金融器械，利破旧立新、精准切割。', plain: '干脆利落、大刀阔斧调整的信号，利砍掉低效业务、重组架构与财务收拢。', source: '《御定六壬直指·课经·全局》' },
    '全局润下': { name: '全局·润下格（申子辰水局）', cat: '五行全局', level: 'info', zhizhi: '三传申子辰全合水局，主流通润泽、智谋变通、商旅贸易，宜顺水推舟，忌逆势硬堵。', plain: '流动性极强、信息资金活络，顺着市场大势灵活借力，比死磕计划更赚钱。', source: '《御定六壬直指·课经·全局》' },
    '进茹': { name: '进连茹格', cat: '六十四课体', level: 'good', zhizhi: '三传顺次连进（如寅卯辰），如拔茅连茹，势不可挡。主步步高升、渐入佳境，利扩张进取。', plain: '一环推一环向上走，节奏连贯顺畅，非常适合借势放大战果。', source: '《御定六壬直指·课经·连茹》' },
    '退茹': { name: '退连茹格', cat: '六十四课体', level: 'warn', zhizhi: '三传逆次连退（如辰卯寅），名退茹。主退步收敛、回溯旧局，利退守止损、复盘收尾，不利强攻。', plain: '节节后撤收缩的态势，适合复盘收尾、落袋保本，不宜逆风加仓。', source: '《御定六壬直指·课经·连茹》' },
    '顺间传': { name: '顺间传格', cat: '六十四课体', level: 'info', zhizhi: '三传隔一位顺进（如子寅辰），名顺间传。主步履跨跃、进程明快，中间略有小间隔而终达。', plain: '跳过繁琐环节、跨步向前推进，节奏挺快，注意补齐跳过的细节衔接。', source: '《御定六壬直指·课经·间传》' },
    '逆间传': { name: '逆间传格', cat: '六十四课体', level: 'warn', zhizhi: '三传隔一位逆退（如辰寅子），名逆间传。主回头复查、反复折返，宜稳扎稳打防反复。', plain: '走两步退一步、反复修改确认，给项目多留一点弹性时间。', source: '《御定六壬直指·课经·间传》' },
    '贵登天门': { name: '贵登天门格', cat: '六十四课体', level: 'good', zhizhi: '天乙贵人临地盘亥宫（天门），六神藏、四煞没，百神拱卫，大吉之象，谋事易逢高层暗助。', plain: '顶级贵人护航位！关键环节极易碰到高层或行业大咖顺手拉你一把。', source: '《御定六壬直指·天乙贵人论》' },
    '贵人入狱': { name: '贵人入狱/履狱', cat: '六十四课体', level: 'warn', zhizhi: '天乙贵人临地盘辰（天罗）或戌（地网），贵人自困牢笼，难施援手，干贵求托宜另择时机。', plain: '你想找的关键决策人眼下自身事务缠身或有顾虑，一时半会儿帮不上忙。', source: '《御定六壬直指·天乙贵人论》' },
    '三光': { name: '三光格', cat: '六十四课体', level: 'good', zhizhi: '日干、发用皆旺相，且三传见吉将旺神照耀，名三光。主光明磊落、万象更新、逢凶化吉。', plain: '人和、时机、气场三灯全亮，透明推进胜率极高，放手去干。', source: '《御定六壬直指·课经·三光》' },
    '三阳': { name: '三阳格', cat: '六十四课体', level: 'good', zhizhi: '天乙顺行、干支与三传俱旺相纯阳，名三阳开泰。主阳气勃发、公谋畅通、声势大振。', plain: '阳刚通透、势头正盛，适合公开宣布、拓展新局或主动出击。', source: '《御定六壬直指·课经·三阳》' },
    '六阳': { name: '六阳数足', cat: '六十四课体', level: 'info', zhizhi: '干支与三传皆属阳支，阳气盛极。古云六阳数足须公用，宜公办公干、公开透明，忌私下暗箱。', plain: '全盘阳气拉满，最适合走公事公办、光明正大的大场面，藏着掖着反而吃亏。', source: '《毕法赋》·《御定六壬直指》' },
    '六阴': { name: '六阴相继', cat: '六十四课体', level: 'warn', zhizhi: '干支与三传皆属阴支，阴气沉沉。古云六阴相继尽昏迷，主信息晦暗、私下暗流、事多隐情。', plain: '盘面偏暗偏静，水面下的信息多，别急着表态，先暗中摸清真实底细。', source: '《毕法赋》·《御定六壬直指》' },
    '九丑': { name: '九丑课', cat: '六十四课体', level: 'risk', zhizhi: '乙戊己辛壬日逢子午卯酉支，支干相配偏枯乖戾，名九丑。古占忌大婚嫁娶及公开大典，宜低调务实。', plain: '容易因小失大或惹上尴尬非议，重要公开场合、婚礼签约多注意言行与体面。', source: '《御定六壬直指·课经·九丑》' },
    '登三天': { name: '登三天/联珠升堂', cat: '六十四课体', level: 'good', zhizhi: '三传自孟进仲进季，或自地盘寅巳申逐步升进旺乡，主步步高升、层层突破、格局放大。', plain: '台阶一步比一步高，项目或地位有明显跃迁升级的趋势。', source: '《六壬大全·课经集》' }
  };

  // ② 十二天将全百科（本家、五行、昼顺吉 vs 夜逆凶、治事与 5 维白话类象）
  const GENERALS_FULL = [
    {
      name: '贵人', short: '贵', home: '丑（土）', elem: '土', nature: '吉将 · 诸将之首',
      dayGood: '昼顺（临亥~辰）：贵人升堂明察，主真贵人露面拍板、公平奖赏、官方顺遂。',
      nightWarn: '夜逆（临巳~戌）：贵人退居闲处或暗中观望，多主幕后斡旋、表态偏慢，须防入狱受制。',
      classical: '《六壬大全·天将总论》：天乙贵人己丑土，主君子、官长、权威与百福；顺行则恩泽广布，逆行或空陷则贵不扶人。',
      dims: { 财: '大客户、大平台背书之正财，宜走正规渠道', 官: '直属领导、核心决策人提携，考评升迁大利', 婚: '门当户对、有体面长辈作主，态度端正', 病: '名医专家诊治，逢吉则渐愈，入狱空亡则延误', 行: '出行体面顺畅，失物在尊长处或高洁之所' }
    },
    {
      name: '螣蛇', short: '蛇', home: '巳（火）', elem: '火', nature: '凶将 · 惊恐怪异',
      dayGood: '昼顺：虚惊居多、焦虑拉扯、变化反复，吉神护持则化为机敏应变与灵感创意。',
      nightWarn: '夜逆：惊恐梦魇、小人暗缠、突发变卦、口舌火险，夜间/暗中变数更强。',
      classical: '《六壬大全·天将总论》：螣蛇丁巳火，主惊恐、怪异、缠绕、忧疑；旺则惊怖突发，休囚则多思虚惊。',
      dims: { 财: '账目弯绕、条件反复变卦，谨防焦虑冲动买单', 官: '职场内耗、风声鹤唳，同事试探扯皮偏多', 婚: '疑心猜忌、纠缠拉扯，情绪起伏大', 病: '神经紧张、失眠多梦、心火或虚惊怪症', 行: '行程多曲折改道，失物被缠绕遮蔽或在电器灶具旁' }
    },
    {
      name: '朱雀', short: '雀', home: '午（火）', elem: '火', nature: '凶将 · 文书口舌',
      dayGood: '昼顺：利文书审批、考试发榜、电话好消息、宣传推广、公开表达。',
      nightWarn: '夜逆：口舌是非、文书差错、诉讼举报、舆论风波、急躁吵架。',
      classical: '《六壬大全·天将总论》：朱雀丙午火，主印信文书、信息辞讼；旺相生干主喜信文书，克干主官非口舌。',
      dims: { 财: '靠信息、文案、流量、沟通变现，防合同条款坑', 官: '公文批复、汇报述职、考证面试，忌嘴快得罪人', 婚: '沟通频繁但易斗嘴争辩，把话说透即可', 病: '咽喉发炎、上火发热、心脑躁动', 行: '音信速至，失物可借消息打听、多在书房高明处' }
    },
    {
      name: '六合', short: '合', home: '卯（木）', elem: '木', nature: '吉将 · 和合交易',
      dayGood: '昼顺：合作签约、媒妁牵线、成交顺利、多方共赢、和气生财。',
      nightWarn: '夜逆：私下交易、暗合隐情、人多嘴杂或优柔寡断，防私约生变。',
      classical: '《六壬大全·天将总论》：六合乙卯木，主婚姻、交易、中介、和合与子女；喜旺相不空，忌冲刑解离。',
      dims: { 财: '合伙财、中介佣金、成交签单顺滑', 官: '人缘极佳、跨部门协作顺畅、有人撮合引荐', 婚: '极佳吉将，主情投意合、恋爱升温、谈婚论嫁', 病: '多为轻症或调和渐安，忌与凶煞并见成缠绵', 行: '结伴同行愉快，失物在木器衣柜门户旁或亲友处' }
    },
    {
      name: '勾陈', short: '勾', home: '辰（土）', elem: '土', nature: '凶将 · 迟滞田土',
      dayGood: '昼顺：踏实守土、房产土地、公门法务按部就班，虽慢但有章法。',
      nightWarn: '夜逆：严重拖延、官司羁绊、打斗争执、陈年旧账硬扛不放。',
      classical: '《六壬大全·天将总论》：勾陈戊辰土，主战斗、词讼、田土、滞留；见之百事延迟，宜守不宜争。',
      dims: { 财: '回款慢、压资金、涉房产工程款，需留足缓冲期', 官: '审批卡顿、岗位僵持、竞争对手硬顶', 婚: '关系发闷倔强、翻旧账冷战，忌硬碰硬', 病: '脾胃胀滞、旧疾缠绵、恢复周期较长', 行: '行程延误堵车，失物难动就在原地或土石墙角处' }
    },
    {
      name: '青龙', short: '龙', home: '寅（木）', elem: '木', nature: '吉将 · 财喜升迁',
      dayGood: '昼顺：第一财喜大吉将！主进财、升迁、体面喜庆、生机大展。',
      nightWarn: '夜逆：财喜来得偏暗或节奏放缓；若空亡受克则防“画大饼”或开支偏大。',
      classical: '《六壬大全·天将总论》：青龙甲寅木，主钱财、官禄、喜庆、婚姻与文书；旺相逢生大发财喜。',
      dims: { 财: '大吉！正财、大单、利润增长、体面进账', 官: '升职加薪、获表彰认可、新业务启动顺利', 婚: '男占得贤良体面之配，女占见正缘夫星大吉', 病: '生机旺盛、康复快（木旺克土须防肝胆脾胃）', 行: '出行大吉顺遂，失物在东方、林木书架或高档处' }
    },
    {
      name: '天空', short: '空', home: '戌（土）', elem: '土', nature: '凶将 · 虚诈空壳',
      dayGood: '昼顺：利策划创意、服务中介、公关奏对与轻资产思路，求虚名尚可。',
      nightWarn: '夜逆：画饼失信、空头支票、诈骗忽悠、期望落空，凡事必须见实证。',
      classical: '《六壬大全·天将总论》：天空戊戌土，主奏书、虚诈、奴仆、空亡不实；求财最忌，见之多口惠而实不至。',
      dims: { 财: '防画大饼、虚报价、拖欠款，务必先收定金', 官: '承诺多落地少，警惕空头头衔无实权', 婚: '甜言蜜语多、落到现实行动少，防敷衍', 病: '虚症、检查结果不明确或误诊，宜复查', 行: '容易扑空改期，失物多在空旷处、容器内或难寻' }
    },
    {
      name: '白虎', short: '虎', home: '申（金）', elem: '金', nature: '凶将 · 刚烈血光',
      dayGood: '昼顺：雷厉风行、铁腕决策、军警医法权威、催官速成，有魄力成大事。',
      nightWarn: '夜逆：突发冲突、血光外伤、道路险情、急病丧孝、强权压迫。',
      classical: '《六壬大全·天将总论》：白虎庚申金，主道路、兵戈、疾病、丧孝与刚猛；吉用为威权催官，凶克防灾伤。',
      dims: { 财: '快钱、大额刚性资金，但风险烈、防突发亏损', 官: '高压考核、强硬领导，见“催官使者”反主火速上任', 婚: '性格刚烈易冷战争吵，切忌说狠话', 病: '急症、手术、筋骨外伤、肺金血光，须及时就医', 行: '走得极快但严防交通磕碰，失物在西方金属道路旁' }
    },
    {
      name: '太常', short: '常', home: '未（土）', elem: '土', nature: '吉将 · 衣禄酒食',
      dayGood: '昼顺：衣食丰足、酒席宴请、常规晋升、证照资质落地、稳健顺心。',
      nightWarn: '夜逆：节奏偏慢、墨守成规，或应酬开销大、小节拖拉。',
      classical: '《六壬大全·天将总论》：太常己未土，主衣冠、印绶、酒食、喜庆与常规俸禄；主平顺安稳、得常所欲。',
      dims: { 财: '稳健现金流、工资福利、餐饮服饰常规生意顺', 官: '按部就班拿证照、稳步晋升、体制内尤佳', 婚: '细水长流、居家过日子踏实、见家长宴请吉', 病: '脾胃饮食调理为主，平稳恢复无大碍', 行: '旅途吃住舒适，失物在衣物箱柜、餐厅或亲戚处' }
    },
    {
      name: '玄武', short: '玄', home: '亥（水）', elem: '水', nature: '凶将 · 暗昧盗失',
      dayGood: '昼顺：暗中调研、保密策划、偏门灵动机会、技术钻研，须守合规底线。',
      nightWarn: '夜逆：偷盗遗失、隐瞒欺诈、暗箱操作、暧昧不清、隐私泄露。',
      classical: '《六壬大全·天将总论》：玄武癸亥水，主盗贼、遗亡、阴私、暗昧与欺瞒；遇之当查暗情，防小人暗算。',
      dims: { 财: '信息差财或偏财，严防账目做假、被坑被偷', 官: '暗箱博弈、信息不透明，切忌轻信口头风声', 婚: '暧昧不明、藏心事、防第三者或隐瞒实情', 病: '肾水泌尿、寒湿隐疾、病因隐蔽难明', 行: '防丢东西被盗，失物多在暗处水边或被人顺走' }
    },
    {
      name: '太阴', short: '阴', home: '酉（金）', elem: '金', nature: '吉将 · 暗助细密',
      dayGood: '昼顺：幕后女贵人相助、细致筹划、私下沟通成事、以柔克刚。',
      nightWarn: '夜逆：过于隐蔽犹豫、暗中生嫌、小家子气或猜疑偏多。',
      classical: '《六壬大全·天将总论》：太阴辛酉金，主阴私、蔽匿、妇女、精细与暗助；利密谋静守，忌张扬露风。',
      dims: { 财: '稳妥私密收益、精细抠利润、宜低调落袋', 官: '找女性贵人或幕后前辈支招，暗中推进胜算高', 婚: '温柔体贴、适合私下二人世界，防憋在心里不说', 病: '肺金阴虚、妇科或内敛慢性症，宜静养', 行: '低调出行安稳，失物在隐蔽抽屉、首饰盒或女性处' }
    },
    {
      name: '天后', short: '后', home: '子（水）', elem: '水', nature: '吉将 · 恩泽庇佑',
      dayGood: '昼顺：包容庇护、后勤稳固、女性贵人善意支持、退路充足、和缓安康。',
      nightWarn: '夜逆：柔弱迟缓、过度依赖、优柔寡断或私情牵绊。',
      classical: '《六壬大全·天将总论》：天后壬子水，主后宫、妇女、恩泽、蔽匿与家宅安宁；主柔顺有救、事有后路。',
      dims: { 财: '细水长流、女性消费市场、稳健留有余地', 官: '得上司温和包容、后勤支持足、利文职协调', 婚: '大吉！贤惠包容、家庭和睦、感情有归属感', 病: '得悉心照料渐安，注意肾水受寒与休息', 行: '旅途温和有照应，失物在卧室、水边或家人收起' }
    }
  ];

  // ③ 12天将 × 12地支宫 = 144 组《六壬大全·天将论》《御定六壬直指》落宫专断
  // 索引：[generalIdx 0..11][earthBranch 0..11] => { tag, classical, plain }
  const GENERAL_PALACE_144 = [
    // 0 贵人
    [
      { tag: '解纷·临子', classical: '贵人临子水，土克水为财，主解纷释难、私事得贵人暗助，利求财与文书。', plain: '贵人能帮你把纠结事理顺，利私下沟通拿资源。' },
      { tag: '升堂·临丑', classical: '贵人归丑本家为升堂，威仪具足，公私咸吉，百事得正统扶持。', plain: '贵人坐稳主场，最有底气给实质拍板与撑腰。' },
      { tag: '凭几·临寅', classical: '贵人临寅木受克，名凭几，虽有公文官事之动，却防贵人受掣肘或严苛挑剔。', plain: '大老板虽关注公事，但规矩严、可能给你提更高要求。' },
      { tag: '登车·临卯', classical: '贵人临卯门户，名登车（励德），主贵人动身出行、门户迎贵，利变动谋事。', plain: '贵人正在走动中，主动去拜访或趁变动窗口对接最有效。' },
      { tag: '入狱·临辰', classical: '贵人临辰天罗为入狱，主贵人怒怨自困，求托不遂，反防是非羁绊。', plain: '关键人物自己正烦着或被绊住，这会儿别硬凑上去求人。' },
      { tag: '受贡·临巳', classical: '贵人临巳火生土，名受贡，主贵人喜悦受礼、大得赏识，文书喜讯速至。', plain: '气氛非常融洽！主动汇报成果或送份诚意方案极易获批。' },
      { tag: '受贡·临午', classical: '贵人临午火旺生土，名受贡升殿，光明正大，迁官得财、名声大噪。', plain: '高光时刻！正大光明去谈合作或争升迁，贵人很买账。' },
      { tag: '列席·临未', classical: '贵人临未（夜贵本家）为列席宴会，主酒食欢会、柔和顺畅，利人情走动。', plain: '适合约饭喝茶聊事，轻松氛围里就能把正事敲定。' },
      { tag: '移途·临申', classical: '贵人临申金泄土，名移途，主贵人奔波外出、虽有消息往来但略显劳神。', plain: '对方常在出差路上，多靠线上消息跟进，别怕多提醒一次。' },
      { tag: '入私室·临酉', classical: '贵人临酉门户（励德），名入私室，利私下密谈、细部磋商，忌大张旗鼓。', plain: '适合一对一私聊敲细节，别在公开大群里直接摊牌。' },
      { tag: '入狱·临戌', classical: '贵人临戌地网为入狱，主贵人忧闷受阻，求事迟滞，防旧账牵累。', plain: '贵人手头有旧坑或掣肘，一时难直接发力，宜耐心等待。' },
      { tag: '登天门·临亥', classical: '贵人临亥为贵登天门，诸煞伏藏，大吉之极，百事逢凶化吉、高层暗护。', plain: '王炸贵人位！哪怕眼下有阻力，高层也会暗中兜底放行。' }
    ],
    // 1 螣蛇
    [
      { tag: '堕水·临子', classical: '螣蛇火临子水受克为堕水，凶焰暂熄，虽有虚惊忧疑而不成大祸。', plain: '多半是虚惊一场、自己吓自己，冷静下来根本没那么严重。' },
      { tag: '盘龟·临丑', classical: '螣蛇临丑土泄气为盘龟，主家宅田土或旧事纠缠慢磨，虽无急祸却烦人。', plain: '旧账或房产琐事有点黏糊，别焦虑，按部就班清掉就行。' },
      { tag: '生角·临寅', classical: '螣蛇临寅木生火为生角，火势助威，主公文口舌突发变卦，防小人兴风作浪。', plain: '有人在公事或合同上挑刺添乱，务必把文字和流程盯死。' },
      { tag: '当门·临卯', classical: '螣蛇临卯木生火为当门，惊扰门户，主出行变动、梦魇不安或家门是非。', plain: '出门或合作对接容易临时变卦，提前做好 Plan B。' },
      { tag: '入穴·临辰', classical: '螣蛇临辰土泄气，主虚惊渐渐平息，惟防旧事翻腾、争讼扯皮。', plain: '原本担心的急风骤雨会慢慢降下来，但尾巴还得花时间收。' },
      { tag: '乘旺·临巳', classical: '螣蛇归巳本家乘旺，火势最盛，主怪异虚惊、突发变数、心焦火急。', plain: '焦虑感拉满、现场突发状况多，先稳住呼吸核实事实再动。' },
      { tag: '飞空·临午', classical: '螣蛇临午火旺地为飞空，主虚惊迅速传开、急躁争辩、防心火电器之患。', plain: '风声传得极快且情绪很躁，千万别在气头上回消息做决定。' },
      { tag: '入林·临未', classical: '螣蛇临未土泄气，主酒食应酬中小有误会或肠胃虚惊，无伤大雅。', plain: '聚会或合作沟通里有点小别扭，说开就散，别往心里去。' },
      { tag: '露齿·临申', classical: '螣蛇火克申金为露齿，主道路远行虚惊、机械故障或金银交易生变。', plain: '出差路上、电子设备或谈价格环节防临时出岔子。' },
      { tag: '伏门·临酉', classical: '螣蛇火克酉金，门户惊怪，主私下猜疑、资金小耗或口舌暗生。', plain: '容易因小钱或私下传话产生误会，关键数字白纸黑字确认。' },
      { tag: '入墓·临戌', classical: '螣蛇入戌火墓，凶性收敛受制，虽心有郁结却难发大凶，宜静养。', plain: '烦心事被压在暗处掀不起大浪，别自己胡思乱想翻旧账。' },
      { tag: '落水·临亥', classical: '螣蛇临亥水受克，凶势顿减，反主灵动变通，虚惊过后易见转机。', plain: '虚惊很快被浇灭，反而能逼出新思路或新解法。' }
    ],
    // 2 朱雀
    [
      { tag: '损羽·临子', classical: '朱雀火临子水受克为损羽，主音信延迟、文书受阻，占讼口舌反易平息。', plain: '等的消息会晚点到，合同审批慢半拍；若是吵架倒容易消停。' },
      { tag: '投墓泄·临丑', classical: '朱雀临丑土泄气，文书缓慢反复，主田宅旧账沟通费唇舌。', plain: '沟通像打棉花，对方反馈慢，需要多跟进一两次。' },
      { tag: '厉觜·临寅', classical: '朱雀临寅木生火为厉觜，利公文考学、声名远播；忌克身反成官讼嘴炮。', plain: '文案、汇报、考试发挥很亮眼！但别得理不饶人惹口舌。' },
      { tag: '安巢·临卯', classical: '朱雀临卯木生火为安巢，门户喜信至，利签约通知、媒体传播与合作发声。', plain: '好消息敲门！适合发通知、做宣传或约谈签约。' },
      { tag: '投网·临辰', classical: '朱雀临辰土泄气且为天罗，主文书卡壳、词讼拖延，谨防言多必失。', plain: '公文流程容易卡在审核口，少说废话、按标准材料提交。' },
      { tag: '昼翔·临巳', classical: '朱雀临巳旺地为昼翔，消息飞速传来、利演讲考试，惟防言语过激。', plain: '消息来得特别快，利面试发言，注意控制语速和语气。' },
      { tag: '衔符·临午', classical: '朱雀归午本家为衔符，文书印信最有力，科举晋升大吉；克干防急讼火险。', plain: '核心公文、录取、官宣最强位！如遇冲突则火气极旺需降温。' },
      { tag: '临宴·临未', classical: '朱雀临未土泄气，主饭局闲谈、文书温和推进，口舌渐化。', plain: '适合在轻松饭局里把分歧聊开，硬谈不如软聊。' },
      { tag: '励嘴·临申', classical: '朱雀火克申金，主远方急信、道路口舌或因钱财账目争辩。', plain: '远程沟通容易因报价或条款起争执，核对清楚再发火。' },
      { tag: '夜噪·临酉', classical: '朱雀火克酉金为夜噪，门户喧哗、是非八卦多，防私下议论坏事。', plain: '周围八卦杂音多，守好嘴巴别跟着乱传小道消息。' },
      { tag: '入墓·临戌', classical: '朱雀入戌墓，消息沉寂、文书压箱底，占官司反主声势减弱。', plain: '递上去的材料容易石沉大海，得主动找人催一下进度。' },
      { tag: '投江·临亥', classical: '朱雀临亥水受克为投江，文书难成、信息断联，占口舌则不攻自破。', plain: '等的消息可能暂时没下文；若是谣言是非反而自己熄火。' }
    ],
    // 3 六合
    [
      { tag: '反目·临子', classical: '六合木临子水生木，本主和合，然子卯相刑带暗流，防表面客气内藏小算盘。', plain: '合作能谈成且对方愿给资源，但细节上别太天真，防暗中较劲。' },
      { tag: '妆严·临丑', classical: '六合木克丑土，主嫁娶财帛、田宅交易，须经一番讨价还价方能成交。', plain: '谈房产或大额买卖得耐心磨价格，磨到位就能成交。' },
      { tag: '乘轩·临寅', classical: '六合临寅木比旺，主贵人撮合、公私合作顺畅，利大团队联手。', plain: '强强联合！找靠谱搭档一起干，效率翻倍。' },
      { tag: '入室·临卯', classical: '六合归卯本家为入室，和合之力最纯，占婚大吉、交易签约一拍即合。', plain: '天作之合！谈感情、签合同、拉合伙都是最高顺滑度。' },
      { tag: '违礼·临辰', classical: '六合木克辰土且卯辰相害，名违礼，主合作口是心非、交易中途生嫌。', plain: '合作里容易有面和心不和的小疙瘩，提前把权责写进合同。' },
      { tag: '不谐·临巳', classical: '六合木生巳火泄气，主交涉费神、中介话多，成果略打折扣。', plain: '撮合过程话多耗精力，别光听热闹，盯住实际成交条件。' },
      { tag: '升堂·临午', classical: '六合木生午火，喜庆公开、利婚庆酒宴与品牌联合曝光。', plain: '适合官宣合作、办喜事或搞联名活动，人气很旺。' },
      { tag: '纳彩·临未', classical: '六合临未成卯未半合，主酒食聘礼、合作共赢，财婚两美。', plain: '吃顿饭就能谈妥的局，人情和利益双丰收。' },
      { tag: '结发·临申', classical: '六合木临申金受克，主合作受外力或硬规则压制，签约偏紧须让步。', plain: '对方条件卡得比较硬，想成交需要做出一定妥协或找缓冲。' },
      { tag: '私窜·临酉', classical: '六合卯木临酉冲克为私窜，主合作散伙、约定生变、门户不和。', plain: '当心合作谈崩或临时毁约，别把鸡蛋全放这一个篮子里。' },
      { tag: '待命·临戌', classical: '六合临戌成卯戌六合，合中带克，主先争后合、契约稳固落地。', plain: '前期虽然磨得费劲，但一旦签下就绑定得很牢靠。' },
      { tag: '待命·临亥', classical: '六合临亥成亥卯半合且水生木，大吉！主暗中得助、合作舒展长远。', plain: '气场极顺的长线好搭档，彼此滋养、越合作越舒服。' }
    ],
    // 4 勾陈
    [
      { tag: '沉滞·临子', classical: '勾陈土克子水，主因财帛或私事扯皮拖延，虽占主动却耗时费力。', plain: '催款或处理财务纠纷会磨很久，要有打持久战的准备。' },
      { tag: '受越·临丑', classical: '勾陈临丑土比旺，主房产田土积压、陈年旧事僵持不动。', plain: '事态像石头一样纹丝不动，急不得，只能靠时间慢慢消化。' },
      { tag: '遭囚·临寅', classical: '勾陈土临寅木受克为遭囚，凶顽受制，官讼纠纷反遇公门压住，宜守规。', plain: '原本僵持的麻烦被上级或规则按住了，乖乖走流程最安全。' },
      { tag: '临门·临卯', classical: '勾陈土临卯木受克且卯辰害，主门户房产争执、邻里或合伙闹别扭。', plain: '容易在边界、归属或门户琐事上杠起来，让一步海阔天空。' },
      { tag: '升堂·临辰', classical: '勾陈归辰本家，威势最重，主官司拉锯、地产大事、极其迟滞固执。', plain: '死磕到底、极其顽固的局，没十足把握别硬碰硬打官司。' },
      { tag: '捧印·临巳', classical: '勾陈临巳火生土为捧印，利公门办证、田产确权，虽慢却能拿实权。', plain: '办房产证、执照或体制内审批虽然慢，但最终能稳稳拿到手。' },
      { tag: '反目·临午', classical: '勾陈临午火生土，主口舌争执升温，防急躁冲撞公门或长辈。', plain: '火气助长固执，吵架绝不让步，先冷处理半天再沟通。' },
      { tag: '入驿·临未', classical: '勾陈临未土比旺，主亲友田宅扯皮、酒席间谈旧账，拖拉难断。', plain: '人情和旧账混在一起难割舍，慢慢厘清别伤和气。' },
      { tag: '趋户·临申', classical: '勾陈土生申金泄气，凶滞稍缓，主因出差变动或金属器物起小执拗。', plain: '僵局开始松动，出去跑动一下比原地死等管用。' },
      { tag: '披刃·临酉', classical: '勾陈临酉成辰酉合，土生金泄凶，主争执渐趋和解，惟防暗藏锋芒。', plain: '硬杠之后出现和解窗口，趁机把条件谈妥收兵。' },
      { tag: '下狱·临戌', classical: '勾陈辰土临戌冲克为下狱，辰戌相冲主大动荡、旧怨爆发、田土拆迁。', plain: '憋了很久的矛盾彻底炸开或大拆大建，提前做好防御和备份。' },
      { tag: '涉水·临亥', classical: '勾陈土克亥水，主阻滞暗流、谋事卡在收尾关口，防财务暗损。', plain: '收尾环节容易卡住，盯紧最后一公里的交付和打款。' }
    ],
    // 5 青龙
    [
      { tag: '入海·临子', classical: '青龙木临子水生木为入海，生机充沛，主财源活络、暗中发福、谋事顺畅。', plain: '如鱼得水！资金和机会源源不断流进来，特别顺手。' },
      { tag: '盘泥·临丑', classical: '青龙木克丑土为盘泥，虽主求财得利，然过程偏慢须费力开拓。', plain: '钱能赚到、属于实在的土财/房产财，就是推进慢点需要耐心。' },
      { tag: '乘云·临寅', classical: '青龙归寅本家为乘云，旺相大吉！主官禄晋升、大财进账、体面荣华。', plain: '青龙回本位大发威！求财、升职、开新盘都是顶配吉利象。' },
      { tag: '驱雷·临卯', classical: '青龙临卯木帝旺为驱雷，声势大振，利迅速扩张、签约大成与喜事临门。', plain: '势头猛、动作快，趁着这股旺气把核心大单和喜事推进落地。' },
      { tag: '飞天·临辰', classical: '青龙临辰土（龙归本位见财），主大财可图、格局跃升，惟防些许争竞。', plain: '腾飞拿大结果的窗口，敢定高目标，同时注意化解同行竞争。' },
      { tag: '烧身·临巳', classical: '青龙木生巳火泄气，又寅巳相害，主财喜消耗大、表面风光内里吃力。', plain: '看似热闹体面，实则开销大、利润被摊薄，注意控成本。' },
      { tag: '烧身·临午', classical: '青龙临午火泄气，主名大于利、花钱买体面或喜事忙累不堪。', plain: '名声流量挺好，但真金白银留存不多，别为了面子过度烧钱。' },
      { tag: '在陆·临未', classical: '青龙木克未土为财，主酒食喜庆、房产收益、财喜稳健落袋。', plain: '吃吃喝喝谈生意，稳稳赚到实在利润，财运很舒服。' },
      { tag: '折足·临申', classical: '青龙寅木临申金冲克为折足，主财喜受阻、计划突变、防投入受损。', plain: '原本看好的财路或机会突遇硬碰壁，先保本、别盲目加杠杆。' },
      { tag: '摧角·临酉', classical: '青龙木临酉金受克为摧角，主财路偏窄、受人克扣或体面略受损。', plain: '收益被压价或被规矩卡住，期望值放低一点更踏实。' },
      { tag: '登魁·临戌', classical: '青龙寅木临戌成半合火局且克土为财，主聚财成库、文书掌印利好。', plain: '资源沉淀进仓、适合签长期稳健合约，财源慢慢聚拢。' },
      { tag: '游江·临亥', classical: '青龙临亥成寅亥六合且水生木，大吉！主贵人相合、财喜绵长。', plain: '极佳生合局！有贵人滋养、合作默契，财喜稳步滚大。' }
    ],
    // 6 天空
    [
      { tag: '溺水·临子', classical: '天空土克子水，主因钱财承诺虚浮生忧，防看似赚钱实则落空。', plain: '听着赚钱的路子水分很大，别轻信高收益画饼。' },
      { tag: '顺势·临丑', classical: '天空临丑土且丑戌刑，主房产田土口头承诺难兑现，防内部扯皮。', plain: '别信口头保证，涉及资产和老关系一定签正式字据。' },
      { tag: '受制·临寅', classical: '天空土临寅木受克，虚诈被公门正气制约，吹牛之人露出马脚。', plain: '对方画的饼很快会被规矩或事实戳穿，你不用怕被坑。' },
      { tag: '侍从·临卯', classical: '天空戌土临卯成卯戌合，虽带虚言，然中介牵线尚可促成小事。', plain: '中介或中间人话术虽夸大，但确实能帮你把线搭上。' },
      { tag: '冲散·临辰', classical: '天空戌土临辰冲克，主虚言败露、计划拆散，倒也省去长期被骗。', plain: '虚头巴脑的局直接吹了，早点看清省得后面浪费时间。' },
      { tag: '呈祥·临巳', classical: '天空临巳火生土，利策划文案、公关说服，惟落到实钱仍须核验。', plain: '做 PPT、讲故事、搞营销挺出彩，但谈真钱得落定金。' },
      { tag: '发声·临午', classical: '天空临午成午戌半合火旺，主声势虚张、名气热闹而实惠有限。', plain: '雷声大雨点小，蹭热度宣传可以，实打实变现要多盯。' },
      { tag: '相刑·临未', classical: '天空戌土临未相刑，主酒食应酬多虚情假意，防人情客套误事。', plain: '酒桌上的爽快承诺听听就好，隔天清醒了未必算数。' },
      { tag: '脱气·临申', classical: '天空土生申金，主中介服务、技术外包虽有耗费但能推动流程。', plain: '花钱买专业服务或中介跑腿，能省心推进。' },
      { tag: '相害·临酉', classical: '天空戌土临酉相害，门户虚诈，防私下传话添油加醋、被坑小钱。', plain: '小心中间传话走样，重要条款自己直接找决策人确认。' },
      { tag: '归垣·临戌', classical: '天空归戌本家，空虚之象最甚，求实财必落空，唯利玄思修道与清谈。', plain: '极易扑空！别对这事抱过高实利预期，当成调研练手就好。' },
      { tag: '克水·临亥', classical: '天空临亥，虚言难掩暗流，主空想多、执行少，宜脚踏实地。', plain: '想法飘在天上，先把最小一步落地跑起来再说。' }
    ],
    // 7 白虎
    [
      { tag: '溺水·临子', classical: '白虎金生子水泄气为溺水，凶焰大减，虽有急事奔波而不致惨烈灾伤。', plain: '原本吓人的急事势头变弱，雷声大但伤不到筋骨。' },
      { tag: '入墓·临丑', classical: '白虎入丑金墓，凶虎藏山，主旧病潜伏或压抑蓄势，忌再逢冲破。', plain: '潜在隐患暂时压住了，别去刺激它，趁安稳期赶紧彻底排查。' },
      { tag: '登山·临寅', classical: '白虎申金冲克寅木为登山，极凶峻！主道路磕碰、强硬冲突、功曹公门急变。', plain: '火力极猛的对撞！注意交通安全、防突发硬仗，务必冷静退让避锋。' },
      { tag: '临门·临卯', classical: '白虎临卯门户，金克木主门户血光、家人急病或强硬拆改变动。', plain: '家里或合作门口易有突发状况，留心老人健康与锐器磕碰。' },
      { tag: '衔牒·临辰', classical: '白虎临辰土生金，又辰为公门，主官方急令、军警法务催办，占官反利催迁。', plain: '官方或上面下了死命令催进度，利雷厉风行拿结果，切忌拖延抗命。' },
      { tag: '烧身·临巳', classical: '白虎金临巳火受克且巳申合刑，凶势受制，虽有惊险虚耗终能化解。', plain: '有惊无险！虽过程紧张压迫，但阻力会被制衡住。' },
      { tag: '受制·临午', classical: '白虎金临午火受克，暴烈之气受冶炼，主急事受控、防心肺发炎。', plain: '强硬施压被高层或规则压下来了，注意防上火急症。' },
      { tag: '在野·临未', classical: '白虎临未土生金，主出行奔波、医药诊治或宴会起争执，防肠胃筋骨。', plain: '适合果断去体检看病；应酬场合少喝酒防冲突。' },
      { tag: '衔刀·临申', classical: '白虎归申本家，威烈至极！吉用为极速决断、军医大成，凶克严防血光急祸。', plain: '极强刚烈能量！做手术、砍业务、定铁律很果断，但日常出行务必慢行防意外。' },
      { tag: '伏门·临酉', classical: '白虎临酉金旺地，门户肃杀，主尖锐争执、金属利器与财务刚性大进大出。', plain: '说话做事容易太冲伤人，管好锋芒，涉及大额资金慎防硬损。' },
      { tag: '落井·临戌', classical: '白虎临戌土生金，又为地网，主旧患发威、诉讼僵硬，须防被强力追责。', plain: '旧问题被强硬追责或翻案，别躲，拿出硬证据正面化解。' },
      { tag: '涉水·临亥', classical: '白虎金生亥水泄气且申亥相害，主急中带暗损、远行防风寒水湿。', plain: '跑得太急容易漏细节或受凉生病，放慢半拍更稳妥。' }
    ],
    // 8 太常
    [
      { tag: '遭枷·临子', classical: '太常未土克子水且子未相害，主酒食生嫌、小财起龃龉，防肠胃不适。', plain: '请客送礼或日常账目容易闹点小别扭，别吃生冷注意肠胃。' },
      { tag: '受俸·临丑', classical: '太常未土临丑相冲，主常规安稳被打破、资产搬动或衣禄变动。', plain: '原本平稳的节奏要微调或搬动换位，顺应调整即可。' },
      { tag: '侧目·临寅', classical: '太常土临寅木受克，主公事规矩偏严、常规福利受限，宜合规办理。', plain: '审批和报销卡得严，老老实实按制度走就能过。' },
      { tag: '遗冠·临卯', classical: '太常临卯成卯未半合，虽木克土略劳神，然合作聚餐氛围佳、有财喜。', plain: '适合组局聚餐聊合作，虽要花点心思招待但回报不错。' },
      { tag: '捧印·临辰', classical: '太常临辰土比旺，主印绶证照、田产稳固，按部就班极踏实。', plain: '办证件、拿资质、守主业非常稳当，踏实拿结果。' },
      { tag: '铸印·临巳', classical: '太常临巳火生土，衣冠焕新、文书证照得力，主升迁加薪喜庆。', plain: '简历、资质、口碑都很加分，利评职称、升职或拿官方认可。' },
      { tag: '乘轩·临午', classical: '太常未土临午六合且火生土，大吉！主喜宴盈门、声望福利双升。', plain: '极顺的喜庆福利局！升职加薪、办酒席、收礼物样样顺心。' },
      { tag: '升堂·临未', classical: '太常归未本家，衣食俸禄最足，主安康丰足、百事平顺稳妥。', plain: '安稳富足、吃穿不愁的好状态，守好常规基本盘就赢了。' },
      { tag: '捧觞·临申', classical: '太常土生申金，主远行饯别、礼物馈赠与稳健商贸，顺畅无碍。', plain: '适合送礼走动、拜访客户，人情做到位生意自然成。' },
      { tag: '倾樽·临酉', classical: '太常土生酉金，主酒食聚会消费偏多，利女性服饰美业与常规收款。', plain: '聚会花销略多但气氛好，做消费品和精致服务很对路。' },
      { tag: '相刑·临戌', classical: '太常未土临戌相刑，主常规事务内部摩擦、亲友间因小利生闷气。', plain: '熟人之间容易因为分担不均闹点小情绪，把账算明白就好。' },
      { tag: '征召·临亥', classical: '太常临亥成亥未半合，主远方喜宴、温和邀约、暗中得福利。', plain: '有不错的邀约或隐性福利找上门，欣然赴约有收获。' }
    ],
    // 9 玄武
    [
      { tag: '散发·临子', classical: '玄武水临子旺地为散发，阴谋暗流最盛，防盗窃遗失、私情泄密与诈骗。', plain: '信息最不透明的危险位！看好密码钱财，绝不轻信任何暗箱承诺。' },
      { tag: '升堂受制·临丑', classical: '玄武水临丑土受克，盗贼奸计受阻，防暗损之余亦易追查落网。', plain: '暗地里的小动作被现实条件卡住了，仔细一查就能抓现行。' },
      { tag: '入林·临寅', classical: '玄武亥水临寅六合且泄气，主暗中交易、公私勾连，失物藏于林木文书处。', plain: '台面下有私下达成的默契，做事讲究分寸，别触碰合规红线。' },
      { tag: '窥户·临卯', classical: '玄武临卯成亥卯半合，门户防贼！主小人窥伺门户、隐私外泄。', plain: '门户和数据安全盯紧点，别随手把核心资料发给不熟的人。' },
      { tag: '失路·临辰', classical: '玄武水入辰墓受克为失路，奸谋败露、贼盗难逃，占失物有望寻回。', plain: '搞小动作的人自己露馅了，丢了东西或被瞒的事有望水落石出。' },
      { tag: '反顾·临巳', classical: '玄武亥水冲巳火为反顾，暗事突然曝光、两面惊动，防因虚诈起口舌。', plain: '藏着的事突然被捅到台面上，提前准备好诚实应对方案。' },
      { tag: '截路·临午', classical: '玄武水克午火，主暗中破坏公开计划、小人背后泼冷水或谣言伤名。', plain: '谨防有人在背后使绊子、发黑稿，关键汇报前做好保密。' },
      { tag: '入野·临未', classical: '玄武水临未土受克，虽有暗中觊觎却被制住，防酒食场合失物受骗。', plain: '应酬聚会看好随身物品，酒后别签任何协议或转账。' },
      { tag: '拔剑·临申', classical: '玄武水临申金生水且申亥害，贼势得助！主远道偷盗、技术套路极深。', plain: '对手套路很深且有帮手，涉钱涉合同务必请专业人士把关。' },
      { tag: '伏门·临酉', classical: '玄武水临酉金生水，主夜间门户失脱、钱财暗耗或私情纠葛。', plain: '容易在不知不觉中漏财或被扣隐形费用，仔细核对账单。' },
      { tag: '入狱·临戌', classical: '玄武水临戌土受克，小人被困、盗失难逞，防旧账糊涂即可。', plain: '对方耍不动花招了，把旧账理清就安全。' },
      { tag: '伏藏·临亥', classical: '玄武归亥本家，隐晦至极，主暗箱难测、失物难寻、人心莫测。', plain: '水太深看不透底，现在绝不是盲目下注的时候，先按兵不动观察。' }
    ],
    // 10 太阴
    [
      { tag: '垂帘·临子', classical: '太阴金生子水，主幕后女性暗中支持、私密筹谋顺滑，忌张扬。', plain: '低调做事、请懂行的女性前辈私下支招，事半功倍。' },
      { tag: '入库·临丑', classical: '太阴临丑土生金，主私房积蓄、藏财稳妥，不动声色攒家底。', plain: '适合闷声存钱、稳健理财，别到处炫耀收益。' },
      { tag: '跣足·临寅', classical: '太阴酉金克寅木，主私下计划与公事规矩略冲，宜微调方案再呈报。', plain: '私下想的点子拿到正式场合可能被挑毛病，先打磨圆润再报。' },
      { tag: '微行·临卯', classical: '太阴酉金冲卯木为微行，主私密之事被门户变动打乱，防走漏风声。', plain: '原本想低调办的事容易被人撞破或打断，注意保密。' },
      { tag: '执政·临辰', classical: '太阴酉金临辰六合且土生金，大吉！主暗中得权、贵人私下力挺。', plain: '超级好用的暗助位！幕后有分量的人已经帮你把路铺好了。' },
      { tag: '炼金·临巳', classical: '太阴临巳成巳酉半合，火炼阴金主经精细打磨而成器，文书策划佳。', plain: '方案反复打磨后会变得极有质感，耐心多改两稿很值。' },
      { tag: '裸形·临午', classical: '太阴金临午火受克，主私密之事被摊在阳光下，略感尴尬被动。', plain: '藏不住了，索性大大方方把实情说明白，反而赢得尊重。' },
      { tag: '观书·临未', classical: '太阴临未土生金，主文雅清谈、女性聚会、精细策划得助。', plain: '适合安静看书复盘，或约三两知己细细商量对策。' },
      { tag: '升堂·临申', classical: '太阴临申金比旺，思路缜密果断，利财务审计、技术细化与暗中推进。', plain: '脑子极清醒、细节零疏漏，查账、谈条款、做调研都很准。' },
      { tag: '闭户·临酉', classical: '太阴归酉本家，静谧内敛，主独处深思、精细守成，不宜高调出风头。', plain: '关起门来把产品和手艺磨到极致，静待时机自然有人找来。' },
      { tag: '被察·临戌', classical: '太阴酉金临戌相害，主私下心事易被猜忌误解，防小人挑拨。', plain: '少在背后议论他人，免得传话变味引起不必要误会。' },
      { tag: '入暗·临亥', classical: '太阴金生亥水，主隐秘谋划深远、情感细腻，防想太多优柔寡断。', plain: '直觉和洞察很准，但别光在脑子里反复推演，定好时间就出手。' }
    ],
    // 11 天后
    [
      { tag: '守闺·临子', classical: '天后归子本家，柔顺安宁，主家宅和睦、女性长辈庇佑、万事留有余地。', plain: '安稳贴心的后盾！家里和后勤都很稳，心态放松慢慢来。' },
      { tag: '偷窥·临丑', classical: '天后子水临丑六合，虽土克水略受拘束，然情意暗合、利居家与稳妥合作。', plain: '表面规矩多点，实际对方心里很认可你，温和配合就能成。' },
      { tag: '理发·临寅', classical: '天后水生寅木，主温柔助推公事、女性贵人替你打点关节，顺遂。', plain: '有人在幕后温柔托举，帮你把公事环节润色得很顺滑。' },
      { tag: '临门·临卯', classical: '天后子水生卯木却带子卯刑，主门户家务琐碎、情意中夹带小别扭。', plain: '家人或亲近伙伴出于好心插手，沟通时温和表达边界即可。' },
      { tag: '毁妆·临辰', classical: '天后子水入辰墓受克，主柔情受阻、家务烦心或女性贵人暂难施力。', plain: '后勤支援暂时有点卡壳，别情绪化抱怨，自己先顶一顶。' },
      { tag: '裸体·临巳', classical: '天后水克巳火，主私事难掩、情绪躁动，防因小事引发口舌尴尬。', plain: '心里别憋着火，温和直接沟通，免得小情绪攒成大尴尬。' },
      { tag: '伏枕·临午', classical: '天后子水冲午火，主心肾不交、休息不足、家宅或感情突发小拌嘴。', plain: '最近太累容易失眠烦躁，多睡一觉，别跟亲近的人杠嘴。' },
      { tag: '沐浴·临未', classical: '天后子水临未相害受克，主阴私生嫌、委屈难言，防健康受湿寒。', plain: '容易觉得委屈不被理解，照顾好自己身体，别硬扛人情债。' },
      { tag: '戏水·临申', classical: '天后临申成申子半合且金生水，主得力滋养、出行有照应、情意顺畅。', plain: '有靠谱帮手一路照应，合作或感情流动得很舒服。' },
      { tag: '倚户·临酉', classical: '天后临酉金生水，主门户迎喜、女性缘极佳、精致消费与家宅吉庆。', plain: '人缘和审美在线，适合打理家居、维护客户关系。' },
      { tag: '受制·临戌', classical: '天后水临戌土受克，主规矩束缚多、行动略被动，宜守静避争。', plain: '条条框框多让你放不开手脚，先顺着规矩稳住别硬顶。' },
      { tag: '治事·临亥', classical: '天后临亥水比旺，主暗中扶持力强、家宅丰润，惟防思虑过重迟缓。', plain: '资源和后盾充足，别太纠结细节，放心往前推进。' }
    ]
  ];

  // ④ 十二月将全百科（神将名号、天文分野、五行、人体/职业/物品/地理类象）
  const YUEJIANG_FULL = [
    { branch: '子', name: '神后', elem: '水', star: '玄枵之次（齐地分野 · 大寒至雨水）', nature: '阴水 · 暗昧智慧流动', body: '肾、膀胱、耳、血液、泌尿', career: '航运物流、贸易、金融流通、顾问、夜间/女性行业', items: '液体饮料、珠宝墨水、暗箱隐私物件', geo: '北方、江河湖海、低洼潮湿、卧室暗处', plain: '灵动变通、暗中筹划、资金人流活络；旺则聪慧顺滑，衰空则忧疑反复。' },
    { branch: '丑', name: '大吉', elem: '土', star: '星纪之次（吴越分野 · 冬至至大寒）', nature: '阴土 · 贵人田宅蓄积', body: '脾胃、腹部、皮肤、脚踝', career: '地产建筑、农业、银行金库、长辈/桥梁基建', items: '瓷器玉石、桥梁车辆、保险柜、旧藏物资', geo: '东北偏北、田园仓库、桥梁堤坝、寺观旧址', plain: '稳重厚实、贵人积蓄、不动产与长线沉淀；偏慢但踏实，宜守正积攒。' },
    { branch: '寅', name: '功曹', elem: '木', star: '析木之次（燕地分野 · 小雪至冬至）', nature: '阳木 · 公文官方启动', body: '肝胆、四肢、筋脉、毛发', career: '公务管理、法务行政、教育出版、高管、林木设计', items: '公文合同、书信档案、高大木器、印章票据', geo: '东北偏东、办公大楼、官署机关、园林高处', plain: '公文合同、职场晋升、新项目萌发启动；做事有章法条理，最利签约立项。' },
    { branch: '卯', name: '太冲', elem: '木', star: '大火之次（宋地分野 · 霜降至小雪）', nature: '阴木 · 车船门户变动', body: '肝经、手指、颈项、神经', career: '交通运输、快递物流、市场拓展、中介传媒、手艺', items: '车辆舟船、门窗桌椅、竹木乐器、通行证', geo: '正东方、大门通道、大街车站、门户交界', plain: '门户开合、出行走动、快递信息往来；节奏敏捷迅速，主格局打开与切换。' },
    { branch: '辰', name: '天罡', elem: '土', star: '寿星之次（郑地分野 · 秋分至霜降）', nature: '阳土 · 争讼刚强破关', body: '胃部、肩背、胸胁、皮肤', career: '公检法、风控审计、城建地产、重工、变革管理', items: '印信法典、旧器库藏、硬质建材、网具锁钥', geo: '东南偏东、高墙堤岸、公门要塞、旧库高坡', plain: '原则强硬、收尾清算、打破僵局（斩关）；遇顺则威权定事，遇逆防硬碰硬。' },
    { branch: '巳', name: '太乙', elem: '火', star: '鹑尾之次（楚地分野 · 处暑至秋分）', nature: '阴火 · 文书虚惊多变', body: '心脏、咽喉、面部、三焦', career: '互联网、策划公关、文化传媒、电力科技、演艺', items: '手机屏幕、书信邮件、电器灯火、精致画作', geo: '东南偏南、热闹街市、高明窗台、炉灶机房', plain: '轻快灵变、信息策划、创意涌动；同时易带虚惊口舌与反复，须核实细节。' },
    { branch: '午', name: '胜光', elem: '火', star: '鹑火之次（周地分野 · 大暑至处暑）', nature: '阳火 · 光明名声急迫', body: '心脑、眼睛、血压、小肠', career: '高管公关、影视宣传、能源电力、考试晋升、名流', items: '官方红头文件、牌匾证书、照明热源、丝绸名品', geo: '正南方、大厅广场、阳光通透高楼、核心舞台', plain: '公开透明、名气声望、官方信息与高热节奏；宜趁热打铁推进，忌焦躁上头。' },
    { branch: '未', name: '小吉', elem: '土', star: '鹑首之次（秦地分野 · 夏至至大暑）', nature: '阴土 · 酒食医药柔和', body: '脾胃、消化、脊背、口腔', career: '餐饮食品、医药养生、服装礼仪、人事行政、家政', items: '美食茶酒、药品保健、服饰礼品、温和日用品', geo: '西南偏南、餐厅茶室、医院药房、花园庭院', plain: '聚会宴请、医药调理、人情润滑与温和协商；气氛舒缓，利细水长流谈合作。' },
    { branch: '申', name: '传送', elem: '金', star: '实沈之次（晋地分野 · 小满至夏至）', nature: '阳金 · 道路迁移果断', body: '大肠、肺部、骨骼、经络', career: '差旅交通、军警司法、机械硬件、外科医疗、渠道', items: '金属器械、刀剪钥匙、快递包裹、高速交通工具', geo: '西南偏西、大路枢纽、机场高铁、铁艺厂矿', plain: '远行差旅、消息传递、岗位调动与果断执行；说干就干，主快速流转切割。' },
    { branch: '酉', name: '从魁', elem: '金', star: '大梁之次（赵地分野 · 谷雨至小满）', nature: '阴金 · 钱财门户精致', body: '肺部、呼吸、牙齿、咽喉', career: '财务金融、珠宝美业、钟表精密、法务细节、女企', items: '金银现金、首饰钟表、酒器镜子、精密合约', geo: '正西方、金店银行、精致门户、闺房会议室', plain: '真金白银、精细核算、体面审美与私密门户；最利谈价收款与精雕细琢。' },
    { branch: '戌', name: '河魁', elem: '土', star: '降娄之次（鲁地分野 · 春分至谷雨）', nature: '阳土 · 印信聚众阻隔', body: '命门、心包、腿足、脾胃', career: '印章权限、军警安保、矿产地产、社群组织、旧改', items: '公章印信、城墙围栏、旧账档案、重型器物', geo: '西北偏西、高坡城垣、寺庙遗址、封闭大院', plain: '印章实权、旧账聚众、边界门槛与迟滞阻隔；逢生合掌实权，逢克冲防卡壳。' },
    { branch: '亥', name: '登明', elem: '水', star: '娵訾之次（卫地分野 · 雨水至春分）', nature: '阳水 · 天门恩泽暗流', body: '头脑、肾水、筋骨、淋巴', career: '战略顾问、水产跨境、公益玄学、幕后投资、研发', items: '图籍秘档、水产酒水、伞具绳索、隐性权益', geo: '西北偏北、天门高处、楼台水畔、静谧书房', plain: '天门庇佑、高阶暗助、深度思考与跨境流动；贵人临此百煞潜藏、暗中成全。' }
  ];

  // ⑤ 12天盘支 × 12地盘支 = 144 组《六壬大全·指掌赋》/《御定六壬直指》天地加临专断
  // 索引：[heavenBranch 0..11][earthBranch 0..11] => { tag, classical, plain }
  const JIALIN_144 = [
    // 0 子加十二地盘
    [
      { tag: '子加子·伏吟守静', classical: '神后伏吟本位，重水沉静，主暗中守常、事多停滞反复，宜静思忌妄动。', plain: '原地不动、心思偏多，先稳住局面别盲目折腾。' },
      { tag: '子加丑·六合受制', classical: '子丑六合而土克水，名合中有克，主表面合作亲近，实则受对方条件牵制。', plain: '关系不错能谈拢，但对方规矩多，你得稍微让一步。' },
      { tag: '子加寅·水木相生', classical: '子水生寅木，主暗中助力公事、资金投入新项目，虽略耗神而前景舒展。', plain: '前期多投入精力资源，能顺利把新事孵化起来。' },
      { tag: '子加卯·无礼相刑', classical: '子卯相刑且水生木，名无礼之刑，主亲近反生嫌隙、门户私情易惹口舌。', plain: '熟人之间别太没边界，好心帮忙也得讲分寸。' },
      { tag: '子加辰·入墓半合', classical: '子入辰水库成申子辰半合，主资金人脉归库沉淀，亦防受阻延迟难伸。', plain: '资源沉淀聚拢，但短期流动变慢，适合长线存蓄。' },
      { tag: '子加巳·水火暗克', classical: '子水克巳火，主暗流浇熄虚惊，信息文书易生阻滞或情绪忽冷忽热。', plain: '冲动想法被现实冷水浇醒，冷静核查反而不吃亏。' },
      { tag: '子加午·水火返吟', classical: '子午正冲返吟，水火激荡，主心绪大动、南北奔波、合作或感情急转直下。', plain: '正面对撞、节奏巨快且反复，防冲动拍板或临时爽约。' },
      { tag: '子加未·六害受克', classical: '子未相害且未土克水，名势家相害，主暗中受阻、小人挑拨、谋事多委屈。', plain: '容易碰到暗中使绊或莫名阻力，别硬碰，绕道走。' },
      { tag: '子加申·金水相生', classical: '申金生子水成半合水局，大吉！主远方资源相助、思路灵动、财路通达。', plain: '源头活水来了！外部支持足、沟通和现金流都特别顺。' },
      { tag: '子加酉·金水相破', classical: '酉金生子水而带子酉相破，主表面得助实有暗损，防细节疏漏破财。', plain: '大体顺利，但合同和财务细节上容易出小纰漏。' },
      { tag: '子加戌·水受土制', classical: '子水临戌土受克，主灵动被边界卡死，资金或计划受旧账规矩压制。', plain: '想法挺好但卡在硬规则里，先按流程把旧门槛过了。' },
      { tag: '子加亥·比旺奔流', classical: '子亥同属水旺，主信息人脉汇流、远行流动大，防思虑过多散漫失焦。', plain: '信息量大、流动快，抓准一个重点别被杂音带偏。' }
    ],
    // 1 丑加十二地盘
    [
      { tag: '丑加子·土克六合', classical: '丑土克子水而六合，主稳重掌控财源、以静制动，利地产与长线收拢。', plain: '你能稳稳拿捏主动权，适合踏实谈条件、慢工出细活。' },
      { tag: '丑加丑·伏吟沉滞', classical: '大吉伏吟本位，重土叠压，主家宅旧事极其缓慢、固步自封，宜守不宜攻。', plain: '彻底卡住不动了，别催进度，趁机把底层基础夯实。' },
      { tag: '丑加寅·土受木克', classical: '丑土临寅木受克，主贵人田宅受公事压迫，谋事吃力须顺从规章。', plain: '上面给的硬指标偏严，老实按要求交卷比找理由管用。' },
      { tag: '丑加卯·田宅临门', classical: '丑土临卯木受克，主门户田产变动、资金外出周转，防家人意见不合。', plain: '涉及房产或资产调整，多和家里及搭档商量再定。' },
      { tag: '丑加辰·比肩相破', classical: '丑辰俱土而相破，主旧账重提、内部暗中较劲，流程虽稳却有小裂痕。', plain: '表面一团和气，其实各守各的利益，把分账规则谈透。' },
      { tag: '丑加巳·火生半合', classical: '巳火生丑土成巳酉丑半合，大吉！主文书生财、贵人喜悦、稳健进益。', plain: '顺风顺水！方案和人情都能直接转化成实在收益。' },
      { tag: '丑加午·火生带害', classical: '午火生丑土却带丑午相害，名官鬼相害，主得助中夹带急躁摩擦与口舌。', plain: '有人帮但过程挺折腾、嘴上不饶人，拿结果别计较态度。' },
      { tag: '丑加未·土冲返吟', classical: '丑未正冲返吟，朋冲土动，主房产搬迁、田土拆改、人际拉锯反复。', plain: '大动土或大调整！原本稳妥的安排突然翻盘重写。' },
      { tag: '丑加申·土金相生', classical: '丑土生申金，主厚积薄发、出差办事顺畅，利金融机械与远方交易。', plain: '积累的底牌派上用场，主动出击跑业务收获不错。' },
      { tag: '丑加酉·半合金库', classical: '丑土生酉金成半合金局，主金库得门、财帛积聚，利签约收款与储蓄。', plain: '非常稳的进财聚财组合！适合收尾回款、落袋为安。' },
      { tag: '丑加戌·恃势相刑', classical: '丑戌相刑，重土摩擦，主内部顽固僵持、田产旧债纠缠难解。', plain: '两边都很倔谁也不让步，硬拖两败俱伤，找第三方调解。' },
      { tag: '丑加亥·土克暗水', classical: '丑土克亥水，主贵人制伏暗流、以稳破虚，防资金周转偏紧。', plain: '用务实规矩把模糊漏洞堵住，钱袋子看紧点没错。' }
    ],
    // 2 寅加十二地盘
    [
      { tag: '寅加子·水木生发', classical: '子水生寅木，公文得暗助，主新项目获资金滋养、职场升迁有后台。', plain: '背后有贵人或资金输血，新计划启动非常顺手。' },
      { tag: '寅加丑·木克财库', classical: '寅木克丑土，主动取财、公事压田宅，利拓展业务与主动谈价。', plain: '主动出击能把实利拿下，别坐等机会上门。' },
      { tag: '寅加寅·伏吟木立', classical: '功曹伏吟，双木并立，主公文停滞、想法多而难迈第一步，宜先理清章法。', plain: '计划停在纸面上没动静，挑最小一件事立刻开工破局。' },
      { tag: '寅加卯·比旺门户', classical: '寅卯木旺临门，生机极盛，主合作迅速铺开、文书出行两顺。', plain: '势头极旺！团队配合默契，快步推进拿大结果。' },
      { tag: '寅加辰·龙虎会局', classical: '寅木克辰土为龙虎相会，主威权破关、大项目攻坚，虽有阻力终成大器。', plain: '啃硬骨头的狠局，扛住前期阻力就能打下大江山。' },
      { tag: '寅加巳·相刑相害', classical: '寅巳既刑又害且木生火，主好心办坏事、公文生口舌、投入大而反遭嫌。', plain: '当心出力不讨好！沟通时留书面凭证，防被反咬一口。' },
      { tag: '寅加午·半合火局', classical: '寅午半合木生火，名文书光明，主名声远扬、晋升发榜、热火朝天。', plain: '曝光度与势头拉满！特别利汇报、面试、推广官宣。' },
      { tag: '寅加未·入墓克财', classical: '寅木入未墓而克土，主求财虽有门路却易被旧人情牵绊、进度偏缓。', plain: '钱在眼前但被流程或人情罩着，耐心把关系理顺就能拿。' },
      { tag: '寅加申·冲克返吟', classical: '寅申正冲返吟，金劈木折，主道路惊险、公文突变、岗位或合作急剧变动。', plain: '剧烈动荡！防出差磕碰、临时换方案或硬碰硬翻脸。' },
      { tag: '寅加酉·木受金裁', classical: '寅木临酉金受克，主公事受财务规矩卡死，须按对方标准修剪方案。', plain: '预算和规则卡得紧，别嫌麻烦，按要求精细改完就过。' },
      { tag: '寅加戌·半合印库', classical: '寅戌半合且木克土，主掌印得权、长期合同落地，根基稳固。', plain: '非常适合签长约、定权责，既有面子又有实惠。' },
      { tag: '寅加亥·六合相生', classical: '寅亥六合且水生木，大吉！名破合得生，主天门暗助、公私两美、贵人提携。', plain: '顶配好组合！合作顺滑、贵人给力，怎么推怎么顺。' }
    ],
    // 3 卯加十二地盘
    [
      { tag: '卯加子·水生带刑', classical: '子水生卯木却带子卯刑，主门户得财而人际失礼，防熟人越界生嫌。', plain: '利益能到手，但相处要注意礼貌边界，别口无遮拦。' },
      { tag: '卯加丑·木克土财', classical: '卯木克丑土，主主动跑动求财、涉房产装修或交通物流获利。', plain: '多出门跑动拜访，财路就在走动和沟通里。' },
      { tag: '卯加寅·比旺出动', classical: '卯临寅木比旺，主门户通公门、合作迅速起步，生机勃发。', plain: '合作一拍即合，立刻动起来效率最高。' },
      { tag: '卯加卯·伏吟门户', classical: '太冲伏吟，车马不动，主出行延期、门户反复犹豫、想动而动不了。', plain: '心里蠢蠢欲动但客观条件卡着，先别急着改道。' },
      { tag: '卯加辰·六害克土', classical: '卯辰相害且木克土，主门户争讼、合作暗藏拆台，宜防小人背后生事。', plain: '当心合作里有人暗中拆台或甩锅，关键节点自己把关。' },
      { tag: '卯加巳·木火通明', classical: '卯木生巳火，主出行消息快、创意灵活，惟防奔波耗神与口舌。', plain: '点子多、节奏快，注意节制精力别顾头不顾尾。' },
      { tag: '卯加午·相破泄气', classical: '卯午相破且木生火，主表面风光热闹，内里体力资金消耗大。', plain: '别光图场面好看，算清实际投入产出比再行动。' },
      { tag: '卯加未·半合木局', classical: '卯未半合且木克土，主酒食合作生财、婚姻交易两美，顺畅和谐。', plain: '约饭谈事大吉！人情到位，合作和收益水到渠成。' },
      { tag: '卯加申·斫轮成器', classical: '卯木加申金为斫轮之象（斧斤伐木成车轮），主经严苛雕琢终成大器，利升迁变现。', plain: '虽然过程被打磨得很严，但磨完就是王牌作品，越改越值钱！' },
      { tag: '卯加酉·门户返吟', classical: '卯酉正冲返吟，门户对撞，主拆伙分道、出行突变、感情或合作剧烈摇摆。', plain: '门户大冲！容易临时改主意、散伙或行程大改。' },
      { tag: '卯加戌·六合印信', classical: '卯戌六合，合中带克，主先磨合后稳固、契约成交、出行得安。', plain: '前期虽有点磨牙，但最终能签出非常牢固的约定。' },
      { tag: '卯加亥·半合得生', classical: '亥水生卯木成半合，大吉！主顺风顺水、暗中得助、长期合作愉快。', plain: '气场极搭、滋养满满，长线推进稳赚不亏。' }
    ],
    // 4 辰加十二地盘
    [
      { tag: '辰加子·土克半合', classical: '辰土克子水而成半合，主强硬掌控暗局、收拢资金，利风控与收账。', plain: '立好规矩去管事管钱，局面能被你牢牢稳住。' },
      { tag: '辰加丑·土破迟滞', classical: '辰丑俱土而相破，主田产旧账内部摩擦，流程慢且易互相推诿。', plain: '旧问题里夹杂部门扯皮，盯紧责任人才能推得动。' },
      { tag: '辰加寅·罡塞鬼户', classical: '天罡辰加寅为「罡塞鬼户」，百邪难侵、公门威严，利安宅防小人、公事定调。', plain: '强力防小人护体格！把规则立死，歪门邪道根本钻不了空子。' },
      { tag: '辰加卯·六害受克', classical: '辰土临卯木受克且相害，主门户是非、旧规矩被冲击，防意气用事。', plain: '老办法撞上新变化，硬扛吃亏，顺势微调更聪明。' },
      { tag: '辰加辰·伏吟自刑', classical: '天罡伏吟自刑，主极其固执内耗、旧事纠缠自困，切忌钻牛角尖。', plain: '最大的阻力其实来自自己钻牛角尖，换个视角立刻松绑。' },
      { tag: '辰加巳·火土相生', classical: '巳火生辰土，主公文批复有力、规则得到高层支持，稳健推进。', plain: '方案拿到上方背书，按部就班推进很稳当。' },
      { tag: '辰加午·火生刚土', classical: '午火生辰土，主公事光明、威望提升，惟防脾气偏硬伤和气。', plain: '说话有分量、推进顺，态度稍微柔和一点效果更好。' },
      { tag: '辰加未·重土相阻', classical: '辰未俱土，主田宅人情纠葛、慢吞吞难决断，宜简化流程。', plain: '太慢太重了，别面面俱到，砍掉枝节先做核心一步。' },
      { tag: '辰加申·半合水库', classical: '辰土生申金成半合，主破僵出动、远行办事顺畅，利渠道拓展。', plain: '僵局松动了，主动跑出去对接反而有惊喜。' },
      { tag: '辰加酉·六合生金', classical: '辰酉六合且土生金，大吉！主争讼和解、财务落地、精诚合作。', plain: '化干戈为玉帛！非常适合谈和解、定报价与正式签约。' },
      { tag: '辰加戌·魁罡返吟', classical: '辰戌正冲返吟，魁罡相激，主剧烈变革、斩关破局、官司或地产大动荡。', plain: '大破大立的强震！旧模式彻底掀翻，适合决断切割。' },
      { tag: '辰加亥·魁度天门', classical: '天罡加亥为「魁度天门」，主关隔阻滞、谋事卡在临门一脚，利闭关修炼防泄密。', plain: '临门一脚突然出现门槛卡住，别硬撞，先复盘找绕行钥匙。' }
    ],
    // 5 巳加十二地盘
    [
      { tag: '巳加子·火受水制', classical: '巳火临子水受克，主虚惊平息、口舌被压制，信息略迟但不成大患。', plain: '原本担心的急事或口舌被按住了，冷静处理就过关。' },
      { tag: '巳加丑·半合金局', classical: '巳火生丑土成半合，主文书生财、贵人喜悦、策划落地变现。', plain: '好点子直接变现！汇报方案极易拿到真金白银支持。' },
      { tag: '巳加寅·生中带刑', classical: '寅木生巳火却带寅巳刑害，主公文口舌多、虽有动力却易因急躁闹矛盾。', plain: '推进很快但容易因沟通太急擦枪走火，慢半拍说话更稳。' },
      { tag: '巳加卯·木火生辉', classical: '卯木生巳火，主门户喜信速至、出行策划灵动，利推广传播。', plain: '好消息来得快，适合发声、推广和跑动对接。' },
      { tag: '巳加辰·火生刚土', classical: '巳火生辰土，主以智破僵、文书审批渐顺，惟需防细节繁琐。', plain: '用灵活沟通化解死板规则，耐心补齐材料就能过关。' },
      { tag: '巳加巳·伏吟双火', classical: '太乙伏吟，心火重重，主焦虑反复、信息原地打转，宜静心核实。', plain: '脑子转得太快但事没推进，停下来睡一觉别内耗。' },
      { tag: '巳加午·火旺竞辉', classical: '巳午比旺，名声大噪、消息密集，惟防急躁冲突、口舌过激。', plain: '热度爆棚、效率极高，千万控住脾气别跟人杠起来。' },
      { tag: '巳加未·火土温和', classical: '巳火生未土，主聚餐聊天信息顺畅、策划获人情支持，温和有成。', plain: '轻松聊天就能把想法卖出去，人情氛围特别好。' },
      { tag: '巳加申·六合带刑', classical: '巳申六合却带刑克，主合作表面亲密内藏博弈、远信虽至略有波折。', plain: '边谈合作边博弈，条款谈细一点就能把风险锁住。' },
      { tag: '巳加酉·半合金旺', classical: '巳酉半合，火炼阴金，主精准策划变现、财务谈判犀利有果。', plain: '谈判精准切中要害，适合敲定价位和收拢成果。' },
      { tag: '巳加戌·入墓火敛', classical: '巳火入戌墓，主信息沉寂、策划暂被搁置，宜暗中打磨等待时机。', plain: '方案暂时被压着没回音，先别急，借空档把细节磨好。' },
      { tag: '巳加亥·水火返吟', classical: '巳亥正冲返吟，驿马相激，主远行急变、信息惊动、计划说改就改。', plain: '突如其来的大变动或急差事，保持敏捷随时切换。' }
    ],
    // 6 午加十二地盘
    [
      { tag: '午加子·水火返吟', classical: '午子正冲返吟，光明遇暗水，主公开计划遭突发冲散、心绪激荡反复。', plain: '计划赶不上变化，突然被截胡或改期，提前留好退路。' },
      { tag: '午加丑·火生六害', classical: '午火生丑土却带丑午害，主热心助人反受埋怨、公开事被慢节奏拖累。', plain: '你急对方慢，容易急出小摩擦，放平心态别催太狠。' },
      { tag: '午加寅·半合大明', classical: '寅木生午火成半合，大吉！主公文高照、考试升迁极旺、声望大起。', plain: '高光加身！汇报、考试、官宣、争职位都是绝佳顺风局。' },
      { tag: '午加卯·木生带破', classical: '卯木生午火而带卯午破，主门户热闹体面，实则花销或精力损耗偏大。', plain: '场面挺风光，记得算好成本账别透支精力。' },
      { tag: '午加辰·火生土权', classical: '午火生辰土，主公事堂堂正正推进、打破阴霾，利官司审批。', plain: '阳光透明解决问题，越摆到台面上越对你有利。' },
      { tag: '午加巳·火势连旺', classical: '午巳同火旺极，主消息如雪片飞来、节奏极急，忌冲动冒进。', plain: '事情扎堆来得特别猛，排好优先级一件一件干。' },
      { tag: '午加午·伏吟自刑', classical: '胜光伏吟自刑，主心焦自耗、急于求成反致原地卡壳，宜降温静守。', plain: '越急越乱、自己跟自己较劲，强制冷静两小时再决定。' },
      { tag: '午加未·六合生辉', classical: '午未六合且火生土，大吉！主喜庆盈门、合作顺遂、名利酒食双收。', plain: '极顺的合欢喜庆局！谈合作、见重要的人、办活动都大吉。' },
      { tag: '午加申·火克道路', classical: '午火克申金，主急讯催行、道路或资金紧张，利果断推进忌鲁莽。', plain: '节奏紧迫、对方催得急，冷静把控质量别出错。' },
      { tag: '午加酉·火炼精金', classical: '午火克酉金，主口舌争财、门户严苛审核，经得住拷问则成器。', plain: '会被挑剔细节或压价，底气足、数据硬就能反杀拿单。' },
      { tag: '午加戌·半合归库', classical: '午戌半合火入库，主声名沉淀为实权印信，利长期品牌与签约。', plain: '把前期热度稳稳沉淀成正式合同与长期口碑。' },
      { tag: '午加亥·水火暗合', classical: '午火临亥水受克却藏暗合，主表面受压制、暗地里有默契和转机。', plain: '明面上看着受限，私下沟通反而藏着意想不到的突破口。' }
    ],
    // 7 未加十二地盘
    [
      { tag: '未加子·土克六害', classical: '未土克子水且子未相害，主酒食生嫌、财务暗耗或人情变味。', plain: '请客花钱或熟人借钱最易伤感情，公私账务要分明。' },
      { tag: '未加丑·土冲返吟', classical: '未丑正冲返吟，田宅搬动、旧事翻腾，主平稳格局被彻底打破。', plain: '安稳日子被打破、面临搬动或重组，顺势求变更好。' },
      { tag: '未加寅·土受木克', classical: '未土临寅木受克，主公事压人情、规矩严苛，宜公事公办。', plain: '别想靠刷脸走捷径，按规矩办事反而最顺。' },
      { tag: '未加卯·半合受克', classical: '卯未半合而木克土，主先争后和、合作中略显操劳却能成事。', plain: '虽然配合起来有点累，但最终能把结果稳稳做出来。' },
      { tag: '未加辰·比肩迟缓', classical: '未辰俱土，主进程偏慢、田宅旧事胶着，适合耐心细磨。', plain: '节奏慢半拍，拿来打磨品质和清理积压正好。' },
      { tag: '未加巳·火生小吉', classical: '巳火生未土，主文书得人情助力、聚会带来好消息与实惠。', plain: '多出去社交喝茶，好消息和资源就在饭局聊天里。' },
      { tag: '未加午·六合喜庆', classical: '午未六合且火生土，大吉！主贵人赏识、喜宴丰厚、百事和美。', plain: '顺心如意的高分组合，人情、口碑和收益全在线。' },
      { tag: '未加未·伏吟安常', classical: '小吉伏吟，重土守静，主安逸迟缓、缺乏突破动力，宜主动设限推进。', plain: '太安逸容易拖延，给自己定个截止时间推一把。' },
      { tag: '未加申·土金顺生', classical: '未土生申金，主远行顺遂、人情变现、稳健交易成交。', plain: '把人情积累转化为实际成交，出差拜访很有收获。' },
      { tag: '未加酉·土生精金', classical: '未土生酉金，主酒食生财、消费美业顺畅，细水长流进账。', plain: '稳稳进小财，适合做精细服务与老客户复购。' },
      { tag: '未加戌·恃势相刑', classical: '未戌相刑，重土暗斗，主熟人内部因权责或资产起摩擦。', plain: '自家人或老搭档别闷头生闷气，摊开把话讲清楚。' },
      { tag: '未加亥·半合木库', classical: '亥未半合而土克水，主暗中聚财、温和掌控局面，利长线布局。', plain: '不声不响把盘子稳住，暗中积累优势最明智。' }
    ],
    // 8 申加十二地盘
    [
      { tag: '申加子·半合水局', classical: '申金生子水成半合，大吉！主远方来财、消息灵通、行动力转化为实利。', plain: '跑动立刻见效！信息、渠道和资金全面打通。' },
      { tag: '申加丑·入墓得生', classical: '丑土生申金又为金墓，主虽有后台支撑，然行动受旧局束缚难速发。', plain: '底子够厚，就是眼下有点施展不开，等破局窗口即可。' },
      { tag: '申加寅·冲克返吟', classical: '申寅正冲返吟，道路惊险、公私冲突，主突发远动、强硬改组或磕碰。', plain: '急促剧变！出行慢行注意安全，职场上别硬怼上级。' },
      { tag: '申加卯·金克门户', classical: '申金克卯木，主门户急动、果断切割旧合作，利决断不利温情。', plain: '该断则断的信号！果断止损或切换路线反而利落。' },
      { tag: '申加辰·土生半合', classical: '辰土生申金成半合，主公门给力、远行顺畅、技术方案获认可。', plain: '专业能力拿到强力背书，推进起来又快又稳。' },
      { tag: '申加巳·六合带刑', classical: '巳申六合而火克金兼刑，主先难后合、奔波中见转机，防中途小摩擦。', plain: '虽然过程有点磕磕绊绊，但最终能把合作稳稳签下来。' },
      { tag: '申加午·金受火炼', classical: '申金临午火受克，主远行急促受阻、上面催压重，经受考验反成器。', plain: '压力挺大但逼出高水准发挥，咬牙顶过去就是功劳。' },
      { tag: '申加未·土金相生', classical: '未土生申金，主差旅安稳、医药见效、稳健推进无大碍。', plain: '出差顺、办事稳，温和沟通就能拿结果。' },
      { tag: '申加申·伏吟刚停', classical: '传送伏吟，车马停顿，主行程取消、刚性僵持，宜检修整顿再出发。', plain: '原本要动的事突然搁置，趁机检查设备方案查漏补缺。' },
      { tag: '申加酉·金旺肃杀', classical: '申酉比旺，刚断极强，利金融审计、技术攻坚，忌言辞尖锐伤人。', plain: '执行力与专业度拉满！说话留三分余地避免得罪人。' },
      { tag: '申加戌·土生刚金', classical: '戌土生申金，主权柄实干、法务安保得力，推进踏实有力。', plain: '规则与执行双强，硬仗也能稳稳拿下。' },
      { tag: '申加亥·生中带害', classical: '申金生亥水却带申亥相害，主热心帮忙反惹是非、远行防细节暗损。', plain: '帮人别大包大揽，出差盯紧证件行李别丢三落四。' }
    ],
    // 9 酉加十二地盘
    [
      { tag: '酉加子·金水相破', classical: '酉金生子水而带子酉相破，主钱财流动快却易漏细缝、私事防泄密。', plain: '进账挺活络，但小开销和合同漏洞要盯紧。' },
      { tag: '酉加丑·半合金库', classical: '丑土生酉金成半合，大吉！主财帛入库、贵人暗助、稳健增值。', plain: '特别利存钱、收款、拿稳健回报的聚财局！' },
      { tag: '酉加寅·金克公门', classical: '酉金克寅木，主财务严审公事、以精细规则压制粗放扩张。', plain: '精细抠账能避大坑，用硬数据说话最有说服力。' },
      { tag: '酉加卯·门户返吟', classical: '酉卯正冲返吟，私门对撞，主财务分歧、合作拆伙、计划剧烈反悔。', plain: '谈钱或谈边界最易谈崩，先做好心理预期和备选方案。' },
      { tag: '酉加辰·六合生金', classical: '辰酉六合且土生金，大吉！主规矩成全财富、官司和解、签约双赢。', plain: '合规与赚钱两不误，非常利于正式落锤签约。' },
      { tag: '酉加巳·半合金局', classical: '巳酉半合，主文书策划变现、精细打磨成精品，利谈判成交。', plain: '精致方案打动对方，谈价和变现顺风顺水。' },
      { tag: '酉加午·火克阴金', classical: '酉金临午火受克，主财务承压、面子花销大或被公开挑刺。', plain: '别打肿脸充胖子，守好预算现金流别乱花钱。' },
      { tag: '酉加未·土生精金', classical: '未土生酉金，主酒食欢愉、女性客户给力、稳妥收款。', plain: '人情和品质都能带来回头客，稳稳赚钱。' },
      { tag: '酉加申·金旺门户', classical: '酉申比旺，思路犀利、执行利落，惟防沟通太冷硬显得不近人情。', plain: '专业效率超高，加一点暖场客套就完美了。' },
      { tag: '酉加酉·伏吟自刑', classical: '从魁伏吟自刑，主反复纠结小钱细节、自寻烦恼，宜果断翻篇。', plain: '别在一两块小利或一句话上反复内耗，看大局更值。' },
      { tag: '酉加戌·土生六害', classical: '戌土生酉金却带酉戌相害，主表面得资源、暗地里被挑剔嫉妒。', plain: '拿了好处低调点，免得招来身边人眼红说闲话。' },
      { tag: '酉加亥·金水相生', classical: '酉金生亥水，主暗中调配资金、低调布局远谋，顺畅柔和。', plain: '适合低调理顺财务和私下布局，闷声把事做成。' }
    ],
    // 10 戌加十二地盘
    [
      { tag: '戌加子·土克暗水', classical: '戌土克子水，主以旧规矩制新流、收拢资金，防过于保守错失活水。', plain: '风控抓得很牢，但别死板到把好机会也挡在门外。' },
      { tag: '戌加丑·重土相刑', classical: '戌丑相刑，主田产旧账扯皮、顽固僵持，宜找中间人润滑。', plain: '老账和房产问题别硬顶，各退一小步就能解套。' },
      { tag: '戌加寅·半合受克', classical: '寅戌半合而木克土，主公门借印、经一番严格考核终掌实权。', plain: '过程虽严，但考过就是你的实权和硬资历。' },
      { tag: '戌加卯·六合门户', classical: '卯戌六合，主先有波折后成稳固契约，门户安宁得守。', plain: '磨合完之后非常牢靠，适合定下长期合作协议。' },
      { tag: '戌加辰·魁罡返吟', classical: '戌辰正冲返吟，天罗地网相激，主彻底翻篇、斩关破旧、大震动。', plain: '旧摊子彻底打破重来，适合大刀阔斧做决断。' },
      { tag: '戌加巳·火生印库', classical: '巳火生戌土，名铸印生辉，主文书得实权、资质证照顺遂落地。', plain: '好方案配上实权盖章，利拿证、晋升、签核心单。' },
      { tag: '戌加午·半合火库', classical: '午戌半合且火生土，大吉！主声望落地成权、名利双稳。', plain: '热度和实力完美结合，稳步拿大结果的旺局。' },
      { tag: '戌加未·重土相刑', classical: '戌未相刑，主内部因利益分配起闷气，宜把账算清防内耗。', plain: '别猜来猜去，坐下来把权责利白纸黑字写明白。' },
      { tag: '戌加申·土生刚金', classical: '戌土生申金，主厚重支撑行动、法务渠道得力，推进果断。', plain: '有硬核底气撑腰，放手去推进业务就行。' },
      { tag: '戌加酉·土生六害', classical: '戌土生酉金却带酉戌相害，主付出多却易遭挑剔、人情略显吃亏。', plain: '别当老好人默默扛所有，该提条件时大大方方提。' },
      { tag: '戌加戌·伏吟地网', classical: '河魁伏吟，重土壅塞，主严重停滞、旧账积压、心闷难伸。', plain: '卡死感很强，别原地死磕，先歇两天换条新路走。' },
      { tag: '戌加亥·魁度天门', classical: '河魁加亥亦为「魁度天门」，主关隘重重、谋事受阻，利低调修整防冲撞。', plain: '门前设卡不易硬闯，先把合规材料备齐再找时机过关。' }
    ],
    // 11 亥加十二地盘
    [
      { tag: '亥加子·双水汪洋', classical: '亥子水旺奔流，主思路开阔、跨境或流动性大，防散漫无根。', plain: '机会和信息都很活，定好核心目标别贪多嚼不烂。' },
      { tag: '亥加丑·水受土制', classical: '亥水临丑土受克，主想法被现实资产/慢节奏牵制，宜务实落地。', plain: '梦想很丰满，先挑最脚踏实地的一小步做起来。' },
      { tag: '亥加寅·六合相生', classical: '亥寅六合且水生木，大吉！名天门生发，主暗助公事、贵人提拔、合作极顺。', plain: '超顺的贵人合局！有后台、有默契，推进顺风顺水。' },
      { tag: '亥加卯·半合生木', classical: '亥卯半合且水生木，主门户迎喜、柔和顺畅、长线合作开花结果。', plain: '温和滋养的好节奏，谈合作谈感情都非常舒服。' },
      { tag: '亥加辰·水入天罗', classical: '亥水入辰墓受克，主高远计划落入琐碎牢笼、进度卡顿难伸。', plain: '想法落地时被繁琐流程绊住，多留耐心慢慢拆解。' },
      { tag: '亥加巳·驿马返吟', classical: '亥巳正冲返吟，水火交激，主突发远行、计划大变、信息翻天覆地。', plain: '节奏骤变！可能突然要出差或方案推倒重来，保持机动。' },
      { tag: '亥加午·水克暗合', classical: '亥水克午火却暗藏丁壬合意，主明面降温、暗中达成私密默契。', plain: '表面冷静甚至唱反调，私下其实留着合作余地。' },
      { tag: '亥加未·半合受克', classical: '亥未半合而未土克水，主虽有合作意向却受规矩限制，磨合后可成。', plain: '方向一致但条件磨人，耐心谈妥细则就能落地。' },
      { tag: '亥加申·金生六害', classical: '申金生亥水却带申亥相害，主得远方资源却伴随小人闲话或细节暗损。', plain: '外部资源能拿到，但别轻信传话，核心交付自己复核。' },
      { tag: '亥加酉·金水相生', classical: '酉金生亥水，主财务顺滑流转、幕后策划精准得助。', plain: '资金和思路都很顺畅，适合低调把事做好。' },
      { tag: '亥加戌·水受土挡', classical: '亥水临戌土受克，主流动遇城墙阻隔，求变暂难宜先守稳。', plain: '前面有硬门槛挡着，暂缓急冲，先固守现有阵地。' },
      { tag: '亥加亥·伏吟自刑', classical: '登明伏吟自刑，主思虑过重、反复犹豫内耗，宜果断止思行动。', plain: '想太多反而把自己困住了，别再纠结，先迈出第一步！' }
    ]
  ];

  // ⑥ 十天干寄宫与遁干全百科 + 旬空百科
  const STEMS_FULL = [
    { stem: '甲', elem: '阳木', jigong: '寅', he: '己（合土）', ke: '戊（克土）', root: '甲禄在寅，乃木之临官旺地，故寄宫于寅。', role: '六甲旬首（六仪）', plain: '代表尊贵领袖、核心主角、正规章法与开局先锋；遁甲临传为「六仪入传」，主正统背书。' },
    { stem: '乙', elem: '阴木', jigong: '辰', he: '庚（合金）', ke: '己（克土）', root: '乙为阴木，四正卯不用，顺寄于东南木库辰位。', role: '日奇 · 柔顺变通', plain: '代表灵活斡旋、公关沟通、女性柔韧之力与曲折推进；善借势不硬刚。' },
    { stem: '丙', elem: '阳火', jigong: '巳', he: '辛（合水）', ke: '庚（克金）', root: '丙禄在巳，乃火之临官旺地，故寄宫于巳。', role: '月奇 · 光明权威', plain: '代表公开透明、权威发声、文书曝光与热情推动；见之多主事摆上台面。' },
    { stem: '丁', elem: '阴火', jigong: '未', he: '壬（合木）', ke: '辛（克金）', root: '丁为阴火，四正午不用，顺寄于南方木库燥土未位。', role: '星奇 · 玉女丁马', plain: '六壬极重「旬丁（丁马）」！主突发变动、摇摆游移、机缘闪现；金日逢丁防凶动，水日逢丁主财动。' },
    { stem: '戊', elem: '阳土', jigong: '巳', he: '癸（合火）', ke: '壬（克水）', root: '戊土随母（火）寄禄于巳，故与丙同寄巳宫。', role: '天门厚土 · 资金地产', plain: '代表厚重资产、大额资金、城墙防线与固守原则；主稳健踏实但防固执。' },
    { stem: '己', elem: '阴土', jigong: '未', he: '甲（合土）', ke: '癸（克水）', root: '己土随母（丁火）寄禄于未，故与丁同寄未宫。', role: '田园策划 · 细致私密', plain: '代表田园居家、精细策划、幕后运作与温和协调；善藏锋蓄力。' },
    { stem: '庚', elem: '阳金', jigong: '申', he: '乙（合金）', ke: '甲（克木）', root: '庚禄在申，乃金之临官旺地，故寄宫于申。', role: '刚烈阻隔 · 变革切割', plain: '代表强硬规则、阻隔对手、大刀阔斧改革与刚性执行；利决断切割，忌硬碰硬。' },
    { stem: '辛', elem: '阴金', jigong: '戌', he: '丙（合水）', ke: '乙（克木）', root: '辛为阴金，四正酉不用，顺寄于西方火库燥土戌位。', role: '精致错误 · 革新微调', plain: '代表精细珠宝、苛刻审查、小错修正与变革调整；提醒反复校对细节防小错。' },
    { stem: '壬', elem: '阳水', jigong: '亥', he: '丁（合木）', ke: '丙（克火）', root: '壬禄在亥，乃水之临官旺地，故寄宫于亥。', role: '奔流变动 · 跨境流动', plain: '代表大流动、远行变动、信息浪潮与宏大格局；宜顺势借力，忌逆势硬堵。' },
    { stem: '癸', elem: '阴水', jigong: '丑', he: '戊（合火）', ke: '丁（克火）', root: '癸为阴水，四正子不用，顺寄于北方金库湿土丑位。', role: '旬尾闭口 · 隐秘暗流', plain: '六壬极重「旬尾六癸」！癸加旬首成「闭口课」，主口风紧、藏密不露、交易卡口或暗中收尾。' }
  ];

  // ⑦ 十二地盘宫坐标百科
  const EARTH_PALACE_FULL = [
    { branch: '子', dir: '正北', type: '四仲（阴私门户）', timeCoord: '冬月(十一月) / 23-01时 / 鼠年', plain: '正北水地，主暗中蓄势、夜间私事、水边物流与冬月节点。' },
    { branch: '丑', dir: '东北偏北', type: '四季（金库墓地）', timeCoord: '腊月(十二月) / 01-03时 / 牛年', plain: '寄干「癸」。主贵人本位、房产仓库、老旧积蓄与腊月收官节点。' },
    { branch: '寅', dir: '东北偏东', type: '四孟（生发鬼户）', timeCoord: '正月 / 03-05时 / 虎年', plain: '寄干「甲」。公门启动之位，主新项目萌发、文书官方与正月开局。' },
    { branch: '卯', dir: '正东', type: '四仲（私门车船）', timeCoord: '二月 / 05-07时 / 兔年', plain: '日出之门，主门户往来、交通出行、合作通道与二月节点。' },
    { branch: '辰', dir: '东南偏东', type: '四季（水库天罗）', timeCoord: '三月 / 07-09时 / 龙年', plain: '寄干「乙」。天罗罡位，主公门争讼、高墙关隘、收尾清算与三月节点。' },
    { branch: '巳', dir: '东南偏南', type: '四孟（生发驿马）', timeCoord: '四月 / 09-11时 / 蛇年', plain: '寄干「丙、戊」。主文书信息、轻快变化、炉灶机房与四月节点。' },
    { branch: '午', dir: '正南', type: '四仲（阳明正殿）', timeCoord: '五月 / 11-13时 / 马年', plain: '正南光明殿堂，主公开透明、官方名望、急迫曝光与五月节点。' },
    { branch: '未', dir: '西南偏南', type: '四季（木库酒食）', timeCoord: '六月 / 13-15时 / 羊年', plain: '寄干「丁、己」。主酒食宴会、医药温和、后勤人情与六月节点。' },
    { branch: '申', dir: '西南偏西', type: '四孟（生发道路）', timeCoord: '七月 / 15-17时 / 猴年', plain: '寄干「庚」。主道路迁移、信息传递、果断执行与七月节点。' },
    { branch: '酉', dir: '正西', type: '四仲（私门金库）', timeCoord: '八月 / 17-19时 / 鸡年', plain: '日落之门，主钱财核算、精致门户、阴私密谈与八月节点。' },
    { branch: '戌', dir: '西北偏西', type: '四季（火库地网）', timeCoord: '九月 / 19-21时 / 狗年', plain: '寄干「辛」。地网魁位，主印章实权、旧账边界、聚众阻隔与九月节点。' },
    { branch: '亥', dir: '西北偏北', type: '四孟（生发天门）', timeCoord: '十月 / 21-23时 / 猪年', plain: '寄干「壬」。天门高阶之位，贵人临此「贵登天门」，主暗助庇佑与十月节点。' }
  ];

  // ⑧ 六亲古籍百科
  const LIUQIN_FULL = {
    '官鬼': { name: '官鬼', rel: '克日干者（异我压制）', classical: '《壬归》：克我者损气，旺相乘吉将为官星权柄，休囚乘凶将为鬼贼灾忧；昼为人损，夜为鬼损。', plain: '压力、上司、考核、规则、竞争对手、病痛是非；求职升迁最喜旺相吉将官鬼，常占最怕凶将官鬼无制。', tips: '见子孙可制鬼解忧；落空亡则虚惊无实祸。' },
    '父母': { name: '父母', rel: '生日干者（益气生扶）', classical: '《壬归》：上神生我为益气，来扶来助，遇灾不凶；主长辈庇护、印绶文书、屋宅单位与操心劳神。', plain: '贵人靠山、长辈领导、合同证件、房产学校与保护伞；有时也代表操心操劳、前期筹备。', tips: '最喜旺相不空，忌重财克破父母导致无靠山或文书出岔。' },
    '兄弟': { name: '兄弟', rel: '同日干者（比肩助夺）', classical: '《御定六壬直指》：比和为兄弟，主平辈同僚、合伙竞争、阻隔分财；身弱喜其帮扶，求财忌其劫夺。', plain: '同事朋友、合伙人、同行竞品与平级资源；需要人手帮忙时最喜见之，谈钱分利时要防分杯羹。', tips: '见财又见旺兄，利润易被瓜分或中间费用高。' },
    '子孙': { name: '子孙', rel: '日干生者（脱气解忧）', classical: '《壬归》：我生上神为脱气，劳心劳力、谨防脱赚；然能克制官鬼、生发财源，故为福德救神。', plain: '创意输出、客户下属、自由落袋与解忧救星；面对官非压力或疾病时最喜子孙制鬼，但也主花费精力。', tips: '单见子孙易操心费力（脱气），见官鬼压身时它就是救命稻草。' },
    '妻财': { name: '妻财', rel: '日干克者（制气财禄）', classical: '《壬归》：我克者制气，使令惟命，其先于财；得吉神旺相方可言财，若将凶神死反主伤财。', plain: '真金白银、利润回款、物资资源与男占感情对象；最喜旺相不空且无兄弟劫夺。', tips: '财多太旺（如三传全财）反主累身或克父母，量力而行即可。' }
  };

  // ⑨ 32 核心神煞完整词典（查法公式 + 《御定六壬直指》/《大全》原义 + 占事白话）
  const SHENSHA_META = {
    riDe: { name: '日德', nature: '吉', formula: '阳干居本禄，阴干归阳合德（甲己寅、乙庚申、丙戊辛癸巳、丁壬亥）', classical: '《壬归·判八杀》：德为庆会，德神临日凡凶化吉；忌遭夹克空陷为灭德。', plain: '自带护身光环与和解之力，遇麻烦常能逢凶化吉、大事化小。' },
    riLu: { name: '日禄', nature: '吉', formula: '甲寅乙卯丙戊巳，丁己午庚申辛酉，壬亥癸子', classical: '《毕法赋》：旺禄临身徒妄作，权摄不正禄临支；主俸禄财源与安身立命。', plain: '实打实的工资、利润与铁饭碗；临干上宜守稳变现，忌折腾丢本。' },
    ganMa: { name: '干马', nature: '中', formula: '以日干寄宫地支查三合对冲驿马（如甲寄寅→申）', classical: '《六壬大全·神煞》：干马主己身奔波调动、主动出击与外事迁移。', plain: '代表你自己要动起来、出差、换赛道或主动外出跑业务。' },
    yiMa: { name: '支驿马', nature: '中', formula: '申子辰寅、寅午戌申、巳酉丑亥、亥卯未巳（以日支查）', classical: '《御定六壬直指》：驿马催速主迁动出行，吉将乘马速成，凶将乘马防急祸。', plain: '强力加速器！进度骤然变快，主出差、搬动、快递或远方消息速至。' },
    tianMa: { name: '天马', nature: '吉', formula: '正月起午顺行六阳辰（正午二申三戌四子五寅六辰循环）', classical: '《六壬大全》：天马主升迁远动、官场调任与大事速成，三马并见最速。', plain: '格局更高一层的大变动信号，利跨城发展、高升外派与迅速落锤。' },
    dingMa: { name: '丁马', nature: '中', formula: '当旬旬丁所在之支（如甲子旬丁卯、甲戌旬丁丑）', classical: '《毕法赋》：金日逢丁凶祸动，水日逢丁财动之；丁为玉女摇动之神。', plain: '最灵敏的“变数开关”！容易临时改主意、动摇换人或突发急事。' },
    huangShu: { name: '皇书', nature: '吉', formula: '春寅、夏巳、秋申、冬亥（四季长生位）', classical: '《六壬大全》：皇书主朝廷诏命、公文批复、考学录取与官方喜讯。', plain: 'offer、录取通知、官方红头文件或重要资质批复的好兆头！' },
    huangEn: { name: '皇恩', nature: '吉', formula: '正戌二丑三辰四未五卯六酉七子八午九亥十寅十一巳十二申', classical: '《六壬大全》：皇恩主上级恩典、政策利好、减免赦宥与贵人宽容。', plain: '碰到政策照顾、大老板网开一面或意外获得的补贴福利。' },
    tianZhao: { name: '天诏', nature: '吉', formula: '正月起亥顺行十二地支（正亥二子三丑…）', classical: '《六壬大全》：天诏主征召委任、好消息下达，与皇书并见升迁极速。', plain: '有重要邀约、调令或正式通知找上门，主动接住别推辞。' },
    xinShen: { name: '信神', nature: '吉', formula: '正申二戌三寅四丑五亥六辰七巳八未九午十酉十一子十二卯', classical: '《六壬大全》：信神主远方音信、快递人至、诺言兑现，最利占行人音讯。', plain: '等的消息、回复或快递快有准信了，对方相对守信用。' },
    tianYi: { name: '天医', nature: '吉', formula: '正月起辰顺行十二地支（另四季天医：春子夏卯秋午冬酉）', classical: '《御定六壬直指》：天医主良医妙药、解厄救病，占病临传发用必遇明医。', plain: '看病遇好医生、问题遇对症解法，坏局面开始止损修复。' },
    diYi: { name: '地医', nature: '吉', formula: '正月起子顺行十二地支（与生气同位，主调理医护）', classical: '《六壬大全》：地医主日常调养、医药照护与环境修复。', plain: '配合日常休养、吃药调理或细致维护，状态会稳步回升。' },
    huoYao: { name: '活曜', nature: '吉', formula: '日支三合长生之神（申子辰申、寅午戌寅、巳酉丑巳、亥卯未亥）', classical: '《六壬指南》：活曜为生旺活神，主柳暗花明、生机未绝、起死回生。', plain: '死局里藏着的活扣！事情远没到山穷水尽，换个角度就能盘活。' },
    shengQi: { name: '生气', nature: '吉', formula: '正月起子顺行十二地支（正子二丑三寅…）', classical: '《毕法赋》：胎财生气妻怀孕；生气临用主蓬勃生发、病愈孕喜、财源再生。', plain: '生机勃发、状态回暖的强吉星，利新项目、康复和好消息萌芽。' },
    siQi: { name: '死气', nature: '凶', formula: '正月起午顺行十二地支（与生气六冲对宫）', classical: '《毕法赋》：胎财死气损胎推；死气主气数衰减、停滞无力、旧事终结。', plain: '活力不足、推进发沉的信号；占结束收尾反利彻底了断。' },
    sangMen: { name: '丧门', nature: '凶', formula: '太岁年支前二位（如子年寅、午年申）', classical: '《六壬大全》：丧门主孝服哀愁、旧患复发、心情低落与远行慎防。', plain: '容易情绪低落或牵扯家里老人/旧伤烦心事，近期多关心长辈健康。' },
    diaoKe: { name: '吊客', nature: '凶', formula: '太岁年支后二位（如子年戌、午年辰）', classical: '《六壬大全》：吊客主奔波烦忧、意外虚惊、探病奔丧之象。', plain: '容易被突发琐事折腾得心烦跑腿，少凑热闹、顾好自身精力。' },
    feiLian: { name: '飞廉', nature: '凶', formula: '正戌二巳三午四未五寅六卯七辰八亥九子十丑十一申十二酉', classical: '《壬归》：飞廉为鬼防破败损失之患；主风声急促、小人暗箭、突发破耗。', plain: '提防冷不丁的突发开销、流言飞语或有人半路插一脚搅局。' },
    daSha: { name: '大煞', nature: '凶', formula: '正月起戌逆行十二地支（正戌二酉三申…同月厌）', classical: '《六壬大全》：大煞主阻隔违逆、重大障碍与突发冲撞，百事忌硬顶。', plain: '前面有块硬钉子或严峻关卡，千万别蛮干，先避锋芒做预案。' },
    taoHua: { name: '咸池桃花', nature: '中', formula: '申子辰酉、巳酉丑午、寅午戌卯、亥卯未子（以日支查）', classical: '《壬归》：鬼带咸池奸淫沉溺；吉用主社交魅力、人缘桃花、艺术演艺。', plain: '人缘和异性缘暴涨！做社交传媒很加分，感情上则要区分正缘与烂桃花。' },
    guChen: { name: '孤辰', nature: '凶', formula: '春巳、夏申、秋亥、冬寅（四季方局前一位）', classical: '《六壬大全》：孤辰主孤独寡合、男占防形单影只、合作难觅同心人。', plain: '容易觉得孤掌难鸣、别人帮不上忙，适合独立专注攻关。' },
    guaSu: { name: '寡宿', nature: '凶', formula: '春丑、夏辰、秋未、冬戌（四季方局后一位）', classical: '《六壬大全》：寡宿主冷清退守、女占防情感疏离、求援乏力。', plain: '气氛偏冷清、大家各忙各的，别过度指望外部情绪价值。' },
    tianXi: { name: '天喜', nature: '吉', formula: '春戌、夏丑、秋辰、冬未', classical: '《六壬大全》：天喜主喜庆吉事、婚嫁添丁、缓和凶煞压力。', plain: '喜庆开心的小确幸或好消息！能显著冲淡盘面里的紧张感。' },
    hongLuan: { name: '红鸾', nature: '吉', formula: '年支子起卯逆行（子卯、丑寅、寅丑、卯子…）', classical: '《御定六壬直指》：红鸾主婚恋喜庆、美满人缘、签约欢喜。', plain: '正桃花、喜庆人缘与愉快合作，谈感情见家长格外加分。' },
    xunKong: { name: '旬空', nature: '中', formula: '日柱所在六甲旬轮空之二地支（如甲子旬戌亥空）', classical: '《壬归》：空亡发用忧喜俱不成，小事出旬可望；凶空反不凶，吉空待填实。', plain: '眼下看着像“有影无形”或时机未到；吉事等出空兑现，凶事落空反而是虚惊！' },
    sidaKong: { name: '四大空亡', nature: '凶', formula: '甲子/甲午旬水空，甲寅/甲申旬金空，甲辰/甲戌旬无空', classical: '《六壬大全》：纳音五行缺位为四大空亡，用神落之主事多虚悬、久拖难成。', plain: '底层的隐形空洞，提醒别把预期拉太满，关键承诺务必落到书面实处。' },
    tianMu: { name: '天目', nature: '中', formula: '春辰、夏未、秋戌、冬丑', classical: '《六壬大全》：天目主察觉洞见、监控曝光、暗事易被看穿。', plain: '像头顶装了摄像头，你的动作别人看得清清楚楚，适合透明合规操作。' },
    diEr: { name: '地耳', nature: '中', formula: '春戌、夏丑、秋辰、冬未（天耳/地耳主风声听闻）', classical: '《六壬大全》：天耳地耳主风声消息、暗中打听、隔墙有耳。', plain: '消息风声传得极快，留心打听行业动态，同时说话谨防隔墙有耳。' },
    jieSha: { name: '劫煞', nature: '凶', formula: '申子辰巳、巳酉丑寅、寅午戌亥、亥卯未申（以日支查）', classical: '《壬归》：劫煞为鬼劫夺堪虞；主突发阻隔、半路破财或被截胡。', plain: '小心半路杀出竞争对手抢单或临时破一笔意外之财。' },
    huaGai: { name: '华盖', nature: '中', formula: '申子辰辰、巳酉丑丑、寅午戌戌、亥卯未未（以日支查）', classical: '《壬归》：华盖覆日如处暗室；亦主才艺思辨、玄学宗教与独立清高。', plain: '适合静心研究专业、写文章或搞创意，但不适合扎堆应酬。' },
    yangRen: { name: '羊刃', nature: '凶', formula: '甲卯乙辰丙戊午丁己未庚酉辛戌壬子癸丑', classical: '《六壬大全》：羊刃主刚猛暴烈、刀兵外伤、决断过激。', plain: '魄力极猛但容易用力过猛伤人伤己，做事稳一点、防磕碰锐器。' },
    riMu: { name: '日墓', nature: '凶', formula: '木未、火土戌、金丑、水辰（以日干五行查）', classical: '《壬归》：华盖覆日如处暗室，旺相为库、休囚为墓，主蒙蔽迟缓收敛。', plain: '像蒙了层雾看不清全貌、节奏变慢；别急着做大决定，等雾散（破墓）再动。' }
  };

  // =========================================================================
  // 3.6 《御定六壬直指》日辰总断 + 《毕法赋》60法雷达 + 《壬归》七门 + 应期 + 6大场景 + 全零件下钻
  // =========================================================================

  // 长生十二宫 helper（阳顺阴逆按五行通法：木亥 火寅 土寅 金巳 水申）
  const ELEM_CHANGSHENG = [11, 2, 2, 5, 8]; // 0木亥 1火寅 2土寅 3金巳 4水申
  const CHANGSHENG_12 = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
  function getChangShengState(elem, branch) {
    const start = ELEM_CHANGSHENG[elem];
    const idx = mod(branch - start, 12);
    return { idx, name: CHANGSHENG_12[idx] };
  }

  // 五气关系（《壬归》第一：益气/脱气/损气/制气/比和）
  function getWuQiRel(hostElem, topElem) {
    if (topElem === hostElem) return { code: 'bi', name: '比和之气', plain: '同类并肩、气场相合，利协作稳守；求财须防分利。' };
    if (generates(topElem, hostElem)) return { code: 'yi', name: '益气（上生下）', plain: '外部主动滋养扶持，来扶来助，遇事易逢贵人兜底。' };
    if (generates(hostElem, topElem)) return { code: 'tuo', name: '脱气（下生上）', plain: '我方单向付出消耗精力财力，须防操心脱赚、得不偿失。' };
    if (controls(topElem, hostElem)) return { code: 'sun', name: '损气（上克下）', plain: '承压受制约，旺相逢吉可化为官星权柄，休囚逢凶则防压迫损耗。' };
    return { code: 'zhi', name: '制气（下克上）', plain: '我方占主动能掌控局面，旺相吉将主进财得利，衰空防费力。' };
  }

  // 辅助：查找 64 课体词条
  function mkKetiHit(key, reason) {
    const d = KETI_64_DICT[key];
    if (!d) return null;
    return {
      key,
      name: d.name,
      cat: d.cat,
      level: d.level,
      desc: reason ? `${reason} ${d.plain}` : d.plain,
      zhizhi: d.zhizhi,
      plain: d.plain,
      source: d.source,
      reason: reason || ''
    };
  }

  // 全 64 课体智能检测器（覆盖九宗门主课体 + 全套古典特殊课体）
  function detectKeti64(chart) {
    const hits = [];
    const seen = new Set();
    const pushK = (key, reason) => {
      if (seen.has(key)) return;
      const item = mkKetiHit(key, reason);
      if (item) { seen.add(key); hits.push(item); }
    };

    const { sanChuan, siKe, guiren, pillars, shensha, heavenOn, earthUnder, derivation } = chart;
    const [c1, c2, c3] = sanChuan.map((t) => t.branch);
    const scSet = new Set([c1, c2, c3]);
    const dayStem = pillars.day.stem;
    const dayBranch = pillars.day.branch;
    const jigong = STEM_JIGONG[dayStem];
    const S1 = siKe[0].top, S2 = siKe[1].top, S3 = siKe[2].top, S4 = siKe[3].top;
    const xunB = pillars.day.xunBranch;

    // 1. 绑定主宗门子课体
    const st = derivation.subType || '';
    if (st.includes('元首')) pushK('元首', '一上克下顺取发用。');
    else if (st.includes('重审')) pushK('重审', '一下贼上逆取发用。');
    else if (st.includes('知一')) pushK('知一', '多克择阴阳相比者发用。');
    else if (st.includes('见机')) pushK('见机', '涉害同深取四孟发用。');
    else if (st.includes('察微')) pushK('察微', '涉害同深取四仲发用。');
    else if (st.includes('复等')) pushK('复等', '涉害孟仲俱等取干支发用。');
    else if (derivation.zongmen === '涉害') pushK('涉害', '多克历地盘计深浅发用。');
    else if (st.includes('蒿矢')) pushK('蒿矢', '无贼克而神遥克日干。');
    else if (st.includes('弹射')) pushK('弹射', '无贼克而日干遥克他神。');
    else if (st.includes('虎视转蓬')) pushK('虎视转蓬', '阳日昴星仰视酉上发用。');
    else if (st.includes('冬蛇掩目')) pushK('冬蛇掩目', '阴日昴星俯视酉下发用。');
    else if (derivation.zongmen === '别责') pushK('别责', '四课缺一仅备三课无克。');
    else if (derivation.zongmen === '八专') {
      pushK('八专', '干支同位仅备两课无克。');
      if (c1 === c2 && c2 === c3) pushK('独足', `三传俱为「${BRANCHES[c1]}」独峙一点。`);
    } else if (derivation.zongmen === '伏吟') {
      if (st.includes('自任')) pushK('自任', '阳日伏吟干上发用。');
      else if (st.includes('自信')) pushK('自信', '阴日伏吟支上发用。');
      if (st.includes('杜传')) pushK('杜传', '伏吟逢自刑或互刑转杜传。');
    } else if (derivation.zongmen === '返吟') {
      if (st.includes('井栏射')) pushK('井栏射', '无克返吟取日支驿马发用。');
      else pushK('无依', '有克返吟往来对冲无依。');
    }

    // 2. 联茹 / 间传 / 盘珠 / 登三天
    if (mod(c2 - c1, 12) === 1 && mod(c3 - c2, 12) === 1) {
      pushK('进茹', `三传「${BRANCHES[c1]}${BRANCHES[c2]}${BRANCHES[c3]}」顺次连进。`);
      if (mod(S3 - S1, 12) === 1 || mod(S1 - S3, 12) === 1) pushK('盘珠', '课传连贯相接如珠走盘。');
    } else if (mod(c1 - c2, 12) === 1 && mod(c2 - c3, 12) === 1) {
      pushK('退茹', `三传「${BRANCHES[c1]}${BRANCHES[c2]}${BRANCHES[c3]}」逆次退行。`);
    } else if (mod(c2 - c1, 12) === 2 && mod(c3 - c2, 12) === 2) {
      pushK('顺间传', `三传「${BRANCHES[c1]}${BRANCHES[c2]}${BRANCHES[c3]}」隔位顺进。`);
    } else if (mod(c1 - c2, 12) === 2 && mod(c2 - c3, 12) === 2) {
      pushK('逆间传', `三传「${BRANCHES[c1]}${BRANCHES[c2]}${BRANCHES[c3]}」隔位逆退。`);
    }
    if (MENG_SET.has(c1) && ZHONG_SET.has(c2) && !MENG_SET.has(c3) && !ZHONG_SET.has(c3)) {
      pushK('登三天', '初孟、中仲、末季逐级升阶。');
    }

    // 3. 五行全局
    if (scSet.size === 3) {
      if (scSet.has(11) && scSet.has(3) && scSet.has(7)) pushK('全局曲直', '三传亥卯未全合木局。');
      if (scSet.has(2) && scSet.has(6) && scSet.has(10)) pushK('全局炎上', '三传寅午戌全合火局。');
      if (scSet.has(5) && scSet.has(9) && scSet.has(1)) pushK('全局从革', '三传巳酉丑全合金局。');
      if (scSet.has(8) && scSet.has(0) && scSet.has(4)) pushK('全局润下', '三传申子辰全合水局。');
    }
    if ([c1, c2, c3].every((b) => BRANCH_ELEM[b] === 2)) {
      pushK('全局稼穑', `三传「${BRANCHES[c1]}${BRANCHES[c2]}${BRANCHES[c3]}」纯土局。`);
    }

    // 4. 经典名格：铸印 / 斫轮 / 轩盖 / 官爵 / 富贵 / 斩关 / 闭口 / 游子 / 励德 / 三奇 / 六仪
    if (scSet.has(5) && scSet.has(10) && scSet.has(3)) pushK('铸印', '三传巳（炉）戌（印）卯（模）齐备。');
    if (c1 === 3 && (earthUnder(3) === 8 || earthUnder(3) === 9)) pushK('斫轮', `太冲卯木临${BRANCHES[earthUnder(3)]}金发用。`);
    if (scSet.has(6) && scSet.has(3) && scSet.has(0)) pushK('轩盖', '胜光午、太冲卯、神后子入三传。');
    if ((c1 === 4 || c1 === 10) && (c1 === S1 || c1 === S3)) pushK('斩关', `魁罡「${BRANCHES[c1]}」临干支发用。`);

    const xunTail = mod(xunB + 9, 12);
    if (heavenOn(xunB) === xunTail) pushK('闭口', `旬尾「${BRANCHES[xunTail]}」加临旬首「${BRANCHES[xunB]}」。`);

    const xunQi = (xunB === 0 || xunB === 10) ? 1 : (xunB === 8 || xunB === 6) ? 0 : 11;
    if (scSet.has(xunQi)) pushK('三奇', `本旬旬奇「${BRANCHES[xunQi]}」入三传。`);
    if (scSet.has(xunB)) pushK('六仪', `当旬旬首六仪「${BRANCHES[xunB]}」入三传。`);

    const hasMaInSC = [shensha.yiMa, shensha.tianMa, shensha.dingMa].some((m) => scSet.has(m));
    if (hasMaInSC && !MENG_SET.has(c1) && !ZHONG_SET.has(c1) && MENG_SET.has(earthUnder(c1))) {
      pushK('游子', `四季神「${BRANCHES[c1]}」加四孟并带马星发用。`);
    }
    if (guiren.earthBranch === 3 || guiren.earthBranch === 9) {
      pushK('励德', `天乙贵人立于门户「${BRANCHES[guiren.earthBranch]}」宫。`);
    }
    if (guiren.earthBranch === 11) pushK('贵登天门', '天乙贵人临地盘亥宫。');
    else if (guiren.earthBranch === 4 || guiren.earthBranch === 10) pushK('贵人入狱', `天乙贵人临地盘「${BRANCHES[guiren.earthBranch]}」。`);

    const hasLuMaGui = (S1 === shensha.riLu || S3 === shensha.riLu || scSet.has(shensha.riLu))
      && (scSet.has(shensha.yiMa) || S1 === shensha.yiMa)
      && (sanChuan.some((t) => t.generalIdx === 0 || t.generalIdx === 5));
    if (hasLuMaGui) pushK('富贵', '课传禄马与龙贵齐会。');

    const hasGuanJue = sanChuan.some((t) => t.branch === pillars.year.branch || t.branch === pillars.month.branch)
      && sanChuan.some((t) => t.liuqin === '官鬼' && t.wangShuai.level >= 4 && GENERALS_JI_XIONG[t.generalIdx] === '吉');
    if (hasGuanJue) pushK('官爵', '岁建旺官乘吉将入三传。');

    // 5. 经典警凶课体：三交 / 乱首 / 赘婿 / 冲破 / 淫泆 / 芜淫 / 解离 / 孤寡 / 度厄 / 无禄 / 绝嗣 / 龙战 / 灾厄 / 天狱 / 天网 / 天寇 / 魄化 / 九丑
    if (ZHONG_SET.has(c1) && ZHONG_SET.has(earthUnder(c1)) && ZHONG_SET.has(S1)) {
      pushK('三交', '四仲加四仲阴私交错发用。');
    }
    // 乱首：支加干克干 或 干加支受支克
    if ((S1 === dayBranch && controls(BRANCH_ELEM[dayBranch], STEM_ELEM[dayStem]))
      || (S3 === jigong && controls(BRANCH_ELEM[dayBranch], STEM_ELEM[dayStem]))) {
      pushK('乱首', '日支干尊卑倒置且受克。');
    }
    // 赘婿：干加支被支克 或 支加干被干克
    if ((S3 === jigong && controls(BRANCH_ELEM[dayBranch], STEM_ELEM[dayStem]))
      || (S1 === dayBranch && controls(STEM_ELEM[dayStem], BRANCH_ELEM[dayBranch]))) {
      pushK('赘婿', '干支互加主客易位。');
    }
    if (mod(S1 - S3, 12) === 6 || mod(c1 - dayBranch, 12) === 6 || mod(c1 - jigong, 12) === 6) {
      pushK('冲破', '干支上神相冲或发用冲破日辰。');
    }
    if (((S1 === 3 || S1 === 9) && (S3 === 3 || S3 === 9))
      || (sanChuan[0].branch === shensha.taoHua && (sanChuan[0].generalIdx === 11 || sanChuan[0].generalIdx === 3))) {
      pushK('淫泆', '卯酉门户或桃花后合临用。');
    }
    if (controls(BRANCH_ELEM[S1], BRANCH_ELEM[S3]) && controls(BRANCH_ELEM[S3], BRANCH_ELEM[S1])) {
      pushK('芜淫', '干支上神彼此交克。');
    } else if (controls(BRANCH_ELEM[S1], BRANCH_ELEM[dayBranch]) && controls(BRANCH_ELEM[S3], STEM_ELEM[dayStem])) {
      pushK('芜淫', '干上克支、支上克干，宾主互相交克。');
    }
    if (controls(BRANCH_ELEM[S1], BRANCH_ELEM[S3]) && (XING_MAP[S1] === S3 || LIUHAI_MAP[S1] === S3 || mod(S1 - S3, 12) === 6)) {
      pushK('解离', '干支上神刑冲克害相离。');
    }
    if (scSet.has(shensha.guChen) && scSet.has(shensha.guaSu)) {
      pushK('孤寡', '孤辰与寡宿俱入三传。');
    } else if ((S1 === shensha.guChen || S3 === shensha.guaSu) && sanChuan.some((t) => t.branch === shensha.guChen || t.branch === shensha.guaSu)) {
      pushK('孤寡', '孤辰寡宿临干支并入传。');
    }
    const zeiCount = siKe.filter((k) => k.rel === 'zei').length;
    const keCount = siKe.filter((k) => k.rel === 'ke').length;
    if (keCount >= 3) {
      pushK('无禄', '四课三上克下，上压过重。');
      pushK('度厄', '四课三处相克，险关重重。');
    }
    if (zeiCount >= 3) {
      pushK('绝嗣', '四课三下贼上，内部耗损。');
      pushK('度厄', '四课三处贼克，内外交煎。');
    }
    if ((dayBranch === 3 || dayBranch === 9) && (c1 === 3 || c1 === 9)) {
      pushK('龙战', '卯酉日复见卯酉发用，门户争战。');
    }
    if (controls(BRANCH_ELEM[c1], BRANCH_ELEM[c2]) && controls(BRANCH_ELEM[c2], BRANCH_ELEM[c3]) && controls(BRANCH_ELEM[c3], STEM_ELEM[dayStem])) {
      pushK('灾厄', '三传递克归克日干。');
    }
    if (c1 === shensha.riMu && GENERALS_JI_XIONG[sanChuan[0].generalIdx] === '凶') {
      pushK('天狱', '日干墓神乘凶将发用。');
    }
    if ((S1 === 4 || S1 === 10) && controls(BRANCH_ELEM[S1], STEM_ELEM[dayStem])) {
      pushK('天网', '魁罡临干克身如网遮拦。');
    }
    if (sanChuan[0].generalIdx === 9 && (c1 === shensha.jieSha || controls(BRANCH_ELEM[c1], STEM_ELEM[dayStem]))) {
      pushK('天寇', '玄武劫煞克日发用。');
    }
    if (sanChuan[0].liuqin === '官鬼' && (c1 === shensha.siQi || sanChuan[0].generalIdx === 7) && sanChuan[0].wangShuai.level <= 2) {
      pushK('魄化', '日鬼乘白虎或死气临用。');
    }
    // 九丑：乙戊己辛壬日逢子午卯酉
    if ([1, 4, 5, 7, 8].includes(dayStem) && ZHONG_SET.has(dayBranch)) {
      pushK('九丑', `${pillars.day.text}日属九丑日辰。`);
    }

    // 6. 六阳 / 六阴 / 三光 / 三阳
    const allYang = (dayStem % 2 === 0) && (dayBranch % 2 === 0) && [c1, c2, c3].every((b) => b % 2 === 0);
    const allYin = (dayStem % 2 === 1) && (dayBranch % 2 === 1) && [c1, c2, c3].every((b) => b % 2 === 1);
    if (allYang) pushK('六阳', '日干支与三传纯属阳支。');
    if (allYin) pushK('六阴', '日干支与三传纯属阴支。');
    if (sanChuan[0].wangShuai.level >= 4 && GENERALS_JI_XIONG[sanChuan[0].generalIdx] === '吉' && !sanChuan[0].isKong && getWangShuai(pillars.month.branch, jigong).level >= 4) {
      pushK('三光', '日干与发用皆旺相且乘吉将不空。');
    }
    if (guiren.forward && allYang && sanChuan[0].wangShuai.level >= 4) {
      pushK('三阳', '贵人顺行且干支三传纯阳旺相。');
    }

    return hits;
  }

  // 《御定六壬直指》全 720 课「日辰课义直指总断」（日干支 × 干上神 + 支上神 + 三传气势）
  function buildZhizhiRichen(chart) {
    const { pillars, siKe, sanChuan, derivation, guiren, shensha } = chart;
    const ds = pillars.day.stem, db = pillars.day.branch;
    const dElem = STEM_ELEM[ds], bElem = BRANCH_ELEM[db];
    const S1 = siKe[0].top, S2 = siKe[1].top, S3 = siKe[2].top, S4 = siKe[3].top;
    const s1Elem = BRANCH_ELEM[S1], s3Elem = BRANCH_ELEM[S3];

    const ganWuqi = getWuQiRel(dElem, s1Elem);
    const zhiWuqi = getWuQiRel(bElem, s3Elem);
    const ganCS = getChangShengState(dElem, S1);
    const zhiCS = getChangShengState(bElem, S3);

    // 干支交互格局
    const interactions = [];
    if (generates(s1Elem, bElem) && generates(s3Elem, dElem)) interactions.push('干支交生（人宅彼此受益，大吉）');
    else if (controls(s1Elem, bElem) && controls(s3Elem, dElem)) interactions.push('干支交克（人宅互伤、宾主不睦）');
    if (generates(dElem, s1Elem) && generates(bElem, s3Elem)) interactions.push('人宅俱脱（双方皆耗费心神财力）');
    if (LIUHE_MAP[S1] === db && LIUHE_MAP[S3] === STEM_JIGONG[ds]) interactions.push('交车相合（彼此投契、合作成交极顺）');
    if (mod(S1 - S3, 12) === 6) interactions.push('干支上神相冲（宾主意见相左、易起变动）');
    if (XING_MAP[S1] === S3 || XING_MAP[S3] === S1) interactions.push('干支上神相刑（暗藏摩擦猜忌）');
    if (S1 === shensha.riMu && S3 === ELEM_MU[bElem]) interactions.push('干支乘墓（人宅皆昏迷迟缓，宜守静待破墓）');
    if (!interactions.length) interactions.push('干支上下平和无大交战，重点观发用旺衰与天将吉凶');

    // 三传气势与内外流向
    const [c1, c2, c3] = sanChuan.map((t) => t.branch);
    let flowDesc = '';
    if (derivation.isFuyin) flowDesc = '天地伏吟不动，气机内敛沉吟，利静守蓄势、忌强推硬闯。';
    else if (derivation.isFanyin) flowDesc = '天地返吟对冲，气机激荡反复，利速决旧事、忌求长稳。';
    else if (mod(c2 - c1, 12) === 1 && mod(c3 - c2, 12) === 1) flowDesc = '三传顺进连茹，步步推进、势头连绵向上。';
    else if (mod(c1 - c2, 12) === 1 && mod(c2 - c3, 12) === 1) flowDesc = '三传逆退连茹，节节收缩回退，宜收尾止损。';
    else if (mod(c2 - c1, 12) === 2 && mod(c3 - c2, 12) === 2) flowDesc = '三传顺间传，节奏跳跃明快，跨步推进。';
    else if (mod(c1 - c2, 12) === 2 && mod(c2 - c3, 12) === 2) flowDesc = '三传逆间传，步步回撤反复修正。';
    else if (c1 === c2 && c2 === c3) flowDesc = '三传独足归一点，筹码高度集中，宜专攻一事。';
    else if (sanChuan[0].liuqin === '父母' || generates(BRANCH_ELEM[c3], dElem)) flowDesc = '传气归生于日干，终局有扶持落脚之处。';
    else if (controls(BRANCH_ELEM[c3], dElem)) flowDesc = '末传归宿克制日干，后程须防压力或变数反噬。';
    else flowDesc = `三传由「${sanChuan[0].branchName}(${sanChuan[0].liuqin})」起，经「${sanChuan[1].branchName}(${sanChuan[1].liuqin})」转，归于「${sanChuan[2].branchName}(${sanChuan[2].liuqin})」，循序流转。`;

    // 判断发用来源（干上外事 vs 支上内事）
    const startOrigin = (c1 === S1 || c1 === S2)
      ? '发用起于干上外事门（我方主动 / 事从外来）'
      : (c1 === S3 || c1 === S4)
        ? '发用起于支上内事门（对方触发 / 事起内部环境）'
        : '发用取自天盘别神（须借外缘或暗中线索推动）';

    const dayYY = ds % 2 === 0 ? '阳日（宜主动明谋、主外动）' : '阴日（宜柔顺密察、主内静）';
    const title = `${pillars.day.text}日 · ${BRANCHES[S1]}加${STEMS[ds]}（${derivation.zongmen}·${derivation.subType.split('（')[0]}）`;
    const classical = `《御定六壬直指》体例总断：${pillars.day.text}属${ds % 2 === 0 ? '阳干' : '阴干'}，干上神${BRANCHES[S1]}（${YUEJIANG_NAMES[S1]}）临${STEMS[ds]}为「${ganWuqi.name}」，居日干十二长生「${ganCS.name}」位，乘${siKe[0].generalName}；支上神${BRANCHES[S3]}（${YUEJIANG_NAMES[S3]}）临${BRANCHES[db]}为「${zhiWuqi.name}」，居日支「${zhiCS.name}」位，乘${siKe[2].generalName}。${interactions.join('；')}。${startOrigin}，${guiren.dayNightLabel}${guiren.directionLabel}。`;
    const plain = `本课是【${pillars.day.text}日 · 干上${BRANCHES[S1]}乘${siKe[0].generalName}】，定宗为「${derivation.zongmen}」。你这边（日干）处「${ganWuqi.name}·${ganCS.name}」态——${ganWuqi.plain} 对方/环境（日支）处「${zhiWuqi.name}·${zhiCS.name}」态。整体节奏：${flowDesc}`;

    return {
      title,
      dayYY,
      ganStatus: `${BRANCHES[S1]}临${STEMS[ds]} · ${ganWuqi.name} · ${ganCS.name} · 乘${siKe[0].generalName}`,
      zhiStatus: `${BRANCHES[S3]}临${BRANCHES[db]} · ${zhiWuqi.name} · ${zhiCS.name} · 乘${siKe[2].generalName}`,
      interactions,
      startOrigin,
      flowDesc,
      classical,
      plain,
      source: '《四库全书·御定六壬直指》·《壬归·观四课之加临》'
    };
  }

  // 《凌福之·毕法赋》60 法智能命中雷达
  function detectBifafu(chart) {
    const hits = [];
    const add = (code, title, level, reason, note, plain) => {
      hits.push({ code, title, level, reason, note, plain, source: `《六壬大全·卷八·毕法赋》第${code}法` });
    };

    const { pillars, siKe, sanChuan, guiren, shensha, heavenOn, earthUnder, derivation, palaces } = chart;
    const ds = pillars.day.stem, db = pillars.day.branch;
    const dElem = STEM_ELEM[ds], bElem = BRANCH_ELEM[db];
    const jigong = STEM_JIGONG[ds];
    const S1 = siKe[0].top, S2 = siKe[1].top, S3 = siKe[2].top, S4 = siKe[3].top;
    const [c1, c2, c3] = sanChuan.map((t) => t.branch);
    const scSet = new Set([c1, c2, c3]);
    const skTops = [S1, S2, S3, S4];
    const skSet = new Set(skTops);
    const allTops = [...skTops, c1, c2, c3];
    const guirenTable = guiren.formula === 'jiayang' ? GUIREN_JIAYANG : GUIREN_DAQUAN;
    const dayGuiB = guirenTable[ds][0];
    const nightGuiB = guirenTable[ds][1];
    const xunB = pillars.day.xunBranch;

    // 1. 前后引从升迁吉
    if ((mod(c1 - jigong, 12) === 1 && mod(jigong - c3, 12) === 1) || (mod(c3 - jigong, 12) === 1 && mod(jigong - c1, 12) === 1)) {
      add(1, '前后引从升迁吉（引干）', 'good', `初传「${BRANCHES[c1]}」与末传「${BRANCHES[c3]}」前后夹拱日干寄宫「${BRANCHES[jigong]}」。`, '初末二传分居日干前后一位，如仪仗前引后从，主晋升迁职、大得提携。', '左右都有人簇拥抬轿，特别利升职竞聘、拿核心背书！');
    } else if ((mod(c1 - db, 12) === 1 && mod(db - c3, 12) === 1) || (mod(c3 - db, 12) === 1 && mod(db - c1, 12) === 1)) {
      add(1, '前后引从升迁吉（引支）', 'good', `初传「${BRANCHES[c1]}」与末传「${BRANCHES[c3]}」前后夹拱日支「${BRANCHES[db]}」。`, '引从日支，古注「引干宜进职，引支宜迁宅」，主搬迁修宅、扩张基地之喜。', '利搬家换大办公地、资产升级或扩大根据地。');
    }
    // 2. 首尾相见始终宜
    if (c1 === c3 || LIUHE_MAP[c1] === c3) {
      add(2, '首尾相见始终宜', c1 === c3 && derivation.isFanyin ? 'warn' : 'good', `初传「${BRANCHES[c1]}」与末传「${BRANCHES[c3]}」${c1 === c3 ? '同神重见' : '六合相见'}。`, '事有始有终、前后呼应；惟返吟无依见之主往来折返。', '事情能形成闭环、前后对得上号，善始善终。');
    }
    // 3. 帘幕贵人高甲第
    const otherGui = guiren.isDayGui ? nightGuiB : dayGuiB;
    if (S1 === otherGui || S3 === otherGui || c1 === otherGui) {
      add(3, '帘幕贵人高甲第', 'good', `${guiren.isDayGui ? '昼占见夜贵' : '夜占见昼贵'}「${BRANCHES[otherGui]}」临干支或发用。`, '昼占夜贵、夜占昼贵临干支发用名帘幕贵人，主科举考试、暗中贵助高中。', '幕后贵人替你说话！考证、面试、评优大加分。');
    }
    // 4. 催官使者赴官期
    if ((siKe[0].liuqin === '官鬼' && siKe[0].generalIdx === 7) || (sanChuan[0].liuqin === '官鬼' && sanChuan[0].generalIdx === 7)) {
      add(4, '催官使者赴官期', 'info', '日鬼乘白虎临干上或发用。', '白虎乘官鬼临干或发用为催官使者，占仕途主火速上任；常占则防急迫压力。', '催进度极猛！求职升迁是火速入职信号，常事则防硬性催办压力。');
    }
    // 5. 六阳数足须公用
    if (ds % 2 === 0 && db % 2 === 0 && [c1, c2, c3].every((b) => b % 2 === 0)) {
      add(5, '六阳数足须公用', 'info', '日干支与三传俱属阳神。', '纯阳之课光明公开，利公事公办、对外拓展，私密暗箱反不利。', '适合走正规公开大流程，光明正大推进最占便宜。');
    }
    // 6. 六阴相继尽昏迷
    if (ds % 2 === 1 && db % 2 === 1 && [c1, c2, c3].every((b) => b % 2 === 1)) {
      add(6, '六阴相继尽昏迷', 'warn', '日干支与三传俱属阴神。', '纯阴相继主暗昧隐匿、事有隐情或心神昏沉，须细查内幕。', '信息藏在水面下，别看表面就仓促签字，先摸清暗情。');
    }
    // 7. 旺禄临身徒妄作
    if (S1 === shensha.riLu) {
      add(7, '旺禄临身徒妄作', 'good', `日禄「${BRANCHES[shensha.riLu]}」直接加临日干之上。`, '日禄临身本主衣食丰足，古戒不可舍近求远妄动谋求，守旧自安。', '现成好饭碗就在手里，稳扎稳打变现就行，别瞎折腾跳坑。');
    }
    // 8. 权摄不正禄临支
    if (S3 === shensha.riLu && S1 !== shensha.riLu) {
      add(8, '权摄不正禄临支', 'warn', `日禄「${BRANCHES[shensha.riLu]}」临于日支（对方/环境）之上。`, '己身之禄反落支上，主帮人打工、代掌权柄或收益先落对方口袋。', '功劳或主动权容易偏向对方，提前谈好分成与权责归属。');
    }
    // 9. 避难逃生须弃旧
    if (siKe[0].liuqin === '官鬼' && sanChuan[2].liuqin === '子孙') {
      add(9, '避难逃生须弃旧', 'info', '干上见官鬼压身，而末传见子孙制鬼救应。', '当前旧境有鬼克身，末传子孙救护，宜果断弃旧图新、换环境脱困。', '旧路压力太大，末段有解法，换个新方案或新环境立刻解套。');
    }
    // 10. 朽木难雕别作为
    if (sanChuan[0].wangShuai.level <= 2 && getChangShengState(BRANCH_ELEM[c1], sanChuan[0].earthUnder).name.match(/死|绝|墓/)) {
      add(10, '朽木难雕别作为', 'risk', `初传「${BRANCHES[c1]}」既处月令${sanChuan[0].wangShuai.state}态，又坐地盘死绝墓乡。`, '发用气尽无力，纵费尽心力亦难扶起，不如早换思路别图他策。', '眼下这条老路已经没气了，别继续砸成本硬救，趁早换赛道。');
    }
    // 11. 众鬼虽彰全不畏
    const guiChuanCount = sanChuan.filter((t) => t.liuqin === '官鬼').length;
    if (guiChuanCount >= 2 && (sanChuan.some((t) => t.liuqin === '子孙') || sanChuan.filter((t) => t.liuqin === '官鬼').every((t) => t.isKong))) {
      add(11, '众鬼虽彰全不畏', 'good', `三传见 ${guiChuanCount} 重官鬼，但有子孙救神或鬼皆落空亡。`, '鬼虽多却受制或空亡，有惊无险，终能化险为夷。', '看着压力山大吓人，其实外强中干或自有解药，不用慌。');
    }
    // 14. 传财太旺反财亏
    if (sanChuan.every((t) => t.liuqin === '妻财')) {
      add(14, '传财太旺反财亏', 'warn', '初、中、末三传纯见妻财。', '财多身弱且克父母文书，反主贪多嚼不烂、因财累身或损耗。', '机会/项目太杂反而顾不过来，只挑利润最稳的一块赚。');
    }
    // 15. 脱上逢脱防虚诈
    if (siKe[0].liuqin === '子孙' && generates(BRANCH_ELEM[S1], GENERALS_ELEM[siKe[0].generalIdx])) {
      add(15, '脱上逢脱防虚诈', 'risk', `日干生干上「${BRANCHES[S1]}」，「${BRANCHES[S1]}」复生天将「${siKe[0].generalName}」。`, '《壬归》云：脱上逢脱多虚诈；主被人层层套利、操心耗财反落空。', '警惕连环消耗和被人画饼白嫖，别当冤大头！');
    }
    // 16. 空上乘空事莫追
    if (sanChuan.some((t) => t.isKong && t.generalIdx === 6) || (siKe[0].isKong && siKe[0].generalIdx === 6)) {
      add(16, '空上乘空事莫追', 'risk', '旬空之神复乘天将「天空」。', '双重落空，纯属水中捞月、画饼无实，不可追逐投入。', '纯纯画大饼的虚局，千万别追高投入，省下时间干正事。');
    }
    // 17/18. 进茹空亡 / 踏脚空亡
    if (mod(c2 - c1, 12) === 1 && mod(c3 - c2, 12) === 1 && sanChuan.some((t) => t.isKong)) {
      add(17, '进茹空亡宜退步', 'warn', '三传顺进连茹而内有旬空。', '前进之路遇空洞，硬往前冲容易踏空，宜退一步观望待出空。', '看似顺势扩张其实前方有空挡，放慢一步等条件坐实再进。');
    }
    if (mod(c1 - c2, 12) === 1 && mod(c2 - c3, 12) === 1 && sanChuan.some((t) => t.isKong)) {
      add(18, '踏脚空亡进用宜', 'info', '三传逆退连茹而内有旬空。', '退路逢空反逼人向前进取，宜迎难而上破局。', '后面没退路了，索性大胆往前冲反而能撞出出路。');
    }
    // 19/20. 胎财生气 / 胎财死气
    const taiBranch = mod(ELEM_CHANGSHENG[dElem] + 10, 12);
    if (getLiuqin(ds, taiBranch) === '妻财' && (scSet.has(taiBranch) || S1 === taiBranch || S3 === taiBranch)) {
      if (taiBranch === shensha.shengQi) {
        add(19, '胎财生气妻怀孕', 'good', `胎财「${BRANCHES[taiBranch]}」临生气入课传。`, '占孕主喜获麟儿，常占主新业务、新财源正在孕育萌发。', '新机会/新财源正孕育成型（占怀孕则是大喜信号）！');
      } else if (taiBranch === shensha.siQi) {
        add(20, '胎财死气损胎推', 'risk', `胎财「${BRANCHES[taiBranch]}」临死气入课传。`, '占孕须谨防保胎，常占主孵化中的项目易中途夭折。', '刚萌芽的计划活力不足，务必做好保护别轻易折腾。');
      }
    }
    // 21. 交车相合交关利
    if (LIUHE_MAP[S1] === db && LIUHE_MAP[S3] === jigong) {
      add(21, '交车相合交关利', 'good', `干上「${BRANCHES[S1]}」合日支「${BRANCHES[db]}」，支上「${BRANCHES[S3]}」合日干寄宫「${BRANCHES[jigong]}」。`, '干支交互六合，宾主两厢情愿，交易合作、求婚签约大吉！', '天作之合！双方需求完美互补，合作和交易极易一拍即合。');
    }
    // 22. 上下皆合两心齐
    if (LIUHE_MAP[S1] === jigong && LIUHE_MAP[S3] === db) {
      add(22, '上下皆合两心齐', 'good', `干上「${BRANCHES[S1]}」与干寄宫六合，支上「${BRANCHES[S3]}」与日支六合。`, '上下俱合，齐心协力，最宜团队共谋与长期稳固合作。', '上下一条心，默契度拉满，合作执行几乎无阻力。');
    }
    // 23/24. 彼求我事支传干 / 我求彼事干传支
    if ((c1 === S3 || c1 === S4) && (c3 === S1 || c3 === jigong)) {
      add(23, '彼求我事支传干', 'good', `发用起于支上「${BRANCHES[c1]}」，末传归于干上「${BRANCHES[c3]}」。`, '从对方（支）发端传归于我（干），主对方主动找上门求合作或送资源。', '主动权在你手里！是对方有求于你，从容谈条件即可。');
    }
    if ((c1 === S1 || c1 === S2) && (c3 === S3 || c3 === db)) {
      add(24, '我求彼事干传支', 'info', `发用起于干上「${BRANCHES[c1]}」，末传归于支上「${BRANCHES[c3]}」。`, '从我（干）发端传归于彼（支），主我方主动去求办、托人或让利。', '这事是你主动去推对方的，把对方最在乎的利益点摆在前面谈。');
    }
    // 25/26. 金日逢丁 / 水日逢丁
    if (dElem === 3 && scSet.has(shensha.dingMa)) {
      add(25, '金日逢丁凶祸动', 'risk', `金日（${pillars.day.text}）三传见旬丁「${BRANCHES[shensha.dingMa]}」。`, '丁火克金兼主摇动，主突发惊变、口舌变动或出行不测，须严守安全。', '突发变数冲击较大！重要决定慢半拍，留足风险预案。');
    }
    if (dElem === 4 && scSet.has(shensha.dingMa)) {
      add(26, '水日逢丁财动之', 'good', `水日（${pillars.day.text}）三传见旬丁「${BRANCHES[shensha.dingMa]}」。`, '水以火为财，丁马催动财源，主意外财喜、快单动中得财。', '动中生财！主动出击或趁变化窗口极易拿到一笔快钱。');
    }
    // 27/28. 传财化鬼 / 传鬼化财
    if (sanChuan[0].liuqin === '妻财' && sanChuan[2].liuqin === '官鬼') {
      add(27, '传财化鬼财休觅', 'risk', `初传妻财「${BRANCHES[c1]}」，末传化为官鬼「${BRANCHES[c3]}」。`, '先见财利、终招祸患压力，贪此财反惹是非官非。', '看着有钱赚实则后面藏着大坑，这笔钱别轻易伸手。');
    }
    if (sanChuan[0].liuqin === '官鬼' && sanChuan[2].liuqin === '妻财') {
      add(28, '传鬼化财钱险危', 'warn', `初传官鬼「${BRANCHES[c1]}」，末传化为妻财「${BRANCHES[c3]}」。`, '须历经压力险阻方见财利，虽有收益却带风险，务必合规风控。', '高风险里淘金，能赚到但前期压力大，一定要控住安全边际。');
    }
    // 31/32. 三传递生 / 三传互克
    if ((generates(BRANCH_ELEM[c1], BRANCH_ELEM[c2]) && generates(BRANCH_ELEM[c2], BRANCH_ELEM[c3]))
      || (generates(BRANCH_ELEM[c3], BRANCH_ELEM[c2]) && generates(BRANCH_ELEM[c2], BRANCH_ELEM[c1]))) {
      add(31, '三传递生人举荐', 'good', `三传「${BRANCHES[c1]}→${BRANCHES[c2]}→${BRANCHES[c3]}」五行连环相生。`, '顺生或倒生皆主有人层层引荐提携，委曲成就、贵人接力。', '有贵人一棒接一棒帮你抬上去，顺势借力极易成事！');
    }
    if ((controls(BRANCH_ELEM[c1], BRANCH_ELEM[c2]) && controls(BRANCH_ELEM[c2], BRANCH_ELEM[c3]))
      || (controls(BRANCH_ELEM[c3], BRANCH_ELEM[c2]) && controls(BRANCH_ELEM[c2], BRANCH_ELEM[c1]))) {
      add(32, '三传互克众人欺', 'risk', `三传「${BRANCHES[c1]}、${BRANCHES[c2]}、${BRANCHES[c3]}」递相克战。`, '上下倾轧、彼此拆台，主事多阻挠、团队内耗严重。', '各方互相卡脖子，别硬挤在中间受气，先理清权责再干。');
    }
    // 33. 有始无终难变易
    if (!sanChuan[0].isKong && sanChuan[2].isKong) {
      add(33, '有始无终难变易', 'warn', `初传「${BRANCHES[c1]}」实在，末传「${BRANCHES[c3]}」落旬空。`, '开局兴致勃勃，收尾落入空亡，主虎头蛇尾、后劲不足。', '前期热闹但后期容易烂尾，宜做短平快、见好就收及时落袋。');
    }
    // 34. 苦去甘来 / 乐里悲
    if (GENERALS_JI_XIONG[sanChuan[0].generalIdx] === '凶' && GENERALS_JI_XIONG[sanChuan[2].generalIdx] === '吉' && !sanChuan[2].isKong) {
      add(34, '苦去甘来（先难后易）', 'good', `初传乘凶将「${sanChuan[0].generalName}」，末传乘吉将「${sanChuan[2].generalName}」。`, '初凶末吉，如苦尽甘来，挺过开局波折终获圆满结果。', '前面确实磕绊难熬，千万别半途放弃，后面越来越顺！');
    } else if (GENERALS_JI_XIONG[sanChuan[0].generalIdx] === '吉' && GENERALS_JI_XIONG[sanChuan[2].generalIdx] === '凶') {
      add(34, '乐里悲（先易后难）', 'warn', `初传乘吉将「${sanChuan[0].generalName}」，末传乘凶将「${sanChuan[2].generalName}」。`, '初吉末凶，须防前期顺风大意而后期暗生变数。', '开局很顺别飘，把合同和后手风控提前扎紧，防后程翻车。');
    }
    // 35. 人宅受脱俱招盗
    if (generates(dElem, BRANCH_ELEM[S1]) && generates(bElem, BRANCH_ELEM[S3])) {
      add(35, '人宅受脱俱招盗', 'risk', `日干生干上「${BRANCHES[S1]}」，日支生支上「${BRANCHES[S3]}」，人宅俱泄气。`, '《壬归》云：彼此各被上人脱赚；主双方俱耗费精力财帛，严防漏财被骗。', '里外都在往外漏钱耗神，立刻收紧预算，别再做赔本赚吆喝的事。');
    }
    // 36. 干支皆败事倾颓
    const dBai = mod(ELEM_CHANGSHENG[dElem] + 1, 12);
    const bBai = mod(ELEM_CHANGSHENG[bElem] + 1, 12);
    if (S1 === dBai && S3 === bBai) {
      add(36, '干支皆败事倾颓', 'risk', `干上临日败「${BRANCHES[dBai]}」，支上临支败「${BRANCHES[bBai]}」。`, '人宅俱坐沐浴败地，主基础松动、谋事易败坏走样。', '根基不稳容易走形，暂停盲目扩张，先把内部漏洞补牢。');
    }
    // 37. 末助初兮三等论
    if (generates(BRANCH_ELEM[c3], BRANCH_ELEM[c1]) && c1 !== c3) {
      add(37, '末助初兮三等论', 'info', `末传「${BRANCHES[c3]}」回生初传「${BRANCHES[c1]}」。`, '末传生助发用，初吉则锦上添花、初凶则助纣为虐，须分初传吉凶而断。', '结果会反过来强化开局：开局好就越滚越大，开局糟就别再加码。');
    }
    // 38. 闭口卦体两般推
    const xunTail = mod(xunB + 9, 12);
    if (heavenOn(xunB) === xunTail) {
      add(38, '闭口卦体两般推', 'warn', `旬尾「${BRANCHES[xunTail]}」加临旬首「${BRANCHES[xunB]}」。`, '首尾相衔不见其口，主对方闭口难言、隐瞒实情、交易卡壳，捕盗反利追查。', '对方嘴很严不愿说透，别正面硬拷问，侧面打听更有效。');
    }
    // 39. 太阳照武宜擒贼
    const xuanPal = palaces.find((p) => p.generalIdx === 9);
    if (xuanPal && (xuanPal.heaven === chart.yuejiang || xuanPal.earth === chart.yuejiang)) {
      add(39, '太阳照武宜擒贼', 'good', `月将太阳「${BRANCHES[chart.yuejiang]}」照临玄武所在宫位。`, '太阳光照玄武暗神，小人奸计败露无所遁形，极利查账抓贼破案。', '暗箱里的猫腻马上要见光现形了，一查一个准！');
    }
    // 40. 后合占婚岂用媒
    const hasHou = allTops.some((b) => palaces[earthUnder(b)].generalIdx === 11);
    const hasHe = allTops.some((b) => palaces[earthUnder(b)].generalIdx === 3);
    if (hasHou && hasHe) {
      add(40, '后合占婚岂用媒', 'good', '天后与六合双吉将齐入四课三传。', '天后主女、六合主媒合，双见课传主感情水到渠成、合作自然撮合。', '缘分和合作默契度极高，不用刻意撮合就能自然走到一起。');
    }
    // 41. 富贵干支逢禄马
    if ((S1 === shensha.riLu || S3 === shensha.riLu) && (S1 === shensha.yiMa || S3 === shensha.yiMa || scSet.has(shensha.yiMa))) {
      add(41, '富贵干支逢禄马', 'good', '日禄与驿马并见于干支课传。', '禄为俸禄、马为升迁，禄马交驰主财官双美、晋升得利。', '升职和进财双引擎同时点火，抓住窗口大胆推进！');
    }
    // 42. 尊崇传内遇三奇
    const xunQi = (xunB === 0 || xunB === 10) ? 1 : (xunB === 8 || xunB === 6) ? 0 : 11;
    if (scSet.has(xunQi)) {
      add(42, '尊崇传内遇三奇', 'good', `本旬旬奇「${BRANCHES[xunQi]}」入三传。`, '三奇入传能化险为夷，主遇高人指点或奇谋解困。', '自带“外挂锦囊”，遇到难关常能灵光一闪找到奇招解围。');
    }
    // 43. 害贵讼直作曲断
    if (LIUHAI_MAP[guiren.heavenBranch] === guiren.earthBranch || XING_MAP[guiren.heavenBranch] === guiren.earthBranch) {
      add(43, '害贵讼直作曲断', 'warn', `天乙贵人乘「${guiren.heavenName}」临地盘「${guiren.earthName}」遭刑害。`, '贵人受刑害则心生怨怒或偏听偏信，纵然有理亦防吃亏，宜低调和解。', '即便你占理，也别在领导或裁判面前硬顶杠，放柔姿态更有利。');
    }
    // 44/45. 课传俱贵 / 昼夜贵加求两贵
    if (skSet.has(dayGuiB) && skSet.has(nightGuiB)) {
      add(45, '昼夜贵加求两贵', 'info', `昼贵「${BRANCHES[dayGuiB]}」与夜贵「${BRANCHES[nightGuiB]}」俱见四课。`, '两贵并见主须托两位贵人或双线协调，切忌多头请示反致无依。', '这事涉及两位关键拍板人，要做好双向沟通对齐，别厚此薄彼。');
    } else if (allTops.includes(dayGuiB) && allTops.includes(nightGuiB)) {
      add(44, '课传俱贵转无依', 'warn', `昼夜二贵「${BRANCHES[dayGuiB]}、${BRANCHES[nightGuiB]}」分见课传。`, '贵人过多反主互相推诿、没人真正拍板负责。', '看着大佬很多，实则容易互相踢皮球，必须明确唯一拍板人！');
    }
    // 46/48. 贵人蹉跌 / 贵人入狱
    if (guiren.earthBranch === 4 || guiren.earthBranch === 10) {
      add(48, '贵人入狱自刑伤', 'warn', `天乙贵人临地盘「${guiren.earthName}」（天罗地网）。`, '贵人自陷牢狱之象，自身难保无暇顾人，不宜此时托贵办事。', '你想找的大靠山自己正焦头烂额，换个时间或渠道去求更明智。');
    } else if (palaces[guiren.earthBranch].isKong) {
      add(46, '贵人蹉跌更栖惶', 'warn', `天乙贵人乘「${guiren.heavenName}」落入旬空。`, '贵人落空主承诺难兑现、虚有其表，求托易落空。', '对方嘴上答应得漂亮，但实际资源暂时没到位，别光靠他兜底。');
    }
    // 49. 互生俱生凡事益
    if ((generates(BRANCH_ELEM[S1], dElem) && generates(BRANCH_ELEM[S3], bElem))
      || (generates(BRANCH_ELEM[S1], bElem) && generates(BRANCH_ELEM[S3], dElem))) {
      add(49, '互生俱生凡事益', 'good', '干支上神俱生干支或彼此交生。', '人宅相生、内外皆得滋养，凡占合作、求财、婚姻皆主大吉多益。', '双赢局！你帮我、我帮你，越配合越顺畅，放手推进。');
    }
    // 50. 互旺皆旺坐谋宜
    if (getChangShengState(dElem, S1).name === '帝旺' && getChangShengState(bElem, S3).name === '帝旺') {
      add(50, '互旺皆旺坐谋宜', 'good', `干上「${BRANCHES[S1]}」为干旺、支上「${BRANCHES[S3]}」为支旺。`, '双方俱处帝旺盛势，宜坐而谋之、守稳推进，自有大成。', '两边实力都在线，沉住气稳扎稳打坐镇指挥就能赢。');
    }
    // 51. 干支乘墓各昏迷
    if (S1 === shensha.riMu && S3 === ELEM_MU[bElem]) {
      add(51, '干支乘墓各昏迷', 'risk', `干上坐干墓「${BRANCHES[S1]}」，支上坐支墓「${BRANCHES[S3]}」。`, '人宅皆覆墓盖，如处暗室糊涂蒙蔽，百事难伸须待破墓。', '两边都在迷雾里看不清状况，先别急着拍板，等信息明朗再说。');
    }
    // 52. 宾主不投刑在上
    if (XING_MAP[S1] === S3 || XING_MAP[S3] === S1 || XING_MAP[S1] === jigong || XING_MAP[S3] === db) {
      add(52, '宾主不投刑在上', 'warn', `干上「${BRANCHES[S1]}」与支上「${BRANCHES[S3]}」或下神存在三刑。`, '宾主气场不合、互相别扭猜忌，容易因沟通态度起冲突。', '彼此说话容易带刺呛着，谈正事前先给情绪降温、少翻旧账。');
    }
    // 56/57. 魁度天门 / 罡塞鬼户
    if ((heavenOn(11) === 4 || heavenOn(11) === 10) && (allTops.includes(4) || allTops.includes(10))) {
      add(56, '魁度天门关隔定', 'warn', `魁罡「${BRANCHES[heavenOn(11)]}」加临地盘亥宫（天门）且入课传。`, '天门被关隘遮拦，主阻隔不通、难见高层，宜闭关整顿。', '向上汇报或推进关键节点遇到硬门槛，先备齐材料等松口。');
    }
    if (heavenOn(2) === 4 && allTops.includes(4)) {
      add(57, '罡塞鬼户任谋为', 'good', '天罡辰土加临地盘寅宫（鬼户）且入课传。', '鬼户被正气堵住，百邪难侵、小人退散，放手正派谋为大吉。', '自带防小人结界，正经做事畅通无阻！');
    }
    // 58. 夹克不容须谨慎
    const c1E = sanChuan[0].earthUnder;
    if (controls(BRANCH_ELEM[c1E], BRANCH_ELEM[c1]) && controls(GENERALS_ELEM[sanChuan[0].generalIdx], BRANCH_ELEM[c1])) {
      add(58, '夹克不容须谨慎', 'risk', `初传「${BRANCHES[c1]}」上受天将「${sanChuan[0].generalName}」克、下受地盘「${BRANCHES[c1E]}」克。`, '《壬归》：上下夹克，凡事逼迫不由身己，吉不成吉、凶则大凶。', '两头受夹板气、施展不开，当下以保全自己为上策，切忌硬扛。');
    }
    // 60. 传见三马速奔波
    const hitMas = [
      scSet.has(shensha.yiMa) ? `驿马(${BRANCHES[shensha.yiMa]})` : null,
      scSet.has(shensha.tianMa) ? `天马(${BRANCHES[shensha.tianMa]})` : null,
      scSet.has(shensha.dingMa) ? `丁马(${BRANCHES[shensha.dingMa]})` : null
    ].filter(Boolean);
    if (hitMas.length >= 2) {
      add(60, '三马入传速奔波', 'info', `三传连见 ${hitMas.join('、')}。`, '马星叠加发传，主事情进展神速、远行出差或岗位环境骤变。', '快马加鞭的节奏！做好随时出差、快速响应和敏捷调整的准备。');
    }

    // 排序：risk/good/warn/info 按代码序稳定返回
    return hits;
  }

  // 《壬归》课经七门全息透视面板（先锋→值事→外事→内事→发端→移易→归宿 + 变体年命）
  function buildQimenAnalysis(chart) {
    const { pillars, siKe, sanChuan, yuejiang, zhanShi, palaces, heavenOn, earthUnder, mingNian } = chart;
    const ds = pillars.day.stem, db = pillars.day.branch;
    const dElem = STEM_ELEM[ds], bElem = BRANCH_ELEM[db];

    const zsTop = heavenOn(zhanShi);
    const zsPal = palaces[zhanShi];
    const yjEarth = earthUnder(yuejiang);
    const yjPal = palaces[yjEarth];
    const k1 = siKe[0], k2 = siKe[1], k3 = siKe[2], k4 = siKe[3];
    const [t1, t2, t3] = sanChuan;

    const ganWuqi = getWuQiRel(dElem, BRANCH_ELEM[k1.top]);
    const zhiWuqi = getWuQiRel(bElem, BRANCH_ELEM[k3.top]);

    const gates = [
      {
        idx: 1, name: '先锋门', sub: `正时 · ${BRANCHES[zhanShi]}时`,
        core: `正时${BRANCHES[zhanShi]}上见「${BRANCHES[zsTop]}（${YUEJIANG_NAMES[zsTop]}）」乘${zsPal.generalName} · ${zsPal.liuqin}`,
        plain: `事情露出的第一眼先兆与来意：正时落${zsPal.liuqin}（${zsPal.wangShuai.state}），乘${zsPal.generalName}${zsPal.isKong ? '且落旬空，先兆尚虚' : ''}，提示当下核心情绪与关注点聚焦在「${LIUQIN_FULL[zsPal.liuqin].plain.split('；')[0]}」。`
      },
      {
        idx: 2, name: '值事门', sub: `月将 · ${BRANCHES[yuejiang]}将（${YUEJIANG_NAMES[yuejiang]}）`,
        core: `太阳月将「${BRANCHES[yuejiang]}」临地盘${BRANCHES[yjEarth]}，乘${yjPal.generalName} · ${yjPal.liuqin}`,
        plain: `当令太阳光照的大气候：月将落${yjPal.liuqin}乘${yjPal.generalName}，决定整段时期的明面氛围与公开趋势（${YUEJIANG_FULL[yuejiang].plain.split('；')[0]}）。`
      },
      {
        idx: 3, name: '外事门', sub: `日干两课 · ${STEMS[ds]}（阳${k1.topName} / 阴${k2.topName}）`,
        core: `干阳${k1.topName}(${k1.generalShort}·${k1.liuqin}) → 干阴${k2.topName}(${k2.generalShort}·${k2.liuqin})`,
        plain: `代表我方、主动动作与外在状态：干上处「${ganWuqi.name}」（${ganWuqi.plain}）干阴「${k2.topName}乘${k2.generalName}」是你的后手与隐藏应对。`
      },
      {
        idx: 4, name: '内事门', sub: `日支两课 · ${BRANCHES[db]}（阳${k3.topName} / 阴${k4.topName}）`,
        core: `支阳${k3.topName}(${k3.generalShort}·${k3.liuqin}) → 支阴${k4.topName}(${k4.generalShort}·${k4.liuqin})`,
        plain: `代表对方、家宅、平台与客观环境：支上处「${zhiWuqi.name}」${k3.isKong ? '（支上落空，对方底气或现状偏虚）' : ''}，支阴「${k4.topName}乘${k4.generalName}」暴露对方深层真实打算。`
      },
      {
        idx: 5, name: '发端门', sub: `初传发用 · ${t1.branchName}（${t1.yuejiangName}）`,
        core: `${t1.liuqin} ${t1.isKong ? '○' : t1.dunGan}${t1.branchName} 乘${t1.generalName} [${t1.wangShuai.state}]`,
        plain: `祸福之始端与爆发点：${(t1.branch === k1.top || t1.branch === k2.top) ? '发自外事门（主动/外来引发）' : (t1.branch === k3.top || t1.branch === k4.top) ? '发自内事门（内部/对方引发）' : '发自别宫外缘'}。${t1.isKong ? '初传落空，开局尚在酝酿未坐实。' : `初传${t1.wangShuai.state}态乘${t1.generalName}，起势定调明确。`}`
      },
      {
        idx: 6, name: '移易门', sub: `中传过程 · ${t2.branchName}（${t2.yuejiangName}）`,
        core: `${t2.liuqin} ${t2.isKong ? '○' : t2.dunGan}${t2.branchName} 乘${t2.generalName} [${t2.wangShuai.state}]`,
        plain: `中程流转与关键变数：${t2.isKong ? '【断桥】中传落空，过程易出现短暂停顿、衔接中断或临时换轨。' : (LIUHAI_MAP[t2.branch] === STEM_JIGONG[ds] ? '【折腰】中传害干，中途防人际磨擦阻滞。' : `中程经「${t2.liuqin}·${t2.generalName}」过渡，承前启后。`)}`
      },
      {
        idx: 7, name: '归宿门', sub: `末传终局 · ${t3.branchName}（${t3.yuejiangName}）`,
        core: `${t3.liuqin} ${t3.isKong ? '○' : t3.dunGan}${t3.branchName} 乘${t3.generalName} [${t3.wangShuai.state}]`,
        plain: `最终结果与归计：${t3.isKong ? '【传入空亡】末传落空，后劲减弱、吉凶至终皆难完全坐实，宜见好就收。' : (generates(BRANCH_ELEM[t3.branch], dElem) ? '末传归生于我，结局有兜底收成。' : controls(BRANCH_ELEM[t3.branch], dElem) ? '末传官鬼克身，终局仍存考核或压力须提前化解。' : `最终落在「${t3.liuqin}·${t3.generalName}」（${t3.wangShuai.state}）收官。`)}`
      }
    ];

    if (mingNian) {
      gates.push({
        idx: 8, name: '变体门', sub: `本命${mingNian.benming.text} · 行年${mingNian.xingnian.text}`,
        core: `命上${mingNian.benming.topName}(${mingNian.benming.generalShort}) ｜ 年上${mingNian.xingnian.topName}(${mingNian.xingnian.generalShort})`,
        plain: `《壬归》云「课传吉凶因年命而变易」：本命上神「${mingNian.benming.topName}（${mingNian.benming.liuqin}）」看个人底气，行年上神「${mingNian.xingnian.topName}（${mingNian.xingnian.liuqin}）」看今年流年感应；若能生助或制伏末传凶神，可扭转乾坤。`
      });
    }

    // 主客胜负与气机总评
    let hostScore = 0, guestScore = 0;
    if (k1.wangShuai.level >= 4) hostScore += 2;
    if (k3.wangShuai.level >= 4) guestScore += 2;
    if (GENERALS_JI_XIONG[k1.generalIdx] === '吉' && !k1.isKong) hostScore += 2;
    if (GENERALS_JI_XIONG[k3.generalIdx] === '吉' && !k3.isKong) guestScore += 2;
    if (generates(BRANCH_ELEM[k1.top], dElem) || controls(dElem, BRANCH_ELEM[k1.top])) hostScore += 1;
    if (generates(BRANCH_ELEM[k3.top], bElem) || controls(bElem, BRANCH_ELEM[k3.top])) guestScore += 1;
    if (controls(BRANCH_ELEM[k1.top], bElem)) hostScore += 1;
    if (controls(BRANCH_ELEM[k3.top], dElem)) guestScore += 1;

    const balanceVerdict = hostScore > guestScore + 1
      ? '【主胜于客】我方（外事门）气势与筹码更占上风，利主动定调、掌握谈判节奏。'
      : guestScore > hostScore + 1
        ? '【客强于主】对方/环境（内事门）势头更硬，宜顺势借力、以柔克刚，忌正面硬刚。'
        : '【主客势均】双方力量相当、有商有量，成败关键全看三传走势与细节落点。';

    return {
      gates,
      balanceVerdict,
      source: '《壬归·卷一提纲例约》·《大六壬详解·七门断课法》'
    };
  }

  // 事件等级 × 时间长短与应期断诀引擎（融合《大全》《直指》《林烽·大六壬应期断诀窍》）
  function buildYingqiAnalysis(chart) {
    const { derivation, sanChuan, siKe, pillars, shensha, zhanShi } = chart;
    const [t1, t2, t3] = sanChuan;
    const c1 = t1.branch, c2 = t2.branch, c3 = t3.branch;
    const scSet = new Set([c1, c2, c3]);

    // 1. 快慢定级打分（正数越快，负数越慢）
    let speedScore = 0;
    const speedReasons = [];

    if (derivation.isFanyin) { speedScore += 4; speedReasons.push('返吟课天地对冲（极快且反复）'); }
    else if (derivation.isFuyin) { speedScore -= 4; speedReasons.push('伏吟课天地不动（极慢、久困迟滞）'); }

    if (MENG_SET.has(c1)) { speedScore += 2; speedReasons.push(`初传「${t1.branchName}」属四孟生发神（主快、新动）`); }
    else if (ZHONG_SET.has(c1)) { speedScore += 0; speedReasons.push(`初传「${t1.branchName}」属四仲门户神（中速、半途交接）`); }
    else { speedScore -= 2; speedReasons.push(`初传「${t1.branchName}」属四季墓神（主慢、拖延旧事）`); }

    if (c1 === zhanShi) { speedScore += 2; speedReasons.push('正时发用（事在当下、立见端倪）'); }

    const maHits = [];
    if (c1 === shensha.yiMa || c1 === shensha.tianMa || c1 === shensha.dingMa) {
      speedScore += 2;
      maHits.push('初传坐马星（催速极快）');
    } else if ([shensha.yiMa, shensha.tianMa, shensha.dingMa].some((m) => scSet.has(m))) {
      speedScore += 1;
      maHits.push('中末见马星（中途提速变动）');
    }
    if (maHits.length) speedReasons.push(maHits.join('、'));

    if ((mod(c2 - c1, 12) === 1 && mod(c3 - c2, 12) === 1) || (mod(c1 - c2, 12) === 1 && mod(c2 - c3, 12) === 1)) {
      speedScore += 1;
      speedReasons.push('连茹传气势连贯（节奏推进较快）');
    }
    if (['涉害', '昴星', '别责', '八专'].includes(derivation.zongmen)) {
      speedScore -= 1;
      speedReasons.push(`${derivation.zongmen}课过程曲折（需多轮沟通酝酿）`);
    }
    if (t1.generalIdx === 4 || t1.generalIdx === 11) {
      speedScore -= 1;
      speedReasons.push(`初传乘${t1.generalName}（带迟缓拉锯特性）`);
    } else if (t1.generalIdx === 7 || t1.generalIdx === 2) {
      speedScore += 1;
      speedReasons.push(`初传乘${t1.generalName}（节奏急迫、消息/动作快）`);
    }
    if (t1.isKong) {
      speedScore -= 1;
      speedReasons.push('初传旬空（需先等出空填实方显）');
    }

    let speedLevel, speedTone, horizonHint;
    if (speedScore >= 4) {
      speedLevel = '极快 · 突发速变级';
      speedTone = 'c-red';
      horizonHint = '近事多在当下～数日内出动静；远事亦会提前爆发并易反复。';
    } else if (speedScore >= 2) {
      speedLevel = '较快 · 速动推进级';
      speedTone = 'c-green';
      horizonHint = '近事看本日～本旬（3~10天），中长事看当月～近一季起势。';
    } else if (speedScore >= -1) {
      speedLevel = '中速 · 阶段转折级';
      speedTone = 'c-blue';
      horizonHint = '按正常节点推进：近事本旬～本月，大项目看跨月或节气转换点。';
    } else if (speedScore >= -3) {
      speedLevel = '较慢 · 拖延旧事级';
      speedTone = 'c-amber';
      horizonHint = '容易拉长战线或卡流程：近事常拖跨旬，大事须留出 1~3 个月缓冲期。';
    } else {
      speedLevel = '极慢 · 久困静守级';
      speedTone = 'c-purple';
      horizonHint = '格局高度冻结停滞，非外力冲破难速动，宜以月/季计耐心蓄势。';
    }

    // 2. 三传时间分段刻度
    const timeline = [
      {
        stage: '初传 · 发端（近期/眼下起因）',
        branch: t1.branchName, earth: t1.earthUnderName, general: t1.generalName,
        liuqin: t1.liuqin, state: t1.wangShuai.state, isKong: t1.isKong,
        note: `眼下启动点：对应「${t1.branchName}」或地盘「${t1.earthUnderName}」之日/时/月；${t1.isKong ? '目前落空未坐实，先酝酿后兑现' : `乘${t1.generalName}直接显象`}。`
      },
      {
        stage: '中传 · 移易（中程/关键变数）',
        branch: t2.branchName, earth: t2.earthUnderName, general: t2.generalName,
        liuqin: t2.liuqin, state: t2.wangShuai.state, isKong: t2.isKong,
        note: `中段转折点：对应「${t2.branchName}」或「${t2.earthUnderName}」节点；${t2.isKong ? '中传空亡（断桥），中段有短暂停顿或换挡期' : `借${t2.generalName}推进演进`}。`
      },
      {
        stage: '末传 · 归宿（远期/最终落锤）',
        branch: t3.branchName, earth: t3.earthUnderName, general: t3.generalName,
        liuqin: t3.liuqin, state: t3.wangShuai.state, isKong: t3.isKong,
        note: `最终结案点：吉事看末传「${t3.branchName}」六合「${BRANCHES[LIUHE_MAP[c3]]}」成期，凶事看六冲「${BRANCHES[mod(c3 + 6, 12)]}」散期${t3.isKong ? '（末传空亡，终局易留尾巴）' : ''}。`
      }
    ];

    // 3. 具体应期算法自动扫描
    const triggers = [];
    // A. 四建发用应期
    if (c1 === pillars.year.branch) triggers.push({ tag: '太岁发用', window: '本年之内', desc: `初传「${t1.branchName}」即太岁，事关全年大局，多在年内分晓。` });
    if (c1 === pillars.month.branch) triggers.push({ tag: '月建发用', window: '本月之内', desc: `初传「${t1.branchName}」即月建，事态紧迫，多在本月内见结果。` });
    if (c1 === pillars.day.branch || c1 === STEM_JIGONG[pillars.day.stem]) triggers.push({ tag: '日辰发用', window: '即日～近1-2日', desc: `初传「${t1.branchName}」即本日干寄或日支，近事多在当天或次日显露。` });
    if (c1 === pillars.day.xunBranch) triggers.push({ tag: '旬首发用', window: '本旬（10日内）', desc: `初传「${t1.branchName}」为当旬旬首，多在本旬内落地。` });
    if (c1 === zhanShi) triggers.push({ tag: '正时发用', window: '当下/数小时内', desc: `初传即占时「${t1.branchName}」，事在眼前当下即应。` });

    // B. 空亡待出空（填实 / 冲空）
    const kongChuan = sanChuan.filter((t) => t.isKong);
    if (kongChuan.length) {
      const kList = kongChuan.map((t) => `${t.label.slice(0, 2)}「${t.branchName}」(填实${t.branchName}/冲空${BRANCHES[mod(t.branch + 6, 12)]})`).join('、');
      triggers.push({
        tag: '空亡出空期',
        window: kongChuan.map((t) => `${t.branchName}/${BRANCHES[mod(t.branch + 6, 12)]}`).join('、') + '日时或出旬',
        desc: `${kList}落旬空，依《应期断诀》「空待出旬填实与冲空」，需待出本旬或逢对应填实/冲实日时方真兑现。`
      });
    }

    // C. 三合虚一待用 / 三合待破
    const triads = [[8, 0, 4, '申子辰水局'], [2, 6, 10, '寅午戌火局'], [5, 9, 1, '巳酉丑金局'], [11, 3, 7, '亥卯未木局']];
    for (const [a, b, c, tName] of triads) {
      const inSC = [a, b, c].filter((x) => scSet.has(x));
      if (inSC.length === 3) {
        triggers.push({
          tag: '三合局待破',
          window: `${BRANCHES[mod(c1 + 6, 12)]} / ${BRANCHES[mod(c3 + 6, 12)]} 冲破之时`,
          desc: `三传成全「${tName}」，合住不动，按《应期断诀》「合待冲」，占解脱变局看冲破合局之日/月，占成事看墓库「${BRANCHES[c]}」收官。`
        });
      } else if (inSC.length === 2) {
        const missing = [a, b, c].find((x) => !scSet.has(x));
        triggers.push({
          tag: '三合虚一待用',
          window: `${BRANCHES[missing]}年 / ${BRANCHES[missing]}月 / ${BRANCHES[missing]}日时`,
          desc: `三传已备「${inSC.map((x) => BRANCHES[x]).join('、')}」，唯缺一字「${BRANCHES[missing]}」即成${tName}！补齐「${BRANCHES[missing]}」之时是最经典核心应期。`
        });
      }
    }

    // D. 伏吟待冲 / 返吟待合
    if (derivation.isFuyin) {
      triggers.push({
        tag: '伏吟静待冲',
        window: `${BRANCHES[mod(c1 + 6, 12)]} / ${BRANCHES[mod(pillars.day.branch + 6, 12)]} 冲日/冲月`,
        desc: `伏吟主静滞不动，必待六冲之力冲开发用「${t1.branchName}」（逢${BRANCHES[mod(c1 + 6, 12)]}）方能破冰启动。`
      });
    } else if (derivation.isFanyin) {
      triggers.push({
        tag: '返吟动待合',
        window: `${BRANCHES[LIUHE_MAP[c1]]} / ${BRANCHES[LIUHE_MAP[c3]]} 合日/合月`,
        desc: `返吟冲动不止，必待六合之力合住动神（逢${BRANCHES[LIUHE_MAP[c1]]}或${BRANCHES[LIUHE_MAP[c3]]}）事态才真正落停。`
      });
    }

    // E. 墓待破 & 阳绝阴墓结绝神
    if (siKe[0].top === shensha.riMu || scSet.has(shensha.riMu)) {
      const poMu = BRANCHES[mod(shensha.riMu + 6, 12)];
      triggers.push({
        tag: '日墓待冲破',
        window: `${poMu}日 / ${poMu}月`,
        desc: `日干墓神「${BRANCHES[shensha.riMu]}」入课传蒙蔽，须待六冲「${poMu}」冲开墓库方见光明突破。`
      });
    }
    const jueBranch = mod(ELEM_CHANGSHENG[BRANCH_ELEM[c1]] + 9, 12);
    const muBranch = ELEM_MU[BRANCH_ELEM[c1]];
    triggers.push({
      tag: '发用结绝/收尾期',
      window: c1 % 2 === 0 ? `${BRANCHES[jueBranch]}（阳用绝地）` : `${BRANCHES[muBranch]}（阴用墓地）`,
      desc: `古诀「用起阳神取绝日，用起阴神取墓日」：若占某事何时彻底结束/了断，重点盯「${c1 % 2 === 0 ? BRANCHES[jueBranch] : BRANCHES[muBranch]}」节点。`
    });

    // F. 三马催动
    const maBranches = [];
    if (scSet.has(shensha.yiMa)) maBranches.push(`驿马${BRANCHES[shensha.yiMa]}`);
    if (scSet.has(shensha.tianMa)) maBranches.push(`天马${BRANCHES[shensha.tianMa]}`);
    if (scSet.has(shensha.dingMa)) maBranches.push(`丁马${BRANCHES[shensha.dingMa]}`);
    if (maBranches.length) {
      triggers.push({
        tag: '马星催动期',
        window: maBranches.join(' / '),
        desc: `三传见${maBranches.join('、')}，逢对应马星地支或冲马之日时，主出行、消息或关键变动立刻触发。`
      });
    }

    return {
      speedLevel,
      speedTone,
      speedScore,
      horizonHint,
      speedReasons,
      timeline,
      triggers,
      source: '《御定六壬直指》·《六壬大全》·《大六壬应期断诀窍》（林烽）'
    };
  }

  // 6 大高频场景看事取类神速查（点选即高亮天地盘落宫 + 针对性导读）
  const SCENARIOS_6 = [
    {
      key: 'wealth', name: '求财生意', icon: '💰',
      classGods: '青龙 · 妻财 · 日禄',
      rule: '《壬归·占例一求财》：求财先看青龙（钱财类将）、日干之妻财（制气）及日禄；喜旺相不空、生合日干，忌天空玄武克耗或兄弟劫财。'
    },
    {
      key: 'career', name: '工作升迁', icon: '🏛️',
      classGods: '官鬼 · 青龙 · 太常 · 皇书 · 驿马',
      rule: '《御定六壬直指·官禄》：求官升迁看旺相官鬼（权柄）、青龙（升迁）、太常（印绶证照）、皇书（批文）及驿马（调任）；忌贵人入狱空亡。'
    },
    {
      key: 'contract', name: '合同文书', icon: '📜',
      classGods: '朱雀 · 父母 · 功曹(寅) · 胜光(午)',
      rule: '《六壬大全·文书》：签约考试看朱雀（文书音信）、父母爻（印信合同）与功曹寅/胜光午；喜旺相生干不落空，忌天空画饼或闭口卡滞。'
    },
    {
      key: 'love', name: '感情婚姻', icon: '💞',
      classGods: '天后 · 六合 · 青龙 · 干支上神',
      rule: '《壬归·婚姻》：男看妻财与天后，女看官星与青龙，共通看六合（媒合）与干支上神生合刑冲；大喜交车相合、后合齐见，忌芜淫解离冲破。'
    },
    {
      key: 'lawsuit', name: '官非诉讼', icon: '⚖️',
      classGods: '勾陈 · 白虎 · 官鬼 · 天罡(辰)',
      rule: '《御定六壬直指·词讼》：诉讼看勾陈（官司牵连）、白虎（威权刑罚）、官鬼与天罡辰；干上旺而克支上则我占优，见子孙冲克官鬼或贵人顺行则易解。'
    },
    {
      key: 'lost', name: '失物行人', icon: '🧭',
      classGods: '玄武 · 驿马 · 丁马 · 发用初传',
      rule: '《壬归·失脱行人》：寻失物首看玄武所乘神将方位（受克入墓则易寻，乘旺入水难寻）；占行人看驿马/丁马/发用，入干支或合日主速归。'
    }
  ];

  function evaluateScenario(chart, key) {
    const sc = SCENARIOS_6.find((x) => x.key === key) || SCENARIOS_6[0];
    const matchedPalaces = new Set(); // earth indices 0..11
    const findings = [];
    const { palaces, shensha, sanChuan, siKe } = chart;

    const matchBy = (pred, labelFn) => {
      palaces.forEach((p) => {
        if (pred(p)) {
          matchedPalaces.add(p.earth);
          findings.push(labelFn(p));
        }
      });
    };

    if (key === 'wealth') {
      matchBy((p) => p.generalIdx === 5, (p) => `青龙乘「${p.heavenName}」临地${p.earthName}（${p.liuqin}·${p.wangShuai.state}${p.isKong ? '·旬空' : ''}）`);
      matchBy((p) => p.liuqin === '妻财' && (sanChuan.some((t) => t.branch === p.heaven) || siKe.some((k) => k.top === p.heaven)), (p) => `课传妻财「${p.heavenName}」乘${p.generalName}临地${p.earthName}（${p.wangShuai.state}${p.isKong ? '·空' : ''}）`);
      matchBy((p) => p.heaven === shensha.riLu, (p) => `日禄「${p.heavenName}」乘${p.generalName}临地${p.earthName}（${p.wangShuai.state}）`);
    } else if (key === 'career') {
      matchBy((p) => p.generalIdx === 0 || p.generalIdx === 5 || p.generalIdx === 8, (p) => `${p.generalName}乘「${p.heavenName}」临地${p.earthName}（${p.liuqin}·${p.wangShuai.state}${p.isKong ? '·空' : ''}）`);
      matchBy((p) => p.heaven === shensha.huangShu, (p) => `皇书「${p.heavenName}」乘${p.generalName}临地${p.earthName}`);
      matchBy((p) => p.liuqin === '官鬼' && sanChuan.some((t) => t.branch === p.heaven), (p) => `传中官鬼「${p.heavenName}」乘${p.generalName}（${p.wangShuai.state}）`);
    } else if (key === 'contract') {
      matchBy((p) => p.generalIdx === 2, (p) => `朱雀乘「${p.heavenName}」临地${p.earthName}（${p.liuqin}·${p.wangShuai.state}${p.isKong ? '·空' : ''}）`);
      matchBy((p) => p.heaven === 2 || p.heaven === 6, (p) => `${p.yuejiangName}「${p.heavenName}」乘${p.generalName}临地${p.earthName}（${p.liuqin}）`);
      matchBy((p) => p.liuqin === '父母' && sanChuan.some((t) => t.branch === p.heaven), (p) => `传中父母印信「${p.heavenName}」乘${p.generalName}`);
    } else if (key === 'love') {
      matchBy((p) => p.generalIdx === 11 || p.generalIdx === 3 || p.generalIdx === 5, (p) => `${p.generalName}乘「${p.heavenName}」临地${p.earthName}（${p.liuqin}·${p.wangShuai.state}${p.isKong ? '·空' : ''}）`);
      matchedPalaces.add(chart.earthUnder(siKe[0].top));
      matchedPalaces.add(chart.earthUnder(siKe[2].top));
    } else if (key === 'lawsuit') {
      matchBy((p) => p.generalIdx === 4 || p.generalIdx === 7, (p) => `${p.generalName}乘「${p.heavenName}」临地${p.earthName}（${p.liuqin}·${p.wangShuai.state}）`);
      matchBy((p) => p.heaven === 4, (p) => `天罡辰乘${p.generalName}临地${p.earthName}`);
    } else if (key === 'lost') {
      matchBy((p) => p.generalIdx === 9, (p) => `玄武乘「${p.heavenName}」临地${p.earthName}（方位：${EARTH_PALACE_FULL[p.earth].dir}·${p.wangShuai.state}）`);
      matchBy((p) => p.heaven === shensha.yiMa || p.heaven === shensha.dingMa, (p) => `马星「${p.heavenName}」乘${p.generalName}临地${p.earthName}（方位：${EARTH_PALACE_FULL[p.earth].dir}）`);
      matchedPalaces.add(sanChuan[0].earthUnder);
    }

    return {
      ...sc,
      palaces: Array.from(matchedPalaces),
      findings: findings.slice(0, 6)
    };
  }

  // 全盘任意零件独立点按深度下钻（天将144 / 月将天地加临144 / 地盘宫 / 十天干 / 六亲 / 32神煞）
  function explainChip(chart, chip) {
    if (!chip || !chart) return null;
    const { type } = chip;
    if (type === 'general') {
      const gIdx = mod(Number(chip.genIdx), 12);
      const eIdx = chip.earth != null ? mod(Number(chip.earth), 12) : chart.palaces.findIndex((p) => p.generalIdx === gIdx);
      const pal = chart.palaces[eIdx >= 0 ? eIdx : 0];
      const gFull = GENERALS_FULL[gIdx];
      const gp144 = GENERAL_PALACE_144[gIdx][pal.earth];
      const isForward = chart.guiren.forward;
      return {
        type: 'general',
        eyebrow: `天将全百科 × 144 落宫专断 · ${isForward ? '当前昼顺行' : '当前夜逆行'}`,
        title: `${gFull.name}（${gFull.short}）临地盘${pal.earthName}宫 · 【${gp144.tag}】`,
        badge: gFull.nature,
        badgeTone: GENERALS_JI_XIONG[gIdx] === '吉' ? 'c-green' : 'c-red',
        summary: gp144.plain,
        classical: `${gp144.classical}\n${gFull.classical}`,
        source: '《御定六壬直指·天将论》·《六壬大全·天将总论》',
        meta: [
          { k: '本家五行', v: `${gFull.home} · 属${gFull.elem}` },
          { k: '当前顺逆治事', v: isForward ? gFull.dayGood : gFull.nightWarn },
          { k: '昼顺 vs 夜逆对照', v: `${gFull.dayGood} ｜ ${gFull.nightWarn}` },
          { k: '所乘月将/状态', v: `${pal.heavenName}（${pal.yuejiangName}）· ${pal.liuqin} · 月令${pal.wangShuai.state}${pal.isKong ? ' · 旬空' : ''}` }
        ],
        dims: gFull.dims,
        focusEarth: pal.earth
      };
    }
    if (type === 'branch') {
      const hIdx = mod(Number(chip.heaven), 12);
      const eIdx = chip.earth != null ? mod(Number(chip.earth), 12) : chart.earthUnder(hIdx);
      const yFull = YUEJIANG_FULL[hIdx];
      const jl144 = JIALIN_144[hIdx][eIdx];
      const pal = chart.palaces[eIdx];
      return {
        type: 'branch',
        eyebrow: '十二月将全百科 × 144 天地加临《指掌赋》',
        title: `${yFull.branch}（${yFull.name}）加临地盘${BRANCHES[eIdx]} · 【${jl144.tag}】`,
        badge: `${yFull.elem}行 · ${pal.wangShuai.state}`,
        badgeTone: pal.wangShuai.level >= 4 ? 'c-green' : pal.wangShuai.level <= 2 ? 'c-red' : 'c-blue',
        summary: jl144.plain,
        classical: `《六壬大全·指掌赋》/《直指》：${jl144.classical}`,
        source: '《六壬大全·指掌赋》·《御定六壬直指·十二神将论》',
        meta: [
          { k: '天文分野', v: yFull.star },
          { k: '神将本性', v: `${yFull.nature} — ${yFull.plain}` },
          { k: '人体/职业', v: `人体：${yFull.body} ｜ 职业：${yFull.career}` },
          { k: '物品/地理', v: `物品：${yFull.items} ｜ 地理：${yFull.geo}` }
        ],
        focusEarth: eIdx
      };
    }
    if (type === 'earth') {
      const eIdx = mod(Number(chip.earth), 12);
      const eFull = EARTH_PALACE_FULL[eIdx];
      const pal = chart.palaces[eIdx];
      const jl144 = JIALIN_144[pal.heaven][eIdx];
      const hosted = EARTH_HOSTED_STEMS[eIdx].map((s) => `${STEMS[s]}(${STEMS_FULL[s].elem})`).join('、') || '无（四正神不寄天干）';
      return {
        type: 'earth',
        eyebrow: '地盘宫位坐标与寄宫法则',
        title: `地盘${eFull.branch}宫 · ${eFull.dir} · ${eFull.type}`,
        badge: `上临 ${pal.heavenName}/${pal.generalShort}`,
        badgeTone: 'c-blue',
        summary: `${eFull.plain} 本盘上方加临「${pal.heavenName}（${pal.yuejiangName}）」乘${pal.generalName}：${jl144.plain}`,
        classical: `《御定六壬直指》：地盘为静、为宅、为时间坐标；「${jl144.tag}」— ${jl144.classical}`,
        source: '《御定六壬直指·地盘方位》·《大六壬应期断诀窍》',
        meta: [
          { k: '本宫寄干', v: hosted },
          { k: '应期时间坐标', v: eFull.timeCoord },
          { k: '天盘加临', v: `${pal.heavenName}加${eFull.branch}（${jl144.tag}）· 天将${pal.generalName}` }
        ],
        focusEarth: eIdx
      };
    }
    if (type === 'stem') {
      if (chip.isKong || chip.stemText === '空' || chip.stemText === '○') {
        const pDay = chart.pillars.day;
        return {
          type: 'stem',
          eyebrow: '旬空与四大空亡百科',
          title: `旬空（${pDay.xunHead}旬 · 空${pDay.kongText}）`,
          badge: '待出空填实',
          badgeTone: 'c-red',
          summary: SHENSHA_META.xunKong.plain + ` 本日四大空亡：${chart.calendar.sidaKong}。`,
          classical: `${SHENSHA_META.xunKong.classical}\n${SHENSHA_META.sidaKong.classical}`,
          source: '《壬归·察用神之生克》·《六壬大全·空亡论》',
          meta: [
            { k: '当前旬空', v: `${pDay.xunHead}旬，轮空「${pDay.kongText}」二支` },
            { k: '出空应期', v: `待出本旬，或逢「${BRANCHES[pDay.kong[0]]}/${BRANCHES[pDay.kong[1]]}」填实、逢「${BRANCHES[mod(pDay.kong[0] + 6, 12)]}/${BRANCHES[mod(pDay.kong[1] + 6, 12)]}」冲实之时` },
            { k: '四大空亡', v: chart.calendar.sidaKong }
          ]
        };
      }
      const sIdx = chip.stemIdx != null ? mod(Number(chip.stemIdx), 10) : STEMS.indexOf(chip.stemText);
      const sf = STEMS_FULL[sIdx >= 0 ? sIdx : 0];
      return {
        type: 'stem',
        eyebrow: '十天干寄宫与旬遁百科',
        title: `天干「${sf.stem}」· ${sf.elem} · 寄宫${sf.jigong}`,
        badge: sf.role,
        badgeTone: sIdx === 3 ? 'c-amber' : sIdx === 9 ? 'c-red' : 'c-blue',
        summary: sf.plain,
        classical: `《六壬大全·十干寄宫》：甲寅乙辰丙戊巳，丁己未庚申辛戌壬亥癸丑（不用子午卯酉四正）。${sf.root}`,
        source: '《御定六壬直指·十干寄宫》·《六壬大全》',
        meta: [
          { k: '五合 / 五克', v: `五合：${sf.he} ｜ 相克：${sf.ke}` },
          { k: '寄宫根源', v: sf.root },
          { k: '六壬特殊身份', v: sf.role }
        ]
      };
    }
    if (type === 'liuqin') {
      const lq = LIUQIN_FULL[chip.liuqin] || LIUQIN_FULL['父母'];
      const inSC = chart.sanChuan.filter((t) => t.liuqin === lq.name).map((t) => `${t.label.slice(0, 2)}${t.branchName}(${t.generalShort})`);
      const inSK = chart.siKe.filter((k) => k.liuqin === lq.name).map((k) => `第${k.index}课${k.topName}(${k.generalShort})`);
      return {
        type: 'liuqin',
        eyebrow: '大六壬六亲（五气）词典',
        title: `六亲 · ${lq.name}（${lq.rel}）`,
        badge: `本盘入传 ${inSC.length} 处`,
        badgeTone: lq.name === '妻财' || lq.name === '父母' ? 'c-green' : lq.name === '官鬼' ? 'c-red' : 'c-purple',
        summary: `${lq.plain} ${lq.tips}`,
        classical: lq.classical,
        source: '《壬归·卷一观四课之加临》·《御定六壬直指》',
        meta: [
          { k: '三传落点', v: inSC.length ? inSC.join('、') : '未入三传（看天盘类神方位）' },
          { k: '四课落点', v: inSK.length ? inSK.join('、') : '未现四课' },
          { k: '实战喜忌', v: lq.tips }
        ]
      };
    }
    if (type === 'shensha') {
      const ss = chart.shenshaList.find((x) => x.key === chip.key) || chart.shenshaList[0];
      const meta = SHENSHA_META[ss.key] || {};
      return {
        type: 'shensha',
        eyebrow: '大六壬 32 核心神煞词典',
        title: `${ss.name} · 落支「${ss.branchName}」（${meta.nature || '中'}神）`,
        badge: meta.nature === '吉' ? '吉神' : meta.nature === '凶' ? '凶煞' : '中性神煞',
        badgeTone: meta.nature === '吉' ? 'c-green' : meta.nature === '凶' ? 'c-red' : 'c-amber',
        summary: meta.plain || ss.note,
        classical: meta.classical || '',
        source: '《御定六壬直指·神煞》·《六壬大全·卷一神煞》',
        meta: [
          { k: '查法公式', v: meta.formula || '-' },
          { k: '本盘落点', v: ss.branch >= 0 ? `神煞本支「${ss.branchName}」：天盘落于地盘${ss.earthUnderIt}宫，地盘${ss.branchName}宫上乘「${ss.heavenOnIt}」` : ss.branchName }
        ],
        focusEarth: ss.branch >= 0 ? chart.earthUnder(ss.branch) : undefined
      };
    }
    return null;
  }

  // 解析时辰/时间字符串 -> { hour, minute, forcedBranch }
  function parseHourInput(str) {
    if (str == null || str === '') return { hour: 12, minute: 0 };
    const s = String(str).trim();
    const hm = s.match(/^(\d{1,2}):(\d{1,2})$/);
    if (hm) {
      return { hour: Math.min(23, Math.max(0, parseInt(hm[1], 10))), minute: Math.min(59, Math.max(0, parseInt(hm[2], 10))) };
    }
    if (/^\d{1,2}$/.test(s)) {
      return { hour: Math.min(23, Math.max(0, parseInt(s, 10))), minute: 0 };
    }
    if (s === '早子' || s === '早子时') return { hour: 0, minute: 30 };
    if (s === '晚子' || s === '晚子时') return { hour: 23, minute: 30 };
    const clean = s.replace(/时$/, '');
    const bIdx = BRANCHES.indexOf(clean);
    if (bIdx >= 0) {
      const repHours = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
      return { hour: repHours[bIdx], minute: bIdx === 0 ? 30 : 0 };
    }
    throw new Error(`无法识别时间/时辰格式：${str}（请用 HH:MM、0-23 或 子~亥/早子/晚子）`);
  }

  return {
    STEMS,
    BRANCHES,
    ELEMS,
    STEM_ELEM,
    BRANCH_ELEM,
    STEM_JIGONG,
    EARTH_HOSTED_STEMS,
    YUEJIANG_NAMES,
    YUEJIANG_DESC,
    GENERALS,
    GENERALS_SHORT,
    GENERALS_ELEM,
    GENERALS_JI_XIONG,
    GENERALS_DESC,
    SHICHEN_LABELS,
    CITY_LONGITUDES,
    SOLAR_TERMS_24,
    KETI_64_DICT,
    GENERALS_FULL,
    GENERAL_PALACE_144,
    YUEJIANG_FULL,
    JIALIN_144,
    STEMS_FULL,
    EARTH_PALACE_FULL,
    LIUQIN_FULL,
    SHENSHA_META,
    SCENARIOS_6,
    gregorianToJD,
    jdToBeijingDate,
    sunState,
    findSolarTermJD,
    computeCalendar,
    computeShehaiDepth,
    castChart,
    explainCombination,
    explainChip,
    evaluateScenario,
    formatPlainText,
    parseHourInput
  };
});

// ===========================================================================
// 4. Node.js CLI 入口
// ===========================================================================
if (typeof require === 'function' && typeof module === 'object' && require.main === module) {
  if (process.stdout && typeof process.stdout.on === 'function') {
    process.stdout.on('error', (err) => { if (err && err.code === 'EPIPE') process.exit(0); });
  }
  const Engine = module.exports;
  const argv = process.argv.slice(2);

  function printHelp() {
    console.log([
      '大六壬零依赖离线精准排盘 CLI (liuren-paipan.js)',
      '',
      '用法：',
      '  node liuren-paipan.js --now [--question "占问事项"] [--json]',
      '  node liuren-paipan.js --solar YYYY-MM-DD --hour <HH:MM|0-23|子~亥|早子|晚子> [选项]',
      '',
      '常用选项：',
      '  --now                       使用当前系统时间（北京时间）正时起课',
      '  --solar YYYY-MM-DD          公历日期',
      '  --hour <时间或时辰>          如 15:30 / 15 / 申 / 晚子',
      '  --zhanshi <子~亥>           活时占时覆盖（不改四柱，仅用此支加月将）',
      '  --yuejiang-mode <模式>      zhongqi(默认交中气) | jieqi(交节换将) | manual',
      '  --yuejiang <子~亥>          手动指定月将（自动启用 manual 模式）',
      '  --day-night <auto|day|night>昼夜贵人（默认 auto：卯~申昼，酉~寅夜）',
      '  --guiren <daquan|jiayang>   贵人口径：daquan(默认甲戊庚牛羊) | jiayang(甲羊戊庚牛)',
      '  --late-zi <nextDay|sameDay> 晚子时(23:00-24:00)日柱规则（默认 nextDay 晚子换日柱）',
      '  --true-solar                启用真太阳时换算',
      '  --lon <经度>                真太阳时经度（默认 120.0）',
      '  --birth-year <YYYY>         命主出生公历年（计算本命与行年）',
      '  --gender <男|女>            命主性别（男起丙寅顺行 / 女起壬申逆行）',
      '  --question "<文本>"         占问事项',
      '  --json                      输出完整结构化 JSON'
    ].join('\n'));
  }

  if (argv.length === 0 || argv.includes('--help') || argv.includes('-h')) {
    printHelp();
    process.exit(0);
  }

  const getArg = (flag) => {
    const i = argv.indexOf(flag);
    return i >= 0 && i + 1 < argv.length ? argv[i + 1] : null;
  };
  const hasFlag = (flag) => argv.includes(flag);

  try {
    let year, month, day, hour, minute;
    if (hasFlag('--now') || !getArg('--solar')) {
      const now = new Date();
      // Convert to Beijing time (UTC+8)
      const bj = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
      year = bj.getFullYear();
      month = bj.getMonth() + 1;
      day = bj.getDate();
      hour = bj.getHours();
      minute = bj.getMinutes();
    }
    const solarStr = getArg('--solar');
    if (solarStr) {
      const m = solarStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (!m) throw new Error(`无效 --solar 日期：${solarStr}（请用 YYYY-MM-DD）`);
      year = parseInt(m[1], 10);
      month = parseInt(m[2], 10);
      day = parseInt(m[3], 10);
      const hrArg = getArg('--hour');
      const parsedH = Engine.parseHourInput(hrArg != null ? hrArg : '12:00');
      hour = parsedH.hour;
      minute = parsedH.minute;
    } else if (getArg('--hour')) {
      const parsedH = Engine.parseHourInput(getArg('--hour'));
      hour = parsedH.hour;
      minute = parsedH.minute;
    }

    const opts = {
      year,
      month,
      day,
      hour,
      minute,
      useTrueSolar: hasFlag('--true-solar'),
      longitude: getArg('--lon') ? parseFloat(getArg('--lon')) : 120.0,
      lateZiMode: getArg('--late-zi') || 'nextDay',
      dayNight: getArg('--day-night') || 'auto',
      guirenFormula: getArg('--guiren') || 'daquan',
      yuejiangMode: getArg('--yuejiang-mode') || 'zhongqi',
      question: getArg('--question') || ''
    };

    const zhanshiArg = getArg('--zhanshi');
    if (zhanshiArg) {
      const bi = Engine.BRANCHES.indexOf(zhanshiArg.replace(/时$/, ''));
      if (bi < 0) throw new Error(`无效占时地支：${zhanshiArg}`);
      opts.zhanShi = bi;
    }

    const yjArg = getArg('--yuejiang');
    if (yjArg) {
      const yi = Engine.BRANCHES.indexOf(yjArg.replace(/将$/, ''));
      if (yi < 0) throw new Error(`无效月将地支：${yjArg}`);
      opts.yuejiangMode = 'manual';
      opts.manualYuejiang = yi;
    }

    if (getArg('--birth-year')) {
      opts.birthYear = parseInt(getArg('--birth-year'), 10);
      opts.gender = getArg('--gender') || '男';
    }

    const chart = Engine.castChart(opts);
    if (hasFlag('--json')) {
      // Strip function references for clean JSON
      const serializable = { ...chart };
      delete serializable.heavenOn;
      delete serializable.earthUnder;
      console.log(JSON.stringify(serializable, null, 2));
    } else {
      console.log(Engine.formatPlainText(chart));
    }
  } catch (err) {
    console.error('排盘失败：', err.message || err);
    process.exit(1);
  }
}
