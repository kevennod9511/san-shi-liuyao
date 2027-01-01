/**
 * bazi-engine.js — 四柱八字（正统子平经典）前后端同构零依赖引擎
 *
 * 算理依据（严守四部子平经典，零江湖杂神煞，零黑箱打分）：
 * 1. 《渊海子平》：四柱历法、五虎遁、五鼠遁、地支藏干、十神、十二长生、六十甲子纳音、节气起运
 * 2. 《子平真诠》：月令定格（正统八格 + 建禄/阳刃格 + 特殊专旺/从势提示）、格神/相神/破格忌神与救应机制
 * 3. 《穷通宝鉴》：完整 10 日干 × 12 月令 = 120 组寒暖燥湿调候用神全库与透藏核查
 * 4. 《滴天髓》：得令/得地通根/得生助透明推导、五行淤堵通关与喜用/闲/忌现实落地建议
 *
 * 兼容环境：Node.js (CommonJS) 与 浏览器 (<script src="./bazi-engine.js"> -> window.BaziEngine)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BaziEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ==================== 一、基础干支、五行、藏干、纳音与十二长生常量 ====================

  const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const STEM_WX = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
  const STEM_YY = ['阳', '阴', '阳', '阴', '阳', '阴', '阳', '阴', '阳', '阴'];
  const BRANCH_WX = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
  const BRANCH_YY = ['阳', '阴', '阳', '阴', '阳', '阴', '阳', '阴', '阳', '阴'];
  const WX_LIST = ['木', '火', '土', '金', '水'];
  const WX_SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
  const WX_KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
  const WX_SHENG_BY = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' };
  const WX_KE_BY = { 木: '金', 火: '水', 土: '木', 金: '火', 水: '土' };
  const ZODIAC_LIST = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

  // 十神单字简称（对齐天机/问真岁运双字简写：比枭、伤财、食才、财印、才官、官杀…）
  const TENGOD_SHORT = {
    比肩: '比', 劫财: '劫', 食神: '食', 伤官: '伤',
    正财: '财', 偏财: '才', 正官: '官', 七杀: '杀',
    正印: '印', 偏印: '枭', 元男: '元', 元女: '元'
  };

  // 书卷东方五行动态主题色板（白底高对比、克制温润）
  const WX_THEMES = {
    木: { wx: '木', name: '松石青翠', color: '#1B7F4B', soft: '#EEF8F3', border: '#BCE3CE' },
    火: { wx: '火', name: '朱砂丹红', color: '#C82829', soft: '#FDF1F1', border: '#F2C1C1' },
    土: { wx: '土', name: '赭石棕褐', color: '#8C5828', soft: '#FAF4EE', border: '#E3CCB6' },
    金: { wx: '金', name: '鎏金古铜', color: '#B86E11', soft: '#FBF6EC', border: '#EAD2A8' },
    水: { wx: '水', name: '深海湛蓝', color: '#1B62C6', soft: '#EFF5FD', border: '#BDD5F7' }
  };

  // 正统《渊海子平》月令人元司令分野表（自当月交节起计天数）
  const SI_LING_TABLE = {
    寅: [{ gan: '戊', days: 7 }, { gan: '丙', days: 7 }, { gan: '甲', days: 16 }],
    卯: [{ gan: '甲', days: 10 }, { gan: '乙', days: 20 }],
    辰: [{ gan: '乙', days: 9 }, { gan: '癸', days: 3 }, { gan: '戊', days: 18 }],
    巳: [{ gan: '戊', days: 5 }, { gan: '庚', days: 9 }, { gan: '丙', days: 16 }],
    午: [{ gan: '丙', days: 10 }, { gan: '己', days: 9 }, { gan: '丁', days: 11 }],
    未: [{ gan: '丁', days: 9 }, { gan: '乙', days: 3 }, { gan: '己', days: 18 }],
    申: [{ gan: '戊', days: 7 }, { gan: '壬', days: 7 }, { gan: '庚', days: 16 }],
    酉: [{ gan: '庚', days: 10 }, { gan: '辛', days: 20 }],
    戌: [{ gan: '辛', days: 9 }, { gan: '丁', days: 3 }, { gan: '戊', days: 18 }],
    亥: [{ gan: '戊', days: 7 }, { gan: '甲', days: 5 }, { gan: '壬', days: 18 }],
    子: [{ gan: '壬', days: 10 }, { gan: '癸', days: 20 }],
    丑: [{ gan: '癸', days: 9 }, { gan: '辛', days: 3 }, { gan: '己', days: 18 }]
  };

  // 正统《渊海子平》十二地支藏干（本气、中气、余气及权重）
  const HIDDEN_STEMS = {
    子: [{ gan: '癸', role: '本气', weight: 100 }],
    丑: [{ gan: '己', role: '本气', weight: 60 }, { gan: '癸', role: '中气', weight: 30 }, { gan: '辛', role: '余气', weight: 10 }],
    寅: [{ gan: '甲', role: '本气', weight: 60 }, { gan: '丙', role: '中气', weight: 30 }, { gan: '戊', role: '余气', weight: 10 }],
    卯: [{ gan: '乙', role: '本气', weight: 100 }],
    辰: [{ gan: '戊', role: '本气', weight: 60 }, { gan: '乙', role: '中气', weight: 30 }, { gan: '癸', role: '余气', weight: 10 }],
    巳: [{ gan: '丙', role: '本气', weight: 60 }, { gan: '庚', role: '中气', weight: 30 }, { gan: '戊', role: '余气', weight: 10 }],
    午: [{ gan: '丁', role: '本气', weight: 70 }, { gan: '己', role: '中气', weight: 30 }],
    未: [{ gan: '己', role: '本气', weight: 60 }, { gan: '丁', role: '中气', weight: 30 }, { gan: '乙', role: '余气', weight: 10 }],
    申: [{ gan: '庚', role: '本气', weight: 60 }, { gan: '壬', role: '中气', weight: 30 }, { gan: '戊', role: '余气', weight: 10 }],
    酉: [{ gan: '辛', role: '本气', weight: 100 }],
    戌: [{ gan: '戊', role: '本气', weight: 60 }, { gan: '辛', role: '中气', weight: 30 }, { gan: '丁', role: '余气', weight: 10 }],
    亥: [{ gan: '壬', role: '本气', weight: 70 }, { gan: '甲', role: '中气', weight: 30 }]
  };

  // 六十甲子纳音表（按 0~59 甲子序，每两柱同纳音）
  const NAYIN_30 = [
    '海中金', '炉中火', '大林木', '路旁土', '剑锋金',
    '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
    '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
    '沙中金', '山下火', '平地木', '壁上土', '金箔金',
    '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木',
    '大溪水', '沙中土', '天上火', '石榴木', '大海水'
  ];

  // 正统十二长生（阳顺阴逆，火土同宫）
  const LIFE_STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
  // 各天干长生起宫地支索引：甲亥(11) 乙午(6) 丙寅(2) 丁酉(9) 戊寅(2) 己酉(9) 庚巳(5) 辛子(0) 壬申(8) 癸卯(3)
  const CHANGSHENG_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];

  // 13 时辰零打字网格元数据
  const SHICHEN_LIST = [
    { key: '早子', label: '早子', range: '00:00–01:00', hour: 0, minute: 30, zhi: '子' },
    { key: '丑', label: '丑时', range: '01:00–03:00', hour: 2, minute: 0, zhi: '丑' },
    { key: '寅', label: '寅时', range: '03:00–05:00', hour: 4, minute: 0, zhi: '寅' },
    { key: '卯', label: '卯时', range: '05:00–07:00', hour: 6, minute: 0, zhi: '卯' },
    { key: '辰', label: '辰时', range: '07:00–09:00', hour: 8, minute: 0, zhi: '辰' },
    { key: '巳', label: '巳时', range: '09:00–11:00', hour: 10, minute: 0, zhi: '巳' },
    { key: '午', label: '午时', range: '11:00–13:00', hour: 12, minute: 0, zhi: '午' },
    { key: '未', label: '未时', range: '13:00–15:00', hour: 14, minute: 0, zhi: '未' },
    { key: '申', label: '申时', range: '15:00–17:00', hour: 16, minute: 0, zhi: '申' },
    { key: '酉', label: '酉时', range: '17:00–19:00', hour: 18, minute: 0, zhi: '酉' },
    { key: '戌', label: '戌时', range: '19:00–21:00', hour: 20, minute: 0, zhi: '戌' },
    { key: '亥', label: '亥时', range: '21:00–23:00', hour: 22, minute: 0, zhi: '亥' },
    { key: '晚子', label: '晚子', range: '23:00–24:00', hour: 23, minute: 30, zhi: '子' }
  ];

  // 24 节气名称（太阳黄经 0° 春分起，每 15° 一节气）
  const SOLAR_TERMS_BY_LON = [
    '春分', '清明', '谷雨', '立夏', '小满', '芒种',
    '夏至', '小暑', '大暑', '立秋', '处暑', '白露',
    '秋分', '寒露', '霜降', '立冬', '小雪', '大雪',
    '冬至', '小寒', '大寒', '立春', '雨水', '惊蛰'
  ];

  const JIE_TO_MONTH_ZHI = {
    立春: 2, 惊蛰: 3, 清明: 4, 立夏: 5, 芒种: 6, 小暑: 7,
    立秋: 8, 白露: 9, 寒露: 10, 立冬: 11, 大雪: 0, 小寒: 1
  };

  const MONTH_ORDER_ZHI = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
  const MONTH_JIE_NAMES = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];

  // ==================== 二、高精度天文历法引擎（1900–2100） ====================

  function normDeg(d) {
    d %= 360;
    return d < 0 ? d + 360 : d;
  }

  function gregorianToJD(y, m, d, hour = 0, min = 0, sec = 0) {
    let Y = y;
    let M = m;
    if (M <= 2) {
      Y -= 1;
      M += 12;
    }
    const A = Math.floor(Y / 100);
    const B = 2 - A + Math.floor(A / 4);
    const dayFrac = d + (hour + min / 60 + sec / 3600) / 24;
    return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + dayFrac + B - 1524.5;
  }

  function jdToGregorian(jd) {
    const Z = Math.floor(jd + 0.5);
    const F = jd + 0.5 - Z;
    let A = Z;
    if (Z >= 2299161) {
      const alpha = Math.floor((Z - 1867216.25) / 36524.25);
      A = Z + 1 + alpha - Math.floor(alpha / 4);
    }
    const B = A + 1524;
    const C = Math.floor((B - 122.1) / 365.25);
    const D = Math.floor(365.25 * C);
    const E = Math.floor((B - D) / 30.6001);
    const dayExact = B - D - Math.floor(30.6001 * E) + F;
    const day = Math.floor(dayExact);
    const month = E < 14 ? E - 1 : E - 13;
    const year = month > 2 ? C - 4716 : C - 4715;
    const totalSec = Math.round((dayExact - day) * 86400);
    if (totalSec >= 86400) {
      return jdToGregorian(jd + 0.5 / 86400);
    }
    const hour = Math.floor(totalSec / 3600);
    const min = Math.floor((totalSec % 3600) / 60);
    const sec = totalSec % 60;
    return { year, month, day, hour, min, sec };
  }

  function p2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateTime(dt) {
    return `${dt.year}-${p2(dt.month)}-${p2(dt.day)} ${p2(dt.hour)}:${p2(dt.min)}`;
  }

  function formatDateOnly(dt) {
    return `${dt.year}-${p2(dt.month)}-${p2(dt.day)}`;
  }

  function formatDateCN(dt) {
    return `${dt.year}年${p2(dt.month)}月${p2(dt.day)}日`;
  }

  function formatDateTimeCN(dt) {
    return `${dt.year}年${p2(dt.month)}月${p2(dt.day)}日 ${p2(dt.hour)}:${p2(dt.min)}`;
  }

  function deltaTSeconds(year) {
    if (year >= 2005 && year <= 2050) {
      const u = year - 2000;
      return 62.92 + 0.32217 * u + 0.005589 * u * u;
    }
    if (year > 2050) {
      return -20 + 32 * ((year - 1820) / 100) ** 2 - 0.5628 * (2150 - year);
    }
    if (year >= 1986) {
      const u = year - 2000;
      return 63.86 + 0.3345 * u - 0.060374 * u ** 2 + 0.0017275 * u ** 3 + 0.000651814 * u ** 4 + 0.00002373599 * u ** 5;
    }
    if (year >= 1961) {
      const u = year - 1975;
      return 45.45 + 1.067 * u - (u ** 3) / 260 - (u ** 4) / 718;
    }
    if (year >= 1941) {
      const u = year - 1950;
      return 29.07 + 0.407 * u - (u ** 2) / 233 + (u ** 3) / 2547;
    }
    if (year >= 1920) {
      const u = year - 1920;
      return 21.20 + 0.84493 * u - 0.076100 * u ** 2 + 0.0020936 * u ** 3;
    }
    const u = year - 1900;
    return -2.79 + 1.494119 * u - 0.0598939 * u ** 2 + 0.0061966 * u ** 3 - 0.000197 * u ** 4;
  }

  // 高精度太阳视黄经（Meeus Ch. 18/25 + Newcomb 行星月球摄动 + IAU 章动与光行差，1900–2100 精度约 1 分钟）
  function apparentSolarLongitude(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const T19 = (jde - 2415020.0) / 36525.0;
    const deg2rad = Math.PI / 180;
    const L0 = normDeg(279.69668 + 36000.76892 * T19 + 0.0003025 * T19 * T19);
    const M = normDeg(358.47583 + 35999.04975 * T19 - 0.000150 * T19 * T19 - 0.0000033 * T19 * T19 * T19);
    const Mr = M * deg2rad;
    const C = (1.919460 - 0.004789 * T19 - 0.000014 * T19 * T19) * Math.sin(Mr)
      + (0.020094 - 0.000100 * T19) * Math.sin(2 * Mr)
      + 0.000293 * Math.sin(3 * Mr);
    // 金星、木星、月球与长周期摄动
    const A = (153.23 + 22518.7541 * T19) * deg2rad;
    const B = (216.57 + 45037.5082 * T19) * deg2rad;
    const C1 = (312.69 + 32964.3577 * T19) * deg2rad;
    const D = (350.74 + 445267.1142 * T19 - 0.00144 * T19 * T19) * deg2rad;
    const E = (231.19 + 20.20 * T19) * deg2rad;
    const pert = 0.00134 * Math.cos(A)
      + 0.00154 * Math.cos(B)
      + 0.00200 * Math.cos(C1)
      + 0.00179 * Math.sin(D)
      + 0.00178 * Math.sin(E);
    // IAU 章动（黄经章动主四项）
    const omega = (125.04452 - 1934.136261 * T) * deg2rad;
    const Lmoon = (218.3165 + 481267.8813 * T) * deg2rad;
    const dPsi = (-17.20 * Math.sin(omega) - 1.32 * Math.sin(2 * L0 * deg2rad) - 0.23 * Math.sin(2 * Lmoon) + 0.21 * Math.sin(2 * omega)) / 3600;
    // 随日地距变化的光行差
    const e = 0.016708634 - 0.000042037 * T;
    const v = (M + C) * deg2rad;
    const R = (1.000001018 * (1 - e * e)) / (1 + e * Math.cos(v));
    const aber = -20.4898 / (3600 * R);
    return normDeg(L0 + C + pert + dPsi + aber);
  }

  const _solarTermCache = new Map();

  function getSolarTermsForYear(year) {
    if (_solarTermCache.has(year)) return _solarTermCache.get(year);
    const list = [];
    for (let i = 0; i < 24; i++) {
      const lonIdx = (19 + i) % 24; // 19 = 小寒(285°)
      const targetLon = lonIdx * 15;
      const name = SOLAR_TERMS_BY_LON[lonIdx];
      const approxMonth = Math.floor(i / 2) + 1;
      const approxDay = (i % 2 === 0) ? 6 : 21;
      let jde = gregorianToJD(year, approxMonth, approxDay, 12, 0, 0);
      for (let iter = 0; iter < 10; iter++) {
        const cur = apparentSolarLongitude(jde);
        let diff = targetLon - cur;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        jde += diff * 365.2422 / 360.0;
        if (Math.abs(diff) < 1e-6) break;
      }
      const jdUTC = jde - deltaTSeconds(year) / 86400;
      const jdCST = jdUTC + 8 / 24;
      const dt = jdToGregorian(jdCST);
      list.push({
        name,
        lon: targetLon,
        jdUTC,
        jdCST,
        dt,
        str: formatDateTime(dt),
        isJie: (lonIdx % 2 === 1)
      });
    }
    _solarTermCache.set(year, list);
    return list;
  }

  function calcNewMoonJDCST(k) {
    const T = k / 1236.85;
    const T2 = T * T;
    const T3 = T2 * T;
    const T4 = T3 * T;
    let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.000000150 * T3 + 0.00000000073 * T4;
    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    const M = normDeg(2.5534 + 29.10535670 * k - 0.0000014 * T2 - 0.00000011 * T3) * Math.PI / 180;
    const Mp = normDeg(201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * Math.PI / 180;
    const F = normDeg(160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * Math.PI / 180;
    const Om = normDeg(124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * Math.PI / 180;
    const corr = -0.40720 * Math.sin(Mp)
      + 0.17241 * E * Math.sin(M)
      + 0.01608 * Math.sin(2 * Mp)
      + 0.01039 * Math.sin(2 * F)
      + 0.00739 * E * Math.sin(Mp - M)
      - 0.00514 * E * Math.sin(Mp + M)
      + 0.00208 * E * E * Math.sin(2 * M)
      - 0.00111 * Math.sin(Mp - 2 * F)
      - 0.00057 * Math.sin(Mp + 2 * F)
      + 0.00056 * E * Math.sin(2 * Mp + M)
      - 0.00042 * Math.sin(3 * Mp)
      + 0.00042 * E * Math.sin(M + 2 * F)
      + 0.00038 * E * Math.sin(M - 2 * F)
      - 0.00024 * E * Math.sin(2 * Mp - M)
      - 0.00017 * Math.sin(Om)
      - 0.00007 * Math.sin(Mp + 2 * M)
      + 0.00004 * Math.sin(2 * Mp - 2 * F)
      + 0.00004 * Math.sin(3 * M)
      + 0.00003 * Math.sin(Mp + M - 2 * F)
      + 0.00003 * Math.sin(2 * Mp + 2 * F)
      - 0.00003 * Math.sin(Mp + M + 2 * F)
      + 0.00003 * Math.sin(Mp - M + 2 * F)
      - 0.00002 * Math.sin(Mp - M - 2 * F)
      - 0.00002 * Math.sin(3 * Mp + M)
      + 0.00002 * Math.sin(4 * Mp);
    jde += corr;
    const approxYear = 2000 + k / 12.3685;
    return jde - deltaTSeconds(approxYear) / 86400 + 8 / 24;
  }

  function jdCSTToDayNumber(jdCST) {
    return Math.floor(jdCST + 0.5);
  }

  const _lunarYearCache = new Map();

  function getLunarDate(year, month, day) {
    const targetDayNum = jdCSTToDayNumber(gregorianToJD(year, month, day, 12, 0, 0));
    const dzThis = getSolarTermsForYear(year).find(t => t.name === '冬至');
    const dzThisDay = jdCSTToDayNumber(dzThis.jdCST);
    const startYear = targetDayNum >= dzThisDay ? year : year - 1;
    if (!_lunarYearCache.has(startYear)) {
      const dz0 = getSolarTermsForYear(startYear).find(t => t.name === '冬至');
      const dz1 = getSolarTermsForYear(startYear + 1).find(t => t.name === '冬至');
      const dz0Day = jdCSTToDayNumber(dz0.jdCST);
      const dz1Day = jdCSTToDayNumber(dz1.jdCST);
      let k = Math.floor((startYear - 2000 + 11.5 / 12) * 12.3685);
      while (jdCSTToDayNumber(calcNewMoonJDCST(k + 1)) <= dz0Day) k++;
      while (jdCSTToDayNumber(calcNewMoonJDCST(k)) > dz0Day) k--;
      const newMoonDays = [];
      for (let i = 0; i <= 14; i++) {
        newMoonDays.push(jdCSTToDayNumber(calcNewMoonJDCST(k + i)));
      }
      let m11NextIdx = 12;
      while (newMoonDays[m11NextIdx + 1] <= dz1Day) m11NextIdx++;
      const hasLeap = (m11NextIdx === 13);
      const zhongQiDays = [];
      for (const y of [startYear, startYear + 1]) {
        for (const t of getSolarTermsForYear(y)) {
          if (!t.isJie) zhongQiDays.push(jdCSTToDayNumber(t.jdCST));
        }
      }
      let leapIdx = -1;
      if (hasLeap) {
        for (let i = 1; i < m11NextIdx; i++) {
          const s0 = newMoonDays[i];
          const s1 = newMoonDays[i + 1];
          const hasZQ = zhongQiDays.some(d => d >= s0 && d < s1);
          if (!hasZQ) {
            leapIdx = i;
            break;
          }
        }
      }
      const months = [];
      let lunarYear = startYear;
      let lunarMonth = 11;
      for (let i = 0; i < m11NextIdx; i++) {
        const isLeap = (i === leapIdx);
        if (i > 0 && !isLeap) {
          lunarMonth++;
          if (lunarMonth > 12) {
            lunarMonth = 1;
            lunarYear++;
          }
        }
        months.push({
          startDay: newMoonDays[i],
          endDay: newMoonDays[i + 1],
          lunarYear,
          lunarMonth,
          isLeap
        });
      }
      _lunarYearCache.set(startYear, months);
    }
    const months = _lunarYearCache.get(startYear);
    const found = months.find(m => targetDayNum >= m.startDay && targetDayNum < m.endDay) || months[months.length - 1];
    const lunarDay = targetDayNum - found.startDay + 1;
    const CN_MONTH = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
    const CN_DAY = [
      '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
      '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
      '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
    ];
    return {
      year: found.lunarYear,
      month: found.lunarMonth,
      day: lunarDay,
      isLeap: found.isLeap,
      label: `${found.lunarYear}年${found.isLeap ? '闰' : ''}${CN_MONTH[found.lunarMonth]}月${CN_DAY[lunarDay] || (lunarDay + '日')}`
    };
  }

  // 真太阳时校正（经度差 + 均时差 Equation of Time）
  function calcTrueSolarOffsetMinutes(year, month, day, longitude = 120.0) {
    const startOfYear = gregorianToJD(year, 1, 1, 0, 0, 0);
    const curDay = gregorianToJD(year, month, day, 12, 0, 0);
    const dayOfYear = Math.floor(curDay - startOfYear) + 1;
    const B = 2 * Math.PI * (dayOfYear - 81) / 365;
    const eotMin = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const lonMin = (longitude - 120.0) * 4;
    return {
      eotMin: Math.round(eotMin * 10) / 10,
      lonMin: Math.round(lonMin * 10) / 10,
      totalMin: Math.round((lonMin + eotMin) * 10) / 10
    };
  }

  function parseHourInput(hourInput) {
    if (hourInput === undefined || hourInput === null || hourInput === '') {
      return { hour: 12, minute: 0 };
    }
    const s = String(hourInput).trim();
    if (/^\d{1,2}:\d{1,2}$/.test(s)) {
      const [h, m] = s.split(':').map(Number);
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return { hour: h, minute: m };
    }
    if (/^\d{1,2}$/.test(s)) {
      const h = Number(s);
      if (h >= 0 && h <= 23) return { hour: h, minute: 0 };
    }
    if (s === '早子' || s === '早子时') return { hour: 0, minute: 30 };
    if (s === '晚子' || s === '晚子时') return { hour: 23, minute: 30 };
    const clean = s.replace(/时$/, '');
    const idx = BRANCHES.indexOf(clean);
    if (idx >= 0) {
      const mapH = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
      return { hour: mapH[idx], minute: 0 };
    }
    throw new Error(`无法解析时辰或时间: ${hourInput}`);
  }

  // ==================== 三、基础命理筹码工具函数 ====================

  function getTenGod(dayGanIdx, targetGanIdx) {
    if (dayGanIdx === targetGanIdx) return '比肩';
    const dWx = STEM_WX[dayGanIdx];
    const tWx = STEM_WX[targetGanIdx];
    const sameYY = (dayGanIdx % 2) === (targetGanIdx % 2);
    if (dWx === tWx) return sameYY ? '比肩' : '劫财';
    if (WX_SHENG[dWx] === tWx) return sameYY ? '食神' : '伤官';
    if (WX_KE[dWx] === tWx) return sameYY ? '偏财' : '正财';
    if (WX_KE[tWx] === dWx) return sameYY ? '七杀' : '正官';
    if (WX_SHENG[tWx] === dWx) return sameYY ? '偏印' : '正印';
    return '比肩';
  }

  function getTenGodByChar(dayGan, targetGan) {
    return getTenGod(STEMS.indexOf(dayGan), STEMS.indexOf(targetGan));
  }

  function getLifeStage(stemIdx, branchIdx) {
    const start = CHANGSHENG_START[stemIdx];
    const isYang = (stemIdx % 2) === 0;
    const step = isYang
      ? ((branchIdx - start) % 12 + 12) % 12
      : ((start - branchIdx) % 12 + 12) % 12;
    return LIFE_STAGES[step];
  }

  function getJiaziIdx(ganIdx, zhiIdx) {
    // (6 * ganIdx - 5 * zhiIdx) mod 60
    return ((6 * ganIdx - 5 * zhiIdx) % 60 + 60) % 60;
  }

  function getNaYin(ganIdx, zhiIdx) {
    const idx = getJiaziIdx(ganIdx, zhiIdx);
    return NAYIN_30[Math.floor(idx / 2)];
  }

  function getXunKong(ganIdx, zhiIdx) {
    const headZhi = ((zhiIdx - ganIdx) % 12 + 12) % 12;
    const e1 = (headZhi + 10) % 12;
    const e2 = (headZhi + 11) % 12;
    return {
      xunName: '甲' + BRANCHES[headZhi],
      branches: [BRANCHES[e1], BRANCHES[e2]],
      text: BRANCHES[e1] + BRANCHES[e2]
    };
  }

  // 子平经典克制保留的 5 项核心贵禄马刃（严禁江湖杂神煞）
  function getCoreShenSha(dayGan, yearZhi, dayZhi, targetZhi) {
    const tags = [];
    // 1. 天乙贵人（《渊海子平》甲戊兼牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸兔蛇藏，庚辛逢马虎）
    const tianyiMap = {
      甲: ['丑', '未'], 戊: ['丑', '未'],
      乙: ['子', '申'], 己: ['子', '申'],
      丙: ['亥', '酉'], 丁: ['亥', '酉'],
      庚: ['午', '寅'], 辛: ['午', '寅'],
      壬: ['卯', '巳'], 癸: ['卯', '巳']
    };
    if ((tianyiMap[dayGan] || []).includes(targetZhi)) tags.push('天乙贵人');

    // 2. 禄神（临官之位）
    const luMap = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
    if (luMap[dayGan] === targetZhi) tags.push('禄神');

    // 3. 羊刃（正统阳干帝旺位为主）
    const renMap = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };
    if (renMap[dayGan] === targetZhi) tags.push('羊刃');

    // 4. 驿马（申子辰马在寅，寅午戌马在申，巳酉丑马在亥，亥卯未马在巳；查年支与日支）
    const yimaOf = (z) => {
      if ('申子辰'.includes(z)) return '寅';
      if ('寅午戌'.includes(z)) return '申';
      if ('巳酉丑'.includes(z)) return '亥';
      return '巳';
    };
    if (targetZhi === yimaOf(yearZhi) || targetZhi === yimaOf(dayZhi)) tags.push('驿马');

    // 5. 文昌（甲巳乙午丙戊申，丁己鸡宫庚猪方，辛鼠壬虎癸卯藏）
    const wenchangMap = { 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
    if (wenchangMap[dayGan] === targetZhi) tags.push('文昌');

    return tags;
  }

  // 传统八字盘面常用神煞查法（满足专业看盘神煞行折叠展示，不介入下方正统子平生克断语）
  function getClassicShenSha(ctx) {
    const {
      gan, zhi, pillarKey, dayGan, yearGan, monthZhi, yearZhi, dayZhi,
      yearNaYinWx, natalZhis, dayXunKongBranches, yearXunKongBranches
    } = ctx;
    const tags = [];
    const add = (name) => {
      if (name && !tags.includes(name)) tags.push(name);
    };
    const stemsToCheck = [dayGan, yearGan];
    const branchesToCheck = [yearZhi, dayZhi];

    // 1. 天乙贵人（查日干/年干对地支）
    const tianyiMap = {
      甲: ['丑', '未'], 戊: ['丑', '未'],
      乙: ['子', '申'], 己: ['子', '申'],
      丙: ['亥', '酉'], 丁: ['亥', '酉'],
      庚: ['午', '寅'], 辛: ['午', '寅'],
      壬: ['卯', '巳'], 癸: ['卯', '巳']
    };
    if (stemsToCheck.some(s => (tianyiMap[s] || []).includes(zhi))) add('天乙贵人');

    // 2. 太极贵人（查日干/年干对地支）
    const taijiMap = {
      甲: ['子', '午'], 乙: ['子', '午'],
      丙: ['卯', '酉'], 丁: ['卯', '酉'],
      戊: ['辰', '戌', '丑', '未'], 己: ['辰', '戌', '丑', '未'],
      庚: ['寅', '亥'], 辛: ['寅', '亥'],
      壬: ['巳', '申'], 癸: ['巳', '申']
    };
    if (stemsToCheck.some(s => (taijiMap[s] || []).includes(zhi))) add('太极贵人');

    // 3. 天德贵人（查月支对各柱干/支）
    const tiandeMap = {
      寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲',
      申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚'
    };
    if (tiandeMap[monthZhi] === gan || tiandeMap[monthZhi] === zhi) add('天德贵人');

    // 4. 月德贵人（查月支三合对天干）
    const yuedeOf = (mz) => {
      if ('寅午戌'.includes(mz)) return '丙';
      if ('申子辰'.includes(mz)) return '壬';
      if ('亥卯未'.includes(mz)) return '甲';
      return '庚';
    };
    if (gan === yuedeOf(monthZhi)) add('月德贵人');

    // 5. 国印贵人（查日干/年干对地支）
    const guoyinMap = {
      甲: '戌', 乙: '亥', 丙: '丑', 丁: '寅', 戊: '丑',
      己: '寅', 庚: '辰', 辛: '巳', 壬: '未', 癸: '申'
    };
    if (stemsToCheck.some(s => guoyinMap[s] === zhi)) add('国印贵人');

    // 6. 文昌贵人（查日干/年干对地支）
    const wenchangMap = {
      甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申',
      己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯'
    };
    if (stemsToCheck.some(s => wenchangMap[s] === zhi)) add('文昌贵人');

    // 7. 福星贵人（查日干/年干对地支）
    const fuxingMap = {
      甲: ['寅', '子'], 丙: ['寅', '子'],
      乙: ['卯', '丑'], 癸: ['卯', '丑'],
      戊: ['申'], 己: ['未'], 丁: ['亥'],
      庚: ['午'], 辛: ['巳'], 壬: ['辰']
    };
    if (stemsToCheck.some(s => (fuxingMap[s] || []).includes(zhi))) add('福星贵人');

    // 8. 德秀贵人（查月支三合对天干）
    const dexiuOf = (mz) => {
      if ('寅午戌'.includes(mz)) return '丙丁戊癸';
      if ('申子辰'.includes(mz)) return '壬癸戊己丙辛甲';
      if ('巳酉丑'.includes(mz)) return '庚辛乙';
      return '甲乙丁壬';
    };
    if (dexiuOf(monthZhi).includes(gan)) add('德秀贵人');

    // 9. 天厨贵人（查日干/年干对地支）
    const tianchuMap = {
      甲: '巳', 丙: '巳', 乙: '午', 丁: '午',
      戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯'
    };
    if (stemsToCheck.some(s => tianchuMap[s] === zhi)) add('天厨贵人');

    // 10. 禄神（日干临官位）
    const luMap = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
    if (luMap[dayGan] === zhi) add('禄神');

    // 11. 羊刃（十干通用查法：甲卯乙寅丙戊午丁己巳庚酉辛申壬子癸亥）
    const renMap = { 甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午', 己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥' };
    if (renMap[dayGan] === zhi) add('羊刃');

    // 12. 驿马（查年支/日支）
    const yimaOf = (z) => {
      if ('申子辰'.includes(z)) return '寅';
      if ('寅午戌'.includes(z)) return '申';
      if ('巳酉丑'.includes(z)) return '亥';
      return '巳';
    };
    if (branchesToCheck.some(z => yimaOf(z) === zhi)) add('驿马');

    // 13. 华盖（查年支/日支）
    const huagaiOf = (z) => {
      if ('寅午戌'.includes(z)) return '戌';
      if ('亥卯未'.includes(z)) return '未';
      if ('申子辰'.includes(z)) return '辰';
      return '丑';
    };
    if (branchesToCheck.some(z => huagaiOf(z) === zhi)) add('华盖');

    // 14. 咸池（桃花，查年支/日支）
    const xianchiOf = (z) => {
      if ('申子辰'.includes(z)) return '酉';
      if ('寅午戌'.includes(z)) return '卯';
      if ('巳酉丑'.includes(z)) return '午';
      return '子';
    };
    if (branchesToCheck.some(z => xianchiOf(z) === zhi)) add('咸池');

    // 15. 将星（查年支/日支三合中神）
    const jiangxingOf = (z) => {
      if ('寅午戌'.includes(z)) return '午';
      if ('巳酉丑'.includes(z)) return '酉';
      if ('申子辰'.includes(z)) return '子';
      return '卯';
    };
    if (branchesToCheck.some(z => jiangxingOf(z) === zhi)) add('将星');

    // 16. 金舆（查日干）
    const jinyuMap = {
      甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未',
      己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅'
    };
    if (jinyuMap[dayGan] === zhi) add('金舆');

    // 17. 学堂（查年纳音五行长生位）
    const xuetangMap = { 金: '巳', 木: '亥', 水: '申', 土: '申', 火: '寅' };
    if (yearNaYinWx && xuetangMap[yearNaYinWx] === zhi) add('学堂');

    // 18. 十恶大败（仅查日柱）
    const shieDabaiSet = new Set(['甲辰', '乙巳', '丙申', '丁亥', '戊戌', '己丑', '庚辰', '辛巳', '壬申', '癸亥']);
    if (pillarKey === 'day' && shieDabaiSet.has(gan + zhi)) add('十恶大败');

    // 19. 孤辰、寡宿（查年支三会方）
    const guchenOf = (z) => {
      if ('亥子丑'.includes(z)) return '寅';
      if ('寅卯辰'.includes(z)) return '巳';
      if ('巳午未'.includes(z)) return '申';
      return '亥';
    };
    const guasuOf = (z) => {
      if ('亥子丑'.includes(z)) return '戌';
      if ('寅卯辰'.includes(z)) return '丑';
      if ('巳午未'.includes(z)) return '辰';
      return '未';
    };
    if (guchenOf(yearZhi) === zhi) add('孤辰');
    if (guasuOf(yearZhi) === zhi) add('寡宿');

    // 20. 亡神（查年支/日支）
    const wangshenOf = (z) => {
      if ('寅午戌'.includes(z)) return '巳';
      if ('亥卯未'.includes(z)) return '寅';
      if ('巳酉丑'.includes(z)) return '申';
      return '亥';
    };
    if (branchesToCheck.some(z => wangshenOf(z) === zhi)) add('亡神');

    // 21. 劫煞（查年支/日支）
    const jieshaOf = (z) => {
      if ('申子辰'.includes(z)) return '巳';
      if ('亥卯未'.includes(z)) return '申';
      if ('寅午戌'.includes(z)) return '亥';
      return '寅';
    };
    if (branchesToCheck.some(z => jieshaOf(z) === zhi)) add('劫煞');

    // 22. 空亡（查日柱旬空落他柱及岁运）
    if (pillarKey !== 'day' && (dayXunKongBranches || []).includes(zhi)) add('空亡');
    else if (pillarKey !== 'year' && (yearXunKongBranches || []).includes(zhi)) add('空亡');

    // 23. 伏吟（四柱内地支重复出现，或岁运地支同原局地支）
    if (Array.isArray(natalZhis) && natalZhis.length) {
      const isNatalCol = ['year', 'month', 'day', 'hour'].includes(pillarKey);
      const countSame = natalZhis.filter(nz => nz === zhi).length;
      if ((isNatalCol && countSame >= 2) || (!isNatalCol && countSame >= 1)) add('伏吟');
    }

    // 24. 反吟（岁运或原局他柱与原局构成天克地冲）
    if (Array.isArray(ctx.natalGans) && Array.isArray(natalZhis) && ctx.natalGans.length === natalZhis.length) {
      const gWx = STEM_WX[STEMS.indexOf(gan)];
      const gYy = STEM_YY[STEMS.indexOf(gan)];
      const selfIdx = ['year', 'month', 'day', 'hour'].indexOf(pillarKey);
      for (let i = 0; i < natalZhis.length; i++) {
        if (selfIdx === i) continue;
        const ng = ctx.natalGans[i];
        const nz = natalZhis[i];
        const ngIdx = STEMS.indexOf(ng);
        const stemKe = (WX_KE[gWx] === STEM_WX[ngIdx] || WX_KE[STEM_WX[ngIdx]] === gWx) && gYy === STEM_YY[ngIdx];
        const branchChong = Boolean(BRANCH_LIUCHONG[zhi + nz]);
        if (stemKe && branchChong) {
          add('反吟');
          break;
        }
      }
    }

    // 25. 墓库（日干坐墓位：木未、火土戌、金丑、水辰）
    const dayWx = STEM_WX[STEMS.indexOf(dayGan)];
    const mukuMap = { 木: '未', 火: '戌', 土: '戌', 金: '丑', 水: '辰' };
    if (mukuMap[dayWx] === zhi) add('墓库');

    return tags;
  }

  // 月令人元司令分野计算
  function calcMonthCommander(monthZhi, effectiveJD, curJie, dayGanIdx) {
    const segs = SI_LING_TABLE[monthZhi] || [{ gan: HIDDEN_STEMS[monthZhi][0].gan, days: 30 }];
    const daysSinceJie = Math.max(0, effectiveJD - curJie.jdCST);
    let acc = 0;
    let chosen = segs[segs.length - 1];
    for (const seg of segs) {
      acc += seg.days;
      if (daysSinceJie < acc) {
        chosen = seg;
        break;
      }
    }
    const gIdx = STEMS.indexOf(chosen.gan);
    return {
      gan: chosen.gan,
      wx: STEM_WX[gIdx],
      tenGod: getTenGod(dayGanIdx, gIdx),
      daysSinceJie: Math.round(daysSinceJie * 10) / 10,
      monthZhi,
      jieName: curJie.name,
      segments: segs
    };
  }

  // 胎元（月干进一位、月支进三位）
  function calcTaiYuan(monthGanIdx, monthZhiIdx) {
    const gIdx = (monthGanIdx + 1) % 10;
    const zIdx = (monthZhiIdx + 3) % 12;
    return {
      ganIdx: gIdx,
      zhiIdx: zIdx,
      gan: STEMS[gIdx],
      zhi: BRANCHES[zIdx],
      text: STEMS[gIdx] + BRANCHES[zIdx],
      ganWx: STEM_WX[gIdx],
      zhiWx: BRANCH_WX[zIdx],
      naYin: getNaYin(gIdx, zIdx)
    };
  }

  // 命宫（卯起逆推生月生时，年干五虎遁起干）
  function calcMingGong(yearGanIdx, monthZhiIdx, hourZhiIdx) {
    const zIdx = ((5 - monthZhiIdx - hourZhiIdx) % 12 + 12) % 12;
    const yinGan = ((yearGanIdx % 5) * 2 + 2) % 10;
    const gIdx = (yinGan + ((zIdx - 2 + 12) % 12)) % 10;
    return {
      ganIdx: gIdx,
      zhiIdx: zIdx,
      gan: STEMS[gIdx],
      zhi: BRANCHES[zIdx],
      text: STEMS[gIdx] + BRANCHES[zIdx],
      ganWx: STEM_WX[gIdx],
      zhiWx: BRANCH_WX[zIdx],
      naYin: getNaYin(gIdx, zIdx)
    };
  }

  // 身宫（酉起顺推生月生时，年干五虎遁起干）
  function calcShenGong(yearGanIdx, monthZhiIdx, hourZhiIdx) {
    const zIdx = ((7 + monthZhiIdx + hourZhiIdx) % 12 + 12) % 12;
    const yinGan = ((yearGanIdx % 5) * 2 + 2) % 10;
    const gIdx = (yinGan + ((zIdx - 2 + 12) % 12)) % 10;
    return {
      ganIdx: gIdx,
      zhiIdx: zIdx,
      gan: STEMS[gIdx],
      zhi: BRANCHES[zIdx],
      text: STEMS[gIdx] + BRANCHES[zIdx],
      ganWx: STEM_WX[gIdx],
      zhiWx: BRANCH_WX[zIdx],
      naYin: getNaYin(gIdx, zIdx)
    };
  }

  // 小运（阳男阴女自时柱顺推，阴男阳女自时柱逆推，虚岁1岁起第1步）
  function calcXiaoYun(hourGanIdx, hourZhiIdx, forward, virtualAge, dayGanIdx) {
    const step = Math.max(1, Number(virtualAge) || 1) * (forward ? 1 : -1);
    const gIdx = ((hourGanIdx + step) % 10 + 10) % 10;
    const zIdx = ((hourZhiIdx + step) % 12 + 12) % 12;
    const tenGod = dayGanIdx !== undefined ? getTenGod(dayGanIdx, gIdx) : '';
    return {
      ganIdx: gIdx,
      zhiIdx: zIdx,
      gan: STEMS[gIdx],
      zhi: BRANCHES[zIdx],
      text: STEMS[gIdx] + BRANCHES[zIdx],
      ganWx: STEM_WX[gIdx],
      zhiWx: BRANCH_WX[zIdx],
      tenGod
    };
  }

  function buildPillarObj(key, title, palaceRole, ganIdx, zhiIdx, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx) {
    const gan = STEMS[ganIdx];
    const zhi = BRANCHES[zhiIdx];
    const hidden = HIDDEN_STEMS[zhi].map(item => {
      const hIdx = STEMS.indexOf(item.gan);
      const tg = getTenGod(dayGanIdx, hIdx);
      return {
        gan: item.gan,
        wx: STEM_WX[hIdx],
        role: item.role,
        weight: item.weight,
        tenGod: tg,
        shortTenGod: TENGOD_SHORT[tg] || ''
      };
    });
    const isDay = key === 'day';
    const tenGod = isDay ? (gender === '女' ? '元女' : '元男') : getTenGod(dayGanIdx, ganIdx);
    const shortTenGod = TENGOD_SHORT[tenGod] || '';
    const shortTenGodPair = shortTenGod + (hidden[0] ? hidden[0].shortTenGod : '');
    const coreShenSha = getCoreShenSha(STEMS[dayGanIdx], yearZhi, dayZhi, zhi);
    const shenSha = shenShaCtx
      ? getClassicShenSha({ ...shenShaCtx, gan, zhi, pillarKey: key, dayGan: STEMS[dayGanIdx], yearZhi, dayZhi })
      : coreShenSha;
    return {
      key,
      title,
      palaceRole,
      ganIdx,
      zhiIdx,
      gan,
      zhi,
      text: gan + zhi,
      ganWx: STEM_WX[ganIdx],
      ganYy: STEM_YY[ganIdx],
      zhiWx: BRANCH_WX[zhiIdx],
      zhiYy: BRANCH_YY[zhiIdx],
      tenGod,
      shortTenGod,
      shortTenGodPair,
      hiddenStems: hidden,
      dayLifeStage: getLifeStage(dayGanIdx, zhiIdx),
      selfLifeStage: getLifeStage(ganIdx, zhiIdx),
      naYin: getNaYin(ganIdx, zhiIdx),
      xunKong: getXunKong(ganIdx, zhiIdx),
      coreShenSha,
      shenSha
    };
  }

  // ==================== 四、《穷通宝鉴》120 组十干十二月调候全库 ====================
  // 严格完整覆盖 10 日干 × 12 月令 = 120 组，绝无缺漏与敷衍 fallback

  const QIONGTONG_120 = {
    甲: {
      寅: { climate: '初春余寒', priority: ['丙', '癸'], classic: '初春甲木犹带余寒，首用丙火暄暖生发，次取癸水滋润，无丙则寒木难舒。', plain: '早春木气刚萌发，寒意未散，最需要温暖阳光提振生机，再配适量水分滋养根系，切忌湿冷压抑。' },
      卯: { climate: '仲春阳壮', priority: ['庚', '丁', '丙'], classic: '仲春甲木阳壮枝繁，先以庚金修剪成材，配丁火炼金泄秀，若局中水多仍喜丙火照暖。', plain: '盛春木气已经饱满，适合借助纪律、工具和适度打磨来塑形，同时通过清晰表达释放才华。' },
      辰: { climate: '季春土厚', priority: ['庚', '丁', '壬'], classic: '季春木气渐老而土旺，首用庚金劈甲引丁，次取壬水润土养木，忌燥土埋根。', plain: '暮春土气厚重，既要借外部规则和敲打保持锋芒，也要有活水滋润，避免陷入僵化保守。' },
      巳: { climate: '初夏火泄', priority: ['癸', '丁', '庚'], classic: '初夏火旺木气外泄，急用癸水调候润根，辅以庚金发水源、丁火吐秀。', plain: '初夏消耗开始加快，精力容易外散，首要任务是及时补水蓄能和稳住底盘，再谈向外输出。' },
      午: { climate: '仲夏炎燥', priority: ['癸', '丁', '庚'], classic: '仲夏火炎木枯，急以癸水救燥润根为先，庚金生水相助，丁火泄秀次之。', plain: '盛夏火气太烈，最容易心浮气躁、透支精力，必须先给生活和节奏降温补水，切忌硬撑硬拼。' },
      未: { climate: '季夏燥土', priority: ['癸', '丁', '庚'], classic: '季夏燥土焦木，先急用癸水润燥养根，木润之后再取丁火庚金成器。', plain: '伏暑土燥闷热，耐力容易在琐事里被耗干，需要源源不断的滋养与复盘沉淀，先把根润活。' },
      申: { climate: '初秋金肃', priority: ['庚', '丁', '壬'], classic: '初秋庚金司令，甲木受克，必用丁火制金护木，庚金劈甲引丁，壬水化杀养木。', plain: '入秋外部考核与竞争压力骤增，关键是用精准策略与专业作品把压力转化为勋章，刚柔相济。' },
      酉: { climate: '仲秋金极', priority: ['丁', '丙', '庚'], classic: '仲秋金锐木凋，首取丁火炼金护身，次用丙火驱寒，忌金重无火而伤木根。', plain: '深秋环境严苛、条框偏硬，最需要主动发光发热与灵巧应变去化解阻力，不能硬顶硬撞。' },
      戌: { climate: '季秋木凋', priority: ['庚', '丁', '壬'], classic: '季秋燥土深秋，木气渐收，用庚金劈木引丁火成器，并喜壬水润土不致枯槁。', plain: '晚秋气场收敛干燥，适合精简枝叶、专注核心专业打磨，同时留出学习充电的活水。' },
      亥: { climate: '初冬寒湿', priority: ['庚', '丁', '丙', '戊'], classic: '初冬水旺木浮，首用庚金劈甲引丁，必见丙火照暖解寒，水泛则须戊土培根。', plain: '入冬寒气与思虑加重，容易想得多、动得慢，最需要明确目标、阳光心态与扎实行动把暖意带进来。' },
      子: { climate: '仲冬严寒', priority: ['丁', '庚', '丙'], classic: '仲冬水冷木冻，非火不生，首重丁火配庚劈甲，兼喜丙火照暖解冻。', plain: '隆冬寒意最重，能量处于深藏蓄积阶段，格外需要热忱、贵人提点与温暖环境来破冰启动。' },
      丑: { climate: '季冬冻土', priority: ['丁', '庚', '丙'], classic: '季冬湿冻寒土，寒木向阳为急，必用丁火庚金及丙火融冰解冻，方能萌发。', plain: '岁末寒土冰封，前期积累往往显得慢热，一旦引入热源、行动力与明确主线，就能迎来厚积薄发。' }
    },
    乙: {
      寅: { climate: '初春余寒', priority: ['丙', '癸'], classic: '初春乙木柔嫩尚寒，急喜丙火照暖发荣，次用癸水滋润，寒暖得宜则花木欣荣。', plain: '初春柔木刚冒新芽，最喜欢明朗积极的氛围与温和滋养，环境越暖越容易打开格局。' },
      卯: { climate: '仲春欣荣', priority: ['丙', '癸'], classic: '仲春乙木当令，专喜丙火发荣吐艳，次配癸水滋润根苗，忌辛庚重克损姿。', plain: '盛春生命力舒展，只要有展示才华的舞台和持续学习的养分，就能以柔克刚、自然出彩。' },
      辰: { climate: '季春湿土', priority: ['癸', '丙', '戊'], classic: '季春阳气渐升土气渐厚，先取癸水润土滋根，次用丙火暄暖发荣。', plain: '暮春根基稳固，既需要细水长流的滋润保持灵活，也需要阳光照拂来提升可见度与影响力。' },
      巳: { climate: '初夏火燥', priority: ['癸', '丙'], classic: '初夏火势渐炎，乙木泄气怕枯，专用癸水润泽为急，见水则灵秀不燥。', plain: '初夏输出消耗大，最怕精力透支和心急焦虑，随时补充冷静思考与休整滋养最为关键。' },
      午: { climate: '仲夏烈暑', priority: ['癸', '丙'], classic: '仲夏炎火炙烤，花草首忌焦枯，急用癸水雨露救枯，水润之后再谈发荣。', plain: '盛夏节奏炽热，情绪和体力都容易过载，先稳住内在清凉与后备资源，才能稳稳走远。' },
      未: { climate: '季夏焦土', priority: ['癸', '丙'], classic: '季夏燥土无津，乙木虽有库根仍苦旱燥，急须癸水润土滋木，次配丙火。', plain: '伏夏外表稳重但内里偏干，需要及时吸收新知、结交润泽人脉，避免固步自封。' },
      申: { climate: '初秋金肃', priority: ['丙', '癸', '己'], classic: '初秋金司令，柔木畏克，先用丙火制金解寒，次用癸水滋木、己土培根。', plain: '入秋规矩与压力变重，最适合以温暖沟通、专业热度与灵活策略化解硬碰硬的摩擦。' },
      酉: { climate: '仲秋金锐', priority: ['癸', '丙', '丁'], classic: '仲秋金极旺，柔木受剪，先取癸水化金滋木，次取丙丁火制金护木。', plain: '深秋外部挑剔与竞争尖锐，借力智慧缓冲和表达输出去转危为机，能把修剪变成精致塑形。' },
      戌: { climate: '季秋燥土', priority: ['癸', '辛', '丙'], classic: '季秋燥土枯木，急用癸水润泽，再视局势配合丙火驱寒或辛金清局。', plain: '晚秋气场干燥易疲倦，先润养自身状态与核心技能，再去对外争取更大平台。' },
      亥: { climate: '初冬寒湿', priority: ['丙', '戊'], classic: '初冬水寒木湿，花草畏冰，急用丙火解冻照暖，水多再以戊土培根固土。', plain: '入冬容易多思忧虑、行动力偏冷，最需要主动靠近热情明亮的人和事，把脚步踩实。' },
      子: { climate: '仲冬冰寒', priority: ['丙', '戊'], classic: '仲冬寒水冰冻，乙木绝无生机，专取丙火寒谷回春，得丙照暖方能舒展。', plain: '隆冬寒意深重，核心解法是给自己点燃清晰热爱与行动力，走出独自内耗的低温区。' },
      丑: { climate: '季冬冻土', priority: ['丙', '癸'], classic: '季冬冻土寒湿，专取丙火融冰解冻，暖土回春则乙木自发。', plain: '岁末蛰伏积蓄，一旦获得明朗方向、暖心搭档或外部暖流，就能迅速破土抽枝。' }
    },
    丙: {
      寅: { climate: '初春木生', priority: ['壬', '庚'], classic: '初春木旺生丙，太阳喜壬水映照成辉，辅以庚金发水，木火水相映方显贵气。', plain: '早春热情正在上升，最怕一味冲刺而少了冷静复盘，配上理性规则与长远眼光最能放大格局。' },
      卯: { climate: '仲春印旺', priority: ['壬', '己'], classic: '仲春木极旺，火势过烈易燥，喜壬水既济辅映，水多兼顾己土制衡不湿木。', plain: '盛春助力与想法都多，容易热情过头，引入理性校准与务实落地机制就能既亮眼又稳当。' },
      辰: { climate: '季春土晦', priority: ['壬', '甲'], classic: '季春湿土易晦阳光，专用壬水泄土映日，辅以甲木疏土助火，光辉不掩。', plain: '暮春容易被繁杂琐事遮住光芒，需要抓大放小、理清主线，并用果断规划破除拖沓。' },
      巳: { climate: '初夏火旺', priority: ['壬', '庚', '癸'], classic: '初夏火旺得禄，炎势渐盛，必用壬水既济调候，庚金发水源，无壬次取癸水。', plain: '初夏干劲十足但容易急躁冒进，搭配冷静的数据思维、规则边界和财务储备才能走得稳。' },
      午: { climate: '仲夏炎极', priority: ['壬', '庚', '癸'], classic: '仲夏火势极炎，急须壬水济火解炎，庚金发水为源，无壬则以癸水代之。', plain: '盛夏能量爆棚却最忌火气上头，学会留白降温、听取冷静意见，能把锋芒变成持久成就。' },
      未: { climate: '季夏燥炎', priority: ['壬', '庚'], classic: '季夏燥土烈火，炎燥无津，专用壬水润燥降炎，庚金助水通源。', plain: '伏夏冲劲余温犹在而耐性易耗，定期停下来沉淀校准、重视现金流与实绩，最为稳妥。' },
      申: { climate: '初秋日斜', priority: ['壬', '戊'], classic: '初秋金水渐旺，太阳光渐敛，仍喜壬水映照成晖，若水势太旺则须戊土制衡。', plain: '入秋气场转入务实收成阶段，适合在理性框架下发挥个人影响力，注意别让杂念冲淡专注力。' },
      酉: { climate: '仲秋日落', priority: ['壬', '癸'], classic: '仲秋金旺水进，日落西山反喜壬水映光，无壬取癸，局中见木火扶身更佳。', plain: '深秋对外表达趋于内敛，依托团队协作与温和借力，反而能把专业光芒稳稳传递出去。' },
      戌: { climate: '季秋土晦', priority: ['甲', '壬'], classic: '季秋火入戌库，燥土重晦日光，首用甲木疏土生火，次取壬水映照成辉。', plain: '晚秋容易陷入自我设限或琐务缠身，主动开拓新知、找准核心抓手才能重新焕发活力。' },
      亥: { climate: '初冬水旺', priority: ['甲', '戊', '庚', '壬'], classic: '初冬水盛克火，太阳失势，急须甲木化水生火，次用戊土筑堤制水护日。', plain: '入冬外界压力与不确定性增多，关键是借学习成长与靠谱底盘把压力转化为支撑自己的能量。' },
      子: { climate: '仲冬寒极', priority: ['壬', '戊', '己', '甲'], classic: '仲冬水旺极寒，太阳弱势，宜戊己止水、甲木生火暖身，成势则仍喜壬水辅映。', plain: '隆冬寒意压身，切忌孤军奋战，先把根基扎稳、多用温暖正反馈给自己充电蓄势。' },
      丑: { climate: '季冬湿晦', priority: ['壬', '甲'], classic: '季冬寒湿晦日，首取甲木疏土生火，次配壬水辅映，令寒日重焕生机。', plain: '岁末环境偏冷偏闷，主动规划突破口、多做有温度的输出，能逐步驱散阴霾。' }
    },
    丁: {
      寅: { climate: '初春嫩木', priority: ['甲', '庚'], classic: '初春木嫩火相，灯烛之火专喜甲木续焰，更须庚金劈甲引丁，方能长明。', plain: '初春灵感初萌，需要持续深耕专业底料，并用硬核历练把想法劈开打磨，才华才能稳定发光。' },
      卯: { climate: '仲春湿木', priority: ['庚', '甲'], classic: '仲春乙木虽旺却偏湿，丁火必先用庚金劈甲，再以甲木引燃，方免湿木塞火。', plain: '盛春点子虽多但容易流于繁杂，先做减法提炼、狠心修剪枝节，核心亮点自然脱颖而出。' },
      辰: { climate: '季春湿土', priority: ['甲', '庚'], classic: '季春湿土晦火，丁火明度易减，首用甲木疏土续火，庚金劈甲为辅。', plain: '暮春容易在琐碎执行里消磨灵气，借清晰规划与果断取舍把杂务清开，专注力就回来了。' },
      巳: { climate: '初夏火旺', priority: ['甲', '庚'], classic: '初夏火旺，灯烛虽亮仍喜甲木为源、庚金劈甲，有薪则火久而不燥。', plain: '初夏状态积极且敏锐，记得不断补充底层认知与方法论，才能保持长久热情而不透支。' },
      午: { climate: '仲夏烈火', priority: ['壬', '庚', '癸'], classic: '仲夏火势太炎，丁火过烈易焚，急用壬水既济调候，庚金生水，癸水次之。', plain: '盛夏思绪急促、情绪容易紧绷，适当放慢节奏、用冷静制度与深思来平衡冲动，事半功倍。' },
      未: { climate: '季夏燥土', priority: ['甲', '壬', '庚'], classic: '季夏燥土晦炎，须甲木疏土引丁，壬水润燥降火，庚金劈甲生水。', plain: '伏夏既要防精力干耗，也要防钻牛角尖，一手补滋养降温，一手保专业精进，方得从容。' },
      申: { climate: '初秋金旺', priority: ['甲', '庚', '丙', '戊'], classic: '初秋金旺火退，灯烛急须甲木续燃，配庚劈甲、丙火助势，方成炼金大器。', plain: '入秋直面现实考题与硬核任务，只要底气足够、搭档给力，反而最适合打磨出高含金量作品。' },
      酉: { climate: '仲秋金盛', priority: ['甲', '庚', '丙', '戊'], classic: '仲秋金锐火衰，专赖甲木生丁、庚金劈甲，兼喜丙火助暖，无木则火微难继。', plain: '深秋外部要求高、细节严苛，先护好自身能量与学习源头，再稳步攻坚，最易赢得口碑。' },
      戌: { climate: '季秋燥晦', priority: ['甲', '戊', '庚'], classic: '季秋燥土重重易掩灯光，必用甲木疏土引火，庚金劈甲助燃，方能透光。', plain: '晚秋容易藏锋过深、别人看不见你的价值，借清晰作品和专业梳理把真本事亮出来。' },
      亥: { climate: '初冬寒水', priority: ['甲', '庚'], classic: '初冬水旺克火，灯烛风前易熄，专赖甲木化水生丁，庚金劈甲不可须臾离。', plain: '入冬外界波动容易让人焦虑退缩，把压力转成深度钻研的燃料，就能在寒夜里点亮长明灯。' },
      子: { climate: '仲冬严寒', priority: ['甲', '庚'], classic: '仲冬冰寒水极，丁火孤弱，必以甲木续薪、庚金劈甲为唯一生机。', plain: '隆冬节奏清冷，越是外部低谷越要守住核心手艺与长期积累，静待风起便能一鸣惊人。' },
      丑: { climate: '季冬冻土', priority: ['甲', '庚'], classic: '季冬寒湿冻土晦火，首取甲木疏土引丁，配庚金劈甲，方得星火燎原之势。', plain: '岁末虽显沉闷，但扎实打磨基本功、用务实方法解开卡点，后劲往往比别人更足。' }
    },
    戊: {
      寅: { climate: '初春寒土', priority: ['丙', '甲', '癸'], classic: '初春木旺克土且余寒未退，急用丙火照暖化煞，次用甲木疏土、癸水润泽。', plain: '初春肩上担子不轻且环境偏冷，最需要阳光心态与清晰远见来化解压力，再逐步梳理事务。' },
      卯: { climate: '仲春木克', priority: ['丙', '甲', '癸'], classic: '仲春木极旺而土虚，首急用丙火化木生土，次以甲木清局、癸水润土。', plain: '盛春外界推力与要求接踵而至，保持热忱与向上通道，就能把约束感化为稳步晋升的阶梯。' },
      辰: { climate: '季春土厚', priority: ['甲', '丙', '癸'], classic: '季春戊土得令而厚，无疏则顽，首用甲木疏劈，次用丙火照暖、癸水润泽。', plain: '暮春根基厚重可靠，最怕过于求稳而陷入惯性，主动引入新挑战与灵活变通就能打开新局。' },
      巳: { climate: '初夏火燥', priority: ['甲', '丙', '癸'], classic: '初夏火旺土渐燥，须甲木疏通、癸水润泽、丙火成势，燥湿相济方生万物。', plain: '初夏执行力强、做事果断，记得留出倾听和润色的空间，避免太硬太急导致沟通摩擦。' },
      午: { climate: '仲夏焦土', priority: ['壬', '甲', '丙'], classic: '仲夏烈火焦土，急用壬水润燥降暑，次用甲木疏土，无水则土焦不生。', plain: '盛夏责任感强却容易过度紧绷，及时引入灵活思维、资金活水与适度松弛，格局才更舒展。' },
      未: { climate: '季夏燥厚', priority: ['癸', '丙', '甲'], classic: '季夏炎土干裂，急须癸水润泽救燥，再配甲木疏土、丙火调气。', plain: '伏夏厚积薄发，最忌闷头硬扛，多吸收新鲜视角与柔和润泽的力量，做事会顺手很多。' },
      申: { climate: '初秋土泄', priority: ['丙', '癸', '甲'], classic: '初秋金司令泄土气，寒气渐起，先用丙火照暖生土，次用癸水润局、甲木疏土。', plain: '入秋产出与付出较多，消耗在不知不觉中加大，先照顾好自身精力补给与核心定力。' },
      酉: { climate: '仲秋金盗', priority: ['丙', '癸'], classic: '仲秋金旺盗土气，戊土虚寒，专取丙火暖土生身，癸水淘洗成秀。', plain: '深秋容易操心太多、能量外流，借温暖支持与清晰边界守住自身节奏，才能产出高质量成果。' },
      戌: { climate: '季秋燥顽', priority: ['甲', '丙', '癸'], classic: '季秋燥土重厚，首用甲木疏劈顽土，次取丙火照暖、癸水润燥。', plain: '晚秋原则性强、守成有力，适度拥抱变化与新工具，能把厚重积累转化成实实在在的跃升。' },
      亥: { climate: '初冬寒湿', priority: ['甲', '丙'], classic: '初冬水旺土寒，堤防易松，必用丙火照暖固土，甲木疏通生火为辅。', plain: '入冬环境流动变数多，先靠积极行动与温暖主心骨稳住阵脚，再顺势规划长期蓝图。' },
      子: { climate: '仲冬冰冻', priority: ['丙', '甲'], classic: '仲冬水旺土冻，万物蛰伏，急用丙火解冻回春，甲木疏土佐之。', plain: '隆冬外表沉静、内心容易顾虑偏多，找准热爱的方向果断动起来，暖意一来局面就活了。' },
      丑: { climate: '季冬寒湿', priority: ['丙', '甲'], classic: '季冬冻土泥冷，专赖丙火照暖解冻，辅以甲木疏土生火，无火则孤寒不发。', plain: '岁末积淀深厚但起步偏慢，多接触明亮高能的圈子与清晰目标，就能迅速打破沉闷。' }
    },
    己: {
      寅: { climate: '初春寒湿', priority: ['丙', '癸', '甲'], classic: '初春田园冰寒，急用丙火照暖解冻，次用癸水滋润、甲木疏土，方能育苗。', plain: '初春细腻务实但容易受环境低温影响，越是在温暖包容、有清晰指引的团队里越容易成长。' },
      卯: { climate: '仲春木旺', priority: ['甲', '癸', '丙'], classic: '仲春木盛克土，宜甲木清贵为官，配癸水润泽、丙火照暖，田园生机盎然。', plain: '盛春规则与机会并存，借力清晰流程、稳定滋养与温和热忱，能把精细活做出大价值。' },
      辰: { climate: '季春湿重', priority: ['丙', '癸', '甲'], classic: '季春湿土气重，先用丙火照暖去湿，次用癸水润泽、甲木疏通。', plain: '暮春稳重踏实却容易思虑过多，用明快的行动节奏打破犹豫，事情往往比想的更顺利。' },
      巳: { climate: '初夏渐燥', priority: ['癸', '丙'], classic: '初夏火炎土燥，田园怕干，首用癸水灌溉润泽，次配丙火不致晦暗。', plain: '初夏忙碌且操心，记得给自己留出喘息与滋养的空间，保持润泽心态才能持续照顾好全局。' },
      午: { climate: '仲夏酷旱', priority: ['癸', '丙'], classic: '仲夏酷暑焦土，稼穑急盼甘霖，首急用癸水润土救燥，丙火参配为辅。', plain: '盛夏节奏太紧容易焦灼，先补水降温、放慢决策步调，稳住松弛感反而效率更高。' },
      未: { climate: '季夏焦干', priority: ['癸', '丙'], classic: '季夏炎燥干土，必先用癸水润泽田园，水润之后再借丙火成化育之功。', plain: '伏夏包容力强但内里偏耗，及时补充灵活资源与新知，能让厚实积淀开出丰硕果实。' },
      申: { climate: '初秋渐寒', priority: ['丙', '癸'], classic: '初秋金泄土气、寒露将至，先用丙火照暖生身，次用癸水润泽田园。', plain: '入秋输出增多、气场转凉，既要给自己补充热忱与肯定，也要保持灵活细致的专业优势。' },
      酉: { climate: '仲秋土虚', priority: ['丙', '癸'], classic: '仲秋金旺盗土，田园寒瘦，专喜丙火暖土护身，癸水淘洗成秀。', plain: '深秋容易因追求完美而透支自己，先照顾好核心精力与暖心人脉，再做精雕细琢。' },
      戌: { climate: '季秋燥结', priority: ['甲', '丙', '癸'], classic: '季秋燥土板结，首用甲木疏土，次用丙火暖局、癸水润燥，土松而润方佳。', plain: '晚秋守旧惯性略重，主动引入外部活水与新方法松松土，原本的积累就能盘活变现。' },
      亥: { climate: '初冬湿寒', priority: ['丙', '甲', '戊'], classic: '初冬水寒土湿，急用丙火照暖驱寒，水旺则须戊土止水、甲木辅佐。', plain: '入冬容易心软纠结、被杂事牵着走，立稳边界加上主动热忱，就能迅速找回掌控感。' },
      子: { climate: '仲冬寒冻', priority: ['丙', '甲', '戊'], classic: '仲冬冻土无生气，急须丙火融冰解寒，辅以戊土固身、甲木引火。', plain: '隆冬内在温和却偏冷寂，需要明确的目标灯塔与可靠队友的帮衬，把潜能彻底唤醒。' },
      丑: { climate: '季冬泥冷', priority: ['丙', '甲', '戊'], classic: '季冬湿冷冻土，专赖丙火照暖回春，次取甲木疏通、戊土助身。', plain: '岁末沉稳耐熬，只要引入温暖热源与积极表达，就能从幕后耕耘走向台前丰收。' }
    },
    庚: {
      寅: { climate: '初春绝地', priority: ['戊', '甲', '壬', '丙', '丁'], classic: '初春木旺金绝，先须戊土生金、甲木疏土，再视寒暖配丙丁炼金或壬水淘洗。', plain: '初春环境变化快、底气还在蓄积阶段，先夯实依靠与学习沉淀，再借适度历练打磨成器。' },
      卯: { climate: '仲春财旺', priority: ['丁', '甲', '庚', '丙'], classic: '仲春木盛金弱，宜丁火炼金、甲木引丁，兼喜庚金助身，身强方能任财。', plain: '盛春机会和诱惑都多，关键是先练强自身硬实力并保持清晰目标，才能稳稳接住大单。' },
      辰: { climate: '季春土厚', priority: ['甲', '丁', '壬', '癸'], classic: '季春湿土厚重恐埋顽金，先用甲木疏土出金，次用丁火煅炼或壬癸淘洗。', plain: '暮春支持与包袱并存，别被安逸与旧习惯埋没锋芒，主动破局历练才能显露真材实料。' },
      巳: { climate: '初夏火炼', priority: ['壬', '戊', '丙', '丁'], classic: '初夏火旺金得长生却畏过炼，首用壬水制火淘金，次取戊土护身、丁火成器。', plain: '初夏挑战与历练密集，用冷静策略和专业沉淀稳住节奏，能把高压环境锻造成上升跳板。' },
      午: { climate: '仲夏烈熔', priority: ['壬', '癸'], classic: '仲夏火势极烈，庚金有熔毁之虞，急用壬水救金调候，无壬次取癸水。', plain: '盛夏外部催促与情绪火气都旺，最忌冲动硬刚，先降温冷静、以智取胜最为高明。' },
      未: { climate: '季夏燥脆', priority: ['丁', '甲', '壬'], classic: '季夏燥土脆金，宜丁火煅炼、甲木疏土引丁，亦喜壬水润燥护金。', plain: '伏夏既要保持淬炼锋芒，也要避免在枯燥重复里变脆变急，多留润泽与弹性空间。' },
      申: { climate: '初秋顽金', priority: ['丁', '甲'], classic: '初秋庚金得禄刚锐，顽铁非火不成器，必用丁火冶炼、甲木引丁为上格。', plain: '入秋行动力与决断力拉满，最需要高标准的目标、严师或硬核项目来淬炼，越磨越值钱。' },
      酉: { climate: '仲秋刚极', priority: ['丁', '甲', '丙'], classic: '仲秋羊刃当令金气极刚，专取丁火煅炼、甲木引火，次以丙火辅之，方成利剑。', plain: '深秋骨子里干脆利落，把这股锋锐投入到真正值得攻坚的事业里，切忌用在无谓争执上。' },
      戌: { climate: '季秋土埋', priority: ['甲', '壬'], classic: '季秋燥土重重恐掩金锋，先用甲木疏土出金，次用壬水淘洗润燥。', plain: '晚秋实力深藏但容易被保守环境束缚，主动打破信息差、用清晰表达展示锋芒尤为重要。' },
      亥: { climate: '初冬寒沉', priority: ['丁', '丙'], classic: '初冬水冷金寒，沉潜无光，必用丁火炼金成器，丙火照暖解冻。', plain: '入冬思路清晰冷静却偏慢热，多接触热情有冲劲的伙伴与舞台，能迅速把才华变现。' },
      子: { climate: '仲冬冰寒', priority: ['丁', '甲', '丙'], classic: '仲冬水旺极寒，金寒水冷，急用丙火解冻照暖、丁火炼金、甲木引火。', plain: '隆冬内敛克制，容易显得清冷疏离，主动传递温度与行动力，贵人与机遇就会向你靠拢。' },
      丑: { climate: '季冬冻土', priority: ['丙', '丁', '甲'], classic: '季冬寒土冻金，首用丙火融冰解冻，次用丁火炼金、甲木引火，方显锋芒。', plain: '岁末厚积于冰下，只要点燃清晰热忱并持续打磨核心专长，开春之后就能锋芒毕露。' }
    },
    辛: {
      寅: { climate: '初春寒弱', priority: ['己', '壬', '庚'], classic: '初春余寒未散而木旺，辛金珠玉弱，宜己土生金、壬水淘洗、庚金助势。', plain: '初春细腻敏锐但底气尚在蓄力，先找好稳妥托底与清爽表达方式，一步步建立自信。' },
      卯: { climate: '仲春木盛', priority: ['壬', '甲'], classic: '仲春木旺财重，辛金珠玉专喜壬水淘洗生辉，次用甲木疏土免浑浊。', plain: '盛春审美与洞察力敏锐，用流畅输出和清晰品味去连接机会，最容易赢得质感口碑。' },
      辰: { climate: '季春土埋', priority: ['壬', '甲'], classic: '季春湿土重恐掩珠光，先用壬水淘洗净尘，次用甲木疏土保清。', plain: '暮春容易被琐碎事务淹没灵气，学会清爽断舍离、保持核心专业透亮，价值自然凸显。' },
      巳: { climate: '初夏火克', priority: ['壬', '甲', '癸'], classic: '初夏火旺克金，珠玉畏烈火，急用壬水制火淘洗，甲木疏土、癸水次之。', plain: '初夏压力与催促变多，用从容优雅的理性应对去降温化解，最忌跟着外界一起焦虑。' },
      午: { climate: '仲夏销金', priority: ['壬', '己', '癸'], classic: '仲夏烈火炙烤，辛金极易受损，急用壬水救火淘金，己土泄火生金、癸水润之。', plain: '盛夏环境嘈杂火急，守住冷静思考与厚实后盾，就能把棘手局面处理得游刃有余。' },
      未: { climate: '季夏燥晦', priority: ['壬', '庚', '甲'], classic: '季夏燥土脆金掩光，急用壬水润燥淘洗，庚金发水、甲木疏土。', plain: '伏夏容易因过度挑剔而感到干涩疲惫，多引入活水灵感与轻松交流，整个人就通透了。' },
      申: { climate: '初秋金白', priority: ['壬', '甲', '戊'], classic: '初秋金旺水相，珠玉最喜壬水淘洗成金白水清之贵，辅以甲戊配局。', plain: '入秋气场清朗利落，特别适合把内在思考转化为清晰作品、精准表达或专业服务。' },
      酉: { climate: '仲秋建禄', priority: ['壬', '甲'], classic: '仲秋辛金得禄极旺，专喜壬水淘洗泄秀，无水则顽钝无光，甲木疏土辅之。', plain: '深秋专业底气十足，只要保持持续输出与开放沟通，避免孤芳自赏，就能光芒四射。' },
      戌: { climate: '季秋燥埋', priority: ['壬', '甲'], classic: '季秋燥土厚重易掩珠玉，首用壬水淘洗润燥，次用甲木疏土出清。', plain: '晚秋容易藏着掖着、不爱自我展示，多用简洁流畅的方式分享成果，贵人一眼就能看到你。' },
      亥: { climate: '初冬寒清', priority: ['壬', '丙'], classic: '初冬水旺珠清而气寒，在壬水淘洗之外，必借丙火照暖方不寒寂。', plain: '入冬清雅通透但略显清冷，多添几分热情主动与温暖互动，人缘与机遇会顺畅许多。' },
      子: { climate: '仲冬冰冻', priority: ['丙', '壬', '戊'], classic: '仲冬水冷冰封，珠玉冻沉，急用丙火解冻照暖，次配壬水淘洗、戊土护身。', plain: '隆冬思路极细却容易想多变冷，给自己营造温暖明朗的生活氛围，行动力自然回升。' },
      丑: { climate: '季冬寒晦', priority: ['丙', '壬', '戊', '己'], classic: '季冬寒湿冻土，首用丙火融冰解冻，次用壬水淘洗生辉，暖润相宜方显珍贵。', plain: '岁末静水流深，一旦借力明朗平台和积极发声打破冷场，精细品质立刻脱颖而出。' }
    },
    壬: {
      寅: { climate: '初春泄气', priority: ['庚', '丙', '戊'], classic: '初春木旺泄水，先用庚金发水源，次用丙火暖局、戊土筑堤，方免散漫。', plain: '初春想法发散快、行动容易铺得太开，先稳住持续补给与清晰边界，再热情推进。' },
      卯: { climate: '仲春水泄', priority: ['戊', '辛', '庚'], classic: '仲春木极盛而水势泄弱，先用戊土筑堤止泄，次用辛庚发水为源。', plain: '盛春才华与精力外放明显，关键是立好规矩与聚焦主航道，同时不断给自己充电蓄水。' },
      辰: { climate: '季春土阻', priority: ['甲', '庚'], classic: '季春土旺入库阻流，首用甲木疏土通流，次用庚金发源，水活则灵。', plain: '暮春容易遇到流程卡顿或沉闷停滞，用创造力与主动破局打通淤堵，水流就重新活络了。' },
      巳: { climate: '初夏涸源', priority: ['壬', '辛', '庚', '癸'], classic: '初夏火旺水绝，急用庚辛发水源，配壬癸比劫助流，方不致干涸。', plain: '初夏外界节奏偏快、消耗大，背靠靠谱团队与持续专业补给，能让你始终游刃有余。' },
      午: { climate: '仲夏炎旱', priority: ['癸', '庚', '辛'], classic: '仲夏烈暑水涸，急用癸水扶助、庚辛发水救旱，源远方能流长。', plain: '盛夏奔波辛劳且易心浮，先抓牢核心资源与冷静盟友，稳住现金流和体力底线。' },
      未: { climate: '季夏燥克', priority: ['辛', '甲'], classic: '季夏燥土克水，急用辛金化土发水，次用甲木疏土通流，方免受制干枯。', plain: '伏夏面对条框和压力时，用巧劲转化和创意疏通，比正面硬扛有效得多。' },
      申: { climate: '初秋水清', priority: ['戊', '丁'], classic: '初秋金白水清而势旺，首用戊土筑堤成湖，次用丁火暖局调候，刚柔得所。', plain: '入秋头脑通透、能量充沛，配上一个稳健务实的落地框架和长远目标，最能做成大事。' },
      酉: { climate: '仲秋金盛', priority: ['甲', '庚'], classic: '仲秋金旺水盛，反宜甲木泄秀导流、庚金辅配，无木导引则水旺无归。', plain: '深秋点子和底牌都足，最需要找到具体可落地的产品或作品出口，把潜能变成实绩。' },
      戌: { climate: '季秋燥堵', priority: ['甲', '丙'], classic: '季秋燥土重阻水流，首用甲木疏土通流，次用丙火照暖，流清气朗。', plain: '晚秋遇到僵局或阻力时，主动创新破题并保持阳光格局，往往能柳暗花明。' },
      亥: { climate: '初冬奔腾', priority: ['戊', '丙', '庚'], classic: '初冬建禄水势奔涌且寒，必用戊土筑堤止泛，丙火解冻暖局，方成大江气象。', plain: '入冬能量奔放、主见强，配好纪律护栏与温暖大局观，就能把豪情变成稳健版图。' },
      子: { climate: '仲冬寒泛', priority: ['戊', '丙'], classic: '仲冬羊刃水旺严寒，急须戊土筑堤定流、丙火照暖融冰，无火土则寒泛无归。', plain: '隆冬内在力量极强却容易偏激或冷峻，借务实自律与热忱担当收拢锋芒，格局极大。' },
      丑: { climate: '季冬冰冻', priority: ['丙', '丁', '甲'], classic: '季冬冻土寒水，冰封难行，急用丙火照暖解冻，丁火甲木辅之，水融则万物活。', plain: '岁末深藏不露、偏重观望，只要点燃热爱并勇敢迈出第一步，积蓄的势能会顺畅爆发。' }
    },
    癸: {
      寅: { climate: '初春泄寒', priority: ['辛', '丙'], classic: '初春木旺泄癸且寒气未消，先用辛金发水源，次用丙火照暖成甘霖。', plain: '初春细腻有悟性但能量偏轻，一边夯实底层学习补给，一边保持乐观暖意，成长极快。' },
      卯: { climate: '仲春水泄', priority: ['庚', '辛'], classic: '仲春木极盛泄水，专取庚辛发水源以继甘霖，忌燥土浊水。', plain: '盛春灵感消耗快，定期向高人请教、系统充电输入，才能让细腻才思源源不断。' },
      辰: { climate: '季春土混', priority: ['丙', '辛', '甲'], classic: '季春土旺易浊清流，宜辛金发水、甲木疏土，春寒未尽亦喜丙火照暖。', plain: '暮春容易陷入细节纠结与情绪内耗，理清原则、精简杂念，就能找回清澈通透的状态。' },
      巳: { climate: '初夏渐涸', priority: ['辛', '庚', '壬'], classic: '初夏火炎水弱，专取辛金发水源为急，无金生水则雨露易干。', plain: '初夏节奏加快时最容易透支心力，依托可靠系统与长辈贵人的支撑，能让你稳步前行。' },
      午: { climate: '仲夏枯竭', priority: ['庚', '辛', '壬', '癸'], classic: '仲夏炎旱，癸水至弱恐涸，急用庚辛发水、壬癸扶助，方能化旱为润。', plain: '盛夏对外界消耗极敏感，先守好精力和核心支持网，切忌被焦虑推着盲目奔跑。' },
      未: { climate: '季夏燥绝', priority: ['庚', '辛', '壬', '癸'], classic: '季夏燥土克水无津，急赖庚辛生水、壬癸助流，水润之后方显灵气。', plain: '伏夏处事谨慎却易感到干涩吃力，多靠近给你正反馈的师友与方法论，局面立刻舒展。' },
      申: { climate: '初秋渐寒', priority: ['丁', '丙'], classic: '初秋金白水清而秋凉初生，专取丁火暖局炼金，水暖方具化育生机。', plain: '入秋逻辑严密、学习吸收快，适度增加热忱表达与行动温度，能把好脑子变成好人缘。' },
      酉: { climate: '仲秋金清', priority: ['辛', '丙'], classic: '仲秋金旺水清，辛金发源、丙火照暖，金温水暖则灵秀非常。', plain: '深秋思路清澈、品味独到，配合开朗外向的表达与执行节奏，最容易在细分领域脱颖而出。' },
      戌: { climate: '季秋燥克', priority: ['辛', '甲', '壬', '癸'], classic: '季秋燥土克水，首用辛金化土生水，次用甲木疏土、壬癸助水，清流不绝。', plain: '晚秋遇到僵硬规则或压力时，用柔和技巧化阻力为助力，切忌硬碰硬消耗自己。' },
      亥: { climate: '初冬寒旺', priority: ['庚', '辛', '戊', '丁'], classic: '初冬水旺气寒，水泛宜戊土制之，更须丁火暖局、庚辛配局，寒水得暖方佳。', plain: '入冬洞察力强但容易想太多而裹足不前，立好清晰界限加上温暖行动，一切就会顺起来。' },
      子: { climate: '仲冬严冻', priority: ['丙', '辛'], classic: '仲冬严寒冰结，雨露成霜，急用丙火解冻照暖，辛金次之，无火则孤寒难舒。', plain: '隆冬内在清冷敏锐，最需要阳光积极的生活习惯与热情事业来暖身，把智慧真正用活。' },
      丑: { climate: '季冬寒冻', priority: ['丙', '丁'], classic: '季冬冻土严寒，急用丙火照暖融冰，丁火次之，得暖则冻水化甘霖。', plain: '岁末耐得住寂寞、藏得住深思，一旦借力温暖舞台与主动发声，就能迎来明显转机。' }
    }
  };

  // ==================== 五、干支生克合冲刑害全网识别引擎 ====================

  const STEM_COMBINE_MAP = {
    '甲己': { pair: '甲己', resultWx: '土', name: '甲己合土', desc: '中正之合' },
    '己甲': { pair: '甲己', resultWx: '土', name: '甲己合土', desc: '中正之合' },
    '乙庚': { pair: '乙庚', resultWx: '金', name: '乙庚合金', desc: '仁义之合' },
    '庚乙': { pair: '乙庚', resultWx: '金', name: '乙庚合金', desc: '仁义之合' },
    '丙辛': { pair: '丙辛', resultWx: '水', name: '丙辛合水', desc: '威制之合' },
    '辛丙': { pair: '丙辛', resultWx: '水', name: '丙辛合水', desc: '威制之合' },
    '丁壬': { pair: '丁壬', resultWx: '木', name: '丁壬合木', desc: '淫匿之合' },
    '壬丁': { pair: '丁壬', resultWx: '木', name: '丁壬合木', desc: '淫匿之合' },
    '戊癸': { pair: '戊癸', resultWx: '火', name: '戊癸合火', desc: '无情之合' },
    '癸戊': { pair: '戊癸', resultWx: '火', name: '戊癸合火', desc: '无情之合' }
  };

  const STEM_CLASH_PAIRS = new Set(['甲庚', '庚甲', '乙辛', '辛乙', '丙壬', '壬丙', '丁癸', '癸丁']);

  const BRANCH_LIUHE = {
    '子丑': '子丑合土', '丑子': '子丑合土',
    '寅亥': '寅亥合木', '亥寅': '寅亥合木',
    '卯戌': '卯戌合火', '戌卯': '卯戌合火',
    '辰酉': '辰酉合金', '酉辰': '辰酉合金',
    '巳申': '巳申合水', '申巳': '巳申合水',
    '午未': '午未合火土', '未午': '午未合火土'
  };

  const BRANCH_LIUCHONG = {
    '子午': '子午冲', '午子': '子午冲',
    '丑未': '丑未冲', '未丑': '丑未冲',
    '寅申': '寅申冲', '申寅': '寅申冲',
    '卯酉': '卯酉冲', '酉卯': '卯酉冲',
    '辰戌': '辰戌冲', '戌辰': '辰戌冲',
    '巳亥': '巳亥冲', '亥巳': '巳亥冲'
  };

  const BRANCH_LIUHAI = {
    '子未': '子未害', '未子': '子未害',
    '丑午': '丑午害', '午丑': '丑午害',
    '寅巳': '寅巳害', '巳寅': '寅巳害',
    '卯辰': '卯辰害', '辰卯': '卯辰害',
    '申亥': '申亥害', '亥申': '申亥害',
    '酉戌': '酉戌害', '戌酉': '酉戌害'
  };

  const BRANCH_ANHE = {
    '寅丑': '寅丑暗合', '丑寅': '寅丑暗合',
    '午亥': '午亥暗合', '亥午': '午亥暗合',
    '卯申': '卯申暗合', '申卯': '卯申暗合',
    '子巳': '子巳暗合', '巳子': '子巳暗合'
  };

  const SANHUI_LIST = [
    { members: ['寅', '卯', '辰'], wx: '木', name: '寅卯辰三会木局' },
    { members: ['巳', '午', '未'], wx: '火', name: '巳午未三会火局' },
    { members: ['申', '酉', '戌'], wx: '金', name: '申酉戌三会金局' },
    { members: ['亥', '子', '丑'], wx: '水', name: '亥子丑三会水局' }
  ];

  const SANHE_LIST = [
    { members: ['申', '子', '辰'], wx: '水', name: '申子辰三合水局', center: '子', sheng: '申', mu: '辰' },
    { members: ['亥', '卯', '未'], wx: '木', name: '亥卯未三合木局', center: '卯', sheng: '亥', mu: '未' },
    { members: ['寅', '午', '戌'], wx: '火', name: '寅午戌三合火局', center: '午', sheng: '寅', mu: '戌' },
    { members: ['巳', '酉', '丑'], wx: '金', name: '巳酉丑三合金局', center: '酉', sheng: '巳', mu: '丑' }
  ];

  const TOMB_CLASH_INFO = {
    '辰戌': '辰戌冲开水火之库',
    '戌辰': '辰戌冲开水火之库',
    '丑未': '丑未冲开金木之库',
    '未丑': '丑未冲开金木之库'
  };

  const PALACE_NAME_MAP = {
    year: '年柱祖上早年宫',
    month: '月柱父母事业宫',
    day: '日支夫妻配偶宫',
    hour: '时柱子女晚运宫',
    dayun: '十年大运',
    liunian: '当年流年',
    liuyue: '节气流月',
    liuri: '当日流日'
  };

  function getPalaceName(pillarKey) {
    if (!pillarKey) return '命盘宫位';
    if (PALACE_NAME_MAP[pillarKey]) return PALACE_NAME_MAP[pillarKey];
    if (String(pillarKey).startsWith('dayun_')) return '十年大运';
    if (String(pillarKey).startsWith('liunian_')) return '当年流年';
    if (String(pillarKey).startsWith('liuyue_')) return '节气流月';
    if (String(pillarKey).startsWith('liuri_')) return '当日流日';
    return '命盘宫位';
  }

  function getElementSeasonState(wx, monthZhi) {
    const mWx = BRANCH_WX[BRANCHES.indexOf(monthZhi)];
    if (mWx === wx) return { state: '旺', deLing: true, weight: 5, desc: '当令最旺' };
    if (WX_SHENG[mWx] === wx) return { state: '相', deLing: true, weight: 4, desc: '得令相生' };
    if (WX_SHENG[wx] === mWx) return { state: '休', deLing: false, weight: 3, desc: '功成退休' };
    if (WX_KE[wx] === mWx) return { state: '囚', deLing: false, weight: 2, desc: '耗力受囚' };
    return { state: '死', deLing: false, weight: 1, desc: '受令克制' };
  }

  const LIUHAI_DAMAGE_MAP = {
    '子未': '未中己土暗穿子中癸水，表层相安而内里消耗',
    '未子': '未中己土暗穿子中癸水，表层相安而内里消耗',
    '丑午': '午火暗穿丑中癸水与辛金，急躁与隐忍互相别扭',
    '午丑': '午火暗穿丑中癸水与辛金，急躁与隐忍互相别扭',
    '寅巳': '寅木生巳火却反遭巳中庚金暗损寅中甲木，付出多而回报感错位',
    '巳寅': '寅木生巳火却反遭巳中庚金暗损寅中甲木，付出多而回报感错位',
    '卯辰': '卯木旺气暗穿辰中戊土，理想节奏与现实规矩容易顶牛',
    '辰卯': '卯木旺气暗穿辰中戊土，理想节奏与现实规矩容易顶牛',
    '申亥': '申金生亥水同时暗穿亥中甲木，表面协作但理念各有坚持',
    '亥申': '申金生亥水同时暗穿亥中甲木，表面协作但理念各有坚持',
    '酉戌': '戌中丁火燥气暗炙酉中辛金，挑剔较真与情绪暗火容易互伤',
    '戌酉': '戌中丁火燥气暗炙酉中辛金，挑剔较真与情绪暗火容易互伤'
  };

  const ANHE_STEMS_MAP = {
    '寅丑': '寅中甲丙戊与丑中己辛癸形成多重藏干暗合',
    '丑寅': '寅中甲丙戊与丑中己辛癸形成多重藏干暗合',
    '午亥': '午中丁己与亥中壬甲形成丁壬与甲己双暗合',
    '亥午': '午中丁己与亥中壬甲形成丁壬与甲己双暗合',
    '卯申': '卯中乙木与申中庚金暗中乙庚相合',
    '申卯': '卯中乙木与申中庚金暗中乙庚相合',
    '子巳': '子中癸水与巳中戊土暗中戊癸相合',
    '巳子': '子中癸水与巳中戊土暗中戊癸相合'
  };

  function buildPalaceCollisionImpact(posA, posB, kind) {
    const pairSet = new Set([posA, posB].map(k => {
      if (String(k).startsWith('dayun_')) return 'dayun';
      if (String(k).startsWith('liunian_')) return 'liunian';
      if (String(k).startsWith('liuyue_')) return 'liuyue';
      if (String(k).startsWith('liuri_')) return 'liuri';
      return k;
    }));
    const has = (x) => pairSet.has(x);
    if (has('day') && has('month')) {
      return kind === 'clash'
        ? '牵动父母事业宫与夫妻配偶宫，现实中多体现为职场出差外派、岗位变动或工作节奏压到家庭相处，需要主动把工作压力留在门外。'
        : kind === 'harm'
          ? '父母事业宫与夫妻宫暗中较劲，常见事业规划、长辈期待与伴侣想法难以一步对齐，大事宜三方摊开沟通。'
          : '父母事业宫与夫妻宫气场互通，伴侣或家庭容易给主业带来实际托举，事业圈与生活圈衔接顺畅。';
    }
    if (has('year') && has('month')) {
      return kind === 'clash'
        ? '牵动祖上早年宫与父母事业宫，往往早年就离开出生地在外打拼，与原生家庭在择业观念上也容易各走各路。'
        : kind === 'harm'
          ? '早年家境与父母事业宫存在隐性拉扯，年轻时容易一边顾念家里意见一边想按自己方式闯荡。'
          : '祖上家风与父母事业宫彼此呼应，早年打下的基础与长辈人脉能顺手衔接到成年事业起步。';
    }
    if (has('day') && has('hour')) {
      return kind === 'clash'
        ? '牵动夫妻配偶宫与子女晚运宫，中后期容易围绕子女教育、下属团队管理或晚年居住安排产生节奏分歧，提早留出分工边界最省心。'
        : kind === 'harm'
          ? '夫妻宫与子女晚运宫略有暗耗，家庭分工和后期长期规划容易在细节上反复磨合。'
          : '夫妻宫与子女晚运宫相融，家庭凝聚力较强，另一半与子女或核心团队之间更容易形成默契。';
    }
    if (has('year') && has('day')) {
      return kind === 'clash'
        ? '牵动祖上早年宫与夫妻配偶宫，婚恋观念或生活习惯常与原生家族传统不同，适合独立组建小家庭、保持一碗汤的距离。'
        : kind === 'harm'
          ? '原生家庭与小家庭之间容易因生活小事产生隐形介怀，做好中间润滑与边界划分很关键。'
          : '原生家族与自身小家庭气场温和贴合，长辈与伴侣之间更容易彼此体谅。';
    }
    if (has('month') && has('hour')) {
      return kind === 'clash'
        ? '牵动父母事业宫与子女晚运宫，主业平台与副业资产或团队带教之间容易节奏冲突，阶段性需做主次取舍。'
        : kind === 'harm'
          ? '事业主线与后期布局之间藏着精力分配的别扭，既想守住大平台又想做个人长线作品，需要分阶段推进。'
          : '主业平台与长线作品、下属团队顺势联动，中年积累的专业口碑能稳稳沉淀到晚年。';
    }
    if (has('year') && has('hour')) {
      return kind === 'clash'
        ? '牵动早年祖上宫与晚运门户，人生前半程与后半程跨度大，往往中年以后走出与早年完全不同的地域或人生轨迹。'
        : '早年根基与晚年归宿遥相呼应，人生底色前后一贯，越到后期越能收拢早年种下的善缘。';
    }
    if (has('day')) {
      return kind === 'clash'
        ? '岁运直接冲动日支夫妻配偶宫，这段时间感情相处、居家居住环境或自身生活作息极易迎来变动与磨合，主动搬家出游或深度坦诚沟通能化解硬碰硬。'
        : kind === 'harm'
          ? '岁运与夫妻宫形成刑害，亲密关系里容易因工作疲惫或预期错位憋气，少翻旧账、多把需求直接说出口。'
          : '岁运合入夫妻配偶宫，有利于感情升温、明确关系承诺或改善居家生活品质。';
    }
    if (has('month')) {
      return kind === 'clash'
        ? '岁运冲动月柱父母事业宫，核心职场岗位、所在部门架构、合作模式或父母家事容易出现明显调整，宜顺势升级赛道。'
        : kind === 'harm'
          ? '岁运与父母事业宫发生刑害，工作协作和长辈沟通容易出现隐形阻力，签合同与谈分工务必把条款写清。'
          : '岁运合入父母事业宫，容易迎来靠谱合作方、岗位晋升或贵人牵线的新机会。';
    }
    if (has('hour')) {
      return kind === 'clash'
        ? '岁运冲动时柱子女晚运宫，涉及下属团队换血、子女学业动态、副业投资调整或远行变动，宜留足现金与精力余量。'
        : '岁运牵动子女晚运宫，有利于推进长期作品落地、收拢团队或照料子女成长。';
    }
    return kind === 'clash'
      ? '岁运冲动年柱祖上宫，多涉及长辈健康关怀、老家家事、异地奔波或早年朋友圈重启联系。'
      : '岁运牵动年柱祖上宫，容易获得长辈点拨、旧识牵线或重新梳理根基资源。';
  }

  function analyzeStemRoots(pillars, monthZhi, extraPillars = []) {
    const natalBranches = pillars.map(p => ({ key: p.key, title: p.title, zhi: p.zhi, hidden: p.hiddenStems }));
    const mZhi = monthZhi || (pillars[1] && pillars[1].zhi) || '寅';
    const allTargets = [...pillars, ...extraPillars];

    return allTargets.map((p, idx) => {
      const targetWx = p.ganWx;
      const isNatal = idx < pillars.length;
      const roots = [];
      for (const b of natalBranches) {
        for (const h of b.hidden) {
          if (h.wx === targetWx) {
            const isExact = h.gan === p.gan;
            const isTomb = '辰戌丑未'.includes(b.zhi);
            const rootTier = h.role === '本气'
              ? '本气强根'
              : (h.role === '中气'
                ? '中气真根'
                : (isTomb ? '墓库微根' : '余气微根'));
            roots.push({
              pillarKey: b.key,
              pillarTitle: b.title,
              zhi: b.zhi,
              hiddenGan: h.gan,
              role: h.role,
              exactSameStem: isExact,
              isTomb,
              rootTier,
              level: h.role === '本气' ? '本气强根' : (h.role === '中气' ? '中气根' : '余气微根')
            });
          }
        }
      }
      // 若为岁运柱，也检查自坐地支是否有根
      let selfTransitRoot = null;
      if (!isNatal) {
        const hit = p.hiddenStems.find(h => h.wx === targetWx);
        if (hit) {
          selfTransitRoot = {
            zhi: p.zhi,
            hiddenGan: hit.gan,
            role: hit.role,
            rootTier: hit.role === '本气' ? '本气强根' : (hit.role === '中气' ? '中气真根' : '余气微根')
          };
        }
      }

      const bestLevel = roots.some(r => r.role === '本气')
        ? '本气强根'
        : roots.some(r => r.role === '中气')
          ? '中气根'
          : roots.length > 0
            ? '余气微根'
            : '虚浮无根';

      const rootTier = roots.some(r => r.role === '本气')
        ? '本气强根'
        : roots.some(r => r.role === '中气')
          ? '中气真根'
          : roots.some(r => r.isTomb)
            ? '墓库微根'
            : roots.length > 0
              ? '余气微根'
              : '虚浮无根';

      const season = getElementSeasonState(targetWx, mZhi);
      const sitMainWx = p.hiddenStems[0] ? p.hiddenStems[0].wx : p.zhiWx;
      const isJieJiao = WX_KE[sitMainWx] === targetWx; // 坐下截脚
      const isSitSupport = sitMainWx === targetWx || WX_SHENG[sitMainWx] === targetWx; // 坐下通根或印生

      // 检查原局相邻天干生克合绊
      const neighbors = [];
      if (isNatal) {
        if (idx > 0) neighbors.push(pillars[idx - 1]);
        if (idx < pillars.length - 1) neighbors.push(pillars[idx + 1]);
      }
      const boundBy = neighbors.find(nb => Boolean(STEM_COMBINE_MAP[p.gan + nb.gan]));
      const clashedBy = neighbors.find(nb => STEM_CLASH_PAIRS.has(p.gan + nb.gan));
      const controlledBy = neighbors.find(nb => WX_KE[nb.ganWx] === targetWx);
      const helpedBy = neighbors.find(nb => nb.ganWx === targetWx || WX_SHENG[nb.ganWx] === targetWx);

      // 透明量化实力分（用于区分强旺有力 / 得根扎实 / 中和有托 / 力弱受制 / 虚浮无根）
      let score = 0;
      for (const r of roots) {
        const monthBoost = r.pillarKey === 'month' ? 1.5 : (r.pillarKey === 'day' ? 1.15 : 1.0);
        const base = r.role === '本气' ? 28 : (r.role === '中气' ? 16 : 8);
        score += Math.round(base * monthBoost);
      }
      if (selfTransitRoot) {
        score += selfTransitRoot.role === '本气' ? 22 : (selfTransitRoot.role === '中气' ? 12 : 6);
      }
      score += season.weight * 4; // 月令旺相休囚死 4~20
      if (isSitSupport) score += 8;
      if (isJieJiao) score -= 10;
      if (helpedBy) score += 6;
      if (boundBy) score -= 8;
      if (clashedBy) score -= 9;
      else if (controlledBy) score -= 5;

      let powerLabel = '中和有托';
      if (roots.length === 0 && !selfTransitRoot) {
        powerLabel = '虚浮无根';
      } else if (score >= 52 && (roots.some(r => r.role === '本气') || season.deLing)) {
        powerLabel = '强旺有力';
      } else if (score >= 34 && roots.some(r => r.role === '本气' || r.role === '中气')) {
        powerLabel = '得根扎实';
      } else if (score >= 22) {
        powerLabel = '中和有托';
      } else {
        powerLabel = '力弱受制';
      }

      const rootLocations = roots.map(r => `${r.pillarTitle}${r.zhi}${r.role}${r.hiddenGan}`);
      const rootWhereText = roots.length > 0
        ? `扎根在${roots.map(r => `${r.pillarTitle}${r.zhi}${r.role}`).join('、')}`
        : (selfTransitRoot ? `原局四支无根，仅靠自坐${p.zhi}${selfTransitRoot.role}微托` : '四柱地支皆无同类藏干通根');

      const modifiers = [];
      if (season.deLing) modifiers.push(`月令${mZhi}处于${season.state}气撑腰`);
      else modifiers.push(`月令${mZhi}处于${season.state}气偏弱`);
      if (isJieJiao) modifiers.push(`自坐${p.zhi}截脚克干`);
      else if (isSitSupport) modifiers.push(`自坐${p.zhi}得生助`);
      if (boundBy) modifiers.push(`旁见${boundBy.title}${boundBy.gan}相合牵绊`);
      if (clashedBy) modifiers.push(`受${clashedBy.title}${clashedBy.gan}正面冲克`);
      else if (controlledBy) modifiers.push(`受${controlledBy.title}${controlledBy.gan}贴身克制`);
      else if (helpedBy) modifiers.push(`得${helpedBy.title}${helpedBy.gan}生扶帮衬`);

      let plainLine = '';
      if (powerLabel === '虚浮无根') {
        plainLine = `${p.title}天干${p.gan}${p.tenGod}在原局四支全无根气，属于表面看得到却脚下踩空的虚浮之字，${modifiers.join('，')}，平时影响力偏轻，要等大运或流年地支补出${targetWx}根才能真正落地发力。`;
      } else if (powerLabel === '强旺有力') {
        plainLine = `${p.title}天干${p.gan}${p.tenGod}${rootWhereText}，${modifiers.join('，')}，根深蒂固且气势充足，属于全盘说话最算数的主力力量。`;
      } else if (powerLabel === '得根扎实') {
        plainLine = `${p.title}天干${p.gan}${p.tenGod}${rootWhereText}，${modifiers.join('，')}，脚下有实根托底，能在对应人生领域持续输出稳定作用。`;
      } else if (powerLabel === '中和有托') {
        plainLine = `${p.title}天干${p.gan}${p.tenGod}${rootWhereText}，${modifiers.join('，')}，根气不算厚重但尚有依托，顺运时能发挥专长、逆运时容易显得吃力。`;
      } else {
        plainLine = `${p.title}天干${p.gan}${p.tenGod}虽有微弱根苗，${rootWhereText}，但${modifiers.join('，')}，实际施展容易受掣肘，需借岁运生扶解困。`;
      }

      return {
        pillarKey: p.key,
        pillarTitle: p.title,
        isNatal,
        gan: p.gan,
        ganWx: targetWx,
        zhi: p.zhi,
        tenGod: p.tenGod,
        bestLevel,
        rootTier,
        powerLabel,
        powerScore: score,
        seasonState: season.state,
        selfLifeStage: p.selfLifeStage,
        isJieJiao,
        isSitSupport,
        boundBy: boundBy ? `${boundBy.title}${boundBy.gan}` : null,
        clashedBy: clashedBy ? `${clashedBy.title}${clashedBy.gan}` : null,
        roots,
        selfTransitRoot,
        rootLocations,
        rootWhereText: ensureZeroParens(rootWhereText),
        plainLine: ensureZeroParens(plainLine)
      };
    });
  }

  function summarizeStemPower(natalStemRoots) {
    const sorted = [...natalStemRoots].sort((a, b) => b.powerScore - a.powerScore);
    const mainForces = sorted.filter(s => s.powerLabel === '强旺有力' || s.powerLabel === '得根扎实').slice(0, 2);
    if (mainForces.length === 0 && sorted.length > 0) mainForces.push(sorted[0]);
    const weakFloating = sorted.filter(s => s.powerLabel === '虚浮无根' || s.powerLabel === '力弱受制');

    const mainText = mainForces.map(s => `${s.pillarTitle}${s.gan}${s.tenGod}`).join('与');
    const weakText = weakFloating.map(s => `${s.pillarTitle}${s.gan}${s.tenGod}`).join('、');

    const summaryPlain = ensureZeroParens(
      `全盘四干比下来，根基最稳、说话最算数的真主力是${mainText}，这股力量扎得深、气场足，主导着你日常最真实的行事底盘。` +
      (weakFloating.length > 0
        ? `相对而言，${weakText}脚下无根或受截脚合绊掣肘，属于天干表面热闹却暂时使不上全劲的字，真正要看它发威，往往要等大运或流年地支替它补出强根。`
        : '四柱天干个个都有地支根气呼应，全盘没有悬空漂浮的虚字，想法和现实落地的衔接度较高。')
    );

    return {
      mainForces,
      weakFloating,
      summaryPlain
    };
  }

  function analyzeInteractions(pillars, monthZhi) {
    const items = [];
    const n = pillars.length;
    const monthWx = BRANCH_WX[BRANCHES.indexOf(monthZhi)];

    // 统计各五行在当前柱群地支中的出现频次，用于判断地支六冲胜负
    const zhiWxCount = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    for (const p of pillars) {
      zhiWxCount[p.zhiWx] = (zhiWxCount[p.zhiWx] || 0) + (p.key === 'month' ? 2 : 1);
    }

    // 1. 天干五合与四冲/克
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = pillars[i];
        const b = pillars[j];
        const pairKey = a.gan + b.gan;
        const adjacent = (j === i + 1) || a.isTransit || b.isTransit;
        const palaceLink = `${getPalaceName(a.key)}与${getPalaceName(b.key)}`;
        if (STEM_COMBINE_MAP[pairKey]) {
          const info = STEM_COMBINE_MAP[pairKey];
          const canTransform = adjacent && (monthWx === info.resultWx) && a.key !== 'day' && b.key !== 'day';
          const state = canTransform ? '合化' : '合绊';
          const mechanism = state === '合化'
            ? `两干紧贴且月令${monthZhi}正是${info.resultWx}气当权，属于真合化，两股力量顺势拧成一股${info.resultWx}气发挥合力。`
            : `月令${monthZhi}并非${info.resultWx}气当旺或涉及日主本身，属于合绊牵制，${a.title}${a.gan}${a.tenGod}与${b.title}${b.gan}${b.tenGod}彼此挂念拉扯，两头都难全力施展。`;
          const realLifeImpact = buildPalaceCollisionImpact(a.key, b.key, 'combine');
          items.push({
            category: '天干合',
            type: state,
            name: `${info.name}${state === '合化' ? '成化' : '作绊'}`,
            positions: [a.key, b.key],
            labels: [`${a.title}${a.gan}`, `${b.title}${b.gan}`],
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(mechanism),
            realLifeImpact: ensureZeroParens(realLifeImpact),
            severity: state === '合化' ? 'positive' : 'neutral',
            detail: `${a.title}${a.gan}（${a.tenGod}）与${b.title}${b.gan}（${b.tenGod}）${info.name}，得月令${monthZhi}${monthWx}气势判定为${state}。`,
            plain: ensureZeroParens(
              state === '合化'
                ? `${palaceLink}天干顺势真合化为${info.resultWx}气，两股力量融为一体、方向更集中。${realLifeImpact}`
                : `${palaceLink}天干相合牵绊，${a.tenGod}与${b.tenGod}互相惦记制约，推进事情往往要先协调好两边诉求再动身。${realLifeImpact}`
            )
          });
        } else if (STEM_CLASH_PAIRS.has(pairKey)) {
          const aWin = WX_KE[a.ganWx] === b.ganWx;
          const attacker = aWin ? a : b;
          const defender = aWin ? b : a;
          const mechanism = `${attacker.title}${attacker.gan}${attacker.ganWx}正面克制${defender.title}${defender.gan}${defender.ganWx}，同性相斥火药味偏明面，谁脚下通根深、得月令撑腰，谁在碰撞里就占上风。`;
          const realLifeImpact = buildPalaceCollisionImpact(a.key, b.key, 'clash');
          items.push({
            category: '天干冲克',
            type: '天干四冲',
            name: `${a.gan}${b.gan}相冲`,
            positions: [a.key, b.key],
            labels: [`${a.title}${a.gan}`, `${b.title}${b.gan}`],
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(mechanism),
            realLifeImpact: ensureZeroParens(realLifeImpact),
            severity: 'warn',
            detail: `${a.title}${a.gan}（${a.tenGod}）与${b.title}${b.gan}（${b.tenGod}）同性相克成冲，表层立场与理念容易正面碰撞。`,
            plain: ensureZeroParens(`${palaceLink}天干正面冲克，${attacker.tenGod}直压${defender.tenGod}，想法、规矩或面子容易摆在台面上硬碰硬。${realLifeImpact}`)
          });
        }
      }
    }

    // 2. 地支三会与三合/半合/拱合
    const zhiEntries = pillars.map(p => ({ key: p.key, title: p.title, zhi: p.zhi }));
    const zhiSet = new Set(zhiEntries.map(x => x.zhi));

    for (const sh of SANHUI_LIST) {
      if (sh.members.every(m => zhiSet.has(m))) {
        const matched = zhiEntries.filter(x => sh.members.includes(x.zhi));
        const palaceLink = matched.map(m => getPalaceName(m.key)).join('、');
        const mechanism = `三支凑齐一方专气，是全盘凝聚力最强的真助合局，会大幅抬高${sh.wx}气在整个命局的话语权。`;
        items.push({
          category: '地支三会',
          type: '三会',
          name: sh.name,
          positions: matched.map(m => m.key),
          labels: matched.map(m => `${m.title}${m.zhi}`),
          palaceLink: ensureZeroParens(palaceLink),
          mechanism: ensureZeroParens(mechanism),
          realLifeImpact: ensureZeroParens(`多宫位资源高度抱团向${sh.wx}气集中，团队协作或行业势能极强，但也要防止单边气势过盛失衡。`),
          severity: 'positive',
          detail: `${matched.map(m => m.title + m.zhi).join('、')}集齐${sh.name}，一方专气极盛。`,
          plain: ensureZeroParens(`${palaceLink}聚成${sh.wx}气一方大势，同类资源与人脉高度凝聚，优势突出但也要留意气势偏重。`)
        });
      }
    }

    const fullSanheWx = new Set();
    for (const sh of SANHE_LIST) {
      if (sh.members.every(m => zhiSet.has(m))) {
        fullSanheWx.add(sh.wx);
        const matched = zhiEntries.filter(x => sh.members.includes(x.zhi));
        const palaceLink = matched.map(m => getPalaceName(m.key)).join('、');
        const isTrueTransform = monthWx === sh.wx || WX_SHENG[monthWx] === sh.wx;
        const mechanism = isTrueTransform
          ? `长生、帝旺中神与墓库齐聚且得月令助势，属于真合化增力，${sh.wx}气能量成倍放大。`
          : `三支虽齐聚成局但月令未直接助${sh.wx}，属于合作抱团态势，相关宫位遇事容易联动响应。`;
        items.push({
          category: '地支三合',
          type: '三合',
          name: sh.name,
          positions: matched.map(m => m.key),
          labels: matched.map(m => `${m.title}${m.zhi}`),
          palaceLink: ensureZeroParens(palaceLink),
          mechanism: ensureZeroParens(mechanism),
          realLifeImpact: ensureZeroParens('多个生活板块形成利益与情感同盟，借团队、平台或家人协同推进大事往往事半功倍。'),
          severity: 'positive',
          detail: `${matched.map(m => m.title + m.zhi).join('、')}聚成${sh.name}，力量抱团联动。`,
          plain: ensureZeroParens(`${palaceLink}形成三合抱团合力，相关宫位之间协同感强，借团队与平台协作往往事半功倍。`)
        });
      } else {
        const hasCenter = zhiSet.has(sh.center);
        const hasSheng = zhiSet.has(sh.sheng);
        const hasMu = zhiSet.has(sh.mu);
        if (hasCenter && hasSheng) {
          const matched = zhiEntries.filter(x => x.zhi === sh.sheng || x.zhi === sh.center);
          const palaceLink = matched.map(m => getPalaceName(m.key)).join('与');
          items.push({
            category: '地支半合',
            type: '生地半合',
            name: `${sh.sheng}${sh.center}半合${sh.wx}`,
            positions: matched.map(m => m.key),
            labels: matched.map(m => `${m.title}${m.zhi}`),
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(`有中神${sh.center}坐镇且得生地${sh.sheng}源头相生，属于真助增力型半合，能实打实抬升${sh.wx}气，若逢岁运见${sh.mu}更能凑全三合大局。`),
            realLifeImpact: ensureZeroParens(buildPalaceCollisionImpact(matched[0].key, matched[1].key, 'combine')),
            severity: 'positive',
            detail: `${matched.map(m => m.title + m.zhi).join('、')}成生地半合${sh.wx}局，增助${sh.wx}气。`,
            plain: ensureZeroParens(`${palaceLink}成生地半合${sh.wx}局，属于真助增力，彼此呼应配合，容易在合作或资源整合中形成小闭环。`)
          });
        }
        if (hasCenter && hasMu) {
          const matched = zhiEntries.filter(x => x.zhi === sh.center || x.zhi === sh.mu);
          const palaceLink = matched.map(m => getPalaceName(m.key)).join('与');
          items.push({
            category: '地支半合',
            type: '墓地半合',
            name: `${sh.center}${sh.mu}半合${sh.wx}`,
            positions: matched.map(m => m.key),
            labels: matched.map(m => `${m.title}${m.zhi}`),
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(`中神${sh.center}与墓库${sh.mu}相合，力量偏向沉淀收拢，虽不如生地半合冲劲足，但擅长把零散成果存进底盘。`),
            realLifeImpact: ensureZeroParens(buildPalaceCollisionImpact(matched[0].key, matched[1].key, 'combine')),
            severity: 'positive',
            detail: `${matched.map(m => m.title + m.zhi).join('、')}成墓地半合${sh.wx}局，气机向${sh.wx}收束。`,
            plain: ensureZeroParens(`${palaceLink}成墓地半合${sh.wx}局，擅长把零散进展沉淀收拢，适合做长期复盘与家底积累。`)
          });
        }
        if (!hasCenter && hasSheng && hasMu) {
          const matched = zhiEntries.filter(x => x.zhi === sh.sheng || x.zhi === sh.mu);
          const palaceLink = matched.map(m => getPalaceName(m.key)).join('与');
          items.push({
            category: '地支拱合',
            type: '拱合',
            name: `${sh.sheng}${sh.mu}拱${sh.center}${sh.wx}`,
            positions: matched.map(m => m.key),
            labels: matched.map(m => `${m.title}${m.zhi}`),
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(`生库两头到位却虚拱中间的${sh.center}字，平时力量潜伏待发，一旦大运流年走到${sh.center}字填实，整股${sh.wx}气机会会突然兑现。`),
            realLifeImpact: ensureZeroParens('相关宫位平时看着不显山露水，但暗中留着待激活的伏笔，逢对应年份填实往往突然提速。'),
            severity: 'neutral',
            detail: `${matched.map(m => m.title + m.zhi).join('、')}暗拱中神${sh.center}，待岁运填实${sh.center}则合局大发。`,
            plain: ensureZeroParens(`${palaceLink}暗中虚拱${sh.center}字，留着一个待补全的契机位，一旦走到对应年份或月份填实，合作与机会会突然加速。`)
          });
        }
      }
    }

    // 3. 地支两两：六合、六冲（含胜负与墓库冲开）、六害、暗合、二刑/自刑
    const seenPairs = new Set();
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = pillars[i];
        const b = pillars[j];
        const pair = a.zhi + b.zhi;
        const posSig = `${a.key}-${b.key}`;
        const palaceLink = `${getPalaceName(a.key)}与${getPalaceName(b.key)}`;

        if (BRANCH_LIUHE[pair]) {
          const heName = BRANCH_LIUHE[pair];
          const isHeKe = ['子丑', '丑子', '卯戌', '戌卯', '巳申', '申巳'].includes(pair);
          const mechanism = isHeKe
            ? `属于合中带克，两支虽然相互吸引拉近距离，但彼此原藏干各有折损牵制，容易出现既舍不得放手又暗中较劲的合绊感。`
            : `属于生合增力，两支气场顺畅相融，彼此给对方托底助力，也有利于缓和盘面其他冲克带来的动荡。`;
          const realLifeImpact = buildPalaceCollisionImpact(a.key, b.key, 'combine');
          items.push({
            category: '地支六合',
            type: '六合',
            name: heName,
            positions: [a.key, b.key],
            labels: [`${a.title}${a.zhi}`, `${b.title}${b.zhi}`],
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(mechanism),
            realLifeImpact: ensureZeroParens(realLifeImpact),
            severity: 'positive',
            detail: `${a.title}${a.zhi}与${b.title}${b.zhi}成${heName}，${isHeKe ? '属合中带绊' : '属生合增助'}。`,
            plain: ensureZeroParens(`${palaceLink}地支成${heName}，${mechanism}${realLifeImpact}`)
          });
        }
        if (BRANCH_LIUCHONG[pair]) {
          const isTomb = Boolean(TOMB_CLASH_INFO[pair]);
          let mechanism = '';
          if (isTomb) {
            const released = [...a.hiddenStems.slice(1), ...b.hiddenStems.slice(1)]
              .map(h => `${h.gan}${h.tenGod}`)
              .join('、');
            mechanism = `四墓库正面相冲，本气土气越冲越旺，同时把库里深藏的${released || '中余藏干'}全部震开释放出来，属于冲开宝库与洗牌变现并存之象。`;
          } else {
            const aSeason = getElementSeasonState(a.zhiWx, monthZhi);
            const bSeason = getElementSeasonState(b.zhiWx, monthZhi);
            const aPower = aSeason.weight * 3 + (zhiWxCount[a.zhiWx] || 1) * 2 + (a.key === 'month' ? 5 : 0);
            const bPower = bSeason.weight * 3 + (zhiWxCount[b.zhiWx] || 1) * 2 + (b.key === 'month' ? 5 : 0);
            const winner = aPower >= bPower ? a : b;
            const loser = aPower >= bPower ? b : a;
            const isYiMa = ['寅申', '申寅', '巳亥', '亥巳'].includes(pair);
            const loserRoot = loser.hiddenStems[0] ? `${loser.hiddenStems[0].gan}${loser.hiddenStems[0].tenGod}` : loser.zhiWx;
            if (Math.abs(aPower - bPower) <= 2) {
              mechanism = `${a.title}${a.zhi}与${b.title}${b.zhi}势均力敌、两败俱震，双方藏干根气都会松动${isYiMa ? '，且属于驿马逢冲，主奔波出差与地域移动' : ''}。`;
            } else {
              mechanism = `${winner.title}${winner.zhi}仗着${winner.key === 'month' ? '月令提纲当权' : '旺气与党众占优'}压制${loser.title}${loser.zhi}，直接冲伤了${loser.title}里${loserRoot}的根气${isYiMa ? '，同时激起驿马奔波走动之象' : ''}。`;
            }
          }
          const realLifeImpact = buildPalaceCollisionImpact(a.key, b.key, 'clash');
          items.push({
            category: isTomb ? '墓库冲开' : '地支六冲',
            type: isTomb ? '墓库冲' : '六冲',
            name: isTomb ? `${BRANCH_LIUCHONG[pair]}开库` : BRANCH_LIUCHONG[pair],
            positions: [a.key, b.key],
            labels: [`${a.title}${a.zhi}`, `${b.title}${b.zhi}`],
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(mechanism),
            realLifeImpact: ensureZeroParens(realLifeImpact),
            severity: 'risk',
            detail: `${a.title}${a.zhi}与${b.title}${b.zhi}成${BRANCH_LIUCHONG[pair]}${isTomb ? '，属四库相冲、冲开墓库藏干' : '，动荡变动之力明显'}。`,
            plain: ensureZeroParens(`${palaceLink}相冲：${mechanism}${realLifeImpact}`)
          });
        }
        if (BRANCH_LIUHAI[pair]) {
          const dmg = LIUHAI_DAMAGE_MAP[pair] || '暗中互穿消耗彼此藏干元气';
          const realLifeImpact = buildPalaceCollisionImpact(a.key, b.key, 'harm');
          items.push({
            category: '地支六害',
            type: '六害',
            name: BRANCH_LIUHAI[pair],
            positions: [a.key, b.key],
            labels: [`${a.title}${a.zhi}`, `${b.title}${b.zhi}`],
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(`${dmg}，不像六冲那样直接掀桌子，而是藏在日常里的隐性内耗与期待错位。`),
            realLifeImpact: ensureZeroParens(realLifeImpact),
            severity: 'warn',
            detail: `${a.title}${a.zhi}与${b.title}${b.zhi}成${BRANCH_LIUHAI[pair]}，${dmg}。`,
            plain: ensureZeroParens(`${palaceLink}见${BRANCH_LIUHAI[pair]}：${dmg}。${realLifeImpact}`)
          });
        }
        if (BRANCH_ANHE[pair]) {
          const secret = ANHE_STEMS_MAP[pair] || '地支藏干私下暗合';
          const realLifeImpact = buildPalaceCollisionImpact(a.key, b.key, 'combine');
          items.push({
            category: '地支暗合',
            type: '暗合',
            name: BRANCH_ANHE[pair],
            positions: [a.key, b.key],
            labels: [`${a.title}${a.zhi}`, `${b.title}${b.zhi}`],
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(`${secret}，表面看不显眼，实则在台面底下形成隐秘共识或幕后助力。`),
            realLifeImpact: ensureZeroParens(realLifeImpact),
            severity: 'neutral',
            detail: `${a.title}${a.zhi}与${b.title}${b.zhi}构成${BRANCH_ANHE[pair]}，${secret}。`,
            plain: ensureZeroParens(`${palaceLink}构成${BRANCH_ANHE[pair]}：${secret}，很多事适合在台下先沟通妥当再公开落定。`)
          });
        }

        // 子卯无礼之刑
        if ((a.zhi === '子' && b.zhi === '卯') || (a.zhi === '卯' && b.zhi === '子')) {
          const realLifeImpact = buildPalaceCollisionImpact(a.key, b.key, 'harm');
          items.push({
            category: '地支相刑',
            type: '无礼之刑',
            name: '子卯相刑',
            positions: [a.key, b.key],
            labels: [`${a.title}${a.zhi}`, `${b.title}${b.zhi}`],
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens('子水本生卯木，却因水木过旺或失度而变成生中带刑，暗损沟通分寸与体面。'),
            realLifeImpact: ensureZeroParens(realLifeImpact),
            severity: 'warn',
            detail: `${a.title}${a.zhi}与${b.title}${b.zhi}成子卯相刑，水木相生过旺而生分寸失当。`,
            plain: ensureZeroParens(`${palaceLink}见子卯相刑，亲近的人之间尤其要注意边界与礼节，别因为太熟而口无遮拦。${realLifeImpact}`)
          });
        }
        // 自刑：辰辰、午午、酉酉、亥亥
        if (a.zhi === b.zhi && '辰午酉亥'.includes(a.zhi) && !seenPairs.has('self-' + posSig)) {
          seenPairs.add('self-' + posSig);
          const realLifeImpact = buildPalaceCollisionImpact(a.key, b.key, 'harm');
          items.push({
            category: '地支自刑',
            type: '自刑',
            name: `${a.zhi}${b.zhi}自刑`,
            positions: [a.key, b.key],
            labels: [`${a.title}${a.zhi}`, `${b.title}${b.zhi}`],
            palaceLink: ensureZeroParens(palaceLink),
            mechanism: ensureZeroParens(`两座同字地支重叠叠加，同类气场过犹不及，容易在自己心里反复拧巴、跟自己较真。`),
            realLifeImpact: ensureZeroParens(realLifeImpact),
            severity: 'warn',
            detail: `${a.title}${a.zhi}与${b.title}${b.zhi}构成${a.zhi}${b.zhi}自刑，主自我纠结或反复较真。`,
            plain: ensureZeroParens(`${palaceLink}见${a.zhi}${b.zhi}自刑，遇事最怕在细节里反复内耗，定好止损点就果断往前走。${realLifeImpact}`)
          });
        }
      }
    }

    // 4. 三刑（寅巳申、丑戌未）及二刑
    const sanXingDefs = [
      { members: ['寅', '巳', '申'], name: '寅巳申三刑', type: '无恩之刑', pairs: [['寅', '巳'], ['巳', '申']] },
      { members: ['丑', '戌', '未'], name: '丑戌未三刑', type: '恃势之刑', pairs: [['丑', '戌'], ['戌', '未'], ['丑', '未']] }
    ];
    for (const sx of sanXingDefs) {
      if (sx.members.every(m => zhiSet.has(m))) {
        const matched = zhiEntries.filter(x => sx.members.includes(x.zhi));
        const palaceLink = matched.map(m => getPalaceName(m.key)).join('、');
        const mechanism = sx.name === '寅巳申三刑'
          ? '寅木、巳火与申金三方循环互刑，既带驿马奔波又暗伤寅中甲木与巳中丙火，多方诉求互相顶牛。'
          : '丑、戌、未三土库连环相刑，土势陡增且暗损库中水木金火杂气，容易因利益分配或固执己见生出拉锯。';
        items.push({
          category: '地支三刑',
          type: sx.type,
          name: sx.name,
          positions: matched.map(m => m.key),
          labels: matched.map(m => `${m.title}${m.zhi}`),
          palaceLink: ensureZeroParens(palaceLink),
          mechanism: ensureZeroParens(mechanism),
          realLifeImpact: ensureZeroParens('多方事务与人际诉求互相拉扯，凡事按规矩签清白纸黑字、给自己留出缓冲余地最稳妥。'),
          severity: 'risk',
          detail: `${matched.map(m => m.title + m.zhi).join('、')}集齐${sx.name}，力量互相挤压折损，变动和压力感偏强。`,
          plain: ensureZeroParens(`${palaceLink}聚齐${sx.name}：${mechanism}凡事留出缓冲余地并按章办事最稳妥。`)
        });
      } else {
        for (const [m1, m2] of sx.pairs) {
          if (zhiSet.has(m1) && zhiSet.has(m2)) {
            if (m1 === '丑' && m2 === '未') continue;
            const matched = zhiEntries.filter(x => x.zhi === m1 || x.zhi === m2);
            const palaceLink = matched.map(m => getPalaceName(m.key)).join('与');
            const realLifeImpact = matched.length >= 2 ? buildPalaceCollisionImpact(matched[0].key, matched[1].key, 'harm') : '推进事项时难免多几轮磨合。';
            items.push({
              category: '地支相刑',
              type: sx.type,
              name: `${m1}${m2}相刑`,
              positions: matched.map(m => m.key),
              labels: matched.map(m => `${m.title}${m.zhi}`),
              palaceLink: ensureZeroParens(palaceLink),
              mechanism: ensureZeroParens(`${m1}与${m2}互刑摩擦，藏干之间互相挤压消耗，事情往往要经过一轮反复打磨才能定型。`),
              realLifeImpact: ensureZeroParens(realLifeImpact),
              severity: 'warn',
              detail: `${matched.map(m => m.title + m.zhi).join('、')}构成${m1}${m2}相刑，暗含磨合与折腾之象。`,
              plain: ensureZeroParens(`${palaceLink}见${m1}${m2}相刑，推进事项时难免多几轮磨合，耐心拆解反而能打磨得更扎实。${realLifeImpact}`)
            });
          }
        }
      }
    }

    return items;
  }

  // ==================== 六、《子平真诠》月令格局与成败救应引擎 ====================

  const PATTERN_RULES = {
    正官格: {
      xiang: ['财星', '印星'],
      ji: ['伤官', '七杀'],
      rescue: '官逢伤克喜印星制伤护官，官杀混杂喜去杀留官或合杀留官',
      plainCore: '做事讲规矩、重信誉、有边界感，适合在规范清晰的平台或专业体系里稳步积累口碑与职权。'
    },
    七杀格: {
      xiang: ['食神', '正印', '偏印'],
      ji: ['财星党杀', '枭神夺食'],
      rescue: '杀重有食神制杀则威权显扬，或得印星化杀生身则险中成贵；若食神制杀遇偏印夺食，急须财星制印护食',
      plainCore: '骨子里有魄力、抗压强，遇上越难啃的硬骨头越能激发出斗志，关键是把锋芒引导到有章法的目标上。'
    },
    正印格: {
      xiang: ['正官', '七杀', '比劫'],
      ji: ['财星破印'],
      rescue: '印格最喜官杀生印成官印相生，若遇财重破印，急须比劫制财护印或官星通财生印',
      plainCore: '内心沉稳重情义，学习吸收与统筹归纳能力强，自带长辈贵人缘，适合深耕专业、教研、管理与长期信任型事业。'
    },
    偏印格: {
      xiang: ['偏财', '正财', '七杀'],
      ji: ['食神受夺'],
      rescue: '偏印格透偏财则去枭存清，或配七杀成杀印相生；若局中有食神，忌枭神直接夺食而无财解救',
      plainCore: '洞察力敏锐、视角独特，擅长在冷门领域、技术研发、策略筹划里找到别人看不见的切口。'
    },
    正财格: {
      xiang: ['正官', '食神', '伤官'],
      ji: ['比肩', '劫财'],
      rescue: '财旺喜食伤生财或官星护财，若遇比劫争财，急须官杀制劫或食伤化劫生财',
      plainCore: '务实讲效率、重视实打实的产出与财务安全感，一步一个脚印积累资源，擅长精打细算与稳健经营。'
    },
    偏财格: {
      xiang: ['正官', '食神', '伤官'],
      ji: ['比肩', '劫财'],
      rescue: '偏财喜食伤生发、官星护财，遇比劫夺财须官杀镇住或食伤通关转生',
      plainCore: '视野开阔、对市场风口和资源整合反应敏锐，慷慨大气、擅长盘活人脉与做大业务盘面。'
    },
    食神格: {
      xiang: ['正财', '偏财', '七杀'],
      ji: ['偏印'],
      rescue: '食神生财最为安稳秀气，食神制杀则显威望；最忌偏印夺食，遇之必赖偏财制印救应',
      plainCore: '性格温和从容、自带好品味与专业匠心，擅长靠一技之长、内容创作、产品打磨自然生财。'
    },
    伤官格: {
      xiang: ['正印', '偏印', '正财', '偏财'],
      ji: ['正官'],
      rescue: '伤官佩印能收束锋芒成大器，伤官生财能把创意直接变现；最忌伤官见官，遇之须印星制伤或财星通关',
      plainCore: '才思敏捷、不爱墨守成规、表达欲和创造力都很强，只要配上沉稳规则或商业变现出口，极易做出亮眼突破。'
    },
    建禄格: {
      xiang: ['正官', '七杀', '正财', '偏财', '食神', '伤官'],
      ji: ['比劫重重无制'],
      rescue: '月令建禄本非凶，全看天干透出财官食伤以立用：透官配财印为贵，透财配食伤为富，透杀须食制',
      plainCore: '自立自强、骨气足、执行力稳，不爱仰人鼻息，早年多靠自己一步步打拼立稳脚跟，选对赛道后劲很足。'
    },
    月劫格: {
      xiang: ['正官', '七杀', '正财', '偏财', '食神', '伤官'],
      ji: ['比劫夺财无制'],
      rescue: '阴干逢月令劫财立月劫格，同样必须看天干透出财官食伤立用：透官制劫或透食伤化劫生财为上',
      plainCore: '善借人脉破冰、行动力灵活，遇事不怵场，只要配上清晰规则与分钱机制，就能把同辈合众变成大局助力。'
    },
    阳刃格: {
      xiang: ['七杀', '正官'],
      ji: ['比劫无制', '刃重冲刑'],
      rescue: '阳刃驾杀为子平上格，最喜七杀透干制刃立威，次喜正官约束，切忌刃重无制而刚折',
      plainCore: '胆气魄力极强、决断干脆、抗击打能力出众，把这股雷厉风行的冲劲交给严明纪律和硬核赛道，最易建功立业。'
    }
  };

  function analyzePattern(pillars, strengthInfo) {
    const dayPillar = pillars[2];
    const monthPillar = pillars[1];
    const dayGanIdx = dayPillar.ganIdx;
    const dayIsYang = (dayGanIdx % 2) === 0;
    const otherStems = [pillars[0], pillars[1], pillars[3]].map(p => ({
      pillarKey: p.key,
      pillarTitle: p.title,
      gan: p.gan,
      tenGod: p.tenGod
    }));

    const monthHidden = monthPillar.hiddenStems;
    const mainQi = monthHidden[0];
    const mainTenGod = mainQi.tenGod;

    let patternName = '';
    let patternGod = mainTenGod;
    let sourceBasis = '';
    let ruleType = 'main_unrevealed';
    let revealedInfo = null;
    let isSpecial = false;

    // 1. 先查建禄、阳刃与月劫（《子平真诠》月令本气为比劫不作正八格，专立建禄/阳刃/月劫）
    if (mainTenGod === '比肩') {
      patternName = '建禄格';
      patternGod = '比肩建禄';
      ruleType = 'jianlu';
      sourceBasis = `月令${monthPillar.zhi}本气${mainQi.gan}为日元比肩，依《子平真诠》定为建禄格，取四柱透干财官食伤为相神立用。`;
    } else if (mainTenGod === '劫财') {
      patternName = dayIsYang ? '阳刃格' : '月劫格';
      patternGod = dayIsYang ? '阳刃' : '月劫';
      ruleType = dayIsYang ? 'yangren' : 'yuejie';
      sourceBasis = dayIsYang
        ? `阳干日元生于月令${monthPillar.zhi}帝旺劫财位，依《子平真诠》定为阳刃格，首重七杀或正官驾刃。`
        : `阴干日元月令${monthPillar.zhi}本气${mainQi.gan}为劫财，依《子平真诠》定为月劫格，取天干财官食伤立用。`;
    } else {
      // 2. 正统八格：优先检查月令藏干透出天干者（本气优先，次中气，次余气）
      let revealed = null;
      for (const h of monthHidden) {
        if (h.tenGod === '比肩' || h.tenGod === '劫财') continue;
        const hit = otherStems.find(s => s.gan === h.gan);
        if (hit) {
          revealed = { hidden: h, stem: hit };
          break;
        }
      }
      if (revealed) {
        revealedInfo = revealed;
        patternName = revealed.hidden.tenGod + '格';
        patternGod = revealed.hidden.tenGod;
        ruleType = revealed.hidden.role === '本气' ? 'main_revealed' : 'sub_revealed';
        sourceBasis = `月令${monthPillar.zhi}中${revealed.hidden.role}${revealed.hidden.gan}透出于${revealed.stem.pillarTitle}天干，依《子平真诠》以月令透干定为${patternName}。`;
      } else {
        patternName = mainTenGod + '格';
        patternGod = mainTenGod;
        ruleType = 'main_unrevealed';
        sourceBasis = `月令${monthPillar.zhi}藏干未透于天干，依《子平真诠》取月令本气${mainQi.gan}${mainTenGod}定为${patternName}。`;
      }
    }

    // 定位盘中各十神落于哪一柱哪颗字（供白话精准指明谁是相神、谁在破格）
    const findTenGodSpots = (godNames, stemOnly = false) => {
      const set = new Set(Array.isArray(godNames) ? godNames : [godNames]);
      const spots = [];
      for (const p of pillars) {
        if (p.key !== 'day' && set.has(p.tenGod)) {
          spots.push(`${p.title}天干${p.gan}${p.tenGod}`);
        }
        if (!stemOnly && p.hiddenStems[0] && set.has(p.hiddenStems[0].tenGod)) {
          spots.push(`${p.title}地支${p.zhi}${p.hiddenStems[0].tenGod}`);
        }
      }
      return [...new Set(spots)];
    };

    const stemGods = otherStems.map(s => s.tenGod);
    const branchMainGods = pillars.map(p => p.hiddenStems[0].tenGod);
    const allPresentGods = new Set([...stemGods, ...branchMainGods]);
    const hasGod = (name) => allPresentGods.has(name);
    const hasStemGod = (name) => stemGods.includes(name);

    const rule = PATTERN_RULES[patternName] || PATTERN_RULES.正官格;
    const foundXiang = [];
    const foundXiangSpots = [];
    const foundJi = [];
    const foundJiSpots = [];
    const rescueNotes = [];

    const addXiang = (label, gods, stemOnly = false) => {
      foundXiang.push(label);
      const sp = findTenGodSpots(gods, stemOnly);
      if (sp.length) foundXiangSpots.push(`${sp[0]}起${label}之用`);
    };
    const addJi = (label, gods) => {
      foundJi.push(label);
      const sp = findTenGodSpots(gods, false);
      if (sp.length) foundJiSpots.push(`${sp[0]}构成${label}`);
    };

    if (patternName === '正官格') {
      if (hasGod('正财') || hasGod('偏财')) addXiang('财星生官', ['正财', '偏财']);
      if (hasGod('正印') || hasGod('偏印')) addXiang('印星护官', ['正印', '偏印']);
      if (hasGod('伤官')) {
        addJi('伤官见官', ['伤官']);
        if (hasGod('正印') || hasGod('偏印')) rescueNotes.push('局中见印星制伤护官，破而有救');
        else if (hasGod('正财') || hasGod('偏财')) rescueNotes.push('局中见财星通关化伤生官，略得缓解');
      }
      if (hasGod('七杀')) {
        addJi('官杀混杂', ['七杀']);
        if (hasStemGod('食神') || hasStemGod('伤官')) rescueNotes.push('食伤制衡可助清格');
      }
    } else if (patternName === '七杀格') {
      if (hasGod('食神')) addXiang('食神制杀', ['食神']);
      if (hasGod('正印') || hasGod('偏印')) addXiang('印星化杀', ['正印', '偏印']);
      if (hasGod('食神') && hasGod('偏印')) {
        addJi('枭神夺食', ['偏印']);
        if (hasGod('偏财') || hasGod('正财')) rescueNotes.push('财星制偏印以护食神，救应有功');
      }
      if ((hasGod('正财') || hasGod('偏财')) && strengthInfo.levelCode <= -1) {
        addJi('财星党杀', ['正财', '偏财']);
      }
    } else if (patternName === '正印格') {
      if (hasGod('正官') || hasGod('七杀')) addXiang('官杀生印', ['正官', '七杀']);
      if (hasGod('比肩') || hasGod('劫财')) addXiang('比劫护印', ['比肩', '劫财']);
      if (hasGod('正财') || hasGod('偏财')) {
        if (strengthInfo.levelCode <= 0) {
          addJi('财星破印', ['正财', '偏财']);
          if (hasGod('比肩') || hasGod('劫财')) rescueNotes.push('比劫克财护印，化解破格风险');
          else if (hasGod('正官')) rescueNotes.push('正官通关化财生印，转为清吉');
        }
      }
    } else if (patternName === '偏印格') {
      if (hasGod('偏财') || hasGod('正财')) addXiang('财星制枭', ['偏财', '正财']);
      if (hasGod('七杀')) addXiang('杀印相生', ['七杀']);
      if (hasGod('食神')) {
        addJi('枭印夺食', ['食神']);
        if (hasGod('偏财') || hasGod('正财')) rescueNotes.push('财星透藏制印护食，转为有救');
      }
    } else if (patternName === '正财格' || patternName === '偏财格') {
      if (hasGod('食神') || hasGod('伤官')) addXiang('食伤生财', ['食神', '伤官']);
      if (hasGod('正官')) addXiang('官星护财', ['正官']);
      if (hasGod('比肩') || hasGod('劫财')) {
        if (strengthInfo.levelCode >= 1) {
          addJi('比劫争财', ['比肩', '劫财']);
          if (hasGod('正官') || hasGod('七杀')) rescueNotes.push('官杀制伏比劫护财，格败有救');
          else if (hasGod('食神') || hasGod('伤官')) rescueNotes.push('食伤化比劫生财，化争为助');
        }
      }
    } else if (patternName === '食神格') {
      if (hasGod('正财') || hasGod('偏财')) addXiang('食神生财', ['正财', '偏财']);
      if (hasGod('七杀')) addXiang('食神制杀', ['七杀']);
      if (hasGod('偏印')) {
        addJi('枭神夺食', ['偏印']);
        if (hasGod('偏财') || hasGod('正财')) rescueNotes.push('财星制枭护食，转危为安');
      }
    } else if (patternName === '伤官格') {
      if (hasGod('正印') || hasGod('偏印')) addXiang('伤官佩印', ['正印', '偏印']);
      if (hasGod('正财') || hasGod('偏财')) addXiang('伤官生财', ['正财', '偏财']);
      if (hasGod('正官')) {
        addJi('伤官见官', ['正官']);
        if (hasGod('正印') || hasGod('偏印')) rescueNotes.push('印星制伤护官，成伤官佩印之救');
        else if (hasGod('正财') || hasGod('偏财')) rescueNotes.push('财星通关化伤生官，缓解冲突');
      }
    } else if (patternName === '建禄格' || patternName === '月劫格') {
      if (hasStemGod('正官')) addXiang('透官立用', ['正官'], true);
      if (hasStemGod('七杀')) addXiang('透杀立用', ['七杀'], true);
      if (hasStemGod('正财') || hasStemGod('偏财')) addXiang('透财立用', ['正财', '偏财'], true);
      if (hasStemGod('食神') || hasStemGod('伤官')) addXiang('透食伤泄秀', ['食神', '伤官'], true);
      if (foundXiang.length === 0) foundJi.push('天干未透财官食伤');
    } else if (patternName === '阳刃格') {
      if (hasGod('七杀')) addXiang('阳刃驾杀', ['七杀']);
      else if (hasGod('正官')) addXiang('正官制刃', ['正官']);
      else foundJi.push('阳刃无官杀制伏');
    }

    // 特殊专旺/从势辅助提示
    let specialHint = null;
    if (strengthInfo.supportRatio >= 0.82 && strengthInfo.hasMonthSupport) {
      isSpecial = true;
      specialHint = '原局印比一气极旺，具备专旺气势倾向，行运宜顺其旺势泄秀，不宜贸然以微弱官杀逆犯。';
    } else if (strengthInfo.supportRatio <= 0.14 && !strengthInfo.hasMonthSupport && strengthInfo.rootCount === 0) {
      isSpecial = true;
      specialHint = '原局日元无根孤立且外势一气成象，带有从势倾向，实断须细辨岁运是否顺势或破从。';
    }

    let statusLabel = '格局清正';
    if (foundJi.length === 0 && foundXiang.length > 0) statusLabel = '成格有相';
    else if (foundJi.length > 0 && rescueNotes.length > 0) statusLabel = '破而有救';
    else if (foundJi.length > 0) statusLabel = '待运救应';
    else statusLabel = '平正待发';

    // ==================== 生成「为什么定此格」全透明零括号白话步步推导 ====================
    const hiddenDesc = monthHidden.length === 1
      ? `只专藏一颗本气${monthHidden[0].gan}${monthHidden[0].tenGod}`
      : `按力量主次藏着${monthHidden.map(h => `${h.role}${h.gan}${h.tenGod}`).join('、')}`;

    let step2Reason = '';
    if (ruleType === 'jianlu') {
      step2Reason = `因为月支${monthPillar.zhi}的本气${mainQi.gan}和你的日主${dayPillar.gan}是完全相同的阴阳五行，在十神里叫比肩、在十二长生里叫临官建禄，好比日主一出生就踩在本家老宅的禄位上。传统正统格局不把比肩放进普通八格，专门单立建禄格，而建禄本身只是底气足，真正看成就高低要看天干透出了什么财官食伤来领路。`;
    } else if (ruleType === 'yangren') {
      step2Reason = `因为你的日主${dayPillar.gan}属阳干，正好生在月支${monthPillar.zhi}这个帝旺劫财的位置，精力与锋芒冲到顶点，古法称之为阳刃，不按普通八格算而专立阳刃格。阳刃好比手里握着一把极锋利的重剑，最需要官杀来当剑鞘与章法，才能成大器。`;
    } else if (ruleType === 'yuejie') {
      step2Reason = `因为你的日主${dayPillar.gan}属阴干，月支${monthPillar.zhi}本气${mainQi.gan}落在了劫财位置，同气既能互助也带竞争，古法归入月劫格。月劫格同样不能只靠月令本身定高低，必须看天干有没有透出财星、官杀或食伤来统筹引领。`;
    } else if (ruleType === 'main_revealed' && revealedInfo) {
      step2Reason = `月支${monthPillar.zhi}里的主心骨本气${revealedInfo.hidden.gan}${revealedInfo.hidden.tenGod}直接透到了${revealedInfo.stem.pillarTitle}天干上，地支有根、天干有旗帜，一气贯通，所以直接定为${patternName}。`;
    } else if (ruleType === 'sub_revealed' && revealedInfo) {
      step2Reason = `虽然月支${monthPillar.zhi}的本气${mainQi.gan}${mainTenGod}深藏在下面没有透出天干，但月令里的${revealedInfo.hidden.role}${revealedInfo.hidden.gan}${revealedInfo.hidden.tenGod}先一步透到了${revealedInfo.stem.pillarTitle}天干亮明旗号，按照月令透干优先的正统规矩，就取这颗透出之字定为${patternName}。`;
    } else {
      step2Reason = `检查年、月、时三柱天干，月支${monthPillar.zhi}里藏的字都没有直接透到天干上，按照正统取格法，既然藏干未透，就直接拿月令当家作主的本气${mainQi.gan}${mainTenGod}立为${patternName}。`;
    }

    const step3Verdict =
      (foundXiangSpots.length > 0
        ? `细看盘面搭配，${foundXiangSpots.join('，')}，这正是帮助${patternName}发挥威力的成格相神帮手。`
        : (foundXiang.length > 0
          ? `细看盘面搭配，原局已经配有${foundXiang.join('与')}作为成格帮手。`
          : `不过原局天干尚未透齐最理想的成格相神帮手，能量偏内敛。`)) +
      (foundJi.length > 0
        ? (foundJiSpots.length > 0
          ? `同时要留意${foundJiSpots.join('，')}带来的掣肘`
          : `同时盘中存在${foundJi.join('与')}的掣肘`) +
          (rescueNotes.length > 0 ? `，好在盘中自有${rescueNotes.join('，')}来化解，因此综合判为${statusLabel}。` : `，因此综合判为${statusLabel}，需要借后天大运补足救应。`)
        : `全盘没有明显破格掣肘之字，因此综合判为${statusLabel}。`);

    const whyPlain = ensureZeroParens(
      `定格第一步看月柱地支月令，本盘月支是${monthPillar.zhi}，里面${hiddenDesc}。${step2Reason}${rule.plainCore}${step3Verdict}`
    );

    return {
      patternName,
      patternGod,
      ruleType,
      statusLabel,
      sourceBasis,
      whyPlain,
      xiangList: foundXiang,
      xiangSpots: foundXiangSpots,
      jiList: foundJi,
      jiSpots: foundJiSpots,
      rescueNotes,
      ruleSummary: rule.rescue,
      plainCore: rule.plainCore,
      specialHint,
      isSpecial
    };
  }

  // ==================== 七、《滴天髓》日元强弱、五行流通与喜忌推演 ====================

  function getMonthSeasonState(dayWx, monthZhi) {
    const mWx = BRANCH_WX[BRANCHES.indexOf(monthZhi)];
    if (mWx === dayWx) return { state: '旺', deLing: true, desc: '得令当旺' };
    if (WX_SHENG[mWx] === dayWx) return { state: '相', deLing: true, desc: '得月令相生' };
    if (WX_SHENG[dayWx] === mWx) return { state: '休', deLing: false, desc: '月令泄气处休' };
    if (WX_KE[dayWx] === mWx) return { state: '囚', deLing: false, desc: '月令耗气处囚' };
    return { state: '死', deLing: false, desc: '月令克身处死' };
  }

  function analyzeStrengthAndElements(pillars) {
    const dayPillar = pillars[2];
    const monthPillar = pillars[1];
    const dayWx = dayPillar.ganWx;
    const season = getMonthSeasonState(dayWx, monthPillar.zhi);

    // 五行力量透明统计（不使用黑箱神秘分，直接以月令权、地支藏干根、天干透干三层量化展示）
    const wxCounts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    const wxDetail = { 木: [], 火: [], 土: [], 金: [], 水: [] };

    // 天干（不含日元本身也可单列，此处统计全盘八字七位环境 + 日元）
    pillars.forEach((p, idx) => {
      if (idx !== 2) {
        wxCounts[p.ganWx] += 10;
        wxDetail[p.ganWx].push(`${p.title}天干${p.gan}`);
      }
      const branchFactor = (idx === 1) ? 2.4 : (idx === 2 ? 1.3 : 1.0);
      p.hiddenStems.forEach(h => {
        const w = Math.round((h.weight / 10) * branchFactor);
        wxCounts[h.wx] += w;
        wxDetail[h.wx].push(`${p.title}地支${p.zhi}藏${h.gan}${h.role}`);
      });
    });

    const yinWx = WX_SHENG_BY[dayWx];
    const shiWx = WX_SHENG[dayWx];
    const caiWx = WX_KE[dayWx];
    const guanWx = WX_KE_BY[dayWx];

    const supportVal = wxCounts[dayWx] + wxCounts[yinWx];
    const drainVal = wxCounts[shiWx] + wxCounts[caiWx] + wxCounts[guanWx];
    const totalVal = Math.max(1, supportVal + drainVal);
    const supportRatio = supportVal / totalVal;

    // 统计日元在四支的通根
    const dayRoots = [];
    pillars.forEach(p => {
      p.hiddenStems.forEach(h => {
        if (h.wx === dayWx) {
          dayRoots.push({
            pillarTitle: p.title,
            zhi: p.zhi,
            gan: h.gan,
            role: h.role
          });
        }
      });
    });
    const strongRootCount = dayRoots.filter(r => r.role === '本气').length;
    const stemSupportCount = [pillars[0], pillars[1], pillars[3]].filter(p => p.ganWx === dayWx || p.ganWx === yinWx).length;

    let levelLabel = '中和';
    let levelCode = 0; // -2极弱/身弱, -1偏弱, 0中和, +1偏旺, +2身旺/过旺
    if (supportRatio >= 0.66) {
      levelLabel = '身旺';
      levelCode = 2;
    } else if (supportRatio >= 0.54) {
      levelLabel = '中和偏旺';
      levelCode = 1;
    } else if (supportRatio >= 0.44) {
      levelLabel = '中和';
      levelCode = 0;
    } else if (supportRatio >= 0.30) {
      levelLabel = '中和偏弱';
      levelCode = -1;
    } else {
      levelLabel = '身弱';
      levelCode = -2;
    }

    // 五行淤堵与通关点检测
    const sortedWx = [...WX_LIST].sort((a, b) => wxCounts[b] - wxCounts[a]);
    const top1 = sortedWx[0];
    const top2 = sortedWx[1];
    let bridgeWx = null;
    let bridgeNote = '原局五行相生链条较顺畅，无严重两行死战。';
    if (wxCounts[top1] >= 20 && wxCounts[top2] >= 16) {
      if (WX_KE[top1] === top2) {
        bridgeWx = WX_SHENG[top1];
        bridgeNote = `原局${top1}气与${top2}气力量偏重且相克，宜借${bridgeWx}气从中通关，化克为生。`;
      } else if (WX_KE[top2] === top1) {
        bridgeWx = WX_SHENG[top2];
        bridgeNote = `原局${top2}气与${top1}气正面相战，宜借${bridgeWx}气居中调和，令气脉流转。`;
      }
    }

    const missingWx = WX_LIST.filter(w => wxCounts[w] === 0);

    // 五行旺相休囚死账本（覆盖木火土金水全 5 行，含明干数、地支本气根、中余气根、缺项提示与气势占比）
    const wxToRoleBase = {
      [dayWx]: '比劫',
      [yinWx]: '印星',
      [shiWx]: '食伤',
      [caiWx]: '财星',
      [guanWx]: '官杀'
    };
    const displayWeights = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    const stemCounts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    const branchMainCounts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    const branchSubCounts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };

    pillars.forEach((p, idx) => {
      stemCounts[p.ganWx] += 1;
      displayWeights[p.ganWx] += 10;
      const branchFactor = (idx === 1) ? 2.4 : (idx === 2 ? 1.3 : 1.0);
      p.hiddenStems.forEach((h, hIdx) => {
        if (hIdx === 0) branchMainCounts[h.wx] += 1;
        else branchSubCounts[h.wx] += 1;
        displayWeights[h.wx] += Math.round((h.weight / 10) * branchFactor);
      });
    });

    const maxDisplayW = Math.max(1, ...Object.values(displayWeights));
    const totalDisplayW = Math.max(1, Object.values(displayWeights).reduce((s, v) => s + v, 0));

    const wxLedger = WX_LIST.map(wx => {
      const st = getElementSeasonState(wx, monthPillar.zhi);
      const sc = stemCounts[wx];
      const bmc = branchMainCounts[wx];
      const bsc = branchSubCounts[wx];
      const w = displayWeights[wx];
      const isMissing = (sc === 0 && bmc === 0 && bsc === 0);
      const isSurfaceMissing = (sc === 0 && bmc === 0 && bsc > 0);
      return {
        wx,
        seasonState: st.state,
        seasonDesc: st.desc,
        tenGodRole: wxToRoleBase[wx],
        stemCount: sc,
        branchMainCount: bmc,
        branchSubCount: bsc,
        weight: w,
        pct: Math.round((w / totalDisplayW) * 100),
        barPct: isMissing ? 0 : Math.max(8, Math.round((w / maxDisplayW) * 100)),
        isMissing,
        isSurfaceMissing,
        favRole: '闲神',
        countText: isMissing
          ? '明字藏干全缺'
          : `${sc}干 · ${bmc}本根${bsc ? ' · ' + bsc + '余根' : ''}`
      };
    });

    // 五行生克流通路径追踪
    const activeSet = new Set(wxLedger.filter(x => !x.isMissing).map(x => x.wx));
    let bestChain = [];
    for (const startWx of WX_LIST) {
      if (!activeSet.has(startWx)) continue;
      const chain = [startWx];
      let cur = startWx;
      while (chain.length < 5) {
        const nxt = WX_SHENG[cur];
        if (activeSet.has(nxt) && !chain.includes(nxt)) {
          chain.push(nxt);
          cur = nxt;
        } else {
          break;
        }
      }
      if (chain.length > bestChain.length) bestChain = chain;
    }
    const flowChainText = bestChain.length >= 2 ? bestChain.join('生') : `${sortedWx[0]}气独重`;
    const flowPlain = ensureZeroParens(
      `全盘五行相生主链走${flowChainText}${bestChain.length >= 4 ? '，气脉一路顺流较活络' : '，链条在中途有明显收束卡点'}。${bridgeNote}` +
      (missingWx.length
        ? `另外原局明暗全缺${missingWx.join('与')}，缺项未必就是坏事，关键要看它是不是你的喜用神。`
        : '木火土金水五种元素原局都有落点，内在回旋余地相对完整。')
    );

    // 为什么判身强/身弱/中和的透明白话三本账
    const rootDescPlain = dayRoots.length > 0
      ? `四柱地支里共扎下${dayRoots.length}处同类根气，分别落在${dayRoots.map(r => `${r.pillarTitle}${r.zhi}${r.role}`).join('、')}，其中本气强根有${strongRootCount}处`
      : '四柱地支里一处同类根气都没有，脚下缺乏实体根基';
    const stemDescPlain = stemSupportCount > 0
      ? `年、月、时三柱天干里有${stemSupportCount}位印星或比劫贴身帮扶`
      : '年、月、时三柱天干全都是财官食伤在消耗或克制日主，没有明面印比帮手';
    const whyPlain = ensureZeroParens(
      `判别日主强弱一共摊开三本账。第一本看月令，${dayPillar.gan}${dayWx}生在${monthPillar.zhi}月处于${season.state}的状态，属于${season.deLing ? '得月令当权撑腰' : '失月令气势退居弱势'}；第二本看地支通根，${rootDescPlain}；第三本看天干帮扶，${stemDescPlain}。综合算下来，生扶日主的印比气势占全盘环境约${Math.round(supportRatio * 100)}%，因此稳稳判为${levelLabel}。`
    );

    return {
      dayWx,
      season,
      hasMonthSupport: season.deLing,
      dayRoots,
      rootCount: dayRoots.length,
      strongRootCount,
      stemSupportCount,
      wxCounts,
      wxDetail,
      wxLedger,
      flowChain: bestChain,
      flowChainText,
      flowPlain,
      whyPlain,
      supportVal,
      drainVal,
      supportRatio: Math.round(supportRatio * 100) / 100,
      levelLabel,
      levelCode,
      sortedWx,
      missingWx,
      bridgeWx,
      bridgeNote
    };
  }

  // 综合《子平真诠》格局 + 《穷通宝鉴》调候 + 《滴天髓》扶抑通关 推导喜用/闲/忌
  function synthesizeFavorableElements(pillars, strengthInfo, qiongtong, pattern) {
    const dayWx = strengthInfo.dayWx;
    const yinWx = WX_SHENG_BY[dayWx];
    const shiWx = WX_SHENG[dayWx];
    const caiWx = WX_KE[dayWx];
    const guanWx = WX_KE_BY[dayWx];

    // 检查调候真神透藏情况
    const stemChars = pillars.map(p => p.gan);
    const hiddenChars = pillars.flatMap(p => p.hiddenStems.map(h => h.gan));
    const tiaoHouAudit = qiongtong.priority.map(g => {
      const onStem = stemChars.includes(g);
      const inBranch = hiddenChars.includes(g);
      return {
        gan: g,
        wx: STEM_WX[STEMS.indexOf(g)],
        status: onStem ? '天干透出' : (inBranch ? '地支暗藏' : '原局未见')
      };
    });
    const firstTiaoHouWx = STEM_WX[STEMS.indexOf(qiongtong.priority[0])];

    let favorable = [];
    let unfavorable = [];

    if (strengthInfo.levelCode >= 1) {
      // 身旺/偏旺：扶抑喜克泄耗（官杀、食伤、财星），忌印比
      favorable = [guanWx, shiWx, caiWx];
      unfavorable = [yinWx, dayWx];
      // 若气候极寒或极燥，第一调候五行优先提至前列
      if (['寒', '冻', '冰', '炎', '燥', '烈'].some(k => qiongtong.climate.includes(k))) {
        if (!favorable.includes(firstTiaoHouWx)) {
          favorable.unshift(firstTiaoHouWx);
          unfavorable = unfavorable.filter(w => w !== firstTiaoHouWx);
        } else {
          favorable = [firstTiaoHouWx, ...favorable.filter(w => w !== firstTiaoHouWx)];
        }
      }
    } else if (strengthInfo.levelCode <= -1) {
      // 身弱/偏弱：扶抑喜印比，忌财官食伤
      favorable = [yinWx, dayWx];
      unfavorable = [guanWx, caiWx, shiWx];
      if (['寒', '冻', '冰', '炎', '燥', '烈'].some(k => qiongtong.climate.includes(k))) {
        if (!favorable.includes(firstTiaoHouWx)) {
          favorable.push(firstTiaoHouWx);
          unfavorable = unfavorable.filter(w => w !== firstTiaoHouWx);
        }
      }
    } else {
      // 中和：以调候与通关为第一抓手，辅以格局相神
      const seed = [firstTiaoHouWx];
      if (strengthInfo.bridgeWx && !seed.includes(strengthInfo.bridgeWx)) seed.push(strengthInfo.bridgeWx);
      if (qiongtong.priority[1]) {
        const secondWx = STEM_WX[STEMS.indexOf(qiongtong.priority[1])];
        if (!seed.includes(secondWx)) seed.push(secondWx);
      }
      if (seed.length < 2) seed.push(shiWx);
      favorable = seed.slice(0, 2);
      const strongest = strengthInfo.sortedWx[0];
      unfavorable = WX_LIST.filter(w => !favorable.includes(w) && (w === strongest || w === WX_KE[favorable[0]])).slice(0, 2);
    }

    // 去重并限定喜用 2~3 行，忌神 2 行，余为闲神
    favorable = [...new Set(favorable)].slice(0, 3);
    unfavorable = [...new Set(unfavorable.filter(w => !favorable.includes(w)))].slice(0, 2);
    const neutral = WX_LIST.filter(w => !favorable.includes(w) && !unfavorable.includes(w));

    const wxToRole = {
      [dayWx]: '比劫',
      [yinWx]: '印星',
      [shiWx]: '食伤',
      [caiWx]: '财星',
      [guanWx]: '官杀'
    };

    const wxLifestyle = {
      木: { dir: '东方或东南方', color: '青绿色与温润原木感', habit: '多亲近草木公园、保持持续阅读与早起伸展，做事重生长与长期积累' },
      火: { dir: '南方', color: '暖红、暖橙与明亮采光', habit: '多晒太阳与适度有氧出汗、多和乐观有行动力的人交流，做事敢于亮出成果' },
      土: { dir: '本地居中或西南东北稳重环境', color: '大地米黄与沉稳棕褐', habit: '注重饮食作息规律与踏实落地，做事先把底盘、流程和储蓄打牢' },
      金: { dir: '西方或西北方', color: '素白、银灰与利落线条', habit: '养成断舍离、清单复盘与果断决策习惯，做事抓重点、讲规则与效率' },
      水: { dir: '北方', color: '深蓝、墨黑与清透留白', habit: '保持充足睡眠与冷静独处思考，多走动见世面，做事讲灵活应变与现金流蓄水' }
    };

    const primaryWx = favorable[0];
    const secondaryWx = favorable[1] || favorable[0];
    const adviceLife = wxLifestyle[primaryWx];
    const adviceSub = wxLifestyle[secondaryWx];

    // 将喜用/闲/忌同步标注到五行账本 wxLedger
    if (Array.isArray(strengthInfo.wxLedger)) {
      for (const row of strengthInfo.wxLedger) {
        if (favorable.includes(row.wx)) row.favRole = '喜用';
        else if (unfavorable.includes(row.wx)) row.favRole = '忌避';
        else row.favRole = '闲神';
        row.statusTag = row.isMissing ? '缺项' : `${row.seasonState} · ${row.favRole}`;
      }
    }

    const tiaoHouHitText = tiaoHouAudit.map(t => `${t.gan}${t.wx}${t.status}`).join('，');
    const climateNeedPlain = ['寒', '冻', '冰'].some(k => qiongtong.climate.includes(k))
      ? `眼下节气气候偏${qiongtong.climate}，寒湿凝滞是全盘最先要解的结，必须借${qiongtong.priority[0]}${firstTiaoHouWx}的暖意来化冰回春`
      : ['炎', '燥', '烈', '旱'].some(k => qiongtong.climate.includes(k))
        ? `眼下节气气候偏${qiongtong.climate}，炎热枯燥是全盘最先要解的结，必须借${qiongtong.priority[0]}${firstTiaoHouWx}来降温润根`
        : `眼下节气气候属${qiongtong.climate}，气候不算极端，仍以${qiongtong.priority[0]}${firstTiaoHouWx}作为首要调气抓手`;

    const fuyiReasonPlain = strengthInfo.levelCode >= 1
      ? `再叠加日主${strengthInfo.levelLabel}的扶抑原则，本气已经够旺，不能再一味叠印比添柴，反而需要用${guanWx}官杀规矩约束、${shiWx}食伤才华泄秀、${caiWx}财星实干耗身，把充沛精力引流成真实成就`
      : strengthInfo.levelCode <= -1
        ? `再叠加日主${strengthInfo.levelLabel}的扶抑原则，自身抗压底盘偏轻，先要靠${yinWx}印星学习贵人滋养和${dayWx}比劫同气扎根把底盘垫厚，忌财官食伤过重把精力抽干`
        : `再叠加日主${strengthInfo.levelLabel}的平衡底色，本身不偏不倚，重点就放在顺应气候调候与打通五行流转`;

    const bridgeExtraPlain = strengthInfo.bridgeWx
      ? `；另外盘面有两股重气正面顶牛，顺手借${strengthInfo.bridgeWx}居中通关能让僵局活起来`
      : '';

    const whyPlain = ensureZeroParens(
      `喜用与忌避不是拍脑袋挑的，而是气候调候与格局扶抑两路合流算出来的。先看气候，${climateNeedPlain}，核查原局调候真神落位为${tiaoHouHitText}。${fuyiReasonPlain}${bridgeExtraPlain}。两路一合并，全盘自然定出喜用${favorable.join('与')}，忌避${unfavorable.join('与')}。`
    );

    return {
      favorable,
      neutral,
      unfavorable,
      favorableTenGods: favorable.map(w => wxToRole[w]),
      unfavorableTenGods: unfavorable.map(w => wxToRole[w]),
      tiaoHouAudit,
      whyPlain,
      primaryAdvice: adviceLife,
      secondaryAdvice: adviceSub,
      practicalSummary: `日常优先借力${primaryWx}与${secondaryWx}的气场节奏：环境与出行可多留意${adviceLife.dir}，生活里${adviceLife.habit}；同时配合${adviceSub.habit}。`
    };
  }

  // ==================== 七点五、四宫与六亲全景深解引擎 ====================

  const SPOUSE_BRANCH_PROFILE = {
    比肩: { partner: '独立有主见、重平等边界，像并肩作战的同路队友，不喜欢被单方面管束，相处越坦诚直率越稳。', sweet: '两人步调一致、共同搞事业或培养共同爱好时最有默契。', caution: '遇事容易各自坚持己见、互不相让，别在谁说了算这种面子问题上硬顶。' },
    劫财: { partner: '性格直爽热心、行动力快、爱热闹讲义气，对外大方豪爽，生活中带着一股鲜活的烟火气。', sweet: '一起外出交友、开拓新鲜事或共同面对难题时特别有冲劲。', caution: '消费观、人情往来与情绪急脾气是核心功课，家庭账目和边界提前说清最省心。' },
    食神: { partner: '温和体贴、懂生活情调、审美和厨艺或品味在线，性格偏随和宽容，擅长把日子过得有滋有味。', sweet: '日常吃喝玩乐、旅行放松与互相情绪滋养是最稳的感情粘合剂。', caution: '偶尔会偏懒散或习惯逃避硬冲突，重大决策别只拖着不谈。' },
    伤官: { partner: '聪明伶俐、表达犀利、有个性有才华，眼光高且不爱凑合，相处中常能带来新鲜灵感。', sweet: '深度思想交流、一起折腾创意或彼此欣赏专业才华时火花很足。', caution: '吵架时嘴巴容易太快太毒，切忌把职场挑剔劲带进卧室，多夸少怼感情立马升温。' },
    正财: { partner: '务实顾家、勤恳靠谱、重视承诺与现实安稳，过日子精打细算、懂得把家庭后方打理妥当。', sweet: '一起规划存钱置业、把小家一步步建起来的过程最有踏实幸福感。', caution: '有时容易在柴米油盐里显得过于严肃或念叨，记得定期安排点浪漫仪式感。' },
    偏财: { partner: '大方灵动、脑子活络、社交能力强且有商业头脑，相处起来轻松不沉闷，肯为伴侣花心思。', sweet: '视野开阔、资源互补，一起见世面或拓展社交圈时格外合拍。', caution: '异性缘或应酬偏多时容易引发安全感波动，平时要多给彼此明确的偏爱和报备。' },
    正官: { partner: '端庄自律、有责任感、讲原则重体面，做事有条理有担当，在社会上往往具备不错的口碑或稳定平台。', sweet: '彼此守信尊重、按部就班经营家庭与子女教育，越往后越显稳重可靠。', caution: '规矩意识强、有时显得克制不够浪漫，别把婚姻过成上下级考核。' },
    七杀: { partner: '果断刚强、气场鲜明、执行力与护短意识都很强，爱恨分明，关键时刻敢站出来扛大事。', sweet: '危机关头同舟共济、慕强欣赏彼此的硬核实力时感情极深。', caution: '双方控制欲或情绪火气都偏旺，硬碰硬最伤感情，谁先递台阶谁就赢了全局。' },
    正印: { partner: '温和包容、善良顾家、有涵养且懂得照顾人，像温暖踏实的港湾，能给你很强的精神安全感。', sweet: '温柔陪伴、细心照料日常起居与长辈亲情，相处久了自带细水长流的安心感。', caution: '有时容易操心过度或略显被动依赖，互相留出适度个人空间会更舒服。' },
    偏印: { partner: '心思细腻敏锐、独立克制、有独特精神世界或冷门专长，不爱随大流，外冷内热。', sweet: '懂得尊重彼此独处节奏、在深层认知和价值观上互相看懂时极为默契。', caution: '遇到不开心容易憋在心里冷处理，养成把感受用平实话讲出来的习惯非常关键。' }
  };

  function analyzeFourPalaces(pillars, stemRoots, natalRelations, favorableInfo, gender) {
    const sevRank = { risk: 4, warn: 3, positive: 2, neutral: 1 };
    const getRoot = (k) => stemRoots.find(r => r.pillarKey === k);
    const getRels = (k) => natalRelations
      .filter(r => r.positions.includes(k))
      .sort((a, b) => (sevRank[b.severity] || 0) - (sevRank[a.severity] || 0));
    const judgeWxRole = (wx) => favorableInfo.favorable.includes(wx) ? '喜用' : (favorableInfo.unfavorable.includes(wx) ? '忌避' : '闲神');

    const palaceSpecs = [
      {
        key: 'year',
        code: '年柱',
        palaceTitle: '年柱 · 祖上早年宫',
        ageRange: '1至16岁',
        focusLabel: '祖辈家风 · 长辈庇荫 · 少年起点',
        buildBody: (p, root, rels, ganRole, zhiRole) => {
          const mainTg = p.hiddenStems[0].tenGod;
          const baseLine = `年柱${p.text}天干透${p.tenGod}、地支坐${mainTg}，掌管早年成长土壤、原生家风与长辈给你的第一份人生底色。${root ? `年干${p.gan}在全盘属${root.powerLabel}，${root.rootWhereText}，` : ''}说明早年自带的${p.tenGod}气象${root && (root.powerLabel === '强旺有力' || root.powerLabel === '得根扎实') ? '底气扎实、影响延续很长' : '偏于清淡温和、更多靠后天自我塑造'}。`;
          const favLine = (ganRole === '喜用' || zhiRole === '喜用')
            ? `年柱带有本盘喜用之气，意味着原生家庭、长辈教养或少年积累总体偏向正面托举，早年打下的口碑和人缘往往在关键时刻帮得上忙。`
            : `年柱五行偏向${ganRole}与${zhiRole}，提示早年环境或长辈助力不算现成轻松，许多观念和底盘需要成年后靠自己独立升级刷新。`;
          const relLine = rels.length > 0
            ? `宫位联动上，年柱卷入了${rels.map(r => r.name).join('、')}，${rels[0].realLifeImpact}`
            : '年柱在原局安稳无剧烈冲刑，早年根基与家族关系大体平顺。';
          return [ensureZeroParens(baseLine), ensureZeroParens(favLine), ensureZeroParens(relLine)];
        }
      },
      {
        key: 'month',
        code: '月柱',
        palaceTitle: '月柱 · 父母事业宫',
        ageRange: '17至32岁',
        focusLabel: '父母缘分 · 事业提纲 · 同辈圈层',
        buildBody: (p, root, rels, ganRole, zhiRole) => {
          const mainTg = p.hiddenStems[0].tenGod;
          const baseLine = `月柱${p.text}是整张命盘的提纲枢纽，既看父母缘分与家教方式，也直接定调青年事业赛道与手足同辈关系。月干透${p.tenGod}、月支本气当令为${mainTg}，${root ? `月干${p.gan}实力判为${root.powerLabel}，${root.rootWhereText}，` : ''}代表你在主业职场对外展示的核心招牌正是${p.tenGod}与${mainTg}的结合。`;
          const favLine = zhiRole === '喜用'
            ? `月支提纲正落本盘喜用五行，说明你所处的时代大环境、父母家庭观念或主业赛道大方向与你相当合拍，青年期找准对口平台极易顺势起飞。`
            : (ganRole === '喜用'
              ? `月干透出喜用之气而月支偏${zhiRole}，说明外部平台虽有竞争压力，但你自身明面上的专业招牌与贵人助力能帮你打开突破口。`
              : `月柱整体偏${zhiRole}，提示父母管教或早中期职场环境容易让你感到束缚与压力，反而逼着你炼出硬核实力，适合主动挑选更契合喜用${favorableInfo.favorable.join('与')}的行业平台。`);
          const relLine = rels.length > 0
            ? `宫位联动上，月柱牵动了${rels.map(r => r.name).join('、')}，${rels[0].realLifeImpact}`
            : '月柱提纲稳固无明显冲克，主业节奏稳定、父母关系也较少大起大落。';
          return [ensureZeroParens(baseLine), ensureZeroParens(favLine), ensureZeroParens(relLine)];
        }
      },
      {
        key: 'day',
        code: '日柱',
        palaceTitle: '日支 · 夫妻配偶宫',
        ageRange: '33至48岁',
        focusLabel: '亲密心性 · 伴侣画像 · 婚姻相处',
        isHighlight: true,
        buildBody: (p, root, rels, ganRole, zhiRole) => {
          const mainTg = p.hiddenStems[0].tenGod;
          const profile = SPOUSE_BRANCH_PROFILE[mainTg] || SPOUSE_BRANCH_PROFILE.正财;
          const spouseWord = gender === '女' ? '丈夫或长期伴侣' : '妻子或长期伴侣';
          const selfLine = `日干${p.gan}${p.ganWx}代表你自己在亲密关系里的本色：${DAY_MASTER_TRAITS[p.gan]}日支${p.zhi}就是你的夫妻配偶宫，本气坐${mainTg}，内藏${p.hiddenStems.map(h => h.tenGod).join('与')}之气。`;
          const partnerLine = `从配偶宫看${spouseWord}的性格与行事画像：${profile.partner}${zhiRole === '喜用' ? `更难得的是日支${p.zhi}属${p.zhiWx}正落全盘喜用，说明伴侣和安稳的小家对你而言是实打实的压舱石与加分助力，婚后往往越过越顺。` : zhiRole === '忌避' ? `日支${p.zhi}属${p.zhiWx}偏落全盘忌避，不代表感情一定不好，而是提醒亲密关系里最容易放大性格磨合与现实琐事压力，选伴侣重在三观合拍与互相包容。` : `日支${p.zhi}属${p.zhiWx}居闲神平和位，伴侣相处以细水长流、平淡见真章为主，重在日常用心经营。`}`;
          const relNote = rels.length > 0
            ? `原局夫妻宫还卷入了${rels.map(r => r.name).join('、')}，${rels[0].realLifeImpact}`
            : '原局夫妻宫静稳没有直接遭遇刑冲，婚姻底盘相对稳固，波动多半只看大运流年逢冲合的年份。';
          const tipsLine = `相处甜点在于${profile.sweet}日常摩擦雷区在于${profile.caution}${relNote}`;
          return [ensureZeroParens(selfLine), ensureZeroParens(partnerLine), ensureZeroParens(tipsLine)];
        }
      },
      {
        key: 'hour',
        code: '时柱',
        palaceTitle: '时柱 · 子女晚运宫',
        ageRange: '49岁以后',
        focusLabel: '子女团队 · 长线作品 · 晚年归宿',
        buildBody: (p, root, rels, ganRole, zhiRole) => {
          const mainTg = p.hiddenStems[0].tenGod;
          const baseLine = `时柱${p.text}天干见${p.tenGod}、地支藏${mainTg}，既管子女缘分与你直接管带的下属团队气质，也看中年以后真正沉淀下来的个人作品、长线资产与晚年心境。${root ? `时干${p.gan}实力判为${root.powerLabel}，${root.rootWhereText}。` : ''}`;
          const favLine = (ganRole === '喜用' || zhiRole === '喜用')
            ? `时柱落入喜用五行，属于典型越往后走越从容的晚景格局，子女或核心门生团队往往能接棒省心，长期打磨的专业资产也会在中后期持续开花结果。`
            : `时柱五行偏${ganRole}与${zhiRole}，提醒对子女教育或下属带教不宜过度包办操心，放手立好规矩、同时提早做好中晚年健康与财务稳健规划最安心。`;
          const relLine = rels.length > 0
            ? `宫位联动上，时柱涉及${rels.map(r => r.name).join('、')}，${rels[0].realLifeImpact}`
            : '时柱安稳无刑冲，中晚年生活节奏与归宿较为清净踏实。';
          return [ensureZeroParens(baseLine), ensureZeroParens(favLine), ensureZeroParens(relLine)];
        }
      }
    ];

    return palaceSpecs.map((spec, idx) => {
      const p = pillars[idx];
      const root = getRoot(p.key);
      const rels = getRels(p.key);
      const ganRole = judgeWxRole(p.ganWx);
      const zhiRole = judgeWxRole(p.zhiWx);
      return {
        key: spec.key,
        code: spec.code,
        palaceTitle: ensureZeroParens(spec.palaceTitle),
        ageRange: spec.ageRange,
        focusLabel: ensureZeroParens(spec.focusLabel),
        isHighlight: Boolean(spec.isHighlight),
        pillarText: p.text,
        ganWx: p.ganWx,
        zhiWx: p.zhiWx,
        tenGod: p.tenGod,
        mainHiddenTenGod: p.hiddenStems[0].tenGod,
        rootPowerLabel: root ? root.powerLabel : '',
        ganFavRole: ganRole,
        zhiFavRole: zhiRole,
        relationNames: rels.map(r => r.name),
        paragraphs: spec.buildBody(p, root, rels, ganRole, zhiRole)
      };
    });
  }

  // ==================== 八、起运、大运、流年与 12 节气流月引擎 ====================

  function calculateLuckCycles(calInfo, gender, dayGanIdx, yearGanIdx, yearZhi, dayZhi, shenShaCtx) {
    const yearIsYang = (yearGanIdx % 2) === 0;
    const isMale = gender !== '女';
    // 阳男阴女顺排，阴男阳女逆排
    const forward = (yearIsYang && isMale) || (!yearIsYang && !isMale);

    const birthYear = calInfo.effectiveDateTime.year;
    const birthJD = calInfo.effectiveJD;
    const allJie = [
      ...getSolarTermsForYear(birthYear - 1),
      ...getSolarTermsForYear(birthYear),
      ...getSolarTermsForYear(birthYear + 1)
    ].filter(t => t.isJie);

    let targetJie = null;
    if (forward) {
      targetJie = allJie.find(t => t.jdCST > birthJD) || allJie[allJie.length - 1];
    } else {
      for (let i = allJie.length - 1; i >= 0; i--) {
        if (allJie[i].jdCST <= birthJD) {
          targetJie = allJie[i];
          break;
        }
      }
      if (!targetJie) targetJie = allJie[0];
    }

    // 三天折一岁，一天折四个月，一时辰(2小时)折十天 -> diffDays / 3 年
    const diffDays = Math.max(0, Math.abs(targetJie.jdCST - birthJD));
    const exactYears = diffDays / 3;
    let startYears = Math.floor(exactYears);
    const remMonthsExact = (exactYears - startYears) * 12;
    let startMonths = Math.floor(remMonthsExact);
    const remDaysExact = (remMonthsExact - startMonths) * 30;
    let startDays = Math.floor(remDaysExact);
    let startHours = Math.round((remDaysExact - startDays) * 24);
    if (startHours >= 24) {
      startHours -= 24;
      startDays += 1;
    }
    if (startDays >= 30) {
      startDays -= 30;
      startMonths += 1;
    }
    if (startMonths >= 12) {
      startMonths -= 12;
      startYears += 1;
    }

    const startLuckJD = birthJD + exactYears * 365.2422;
    const startLuckDT = jdToGregorian(startLuckJD);
    const startAgeRounded = Math.max(1, Math.round(exactYears));

    const monthGanIdx = calInfo.pillars.month.ganIdx;
    const monthZhiIdx = calInfo.pillars.month.zhiIdx;

    const daYunList = [];
    for (let i = 1; i <= 10; i++) {
      const step = forward ? i : -i;
      const gIdx = ((monthGanIdx + step) % 10 + 10) % 10;
      const zIdx = ((monthZhiIdx + step) % 12 + 12) % 12;
      const startYear = startLuckDT.year + (i - 1) * 10;
      const endYear = startYear + 9;
      const startAge = Math.max(1, startYear - birthYear);
      const endAge = startAge + 9;
      const pillar = buildPillarObj(`dayun_${i}`, '大运', '十年大势', gIdx, zIdx, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);
      pillar.isTransit = true;
      pillar.index = i - 1;
      pillar.startYear = startYear;
      pillar.endYear = endYear;
      pillar.startAge = startAge;
      pillar.endAge = endAge;
      // 百年流年全景表每步大运对应的 10 个流年干支
      const years = [];
      for (let y = startYear; y <= endYear; y++) {
        const yg = ((y - 4) % 10 + 10) % 10;
        const yz = ((y - 4) % 12 + 12) % 12;
        years.push({
          year: y,
          age: y - birthYear,
          gan: STEMS[yg],
          zhi: BRANCHES[yz],
          text: STEMS[yg] + BRANCHES[yz],
          ganWx: STEM_WX[yg],
          zhiWx: BRANCH_WX[yz]
        });
      }
      pillar.years = years;
      daYunList.push(pillar);
    }

    return {
      direction: forward ? '顺排' : '逆排',
      forward,
      targetJieName: targetJie.name,
      targetJieTime: targetJie.str,
      diffDays: Math.round(diffDays * 100) / 100,
      startYears,
      startMonths,
      startDays,
      startHours,
      startAgeText: `出生后${startYears}年${startMonths}个月${startDays}天${startHours}小时起运`,
      startLuckDate: formatDateOnly(startLuckDT),
      startLuckDateCN: formatDateCN(startLuckDT),
      startLuckYear: startLuckDT.year,
      startAgeRounded,
      daYunList
    };
  }

  function buildLiuNianList(daYun, birthYear, natalPillars, favorableInfo, dayGanIdx, gender, yearZhi, dayZhi, forward, shenShaCtx) {
    const list = [];
    const hourGanIdx = natalPillars[3].ganIdx;
    const hourZhiIdx = natalPillars[3].zhiIdx;
    for (let y = daYun.startYear; y <= daYun.endYear; y++) {
      const gIdx = ((y - 4) % 10 + 10) % 10;
      const zIdx = ((y - 4) % 12 + 12) % 12;
      const p = buildPillarObj(`liunian_${y}`, '流年', '岁君当年', gIdx, zIdx, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);
      p.isTransit = true;
      p.year = y;
      p.age = y - birthYear;
      const virtualAge = Math.max(1, p.age + 1);
      p.xiaoYun = calcXiaoYun(hourGanIdx, hourZhiIdx, forward, virtualAge, dayGanIdx);

      const flags = [];
      // 岁运并临
      if (p.text === daYun.text) flags.push({ type: 'risk', label: '岁运并临' });
      // 天克地冲（对原局月柱、日柱或大运）
      const checkTianKeDiChong = (target, label) => {
        const stemKe = (WX_KE[p.ganWx] === target.ganWx || WX_KE[target.ganWx] === p.ganWx) && (p.ganYy === target.ganYy);
        const branchChong = Boolean(BRANCH_LIUCHONG[p.zhi + target.zhi]);
        if (stemKe && branchChong) flags.push({ type: 'risk', label: `天克地冲${label}` });
        else if (branchChong) flags.push({ type: 'warn', label: `冲${label}` });
        else if (BRANCH_LIUHE[p.zhi + target.zhi]) flags.push({ type: 'positive', label: `合${label}` });
      };
      checkTianKeDiChong(natalPillars[1], '月柱提纲');
      checkTianKeDiChong(natalPillars[2], '日柱夫妻宫');

      const favHit = favorableInfo.favorable.includes(p.ganWx) || favorableInfo.favorable.includes(p.zhiWx);
      const unfavHit = favorableInfo.unfavorable.includes(p.ganWx) && favorableInfo.unfavorable.includes(p.zhiWx);
      if (favHit) flags.push({ type: 'positive', label: '喜用神到位' });
      else if (unfavHit) flags.push({ type: 'warn', label: '忌神偏重' });

      p.flags = flags;
      list.push(p);
    }
    return list;
  }

  function buildLiuYueList(year, natalPillars, favorableInfo, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx) {
    const yearGanIdx = ((year - 4) % 10 + 10) % 10;
    const yinMonthGan = ((yearGanIdx % 5) * 2 + 2) % 10; // 五虎遁
    const curTerms = getSolarTermsForYear(year).filter(t => t.isJie);
    const nextTerms = getSolarTermsForYear(year + 1).filter(t => t.isJie);

    const list = [];
    for (let i = 0; i < 12; i++) {
      const zhi = MONTH_ORDER_ZHI[i];
      const zIdx = BRANCHES.indexOf(zhi);
      const gIdx = (yinMonthGan + i) % 10;
      const jieName = MONTH_JIE_NAMES[i];
      const termObj = (i === 11)
        ? nextTerms.find(t => t.name === '小寒')
        : curTerms.find(t => t.name === jieName);
      const nextTermObj = (i === 10)
        ? nextTerms.find(t => t.name === '小寒')
        : (i === 11)
          ? nextTerms.find(t => t.name === '立春')
          : curTerms.find(t => t.name === MONTH_JIE_NAMES[i + 1]);

      const p = buildPillarObj(`liuyue_${year}_${i + 1}`, '流月', `${jieName}节气月`, gIdx, zIdx, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);
      p.isTransit = true;
      p.monthIndex = i + 1;
      p.jieName = jieName;
      p.startDate = termObj ? formatDateOnly(termObj.dt) : '';
      p.startDateTime = termObj ? termObj.str : '';
      p.endDate = nextTermObj ? formatDateOnly(nextTermObj.dt) : '';

      const favHit = favorableInfo.favorable.includes(p.ganWx) || favorableInfo.favorable.includes(p.zhiWx);
      const clashDay = Boolean(BRANCH_LIUCHONG[p.zhi + natalPillars[2].zhi]);
      const clashMonth = Boolean(BRANCH_LIUCHONG[p.zhi + natalPillars[1].zhi]);
      p.highlights = [];
      if (favHit) p.highlights.push('喜用助力');
      if (clashMonth) p.highlights.push('冲月提纲');
      if (clashDay) p.highlights.push('冲夫妻宫');
      list.push(p);
    }
    return list;
  }

  // 节气流月内的逐日流日精准排算（严格从当月交节日起至下月交节前一日止）
  const WEEKDAY_CN = ['日', '一', '二', '三', '四', '五', '六'];

  function buildLiuRiList(liuYue, natalPillars, liuNian, favorableInfo, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx) {
    if (!liuYue || !liuYue.startDate || !liuYue.endDate) return [];
    const [sy, sm, sd] = liuYue.startDate.split('-').map(Number);
    const [ey, em, ed] = liuYue.endDate.split('-').map(Number);
    const startDayNum = jdCSTToDayNumber(gregorianToJD(sy, sm, sd, 12, 0, 0));
    const endDayNum = jdCSTToDayNumber(gregorianToJD(ey, em, ed, 12, 0, 0));
    const totalDays = Math.max(1, Math.min(35, endDayNum - startDayNum));

    const natalDay = natalPillars[2];
    const natalMonth = natalPillars[1];
    const dayGanChar = natalDay.gan;
    const yearGanChar = natalPillars[0].gan;
    const tianyiMap = {
      甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
      乙: ['子', '申'], 己: ['子', '申'],
      丙: ['亥', '酉'], 丁: ['亥', '酉'],
      壬: ['卯', '巳'], 癸: ['卯', '巳'],
      辛: ['寅', '午']
    };
    const guiRenZhis = new Set([...(tianyiMap[dayGanChar] || []), ...(tianyiMap[yearGanChar] || [])]);

    const list = [];
    for (let offset = 0; offset < totalDays; offset++) {
      const curDayNum = startDayNum + offset;
      const dt = jdToGregorian(curDayNum); // curDayNum 即当日 12:00 JD，转精确公历年月日
      const dateStr = formatDateOnly(dt);
      const weekdayIdx = ((curDayNum + 1) % 7 + 7) % 7;
      const dayGzIdx = ((curDayNum + 49) % 60 + 60) % 60;
      const gIdx = dayGzIdx % 10;
      const zIdx = dayGzIdx % 12;

      const p = buildPillarObj(`liuri_${dateStr}`, '流日', '当日窗口', gIdx, zIdx, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);
      p.isTransit = true;
      p.date = dateStr;
      p.monthDay = `${dt.month}/${dt.day}`;
      p.weekday = `周${WEEKDAY_CN[weekdayIdx]}`;
      p.dayOfTerm = offset + 1;

      const signals = [];
      const checkTKDC = (target, label) => {
        const stemKe = (WX_KE[p.ganWx] === target.ganWx || WX_KE[target.ganWx] === p.ganWx) && (p.ganYy === target.ganYy);
        const branchChong = Boolean(BRANCH_LIUCHONG[p.zhi + target.zhi]);
        if (stemKe && branchChong) signals.push({ type: 'risk', label: `天克地冲${label}` });
      };
      checkTKDC(natalDay, '日柱');
      checkTKDC(natalMonth, '月柱');
      if (liuYue) checkTKDC(liuYue, '流月');

      if (p.text === natalDay.text) signals.push({ type: 'warn', label: '伏吟日柱' });
      else if (liuYue && p.text === liuYue.text) signals.push({ type: 'warn', label: '伏吟流月' });

      if (BRANCH_LIUCHONG[p.zhi + natalDay.zhi] && !signals.some(s => s.label.includes('日柱'))) {
        signals.push({ type: 'warn', label: '冲日支' });
      }
      if (BRANCH_LIUCHONG[p.zhi + natalMonth.zhi] && !signals.some(s => s.label.includes('月柱'))) {
        signals.push({ type: 'warn', label: '冲月支' });
      }
      if (liuYue && BRANCH_LIUCHONG[p.zhi + liuYue.zhi] && !signals.some(s => s.label.includes('流月'))) {
        signals.push({ type: 'warn', label: '冲流月' });
      }

      if (BRANCH_LIUHE[p.zhi + natalDay.zhi]) signals.push({ type: 'positive', label: '合日支' });
      if (liuYue && BRANCH_LIUHE[p.zhi + liuYue.zhi]) signals.push({ type: 'positive', label: '合流月' });
      if (guiRenZhis.has(p.zhi)) signals.push({ type: 'positive', label: '贵人日' });

      const ganFav = favorableInfo.favorable.includes(p.ganWx);
      const zhiFav = favorableInfo.favorable.includes(p.zhiWx);
      if (ganFav && zhiFav) signals.push({ type: 'positive', label: '干支喜用' });

      const hasRisk = signals.some(s => s.type === 'risk');
      const hasWarn = signals.some(s => s.type === 'warn');
      const hasPos = signals.some(s => s.type === 'positive');

      p.signals = signals;
      p.dayGrade = hasRisk || (hasWarn && !hasPos) ? '冲动留意' : (hasPos ? '吉顺窗口' : '平和推进');
      p.dotType = hasRisk ? 'risk' : (hasWarn ? 'warn' : (hasPos && (guiRenZhis.has(p.zhi) || BRANCH_LIUHE[p.zhi + natalDay.zhi] || (ganFav && zhiFav)) ? 'positive' : null));
      list.push(p);
    }
    return list;
  }

  function getLiuRiList(chart, monthIndex) {
    if (!chart || !Array.isArray(chart.liuYueList)) return [];
    const idx = Number.isInteger(monthIndex)
      ? Math.max(0, Math.min(11, monthIndex - 1))
      : (chart.selectedLiuYue ? chart.selectedLiuYue.monthIndex - 1 : 0);
    const ly = chart.liuYueList[idx];
    if (!ly) return [];
    const shenShaCtx = (chart.meta && chart.meta._shenShaCtx) || {
      yearGan: chart.pillars[0].gan,
      monthZhi: chart.pillars[1].zhi,
      yearNaYinWx: chart.pillars[0].naYin.slice(-1),
      natalGans: chart.pillars.map(p => p.gan),
      natalZhis: chart.pillars.map(p => p.zhi),
      dayXunKongBranches: chart.pillars[2].xunKong.branches,
      yearXunKongBranches: chart.pillars[0].xunKong.branches
    };
    return buildLiuRiList(
      ly,
      chart.pillars,
      chart.selectedLiuNian,
      chart.favorableInfo,
      chart.pillars[2].ganIdx,
      chart.meta.gender,
      chart.pillars[0].zhi,
      chart.pillars[2].zhi,
      shenShaCtx
    );
  }

  // ==================== 九、零括号白话文案与折叠推导来源生成器 ====================

  // 终极安全阀：确保所有表层纯白话正文零中英文括号 () （）
  function ensureZeroParens(text) {
    if (!text) return '';
    return String(text).replace(/[()（）]/g, '');
  }

  const DAY_MASTER_TRAITS = {
    甲: '如同参天乔木，骨子里正直向上、有主见、重承诺，做事喜欢先把框架立稳再向上生长，不爱拐弯抹角。',
    乙: '如同藤蔓花木，待人温和有韧性、擅长察言观色和借势生长，表面柔和但内心自有坚持，能屈能伸。',
    丙: '如同正午阳光，热情开朗、坦荡直爽、自带感染力，喜欢把事情摆在台面上痛快推进，见不得拖泥带水。',
    丁: '如同暗夜星火，心思细腻、悟性高、有文雅气，平时温和克制，一旦认准目标就会释放出极强专注力。',
    戊: '如同厚重山岳，沉稳可靠、信守承诺、包容度高，擅长守住大盘和扛住压力，只是有时步调偏稳不爱轻易改动。',
    己: '如同润泽田园，细心周全、务实接地气、擅长照顾各方感受，能把零散琐事打理得井井有条，属于润物细无声的实干派。',
    庚: '如同刚毅矿铁，讲义气、果断利落、是非分明，遇到卡点敢于一刀切破局，越是经历高标准打磨越能显出锋芒。',
    辛: '如同精致珠玉，爱惜羽毛、审美在线、对品质和细节要求高，外柔内刚，适合靠精细化专业度赢得尊重。',
    壬: '如同奔流江河，思维开阔、适应力极强、善于捕捉趋势与整合资源，不喜欢被死板条框困住。',
    癸: '如同春风细雨，聪明灵动、感知力敏锐、懂得润物无声地解决问题，擅长以柔克刚和在幕后细心谋划。'
  };

  const TENGOD_PLAIN = {
    比肩: '代表独立自主、平辈协作与坚守原则，适合发挥自我主导力，同时也提醒多听取他人视角。',
    劫财: '代表行动力强、讲义气、善于社交破冰，容易在人群里打开局面，财务和合作上则要提前把账目规则写清楚。',
    食神: '代表温和才华、好品味与细水长流的专业输出，做事从容不迫，靠作品和口碑自然积累回报。',
    伤官: '代表敏锐创意、犀利表达与敢于破旧立新，点子多、爆发力强，配上清晰边界和落地方法最易出彩。',
    偏财: '代表对商机、人脉与资源流动的敏锐嗅觉，视野大、出手活，适合盘活跨界资源与统筹经营。',
    正财: '代表务实稳健、重视现金流与确定性回报，习惯通过踏实耕耘和精细管理积累实在家底。',
    七杀: '代表高压历练、果决魄力与破局担当，遇强则强，把压力转成系统化执行就能建立硬核威望。',
    正官: '代表自律守信、规则意识与体系内口碑，稳重得体，适合走长期信用积累和规范化晋升路线。',
    偏印: '代表独到眼光、冷门专精与深度洞察，思考不走寻常路，在技术研究、策略规划与差异化竞争中极具优势。',
    正印: '代表包容厚道、学习沉淀与长辈贵人缘，底子稳、耐得住性子，擅长知识整合、教研与长期护航。',
    元男: '代表命盘核心自我与精神主轴，是整张四柱审视内外环境的立足原点。',
    元女: '代表命盘核心自我与精神主轴，是整张四柱审视内外环境的立足原点。'
  };

  const LIFE_STAGE_DICT = {
    长生: { phase: '萌芽起步期', plain: '好比草木刚破土、朝阳初升，代表新起点、新机会、学习吸收快与贵人提拔，能量虽未到顶峰却充满朝气和成长空间。', myth: '' },
    沐浴: { phase: '舒展试错期', plain: '好比幼苗迎来春雨洗礼，代表审美在线、人缘桃花活络、好奇心强与爱尝试新鲜事物，同时也提醒容易分心或情绪起伏大，适合给热爱加上纪律护栏。', myth: '' },
    冠带: { phase: '成长亮剑期', plain: '好比少年加冠走向社会，代表开始注重体面、荣誉感与专业形象，上进心强、愿意承担更大角色，正处在快速打磨成形的爬坡段。', myth: '' },
    临官: { phase: '建功立业期', plain: '又称建禄，好比人才步入黄金壮年、独当一面，代表底气扎实、独立自主、执行稳健，靠自身实力和口碑立住饭碗，是最稳的实干旺位之一。', myth: '' },
    帝旺: { phase: '顶峰释放期', plain: '代表气势冲到最高点，主见强、魄力足、行动力和掌控欲都拉满，最适合扛大旗啃硬骨头，同时也提醒水满则溢，越在巅峰越要听得进不同声音。', myth: '' },
    衰: { phase: '转稳沉淀期', plain: '并非衰败倒霉，而是从巅峰冲锋转向沉着稳健，少了几分年少浮躁，多了几分老练、克制与守成智慧，擅长把已有成果稳稳守住。', myth: '古法长生十二宫里的衰只讲气势从顶点开始内收，绝不代表人生走下坡路。' },
    病: { phase: '内省细琢期', plain: '绝不是字面上的生病，而是精力从外放转为向内敏锐，代表心思细、共情力强、想象力丰富且追求细节完美，适合做深度思考、创意策划与温柔陪伴。', myth: '十二长生里的病是能量内敛敏感的状态词，切勿望文生义等同于身体健康出问题。' },
    死: { phase: '静定专注期', plain: '绝不是字面上的生死吉凶，而是外在躁动归于安静，代表定力强、不爱随大流、能把一件事琢磨到极致，在技术钻研、策略复盘与独立思考上极具优势。', myth: '十二长生里的死仅表示某股五行气势静止收束，完全不指向寿元或凶祸。' },
    墓: { phase: '收藏积蓄期', plain: '好比丰收之后入仓收藏，代表务实低调、懂攒资源、重家庭归宿与资产沉淀，平时能量深藏不露，一遇岁运冲开仓库就会把积蓄亮出来变现。', myth: '十二长生里的墓在子平里也称库，喜用入库主能存财守成，并非吓人的凶词。' },
    绝: { phase: '换轨重生期', plain: '绝不是绝路，而是旧周期彻底翻篇、轻装上阵的转折点，代表思维跳跃、适应力极强、不爱被旧经验束缚，最容易在危机或换赛道时完成绝处逢生。', myth: '十二长生里的绝代表旧气散尽、新气将生的临界点，往往自带破旧立新的灵气。' },
    胎: { phase: '构想酝酿期', plain: '好比种子刚刚结胎，代表脑子里点子多、愿景大、善策划布局，但落地执行往往需要耐心孵化和靠谱搭档协助，切忌三分钟热度。', myth: '' },
    养: { phase: '蓄能培根期', plain: '好比果实临产前的安静滋养，代表温和厚道、耐得住慢热积累、有长辈或平台托底，看似不急不躁，实则在默默把根基养厚。', myth: '' }
  };

  function inferTenGodDomainEvents(tenGod, isFav, scale) {
    const map = {
      正官: {
        L1: isFav ? '职场晋升管理层、进入更规范大平台、建立长久行业公信力或女命正缘成家立业' : '行业监管收紧、职场考核压力大增、规章束缚感偏重或换岗承压',
        L2: isFav ? '年度升职加薪、考证上岸、签约大客户或确立正式婚恋承诺' : '年度岗位调整、上司要求苛刻、合规风控摩擦或名誉承压',
        L3: isFav ? '本月绩效评优、面试定岗、官方审批落定或重要规则拍板' : '本月加班迎检、流程卡壳、与上级沟通偏紧绷'
      },
      七杀: {
        L1: isFav ? '跨界破局创业、掌管硬核新业务、在高竞争赛道杀出重围建立权威' : '十年赛道洗牌剧烈、长期高压攻坚、人际竞争激烈或透支精力',
        L2: isFav ? '年度接手重磅攻坚项目、职位跃升、果断转型或解决历史遗留难题' : '年度突发变动、小人竞争、高强度奔波或情绪与体力过载',
        L3: isFav ? '本月拿下一场硬仗、果断签单破冰或快速清理遗留卡点' : '本月突发急活扎堆、沟通火气偏旺、防冲动做决定'
      },
      正财: {
        L1: isFav ? '收入结构稳步抬升、置业安家攒实产、靠主业经营积累可观家底' : '十年现金流偏紧、为现实开销操劳或重资产投入回报周期拉长',
        L2: isFav ? '年度主业营收增长、发大额奖金、买房置业定居或男命步入稳定婚姻' : '年度大笔家庭开销、回款偏慢、资金周转紧绷或伴侣消费观念磨合',
        L3: isFav ? '本月回款到账、主业业绩达标、落实置业合同或薪资落袋' : '本月临时大额账单、预算超支或为钱款核对费心'
      },
      偏财: {
        L1: isFav ? '跨界经营、投资布局、渠道扩张或把握行业红利实现财富量级跃迁' : '大起大落式的资金波动、盲目扩张摊子过大或合作账目纠纷',
        L2: isFav ? '年度谈成大额合作、副业或投资变现、拓展外地大市场或意外得财' : '年度投资回撤、借贷担保风险、大额流动性支出或父辈事务操心',
        L3: isFav ? '本月大单成交、红利分红落袋、外联谈生意顺畅出彩' : '本月谨防冲动消费、高风险投机或差旅应酬破费'
      },
      食神: {
        L1: isFav ? '凭核心手艺、口碑产品或内容创作走出从容长青赛道，生活品质升级' : '节奏偏慢、安于舒适区错失风口或想法多落地慢',
        L2: isFav ? '年度推出代表作品、副业口碑爆发、添丁备孕或享受高品质居家生活' : '年度产出效率变慢、精力涣散或因拖延错失窗口',
        L3: isFav ? '本月创意顺畅、作品上线收获好评、社交聚会愉快舒心' : '本月状态略慵懒、执行进度容易往后拖延'
      },
      伤官: {
        L1: isFav ? '打破旧格局自立门户、靠技术专利或锐利表达成为细分领域破局者' : '频繁跳槽折腾、与既有体系规则顶牛或口舌是非偏多',
        L2: isFav ? '年度推出颠覆性新方案、跨界出圈成名、主动换赛道跃升' : '年度离职换环境、职场顶撞权威、合约纠纷或伴侣口角升级',
        L3: isFav ? '本月提案惊艳全场、灵光一现破难题、表达谈判占尽先机' : '本月情绪直率易得罪人、重要场合务必收敛锋芒'
      },
      正印: {
        L1: isFav ? '深耕学历职称与专业壁垒、背靠大树平台或长辈资产托举安稳壮大' : '过度保守求稳、依赖环境不愿破局或被家庭琐事牵绊脚步',
        L2: isFav ? '年度拿证升学、购置房产安居、获权威贵人背书或母辈长辈添福助力' : '年度节奏停滞、决策优柔寡断或长辈健康需要多花精力照看',
        L3: isFav ? '本月方案获批、长辈上司给力撑腰、静心充电收获满满' : '本月思虑偏多行动力偏慢、文书审批易拖延'
      },
      偏印: {
        L1: isFav ? '切入冷门高壁垒领域、研究方法论或新兴技术建立独特差异化护城河' : '赛道孤冷曲高和寡、精神内耗偏重或反复推翻原有计划',
        L2: isFav ? '年度悟透关键瓶颈、拿下偏门专业突破、完成深度战略复盘转型' : '年度计划临时生变、内心孤独感加重或警惕与合伙人理念分叉',
        L3: isFav ? '本月灵感敏锐适合闭关攻坚、拆解复杂难题效率极高' : '本月容易想多钻牛角尖、签协议防细节暗坑'
      },
      比肩: {
        L1: isFav ? '结交同频硬核合伙人、共同做大事业盘面，自身独立扛事能力大涨' : '行业同行内卷加剧、分润抢单激烈或与熟人因钱财边界生嫌隙',
        L2: isFav ? '年度组建核心团队、朋友搭桥成事、靠独立执行力拿下关键里程碑' : '年度合作拆伙、同行抢单分流、借钱耗财或伴侣争执谁说了算',
        L3: isFav ? '本月团队配合默契、平辈朋友顺手帮忙把事推进落地' : '本月防同事竞争抢功或人情借支拉扯'
      },
      劫财: {
        L1: isFav ? '借大圈子人脉资源抱团冲锋、快速抢占市场份额与开拓新城市' : '十年财务留存难、合作分钱风波频发或情绪冲动做错大决定',
        L2: isFav ? '年度靠人脉破冰拓客、团队扩张提速、快速打开对外局面' : '年度谨防大额破财、投资踩坑、合伙账目扯皮或感情第三方干扰',
        L3: isFav ? '本月社交破冰顺畅、拉人组局谈合作势头很猛' : '本月防冲动花钱、替人背锅或情绪上头起口角'
      }
    };
    const entry = map[tenGod] || map.正官;
    return entry[scale] || entry.L2;
  }

  function buildTransitAnalysis(natalPillars, daYun, liuNian, liuYue, strengthInfo, favorableInfo, qiongtong, stemRoots, pattern, liuYueList, liuRiList, liuRi) {
    const activePillars = [...natalPillars, daYun, liuNian];
    if (liuYue) activePillars.push(liuYue);
    if (liuRi) activePillars.push(liuRi);

    const allDynamicRelations = analyzeInteractions(activePillars, natalPillars[1].zhi);
    const dynamicRelations = allDynamicRelations.filter(rel =>
      rel.positions.some(pos => pos.startsWith('dayun_') || pos.startsWith('liunian_') || pos.startsWith('liuyue_') || pos.startsWith('liuri_'))
    );

    // 严分四级独立叠加，防止下级流月/流日反串污染上级 L1 大运 / L2 流年关系
    const dyOnlyRels = analyzeInteractions([...natalPillars, daYun], natalPillars[1].zhi);
    const lnStackRels = analyzeInteractions([...natalPillars, daYun, liuNian], natalPillars[1].zhi);
    const lyStackRels = liuYue ? analyzeInteractions([...natalPillars, daYun, liuNian, liuYue], natalPillars[1].zhi) : [];

    const filterRelsFor = (sourceList, prefix) => sourceList.filter(rel =>
      rel.positions.some(pos => pos.startsWith(prefix)) &&
      rel.positions.some(pos => ['year', 'month', 'day', 'hour'].includes(pos))
    );

    const evalPolarity = (p) => {
      const ganFav = favorableInfo.favorable.includes(p.ganWx);
      const zhiFav = favorableInfo.favorable.includes(p.zhiWx);
      const ganUnfav = favorableInfo.unfavorable.includes(p.ganWx);
      const zhiUnfav = favorableInfo.unfavorable.includes(p.zhiWx);
      const tiaoHouHit = qiongtong.priority.includes(p.gan) || p.hiddenStems.some(h => qiongtong.priority[0] === h.gan);
      if (ganFav && zhiFav) return { tone: 'positive', isFav: true, short: '干支双喜用齐助', desc: '天干地支双双踩在喜用五行上，顺风发力最省劲' };
      if (zhiFav || (ganFav && !zhiUnfav) || tiaoHouHit) return { tone: 'positive', isFav: true, short: '喜用或调候到位', desc: '带有喜用与调候活水，整体助力大于阻力' };
      if (ganUnfav && zhiUnfav) return { tone: 'risk', isFav: false, short: '干支双忌偏逆', desc: '天干地支都偏逆喜用，阻力、变动与消耗感明显偏重' };
      if (zhiUnfav) return { tone: 'warn', isFav: false, short: '地支忌神承压', desc: '底层地支偏逆喜用，表面机会虽有但落地磨合偏多' };
      return { tone: 'neutral', isFav: true, short: '平顺过渡调衡', desc: '气场不偏不倚，属于顺中带磨、按部就班推进的阶段' };
    };

    // 工具：查运限地支是否给原局无根/弱根天干补了强根
    const findRootReplenished = (transitPillar) => {
      if (!Array.isArray(stemRoots)) return [];
      const tHiddenWx = new Set(transitPillar.hiddenStems.map(h => h.wx));
      return stemRoots
        .filter(sr => (sr.powerLabel === '虚浮无根' || sr.powerLabel === '力弱受制') && tHiddenWx.has(sr.ganWx))
        .map(sr => `${sr.pillarTitle}${sr.gan}${sr.tenGod}`);
    };

    // ==================== L1：十年大运 × 原局八字 ====================
    const dyPol = evalPolarity(daYun);
    const dyNatalRels = filterRelsFor(dyOnlyRels, 'dayun_');
    const dyReplenished = findRootReplenished(daYun);
    const dyHitPalaces = [...new Set(dyNatalRels.flatMap(r => r.positions).filter(k => ['year', 'month', 'day', 'hour'].includes(k)))];
    const dyPatternNote = (pattern && pattern.jiList && pattern.jiList.length && (favorableInfo.favorable.includes(daYun.ganWx) || favorableInfo.favorable.includes(daYun.zhiWx)))
      ? `同时这步运带来喜用之气，有助于给原局${pattern.patternName}补齐救应相神。`
      : '';

    const l1Relation = ensureZeroParens(
      `大运${daYun.text}天干透${daYun.tenGod}、地支承${daYun.hiddenStems[0].tenGod}，与原局对照属${dyPol.short}，${dyPol.desc}。` +
      (dyReplenished.length > 0
        ? `尤为关键的是，大运地支${daYun.zhi}替原局原本虚弱的${dyReplenished.join('、')}补上了实根，让这颗十神在这十年里真正站稳发力。`
        : '') +
      (dyNatalRels.length > 0
        ? `干支联动上触发了${dyNatalRels.slice(0, 3).map(r => `${r.name}牵动${r.palaceLink}`).join('；')}。`
        : '大运地支与原局四支未构成剧烈刑冲，十年底盘变化以温和渐进为主。') +
      dyPatternNote
    );

    const dyPalaceEvents = [];
    if (dyHitPalaces.includes('month')) dyPalaceEvents.push('主业行业赛道切换、核心平台跃迁或父母家境阶段大变化');
    if (dyHitPalaces.includes('day')) dyPalaceEvents.push('婚恋成家、定居城市迁移或家庭结构进入新周期');
    if (dyHitPalaces.includes('hour')) dyPalaceEvents.push('组建核心下属团队、子女成长转段或个人长线资产成型');
    if (dyHitPalaces.includes('year')) dyPalaceEvents.push('离乡拓展新版图或长辈家族资源承接调整');
    const l1Events = ensureZeroParens(
      `核心主线指向${inferTenGodDomainEvents(daYun.tenGod, dyPol.isFav, 'L1')}。` +
      (dyPalaceEvents.length > 0 ? `由于引动了对应宫位，这十年格外容易迎来：${dyPalaceEvents.slice(0, 3).join('；')}。` : '这十年更适合在既有主航道上稳步做深做厚，靠复利实现阶层或财富量级抬升。')
    );

    // ==================== L2：一年流年 × 大运与原局 ====================
    const lnPol = evalPolarity(liuNian);
    const lnNatalRels = filterRelsFor(lnStackRels, 'liunian_');
    const lnDyRels = lnStackRels.filter(r =>
      r.positions.some(p => p.startsWith('liunian_')) && r.positions.some(p => p.startsWith('dayun_'))
    );
    let lnVsDyDesc = '流年与大运各自独立发力、步调相对平和';
    if (liuNian.text === daYun.text) {
      lnVsDyDesc = '流年与大运构成岁运并临，同字力量双倍叠加，喜用则大事迅速兑现、忌神则伏吟反复与波折感翻倍';
    } else if (BRANCH_LIUCHONG[liuNian.zhi + daYun.zhi] && (WX_KE[liuNian.ganWx] === daYun.ganWx || WX_KE[daYun.ganWx] === liuNian.ganWx) && liuNian.ganYy === daYun.ganYy) {
      lnVsDyDesc = '流年与大运构成天克地冲，当年极易出现与大运主线反向拉扯的剧烈转折，必须留足安全垫';
    } else if (lnDyRels.some(r => r.category.includes('冲'))) {
      lnVsDyDesc = `流年与大运地支相冲，把原本平稳的十年节奏瞬间搅动起来，当年是该大运里的关键分水岭`;
    } else if (lnDyRels.some(r => r.category.includes('合'))) {
      lnVsDyDesc = `流年与大运形成${lnDyRels.find(r => r.category.includes('合')).name}，岁运联手放大同一方向，当年立项与兑现速度明显加快`;
    } else if (WX_SHENG[daYun.zhiWx] === liuNian.zhiWx || WX_SHENG[liuNian.zhiWx] === daYun.zhiWx) {
      lnVsDyDesc = '流年与大运地支相生合力，大运铺好的底盘在今年顺水推舟结出果实';
    }

    const lnHitPalaces = [...new Set(lnNatalRels.flatMap(r => r.positions).filter(k => ['year', 'month', 'day', 'hour'].includes(k)))];
    const l2Relation = ensureZeroParens(
      `${liuNian.year}年${liuNian.text}流年透${liuNian.tenGod}、坐${liuNian.hiddenStems[0].tenGod}，属${lnPol.short}。与大运关系上，${lnVsDyDesc}。` +
      (lnNatalRels.length > 0
        ? `对原局具体动作是${lnNatalRels.slice(0, 3).map(r => `${r.name}触动${r.palaceLink}`).join('；')}，把大运潜伏的趋势落到了今年具体宫位上。`
        : '对原局四柱没有直接强烈冲刑，当年更多按天干地支十神象义稳步展开。')
    );

    const lnPalaceEvents = [];
    if (lnHitPalaces.includes('month')) lnPalaceEvents.push('职位升迁或跳槽换岗、部门重组、或父母家事重点照看');
    if (lnHitPalaces.includes('day')) lnPalaceEvents.push('领证结婚、感情关键磨合、买房装修搬迁或居家环境大换新');
    if (lnHitPalaces.includes('hour')) lnPalaceEvents.push('添丁备孕、子女升学、下属团队换血或副业大笔资金进出');
    if (lnHitPalaces.includes('year')) lnPalaceEvents.push('长辈健康关怀、老家事务处理或跨城远行布局');
    const l2Events = ensureZeroParens(
      `当年标志性事件偏向${inferTenGodDomainEvents(liuNian.tenGod, lnPol.isFav, 'L2')}。` +
      (lnPalaceEvents.length > 0 ? `结合被流年直接点亮的宫位，全年重点关注${lnPalaceEvents.join('；')}。` : '全年节奏可控，适合围绕主业核心指标做一到两件标志性落地。')
    );

    // ==================== L3：节气流月 × 流年与原局 ====================
    let l3ActiveLabel = '';
    let l3Relation = '';
    let l3Events = '';
    let keyMonths = [];
    if (Array.isArray(liuYueList) && liuYueList.length === 12) {
      keyMonths = liuYueList
        .map((ly, idx) => {
          const isFav = favorableInfo.favorable.includes(ly.ganWx) && favorableInfo.favorable.includes(ly.zhiWx);
          const clashDay = Boolean(BRANCH_LIUCHONG[ly.zhi + natalPillars[2].zhi]);
          const clashMonth = Boolean(BRANCH_LIUCHONG[ly.zhi + natalPillars[1].zhi]);
          const clashLn = Boolean(BRANCH_LIUCHONG[ly.zhi + liuNian.zhi]);
          const combineDay = Boolean(BRANCH_LIUHE[ly.zhi + natalPillars[2].zhi]);
          let tag = '';
          let tone = 'neutral';
          let prio = 0;
          if (clashDay) { tag = '冲夫妻宫'; tone = 'risk'; prio = 5; }
          else if (clashMonth) { tag = '冲事业提纲'; tone = 'warn'; prio = 4; }
          else if (clashLn) { tag = '岁破冲流年'; tone = 'risk'; prio = 4; }
          else if (isFav) { tag = '双喜用发力月'; tone = 'positive'; prio = 3; }
          else if (combineDay) { tag = '合夫妻宫顺月'; tone = 'positive'; prio = 2; }
          return { monthIndex: idx + 1, jieName: ly.jieName, text: ly.text, startDate: ly.startDate, tag, tone, prio };
        })
        .filter(x => x.prio > 0)
        .sort((a, b) => b.prio - a.prio)
        .slice(0, 4);
    }

    if (liuYue) {
      const lyPol = evalPolarity(liuYue);
      const lyNatalRels = filterRelsFor(lyStackRels, 'liuyue_');
      const lyLnRels = lyStackRels.filter(r =>
        r.positions.some(p => p.startsWith('liuyue_')) && r.positions.some(p => p.startsWith('liunian_'))
      );
      l3ActiveLabel = `${liuYue.jieName} ${liuYue.text}月 · ${liuYue.startDate.slice(5)}至${liuYue.endDate.slice(5)}`;
      l3Relation = ensureZeroParens(
        `本月从${liuYue.jieName}交节起行${liuYue.text}气场，透${liuYue.tenGod}、坐${liuYue.hiddenStems[0].tenGod}，属${lyPol.short}。` +
        (lyLnRels.length > 0
          ? `流月与流年构成${lyLnRels[0].name}，直接把${liuNian.year}年的年度信号在这个月点火放大。`
          : `流月对${liuNian.year}年流年主要起平稳承接与推进作用。`) +
        (lyNatalRels.length > 0
          ? `同时触动原局${lyNatalRels.slice(0, 2).map(r => `${r.name}影响${r.palaceLink}`).join('、')}，是年度事件落地的具体应期月份。`
          : '对原局四柱没有猛烈冲克，本月事务推进较可控。')
      );
      l3Events = ensureZeroParens(
        `月度具体节点偏向${inferTenGodDomainEvents(liuYue.tenGod, lyPol.isFav, 'L3')}。` +
        (lyNatalRels.some(r => r.positions.includes('day') && r.severity === 'risk')
          ? '因本月直接冲动夫妻宫，出差奔波或伴侣阶段性口角磨合概率升高，有话好好说、避开情绪上头。'
          : lyNatalRels.some(r => r.positions.includes('month') && r.severity === 'risk')
            ? '因本月冲动父母事业宫，容易迎来临时差旅外派、加班攻坚、岗位调整或项目交付硬节点。'
            : '适合围绕本月核心节点安排签约、面试汇报、款项结算或阶段复盘。')
      );
    } else {
      l3ActiveLabel = `${liuNian.year}年12节气流月总览 · 未锁定单月`;
      const keyDesc = keyMonths.length > 0
        ? keyMonths.map(m => `${m.jieName}${m.text}月偏${m.tag}`).join('，')
        : '全年十二流月走势分布较均匀，无单一极端冲破月';
      l3Relation = ensureZeroParens(
        `节气流月好比年度事件的精准点火器，流年定下这一年会发生什么，流月决定它落在哪个月引爆或兑现。扫描${liuNian.year}年全年十二节气月，最值得提前标注的节点是：${keyDesc}。`
      );
      l3Events = ensureZeroParens(
        '月度层面主要对应项目签约上线、款项到账或大额开销、面试定岗、出差外派、阶段加班攻坚以及伴侣小周期磨合。点开左盘流月流日或下方月度速览即可切入单月深解。'
      );
    }

    // ==================== L4：当日流日 × 流月与原局 ====================
    let l4ActiveLabel = '';
    let l4Relation = '';
    let l4Events = '';
    let keyDays = [];

    if (Array.isArray(liuRiList) && liuRiList.length > 0) {
      keyDays = liuRiList
        .filter(d => d.signals && d.signals.length > 0)
        .map(d => {
          const topSig = d.signals[0];
          const prio = topSig.type === 'risk' ? 5 : (topSig.label.includes('贵人') || topSig.label.includes('合日') || topSig.label.includes('干支喜用') ? 4 : 3);
          return {
            date: d.date,
            monthDay: d.monthDay,
            weekday: d.weekday,
            text: d.text,
            tag: topSig.label,
            tone: topSig.type,
            prio
          };
        })
        .sort((a, b) => b.prio - a.prio)
        .slice(0, 6);
    }

    if (liuRi && liuYue) {
      const lrPol = evalPolarity(liuRi);
      const lrSigs = (liuRi.signals || []).map(s => s.label);
      const hasRiskSig = (liuRi.signals || []).some(s => s.type === 'risk' || s.type === 'warn');
      const hasPosSig = (liuRi.signals || []).some(s => s.type === 'positive');
      l4ActiveLabel = `${liuRi.date} ${liuRi.weekday} · ${liuRi.text}流日`;
      l4Relation = ensureZeroParens(
        `流日管辖量级最轻，推不动十年大运与流年大盘，绝不代表大灾大福，只管这一两天的办事顺逆、体感精力与关键扳机。本日${liuRi.text}透${liuRi.tenGod}、坐${liuRi.hiddenStems[0].tenGod}，属${lrPol.short}` +
        (lrSigs.length > 0 ? `，与流月原局触发了${lrSigs.join('、')}。` : '，与流月及原局干支相安无冲，属于平稳日常窗口。')
      );
      l4Events = ensureZeroParens(
        hasRiskSig
          ? `当天属于冲动留意日，多体现为临时日程变动、赶路奔波、沟通火气偏大或琐事插曲打乱节奏。操作建议：宜稳守核对细节、留出通勤与回复缓冲，重要谈判和情绪争执尽量避开硬碰硬。`
          : hasPosSig
            ? `当天属于吉顺窗口日，多体现为精力清爽、沟通顺畅、贵人回应积极，很适合作为本月重要待办拍板落槌的那一天。操作建议：宜主动推进签约、提案汇报、关键沟通或收尾定案。`
            : `当天属于平和推进日，能量平稳无大起大落，多体现为按部就班处理日常工作与生活琐务。操作建议：照常稳步推进手头计划，把细节打扎实即可。`
      );
    } else if (liuYue) {
      l4ActiveLabel = `${liuYue.jieName}${liuYue.text}月关键流日 · 点选单日细看`;
      const posDays = keyDays.filter(d => d.tone === 'positive').slice(0, 3);
      const warnDays = keyDays.filter(d => d.tone !== 'positive').slice(0, 3);
      l4Relation = ensureZeroParens(
        `流日是四级体系里最轻的一层，绝不决定人生大格局，主要充当当天体感顺逆和待办落槌的择日窗口。本月共含${liuRiList ? liuRiList.length : 30}个节气日，` +
        (posDays.length ? `吉顺窗口可优先留意${posDays.map(d => `${d.monthDay}${d.text}日${d.tag}`).join('、')}；` : '') +
        (warnDays.length ? `冲动留意日可提前避峰${warnDays.map(d => `${d.monthDay}${d.text}日${d.tag}`).join('、')}。` : '整月流日分布平和。')
      );
      l4Events = ensureZeroParens(
        '单日层面只管一两天的精力状态、谈判签约顺畅度、临时差旅消息、人际火气或待办拍板的那一天。点击左盘流日网格或下方关键日期芯片，即可把该流日叠进主盘细查。'
      );
    } else {
      l4ActiveLabel = '尚未选定节气流月 · 选月后自动展开逐日流日';
      l4Relation = ensureZeroParens(
        '流日能量最轻、推不动大运流年大势，必须依托具体的节气流月来看才精准。先在左盘展开流月流日并点选任一节气月，就会立刻排出该月每一天的流日干支、贵人日与冲日窗口。'
      );
      l4Events = ensureZeroParens(
        '选中流日后可用来参考当天宜积极拍板签约还是宜稳守核对细节，精准做到大运看战略、流年看大事、流月看落点、流日看择时。'
      );
    }

    const levels = [
      {
        code: 'L1',
        key: 'dayun',
        tierName: '十年大运',
        scopeLabel: '赛道与气候级',
        weightDesc: '管十年人生大转向与底层土壤',
        activeLabel: ensureZeroParens(`${daYun.text}大运 · ${daYun.startYear}至${daYun.endYear}年 · 实岁${daYun.startAge}至${daYun.endAge}岁`),
        tone: dyPol.tone,
        relationToNatal: l1Relation,
        eventScaleTitle: '十年跨度战略大事',
        likelyEvents: l1Events
      },
      {
        code: 'L2',
        key: 'liunian',
        tierName: '一年流年',
        scopeLabel: '立项与兑现级',
        weightDesc: '管当年大事件总开关与应期兑现',
        activeLabel: ensureZeroParens(`${liuNian.year}年 ${liuNian.text}流年 · 实岁${liuNian.age}岁`),
        tone: lnPol.tone,
        relationToNatal: l2Relation,
        eventScaleTitle: '年度标志性事件',
        likelyEvents: l2Events
      },
      {
        code: 'L3',
        key: 'liuyue',
        tierName: '节气流月',
        scopeLabel: '推进与点火级',
        weightDesc: '管年度事件落在哪一月点火兑现',
        activeLabel: ensureZeroParens(l3ActiveLabel),
        tone: liuYue ? evalPolarity(liuYue).tone : 'neutral',
        relationToNatal: l3Relation,
        eventScaleTitle: '月度具体节点事',
        likelyEvents: l3Events,
        keyMonths
      },
      {
        code: 'L4',
        key: 'liuri',
        tierName: '当日流日',
        scopeLabel: '单日窗口与体感级',
        weightDesc: '管当天办事顺逆、精力体感与扳机落槌',
        activeLabel: ensureZeroParens(l4ActiveLabel),
        tone: liuRi ? (liuRi.dayGrade === '冲动留意' ? 'warn' : (liuRi.dayGrade === '吉顺窗口' ? 'positive' : 'neutral')) : 'neutral',
        relationToNatal: l4Relation,
        eventScaleTitle: '单日轻量体感与择日动作',
        likelyEvents: l4Events,
        keyDays
      }
    ];

    const headlineParts = [`当前聚焦${daYun.text}大运与${liuNian.year}年${liuNian.text}流年`];
    if (liuYue) headlineParts.push(`细看${liuYue.jieName}节气${liuYue.text}月`);
    if (liuRi) headlineParts.push(`锁定${liuRi.monthDay}${liuRi.text}流日`);

    const paragraphs = [
      ensureZeroParens(`第一级十年大运：${l1Relation}`),
      ensureZeroParens(`第二级当年流年：${l2Relation}`),
      ensureZeroParens(`第三级节气流月：${l3Relation}`),
      ensureZeroParens(`第四级当日流日：${l4Relation}`)
    ];

    return {
      headline: ensureZeroParens(headlineParts.join('，')),
      daYunText: daYun.text,
      liuNianYear: liuNian.year,
      liuNianText: liuNian.text,
      liuYueText: liuYue ? liuYue.text : null,
      liuRiDate: liuRi ? liuRi.date : null,
      liuRiText: liuRi ? liuRi.text : null,
      flags: liuNian.flags,
      dynamicRelations,
      levels,
      paragraphs,
      derivation: [
        `L1 大运柱：${daYun.text}（${daYun.startYear}–${daYun.endYear}，实岁${daYun.startAge}–${daYun.endAge}岁，天干${daYun.tenGod}，藏干${daYun.hiddenStems.map(h => h.gan + h.tenGod).join('、')}，日主临${daYun.dayLifeStage}，纳音${daYun.naYin}）`,
        `L2 流年柱：${liuNian.year}年 ${liuNian.text}（天干${liuNian.tenGod}，藏干${liuNian.hiddenStems.map(h => h.gan + h.tenGod).join('、')}，日主临${liuNian.dayLifeStage}）`,
        liuYue ? `L3 节气流月：${liuYue.jieName}（${liuYue.startDateTime} 交节）起 ${liuYue.text}月（五虎遁定干，天干${liuYue.tenGod}，日主临${liuYue.dayLifeStage}）` : 'L3 节气流月：当前查看全年 12 节气月总览，点选具体流月可展开应期与流日。',
        liuRi ? `L4 当日流日：${liuRi.date}（${liuRi.weekday}）${liuRi.text}（天干${liuRi.tenGod}，日主临${liuRi.dayLifeStage}，信号：${liuRi.signals.length ? liuRi.signals.map(s => s.label).join('、') : '平和无冲'}）` : 'L4 当日流日：选定节气流月后即可按公历日期点选任意流日。',
        dynamicRelations.length
          ? `动态合冲刑害触发：${dynamicRelations.slice(0, 8).map(r => `${r.name}（${r.labels.join('+')}）`).join('；')}`
          : '动态合冲刑害触发：当前选定岁运未构成显著冲刑。'
      ]
    };
  }

  function buildPillarDrilldown(pillar, context) {
    const { natalPillars, stemRoots, natalRelations, favorableInfo, dayPillar, fourPalaces, transit } = context;
    const isNatal = ['year', 'month', 'day', 'hour'].includes(pillar.key);
    const rootInfo = stemRoots.find(r => r.pillarKey === pillar.key);
    const rels = natalRelations.filter(r => r.positions.includes(pillar.key));

    // 若点击的是动态运限柱（大运/流年/流月/流日），直接按该等级讲透「跟原局八字的关系 + 该等级可能发生的事」！
    if (!isNatal && transit && Array.isArray(transit.levels)) {
      const slot = normalizePillarSlot(pillar.key) || 'dayun';
      const lv = transit.levels.find(x => x.key === slot);
      if (lv) {
        return {
          focusType: 'pillar',
          focusKey: slot,
          stemWx: pillar.ganWx,
          stemTheme: WX_THEMES[pillar.ganWx] || WX_THEMES.木,
          title: ensureZeroParens(`${lv.tierName} · ${pillar.text}`),
          subtitle: ensureZeroParens(`${lv.scopeLabel} · ${lv.activeLabel}`),
          paragraphs: [
            ensureZeroParens(`管辖定位：${lv.tierName}属于${lv.scopeLabel}，${lv.weightDesc}。天干${pillar.gan}呈${pillar.tenGod}，地支${pillar.zhi}本气为${pillar.hiddenStems[0].tenGod}。`),
            ensureZeroParens(`跟原局八字的关系：${lv.relationToNatal}`),
            ensureZeroParens(`${lv.eventScaleTitle}：${lv.likelyEvents}`)
          ],
          derivation: [
            `运限柱干支：${lv.tierName} ${pillar.text}（${pillar.ganYy}${pillar.ganWx} / ${pillar.zhiYy}${pillar.zhiWx}），纳音「${pillar.naYin}」，旬空「${pillar.xunKong.text}」`,
            `藏干与十神：${pillar.hiddenStems.map(h => `${h.gan}（${h.role}·${h.tenGod}）`).join('、')}`,
            `十二长生：日元${dayPillar.gan}临此支为「${pillar.dayLifeStage}」，本柱天干${pillar.gan}自坐为「${pillar.selfLifeStage}」`,
            `盘面神煞：${(pillar.shenSha || []).length ? pillar.shenSha.join('、') : '此柱无特殊传统神煞'}`
          ]
        };
      }
    }

    const palaceObj = Array.isArray(fourPalaces) ? fourPalaces.find(fp => fp.key === pillar.key) : null;
    const ganIsFav = favorableInfo.favorable.includes(pillar.ganWx);
    const zhiIsFav = favorableInfo.favorable.includes(pillar.zhiWx);
    const favLine = (ganIsFav && zhiIsFav)
      ? '这一柱天干与地支双双落入喜用五行，属于全盘最能借力的加分宫位。'
      : (ganIsFav || zhiIsFav)
        ? '这一柱干支中有一半落入喜用五行，既有助力也有磨合，善用优势面就能稳稳出彩。'
        : '这一柱五行偏重非喜用之气，相关人生领域需要更多耐心打磨与规矩边界。';

    const paragraphs = [];
    if (palaceObj) {
      paragraphs.push(...palaceObj.paragraphs);
    } else {
      paragraphs.push(ensureZeroParens(`天干${pillar.gan}属${pillar.ganYy}${pillar.ganWx}，在盘中定位为${pillar.tenGod}。${TENGOD_PLAIN[pillar.tenGod] || ''}`));
      paragraphs.push(ensureZeroParens(favLine));
    }
    if (rootInfo) {
      paragraphs.push(ensureZeroParens(`根气实力核查：${rootInfo.plainLine}`));
    }

    const derivation = [
      `宫位干支：${pillar.title} ${pillar.text}（${pillar.ganYy}${pillar.ganWx} / ${pillar.zhiYy}${pillar.zhiWx}），纳音「${pillar.naYin}」，旬空「${pillar.xunKong.text}」`,
      `藏干与十神：${pillar.hiddenStems.map(h => `${h.gan}（${h.role}·${h.tenGod}）`).join('、')}`,
      `十二长生：日元${dayPillar.gan}临此支为「${pillar.dayLifeStage}」，本柱天干${pillar.gan}自坐为「${pillar.selfLifeStage}」`,
      rootInfo ? `通根深浅（《滴天髓》）：${pillar.gan}属「${rootInfo.rootTier} · ${rootInfo.powerLabel}」（${rootInfo.rootLocations.length ? rootInfo.rootLocations.join('、') : '四支无根'}）` : `动态柱位：与原局日元${dayPillar.gan}构成${pillar.tenGod}联动`,
      rels.length ? `卷入冲合刑害：${rels.map(r => `${r.name}（${r.labels.join('+')}）`).join('；')}` : '卷入冲合刑害：原局该柱静稳无剧烈刑冲'
    ];

    return {
      focusType: 'pillar',
      focusKey: pillar.key,
      stemWx: pillar.ganWx,
      stemTheme: WX_THEMES[pillar.ganWx] || WX_THEMES.木,
      title: ensureZeroParens(palaceObj ? `${palaceObj.palaceTitle} · ${pillar.text}` : `${pillar.title} · ${pillar.text}`),
      subtitle: ensureZeroParens(`${palaceObj ? palaceObj.ageRange + ' · ' : ''}天干${pillar.tenGod}${rootInfo ? ' · ' + rootInfo.powerLabel : ''} · 地支${pillar.hiddenStems[0].tenGod}`),
      paragraphs,
      derivation
    };
  }

  function buildTenGodDrilldown(tenGodName, natalPillars, pattern, favorableInfo, stemRoots) {
    const hits = [];
    const stemHits = [];
    natalPillars.forEach(p => {
      if (p.tenGod === tenGodName) {
        hits.push(`${p.title}天干${p.gan}`);
        const r = Array.isArray(stemRoots) ? stemRoots.find(x => x.pillarKey === p.key) : null;
        if (r) stemHits.push(`${p.title}${p.gan}属${r.powerLabel}`);
      }
      p.hiddenStems.forEach(h => {
        if (h.tenGod === tenGodName) hits.push(`${p.title}地支${p.zhi}${h.role}${h.gan}`);
      });
    });

    const isPattern = pattern.patternName.startsWith(tenGodName);
    const groupRole = (tenGodName === '比肩' || tenGodName === '劫财') ? '比劫'
      : (tenGodName === '食神' || tenGodName === '伤官') ? '食伤'
      : (tenGodName === '正财' || tenGodName === '偏财') ? '财星'
      : (tenGodName === '正官' || tenGodName === '七杀') ? '官杀'
      : (tenGodName === '正印' || tenGodName === '偏印') ? '印星' : '';
    const isFavRole = groupRole && favorableInfo.favorableTenGods.includes(groupRole);
    const isUnfavRole = groupRole && favorableInfo.unfavorableTenGods.includes(groupRole);

    const paragraphs = [
      ensureZeroParens(`${tenGodName}在子平命理中的核心意象：${TENGOD_PLAIN[tenGodName] || '代表十神体系中的特定人际与能力维度。'}`),
      ensureZeroParens(hits.length > 0
        ? `在你的原局里，${tenGodName}一共落在${hits.length}处位置${stemHits.length ? '，其中透干实力为' + stemHits.join('、') : '，主要暗藏在地支发挥底色作用'}。${isPattern ? '同时它正是你月令格局的核心字眼，对人生主线影响尤深。' : ''}`
        : `在你的原局中并未直接显现${tenGodName}，代表这类角色气质并非你天生的默认习惯，往往在特定大运或流年走到时才会被明显激活。`),
      ensureZeroParens(
        isFavRole
          ? `对照本盘喜忌，${tenGodName}正落在喜用阵营里，越是发挥它的正面特质越容易带来贵人、口碑与实在回报。`
          : isUnfavRole
            ? `对照本盘喜忌，${tenGodName}偏落忌避阵营，运用它时重在克制有度，避免把这股脾性发挥过头带来消耗。`
            : `对照本盘喜忌，${tenGodName}在盘中属中性平和角色，按需发挥即可。`
      )
    ];

    const derivation = [
      `盘面落点明细：${hits.length ? hits.join('、') : '原局干支藏干均未现'}`,
      `格局关联（《子平真诠》）：当前月令定为「${pattern.patternName}」，${isPattern ? '该十神即为格神核心' : '可对照格神与相神体系审视其辅助或制约作用'}`,
      `全盘喜忌参考：喜用十神倾向为「${favorableInfo.favorableTenGods.join('、')}」，忌避倾向为「${favorableInfo.unfavorableTenGods.join('、')}」`
    ];

    return {
      focusType: 'tenGod',
      focusKey: tenGodName,
      title: ensureZeroParens(`十神 · ${tenGodName}`),
      subtitle: ensureZeroParens(hits.length ? `全盘共见${hits.length}处落点${isFavRole ? ' · 喜用加分' : isUnfavRole ? ' · 宜克制平衡' : ''}` : '原局隐伏待运引发'),
      paragraphs,
      derivation
    };
  }

  function buildLifeStageDrilldown(chart, stageName, pillarKey) {
    const info = LIFE_STAGE_DICT[stageName];
    if (!info) throw new Error(`未知十二长生阶段：${stageName}`);
    const slot = normalizePillarSlot(pillarKey);
    const pillar = slot ? resolvePillarBySlot(chart, slot) : null;
    const pLabel = pillar ? getPillarDisplayLabel(pillar, slot) : '所选柱位';
    const dayP = chart.pillars[2];

    const paragraphs = [
      ensureZeroParens(`地势${stageName}属于十二长生周期里的${info.phase}。${info.plain}`),
      ensureZeroParens(pillar
        ? `在你的命盘里，日主${dayP.gan}${dayP.ganWx}走到${pLabel}${pillar.text}地支${pillar.zhi}正好落在${stageName}位，代表这一宫位或运限阶段呈现${info.phase}的能量状态。`
        : `十二长生用来描绘日主五行在不同地支里的能量起伏节奏，重在看状态深浅而非直接论凶吉。`)
    ];
    if (info.myth) paragraphs.push(ensureZeroParens(info.myth));

    return {
      focusType: 'lifeStage',
      focusKey: stageName,
      pillarKey: slot,
      stemWx: pillar ? pillar.ganWx : dayP.ganWx,
      stemTheme: pillar ? (WX_THEMES[pillar.ganWx] || chart.meta.dayMasterTheme) : chart.meta.dayMasterTheme,
      title: ensureZeroParens(`地势 · ${stageName}${pillar ? ' · ' + pLabel : ''}`),
      subtitle: ensureZeroParens(`十二长生 · ${info.phase}`),
      paragraphs,
      derivation: [
        `计算依据：以日主${dayP.gan}（${dayP.ganYy}${dayP.ganWx}，阳干顺行阴干逆行）查${pillar ? `${pLabel}地支${pillar.zhi}` : '目标地支'}得「${stageName}」。`,
        '《滴天髓》与《三命通会》提醒：十二长生以长生、临官、帝旺、墓库最重根气实效，病死绝等名目仅为五行气机循环代称，绝不可望文生义吓唬自己。'
      ]
    };
  }

  function buildRelationDrilldown(chart, relIndex) {
    const uniq = [];
    const seen = new Set();
    for (const r of chart.natalRelations) {
      if (!seen.has(r.name)) {
        seen.add(r.name);
        uniq.push(r);
      }
    }
    const rel = uniq[Number(relIndex)] || chart.natalRelations[Number(relIndex)];
    if (!rel) throw new Error(`未找到索引为 ${relIndex} 的合冲关系`);
    return {
      focusType: 'relation',
      focusKey: rel.name,
      stemWx: chart.pillars[2].ganWx,
      stemTheme: chart.meta.dayMasterTheme,
      title: ensureZeroParens(`${rel.category} · ${rel.name}`),
      subtitle: ensureZeroParens(`牵动 ${rel.palaceLink}`),
      paragraphs: [
        ensureZeroParens(`胜负与机理：${rel.mechanism}`),
        ensureZeroParens(`现实生活应象：${rel.realLifeImpact}`)
      ],
      derivation: [
        `涉及柱位与字根：${rel.labels.join(' + ')}`,
        `子平明细：${rel.detail}`,
        '断法要点：冲合刑害务必结合月令旺衰与宫位喜忌同参，冲忌神反而为去病解困，合喜神被绊反而减力。'
      ]
    };
  }

  function buildOverviewDrilldown(chart, kind) {
    const dayP = chart.pillars[2];
    const monthP = chart.pillars[1];
    if (kind === 'pattern') {
      return {
        focusType: 'overview',
        focusKey: 'pattern',
        stemWx: dayP.ganWx,
        stemTheme: chart.meta.dayMasterTheme,
        title: ensureZeroParens(`为什么定${chart.pattern.patternName}`),
        subtitle: ensureZeroParens(`${chart.pattern.statusLabel} · 月令${monthP.zhi}定格推导`),
        paragraphs: [
          ensureZeroParens(chart.pattern.whyPlain),
          ...(chart.pattern.specialHint ? [ensureZeroParens(chart.pattern.specialHint)] : [])
        ],
        derivation: [
          `《子平真诠》定格依据：${chart.pattern.sourceBasis}`,
          `成败救应法则：${chart.pattern.ruleSummary}。`,
          `本盘相神实查：${chart.pattern.xiangList.length ? chart.pattern.xiangList.join('、') : '暂缺透干相神'}；破格提醒：${chart.pattern.jiList.length ? chart.pattern.jiList.join('、') : '无明显破格'}。`
        ]
      };
    }
    if (kind === 'climate') {
      return {
        focusType: 'overview',
        focusKey: 'climate',
        stemWx: monthP.ganWx,
        stemTheme: WX_THEMES[monthP.ganWx] || chart.meta.dayMasterTheme,
        title: ensureZeroParens(`气候调候 · ${chart.qiongtong.climate}`),
        subtitle: ensureZeroParens(`${dayP.gan}${dayP.ganWx}生于${monthP.zhi}月`),
        paragraphs: [
          ensureZeroParens(`季节寒暖燥湿是整张命盘最底层的生存环境：${chart.qiongtong.plain}`),
          ensureZeroParens(`核查原局调候真神落位：${chart.favorableInfo.tiaoHouAudit.map(t => `${t.gan}${t.wx}${t.status}`).join('，')}。${chart.favorableInfo.tiaoHouAudit.some(t => t.status === '天干透出') ? '盘中已有关键调候透干照拂，寒暖调节底子相当不错。' : '盘中关键调候藏而不透或暂缺，遇上对应气候五行的大运流年往往体感改善最立竿见影。'}`)
        ],
        derivation: [
          `《穷通宝鉴》${chart.qiongtong.dayGan}生${chart.qiongtong.monthZhi}月原典要义：${chart.qiongtong.classic}`,
          `第一顺位调候用神：${chart.qiongtong.priority.join('、')}。`
        ]
      };
    }
    if (kind === 'favorable' || kind === 'unfavorable') {
      const isFav = kind === 'favorable';
      return {
        focusType: 'overview',
        focusKey: kind,
        stemWx: isFav ? chart.favorableInfo.favorable[0] : chart.favorableInfo.unfavorable[0],
        stemTheme: WX_THEMES[isFav ? chart.favorableInfo.favorable[0] : chart.favorableInfo.unfavorable[0]] || chart.meta.dayMasterTheme,
        title: ensureZeroParens(isFav ? `为什么喜用${chart.favorableInfo.favorable.join('与')}` : `为什么忌避${chart.favorableInfo.unfavorable.join('与')}`),
        subtitle: ensureZeroParens(`日主${chart.strengthInfo.levelLabel} · 调候扶抑合流推导`),
        paragraphs: [
          ensureZeroParens(chart.strengthInfo.whyPlain),
          ensureZeroParens(chart.favorableInfo.whyPlain),
          ensureZeroParens(isFav
            ? chart.favorableInfo.practicalSummary
            : `忌避并非碰见就倒霉，而是提醒在${chart.favorableInfo.unfavorable.join('与')}对应的大运流年里少做高杠杆豪赌，优先守稳底盘、精修基本功。`)
        ],
        derivation: [
          `《滴天髓》强弱账本：月令${monthP.zhi}令日主「${chart.strengthInfo.season.state}」，通根${chart.strengthInfo.rootCount}处，印比占比约${Math.round(chart.strengthInfo.supportRatio * 100)}%，判为「${chart.strengthInfo.levelLabel}」。`,
          `喜用「${chart.favorableInfo.favorable.join('、')}」 / 闲神「${chart.favorableInfo.neutral.length ? chart.favorableInfo.neutral.join('、') : '无'}」 / 忌神「${chart.favorableInfo.unfavorable.join('、')}」。`
        ]
      };
    }
    throw new Error(`未知总论下钻类型：${kind}`);
  }

  // ==================== 九点五、《子平神煞全词典与分柱白话解说引擎》 ====================

  const SHENSHA_DICT = {
    天乙贵人: {
      name: '天乙贵人',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '逢凶化吉助力',
      meaning: '子平体系中最受看重的护佑吉星，代表一生遇事常有关键人出面指点、搭桥或雪中送炭。自带温和通达的处事气质，懂得顺势借力，在卡壳和变动关口往往能逢凶化吉。',
      palaces: {
        year: '落在年柱，代表早年家风厚道、长辈缘佳，初入社会容易给人靠谱稳重的第一印象，成长路上常得父母师长或家族资源护航。',
        month: '落在月柱，代表青年打拼与主业职场最易遇伯乐与好平台，关键晋升、转岗或业务拓展常有上司、同辈或行业前辈顺手拉一把。',
        day: '落在日柱，代表骨子里自带贵气与从容心态，亲密关系与配偶多能成为自己的压舱石与智囊，大事商量起来更容易达成默契。',
        hour: '落在时柱，代表中晚年归宿安稳，子女、下属或长期合作团队得力省心，后期做的个人作品与长线布局越往后越容易引来高人赏识。',
        dayun: '落在这步大运，意味着这十年整体贵人运在线，遇到转型或难题时别闷头单干，主动向上请教和链接靠谱平台最容易破局。',
        liunian: '落在本流年，代表当年社交圈和业务线容易出现关键引路人，适合主动拜访前辈、参加高质量交流，很多卡点会因一句话而豁然开朗。',
        liuyue: '落在本流月，代表当月办事顺畅度提升，推进签约、沟通协调或求助资源时更容易拿到正向回应，适合把重要对接安排在这个月。'
      },
      classicRule: '《三命通会》口诀：「甲戊兼牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸兔蛇藏，庚辛逢马虎，此是贵人方。」以日干或年干查四柱及岁运地支。'
    },
    太极贵人: {
      name: '太极贵人',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '悟性高善钻研',
      meaning: '代表领悟力强、思考有深度，对规律、哲学、传统文化、系统方法论或底层逻辑天然敏锐。做事有始有终、能沉下心钻研本质，遇到复杂局面往往能看透表象抓住关键。',
      palaces: {
        year: '落在年柱，代表从小爱琢磨道理、观察力细腻，家风里往往带着重文化、讲道理或尊重知识的底蕴，给人的第一印象沉静有思想。',
        month: '落在月柱，代表事业与职场适合走专业纵深、咨询研究、架构设计或内容沉淀路线，越需要动脑筋拆解复杂问题的岗位越能发挥优势。',
        day: '落在日柱，代表内心世界丰富通透，看重精神交流与三观同频，和伴侣相处喜欢深度对话，遇事习惯先静心复盘再给结论。',
        hour: '落在时柱，代表中晚年精神世界充盈，适合写书立说、带教后辈或经营长青个人兴趣，子女与门生也多聪慧有悟性。',
        dayun: '落在这步大运，代表这十年格外适合进修充电、沉淀方法论和打磨核心认知，静下心学透一门真本事，回报周期会非常长。',
        liunian: '落在本流年，代表当年灵感与洞察力增强，适合做年度战略复盘、系统学习新技能或研究行业底层变化，容易找到破局新思路。',
        liuyue: '落在本流月，代表当月心境较易沉静下来，适合处理需要高度专注的方案撰写、复盘拆解与知识整理工作。'
      },
      classicRule: '《三命通会》口诀：「甲乙生人子午中，丙丁鸡兔定亨通，戊己两干临四季，庚辛寅亥禄丰隆，壬癸巳申偏喜美。」以日干或年干查地支。'
    },
    天德贵人: {
      name: '天德贵人',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '厚德护身解厄',
      meaning: '古法视为最纯正的慈祥吉曜，代表心性仁厚、自带正气与好口碑，做事守底线不走偏门。现实中常体现为关键时刻有制度保护、长辈庇佑或无形化解风险的缓冲区。',
      palaces: {
        year: '落在年柱，代表原生家庭或祖辈多积善口碑，早年成长环境相对安稳温和，对外自带真诚可信的气场，容易赢得长辈好感。',
        month: '落在月柱，代表职场口碑极佳、行事光明磊落，容易在规范平台或正派团队里获得信任，遇到行业波动也比旁人更抗风险。',
        day: '落在日柱，代表自身心宽厚道、不易钻极端牛角尖，婚姻与家庭氛围偏温暖包容，伴侣之间遇事更愿意彼此体谅。',
        hour: '落在时柱，代表晚景祥和从容，子女和晚辈多懂事知礼，后期所做的事业与作品更容易积累长久好名声。',
        dayun: '落在这步大运，代表这十年整体护佑力强、容错率高，只要守住诚信与长期主义底线，即便遇到风浪也能平稳着陆。',
        liunian: '落在本流年，代表当年有逢险化平的缓冲气场，适合用坦诚规范的方式解决历史遗留问题，多行正道自然少走弯路。',
        liuyue: '落在本流月，代表当月人际氛围柔和、误会易解，推进需要多方信任的合作或申请审批事项时往往更顺手。'
      },
      classicRule: '《渊海子平》口诀：「正丁二坤中，三壬四辛同，五乾六甲上，七癸八艮逢，九丙十居乙，子巽丑庚中。」以出生月支查各柱天干或地支。'
    },
    月德贵人: {
      name: '月德贵人',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '温润中和人缘',
      meaning: '与天德相辅相成，主性格温润、待人有分寸、懂得体察人情而不失原则。擅长用柔和体面的方式化解分歧，在群体里自带安全感与凝聚力，容易积攒长久好人缘。',
      palaces: {
        year: '落在年柱，代表早年教养温和得体，长辈和周围邻里普遍待你友善，初见时给人如沐春风、好相处的印象。',
        month: '落在月柱，代表职场协作顺畅、同辈关系融洽，很适合承担对外沟通、团队协调与客户维护等需要亲和力的角色。',
        day: '落在日柱，代表骨子里善良体贴、情绪稳定，在亲密关系中懂得照顾伴侣情绪，小摩擦通常能温和收场。',
        hour: '落在时柱，代表中晚年生活舒心、子女孝顺贴心，带团队或做服务型副业时口碑复购率往往很不错。',
        dayun: '落在这步大运，代表这十年处事节奏更显圆融成熟，适合经营长期客户关系与个人品牌信誉，好人缘会慢慢变现。',
        liunian: '落在本流年，代表当年团队氛围和人际往来偏向友善，适合修补旧关系、扩大温和优质的朋友圈，合作阻力较小。',
        liuyue: '落在本流月，代表当月沟通顺畅、情绪平稳，适合谈合作细节、做客户回访或安排家庭聚会。'
      },
      classicRule: '《渊海子平》口诀：「寅午戌月在丙，申子辰月在壬，亥卯未月在甲，巳酉丑月在庚。」以月支三合局阳干查各柱天干。'
    },
    德秀贵人: {
      name: '德秀贵人',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '才德兼备气韵',
      meaning: '主气质清雅、言谈得体、兼具道德感与审美表达力，做事讲究体面与章法。既能把专业内容讲清楚，又能让人感到舒服信服，在文化、教育、管理与内容领域尤为加分。',
      palaces: {
        year: '落在年柱，代表早年耳濡目染良好礼仪与文化气息，第一印象文雅大方，容易获得师长与社会前辈的青眼。',
        month: '落在月柱，代表青年事业期表现得体、表达有质感，擅长用清晰审美与专业素养赢得同事和客户信任。',
        day: '落在日柱，代表内在追求精神格调与生活品味，在亲密关系里注重尊重、分寸与共同成长。',
        hour: '落在时柱，代表中晚年愈显儒雅从容，留下的作品、经验或子女家风都带着清爽体面的格调。',
        dayun: '落在这步大运，代表这十年个人气质与专业口碑同步提升，适合打造个人专业形象、输出优质内容或深耕文化教育赛道。',
        liunian: '落在本流年，代表当年个人谈吐与形象容易加分，适合公开分享、作品发布、求职面试或参与体面的行业交流。',
        liuyue: '落在本流月，代表当月思路清爽、表达顺溜，适合打磨对外演示方案、文章发布或重要会谈。'
      },
      classicRule: '《三命通会》按月支三合取旺气与相生之德秀天干：寅午戌月见丙丁戊癸，申子辰月见壬癸戊己丙辛甲，巳酉丑月见庚辛乙，亥卯未月见甲乙丁壬。'
    },
    文昌贵人: {
      name: '文昌贵人',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '文思敏锐善学',
      meaning: '主头脑灵光、文字表达流畅、学习吸收快且逻辑条理清晰。不仅利读书考试与考证，更代表在职场里擅长写方案、做复盘、把复杂信息提炼成一目了然的专业交付。',
      palaces: {
        year: '落在年柱，代表早年学业基础扎实、阅读理解快，成长阶段容易在写作、表达或才艺上崭露头角，自带书卷气。',
        month: '落在月柱，代表青年职场靠专业脑力与文案方案吃饭的优势明显，适合规划、策划、教研、代码、媒体或咨询等知识密集型岗位。',
        day: '落在日柱，代表本人思维清透、表达讲究逻辑与美感，在伴侣相处中也喜欢沟通聊透、共同阅读和学习进步。',
        hour: '落在时柱，代表中晚年仍保持旺盛好奇心与创作欲，适合写作沉淀、课程研发或带教新人，子女也多好学聪明。',
        dayun: '落在这步大运，代表这十年非常利深造考证、跨界学习与知识变现，把经验系统写成作品或课程最容易放大身价。',
        liunian: '落在本流年，代表当年考试、评级、论文、签约文档或内容创作运势走高，适合集中拿下关键证书或推出代表作。',
        liuyue: '落在本流月，代表当月文思顺畅、学习效率高，适合攻克难读资料、起草重要方案或参加考核评审。'
      },
      classicRule: '《三命通会》口诀：「甲乙巳午报君知，丙戊申宫丁己鸡，庚猪辛鼠壬逢虎，癸人见卯入云梯。」以日干或年干查地支。'
    },
    福星贵人: {
      name: '福星贵人',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '心态豁达衣食稳',
      meaning: '主心态宽厚乐观、知足常乐，自带平和安稳的生活福气。现实里往往表现为基本盘较稳、不容易陷入极端困顿，遇到起伏时也总能找到让自己舒缓下来并慢慢回暖的办法。',
      palaces: {
        year: '落在年柱，代表早年生活环境相对宽裕或心态培养得好，长辈疼爱照顾，养成了遇事不慌的温和底色。',
        month: '落在月柱，代表职场和青年打拼阶段节奏相对稳健，容易遇上待遇踏实、氛围不那么内耗的团队或业务。',
        day: '落在日柱，代表自身情绪复原力强、懂得享受日常小确幸，居家生活与夫妻互动更看重舒适安稳与长久陪伴。',
        hour: '落在时柱，代表中晚年衣食无忧、心态从容，后辈关系和睦，生活质感会随着年龄增长越来越舒坦。',
        dayun: '落在这步大运，代表这十年整体生活安全感较足，适合稳扎稳打积累家底与好习惯，不用靠高风险豪赌也能安稳进阶。',
        liunian: '落在本流年，代表当年心态相对舒展、日常顺心事增多，适合调理作息、改善居住体验并稳步收获此前耕耘的成果。',
        liuyue: '落在本流月，代表当月身心状态较松弛，适合适当劳逸结合、安排生活小改善与稳健推进日常事务。'
      },
      classicRule: '《三命通会》口诀：「甲丙相邀入虎乡，更游鼠穴最高强；戊猴己未丁宜亥，乙癸逢牛卯禄昌；庚赶马头辛到巳，壬骑龙背喜非常。」以日干或年干查地支。'
    },
    国印贵人: {
      name: '国印贵人',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '掌权立信守诺',
      meaning: '古以印绶喻掌印信与公信力，现代代表说话算数、程序感强、做事讲规则与留痕。容易在组织、企业或专业体系内拿到实权、签字权、认证资质或核心管理信任。',
      palaces: {
        year: '落在年柱，代表家风重视信用与规矩，早年培养出良好的责任意识，初入职场容易被前辈视为可托付正事的苗子。',
        month: '落在月柱，代表主业职场极利体系晋升、管理担纲、合规风控或独立掌舵项目，签合同和立制度时自带权威感。',
        day: '落在日柱，代表本人重承诺、守边界、说到做到，在家庭与伴侣关系中是有主心骨和担当感的可靠角色。',
        hour: '落在时柱，代表中晚年沉淀出稳定口碑与话语权，适合掌管资产、担任顾问评审或带出规矩严明的核心团队。',
        dayun: '落在这步大运，代表这十年容易迎来职级提升、资质认证、签约掌权或正式立项的黄金阶段，宜大胆承担实责。',
        liunian: '落在本流年，代表当年与证照、合同、晋升、置业登记或权限扩大有关的事项推进顺利，办事记得留好书面凭证。',
        liuyue: '落在本流月，代表当月利签约敲定、制度落地、申报审批与重要汇报，流程推进会比平时更利落。'
      },
      classicRule: '《三命通会》口诀：「甲见戌，乙见亥，丙见丑，丁见寅，戊见丑，己见寅，庚见辰，辛见巳，壬见未，癸见申。」以日干或年干查地支。'
    },
    天厨贵人: {
      name: '天厨贵人',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '食禄丰盈懂生活',
      meaning: '主口福佳、懂生活品味，自带财禄细水长流与招待聚人的气场。不仅代表对美食、生活美学和健康饮食有感知力，也常对应靠消费、餐饮、服务或好口碑带来的稳定进账。',
      palaces: {
        year: '落在年柱，代表早年物质照料较好、家常烟火气足，养成对生活质感与体面待客的天然敏锐度。',
        month: '落在月柱，代表事业与社交中很会通过饭局交流、暖心服务或消费体验拉近距离，业务收入偏向稳定实在。',
        day: '落在日柱，代表注重日常饮食与居家舒适度，和伴侣通过一起探索美食、经营小家最能增进感情温度。',
        hour: '落在时柱，代表中晚年衣食丰足、生活讲究品质，子女孝顺懂照顾，个人生活会过得有滋有味。',
        dayun: '落在这步大运，代表这十年衣食禄源较稳、生活水准有提升空间，注意在享受生活之余保持规律作息与体能管理。',
        liunian: '落在本流年，代表当年聚会款待、生活享受和稳健进财的机会增多，许多好合作往往在轻松餐叙间自然谈成。',
        liuyue: '落在本流月，代表当月生活烟火气足、社交饭局较活跃，既能借轻松氛围增进人脉，也别忘管好饮食清淡规律。'
      },
      classicRule: '《三命通会》食神建禄取天厨：甲丙见巳，乙丁见午，戊见申，己见酉，庚见亥，辛见子，壬见寅，癸见卯。以日干或年干查地支。'
    },
    禄神: {
      name: '禄神',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '自立脚跟食禄',
      meaning: '日主临官当旺之位，代表实打实的自我底气、自立谋生能力与体面收入来源。有禄在盘往往骨子里不愿仰人鼻息，喜欢凭真本事和亲力亲为把饭碗端稳。',
      palaces: {
        year: '落在年柱为岁禄，代表早年根基扎实、长辈或原生环境留有一定支撑，年纪轻轻就具备独立闯荡的底气。',
        month: '落在月柱为建禄，代表青年期自力更生意识极强，事业全靠真刀真枪的本领立身，选对主航道后劲非常稳健。',
        day: '落在日柱为专禄，代表自身主见足、生活自主性强，配偶多务实能干，夫妻俩一起打拼经营小家的执行力很强。',
        hour: '落在时柱为归禄，代表中晚年越老越稳、自己手里有底牌和稳定现金流，后期不必看人脸色，归宿踏实从容。',
        dayun: '落在这步大运，代表这十年个人底气与实干回报同步走高，最适合深耕核心业务、独立挑大梁和夯实长期收入盘。',
        liunian: '落在本流年，代表当年靠自身实绩拿回报的确定性增强，适合争取加薪、谈定主业大单或把技能变成稳定进账。',
        liuyue: '落在本流月，代表当月精力较充沛、执行落地快，适合亲自主导关键交付、收款回笼与夯实业绩。'
      },
      classicRule: '《渊海子平》十干建禄位：甲禄在寅，乙禄在卯，丙戊禄在巳，丁己禄在午，庚禄在申，辛禄在酉，壬禄在亥，癸禄在子。以日干查地支。'
    },
    金舆: {
      name: '金舆',
      category: '贵人吉星',
      groupLabel: '贵人助力',
      shortTag: '体面代步顺遂',
      meaning: '古喻黄金车舆、坐享体面护送，现代代表生活品质意识好、出行置产顺遂、办事自带体面支持。待人温和有风度，容易在舒适体面的环境里获得助力与异性或长辈帮衬。',
      palaces: {
        year: '落在年柱，代表成长环境较注重生活体面与出行便利，早年待人接物大方得体，给人的第一印象温和有质感。',
        month: '落在月柱，代表职场平台和日常工作环境倾向体面舒适，常有机会接触更高品质的客户、资源或差旅升级体验。',
        day: '落在日柱，代表在亲密关系里重视温柔体贴与生活仪式感，配偶往往能带来实在的生活照料或资源加分。',
        hour: '落在时柱，代表中晚年生活优渥体面、出行居住舒心，购置房产车辆或享受晚年休闲的机缘较好。',
        dayun: '落在这步大运，代表这十年生活质感与资产配置稳步升级，适合改善居住出行条件、提升个人生活与办公品质。',
        liunian: '落在本流年，代表当年与置业、购车、升级生活设备或体面出行相关的顺心机缘较多，人际互动也更柔和。',
        liuyue: '落在本流月，代表当月出行奔波相对顺利、办事环境舒心，适合处理改善生活质感或礼节拜访类的安排。'
      },
      classicRule: '《三命通会》取禄前二辰为金舆：甲龙乙蛇丙戊羊，丁己猴歌庚犬方，辛猪壬牛癸逢虎。以日干查地支。'
    },
    驿马: {
      name: '驿马',
      category: '才华动星',
      groupLabel: '才干动星',
      shortTag: '动中求进远行',
      meaning: '主变动、行动力、跨界流动与见多识广，属于越动越容易打开局面的活络星曜。现实中常对应出差远行、跨城发展、外贸互联网流通、跳槽迁居或频繁接触新鲜市场。',
      palaces: {
        year: '落在年柱，代表早年可能经历搬家、离乡求学或频繁转换成长环境，很早就养成适应新地方、看更大世界的眼界。',
        month: '落在月柱，代表事业与职场天然带流动性，适合跨区域拓展、外贸电商、差旅调研或快节奏迭代行业，动起来更有财路。',
        day: '落在日柱，代表内心闲不住、喜欢边走边看，亲密关系里适合一起旅行探索，或因异地结缘、配偶性格活络干练。',
        hour: '落在时柱，代表中晚年依然精力活络爱走动，子女或后期副业容易涉及跨城、海外或线上广域传播。',
        dayun: '落在这步大运，代表这十年属于人生明显提速和挪动坐标的阶段，迁居、换赛道、开拓外地或海外市场往往藏着大机会。',
        liunian: '落在本流年，代表当年奔波出差、环境变动或工作调整频率变高，主动拥抱新渠道新城市比原地观望更有收获。',
        liuyue: '落在本流月，代表当月节奏加快、出行奔走或突发临时变动较多，提前预留行程余量就能把变动变成机会。'
      },
      classicRule: '《三命通会》口诀：「申子辰马在寅，寅午戌马在申，巳酉丑马在亥，亥卯未马在巳。」以年支或日支查他柱及岁运地支。'
    },
    华盖: {
      name: '华盖',
      category: '才华动星',
      groupLabel: '才干动星',
      shortTag: '独到审美清高',
      meaning: '主艺术天分、独特审美、独立思考与对精神世界的深层追求。不爱随波逐流，擅长在设计、技术、写作、学术、命理哲学或小众垂直领域沉淀出别人模仿不来的个人风格。',
      palaces: {
        year: '落在年柱，代表从小有自己的小世界和独特审美，不盲从同龄人喜好，自带几分清雅内秀的少年老成感。',
        month: '落在月柱，代表职场里靠专业匠心、独特创意与独立判断立足，不善逢迎拍马却能凭硬核作品赢得行家尊重。',
        day: '落在日柱，代表骨子里崇尚精神自由与高品质独处，伴侣相处重在彼此留有呼吸空间与灵魂共鸣。',
        hour: '落在时柱，代表中晚年越发通透自适，极易在个人爱好、艺术创作、传统文化或深度专业上结出代表性成果。',
        dayun: '落在这步大运，代表这十年适合沉潜打磨差异化招牌，把独处时间转化成高壁垒手艺与作品，切忌因清高而隔绝必要合作。',
        liunian: '落在本流年，代表当年审美灵感与独处思考的需求上升，适合潜心做精品项目、深造专业或梳理人生方向。',
        liuyue: '落在本流月，代表当月适合减少无效社交，把注意力收回到深度创作、研究或整理个人作品集上。'
      },
      classicRule: '《三命通会》取三合墓库为华盖：「寅午戌见戌，亥卯未见未，申子辰见辰，巳酉丑见丑。」以年支或日支查地支。'
    },
    将星: {
      name: '将星',
      category: '才华动星',
      groupLabel: '才干动星',
      shortTag: '统筹统御担当',
      meaning: '古喻军中主帅之旗，主气场稳重、有大局观、临场能镇住场面。现实中代表组织协调力强、敢于拍板担责，在团队关键时刻往往自然成为大家信赖的主心骨。',
      palaces: {
        year: '落在年柱，代表早年家风讲究格局与骨气，从小在同辈中容易显得有主见、有号召力，第一印象大方利落。',
        month: '落在月柱，代表主业职场具备带团队、管项目与坐镇核心岗位的潜质，越是复杂硬仗越能凸显你的统筹魄力。',
        day: '落在日柱，代表内心笃定有主心骨，遇到家庭大事或突发状况不轻易慌乱，是伴侣眼中靠得住的定海神针。',
        hour: '落在时柱，代表中晚年威望渐立、能带出得力下属或独立门户，后半程越适合从执行者升级为掌舵人。',
        dayun: '落在这步大运，代表这十年适合站到台前挑大梁、扩大带队规模或掌控核心业务线，敢于担责就能放大影响力。',
        liunian: '落在本流年，代表当年在团队或项目中的话语权增强，适合主动竞聘关键岗位、牵头攻坚项目并建立清晰指挥节奏。',
        liuyue: '落在本流月，代表当月决断力与掌控感提升，适合拍板关键节点、召开统筹会议并推动卡顿事项落地。'
      },
      classicRule: '《三命通会》取三合中神为将星：「寅午戌见午，巳酉丑见酉，申子辰见子，亥卯未见卯。」以年支或日支查地支。'
    },
    学堂: {
      name: '学堂',
      category: '才华动星',
      groupLabel: '才干动星',
      shortTag: '好学深耕资历',
      meaning: '主勤学善思、尊师重道、知识底子扎实且注重系统化进阶。代表一个人不仅学得进，还懂得把书本与实战经验融会贯通，适合走专业认证、教学研发与长期主义积累。',
      palaces: {
        year: '落在年柱，代表成长环境重视教育与读书习惯，早年打下的学习方法和知识框架会让你受益很久。',
        month: '落在月柱，代表青年事业期适合依托专业学历、行业资质或系统化专业技能晋升，越钻研越吃香。',
        day: '落在日柱，代表本人保持终身学习心态、遇事喜欢查资料找依据，和伴侣也能在认知成长上互相启发。',
        hour: '落在时柱，代表中晚年喜读书育人、乐于分享方法论，子女学业与晚辈培养方面也较有心得。',
        dayun: '落在这步大运，代表这十年非常适合系统深造、升级专业认知或转型知识型服务，学习投入的复利效应极高。',
        liunian: '落在本流年，代表当年学习吸收与考评状态在线，适合报名专业培训、攻克高含金量认证或梳理团队知识库。',
        liuyue: '落在本流月，代表当月求知欲和钻研耐心都不错，适合补齐一项急需的新工具或系统啃完一本硬核专业书。'
      },
      classicRule: '《三命通会》以年柱纳音五行长生位查学堂：金命见巳，木命见亥，水土命见申，火命见寅。'
    },
    咸池: {
      name: '咸池',
      category: '才华动星',
      groupLabel: '才干动星',
      shortTag: '人缘审美魅力',
      meaning: '传统又称桃花，本质代表人缘活跃、感性敏锐、审美在线且自带亲和魅力。擅长社交破冰、美学表达与凝聚人气，只需在感情与人际交往中守住清晰边界，便能把桃花气场转化为好口碑与好人脉。',
      palaces: {
        year: '落在年柱，代表从小眉眼灵动、招人喜欢，待人接物自带亲和力和好眼缘，第一印象鲜明且容易拉近距离。',
        month: '落在月柱，代表职场人缘活跃、公众表达和美学敏锐度强，在品牌营销、自媒体、审美设计或客户拓展领域非常吃香。',
        day: '落在日柱，代表感情细腻浪漫、注重伴侣间的仪式感与颜值氛围，懂得经营亲密温度，同时也要守好情感专一边界。',
        hour: '落在时柱，代表中晚年依然保持年轻心态与好品味，个人作品、社交圈或副业自带吸睛人气，晚景不显沉闷。',
        dayun: '落在这步大运，代表这十年人脉人气与个人魅力值走高，利个人IP曝光、社交破圈和感情升温，人际往来做到边界分明即是大加分。',
        liunian: '落在本流年，代表当年社交邀约、人气关注或情感互动明显增多，单身者利结识新缘，有伴者适合把人气能量引向事业出圈。',
        liuyue: '落在本流月，代表当月好人缘与审美灵感较旺，适合做对外露脸活动、形象升级、创意展示或经营重要人脉。'
      },
      classicRule: '《三命通会》取三合沐浴位为咸池：「申子辰在酉，寅午戌在卯，巳酉丑在午，亥卯未在子。」以年支或日支查地支。'
    },
    墓库: {
      name: '墓库',
      category: '才华动星',
      groupLabel: '才干动星',
      shortTag: '藏蓄收敛蓄水',
      meaning: '代表收纳、沉淀、储藏与厚积薄发，如同自带一座能量仓库。性格上往往偏务实内敛、懂得留底牌和存粮过冬，平时不轻易显山露水，遇适度引动冲开时便能集中释放积累。',
      palaces: {
        year: '落在年柱，代表早年家底或成长经历偏低调务实，从小学会藏锋蓄力、不爱张扬，习惯把好东西先收稳。',
        month: '落在月柱，代表职场和事业习惯暗中蓄势、攒资源和搭仓库，擅长做长周期沉淀、供应链归拢或稳健资产管理。',
        day: '落在日柱，代表内心城府较稳、情绪与家底习惯收在心里不外露，理财与居家更看重安全垫和实在储备。',
        hour: '落在时柱，代表中晚年擅长守成聚财、把前半生的经验与资产收拢归库，后期家底往往比外人看到的更厚实。',
        dayun: '落在这步大运，代表这十年重在归拢资源、夯实资产库和沉淀底盘，把分散的精力收束到核心资产上最为明智。',
        liunian: '落在本流年，代表当年适合做存量盘点、财务归集和项目收口，若有岁运相冲开库则是盘活旧资源的契机。',
        liuyue: '落在本流月，代表当月宜收不宜散，适合整理账目、复盘归档与稳住手头既有成果。'
      },
      classicRule: '《渊海子平》五行墓库位：木日主见未，火土日主见戌，金日主见丑，水日主见辰。以日干五行查地支。'
    },
    羊刃: {
      name: '羊刃',
      category: '心性提醒',
      groupLabel: '处事提醒',
      shortTag: '刚毅爆发宜控度',
      meaning: '日主极旺刚强之气，主意志坚定、爆发力足、遇到硬仗敢扛敢冲，自带不服输的攻坚狠劲。正向用法是把这股强能量投入到高标准专业目标与规则约束中，避免耗在情绪硬碰硬上。',
      palaces: {
        year: '落在年柱，代表骨子里自尊心强、早年便有不服输的劲头，成长路上习惯靠硬扛证明自己，学会柔和表达会少走弯路。',
        month: '落在月柱，代表事业攻坚魄力极强、执行干脆，特别适合开拓竞争激烈的硬核领域，团队合作里记得多留沟通缓冲带。',
        day: '落在日柱，代表内心主意极正、爱憎分明，在亲密关系中最忌说话太直或暗中较劲，把锋芒对外、把温柔留给家人最顺心。',
        hour: '落在时柱，代表中晚年仍保持强劲意志与行动力，做事不轻易妥协，带教后辈或管理下属时宽严相济效果最好。',
        dayun: '落在这步大运，代表这十年胆气与能量明显放大，适合立下硬核目标集中攻坚，同时在财务投资和情绪管理上务必系好安全带。',
        liunian: '落在本流年，代表当年干劲猛、节奏快，遇到竞争或分歧时先冷静三秒再表态，把冲劲变成高效执行而非无谓摩擦。',
        liuyue: '落在本流月，代表当月行动力拉满但火气也容易上头，适合集中啃硬骨头任务，同时留意交通与运动安全。'
      },
      classicRule: '《三命通会》十干羊刃位：甲刃在卯，乙刃在寅，丙戊刃在午，丁己刃在巳，庚刃在酉，辛刃在申，壬刃在子，癸刃在亥。以日干查地支。'
    },
    十恶大败: {
      name: '十恶大败',
      category: '心性提醒',
      groupLabel: '处事提醒',
      shortTag: '花钱爽快宜蓄财',
      meaning: '本质是日柱禄绝逢空，代表花钱爽快、不爱死抠小钱也不擅长存死钱，对机会和体验出手大方，绝非字面上的凶灾。正向用法是顺应自己重体验、看大账的特质，通过强制储蓄、定期置产或换成稳健实物资产来稳稳守财。',
      palaces: {
        year: '落在年柱，代表早年对钱财看得较淡、出手大方不计较，及早建立清晰预算意识就能让财气稳稳留住。',
        month: '落在月柱，代表职场与生意中敢投入、敢花钱买效率，财务管理上适合配专业记账或固定留存比例来守住利润。',
        day: '落在日柱，代表本人花钱讲究痛快顺心、不爱为琐碎小账内耗，收入到手后先划走一笔定期储蓄或换成保值资产，既能花得潇洒又能攒下家底。',
        hour: '落在时柱，代表中晚年偏向舍得为生活品质和后辈投入，提前做好稳健现金流与长期资产配置最安心。',
        dayun: '落在这步大运，代表这十年资金进出节奏较快，宜用制度化理财和资产沉淀代替随手散放，守住大账自然富足。',
        liunian: '落在本流年，代表当年开销欲望或大额体验消费增多，提前列好年度大项预算、避免冲动跟单就能轻松稳住结余。',
        liuyue: '落在本流月，代表当月零散支出容易变多，付款前多停顿思考是否刚需，大额账目做好记录即可无忧。'
      },
      classicRule: '《三命通会》十恶大败日：甲辰、乙巳、丙申、丁亥、戊戌、己丑、庚辰、辛巳、壬申、癸亥，皆因年柱禄绝逢旬空而名，仅查日柱。'
    },
    孤辰: {
      name: '孤辰',
      category: '心性提醒',
      groupLabel: '处事提醒',
      shortTag: '独立自守喜静',
      meaning: '本质代表精神独立、边界清晰、耐得住独处，习惯在安静空间里深度思考和打磨专业，绝非注定孤苦。只要在亲密关系与团队协作中记得主动表达关心，便能兼顾独立人格与温暖连结。',
      palaces: {
        year: '落在年柱，代表早年便习惯自己消化心事、独立性很强，不爱过度依赖长辈，很早就长出了自己的主心骨。',
        month: '落在月柱，代表职场里擅长独立负责高专注任务、不爱凑无意义热闹，适当多和团队同步进度会让协作更顺。',
        day: '落在日柱，代表内心非常需要独处充电的空间，伴侣之间提前讲明各自边界、多一点温柔回应，感情反而格外长久。',
        hour: '落在时柱，代表中晚年精神世界富足自洽、不依赖别人也能把日子过好，对子女采取尊重边界的相处方式更和睦。',
        dayun: '落在这步大运，代表这十年适合沉下心走独立专业路线，减少无效合群消耗，把高质量独处用来打磨核心竞争力。',
        liunian: '落在本流年，代表当年内心更向往清净与专注，适合精简社交圈、深耕一两件大事，同时别忘了主动关心身边至亲。',
        liuyue: '落在本流月，代表当月容易觉得热闹场有点累，给自己留出安静放空和复盘的时间，状态会恢复得很快。'
      },
      classicRule: '《三命通会》口诀：「亥子丑人见寅为孤，寅卯辰人见巳为孤，巳午未人见申为孤，申酉戌人见亥为孤。」以年支三会方前一位查地支。'
    },
    寡宿: {
      name: '寡宿',
      category: '心性提醒',
      groupLabel: '处事提醒',
      shortTag: '澄明内省宁缺毋滥',
      meaning: '主内心澄明、不爱随波逐流、看重精神共鸣与高质量相处，在感情和交友上往往宁缺毋滥。正向用法是把这份清醒定力用在筛选同频伙伴和精耕专业上，对认准的亲密之人多给一点敞开与耐心。',
      palaces: {
        year: '落在年柱，代表早年情感表达偏含蓄内敛，观察人很准，虽然慢热但一旦认可对方就非常长情靠谱。',
        month: '落在月柱，代表职场里偏向靠实力说话、不爱拉帮结派，选对高契合度搭档时默契度极高。',
        day: '落在日柱，代表对伴侣和居家质量要求纯粹，不喜敷衍应付，把心里真实想法温和说出口能大大减少彼此猜疑。',
        hour: '落在时柱，代表中晚年心境清净通透、生活简约有品，享受安静舒心的慢节奏，不喜琐事打扰。',
        dayun: '落在这步大运，代表这十年更看重人际和事业的纯粹度，适合做减法聚焦优质关系与精品方向，少而精反而走得远。',
        liunian: '落在本流年，代表当年适合向内复盘、筛选真正值得投入精力的人与事，对重要亲友多一分主动问候会更暖心。',
        liuyue: '落在本流月，代表当月情绪偏向安静自省，适合独处梳理计划、拒绝消耗型社交，重要沟通尽量把话说透。'
      },
      classicRule: '《三命通会》口诀：「亥子丑人见戌为寡，寅卯辰人见丑为寡，巳午未人见辰为寡，申酉戌人见未为寡。」以年支三会方后一位查地支。'
    },
    亡神: {
      name: '亡神',
      category: '心性提醒',
      groupLabel: '处事提醒',
      shortTag: '深谋远虑防多思',
      meaning: '主城府深沉、思虑周密、擅长暗中谋划与预判局势，做事有章法不打无准备之仗。需要注意的只是防思虑过重、反复权衡导致精神内耗，把谋略用在正道实事与长远规划上最出彩。',
      palaces: {
        year: '落在年柱，代表早年就懂得观察局势、心里有数，不容易轻信表象，处事自带超越年龄的稳重与分寸。',
        month: '落在月柱，代表职场里极擅长战略筹划、风险预判和谈判布局，适合在复杂多变的商业环境里运筹帷幄。',
        day: '落在日柱，代表内心敏锐细腻、凡事想得比别人深一层，在亲密关系里少一点过度解读、多一点直接沟通会轻松很多。',
        hour: '落在时柱，代表中晚年眼光毒辣、经验老道，做顾问、投资布局或谋划家族长远安排时极少看走眼。',
        dayun: '落在这步大运，代表这十年是考验谋略与定力的周期，凡事谋定而后动、避开情绪化决策，往往能凭脑力胜出。',
        liunian: '落在本流年，代表当年操心事和需要权衡的细节变多，把担忧写成可执行清单，想透就动，切忌在脑子里反复空转。',
        liuyue: '落在本流月，代表当月信息杂、思绪易密，重要决定先核实一手事实再拍板，晚上记得放空大脑保证睡眠。'
      },
      classicRule: '《三命通会》取三合五行临官位为亡神：「寅午戌见巳，亥卯未见寅，巳酉丑见申，申子辰见亥。」以年支或日支查地支。'
    },
    劫煞: {
      name: '劫煞',
      category: '心性提醒',
      groupLabel: '处事提醒',
      shortTag: '果决魄力忌硬碰',
      meaning: '主行动力猛、胆识过人、临危反应极快，擅长在竞争激烈或突发状况里抢占先机。提醒之处在于遇事切忌冲动硬碰或轻信口头承诺，给果敢配上冷静规则就能把锐气变成突破力。',
      palaces: {
        year: '落在年柱，代表早年反应机敏、胆子大、不怕生，很早就具备在变化中快速自保与抓机会的敏锐度。',
        month: '落在月柱，代表职场竞争意识强、攻坚效率高，在竞标、开拓市场或应急救火时表现亮眼，合作前把权责谈清最稳妥。',
        day: '落在日柱，代表处事干脆不拖泥带水，情绪来得快去得也快，伴侣拌嘴时记得给彼此留个台阶、别一时意气用事。',
        hour: '落在时柱，代表中晚年依旧头脑敏捷、敢做决断，守好财务安全边际、远离高风险陌生项目就能稳保成果。',
        dayun: '落在这步大运，代表这十年机遇与竞争并存，敢拼敢抢的同时守好合规底线与现金储备，最容易实现弯道超车。',
        liunian: '落在本流年，代表当年节奏偏急、突发事项和外部竞争增多，遇事冷静拆解、重要合同细看条款就能化险为机。',
        liuyue: '落在本流月，代表当月做事效率高但容易急躁冒进，防范口角争执与临时破财，慢半拍确认细节更安全。'
      },
      classicRule: '《三命通会》取三合五行绝位为劫煞：「申子辰见巳，亥卯未见申，寅午戌见亥，巳酉丑见寅。」以年支或日支查地支。'
    },
    空亡: {
      name: '空亡',
      category: '心性提醒',
      groupLabel: '处事提醒',
      shortTag: '超脱灵思忌空想',
      meaning: '代表留白、超脱与不拘旧套，容易对创意、哲学、抽象思维或前沿领域有独到领悟，同时也能缓冲部分过旺之气的尖锐度。现实提醒在于落空之处忌抱不切实际的空想，凡事落到书面合同、现金流与具体交付上最稳当。',
      palaces: {
        year: '落在年柱，代表早年更靠自己摸索成长，对传统旧框框束缚感不强，反而容易走出一条独立创新的路子。',
        month: '落在月柱，代表职场里想法超前、不甘于机械重复，推进大项目时把宏大构想拆成阶段验收点，落地感会强很多。',
        day: '落在日柱，代表内心自带抽离感与哲学视角，情感和居家生活宜多做具体温暖的小事，别让彼此停留在想象里。',
        hour: '落在时柱，代表中晚年心态豁达看开、不为俗物所累，后期规划以稳健留白和精神富足为先，不强求虚名。',
        dayun: '落在这步大运，代表这十年容易经历旧思路出清与新方向重塑，遇事别急于一时成败，把重心放在看得见的实在交付上。',
        liunian: '落在本流年，代表当年部分口头画饼或虚浮机会容易落空，反而帮你看清真伪，把精力聚焦在扎实可控的事情上最划算。',
        liuyue: '落在本流月，代表当月计划易有临时变动或延期，重要承诺以落纸落款为准，同时适合放空休整与创意头脑风暴。'
      },
      classicRule: '《渊海子平》六十甲子分六旬，每旬十干配十二支，余二支无干相配谓之旬空，以日柱及年柱旬空查他柱与岁运地支。'
    },
    伏吟: {
      name: '伏吟',
      category: '心性提醒',
      groupLabel: '处事提醒',
      shortTag: '同气叠加防原地转',
      meaning: '代表同一地支气场重复叠加，既有专注执着、在同类赛道反复深耕的优势，也提醒容易在老问题、旧习惯或相似人事上经历二次校验。遇到卡点时主动换个方法或换个场景破局，就不再原地打转。',
      palaces: {
        year: '落在年柱，代表早年记忆或家庭惯性影响较深，传承优良家风的同时，对过时的旧观念可以大方更新迭代。',
        month: '落在月柱，代表在主业领域具备长期重复打磨的定力，遇到业务瓶颈时主动引入新工具或外部视角即可破局。',
        day: '落在日柱，代表内心容易对认准的事反复琢磨，亲密关系里遇到老分歧别翻旧账，换一种新沟通方式立刻轻松许多。',
        hour: '落在时柱，代表中晚年生活规律稳固，个人手艺越练越纯熟，偶尔给自己添点新鲜体验会让生活更有活力。',
        dayun: '落在这步大运，代表这十年会出现与过往似曾相识的课题或旧赛道回归，带着更成熟的经验二次作答往往能拿高分。',
        liunian: '落在本流年，代表当年旧项目、旧客户或以前没彻底解决的事项容易再次浮现，趁机一次性理顺收尾最省心。',
        liuyue: '落在本流月，代表当月琐事重复度偏高、推进节奏略慢，保持耐心按流程核对，别因反复修改而心浮气躁。'
      },
      classicRule: '《三命通会》称地支同字重见为伏吟：原局四柱地支自重，或大运、流年、流月地支与原局四柱地支相同即成伏吟。'
    },
    反吟: {
      name: '反吟',
      category: '心性提醒',
      groupLabel: '处事提醒',
      shortTag: '正面碰撞宜顺变',
      meaning: '代表两柱天克地冲、气场正面交锋，往往对应节奏加快、旧格局打破、立场切换或环境大搬动。并非一味不利，关键在于顺势完成迭代更新并提前备好安全垫，切忌情绪上头逆势硬扛。',
      palaces: {
        year: '落在年柱，代表早年环境变化或观念碰撞较多，很早就学会在变动中独立站稳脚跟、不墨守成规。',
        month: '落在月柱，代表事业与职场容易经历赛道切换、组织重构或破旧立新，提前练好可迁移核心能力就能借变跃升。',
        day: '落在日柱，代表自我突破意识强，亲密关系与合作中遇到观点直冲时先降温后协商，反而能把话说开越处越透。',
        hour: '落在时柱，代表中晚年思路依然敢于革新调整，做好稳健资产分层后，适度变化反而能带来新的生机。',
        dayun: '落在这步大运，代表这十年是人生明显转轨、推倒重来或大跨步升级的周期，顺势换挡比死守旧框架更轻松。',
        liunian: '落在本流年，代表当年变动感强、外部环境或既定计划易生转折，重要决策分步推进、多留现金流和备选方案最为稳妥。',
        liuyue: '落在本流月，代表当月突发调整与沟通摩擦偏多，日程别排得太满，遇事以柔克刚、安全第一即可安然度过。'
      },
      classicRule: '《三命通会》称天干同性相克且地支六冲为天克地冲、岁运反吟：原局互冲或岁运柱与原局任一柱构成天克地冲即成反吟。'
    }
  };

  const SHENSHA_NAMES = Object.keys(SHENSHA_DICT);

  function normalizeShenShaName(name) {
    const raw = String(name || '').trim();
    if (raw === '文昌') return '文昌贵人';
    return raw;
  }

  function normalizePillarSlot(pillarKey) {
    if (!pillarKey) return null;
    if (['year', 'month', 'day', 'hour', 'dayun', 'liunian', 'liuyue', 'liuri'].includes(pillarKey)) return pillarKey;
    if (String(pillarKey).startsWith('dayun_')) return 'dayun';
    if (String(pillarKey).startsWith('liunian_')) return 'liunian';
    if (String(pillarKey).startsWith('liuyue_')) return 'liuyue';
    if (String(pillarKey).startsWith('liuri_')) return 'liuri';
    return null;
  }

  function getPillarDisplayLabel(pillar, slot) {
    const s = slot || normalizePillarSlot(pillar && pillar.key);
    if (s === 'year') return '年柱';
    if (s === 'month') return '月柱';
    if (s === 'day') return '日柱';
    if (s === 'hour') return '时柱';
    if (s === 'dayun') return '大运';
    if (s === 'liunian') return '流年';
    if (s === 'liuyue') return '流月';
    if (s === 'liuri') return '流日';
    return (pillar && pillar.title) || '本柱';
  }

  function explainShenShaBasis(name, pillar, chart) {
    const canonical = normalizeShenShaName(name);
    const yearP = chart.pillars[0];
    const monthP = chart.pillars[1];
    const dayP = chart.pillars[2];
    const slot = normalizePillarSlot(pillar.key);
    const pLabel = getPillarDisplayLabel(pillar, slot);
    const gan = pillar.gan;
    const zhi = pillar.zhi;

    const matchStemMap = (map, label) => {
      const hits = [];
      const check = (s, sLabel) => {
        const val = map[s];
        const ok = Array.isArray(val) ? val.includes(zhi) : val === zhi;
        if (ok) hits.push(`${sLabel}${s}${STEM_WX[STEMS.indexOf(s)]}`);
      };
      check(dayP.gan, '日干');
      if (yearP.gan !== dayP.gan) check(yearP.gan, '年干');
      if (hits.length) {
        return `本盘${hits.join('与')}见${pLabel}地支${zhi}${pillar.zhiWx}，故${pLabel}入${label}。`;
      }
      return `按${label}干支对应查法，${pLabel}干支${pillar.text}未直接命中本盘该项字根。`;
    };

    const matchBranchFn = (fn, label) => {
      const hits = [];
      if (fn(yearP.zhi) === zhi) hits.push(`年支${yearP.zhi}`);
      if (dayP.zhi !== yearP.zhi && fn(dayP.zhi) === zhi) hits.push(`日支${dayP.zhi}`);
      if (hits.length) {
        return `本盘以${hits.join('与')}查得${pLabel}地支${zhi}，故${pLabel}入${label}。`;
      }
      return `按${label}地支查法，${pLabel}地支${zhi}未直接命中本盘该项字根。`;
    };

    switch (canonical) {
      case '天乙贵人':
        return matchStemMap({
          甲: ['丑', '未'], 戊: ['丑', '未'],乙: ['子', '申'], 己: ['子', '申'],
          丙: ['亥', '酉'], 丁: ['亥', '酉'], 庚: ['午', '寅'], 辛: ['午', '寅'],
          壬: ['卯', '巳'], 癸: ['卯', '巳']
        }, '天乙贵人');
      case '太极贵人':
        return matchStemMap({
          甲: ['子', '午'], 乙: ['子', '午'], 丙: ['卯', '酉'], 丁: ['卯', '酉'],
          戊: ['辰', '戌', '丑', '未'], 己: ['辰', '戌', '丑', '未'],
          庚: ['寅', '亥'], 辛: ['寅', '亥'], 壬: ['巳', '申'], 癸: ['巳', '申']
        }, '太极贵人');
      case '天德贵人': {
        const map = { 寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚' };
        const need = map[monthP.zhi];
        if (gan === need) return `本盘月支${monthP.zhi}天德在${need}，${pLabel}天干透${gan}，故${pLabel}入天德贵人。`;
        if (zhi === need) return `本盘月支${monthP.zhi}天德在${need}，${pLabel}地支见${zhi}，故${pLabel}入天德贵人。`;
        return `本盘月支${monthP.zhi}天德在${need}，${pLabel}${pillar.text}未直接命中。`;
      }
      case '月德贵人': {
        const need = '寅午戌'.includes(monthP.zhi) ? '丙' : ('申子辰'.includes(monthP.zhi) ? '壬' : ('亥卯未'.includes(monthP.zhi) ? '甲' : '庚'));
        return gan === need
          ? `本盘月支${monthP.zhi}月德在${need}，${pLabel}天干透${gan}，故${pLabel}入月德贵人。`
          : `本盘月支${monthP.zhi}月德在${need}，${pLabel}天干${gan}未直接命中。`;
      }
      case '德秀贵人': {
        const setStr = '寅午戌'.includes(monthP.zhi) ? '丙丁戊癸' : ('申子辰'.includes(monthP.zhi) ? '壬癸戊己丙辛甲' : ('巳酉丑'.includes(monthP.zhi) ? '庚辛乙' : '甲乙丁壬'));
        return setStr.includes(gan)
          ? `本盘月支${monthP.zhi}德秀天干为${setStr}，${pLabel}天干见${gan}，故${pLabel}入德秀贵人。`
          : `本盘月支${monthP.zhi}德秀天干为${setStr}，${pLabel}天干${gan}未直接命中。`;
      }
      case '文昌贵人':
        return matchStemMap({ 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' }, '文昌贵人');
      case '福星贵人':
        return matchStemMap({
          甲: ['寅', '子'], 丙: ['寅', '子'], 乙: ['卯', '丑'], 癸: ['卯', '丑'],
          戊: ['申'], 己: ['未'], 丁: ['亥'], 庚: ['午'], 辛: ['巳'], 壬: ['辰']
        }, '福星贵人');
      case '国印贵人':
        return matchStemMap({ 甲: '戌', 乙: '亥', 丙: '丑', 丁: '寅', 戊: '丑', 己: '寅', 庚: '辰', 辛: '巳', 壬: '未', 癸: '申' }, '国印贵人');
      case '天厨贵人':
        return matchStemMap({ 甲: '巳', 丙: '巳', 乙: '午', 丁: '午', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' }, '天厨贵人');
      case '禄神': {
        const luMap = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
        return luMap[dayP.gan] === zhi
          ? `本盘日干${dayP.gan}${dayP.ganWx}禄位在${luMap[dayP.gan]}，${pLabel}地支正见${zhi}，故${pLabel}入禄神。`
          : `本盘日干${dayP.gan}禄位在${luMap[dayP.gan]}，${pLabel}地支${zhi}未直接命中。`;
      }
      case '羊刃': {
        const renMap = { 甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午', 己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥' };
        return renMap[dayP.gan] === zhi
          ? `本盘日干${dayP.gan}${dayP.ganWx}羊刃位在${renMap[dayP.gan]}，${pLabel}地支正见${zhi}，故${pLabel}入羊刃。`
          : `本盘日干${dayP.gan}羊刃位在${renMap[dayP.gan]}，${pLabel}地支${zhi}未直接命中。`;
      }
      case '驿马':
        return matchBranchFn(z => '申子辰'.includes(z) ? '寅' : ('寅午戌'.includes(z) ? '申' : ('巳酉丑'.includes(z) ? '亥' : '巳')), '驿马');
      case '华盖':
        return matchBranchFn(z => '寅午戌'.includes(z) ? '戌' : ('亥卯未'.includes(z) ? '未' : ('申子辰'.includes(z) ? '辰' : '丑')), '华盖');
      case '咸池':
        return matchBranchFn(z => '申子辰'.includes(z) ? '酉' : ('寅午戌'.includes(z) ? '卯' : ('巳酉丑'.includes(z) ? '午' : '子')), '咸池');
      case '将星':
        return matchBranchFn(z => '寅午戌'.includes(z) ? '午' : ('巳酉丑'.includes(z) ? '酉' : ('申子辰'.includes(z) ? '子' : '卯')), '将星');
      case '金舆': {
        const jinyuMap = { 甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未', 己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅' };
        return jinyuMap[dayP.gan] === zhi
          ? `本盘日干${dayP.gan}${dayP.ganWx}金舆在${jinyuMap[dayP.gan]}，${pLabel}地支见${zhi}，故${pLabel}入金舆。`
          : `本盘日干${dayP.gan}金舆在${jinyuMap[dayP.gan]}，${pLabel}地支${zhi}未直接命中。`;
      }
      case '学堂': {
        const ny = yearP.naYin;
        const nyWx = ny.slice(-1);
        const map = { 金: '巳', 木: '亥', 水: '申', 土: '申', 火: '寅' };
        return map[nyWx] === zhi
          ? `本盘年柱${yearP.text}纳音为${ny}（属${nyWx}），学堂长生位在${map[nyWx]}，${pLabel}地支见${zhi}，故${pLabel}入学堂。`
          : `本盘年柱纳音${ny}学堂位在${map[nyWx]}，${pLabel}地支${zhi}未直接命中。`;
      }
      case '十恶大败': {
        const set = new Set(['甲辰', '乙巳', '丙申', '丁亥', '戊戌', '己丑', '庚辰', '辛巳', '壬申', '癸亥']);
        return slot === 'day' && set.has(pillar.text)
          ? `本盘日柱干支为${pillar.text}，正落十恶大败十日之列，故日柱见十恶大败。`
          : `十恶大败专查日柱十组干支，${pLabel}${pillar.text}未落此例。`;
      }
      case '孤辰': {
        const target = '亥子丑'.includes(yearP.zhi) ? '寅' : ('寅卯辰'.includes(yearP.zhi) ? '巳' : ('巳午未'.includes(yearP.zhi) ? '申' : '亥'));
        return zhi === target
          ? `本盘年支${yearP.zhi}孤辰在${target}，${pLabel}地支见${zhi}，故${pLabel}入孤辰。`
          : `本盘年支${yearP.zhi}孤辰在${target}，${pLabel}地支${zhi}未直接命中。`;
      }
      case '寡宿': {
        const target = '亥子丑'.includes(yearP.zhi) ? '戌' : ('寅卯辰'.includes(yearP.zhi) ? '丑' : ('巳午未'.includes(yearP.zhi) ? '辰' : '未'));
        return zhi === target
          ? `本盘年支${yearP.zhi}寡宿在${target}，${pLabel}地支见${zhi}，故${pLabel}入寡宿。`
          : `本盘年支${yearP.zhi}寡宿在${target}，${pLabel}地支${zhi}未直接命中。`;
      }
      case '亡神':
        return matchBranchFn(z => '寅午戌'.includes(z) ? '巳' : ('亥卯未'.includes(z) ? '寅' : ('巳酉丑'.includes(z) ? '申' : '亥')), '亡神');
      case '劫煞':
        return matchBranchFn(z => '申子辰'.includes(z) ? '巳' : ('亥卯未'.includes(z) ? '申' : ('寅午戌'.includes(z) ? '亥' : '寅')), '劫煞');
      case '空亡': {
        const hitDay = slot !== 'day' && dayP.xunKong.branches.includes(zhi);
        const hitYear = slot !== 'year' && yearP.xunKong.branches.includes(zhi);
        if (hitDay) return `本盘日柱${dayP.text}旬空在${dayP.xunKong.text}，${pLabel}地支见${zhi}，故${pLabel}落空亡。`;
        if (hitYear) return `本盘年柱${yearP.text}旬空在${yearP.xunKong.text}，${pLabel}地支见${zhi}，故${pLabel}落空亡。`;
        return `本盘日空${dayP.xunKong.text}、年空${yearP.xunKong.text}，${pLabel}地支${zhi}未直接落空。`;
      }
      case '伏吟': {
        const matched = chart.pillars.filter(np => np.key !== pillar.key && np.zhi === zhi);
        return matched.length
          ? `${pLabel}地支${zhi}与原局${matched.map(m => m.title + m.text).join('、')}地支同字重见，故${pLabel}见伏吟。`
          : `${pLabel}地支${zhi}与原局他柱无重支伏吟。`;
      }
      case '反吟': {
        const matched = chart.pillars.filter(np => {
          if (np.key === pillar.key) return false;
          const stemKe = (WX_KE[pillar.ganWx] === np.ganWx || WX_KE[np.ganWx] === pillar.ganWx) && pillar.ganYy === np.ganYy;
          return stemKe && Boolean(BRANCH_LIUCHONG[zhi + np.zhi]);
        });
        return matched.length
          ? `${pLabel}${pillar.text}与原局${matched.map(m => m.title + m.text).join('、')}构成天克地冲，故${pLabel}见反吟。`
          : `${pLabel}${pillar.text}与原局未构成天克地冲反吟。`;
      }
      case '墓库': {
        const map = { 木: '未', 火: '戌', 土: '戌', 金: '丑', 水: '辰' };
        return map[dayP.ganWx] === zhi
          ? `本盘日主${dayP.gan}${dayP.ganWx}墓库位在${map[dayP.ganWx]}，${pLabel}地支见${zhi}，故${pLabel}入墓库。`
          : `本盘日主${dayP.ganWx}墓库位在${map[dayP.ganWx]}，${pLabel}地支${zhi}未直接命中。`;
      }
      default:
        return `${pLabel}${pillar.text}依正统子平神煞表核对所得。`;
    }
  }

  function resolvePillarBySlot(chart, pillarKey) {
    const slot = normalizePillarSlot(pillarKey);
    if (!slot) return null;
    if (['year', 'month', 'day', 'hour'].includes(slot)) {
      return chart.pillars.find(p => p.key === slot) || null;
    }
    if (slot === 'dayun') return chart.selectedDaYun || null;
    if (slot === 'liunian') return chart.selectedLiuNian || null;
    if (slot === 'liuyue') return chart.selectedLiuYue || null;
    if (slot === 'liuri') return chart.selectedLiuRi || null;
    return null;
  }

  function buildShenShaDrilldown(chart, shenShaName, pillarKey) {
    const canonical = normalizeShenShaName(shenShaName);
    const entry = SHENSHA_DICT[canonical];
    if (!entry) {
      throw new Error(`未收录的神煞词条：${shenShaName}`);
    }

    const activeCols = [
      ...chart.pillars.map(p => ({ slot: p.key, pillar: p })),
      ...(chart.selectedDaYun ? [{ slot: 'dayun', pillar: chart.selectedDaYun }] : []),
      ...(chart.selectedLiuNian ? [{ slot: 'liunian', pillar: chart.selectedLiuNian }] : []),
      ...(chart.selectedLiuYue ? [{ slot: 'liuyue', pillar: chart.selectedLiuYue }] : []),
      ...(chart.selectedLiuRi ? [{ slot: 'liuri', pillar: chart.selectedLiuRi }] : [])
    ];

    let targetSlot = normalizePillarSlot(pillarKey);
    let targetPillar = targetSlot ? resolvePillarBySlot(chart, targetSlot) : null;

    const allHits = activeCols.filter(item => (item.pillar.shenSha || []).includes(canonical));
    if (!targetPillar && allHits.length > 0) {
      targetSlot = allHits[0].slot;
      targetPillar = allHits[0].pillar;
    }

    const fav = chart.favorableInfo.favorable;
    const unfav = chart.favorableInfo.unfavorable;
    const favText = fav.join('与');

    if (targetPillar) {
      const pLabel = getPillarDisplayLabel(targetPillar, targetSlot);
      const palaceText = targetSlot === 'liuri'
        ? `落在本流日，代表这一天容易在日常小事或沟通体感上闪现${canonical}的轻度意象，属于单日小信号，顺势善用即可不必过度放大。`
        : (entry.palaces[targetSlot] || entry.palaces.day);
      const isFavPillar = fav.includes(targetPillar.zhiWx) || fav.includes(targetPillar.ganWx);
      const isUnfavPillar = unfav.includes(targetPillar.zhiWx) && unfav.includes(targetPillar.ganWx);

      let usageAdvice = '';
      if (entry.category === '贵人吉星') {
        usageAdvice = isFavPillar
          ? `结合本盘喜用来看，${pLabel}${targetPillar.text}正合全盘喜用${favText}之气，这颗${canonical}助力落得格外实在，关键节点主动链接前辈、平台或靠谱搭档最易事半功倍。`
          : `结合本盘喜用来看，${pLabel}${targetPillar.text}五行虽非全盘第一喜用，但${canonical}依然能起到关键兜底与缓和摩擦的作用，日常多顺着喜用${favText}方向发力，遇到卡点借贵人托举最稳当。`;
      } else if (entry.category === '才华动星') {
        usageAdvice = isFavPillar
          ? `结合本盘喜用来看，${pLabel}${targetPillar.text}带入喜用${favText}能量，这颗${canonical}属于可以直接放大成果的加分引擎，适合大胆围绕该领域输出作品与拓展版图。`
          : `结合本盘喜用来看，${pLabel}${targetPillar.text}气场偏旺或非首喜，运用这颗${canonical}时重在有收有放，配合全盘喜用${favText}的节奏来调衡，才能把特长变现而不耗神。`;
      } else {
        usageAdvice = isUnfavPillar
          ? `结合本盘喜用来看，${pLabel}${targetPillar.text}五行与喜用偏逆，遇${canonical}时更宜借喜用${favText}的稳健节奏来降噪缓冲，把高能量收敛到规则、复盘与可控实事上即可化提醒为定力。`
          : `结合本盘喜用来看，${pLabel}${targetPillar.text}带有可用气场，只要顺着喜用${favText}的方向给这颗${canonical}找准正道出口，就能把性格棱角打磨成稀缺竞争力。`;
      }

      const basisText = explainShenShaBasis(canonical, targetPillar, chart);
      const otherHits = allHits.filter(h => h.slot !== targetSlot);
      const derivation = [
        `古籍查法：${entry.classicRule}`,
        `本盘字根推导：${basisText}`,
        ...(otherHits.length ? [`同盘他柱复见：${otherHits.map(h => `${getPillarDisplayLabel(h.pillar, h.slot)}${h.pillar.text}`).join('、')}`] : []),
        '正统子平纲领：神煞重在细描人事象义与心性细节，全盘大局成败与进退取舍仍以月令格局、寒暖调候与喜用生克为纲。'
      ];

      return {
        focusType: 'shenSha',
        focusKey: canonical,
        pillarKey: targetSlot,
        pillarLabel: pLabel,
        pillarText: targetPillar.text,
        category: entry.category,
        shortTag: entry.shortTag,
        stemWx: targetPillar.ganWx,
        stemTheme: WX_THEMES[targetPillar.ganWx] || chart.meta.dayMasterTheme,
        title: ensureZeroParens(`${canonical} · ${pLabel}`),
        subtitle: ensureZeroParens(`${entry.category} · ${entry.shortTag} · 落${pLabel}${targetPillar.text}`),
        paragraphs: [
          ensureZeroParens(entry.meaning),
          ensureZeroParens(palaceText),
          ensureZeroParens(usageAdvice)
        ],
        derivation
      };
    }

    // 未在当前盘面命中时的纯词典查解（便于 MCP 独立查询）
    return {
      focusType: 'shenSha',
      focusKey: canonical,
      pillarKey: null,
      pillarLabel: '原局未见',
      pillarText: '',
      category: entry.category,
      shortTag: entry.shortTag,
      stemWx: chart.pillars[2].ganWx,
      stemTheme: chart.meta.dayMasterTheme,
      title: ensureZeroParens(canonical),
      subtitle: ensureZeroParens(`${entry.category} · ${entry.shortTag} · 当前盘面未直接命中`),
      paragraphs: [
        ensureZeroParens(entry.meaning),
        ensureZeroParens(`当前原局四柱及所选大运流年中暂未直接显现${canonical}，若日后岁运走到对应干支时，可重点留意该星曜带来的人事触发。`),
        ensureZeroParens(`日常仍以全盘喜用${favText}为发力主轴，神煞仅作具体人事与心性辅助参考。`)
      ],
      derivation: [
        `古籍查法：${entry.classicRule}`,
        `本盘核查：原局四柱${chart.pillars.map(p => p.text).join(' ')}及当前岁运未直接触发${canonical}。`,
        '正统子平纲领：神煞重在细描人事象义与心性细节，全盘大局成败仍以格局用神为纲。'
      ]
    };
  }

  function buildShenShaSection(chart) {
    const activeCols = [
      ...chart.pillars.map(p => ({ slot: p.key, label: p.title, pillar: p, isTransit: false })),
      ...(chart.selectedDaYun ? [{ slot: 'dayun', label: '大运', pillar: chart.selectedDaYun, isTransit: true }] : []),
      ...(chart.selectedLiuNian ? [{ slot: 'liunian', label: '流年', pillar: chart.selectedLiuNian, isTransit: true }] : []),
      ...(chart.selectedLiuYue ? [{ slot: 'liuyue', label: '流月', pillar: chart.selectedLiuYue, isTransit: true }] : []),
      ...(chart.selectedLiuRi ? [{ slot: 'liuri', label: '流日', pillar: chart.selectedLiuRi, isTransit: true }] : [])
    ];

    const mapByName = new Map();
    const basisLines = [];

    for (const col of activeCols) {
      const list = col.pillar.shenSha || [];
      for (const rawName of list) {
        const name = normalizeShenShaName(rawName);
        const entry = SHENSHA_DICT[name];
        if (!entry) continue;
        if (!mapByName.has(name)) {
          mapByName.set(name, {
            name,
            category: entry.category,
            groupLabel: entry.groupLabel,
            shortTag: entry.shortTag,
            meaning: entry.meaning,
            hits: []
          });
        }
        mapByName.get(name).hits.push({
          slot: col.slot,
          label: col.label,
          text: col.pillar.text,
          isTransit: col.isTransit,
          palaceText: col.slot === 'liuri'
            ? `落在本流日，代表这一天容易在日常小事或沟通体感上闪现${name}的轻度意象，顺势善用即可。`
            : (entry.palaces[col.slot] || entry.palaces.day)
        });
        basisLines.push(`${col.label}${col.pillar.text}【${name}】：${explainShenShaBasis(name, col.pillar, chart)}`);
      }
    }

    const groupOrder = [
      { category: '贵人吉星', label: '贵人助力', items: [] },
      { category: '才华动星', label: '才干动星', items: [] },
      { category: '心性提醒', label: '处事提醒', items: [] }
    ];

    for (const item of mapByName.values()) {
      const grp = groupOrder.find(g => g.category === item.category) || groupOrder[2];
      const primary = item.hits[0];
      const whereText = item.hits.map(h => `${h.label}${h.text}`).join('、');
      grp.items.push({
        name: item.name,
        category: item.category,
        shortTag: item.shortTag,
        primarySlot: primary.slot,
        primaryLabel: primary.label,
        whereText: ensureZeroParens(whereText),
        hits: item.hits.map(h => ({ slot: h.slot, label: h.label, text: h.text, isTransit: h.isTransit })),
        summary: ensureZeroParens(`${item.shortTag}。${primary.palaceText}`)
      });
    }

    const nonEmptyGroups = groupOrder.filter(g => g.items.length > 0);
    const totalCount = mapByName.size;
    const countSummary = nonEmptyGroups.map(g => `${g.label}${g.items.length}项`).join('、');

    const paragraphs = totalCount > 0
      ? [
          ensureZeroParens(`当前原局四柱连同所选岁运共命中${totalCount}项神煞，涵盖${countSummary}。神煞重在勾勒性格质感与具体人事落点，点击盘面或下方任一神煞可立即展开单柱细解，大局进退仍以格局与喜用为纲。`)
        ]
      : ['当前盘面未触发显著传统神煞标记，全盘分析直接聚焦十神生克、月令格局与喜用运势即可。'];

    const bullets = [];
    for (const grp of nonEmptyGroups) {
      for (const it of grp.items) {
        bullets.push(ensureZeroParens(`${it.name}落${it.whereText}：${it.summary}`));
      }
    }

    return {
      id: 'sec-06',
      code: '06',
      title: '神煞解读',
      brief: ensureZeroParens(`本局 ${totalCount} 项`),
      paragraphs,
      bullets,
      shenShaGroups: nonEmptyGroups,
      derivation: [
        ...basisLines,
        '正统子平纲领：神煞主看人事象义与心性细节，大局吉凶成败仍以月令格局、寒暖调候与喜用神为准。'
      ]
    };
  }

  // ==================== 十、主排盘入口函数 ====================

  function paipan(options = {}) {
    const solarStr = options.solar || '1990-05-18';
    const parts = String(solarStr).trim().split(/[-/]/).map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      throw new Error(`公历日期格式错误，应为 YYYY-MM-DD：${solarStr}`);
    }
    const [rawYear, rawMonth, rawDay] = parts;
    if (rawYear < 1900 || rawYear > 2100) {
      throw new Error(`支持公历年份范围为 1900–2100，当前输入：${rawYear}`);
    }

    const { hour: rawHour, minute: rawMinute } = parseHourInput(options.hour !== undefined ? options.hour : '10:00');
    const gender = options.gender === '女' ? '女' : '男';
    const useTrueSolar = Boolean(options.useTrueSolar);
    const longitude = Number.isFinite(Number(options.longitude)) ? Number(options.longitude) : 120.0;
    const lateZiMode = options.lateZiMode === 'sameDay' ? 'sameDay' : 'nextDay';

    const bjJD = gregorianToJD(rawYear, rawMonth, rawDay, rawHour, rawMinute, 0);
    const trueSolarInfo = calcTrueSolarOffsetMinutes(rawYear, rawMonth, rawDay, longitude);
    const effectiveJD = useTrueSolar ? bjJD + trueSolarInfo.totalMin / 1440 : bjJD;
    const effDT = jdToGregorian(effectiveJD);

    // 获取前后三年节气表
    const termsPrev = getSolarTermsForYear(effDT.year - 1);
    const termsCur = getSolarTermsForYear(effDT.year);
    const termsNext = getSolarTermsForYear(effDT.year + 1);
    const allTerms = [...termsPrev, ...termsCur, ...termsNext];

    // 1. 当前精确节气
    let currentTerm = allTerms[0];
    let nextTerm = allTerms[1];
    for (let i = 0; i < allTerms.length; i++) {
      if (effectiveJD >= allTerms[i].jdCST) {
        currentTerm = allTerms[i];
        nextTerm = allTerms[i + 1] || allTerms[i];
      } else {
        break;
      }
    }

    // 2. 年柱（严格按立春精确交节分钟切换）
    const liChun = termsCur.find(t => t.name === '立春');
    const ganZhiYear = effectiveJD >= liChun.jdCST ? effDT.year : effDT.year - 1;
    const yearGanIdx = ((ganZhiYear - 4) % 10 + 10) % 10;
    const yearZhiIdx = ((ganZhiYear - 4) % 12 + 12) % 12;

    // 3. 月柱（严格按十二节精确交节分钟切换 + 五虎遁）
    const allJie = allTerms.filter(t => t.isJie);
    let curJie = allJie[0];
    let nextJie = allJie[1];
    for (let i = 0; i < allJie.length; i++) {
      if (effectiveJD >= allJie[i].jdCST) {
        curJie = allJie[i];
        nextJie = allJie[i + 1] || allJie[i];
      } else {
        break;
      }
    }
    const monthZhiIdx = JIE_TO_MONTH_ZHI[curJie.name];
    const monthOffsetFromYin = (monthZhiIdx - 2 + 12) % 12;
    const yinMonthGan = ((yearGanIdx % 5) * 2 + 2) % 10; // 五虎遁
    const monthGanIdx = (yinMonthGan + monthOffsetFromYin) % 10;

    // 4. 日柱与时柱（支持早晚子时口径切换 + 五鼠遁）
    const isLateZi = effDT.hour === 23;
    const isEarlyZi = effDT.hour === 0;
    const baseDayNum = jdCSTToDayNumber(gregorianToJD(effDT.year, effDT.month, effDT.day, 12, 0, 0));
    const effectiveDayNum = (isLateZi && lateZiMode === 'nextDay') ? baseDayNum + 1 : baseDayNum;
    const dayGzIdx = ((effectiveDayNum + 49) % 60 + 60) % 60;
    const dayGanIdx = dayGzIdx % 10;
    const dayZhiIdx = dayGzIdx % 12;

    // 时柱五鼠遁：若晚子时采用 sameDay（夜子时同日柱），时干依传统夜子规则顺推次日五鼠遁
    const hourDayGanIdxForWuShu = (isLateZi && lateZiMode === 'sameDay') ? ((dayGanIdx + 1) % 10) : dayGanIdx;
    const hourZhiIdx = isLateZi ? 0 : Math.floor((effDT.hour + 1) / 2) % 12;
    const ziHourGan = ((hourDayGanIdxForWuShu % 5) * 2) % 10; // 五鼠遁
    const hourGanIdx = (ziHourGan + hourZhiIdx) % 10;

    const yearZhi = BRANCHES[yearZhiIdx];
    const dayZhi = BRANCHES[dayZhiIdx];
    const yearGan = STEMS[yearGanIdx];
    const monthGan = STEMS[monthGanIdx];
    const dayGan = STEMS[dayGanIdx];
    const hourGan = STEMS[hourGanIdx];
    const monthZhi = BRANCHES[monthZhiIdx];
    const hourZhi = BRANCHES[hourZhiIdx];
    const yearNaYin = getNaYin(yearGanIdx, yearZhiIdx);
    const yearNaYinWx = yearNaYin.slice(-1);
    const dayXK = getXunKong(dayGanIdx, dayZhiIdx);
    const yearXK = getXunKong(yearGanIdx, yearZhiIdx);
    const shenShaCtx = {
      yearGan,
      monthZhi,
      yearNaYinWx,
      natalGans: [yearGan, monthGan, dayGan, hourGan],
      natalZhis: [yearZhi, monthZhi, dayZhi, hourZhi],
      dayXunKongBranches: dayXK.branches,
      yearXunKongBranches: yearXK.branches
    };

    const yearPillar = buildPillarObj('year', '年柱', '祖上根基', yearGanIdx, yearZhiIdx, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);
    const monthPillar = buildPillarObj('month', '月柱', '提纲事业', monthGanIdx, monthZhiIdx, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);
    const dayPillar = buildPillarObj('day', '日柱', '自身配偶', dayGanIdx, dayZhiIdx, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);
    const hourPillar = buildPillarObj('hour', '时柱', '晚景子女', hourGanIdx, hourZhiIdx, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);
    const natalPillars = [yearPillar, monthPillar, dayPillar, hourPillar];

    const monthCommander = calcMonthCommander(monthZhi, effectiveJD, curJie, dayGanIdx);
    const taiYuan = calcTaiYuan(monthGanIdx, monthZhiIdx);
    const mingGong = calcMingGong(yearGanIdx, monthZhiIdx, hourZhiIdx);
    const shenGong = calcShenGong(yearGanIdx, monthZhiIdx, hourZhiIdx);
    const zodiac = ZODIAC_LIST[yearZhiIdx];
    const dayMasterTheme = WX_THEMES[dayPillar.ganWx] || WX_THEMES.木;
    const nowYear = new Date().getFullYear();
    const currentAge = Math.max(0, nowYear - effDT.year);

    const lunar = getLunarDate(effDT.year, effDT.month, effDT.day);

    const calInfo = {
      inputSolar: `${rawYear}-${p2(rawMonth)}-${p2(rawDay)} ${p2(rawHour)}:${p2(rawMinute)}`,
      effectiveDateTime: effDT,
      effectiveSolar: formatDateTime(effDT),
      effectiveJD,
      useTrueSolar,
      longitude,
      trueSolarOffset: trueSolarInfo,
      lateZiMode,
      isEarlyZi,
      isLateZi,
      lunar,
      liChunTime: liChun.str,
      curJie,
      nextJie,
      currentTerm,
      nextTerm,
      pillars: {
        year: yearPillar,
        month: monthPillar,
        day: dayPillar,
        hour: hourPillar
      }
    };

    // 核心经典深解引擎
    const stemRoots = analyzeStemRoots(natalPillars, monthPillar.zhi);
    const stemPowerSummary = summarizeStemPower(stemRoots);
    const natalRelations = analyzeInteractions(natalPillars, monthPillar.zhi);
    const strengthInfo = analyzeStrengthAndElements(natalPillars);
    const pattern = analyzePattern(natalPillars, strengthInfo);
    const qiongtongRaw = QIONGTONG_120[dayPillar.gan][monthPillar.zhi];
    const qiongtong = {
      dayGan: dayPillar.gan,
      monthZhi: monthPillar.zhi,
      ...qiongtongRaw
    };
    const favorableInfo = synthesizeFavorableElements(natalPillars, strengthInfo, qiongtong, pattern);
    const fourPalaces = analyzeFourPalaces(natalPillars, stemRoots, natalRelations, favorableInfo, gender);

    // 起运与大运流年流月流日
    const luck = calculateLuckCycles(calInfo, gender, dayGanIdx, yearGanIdx, yearZhi, dayZhi, shenShaCtx);

    // 默认选中岁运年份（若传入 targetYear 或 targetDate 则自动对齐）
    let targetYrNum = Number.isInteger(Number(options.targetYear)) && Number(options.targetYear) >= 1900
      ? Number(options.targetYear)
      : new Date().getFullYear();
    const rawTargetDate = typeof options.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(options.targetDate.trim())
      ? options.targetDate.trim()
      : null;

    const requestedMonthParam = options.targetMonthIndex !== undefined ? options.targetMonthIndex : options.targetMonth;
    let selectedMonthIdx = (Number.isInteger(Number(requestedMonthParam)) && Number(requestedMonthParam) >= 1 && Number(requestedMonthParam) <= 12)
      ? Number(requestedMonthParam) - 1
      : null;

    // 若传入 targetDate 但未传 targetYear / targetMonth，则根据交节自动反推对应流年与节气流月
    if (rawTargetDate && !options.targetYear) {
      const dYear = parseInt(rawTargetDate.slice(0, 4), 10);
      const lc = getSolarTermsForYear(dYear).find(t => t.name === '立春');
      const [ty, tm, td] = rawTargetDate.split('-').map(Number);
      const tJD = gregorianToJD(ty, tm, td, 12, 0, 0);
      targetYrNum = (lc && tJD >= lc.jdCST) ? dYear : dYear - 1;
    }

    let selectedDaYunIdx = luck.daYunList.findIndex(dy => targetYrNum >= dy.startYear && targetYrNum <= dy.endYear);
    if (selectedDaYunIdx < 0) {
      selectedDaYunIdx = targetYrNum < luck.daYunList[0].startYear ? 0 : luck.daYunList.length - 1;
    }
    const selectedDaYun = luck.daYunList[selectedDaYunIdx];
    const liuNianList = buildLiuNianList(selectedDaYun, effDT.year, natalPillars, favorableInfo, dayGanIdx, gender, yearZhi, dayZhi, luck.forward, shenShaCtx);
    let selectedLiuNian = liuNianList.find(ln => ln.year === targetYrNum) || liuNianList[0];
    const liuYueList = buildLiuYueList(selectedLiuNian.year, natalPillars, favorableInfo, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);

    if (rawTargetDate && selectedMonthIdx === null) {
      const matchedIdx = liuYueList.findIndex(ly => rawTargetDate >= ly.startDate && rawTargetDate < ly.endDate);
      if (matchedIdx >= 0) selectedMonthIdx = matchedIdx;
    }
    const selectedLiuYue = selectedMonthIdx !== null ? liuYueList[selectedMonthIdx] : null;
    const liuRiList = selectedLiuYue
      ? buildLiuRiList(selectedLiuYue, natalPillars, selectedLiuNian, favorableInfo, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx)
      : [];
    const selectedLiuRi = (rawTargetDate && liuRiList.length)
      ? (liuRiList.find(d => d.date === rawTargetDate) || null)
      : null;

    const transit = buildTransitAnalysis(
      natalPillars, selectedDaYun, selectedLiuNian, selectedLiuYue,
      strengthInfo, favorableInfo, qiongtong, stemRoots, pattern,
      liuYueList, liuRiList, selectedLiuRi
    );

    // ==================== 组织零括号纯白话总论 + 六大树状二级深度章节 ====================

    const tiaoHouStatusPlain = favorableInfo.tiaoHouAudit.some(t => t.status === '天干透出')
      ? '原局天干已经透出关键调候之气，寒暖平衡底子不错，遇到好平台更容易发挥出来。'
      : favorableInfo.tiaoHouAudit.some(t => t.status === '地支暗藏')
        ? '关键调候之气暗藏在地支里，平时偏内敛慢热，需要大运或流年引出就能明显见光。'
        : '原局里缺少第一顺位的调候之气，人生起伏往往更看重后天大运与所处环境的补益。';

    const mainForceBrief = stemPowerSummary.mainForces.map(s => `${s.gan}${s.ganWx}`).join('');

    const overallSummary = {
      headline: ensureZeroParens(`${dayPillar.gan}${dayPillar.ganWx}生${monthPillar.zhi}月 · ${pattern.patternName}`),
      plainText: ensureZeroParens(
        `性情底色${DAY_MASTER_TRAITS[dayPillar.gan]}月令${monthPillar.zhi}立${pattern.patternName}，呈${pattern.statusLabel}气象。全盘气势属${strengthInfo.levelLabel}，根气最扎实的主力是${stemPowerSummary.mainForces.map(s => `${s.pillarTitle}${s.gan}${s.tenGod}`).join('与')}，喜用偏向${favorableInfo.favorable.join('与')}、忌避偏向${favorableInfo.unfavorable.join('与')}。点击下方四栏或展开各节即可逐层看清定格与喜忌来由。`
      ),
      badges: [
        { key: 'pattern', label: '格局', value: `${pattern.patternName} · ${pattern.statusLabel}` },
        { key: 'climate', label: '气候', value: qiongtong.climate },
        { key: 'favorable', label: '喜用', value: favorableInfo.favorable.join(' · ') },
        { key: 'unfavorable', label: '忌避', value: favorableInfo.unfavorable.join(' · ') }
      ],
      derivation: [
        `四柱干支：${natalPillars.map(p => `${p.title}${p.text}`).join(' ')}（${gender}造，日主${dayPillar.gan}${dayPillar.ganWx}，日空${dayPillar.xunKong.text}）`,
        `《子平真诠》格局：${pattern.sourceBasis}${pattern.xiangList.length ? ' 相神见：' + pattern.xiangList.join('、') + '。' : ''}${pattern.jiList.length ? ' 破格提醒：' + pattern.jiList.join('、') + '。' : ''}`,
        `《穷通宝鉴》调候：${qiongtong.dayGan}生${qiongtong.monthZhi}月（${qiongtong.climate}），先急用神「${qiongtong.priority.join('、')}」，核查结果：${favorableInfo.tiaoHouAudit.map(t => `${t.gan}${t.status}`).join('，')}。`,
        `《滴天髓》强弱：月令${strengthInfo.season.desc}，四支共得${strengthInfo.rootCount}处通根（其中本气强根${strengthInfo.strongRootCount}处），印比占环境权重约${Math.round(strengthInfo.supportRatio * 100)}%，判为「${strengthInfo.levelLabel}」。`
      ]
    };

    const buildSec04 = (natalRels, dynRels) => {
      const combinedRels = [...natalRels, ...dynRels.slice(0, 6)];
      return {
        id: 'sec-04',
        code: '04',
        title: '冲合刑害',
        brief: ensureZeroParens(natalRels.length ? `原局 ${natalRels.length} 组${dynRels.length ? ' · 岁运 ' + dynRels.length + ' 组' : ''}` : (dynRels.length ? `岁运引动 ${dynRels.length} 组` : '原局静稳')),
        paragraphs: natalRels.length > 0
          ? [
              ensureZeroParens(`原局四柱共检出${natalRels.length}组干支冲合刑害。解盘看冲合绝不能只背凶吉标签，关键要分清是真合化还是合绊牵制、相冲是谁仗着月令占上风冲伤了哪颗藏干的根，以及到底牵动了哪两个人生宫位。`)
            ]
          : ['原局四柱干支之间没有激烈冲战或刑害，内部消耗小、心态相对安稳，人生节奏的起伏主要看大运流年带来的动态引动。'],
        bullets: natalRels.length > 0
          ? natalRels.map(r => ensureZeroParens(`${r.name}牵动${r.palaceLink}：${r.mechanism}${r.realLifeImpact}`))
          : ['原局静稳，重点留意后天大运与流年填实或冲动月柱父母事业宫、日支夫妻配偶宫的节点'],
        natalRelationCards: natalRels,
        transitRelationCards: dynRels.slice(0, 6),
        derivation: combinedRels.length > 0
          ? combinedRels.map(r => `[${r.category}] ${r.name}（${r.labels.join('+')}）：${r.detail}`)
          : ['原局四柱与当前岁运经天干五合四冲、地支三会三合半合拱合六合六冲三刑自刑六害暗合与墓库冲开全网扫描，均无显著冲突关系。']
      };
    };

    const buildSec05 = (dy, ln, ly, lr, tr) => {
      const briefParts = [`${dy.text}运`, `${ln.text}年`];
      if (ly) briefParts.push(`${ly.text}月`);
      if (lr) briefParts.push(`${lr.text}日`);
      return {
        id: 'sec-05',
        code: '05',
        title: '岁运与应期',
        brief: ensureZeroParens(briefParts.join(' · ')),
        paragraphs: [
          ensureZeroParens(`依正统节气起运法，你的大运按${luck.direction}推进，于公历${luck.startLuckDate}正式交运。看岁运必须严分四级时间权重：大运定十年赛道气候，流年定当年大事开关，流月定事件落在哪月点火，流日只管当天顺逆与落槌择时，绝不能把小流日当成大灾大福。`),
          ...tr.paragraphs
        ],
        bullets: [
          ensureZeroParens(`起运节点：${luck.startAgeText}，首运自${luck.startLuckYear}年启动`),
          ensureZeroParens(`当前联动：${dy.text}大运配${ln.year}年${ln.text}流年${ly ? '、' + ly.jieName + ly.text + '月' : ''}${lr ? '与' + lr.monthDay + lr.text + '日' : ''}`)
        ],
        transitLevels: tr.levels,
        derivation: [
          `《渊海子平》节气起运折算：${gender}命生于${yearPillar.ganYy}年故「${luck.direction}」，自出生时刻至${luck.direction === '顺排' ? '下一节' : '上一节'}「${luck.targetJieName}」（${luck.targetJieTime}）相距 ${luck.diffDays} 天，按三天折一岁、一天折四月、一时辰折十天计，得${luck.startAgeText}（约${luck.startLuckDate}交运）。`,
          ...tr.derivation
        ]
      };
    };

    const sections = [
      {
        id: 'sec-01',
        code: '01',
        title: '格局与调候',
        brief: ensureZeroParens(`${pattern.patternName} · ${qiongtong.climate}`),
        paragraphs: [
          ensureZeroParens(pattern.whyPlain),
          ensureZeroParens(strengthInfo.whyPlain),
          ensureZeroParens(`气候调候落在${qiongtong.climate}：${qiongtong.plain}${tiaoHouStatusPlain}`),
          ensureZeroParens(favorableInfo.whyPlain),
          ...(pattern.specialHint ? [ensureZeroParens(pattern.specialHint)] : [])
        ],
        bullets: [
          ensureZeroParens(`定格结论：${pattern.patternName}呈${pattern.statusLabel}，${pattern.xiangList.length ? '成格相神见' + pattern.xiangList.join('、') : '待岁运补齐透干相神'}`),
          ensureZeroParens(`调候与喜用：急取${qiongtong.priority.slice(0, 2).join('与')}调气，全盘喜用${favorableInfo.favorable.join('、')}，忌避${favorableInfo.unfavorable.join('、')}`),
          ensureZeroParens(`日常落地：${favorableInfo.practicalSummary}`)
        ],
        derivation: [
          `《子平真诠》定格依据：${pattern.sourceBasis}`,
          `成败救应法度：${pattern.ruleSummary}。`,
          `本盘相神实查：${pattern.xiangList.length ? pattern.xiangList.join('、') : '未见明显成格相神'}；破格忌神实查：${pattern.jiList.length ? pattern.jiList.join('、') : '无明显破格字眼'}${pattern.rescueNotes.length ? '；救应实查：' + pattern.rescueNotes.join('；') : ''}。`,
          `《穷通宝鉴》${qiongtong.dayGan}生${qiongtong.monthZhi}月要义：${qiongtong.classic}`,
          `调候真神透藏核查：${favorableInfo.tiaoHouAudit.map(t => `${t.gan}（${t.wx}）— ${t.status}`).join('；')}。`,
          `《滴天髓》强弱账本：月令${monthPillar.zhi}令日主「${strengthInfo.season.state}」，通根${strengthInfo.rootCount}处，印比占环境权重约${Math.round(strengthInfo.supportRatio * 100)}%，判为「${strengthInfo.levelLabel}」。`
        ]
      },
      {
        id: 'sec-02',
        code: '02',
        title: '根气与五行',
        brief: ensureZeroParens(`${strengthInfo.levelLabel} · ${mainForceBrief}有力`),
        paragraphs: [
          ensureZeroParens(stemPowerSummary.summaryPlain),
          ensureZeroParens(strengthInfo.flowPlain)
        ],
        bullets: stemRoots.map(r => ensureZeroParens(`${r.pillarTitle}${r.gan}${r.tenGod}属${r.powerLabel}：${r.rootWhereText}，月令处${r.seasonState}气。`)),
        wxLedger: strengthInfo.wxLedger,
        stemRootCards: stemRoots,
        stemPowerSummary,
        derivation: [
          `月令${monthPillar.zhi}下五行旺相休囚死：${strengthInfo.wxLedger.map(w => `${w.wx}「${w.seasonState}」（${w.countText}，占比${w.pct}%，${w.favRole}）`).join('；')}。`,
          `五行流通与通关：主生链「${strengthInfo.flowChainText}」；${strengthInfo.bridgeNote}`,
          ...stemRoots.map(r => `${r.pillarTitle}天干${r.gan}（${r.tenGod}）：${r.rootTier} / ${r.powerLabel}，自坐「${r.selfLifeStage}」${r.isJieJiao ? '（坐下截脚）' : ''}${r.boundBy ? `（与${r.boundBy}合绊）` : ''}，根系明细：${r.rootLocations.length ? r.rootLocations.join('、') : '四支无根'}。`)
        ]
      },
      {
        id: 'sec-03',
        code: '03',
        title: '四宫与六亲',
        brief: ensureZeroParens(`父母事业 · 夫妻配偶详拆`),
        paragraphs: [
          ensureZeroParens(`四柱好比人生的四间专属房间：年柱看祖上家风与早年起步，月柱看父母缘分与事业提纲，日支直指夫妻配偶与亲密港湾，时柱看子女团队与晚年归宿。结合每柱天干根气、坐支喜忌与冲合联动，就能把六亲与人生四段脉络看透。`)
        ],
        bullets: fourPalaces.map(fp => ensureZeroParens(`${fp.palaceTitle}落${fp.pillarText}：${fp.paragraphs[0]}`)),
        palaceCards: fourPalaces,
        derivation: [
          '《渊海子平》四柱宫位限运：年柱主1–16岁祖上父母早年，月柱主17–32岁父母同辈事业提纲，日柱主33–48岁自身与夫妻配偶，时柱主49岁后子女门户晚运。',
          ...natalPillars.map(p => `${p.title} ${p.text}（纳音${p.naYin}，旬空${p.xunKong.text}）：天干${p.tenGod}，地支藏${p.hiddenStems.map(h => `${h.gan}[${h.role}·${h.tenGod}]`).join('、')}，日主长生「${p.dayLifeStage}」，自坐「${p.selfLifeStage}」。`)
        ]
      },
      buildSec04(natalRelations, transit.dynamicRelations),
      buildSec05(selectedDaYun, selectedLiuNian, selectedLiuYue, selectedLiuRi, transit)
    ];

    const chartResult = {
      meta: {
        engine: 'Orthodox Ziping Bazi Engine v2.0',
        gender,
        zodiac,
        currentAge,
        solarInput: calInfo.inputSolar,
        effectiveSolar: calInfo.effectiveSolar,
        lunarLabel: calInfo.lunar.label,
        useTrueSolar,
        longitude,
        trueSolarOffset: trueSolarInfo,
        lateZiMode,
        liChunTime: calInfo.liChunTime,
        curJie: { name: calInfo.curJie.name, time: calInfo.curJie.str, timeCN: formatDateTimeCN(calInfo.curJie.dt) },
        nextJie: { name: calInfo.nextJie.name, time: calInfo.nextJie.str, timeCN: formatDateTimeCN(calInfo.nextJie.dt) },
        dayXunKong: dayPillar.xunKong.text,
        yearXunKong: yearPillar.xunKong.text,
        monthCommander,
        taiYuan,
        mingGong,
        shenGong,
        dayMasterTheme,
        _shenShaCtx: shenShaCtx
      },
      pillars: natalPillars,
      stemRoots,
      stemPowerSummary,
      fourPalaces,
      natalRelations,
      strengthInfo,
      pattern,
      qiongtong,
      favorableInfo,
      luck,
      selectedDaYunIdx,
      selectedDaYun,
      liuNianList,
      selectedLiuNian,
      liuYueList,
      selectedLiuYue,
      liuRiList,
      selectedLiuRi,
      transit,
      overallSummary,
      sections
    };
    chartResult.sections.push(buildShenShaSection(chartResult));
    return chartResult;
  }

  // 根据已有盘面切换大运 / 流年 / 流月 / 流日（实时重算右侧四级应期、冲合动态与神煞专章）
  function switchTransit(chart, daYunIdx, liuNianYear, liuYueIndex, liuRiDate) {
    const idx = Math.max(0, Math.min(chart.luck.daYunList.length - 1, Number(daYunIdx) || 0));
    const daYun = chart.luck.daYunList[idx];
    const birthYear = parseInt(chart.meta.effectiveSolar.slice(0, 4), 10);
    const dayGanIdx = chart.pillars[2].ganIdx;
    const yearZhi = chart.pillars[0].zhi;
    const dayZhi = chart.pillars[2].zhi;
    const gender = chart.meta.gender;

    const shenShaCtx = (chart.meta && chart.meta._shenShaCtx) || {
      yearGan: chart.pillars[0].gan,
      monthZhi: chart.pillars[1].zhi,
      yearNaYinWx: chart.pillars[0].naYin.slice(-1),
      natalGans: chart.pillars.map(p => p.gan),
      natalZhis: chart.pillars.map(p => p.zhi),
      dayXunKongBranches: chart.pillars[2].xunKong.branches,
      yearXunKongBranches: chart.pillars[0].xunKong.branches
    };

    const liuNianList = buildLiuNianList(daYun, birthYear, chart.pillars, chart.favorableInfo, dayGanIdx, gender, yearZhi, dayZhi, chart.luck.forward, shenShaCtx);
    const liuNian = liuNianList.find(ln => ln.year === Number(liuNianYear)) || liuNianList[0];
    const liuYueList = buildLiuYueList(liuNian.year, chart.pillars, chart.favorableInfo, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx);
    const liuYue = (liuYueIndex !== null && liuYueIndex !== undefined && liuYueIndex >= 0 && liuYueIndex < 12)
      ? liuYueList[liuYueIndex]
      : null;

    const liuRiList = liuYue
      ? buildLiuRiList(liuYue, chart.pillars, liuNian, chart.favorableInfo, dayGanIdx, gender, yearZhi, dayZhi, shenShaCtx)
      : [];
    const liuRi = (liuRiDate && liuRiList.length)
      ? (liuRiList.find(d => d.date === liuRiDate) || null)
      : null;

    const transit = buildTransitAnalysis(
      chart.pillars, daYun, liuNian, liuYue,
      chart.strengthInfo, chart.favorableInfo, chart.qiongtong,
      chart.stemRoots, chart.pattern, liuYueList, liuRiList, liuRi
    );

    const nextChart = {
      ...chart,
      selectedDaYunIdx: idx,
      selectedDaYun: daYun,
      liuNianList,
      selectedLiuNian: liuNian,
      liuYueList,
      selectedLiuYue: liuYue,
      liuRiList,
      selectedLiuRi: liuRi,
      transit
    };
    const sec06 = buildShenShaSection(nextChart);

    // 同步更新 sec-04（岁运引动冲合）、sec-05（岁运四级关系）与 sec-06（神煞解读）
    const briefParts = [`${daYun.text}运`, `${liuNian.text}年`];
    if (liuYue) briefParts.push(`${liuYue.text}月`);
    if (liuRi) briefParts.push(`${liuRi.text}日`);

    const updatedSections = chart.sections.map(sec => {
      if (sec.id === 'sec-04') {
        const dynRels = transit.dynamicRelations;
        const combinedRels = [...chart.natalRelations, ...dynRels.slice(0, 6)];
        return {
          ...sec,
          brief: ensureZeroParens(chart.natalRelations.length ? `原局 ${chart.natalRelations.length} 组${dynRels.length ? ' · 岁运 ' + dynRels.length + ' 组' : ''}` : (dynRels.length ? `岁运引动 ${dynRels.length} 组` : '原局静稳')),
          transitRelationCards: dynRels.slice(0, 6),
          derivation: combinedRels.length > 0
            ? combinedRels.map(r => `[${r.category}] ${r.name}（${r.labels.join('+')}）：${r.detail}`)
            : ['原局四柱与当前岁运均无显著冲刑关系。']
        };
      }
      if (sec.id === 'sec-05') {
        return {
          ...sec,
          brief: ensureZeroParens(briefParts.join(' · ')),
          paragraphs: [
            ensureZeroParens(`依正统节气起运法，你的大运按${chart.luck.direction}推进，于公历${chart.luck.startLuckDate}正式交运。看岁运必须严分四级时间权重：大运定十年赛道气候，流年定当年大事开关，流月定事件落在哪月点火，流日只管当天顺逆与落槌择时，绝不能把小流日当成大灾大福。`),
            ...transit.paragraphs
          ],
          bullets: [
            ensureZeroParens(`起运节点：${chart.luck.startAgeText}，首运自${chart.luck.startLuckYear}年启动`),
            ensureZeroParens(`当前联动：${daYun.text}大运配${liuNian.year}年${liuNian.text}流年${liuYue ? '、' + liuYue.jieName + liuYue.text + '月' : ''}${liuRi ? '与' + liuRi.monthDay + liuRi.text + '日' : ''}`)
          ],
          transitLevels: transit.levels,
          derivation: [
            sec.derivation[0],
            ...transit.derivation
          ]
        };
      }
      if (sec.id === 'sec-06') return sec06;
      return sec;
    });

    nextChart.sections = updatedSections;
    return nextChart;
  }

  function drilldownPillar(chart, pillarKey) {
    let target = chart.pillars.find(p => p.key === pillarKey);
    if (!target && chart.selectedDaYun && chart.selectedDaYun.key === pillarKey) target = chart.selectedDaYun;
    if (!target && chart.selectedLiuNian && chart.selectedLiuNian.key === pillarKey) target = chart.selectedLiuNian;
    if (!target && chart.selectedLiuYue && chart.selectedLiuYue.key === pillarKey) target = chart.selectedLiuYue;
    if (!target && chart.selectedLiuRi && chart.selectedLiuRi.key === pillarKey) target = chart.selectedLiuRi;
    if (!target) {
      if (pillarKey === 'dayun') target = chart.selectedDaYun;
      else if (pillarKey === 'liunian') target = chart.selectedLiuNian;
      else if (pillarKey === 'liuyue') target = chart.selectedLiuYue;
      else if (pillarKey === 'liuri') target = chart.selectedLiuRi;
    }
    if (!target) throw new Error(`未找到指定柱位：${pillarKey}`);
    return buildPillarDrilldown(target, {
      natalPillars: chart.pillars,
      stemRoots: chart.stemRoots,
      natalRelations: chart.natalRelations,
      favorableInfo: chart.favorableInfo,
      dayPillar: chart.pillars[2],
      fourPalaces: chart.fourPalaces,
      transit: chart.transit
    });
  }

  function drilldownTenGod(chart, tenGodName) {
    return buildTenGodDrilldown(tenGodName, chart.pillars, chart.pattern, chart.favorableInfo, chart.stemRoots);
  }

  function drilldownShenSha(chart, shenShaName, pillarKey) {
    return buildShenShaDrilldown(chart, shenShaName, pillarKey);
  }

  function drilldownLifeStage(chart, stageName, pillarKey) {
    return buildLifeStageDrilldown(chart, stageName, pillarKey);
  }

  function drilldownRelation(chart, relIndex) {
    return buildRelationDrilldown(chart, relIndex);
  }

  function drilldownOverview(chart, kind) {
    return buildOverviewDrilldown(chart, kind);
  }

  // 5 个零隐私古典教学格局名盘（纯中性教学日期，绝不含任何真人档案）
  const PRESET_CASES = [
    {
      id: 'preset-jianlu',
      title: '建禄用官',
      tag: '建禄格 · 透官立用',
      solar: '1984-02-20',
      hour: '未',
      gender: '男',
      note: '甲木生寅月立建禄格，月干丙火暖木，时干辛金正官透出立用，直观演示建禄用官的成格之道。'
    },
    {
      id: 'preset-shishen-zhisha',
      title: '食神制杀',
      tag: '七杀格 · 食神制杀',
      solar: '1984-01-20',
      hour: '寅',
      gender: '男',
      note: '癸水生丑月七杀当令，月干乙木食神透干制杀，演示压力化为担当与专业威望的经典结构。'
    },
    {
      id: 'preset-guanyin',
      title: '官印相生',
      tag: '正官格 · 财官印全',
      solar: '1984-02-05',
      hour: '寅',
      gender: '女',
      note: '己土生寅月正官透干，月时丙火正印护官暖土，演示正统官印相生与初春寒土得阳的协同取象。'
    },
    {
      id: 'preset-shangguan-peiyin',
      title: '伤官配印',
      tag: '伤官格 · 伤官佩印',
      solar: '1984-01-17',
      hour: '寅',
      gender: '男',
      note: '庚金生丑月透癸水成伤官格，时干戊土印星收束锋芒，演示才华配沉稳框架的经典配伍。'
    },
    {
      id: 'preset-hanmu-xiangyang',
      title: '冬木丙火',
      tag: '穷通调候 · 丙火解冻',
      solar: '1984-01-11',
      hour: '寅',
      gender: '女',
      note: '甲木生季冬丑月冻土，时柱丙寅高照破冰回春，直观体会《穷通宝鉴》寒暖调候的核心要义。'
    }
  ];

  return {
    STEMS,
    BRANCHES,
    STEM_WX,
    BRANCH_WX,
    WX_LIST,
    ZODIAC_LIST,
    TENGOD_SHORT,
    WX_THEMES,
    SI_LING_TABLE,
    HIDDEN_STEMS,
    LIFE_STAGES,
    SHICHEN_LIST,
    QIONGTONG_120,
    SHENSHA_DICT,
    SHENSHA_NAMES,
    LIFE_STAGE_DICT,
    PRESET_CASES,
    getSolarTermsForYear,
    getLunarDate,
    getTenGod,
    getTenGodByChar,
    getLifeStage,
    getNaYin,
    getXunKong,
    getCoreShenSha,
    getClassicShenSha,
    explainShenShaBasis,
    calcMonthCommander,
    calcTaiYuan,
    calcMingGong,
    calcShenGong,
    calcXiaoYun,
    calcTrueSolarOffsetMinutes,
    getLiuRiList,
    paipan,
    switchTransit,
    drilldownPillar,
    drilldownTenGod,
    drilldownShenSha,
    drilldownLifeStage,
    drilldownRelation,
    drilldownOverview,
    ensureZeroParens
  };
});
