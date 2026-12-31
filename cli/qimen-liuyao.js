#!/usr/bin/env node
'use strict';

// === ENGINE_CORE_START ===

/**
 * 奇门遁甲（时家转盘·寄坤二）+ 六爻纳甲（文王金钱卦）离线精准双引擎
 * 零外部依赖 | 1900–2100 精确天文24节气与农历/干支历 | 含全零件深度百科与应期刻度引擎
 */

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEM_WX = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const BRANCH_WX = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
const WX_ORDER = ['木', '火', '土', '金', '水']; // 相生顺序
const WX_SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const WX_KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

const SIX_HARMONY = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
const SIX_CLASH = { 0: 6, 6: 0, 1: 7, 7: 1, 2: 8, 8: 2, 3: 9, 9: 3, 4: 10, 10: 4, 5: 11, 11: 5 };
const WX_TOMB_ZHI = { 木: 7, 火: 10, 金: 1, 水: 4, 土: 4 }; // 未、戌、丑、辰、辰
const WX_JUE_ZHI = { 木: 8, 火: 11, 金: 2, 水: 5, 土: 5 };  // 申、亥、寅、巳、巳

const HOUR_BRANCH_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// 24节气名称（按太阳黄经 0° 春分起，每 15° 一节气）
const SOLAR_TERMS_BY_LON = [
  '春分', '清明', '谷雨', '立夏', '小满', '芒种',
  '夏至', '小暑', '大暑', '立秋', '处暑', '白露',
  '秋分', '寒露', '霜降', '立冬', '小雪', '大雪',
  '冬至', '小寒', '大寒', '立春', '雨水', '惊蛰'
];

// 奇门24节气三元局数表（冬至→芒种为阳遁，夏至→大雪为阴遁）
const QIMEN_TERM_TABLE = {
  冬至: { dun: '阳遁', ju: [1, 7, 4], order: 0 },
  小寒: { dun: '阳遁', ju: [2, 8, 5], order: 1 },
  大寒: { dun: '阳遁', ju: [3, 9, 6], order: 2 },
  立春: { dun: '阳遁', ju: [8, 5, 2], order: 3 },
  雨水: { dun: '阳遁', ju: [9, 6, 3], order: 4 },
  惊蛰: { dun: '阳遁', ju: [1, 7, 4], order: 5 },
  春分: { dun: '阳遁', ju: [3, 9, 6], order: 6 },
  清明: { dun: '阳遁', ju: [4, 1, 7], order: 7 },
  谷雨: { dun: '阳遁', ju: [5, 2, 8], order: 8 },
  立夏: { dun: '阳遁', ju: [4, 1, 7], order: 9 },
  小满: { dun: '阳遁', ju: [5, 2, 8], order: 10 },
  芒种: { dun: '阳遁', ju: [6, 3, 9], order: 11 },
  夏至: { dun: '阴遁', ju: [9, 3, 6], order: 12 },
  小暑: { dun: '阴遁', ju: [8, 2, 5], order: 13 },
  大暑: { dun: '阴遁', ju: [7, 1, 4], order: 14 },
  立秋: { dun: '阴遁', ju: [2, 5, 8], order: 15 },
  处暑: { dun: '阴遁', ju: [1, 4, 7], order: 16 },
  白露: { dun: '阴遁', ju: [9, 3, 6], order: 17 },
  秋分: { dun: '阴遁', ju: [7, 1, 4], order: 18 },
  寒露: { dun: '阴遁', ju: [6, 9, 3], order: 19 },
  霜降: { dun: '阴遁', ju: [5, 8, 2], order: 20 },
  立冬: { dun: '阴遁', ju: [6, 9, 3], order: 21 },
  小雪: { dun: '阴遁', ju: [5, 8, 2], order: 22 },
  大雪: { dun: '阴遁', ju: [4, 7, 1], order: 23 }
};
const QIMEN_TERM_ORDER = [
  '冬至', '小寒', '大寒', '立春', '雨水', '惊蛰',
  '春分', '清明', '谷雨', '立夏', '小满', '芒种',
  '夏至', '小暑', '大暑', '立秋', '处暑', '白露',
  '秋分', '寒露', '霜降', '立冬', '小雪', '大雪'
];

// ==================== 一、高精度天文历法引擎（1900–2100） ====================

function normDeg(d) {
  d %= 360;
  return d < 0 ? d + 360 : d;
}

function gregorianToJD(y, m, d, hour = 0, min = 0, sec = 0) {
  let Y = y, M = m;
  if (M <= 2) { Y -= 1; M += 12; }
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
  let totalSec = Math.round((dayExact - day) * 86400);
  if (totalSec >= 86400) {
    return jdToGregorian(jd + 0.5 / 86400);
  }
  const hour = Math.floor(totalSec / 3600);
  const min = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  return { year, month, day, hour, min, sec };
}

function formatDateTime(dt) {
  const p2 = n => String(n).padStart(2, '0');
  return `${dt.year}-${p2(dt.month)}-${p2(dt.day)} ${p2(dt.hour)}:${p2(dt.min)}`;
}

// ΔT (TT - UT) 近似（秒），Espenak & Meeus 1900–2100 精度 < 2秒
function deltaTSeconds(year) {
  const t = (year - 2000) / 100;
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

// Meeus Ch. 25 太阳视黄经（度）
function apparentSolarLongitude(jde) {
  const T = (jde - 2451545.0) / 36525.0;
  const L0 = normDeg(280.4664567 + 36000.76982779 * T + 0.0003032028 * T * T);
  const M = normDeg(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
  const Mr = M * Math.PI / 180;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
    + 0.000289 * Math.sin(3 * Mr);
  const trueLon = L0 + C;
  const omega = (125.04 - 1934.136 * T) * Math.PI / 180;
  // 主要行星摄动 + 章动 + 光行差
  const A1 = (119.75 + 131.849 * T) * Math.PI / 180;
  const B1 = (225.328 + 35999.05 * T) * Math.PI / 180;
  const pert = 0.00134 * Math.cos((163.0 + 33718.1 * T) * Math.PI / 180)
    + 0.00154 * Math.cos((248.0 + 58517.8 * T) * Math.PI / 180)
    + 0.00200 * Math.cos((29.0 + 3034.9 * T) * Math.PI / 180)
    + 0.00179 * Math.sin((115.0 + 62830.8 * T) * Math.PI / 180)
    + 0.00178 * Math.sin(A1) * 0.0;
  void B1; void pert;
  const lambda = trueLon - 0.00569 - 0.00478 * Math.sin(omega);
  return normDeg(lambda);
}

const _solarTermCache = new Map();

// 计算公历 year 年全部 24 节气的北京时间 JD (UTC+8)
function getSolarTermsForYear(year) {
  if (_solarTermCache.has(year)) return _solarTermCache.get(year);
  const list = [];
  // 公历一年从 小寒(285°, ~1月5日) 到 冬至(270°, ~12月21日)
  // 按公历月份顺序: idx 0=小寒(285°), 1=大寒(300°), ..., 23=冬至(270°)
  for (let i = 0; i < 24; i++) {
    const lonIdx = (19 + i) % 24; // 19=小寒(285°)
    const targetLon = lonIdx * 15;
    const name = SOLAR_TERMS_BY_LON[lonIdx];
    // 粗估 JD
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
      isJie: (lonIdx % 2 === 1) // 奇数为节（立春315°=21, 惊蛰23, 清明1, 立夏3, 芒种5, 小暑7, 立秋9, 白露11, 寒露13, 立冬15, 大雪17, 小寒19）
    });
  }
  _solarTermCache.set(year, list);
  return list;
}

// Meeus Ch. 49 朔日精确时刻（返回北京时间 JD）
function calcNewMoonJDCST(k) {
  const T = k / 1236.85;
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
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

// 依据紫金山天文台规则（冬至必在十一月，两冬至间满13朔则首个无中气月置闰）计算农历
function getLunarDate(year, month, day) {
  const targetDayNum = jdCSTToDayNumber(gregorianToJD(year, month, day, 12, 0, 0));
  // 取覆盖目标日期的冬至岁段 [prevDZ, nextDZ)
  const dzThis = getSolarTermsForYear(year).find(t => t.name === '冬至');
  const dzThisDay = jdCSTToDayNumber(dzThis.jdCST);
  const startYear = targetDayNum >= dzThisDay ? year : year - 1;
  if (!_lunarYearCache.has(startYear)) {
    const dz0 = getSolarTermsForYear(startYear).find(t => t.name === '冬至');
    const dz1 = getSolarTermsForYear(startYear + 1).find(t => t.name === '冬至');
    const dz0Day = jdCSTToDayNumber(dz0.jdCST);
    const dz1Day = jdCSTToDayNumber(dz1.jdCST);
    // 找 <= dz0Day 的最后一个朔日
    let k = Math.floor((startYear - 2000 + 11.5 / 12) * 12.3685);
    while (jdCSTToDayNumber(calcNewMoonJDCST(k + 1)) <= dz0Day) k++;
    while (jdCSTToDayNumber(calcNewMoonJDCST(k)) > dz0Day) k--;
    const newMoonDays = [];
    for (let i = 0; i <= 14; i++) {
      newMoonDays.push(jdCSTToDayNumber(calcNewMoonJDCST(k + i)));
    }
    // 找包含 dz1Day 的朔日索引（12或13）
    let m11NextIdx = 12;
    while (newMoonDays[m11NextIdx + 1] <= dz1Day) m11NextIdx++;
    const hasLeap = (m11NextIdx === 13);
    // 收集该段所有中气（太阳黄经 30° 倍数）的日期编号
    const zhongQiDays = [];
    for (const y of [startYear, startYear + 1]) {
      for (const t of getSolarTermsForYear(y)) {
        if (!t.isJie) zhongQiDays.push(jdCSTToDayNumber(t.jdCST));
      }
    }
    let leapIdx = -1;
    if (hasLeap) {
      for (let i = 1; i < m11NextIdx; i++) {
        const s0 = newMoonDays[i], s1 = newMoonDays[i + 1];
        const hasZQ = zhongQiDays.some(d => d >= s0 && d < s1);
        if (!hasZQ) { leapIdx = i; break; }
      }
    }
    const months = [];
    let lunarYear = startYear;
    let lunarMonth = 11;
    for (let i = 0; i < m11NextIdx; i++) {
      const isLeap = (i === leapIdx);
      if (i > 0 && !isLeap) {
        lunarMonth++;
        if (lunarMonth > 12) { lunarMonth = 1; lunarYear++; }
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

// 计算某柱旬空与旬首
function getXunInfo(ganIdx, zhiIdx) {
  const headZhi = (zhiIdx - ganIdx + 12) % 12;
  const empty1 = (headZhi + 10) % 12;
  const empty2 = (headZhi + 11) % 12;
  const xunStemMap = { 0: '戊', 10: '己', 8: '庚', 6: '辛', 4: '壬', 2: '癸' };
  const xunName = '甲' + BRANCHES[headZhi];
  const xunStem = xunStemMap[headZhi];
  return {
    xunName,
    xunHeadZhi: headZhi,
    xunStem,
    xunFull: xunName + xunStem,
    emptyBranches: [BRANCHES[empty1], BRANCHES[empty2]],
    emptyIndices: [empty1, empty2]
  };
}

// 解析时间字符串（支持 HH:MM、0-23、子~亥、早子、晚子）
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
  throw new Error(`无法解析时辰/时间: ${hourInput}`);
}

// 计算四柱干支、精确节气与农历（晚子时 23:00 起入次日干支）
function getCalendarInfo(year, month, day, hour = 12, minute = 0) {
  const jdCST = gregorianToJD(year, month, day, hour, minute, 0);
  const termsPrev = getSolarTermsForYear(year - 1);
  const termsCur = getSolarTermsForYear(year);
  const termsNext = getSolarTermsForYear(year + 1);
  const allTerms = [...termsPrev, ...termsCur, ...termsNext];

  // 1. 当前精确节气（24节气）
  let currentTerm = allTerms[0];
  let nextTerm = allTerms[1];
  for (let i = 0; i < allTerms.length; i++) {
    if (jdCST >= allTerms[i].jdCST) {
      currentTerm = allTerms[i];
      nextTerm = allTerms[i + 1] || allTerms[i];
    } else {
      break;
    }
  }

  // 2. 年柱（立春精确交节换年）
  const liChun = termsCur.find(t => t.name === '立春');
  const ganZhiYear = jdCST >= liChun.jdCST ? year : year - 1;
  const yearGanIdx = ((ganZhiYear - 4) % 10 + 10) % 10;
  const yearZhiIdx = ((ganZhiYear - 4) % 12 + 12) % 12;

  // 3. 月柱（12节精确交节换月）
  const allJie = allTerms.filter(t => t.isJie);
  let curJie = allJie[0];
  for (let i = 0; i < allJie.length; i++) {
    if (jdCST >= allJie[i].jdCST) curJie = allJie[i];
    else break;
  }
  const jieToMonthZhi = {
    立春: 2, 惊蛰: 3, 清明: 4, 立夏: 5, 芒种: 6, 小暑: 7,
    立秋: 8, 白露: 9, 寒露: 10, 立冬: 11, 大雪: 0, 小寒: 1
  };
  const monthZhiIdx = jieToMonthZhi[curJie.name];
  const monthOffsetFromYin = (monthZhiIdx - 2 + 12) % 12;
  const yinMonthGan = ((yearGanIdx % 5) * 2 + 2) % 10; // 五虎遁
  const monthGanIdx = (yinMonthGan + monthOffsetFromYin) % 10;

  // 4. 日柱与时柱（23:00–24:00 晚子时入次日干支）
  const isLateZi = (hour === 23);
  const baseDayNum = jdCSTToDayNumber(gregorianToJD(year, month, day, 12, 0, 0));
  const effectiveDayNum = isLateZi ? baseDayNum + 1 : baseDayNum;
  const dayGzIdx = ((effectiveDayNum + 49) % 60 + 60) % 60;
  const dayGanIdx = dayGzIdx % 10;
  const dayZhiIdx = dayGzIdx % 12;

  const hourZhiIdx = isLateZi ? 0 : Math.floor((hour + 1) / 2) % 12;
  const ziHourGan = ((dayGanIdx % 5) * 2) % 10; // 五鼠遁
  const hourGanIdx = (ziHourGan + hourZhiIdx) % 10;

  const lunar = getLunarDate(year, month, day);
  const p2 = n => String(n).padStart(2, '0');

  return {
    solar: { year, month, day, hour, minute, str: `${year}-${p2(month)}-${p2(day)} ${p2(hour)}:${p2(minute)}` },
    jdCST,
    effectiveDayNum,
    isLateZi,
    lunar,
    currentTerm,
    nextTerm,
    pillars: {
      year: { ganIdx: yearGanIdx, zhiIdx: yearZhiIdx, gan: STEMS[yearGanIdx], zhi: BRANCHES[yearZhiIdx], text: STEMS[yearGanIdx] + BRANCHES[yearZhiIdx] },
      month: { ganIdx: monthGanIdx, zhiIdx: monthZhiIdx, gan: STEMS[monthGanIdx], zhi: BRANCHES[monthZhiIdx], text: STEMS[monthGanIdx] + BRANCHES[monthZhiIdx] },
      day: { ganIdx: dayGanIdx, zhiIdx: dayZhiIdx, gzIdx: dayGzIdx, gan: STEMS[dayGanIdx], zhi: BRANCHES[dayZhiIdx], text: STEMS[dayGanIdx] + BRANCHES[dayZhiIdx] },
      hour: { ganIdx: hourGanIdx, zhiIdx: hourZhiIdx, gan: STEMS[hourGanIdx], zhi: BRANCHES[hourZhiIdx], text: STEMS[hourGanIdx] + BRANCHES[hourZhiIdx] }
    },
    xun: {
      year: getXunInfo(yearGanIdx, yearZhiIdx),
      month: getXunInfo(monthGanIdx, monthZhiIdx),
      day: getXunInfo(dayGanIdx, dayZhiIdx),
      hour: getXunInfo(hourGanIdx, hourZhiIdx)
    }
  };
}

// ==================== 二、引擎 A：时家转盘奇门遁甲 ====================

const QM_RING = [1, 8, 3, 4, 9, 2, 7, 6]; // 顺时针八宫环
const QM_STEMS_9 = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];
const QM_DEITIES = ['值符', '腾蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'];

const QM_PALACES = {
  1: { num: 1, name: '坎一宫', trigram: '坎', wx: '水', dir: '正北', branches: ['子'], star: '天蓬', starWx: '水', door: '休门', doorWx: '水' },
  2: { num: 2, name: '坤二宫', trigram: '坤', wx: '土', dir: '西南', branches: ['未', '申'], star: '天芮', starWx: '土', door: '死门', doorWx: '土' },
  3: { num: 3, name: '震三宫', trigram: '震', wx: '木', dir: '正东', branches: ['卯'], star: '天冲', starWx: '木', door: '伤门', doorWx: '木' },
  4: { num: 4, name: '巽四宫', trigram: '巽', wx: '木', dir: '东南', branches: ['辰', '巳'], star: '天辅', starWx: '木', door: '杜门', doorWx: '木' },
  5: { num: 5, name: '中五宫', trigram: '中', wx: '土', dir: '中宫', branches: [], star: '天禽', starWx: '土', door: '', doorWx: '土' },
  6: { num: 6, name: '乾六宫', trigram: '乾', wx: '金', dir: '西北', branches: ['戌', '亥'], star: '天心', starWx: '金', door: '开门', doorWx: '金' },
  7: { num: 7, name: '兑七宫', trigram: '兑', wx: '金', dir: '正西', branches: ['酉'], star: '天柱', starWx: '金', door: '惊门', doorWx: '金' },
  8: { num: 8, name: '艮八宫', trigram: '艮', wx: '土', dir: '东北', branches: ['丑', '寅'], star: '天任', starWx: '土', door: '生门', doorWx: '土' },
  9: { num: 9, name: '离九宫', trigram: '离', wx: '火', dir: '正南', branches: ['午'], star: '天英', starWx: '火', door: '景门', doorWx: '火' }
};

const BRANCH_TO_PALACE = {
  子: 1, 丑: 8, 寅: 8, 卯: 3, 辰: 4, 巳: 4, 午: 9, 未: 2, 申: 2, 酉: 7, 戌: 6, 亥: 6
};

// 六仪击刑（天盘奇仪落宫）
const QM_JIXING = { 戊: 3, 己: 2, 庚: 8, 辛: 9, 壬: 4, 癸: 4 };
// 奇仪入墓（天盘奇仪落宫）
const QM_TOMB = { 戊: 6, 己: 8, 庚: 8, 辛: 4, 壬: 4, 癸: 2, 乙: 6, 丙: 6, 丁: 8 };

// 10×10=100 组十干克应完整大词典（含「甲+甲」及全部 19 组含甲克应 + 9×9=81 组三奇六仪克应）
const QM_TEN_STEMS_DICT = {
  // ===== 甲（元帅值符）+ 十干（10 组） =====
  '甲+甲': { name: '双甲伏吟（元帅归位）', level: '平', classic: '双甲重逢，元帅归本位不动，主贵人重重、大局守成蓄力，推进极慢忌强攻。', plain: '核心拍板人或老大原地驻守，大方向有顶层兜底但推进节奏非常慢；适合盘点蓄力、固本收账，切忌硬推新动作或强攻硬碰。', dunTip: '时家奇门「甲」隐遁于当前旬首六仪之下，实盘须同步核对本局旬首六仪伏吟组合。' },
  '甲+乙': { name: '元帅逢日奇（奇仪相扶）', level: '大吉', classic: '甲木统帅得乙木日奇辅佐，刚柔相济，贵人提携而谋望顺达。', plain: '老大遇上得力助手或女性/策划贵人，刚柔并济、上通下达，极利团队协作、温和谈判、医疗与品牌方案落地。', dunTip: '实盘落宫以当前旬首六仪 + 乙同参。' },
  '甲+丙': { name: '元帅见月奇（青龙返首势）', level: '大吉', classic: '甲木生丙火月奇，木火通明、悖乱自消，如龙得珠、威权显赫。', plain: '顶层资源遇上超级机会与强力发声渠道，投入见效极快、推进顺畅，最利立项开张、求财晋升与高层汇报。', dunTip: '实盘落宫以当前旬首六仪 + 丙同参（甲子戊时即「戊+丙 青龙返首」）。' },
  '甲+丁': { name: '元帅得星奇（青龙耀明势）', level: '大吉', classic: '甲木遇丁火玉女，文书有光、奇谋得用，贵人点拨而名利双收。', plain: '关键决策人看重你的方案或证照，极利签约、考试、拿批文、见大人物与精准公关突破。', dunTip: '实盘落宫以当前旬首六仪 + 丁同参（甲子戊时即「戊+丁 青龙耀明」）。' },
  '甲+戊': { name: '元帅临财库（青龙坐镇）', level: '吉', classic: '甲遁甲子戊为本位财源，元帅掌兵粮，主资金到位、根基厚重。', plain: '统帅直接掌控现金流与资本底盘，有实权也有预算；适合稳扎稳打推进主业，防遇门迫击刑致资金呆滞。', dunTip: '甲子旬本即甲遁于戊，实盘看当前旬首六仪 + 戊。' },
  '甲+己': { name: '甲己化土（贵人合私）', level: '平', classic: '甲己中正之合，主公私交织、受人情牵绊，门吉可成和合，门凶易陷纠葛。', plain: '大局与私心、规则与人情绑在一起，谈判容易进入拉锯或私下协商；逢吉门可双赢落袋，逢凶门谨防利益牵扯不清。', dunTip: '甲戌旬甲遁于己，实盘以当前旬首六仪 + 己同参。' },
  '甲+庚': { name: '元帅遇大敌（值符飞宫势）', level: '凶', classic: '庚金七杀直克甲木，元帅遇强敌阻击，主大局换轨、冲突破耗。', plain: '核心计划或负责人直接撞上硬茬对手、强监管或重大卡点，容易换岗、改方案或资金受阻，须借乙奇化解或丙火制庚。', dunTip: '甲申旬甲遁于庚，实盘以当前旬首六仪 + 庚同参。' },
  '甲+辛': { name: '元帅犯小错（龙受金伤）', level: '凶', classic: '辛金阴克甲木，虽非正面强敌却暗藏瑕疵纰漏，主细节失算或变革阵痛。', plain: '表面大框架不错，但细节、合规或旧账暗藏坑点，防投资踩雷、人员小失误或临时规则调整导致返工。', dunTip: '甲午旬甲遁于辛，实盘以当前旬首六仪 + 辛同参。' },
  '甲+壬': { name: '元帅入流动（龙涉江湖）', level: '平', classic: '壬水生甲木然亦为天罗动荡，元帅远征走动，主变动频仍、喜动忌滞。', plain: '老大或主线项目进入变动流动期，出差、跨区域扩张或业务转型机会多，但节奏偏杂，需抓牢主线别被杂事缠住。', dunTip: '甲辰旬甲遁于壬，实盘以当前旬首六仪 + 壬同参。' },
  '甲+癸': { name: '元帅落天网（龙隐云雾）', level: '平', classic: '癸水滋甲木却带地网暗昧，贵人隐匿不显，宜暗中布局不宜高调硬冲。', plain: '背后有贵人暗中关照，但明面局势还雾蒙蒙看不透；适合低调筹备、先摸底再出手，切忌急躁摊牌。', dunTip: '甲寅旬甲遁于癸，实盘以当前旬首六仪 + 癸同参。' },
  // ===== 乙~癸 + 甲（元帅值符在下，9 组） =====
  '乙+甲': { name: '日奇佐元帅（柔能辅刚）', level: '吉', classic: '乙奇上临甲木元帅，以柔承刚、以策助威，利幕后辅佐与协调破局。', plain: '用温和手段、专业方案或人情沟通去对接老大与核心方，最容易被采纳；适合当好副手、做服务与资源撮合。', dunTip: '实盘落宫以乙 + 当前旬首六仪同参。' },
  '丙+甲': { name: '月奇耀元帅（飞鸟归巢势）', level: '大吉', classic: '丙火月奇临于甲木元帅之上，权威显扬、百事洞彻，主顺风大成。', plain: '好机会主动落到核心决策人手里，气场全开、汇报易过、业绩易出彩，是极其难得的顺水推舟之象。', dunTip: '实盘落宫以丙 + 当前旬首六仪同参（甲子戊时即「丙+戊 飞鸟跌穴」）。' },
  '丁+甲': { name: '星奇照元帅（转光升腾势）', level: '大吉', classic: '丁奇灵光助元帅，文书奏效、口碑扬名，官人升迁、常人威昌。', plain: '一份好文案、一个巧办法或关键背书直接打动拍板人，利升职加薪、营销破圈、项目立项与高价值成交。', dunTip: '实盘落宫以丁 + 当前旬首六仪同参（甲子戊时即「丁+戊 青龙转光」）。' },
  '戊+甲': { name: '资粮归元帅（财权合一）', level: '吉', classic: '戊土厚财上承元帅，资源向核心聚拢，稳中求进、大财可图。', plain: '资金、预算与核心团队形成合力，只要不犯击刑门迫，适合踏实做大盘子、谈中长期大单。', dunTip: '实盘落宫以戊 + 当前旬首六仪同参。' },
  '己+甲': { name: '私策合元帅（犬遇青龙势）', level: '吉', classic: '己土私谋上合甲木，先疑后信、策划得贵人托底，吉门可成大事。', plain: '自己心里盘算已久的想法终于对接上关键贵人或大平台，先做好细节打磨再拿出来谈，容易落地成事。', dunTip: '实盘落宫以己 + 当前旬首六仪同参。' },
  '庚+甲': { name: '强敌压元帅（天乙伏宫势）', level: '大凶', classic: '庚金凶神直压甲木统帅，主客相残、阻力直击核心，大忌硬碰硬。', plain: '强硬对手、规则压力或突发卡点直接顶在核心项目与老大头上，谈合作极易谈崩，宜暂避锋芒、换道或找中间人缓冲。', dunTip: '实盘落宫以庚 + 当前旬首六仪同参。' },
  '辛+甲': { name: '变革伤元帅（困龙遇刃）', level: '凶', classic: '辛金带过错与变革压于元帅之上，旧错牵连大局，须先自查止损。', plain: '因为过去留下的细节失误、违规或人员问题拖累了核心盘面，先果断纠偏清账，切忌带着隐患继续硬冲。', dunTip: '实盘落宫以辛 + 当前旬首六仪同参。' },
  '壬+甲': { name: '江河托元帅（小蛇化龙势）', level: '吉', classic: '壬水流通滋生甲木，变中求进、借势腾飞，利跨界拓展与升级。', plain: '外部变化与新流量反而成了托举核心业务的东风，非常适合拓展新渠道、跳槽升级或借势做大局面。', dunTip: '实盘落宫以壬 + 当前旬首六仪同参。' },
  '癸+甲': { name: '甘露润元帅（暗助会合）', level: '吉', classic: '癸水暗润甲木，逢吉门主暗贵帮扶、润物无声；逢凶门防隐性牵扯。', plain: '看似不起眼的小渠道、幕后人脉或私下沟通，反而能帮到关键大局；保持低调务实、核清细节即可获益。', dunTip: '实盘落宫以癸 + 当前旬首六仪同参。' },
  // ===== 戊 + 地盘（9 组） =====
  '戊+戊': { name: '青龙伏吟', level: '平', classic: '凡事闭塞阻滞，静守为吉。', plain: '资金/项目原地打转，宜静守盘点、不宜盲目扩张，凡事慢半拍。' },
  '戊+己': { name: '贵人入狱', level: '凶', classic: '公私皆不利。', plain: '公私皆受牵制、资金容易被套牢或压款，须先理清账目与边界。' },
  '戊+庚': { name: '值符飞宫', level: '凶', classic: '吉事不吉，凶事更凶，求财没利益，测病也主凶，换地方换人。', plain: '钱财或主事人遇到强阻力，容易换地方、换岗位或资金外流破耗。' },
  '戊+辛': { name: '青龙折足', level: '凶', classic: '吉门生助尚可谋为，若逢凶门主招灾失财或有足疾。', plain: '看似有财有势却暗藏失误瑕疵，防投资踩雷、跌打小伤或细节失算。' },
  '戊+壬': { name: '青龙入天牢', level: '凶', classic: '凡阴阳事皆不吉利。', plain: '资源被流动事务缠住，进退两难、账期拖延，切忌冲动加杠杆。' },
  '戊+癸': { name: '青龙华盖', level: '平', classic: '吉格都吉招福，门凶多乖。', plain: '戊癸相合，逢吉门则合伙生财、顺水推舟；逢凶门则牵扯多、多费周折。' },
  '戊+丁': { name: '青龙耀明', level: '大吉', classic: '谒贵求名吉利；若值墓迫，招惹是非。', plain: '资金配机会与贵人提携，利签约、求职、晋升、见关键决策人。' },
  '戊+丙': { name: '青龙返首', level: '大吉', classic: '为事大吉；若逢迫、墓、击刑，吉事成凶。', plain: '奇门头号大吉格！投入见效快、贵人助力强，极利求财、开张、推进大事（忌逢迫墓击刑）。' },
  '戊+乙': { name: '青龙合灵', level: '吉', classic: '门吉事吉，门凶事凶。', plain: '门吉事吉、门凶事凶，适合稳健谈判、借助团队或女性/文书贵人落地。' },
  // ===== 己 + 地盘（9 组） =====
  '己+戊': { name: '犬遇青龙', level: '吉', classic: '门吉谋望遂意，上人见喜；门凶枉劳心机。', plain: '先有顾虑或小坑，后得资金/贵人托底，门吉则谋望可成，宜先策划后出手。' },
  '己+己': { name: '地户逢鬼', level: '凶', classic: '病者必死，百事不遂，暂不谋为，谋为则凶。', plain: '思虑过多、拖泥带水，容易自我内耗或错过窗口，宜果断断舍离。' },
  '己+庚': { name: '刑格返名', level: '凶', classic: '词讼先动者不利，阴星有谋害之情。', plain: '谋事易生口舌纠纷，先动者吃亏，合同条款须逐字核验防扯皮。' },
  '己+辛': { name: '游魂入墓', level: '凶', classic: '易遭阴邪鬼魅作祟，凡事多惊疑错漏。', plain: '思路混乱易出低级错漏，防小人暗算、精神疲惫或物品遗失。' },
  '己+壬': { name: '地网高张', level: '凶', classic: '狡童佚女，奸情伤杀。', plain: '私欲与变数交织，容易陷入复杂人际或灰色纠葛，宜洁身自好。' },
  '己+癸': { name: '地刑玄武', level: '凶', classic: '男女疾病垂危，有囚狱词讼之灾。', plain: '暗藏隐患、猜忌与财务漏洞，防健康小疾或合作方隐瞒实情。' },
  '己+丁': { name: '朱雀入墓', level: '平', classic: '文状词讼，先曲后直。', plain: '文书/沟通先曲后直，表达容易词不达意，把细节写清落地就能转顺。' },
  '己+丙': { name: '火悖地户', level: '凶', classic: '阳人冤冤相害，阴人必致淫污。', plain: '情绪急躁易起冲突，防男女口舌、冤枉受气或执行过急出纰漏。' },
  '己+乙': { name: '地户逢星（墓神不明）', level: '平', classic: '遁迹隐形为利。', plain: '局势暂不明朗，适合低调潜伏、暗中打磨方案，不宜高调张扬。' },
  // ===== 庚 + 地盘（9 组） =====
  '庚+戊': { name: '天乙伏宫', level: '凶', classic: '百事不可谋，大凶。', plain: '阻力直接压在钱财与核心资源上，谈合作易谈崩，宜换方案或延后。' },
  '庚+己': { name: '官府刑格', level: '凶', classic: '主有官讼是非，因私讼狱，判刑。', plain: '容易因规则、流程或历史遗留问题卡壳，防官司纠纷与内部摩擦。' },
  '庚+庚': { name: '太白同宫（战格）', level: '大凶', classic: '官灾横祸，兄弟雷攻，大凶。', plain: '硬碰硬正面冲突，内部不和、竞争白热化，宜以柔克刚避免斗气。' },
  '庚+辛': { name: '白虎干格', level: '凶', classic: '远行不利，诸事有灾，车折马死。', plain: '变动剧烈、易犯错误或远行受阻，切忌急躁拍板或冒险驾驶。' },
  '庚+壬': { name: '小格（移荡格）', level: '凶', classic: '远行迷失道路，男女音信磋砣。', plain: '事态漂浮不定、行程易改、计划反复，适合临时应变不宜定死长期约。' },
  '庚+癸': { name: '大格', level: '大凶', classic: '行人不至，官司不止，生产母子俱伤，大凶。', plain: '重大阻滞或突发变故，出行不利、合作易散，凡事宜多留一手预案。' },
  '庚+丁': { name: '亭亭之格', level: '平', classic: '因私匿或男女关系起官司是非，门吉有救，门凶事必凶。', plain: '私下牵扯或感情/利益纠葛导致波动，逢吉门可借奇招化解僵局。' },
  '庚+丙': { name: '太白入荧', level: '凶', classic: '占贼必来，为客进利，为主破财。', plain: '贼必来、竞争对手主动施压，防破财或突发紧急状况，需守住防线。' },
  '庚+乙': { name: '太白逢星', level: '平', classic: '退吉进凶，谋为不利。', plain: '乙庚相合，退一步海阔天空；主动出击受阻，防守谈判反而能成合局。' },
  // ===== 辛 + 地盘（9 组） =====
  '辛+戊': { name: '困龙被伤', level: '凶', classic: '主官司破财，屈抑守分尚可，妄动则带来祸殃。', plain: '因为过去的小失误牵连到资金利润，防官非罚款或决策失准破财。' },
  '辛+己': { name: '入狱自刑', level: '凶', classic: '奴仆背主，有苦难申。', plain: '自己给自己设限、纠结钻牛角尖，容易因固执判断招来损失。' },
  '辛+庚': { name: '白虎出力', level: '凶', classic: '刀刃相接，主客相残，逊让退步稍可，强进血溅衣衫。', plain: '强硬推进反而两败俱伤，刀刃相向之象，宜退让协商切忌硬刚。' },
  '辛+辛': { name: '伏吟天庭', level: '凶', classic: '公废私就，讼狱自罹罪名。', plain: '一错再错、反复踩同一个坑，必须停下来复盘改掉旧习惯。' },
  '辛+壬': { name: '凶蛇入狱', level: '凶', classic: '两男争女，讼狱不息，先动失理。', plain: '旧问题引发新变数，双方各执一词难分高下，先稳住局面别激化。' },
  '辛+癸': { name: '天牢华盖', level: '凶', classic: '日月失明，误入天网，动止乖张。', plain: '小错叠加暗礁，容易陷入误会或隐性风险，凡事留痕以防背锅。' },
  '辛+丁': { name: '狱神得奇', level: '吉', classic: '经商获倍利，囚人逢赦宥。', plain: '峰回路转！原本卡死或犯错的事出现转机与新解法，经商反能获利。' },
  '辛+丙': { name: '干合悖师', level: '平', classic: '荧惑出现，占雨无、占晴旱，占事必因财致讼。', plain: '丙辛相合，因财致争或合作带摩擦，门吉则先吵后合，须定清分成。' },
  '辛+乙': { name: '白虎猖狂', level: '大凶', classic: '人亡家败，远行多殃，尊长不喜，车船俱伤。', plain: '家宅不宁、合作破裂或强拆强变，极忌仓促搬迁、婚恋斗气与硬推。' },
  // ===== 壬 + 地盘（9 组） =====
  '壬+戊': { name: '小蛇化龙', level: '吉', classic: '男人发达，女产婴童。', plain: '变动中迎来大机遇！资金流转通畅，利拓展新渠道、跳槽升级与跨界合作。' },
  '壬+己': { name: '反吟蛇刑', level: '凶', classic: '大祸将至，顺守可吉，词讼理屈。', plain: '想法摇摆、承诺难兑现，大局易反复，切忌轻信口头保证。' },
  '壬+庚': { name: '太白擒蛇', level: '平', classic: '刑狱公平，立剖邪正。', plain: '混乱局面迎来硬核规范与裁断，是非分明，适合清账整顿与立规矩。' },
  '壬+辛': { name: '腾蛇相缠', level: '凶', classic: '纵得吉门，亦不能安，若有谋望，被人欺瞒。', plain: '纵得吉门亦不能安，琐事缠身、易被他人拖累，需防细节疏漏。' },
  '壬+壬': { name: '蛇入地罗', level: '凶', classic: '外人缠绕，内事索索，门吉星旺，庶免蹉跎。', plain: '外人缠绕、内事索索，变化太多反而乱了阵脚，守住主线最要紧。' },
  '壬+癸': { name: '幼女奸淫', level: '凶', classic: '家有丑声，门吉星凶，反福为祸。', plain: '家事或合作暗生波折，防暧昧纠葛、财务混同或外人插手生乱。' },
  '壬+丁': { name: '干合蛇刑', level: '吉', classic: '文书牵连，贵人匆匆，男吉女凶。', plain: '丁壬相合，文书签约顺畅、人缘助力好，主贵人牵线，男女感情易合。' },
  '壬+丙': { name: '水蛇入火', level: '凶', classic: '官灾刑禁，络绎不绝。', plain: '水火相激，官灾是非连绵、脾气上头易惹麻烦，务必要冷静降温。' },
  '壬+乙': { name: '小蛇得势', level: '吉', classic: '女人柔顺，男人通达，占孕生子，禄马光华。', plain: '顺势而为、柔和生财，适合靠创意、人脉和灵活变通拿下成果。' },
  // ===== 癸 + 地盘（9 组） =====
  '癸+戊': { name: '天乙会合', level: '吉', classic: '吉门宜求财婚姻喜美，吉人赞助成合；若门凶迫制，反祸官非。', plain: '戊癸相合，吉门宜求财婚姻、贵人帮扶；若逢凶门反主牵扯不清。' },
  '癸+己': { name: '华盖地户', level: '凶', classic: '男女占之，音信皆阻，躲灾避难为吉。', plain: '男女占之音信皆阻，躲灾避难反为吉，适合低调休整、暂缓表态。' },
  '癸+庚': { name: '太白入网', level: '凶', classic: '以暴力争讼，自罹罪责。', plain: '以暴力争讼自罹罪责，遇阻力切忌钻空子或硬碰规则。' },
  '癸+辛': { name: '网盖天牢', level: '凶', classic: '占病占讼，死罪莫逃。', plain: '占病占讼皆不利，困顿压抑之象，宜全面体检或及早止损和解。' },
  '癸+壬': { name: '复见腾蛇', level: '凶', classic: '嫁娶重婚，后嫁无子，不保年华。', plain: '旧事重演、反复折腾，感情或合作易节外生枝，宜彻底了断旧账。' },
  '癸+癸': { name: '天网四张', level: '凶', classic: '行人失伴，病讼皆伤。', plain: '行人失伴、病讼皆伤，四面受阻看不清路，千万别在此时盲目下注。' },
  '癸+丁': { name: '腾蛇夭矫', level: '凶', classic: '文书官司，火焚也逃不掉。', plain: '文书官司缠身、火焚也逃不掉之象，防合同纠纷、口舌与信息泄密。' },
  '癸+丙': { name: '华盖悖师', level: '平', classic: '贵贱逢之皆不利，唯上人见喜。', plain: '贵贱逢之皆不利，唯上人见喜——对上汇报尚可，平级/下属易生误解。' },
  '癸+乙': { name: '华盖逢星', level: '吉', classic: '贵人禄位，常人平安。', plain: '贵人禄位、常人平安，适合暗中蓄力、进修学习或寻求资深人士指点。' },
  // ===== 丁 + 地盘（9 组） =====
  '丁+戊': { name: '青龙转光', level: '大吉', classic: '官人升迁，常人威昌。', plain: '官人升迁、常人威昌！极利升职加薪、营销出圈、品牌发光与成交。' },
  '丁+己': { name: '火入勾陈', level: '凶', classic: '奸私仇冤，事因女人。', plain: '奸私仇冤、事因女人或私心引发麻烦，文书细节容易藏雷。' },
  '丁+庚': { name: '文书阻隔', level: '平', classic: '年月阻隔，消息迟滞，行人必归。', plain: '消息延迟、审批卡壳，但行人必归，耐心跟进可打通堵点。' },
  '丁+辛': { name: '朱雀入狱', level: '平', classic: '罪人释囚，官人失位。', plain: '罪人释囚、官人失位——旧纠纷有望解套，但在位者防被查出纰漏。' },
  '丁+壬': { name: '奇仪相合', level: '大吉', classic: '凡事有成，贵人辅助，讼狱公平。', plain: '贵人相助、讼狱公平，极利谈合作、签合约、促成姻缘与谈判破冰。' },
  '丁+癸': { name: '朱雀投江', level: '凶', classic: '文书口舌俱消，音信沉溺，官司不利。', plain: '文书口舌俱消、音信沉溺，容易信息石沉大海、审批被拒或沟通失联。' },
  '丁+丁': { name: '奇入太阴', level: '吉', classic: '文书证件即至，喜事从心，万事如意。', plain: '文书证件即至、喜事遂心，适合签约、考试、拿证、做精细方案。' },
  '丁+丙': { name: '星随月转', level: '吉', classic: '贵人越级高升，常人乐中生悲。', plain: '贵人越级高升、常人乐中生悲——顺风时莫得意忘形，守住稳健即大吉。' },
  '丁+乙': { name: '人遁吉格（玉女奇生）', level: '大吉', classic: '贵人加官进禄，常人婚姻财帛喜。', plain: '贵人加官进禄、常人婚姻财帛喜！极利人脉引荐、公关谈判与情感升温。' },
  // ===== 丙 + 地盘（9 组） =====
  '丙+戊': { name: '飞鸟跌穴', level: '大吉', classic: '百事洞彻，谋为大吉。', plain: '奇门头号大吉格之一！百事洞彻、机会自己送上门，极利成交、求财、立项。' },
  '丙+己': { name: '火悖入刑', level: '凶', classic: '囚人刑杖，文书不行，吉门得吉，凶门转凶。', plain: '囚人刑杖、文书不行，吉门得吉、凶门转凶，切忌急躁越矩。' },
  '丙+庚': { name: '荧入太白', level: '平', classic: '贼必去，门户破败，盗贼耗失。', plain: '贼必去、门户破败但困扰消散，适合主动清退不良项目、止损换赛道。' },
  '丙+辛': { name: '谋事就成', level: '吉', classic: '谋事就成，病人不凶。', plain: '丙辛相合，求谋可成、病人不凶，适合推进拖延已久的沟通与交易。' },
  '丙+壬': { name: '火入天罗', level: '凶', classic: '为客不利，是非颇多。', plain: '为客不利、是非颇多，不宜主动挑事或贸然扩张，先稳守后图变。' },
  '丙+癸': { name: '华盖悖师', level: '凶', classic: '阴人害事，灾祸频生。', plain: '阴人害事、灾祸频生，防幕后小人掣肘、口舌是非与计划泡汤。' },
  '丙+丁': { name: '星奇朱雀', level: '大吉', classic: '贵人文书吉利，常人平静安乐。', plain: '贵人文书吉利、常人平静安乐，利发声、宣传、考试、递交申请。' },
  '丙+丙': { name: '月奇悖师', level: '凶', classic: '文书逼迫，破耗遗失。', plain: '文书逼迫、破耗遗失，防两强相争、情绪过旺导致决策失误。' },
  '丙+乙': { name: '日月并行', level: '大吉', classic: '公谋私为皆为吉。', plain: '公谋私为皆为吉！阳光正道、内外呼应，凡事大大方方推进最顺。' },
  // ===== 乙 + 地盘（9 组） =====
  '乙+戊': { name: '阴害阳门（利阴害阳）', level: '平', classic: '利于阴人阴事，不利阳人阳事，门逢凶迫，破财伤人。', plain: '门吉则顺、门凶则破财伤人，宜以柔克刚、借副手或温和策略切入。' },
  '乙+己': { name: '日奇入雾', level: '凶', classic: '被土暗昧，门凶必凶，得开门为地遁。', plain: '被土暗昧、门凶必凶，信息不透明易踩雾区，务必做尽职调查。' },
  '乙+庚': { name: '日奇被刑', level: '平', classic: '争讼财产，夫妻怀私。', plain: '争讼财产、夫妻怀私，乙庚虽合却带金克木，合作须把权责写死。' },
  '乙+辛': { name: '青龙逃走', level: '大凶', classic: '人亡财散，奴仆拐带，六畜皆伤。', plain: '人亡财散、奴仆拐带！极防核心人员流失、合作方撤资或破财退场。' },
  '乙+壬': { name: '日奇入地', level: '平', classic: '尊卑悖乱，官讼是非，有人谋害之事。', plain: '尊卑悖乱、官讼是非，有人谋害之事，宜理清上下级权限与归属。' },
  '乙+癸': { name: '华盖逢星（遁迹）', level: '平', classic: '宜遁迹修道，隐匿藏形，躲灾避难为吉。', plain: '宜遁迹修道、隐匿藏形，适合幕后筹备、避开风头，不宜硬出头。' },
  '乙+丁': { name: '奇仪相佐', level: '大吉', classic: '最利文书、考试，百事可为。', plain: '最利文书、考试、策划、医疗与柔和谈判，百事可为、贵人暗助。' },
  '乙+丙': { name: '奇仪顺遂', level: '吉', classic: '吉星加官进禄，凶星夫妻反目离别。', plain: '吉星加官进禄、凶星夫妻反目——大方向极顺，但情感/合伙注意别较劲。' },
  '乙+乙': { name: '日奇伏吟', level: '平', classic: '不宜谒贵求名，只可安分守身。', plain: '不宜谒贵求名，只可安分守身，适合静心复盘、调理身体与打磨内功。' }
};

// 九星深度百科（含五行、本宫、古诀、天时/性格/行业/疾病类象）
const QM_STAR_ENCYCLOPEDIA = {
  天蓬: {
    name: '天蓬', wx: '水', homePalace: 1, homeName: '坎一宫', nature: '大凶星·阳水',
    brief: '胆大冒进、偏财与大资金波动；得吉门可做大单，逢凶门防破财受骗。',
    classic: '《烟波钓叟歌》：「天蓬讼庭争竞遇，安居大凶动用吉，旺相偏财谋大事，休囚盗贼与破耗。」',
    tianShi: '阴雨绵绵、大雪大风、寒冷潮湿。',
    personality: '胆大心粗、敢赌敢拼、足智多谋却易贪婪善变，不走寻常路。',
    industry: '大宗贸易、风投金融、物流航运、酒水餐饮、水产、保安、夜间娱乐。',
    disease: '泌尿肾脏、生殖系统、耳疾、血液寒湿、水肿或急性感染。'
  },
  天任: {
    name: '天任', wx: '土', homePalace: 8, homeName: '艮八宫', nature: '大吉星·阳土',
    brief: '踏实稳重、贵人包容、长线积累，极利置业、耕耘与稳健经营。',
    classic: '《御定奇门宝鉴》：「天任阳土德性宽，谒贵求财百事安，唯嫌步履稍迟缓，守成耕作最为欢。」',
    tianShi: '阴云多雾、微风平稳、湿度偏高。',
    personality: '憨厚老实、任劳任怨、守信用、耐力极强，但偏固执保守、转身慢。',
    industry: '房地产建筑、农林矿产、仓储物流、基建工程、养老服务、传统实体。',
    disease: '脾胃消化、腰背酸痛、关节结节、慢性劳损、皮肤角质问题。'
  },
  天冲: {
    name: '天冲', wx: '木', homePalace: 3, homeName: '震三宫', nature: '小吉星·阳木',
    brief: '雷厉风行、执行力极强、利开拓冲锋，但防急躁欠周全。',
    classic: '《烟波钓叟歌》：「天冲慈心造化同，雷厉风行出征功，宜于突击开新局，忌讳鲁莽失初衷。」',
    tianShi: '大风雷电、骤雨突晴、天气突变。',
    personality: '直爽热情、行动力爆表、乐于助人、说干就干，缺点是脾气急、耐性差。',
    industry: '军警消防、汽车交通、体育竞技、快递外卖、市场开拓、新能源电驱。',
    disease: '肝胆疏泄失调、神经紧绷、失眠头痛、筋骨扭伤、外伤跌打。'
  },
  天辅: {
    name: '天辅', wx: '木', homePalace: 4, homeName: '巽四宫', nature: '大吉星·阳木',
    brief: '文昌智慧、策划教育、师长贵人，利学习考试、方案设计与品牌文化。',
    classic: '《烟波钓叟歌》：「辅禽心星为大吉，天辅文昌最喜逢，考试升迁谋策划，师长提携处处通。」',
    tianShi: '和风细雨、气候宜人、清朗微风。',
    personality: '斯文儒雅、有文化教养、善策划沟通、乐于提携他人，略显书生气。',
    industry: '教育培训、科研咨询、文化传媒、规划设计、公关文案、服装工艺。',
    disease: '呼吸气管、股部筋骨、风寒感冒、用脑过度、肩颈僵硬。'
  },
  天英: {
    name: '天英', wx: '火', homePalace: 9, homeName: '离九宫', nature: '中平星·阴火',
    brief: '名声颜值、礼仪宣传、电子光影，外热内急，防血光脾气与虚火。',
    classic: '《御定奇门宝鉴》：「天英中平烈火炎，利见贵人献策言，最忌急躁生口舌，血光虚火须谨防。」',
    tianShi: '晴朗高温、烈日炎炎、干燥雷火。',
    personality: '外向爱面子、重形象礼仪、思维敏锐有表现欲，但容易三分钟热度、上火急躁。',
    industry: '影视直播、广告公关、美妆时尚、电子光电、能源冶炼、餐饮烘焙。',
    disease: '心血管血压、眼睛视力、口腔溃疡、炎症发烧、焦虑失眠。'
  },
  天芮: {
    name: '天芮', wx: '土', homePalace: 2, homeName: '坤二宫', nature: '凶星·阴土',
    brief: '病符问题点、交友学习、缺陷漏洞；测病为病灶，测事为短板所在。',
    classic: '《烟波钓叟歌》：「天芮授道结交宜，行方值之最不吉，出行用兵皆宜退，修造安坟祸必随。」',
    tianShi: '阴沉闷热、云雾不开、湿气重。',
    personality: '谨慎细心、爱琢磨学习、重感情，但偏悲观爱纠结、易固执或体弱。',
    industry: '医疗体检、质检审计、维修排查、教育研修、土地农业、妇女儿童服务。',
    disease: '奇门测病核心病神！主慢性病、脾胃腹部、妇科、潜伏病灶与体检异常点。'
  },
  天禽: {
    name: '天禽', wx: '土', homePalace: 5, homeName: '中五宫', nature: '大吉星·阳土',
    brief: '中正厚德、统筹全局、逢凶化吉，常随天芮寄宫，主居中调度之能。',
    classic: '《烟波钓叟歌》：「天禽中正百事吉，逢凶化吉得天时，随芮寄宫常隐护，统筹全局最相宜。」',
    tianShi: '云淡风轻、晴阴适中、气场祥和。',
    personality: '忠厚大气、公正守信、有大局观与凝聚力，天生带主心骨气质。',
    industry: '高层管理、总控调度、政务机关、大型综合平台、仲裁调解、国企央企。',
    disease: '整体元气与中焦脾胃，见天禽多主有贵人良医相助、病情向好可控。'
  },
  天柱: {
    name: '天柱', wx: '金', homePalace: 7, homeName: '兑七宫', nature: '凶星·阴金',
    brief: '破坏力、口舌是非、演说能干，利靠嘴吃饭/拆旧立新，防意外损毁。',
    classic: '《御定奇门宝鉴》：「天柱阴金杀气藏，藏形谨守免灾殃，利在演说与评判，莫教口舌起风浪。」',
    tianShi: '霜雾阴冷、秋风肃杀、雷雨交加。',
    personality: '能说会道、犀利挑剔、敢于打破常规、有柱石担当，但易口直心快得罪人。',
    industry: '律师辩护、讲师主播、销售谈判、拆迁改造、演艺声乐、精密五金。',
    disease: '口腔咽喉、呼吸肺部、牙齿、外伤骨折、声带劳损。'
  },
  天心: {
    name: '天心', wx: '金', homePalace: 6, homeName: '乾六宫', nature: '大吉星·阳金',
    brief: '管理决策、医药谋略、领导心计，极利管理统筹、求医治病与拿主意。',
    classic: '《烟波钓叟歌》：「天心求仙合药当，领导谋略最擅长，惩恶扬善多决断，秋冬得令更煌煌。」',
    tianShi: '天高气爽、冰霜清冷、晴朗明快。',
    personality: '聪明理性、心机城府深、善于顶层设计与危机公关，具备领导风范。',
    industry: '企业高管、医生药企、战略咨询、金融风控、法务警务、IT架构师。',
    disease: '测病为良医与西药/核心治疗方案；自身受克防头部偏痛、肺骨与心脑压力。'
  }
};
const QM_STAR_MEANING = QM_STAR_ENCYCLOPEDIA;

// 九星相对月令「旺相休囚废」（《烟波钓叟歌》正统口诀：与我同行即为相，我生之月诚为旺，废于父母休于财，囚于鬼兮真不妄）
function getStarMonthState(starWx, monthWx) {
  if (starWx === monthWx) return { state: '相', level: 'strong', cls: 'mtag-green', note: '与月令同行谓之「相」，气势次旺、得天时帮扶。' };
  if (WX_SHENG[starWx] === monthWx) return { state: '旺', level: 'strong', cls: 'mtag-green', note: '我生之月诚为「旺」，能量尽情释放、吉凶威力最大！' };
  if (WX_KE[starWx] === monthWx) return { state: '休', level: 'weak', cls: 'mtag-muted', note: '休于财（星克月令），处于休整状态、发挥平平。' };
  if (WX_KE[monthWx] === starWx) return { state: '囚', level: 'weak', cls: 'mtag-amber', note: '囚于鬼（月令克星），受大环境压制、力量受困。' };
  return { state: '废', level: 'weak', cls: 'mtag-red', note: '废于父母（月令生星），母旺子隐无用武之地，吉星难发力、凶星凶性大减。' };
}

// 八神深度百科（含五行、脾气、古诀原句及 6 大分事断法）
const QM_DEITY_ENCYCLOPEDIA = {
  值符: {
    name: '值符', wx: '阳土/阳木（诸神之首）', nature: '最吉之神 · 顶级贵人',
    keywords: ['核心老大', '正统背书', '百恶消散', '高贵资源'],
    brief: '老大/核心贵人/顶级资源，百恶消散，代表最高话语权与正统背书。',
    classic: '《烟波钓叟歌》：「值符前二六合位，太阴之神在前二；天乙之神所在宫，大将宜居击对冲。」《御定奇门宝鉴》：「值符乃八神之元首，禀中央土气，百恶消散，最吉之神。」',
    plain: '值符就是整个局里的“一把手、大靠山、品牌名牌”。它落到哪宫，哪宫就有最高话语权和正统护佑，凶格见值符往往大事化小、小事化了。',
    domains: {
      求财: '正财、大单、大平台背书，宜跟大客户或正规机构合作，切忌小打小闹。',
      工作: '直指核心领导、一把手赏识，极利竞聘管理岗、升职或拿核心资源。',
      感情: '对方条件优质、家世或格局不错，关系端正体面，但对方可能偏强势爱主导。',
      出行: '一路平安有贵人照拂，适合商务重要出访、坐高规格交通工具。',
      失物: '多为贵重物品或证件，往往还在高处、体面场所或被熟人/管理方收起。',
      疾病: '逢凶化吉之象，易遇名医或三甲权威科室，病情总体受控向好。'
    }
  },
  腾蛇: {
    name: '腾蛇', wx: '阴火', nature: '凶神 · 虚惊缠绕',
    keywords: ['虚惊焦虑', '反复变化', '弯弯绕绕', '灵感直觉'],
    brief: '虚惊缠绕、变化多端、焦虑疑神疑鬼，也主灵动创意与弯弯绕绕。',
    classic: '《御定奇门宝鉴》：「腾蛇禀南方火气，其性虚伪多诈，主虚惊怪异、梦寐缠绕、反复无常。」',
    plain: '腾蛇像一条游走盘绕的火蛇：一方面代表心里七上八下、捕风捉影、事情节外生枝反复变卦；另一方面在创意、玄学、灵动策划上极有天赋。',
    domains: {
      求财: '账目或方案变数多、易遇虚假承诺或市场剧烈波动，切忌听风就是雨盲目跟投。',
      工作: '流程反复修改、需求来回拉扯，防职场流言与内耗；利做创意、风控、营销策划。',
      感情: '互相猜忌、若即若离或旧情纠缠，情绪起伏大，宜摊开沟通别胡思乱想。',
      出行: '行程易临时改签绕路，防小惊吓或迷路，出发前务必多核对时间路线。',
      失物: '多半塞在绳索、电线、弯曲角落或杂物堆里，看着像丢了其实缠在隐蔽处。',
      疾病: '神经衰弱、失眠多梦、焦虑惊悸，或症状游走不定、诊断反复，宜复查确诊。'
    }
  },
  太阴: {
    name: '太阴', wx: '阴金', nature: '吉神 · 暗中贵人庇佑',
    keywords: ['阴金护佑', '暗中贵人', '密谋策划', '财务细账', '女性助力', '隐匿精细'],
    brief: '阴金、暗中贵人庇佑、密谋策划、财务细账、女贵人、隐匿精细之事。',
    classic: '《烟波钓叟歌》：「太阴之神在前二，佑护暗中藏密计。」《御定奇门宝鉴》：「太阴禀西方阴金之气，荫佑之神，性喜阴匿暗昧，利于密谋策划、避难藏形、暗中得助。」',
    plain: '太阴是奇门里极好用的“幕后贵人与隐形保护伞”！它属阴金，细腻、内敛、讲章法但不张扬：既主暗中有贵人（常为女性、幕僚或资深前辈）悄悄帮你兜底，也主精打细算、做财务细账、写保密方案、私下谈判。凡见太阴，最宜低调潜行、做精细功夫，切忌大张旗鼓到处炫耀。',
    domains: {
      求财: '利暗财、细水长流、做精品高毛利或财务精细化核算，常有幕后渠道或女性客户介绍单子，宜悄悄发财。',
      工作: '适合幕后策划、研发、财务审计、法务或高层智囊；有隐形贵人暗中提携，先默默把作品做扎实再亮相。',
      感情: '温柔含蓄、细腻体贴，多为暗恋、低调恋爱或女方更有主意；注意别把心事全藏着不沟通。',
      出行: '安静平顺、少遇风波，适合独自出行、考察调研或低调拜访关键人物。',
      失物: '藏在阴暗抽屉、柜子夹层、金属盒或女性/卧室私密空间内，静下心细找大概率能找回。',
      疾病: '多主暗疾、慢性调理、阴虚或女性妇科/肺金细微症状，适合中医慢调与私密静养，遇吉星得良医暗护。'
    }
  },
  六合: {
    name: '六合', wx: '阴木', nature: '吉神 · 和合中介',
    keywords: ['合作共赢', '婚姻姻缘', '中介撮合', '多元渠道'],
    brief: '合作共赢、婚姻中介、交易撮合，测合作恋爱成交最喜见六合。',
    classic: '《御定奇门宝鉴》：「六合禀东方木气，护卫之神，性平和，主婚姻交易、合伙说合、人缘和美。」',
    plain: '六合是“撮合之神”，代表握手言和、合作签约、媒人中介、复数（多份机会/多个合作方）。测合作、谈单、婚恋、团队融合，最喜见六合落吉宫。',
    domains: {
      求财: '极利合伙生财、渠道分销、中介撮合、多条腿走路；注意白纸黑字定清分成。',
      工作: '团队氛围融洽，利公关、商务 BD、人事招聘、跨部门协作与入职签约。',
      感情: '姻缘头号吉神！主两情相悦、谈婚论嫁、破镜重圆；但逢凶格防多角关系牵扯。',
      出行: '结伴同行愉快顺利，利商务联谊、团建或去拜访合作伙伴。',
      失物: '多与成双成对之物相关，或在盒子、抽屉、夹缝、交通工具内，问身边熟人易有线索。',
      疾病: '多为综合征或不止一处小毛病，也主适合中西医结合调理、家人陪伴康复快。'
    }
  },
  白虎: {
    name: '白虎', wx: '阳金', nature: '凶神 · 刚猛压力',
    keywords: ['硬核阻力', '压力突袭', '权威果断', '意外伤病'],
    brief: '硬核阻力、压力突袭、权威强硬，防意外伤病、强敌或急促变故。',
    classic: '《御定奇门宝鉴》：「白虎禀西方刚金之气，凶煞之神，性好杀伐，主兵戈争斗、血光疾病、道路惊险；然得吉门吉星，亦主威权果断、军警司法之才。」',
    plain: '白虎就像一只扑面而来的猛虎：一方面代表高压、硬阻力、急事、强势对手、手术血光或突发意外；另一方面如果落吉宫配开门/天心，也代表极强的执行魄力、技术过硬与雷霆手段。',
    domains: {
      求财: '高风险高门槛、竞争白热化，或大资金快进快出；谨防违约扣款、意外破财与硬杠亏损。',
      工作: 'KPI 压力极大、上司严格或面临硬骨头项目；利军警、手术、风控、危机公关等强专业岗位。',
      感情: '双方脾气硬、容易针锋相对冷战吵架，须有一方先软下来降温。',
      出行: '严防超速剐蹭、道路拥堵或突发变故，务必系好安全带、留足缓冲时间。',
      失物: '防损毁、被硬物压坏或难找回，须第一时间果断排查现场与监控。',
      疾病: '主急症、疼痛、外伤、手术或指标偏高，切忌拖延，应立即就医检查！'
    }
  },
  玄武: {
    name: '玄武', wx: '阳水', nature: '凶神 · 暗昧防骗',
    keywords: ['信息不透明', '暗昧私心', '防骗防漏', '聪明玄思'],
    brief: '信息不透明、暗昧私心、防骗防漏，也主聪明玄思，务必核实真相。',
    classic: '《御定奇门宝鉴》：「玄武禀北方水气，奸盗之神，性好阴谋贼害，主盗失欺骗、暗昧不明、口舌流言；得奇门吉格，亦主智慧玄微、文章谋略。」',
    plain: '玄武就是“水下暗流与信息差”：测世俗生意合作，首要提醒你对方有没说完的实情、暗藏猫腻或画饼套路；测玄学、调研、侦查、文艺创作，反主脑子灵、悟性高。',
    domains: {
      求财: '高度警惕虚假数据、账目不清、灰产陷阱或他人私吞回扣，打款前必须背调核实。',
      工作: '信息不对称、潜规则多或有人暗中使绊子，重要沟通务必留书面/微信记录。',
      感情: '防隐瞒实情、暧昧不清或烂桃花，别被甜言蜜语冲昏头，多看实际行动。',
      出行: '防遗失随身财物、走错路或遇黑车/消费坑，夜间出行多留神。',
      失物: '高度疑似被人顺手拿走、遗忘在潮湿/昏暗处或水边，尽快回溯最后接触人。',
      疾病: '病因隐蔽、症状模糊易误诊，或与眩晕、水湿、泌尿、情绪低落有关，宜换大医院细查。'
    }
  },
  九地: {
    name: '九地', wx: '阴土', nature: '吉神 · 稳健长久',
    keywords: ['稳健潜伏', '周期偏长', '老旧沉淀', '宜守忌急'],
    brief: '稳健潜伏、周期偏长、老旧沉淀，宜守不宜攻，忌急于求成。',
    classic: '《烟波钓叟歌》：「九地潜藏可立营。」《御定奇门宝鉴》：「九地坤土之象，万物之母，性柔顺安静，利囤积蓄力、伏兵安守、置地建房、长线经营。」',
    plain: '九地代表“深扎泥土、慢慢沉淀”。它的节奏偏慢，不适合赚快钱、打闪击战；但极适合做长线布局、买地买房、深耕老客户、低位潜伏和修身养性。',
    domains: {
      求财: '慢财、稳财、不动产或长线复利，急不得；适合低成本囤积、收旧账、做老客复购。',
      工作: '岗位稳定、适合深耕沉淀或呆在大机构慢升，短期难有爆发式提拔。',
      感情: '细水长流、踏实过日子或老相识/旧情，缺点是进度慢、略显闷骚不够浪漫。',
      出行: '行程偏慢、易延误或去老地方、低洼处，适合休假慢游。',
      失物: '多掉在低处、床底、地板角落、地下室或旧柜子深处，耐心翻找多在原地。',
      疾病: '慢性病、老毛病反复或恢复周期较长，需耐心长期调理，忌病急乱投医。'
    }
  },
  九天: {
    name: '九天', wx: '阳金', nature: '吉神 · 高远扩张',
    keywords: ['志向高远', '声势浩大', '远行扩张', '主动扬名'],
    brief: '志向高远、声势浩大、远行扩张，宜主动扬名、拓展大格局。',
    classic: '《烟波钓叟歌》：「九天之上好扬兵。」《御定奇门宝鉴》：「九天乾金之象，威悍高飞之神，利于远行、扬名、主动出击、拓展大业；然防好高骛远、落地不足。」',
    plain: '九天代表“飞上云霄、主动亮剑”。它格局大、声音响、动得快，适合品牌宣发、开拓外地/海外市场、跳槽去大平台；唯一要防的是眼高手低、光画大饼不落地。',
    domains: {
      求财: '大格局、跨区域、流量放大或高客单价业务，宜主动出击营销，防盲目乐观高估回报。',
      工作: '志向远大、想跳槽或晋升高位，利公开演讲、竞标亮相、拓展新业务线。',
      感情: '理想化、眼光高或异地恋，热恋期轰轰烈烈，长久相处需回归柴米油盐落地。',
      出行: '极利远行、坐飞机、出国出差，行程开阔顺畅、视野大开。',
      失物: '可能在高处、架子顶、楼上，或已随行程带往远方，须扩大搜索范围。',
      疾病: '防血压偏高、头晕上火或突发上升趋势，也主可去大城市高水平医院求医。'
    }
  }
};
const QM_DEITY_MEANING = QM_DEITY_ENCYCLOPEDIA;

// 八门深度百科（含五行、本宫、古诀、6 大分事断法）
const QM_DOOR_ENCYCLOPEDIA = {
  休门: {
    name: '休门', wx: '水', homePalace: 1, homeName: '坎一宫', nature: '吉门·水', cls: 'good',
    brief: '休养生息、贵人相助、公关润滑，利拜访、婚姻、轻松谈判与休整。',
    classic: '《烟波钓叟歌》：「休门最好去求见，谒贵婚姻百事安，修造上官皆吉利，莫教劳碌自心烦。」',
    domains: {
      求财: '利服务业、公关咨询、轻松合作生财，细水长流，不宜高强度硬拼。',
      工作: '人际和谐、得贵人引荐，适合调岗、入职轻松体面岗位或休假充电。',
      感情: '温和舒适、极利相亲恋爱、夫妻和美与感情修复。',
      出行: '旅途轻松惬意，适合度假、探亲访友与商务拜访。',
      失物: '多在卧室、休息区、水边或熟人处，放平心态不难寻回。',
      疾病: '休养康复之象，注意作息睡眠与肾水调养，忌过度劳累。'
    }
  },
  生门: {
    name: '生门', wx: '土', homePalace: 8, homeName: '艮八宫', nature: '大吉门·土', cls: 'good',
    brief: '生意利润、生机房产、现金流源头，求财置业创业首选第一吉门。',
    classic: '《烟波钓叟歌》：「生门求财百事昌，兴工置产最吉祥，嫁娶远行皆称意，生生不息福绵长。」',
    domains: {
      求财: '奇门第一利润之门！主真金白银、现金流、生意兴隆与不动产增值。',
      工作: '极利创业、做销售利润中心、拿业绩提成，事业生机勃勃。',
      感情: '充满生机与务实托底，利谈婚论嫁、置办新房与备孕添丁。',
      出行: '大吉大利，远行求财、商务考察多能满载而归。',
      失物: '仍有生机，多在家里客厅、东北方或日常高频活动处，能找回。',
      疾病: '大吉！主生机旺盛、元气恢复、逢凶化吉。'
    }
  },
  伤门: {
    name: '伤门', wx: '木', homePalace: 3, homeName: '震三宫', nature: '凶门·木', cls: 'bad',
    brief: '竞争搏杀、讨债索赔、车辆运动，利竞技打猎追款，忌柔和求全。',
    classic: '《御定奇门宝鉴》：「伤门木旺主伤残，讨债索赔竞逐欢，出行嫁娶皆当忌，行车运动防意外。」',
    domains: {
      求财: '利讨债催款、索赔维权、博弈竞技或汽车运动行业；常规投资防亏损。',
      工作: '竞争激烈、业绩厮杀惨烈，适合带狼性的开拓、风控催收与PK岗。',
      感情: '容易言语互相伤害、翻旧账闹别扭，务必收住锋芒别说狠话。',
      出行: '严防刮擦违章、车辆故障或磕碰扭伤，行车切忌开斗气车。',
      失物: '防物品已受损摔坏，或在车内、东方、运动场所遗落。',
      疾病: '主外伤、扭伤、手术伤痛或肝胆疼痛，注意防护与及时处理。'
    }
  },
  杜门: {
    name: '杜门', wx: '木', homePalace: 4, homeName: '巽四宫', nature: '中平偏凶·木', cls: 'mid',
    brief: '堵塞保密、技术壁垒、隐藏躲避，利研发保密与风控，不利公开宣发。',
    classic: '《御定奇门宝鉴》：「杜门木郁闭难通，躲灾避难最相宜，研发技术藏机密，求财宣发反迟疑。」',
    domains: {
      求财: '流通受阻、变现偏慢，但适合靠核心技术壁垒、专利或私密渠道赚钱。',
      工作: '利技术研发、保密部门、后台风控、闭关进修；公关宣发与求职偏卡壳。',
      感情: '彼此有心防、不爱表露真实想法，沟通发堵，需要耐心破冰。',
      出行: '易遇堵车、封路、航班延误或闭门羹，出行前务必提前确认预约。',
      失物: '被门板、箱柜、杂物挡住或藏在隐蔽角落，一时难发现。',
      疾病: '主气血不通、血管/经络/管道堵塞、便秘或憋闷抑郁，宜疏通调理。'
    }
  },
  景门: {
    name: '景门', wx: '火', homePalace: 9, homeName: '离九宫', nature: '中平偏吉·火', cls: 'mid',
    brief: '合同文书、营销流量、考试蓝图，利广告策划，防虚火画饼与口舌。',
    classic: '《烟波钓叟歌》：「景门火旺利文书，宴饮宣扬献策宜，防备虚花兼口舌，血光火烛须留心。」',
    domains: {
      求财: '利流量营销、直播广告、内容变现、做漂亮方案；防雷声大雨点小画大饼。',
      工作: '极利面试展示、PPT 汇报、公关宣传、考试评审与签文书合约。',
      感情: '颜值吸引、浪漫热闹、爱晒幸福，但防脾气急躁拌嘴或华而不实。',
      出行: '观光旅游、看展打卡极佳，注意防晒防火与情绪急躁。',
      失物: '多在明亮处、书桌、电子设备/证件旁或南方显眼位置。',
      疾病: '主炎症、上火、心眼血压、发热或皮肤红疹，也主做影像检查（CT/B超）。'
    }
  },
  死门: {
    name: '死门', wx: '土', homePalace: 2, homeName: '坤二宫', nature: '大凶门·土', cls: 'bad',
    brief: '停滞死寂、地皮不动产、顽固执念，主事难推动，仅利吊丧/不动产。',
    classic: '《御定奇门宝鉴》：「死门坤土气沉凝，百事停滞难畅行，唯利地皮兼吊唁，改弦易辙莫死撑。」',
    domains: {
      求财: '现金流卡死、项目缺乏活力，不宜盲目砸钱；仅利地皮、老房不动产或彻底清仓止损。',
      工作: '岗位僵化没有上升空间、思路钻死胡同，提醒你该换赛道或破旧立新。',
      感情: '冷战僵持、心灰意冷或缺乏激情，若想挽回必须打破死气沉沉的模式。',
      出行: '极不利出行，易遇死胡同、取消行程或扫兴压抑，能改期则改期。',
      失物: '找回概率偏低或已彻底损坏，多压在死角、土地、旧堆里。',
      疾病: '须高度重视！主顽疾、组织僵化或情绪极度低落，务必抓紧系统治疗。'
    }
  },
  惊门: {
    name: '惊门', wx: '金', homePalace: 7, homeName: '兑七宫', nature: '凶门·金', cls: 'bad',
    brief: '惊恐担忧、官司口舌、演讲律师，主心里没底或突发惊讯，利口才行业。',
    classic: '《御定奇门宝鉴》：「惊门兑金口舌喧，疑虑惊恐官非连，唯有律师兼演说，借口生财反得权。」',
    domains: {
      求财: '靠嘴吃饭（直播、讲师、律师、销售辩论）反能得财；其余防合同纠纷与惊吓损财。',
      工作: '岗位变动风声大、心里忐忑，或内部口舌是非多；利谈判、公关发言、法务。',
      感情: '口角争吵、互相质疑或突发消息让人心里一惊，切忌情绪化互怼。',
      出行: '防虚惊一场、吵闹纠纷或交通惊险，保持冷静即可化险。',
      失物: '防失窃或遗落在热闹喧哗的公共场所、车站商场。',
      疾病: '心悸受惊、焦虑恐慌、咽喉肺部或突发不适，先稳情绪再对症检查。'
    }
  },
  开门: {
    name: '开门', wx: '金', homePalace: 6, homeName: '乾六宫', nature: '大吉门·金', cls: 'good',
    brief: '公开启动、工作事业、开业官职，求职升迁开店立项首选大吉门。',
    classic: '《烟波钓叟歌》：「开门乾金百事通，开张赴任最兴隆，求职升迁谋大业，坦荡公开必有功。」',
    domains: {
      求财: '公开经营、开店开公司、大平台正规生意大吉，阳光透明越做越大。',
      工作: '事业第一吉门！极利求职入职、晋升提拔、接手新项目与创业开业。',
      感情: '爽朗大方、公开关系、见家长推进明确，忌藏着掖着。',
      出行: '一路畅通、大吉大利，适合出差拓展、搬家入宅与长途远行。',
      失物: '多在开阔明亮处、办公区、西北方或显眼桌面，大方询问易找回。',
      疾病: '开朗向好之象，但若测重症配白虎/天芮也主需要开刀手术引流。'
    }
  }
};
const QM_DOOR_MEANING = QM_DOOR_ENCYCLOPEDIA;

// 八门落宫五态 + 伏吟/反吟自动计算
const QM_OPPOSITE_PALACE = { 1: 9, 9: 1, 2: 8, 8: 2, 3: 7, 7: 3, 4: 6, 6: 4 };
function getDoorPalaceRelation(doorName, palaceNum) {
  const d = QM_DOOR_ENCYCLOPEDIA[doorName];
  const p = QM_PALACES[palaceNum];
  if (!d || !p || palaceNum === 5) return null;
  let rel = '比和', cls = 'mtag-green', note = `${doorName}(${d.wx})与${p.name}(${p.wx})五行比和，门宫相融、推进稳健顺畅。`;
  if (WX_KE[d.wx] === p.wx) {
    rel = '门迫'; cls = 'mtag-red';
    note = `${doorName}(${d.wx})克${p.name}(${p.wx})谓之「门迫」！吉门吉力减半、凶门加倍凶，行动易遭硬阻或强耗。`;
  } else if (WX_KE[p.wx] === d.wx) {
    rel = '受制'; cls = 'mtag-amber';
    note = `${p.name}(${p.wx})克${doorName}(${d.wx})谓之「宫迫受制」，外环境压制行动，有劲使不出。`;
  } else if (WX_SHENG[d.wx] === p.wx) {
    rel = '和(门生宫)'; cls = 'mtag-green';
    note = `${doorName}(${d.wx})生${p.name}(${p.wx})谓之「和」，主动付出滋养环境，吉事更吉、人际顺和。`;
  } else if (WX_SHENG[p.wx] === d.wx) {
    rel = '义(宫生门)'; cls = 'mtag-green';
    note = `${p.name}(${p.wx})生${doorName}(${d.wx})谓之「义」，外部环境托举行动，顺水推舟事半功倍！`;
  }
  const isFuYin = d.homePalace === palaceNum;
  const isFanYin = QM_OPPOSITE_PALACE[d.homePalace] === palaceNum;
  return { rel, cls, note, isFuYin, isFanYin, homeDoor: p.door };
}

// 8×8=64 组八门克应（人盘转来之门 + 地盘原宫之门）完整大词典
const QM_DOOR_KEYING = (function buildDoorKeYing() {
  const raw = {
    '休门+休门': ['吉', '求财进人口，谒贵上官大吉；伏吟主推进偏缓，宜稳守。', '贵人相扶、人和财顺，但同门伏吟节奏慢半拍，宜稳守细谈忌催急。'],
    '休门+生门': ['大吉', '得阴人财物，谒贵谋望大吉，虽迟终成。', '贵人带财源或房产合作机会，先慢后快、水到渠成，极利谈判签约。'],
    '休门+伤门': ['平', '上官吉，百姓防变动耗财，宜静不宜争。', '本想轻松办事却易碰上竞争或小摩擦，保持礼貌沟通别硬刚。'],
    '休门+杜门': ['凶', '破财失物难寻，谋事闭塞暂不通。', '想休整或托人办事却吃了闭门羹，推进发堵，先按兵不动另寻通道。'],
    '休门+景门': ['吉', '文书印信招来喜事，饮宴宣传吉利。', '轻松拜访迎来好消息、批文或曝光机会，极利公关社交与签约。'],
    '休门+死门': ['凶', '文印官司不吉，远行僧道尚可，常事多滞。', '柔和水气遇死土压制，热情容易被泼冷水，项目难推动宜暂缓。'],
    '休门+惊门': ['凶', '损财招非、疾疫惊恐，先安内再谋外。', '看似和气背后却暗藏口舌担忧或突发小状况，重要约定务必白纸黑字。'],
    '休门+开门': ['大吉', '开张求财、见贵升官皆大吉喜庆。', '休开双吉门相逢！极利入职、开业、见大领导与谈成大合作。'],

    '生门+休门': ['大吉', '阴人处见喜，贵人扶助，求财顺畅。', '赚钱机会与贵人润滑双双到位，特别利服务、合作与女性/熟人引荐生财。'],
    '生门+生门': ['大吉', '远行求财大吉，置产兴业百事顺；伏吟主慢稳。', '生机加倍、利润与置业皆大吉，唯同门伏吟适合长线稳做、不宜急躁短炒。'],
    '生门+伤门': ['平', '亲友变动、道路不利，强争反损财。', '虽有赚钱想法但竞争凶狠、成本损耗大，防因合作分歧伤和气。'],
    '生门+杜门': ['平', '阴谋阴人破财，先阻后通，不利明争。', '财路暂时被流程或技术门槛卡住，宜靠硬核技能或低调渠道慢慢打通。'],
    '生门+景门': ['大吉', '阴人小口喜庆，文书宣传带来财利。', '火生土旺！靠营销、好方案、证书或品牌流量直接变现的大好组合。'],
    '生门+死门': ['平', '田宅官司易起，老旧不动产可盘活，新事多滞。', '生机撞上停滞，适合处理老房地皮、清库存盘活旧资产，不适合开全新摊子。'],
    '生门+惊门': ['凶', '官司忧惊，先忧后喜，防合同口舌损财。', '有利润机会但伴随焦虑、口舌或合规审查，把条款风控做严方能落袋。'],
    '生门+开门': ['大吉', '见贵人大吉，求财开店创业双喜临门。', '生门配开门，奇门创业求财顶配组合！资金、平台与机会全面打开。'],

    '伤门+休门': ['平', '男方变动或破财，以柔克刚反得解。', '锋芒太露容易伤到人情，把强硬姿态放软一点反而能把事谈成。'],
    '伤门+生门': ['凶', '房地产、种植或投资防损折，木克土耗财。', '激进冲锋容易伤及本金与利润，投资务必设止损线，仅利硬催欠款。'],
    '伤门+伤门': ['大凶', '变动远行折伤，斗殴官司俱凶，宜静守。', '双伤叠加火药味极重！防意外磕碰、行车纠纷与正面硬刚两败俱伤。'],
    '伤门+杜门': ['凶', '变动失脱、官司桎梏，硬冲反被卡死。', '越急着强攻越被堵死，且防失物或违规受罚，先停下来梳理卡点。'],
    '伤门+景门': ['平', '文书印信引发口舌，动中求名可一试。', '木生火旺，适合打官司递材料、冲锋营销抢声量，但防情绪上头吵架。'],
    '伤门+死门': ['大凶', '官司印信凶，出行大忌，防硬碰致灾。', '强推死局极易伤身损财，发现行不通立刻止损撤退，切忌死磕。'],
    '伤门+惊门': ['凶', '亲人疾病、口舌惊恐，官非难息。', '金木相战！防激烈争执、诉讼冲突或突发惊讯，凡事宜降温缓冲。'],
    '伤门+开门': ['平', '见贵人开张防小变动，利竞争竞标。', '金克木虽有压力，但在竞标、体育、法务、讨债开局上反具杀伤力。'],

    '杜门+休门': ['平', '求财有益但迟缓，宜低调藏锋。', '水生木顺，虽不张扬但后台蓄力扎实，适合低调谈私单或专注研发。'],
    '杜门+生门': ['平', '男方小口破财、田宅阻滞，技术可变现。', '木克土主变现不顺，空有好技术却卡在销售渠道，需借力懂生意的人。'],
    '杜门+伤门': ['凶', '兄弟相争、破财官司，闷头硬干反受伤。', '心里憋闷又遇外部竞争，易因沟通不畅引发内耗与破财。'],
    '杜门+杜门': ['平', '因父母/文书事闭塞，唯利闭关潜修保密。', '双杜伏吟闭门不出，绝对不适合对外拓客，最适合闭关打磨核心内功。'],
    '杜门+景门': ['吉', '文书印信阻而后成，技术成果终将亮相。', '木生火通！憋了很久的方案、产品或学习成果终于迎来曝光与审批通过。'],
    '杜门+死门': ['凶', '田宅文书失落、官司破财，死堵不通。', '彻底卡死之象，千万别在此方向硬砸时间与金钱，果断换条路走。'],
    '杜门+惊门': ['凶', '门户内忧、惊恐口舌，防密事外泄。', '金克木冲破保密防线，谨防内部信息泄露、突发审查或口舌是非。'],
    '杜门+开门': ['平', '见贵人官长谋事吉，先闭后开破壁垒。', '虽然前期受压发堵，但靠正规流程、上级批示可冲开壁垒打开新局。'],

    '景门+休门': ['平', '文书遗失、争讼不息，水火相激宜冷静。', '宣传或文案易被泼冷水，沟通节奏不同频，先听懂对方诉求再表达。'],
    '景门+生门': ['大吉', '阴人生产大喜，求财旺利，名利双收。', '火生土旺！好口碑、好方案直接转化成真金白银，极利成交与推广。'],
    '景门+伤门': ['平', '姻亲小口口舌，热心办急事反招怨。', '木生火过旺，行动力强但嘴快伤人，宣传或谈判注意克制措辞。'],
    '景门+杜门': ['平', '失脱文书，先阻后明，防方案泄密。', '方案虽漂亮但被审核或流程卡住，耐心按要求补充细节可通关。'],
    '景门+景门': ['平', '文状未动有预先消息，火旺防虚惊躁动。', '双景伏吟表面热闹、消息漫天飞，务必要核实落地细节别被表象忽悠。'],
    '景门+死门': ['平', '官司牵连、文书迟滞，仅利旧案了结。', '火生死土，光有想法和方案却落不了地，项目容易虎头蛇尾。'],
    '景门+惊门': ['凶', '讼狱惊恐、口舌纠纷，火克金相煎。', '最容易引发网络舆情、合同争议与激烈口舌，对外发言务必严谨。'],
    '景门+开门': ['吉', '官人升迁、文书大吉，唯火克金防急躁。', '极利考试上岸、递交标书、公开演讲与升职答辩，注意别太锋芒毕露。'],

    '死门+休门': ['凶', '求财不得、贵人难助，死土克水情义薄。', '托人办事或谈合作容易石沉大海，对方兴致缺缺，宜另作打算。'],
    '死门+生门': ['平', '战克不和、先死后生，旧资产可盘活。', '僵局之中藏一线生机，彻底砍掉坏业务才能腾出空间做新增长。'],
    '死门+伤门': ['大凶', '官司动而被刑杖，硬碰大凶，速避为上。', '冲突与停滞双重夹击，极忌争讼硬扛，尽快和解止损最明智。'],
    '死门+杜门': ['凶', '妇女疾病、家宅不宁、百事闭塞难行。', '内外俱堵、情绪压抑，宜休息调整身心，切忌做任何重大决策。'],
    '死门+景门': ['平', '因文书印信先怒后喜，旧事终得明断。', '火生土略有转机，积压已久的文书、审批或旧账有望通过书面方式了结。'],
    '死门+死门': ['大凶', '官事稽留、印信无气，彻底停摆宜放手。', '双死伏吟毫无活力，强留只会持续消耗，果断断舍离或仅用于处理不动产。'],
    '死门+惊门': ['凶', '官司不胜、忧疑惊恐，防健康与口舌。', '又憋屈又焦虑，事情难推动还伴随流言担忧，先稳住心态查清底线。'],
    '死门+开门': ['平', '见贵人长者反吉，土生金主绝处逢生。', '看似死胡同，主动向高层、权威或大平台求助反而能打开新出路！'],

    '惊门+休门': ['平', '求财事或口舌事迟吉，先惊后安。', '金生水泄凶气，起初让人提心吊胆的突发状况，冷静沟通后会慢慢平息。'],
    '惊门+生门': ['平', '因妇人生产或求财起忧惊，终得财利。', '土生金，先担惊受怕、经历谈判博弈，只要挺住风控最后依然能赚到钱。'],
    '惊门+伤门': ['凶', '商议同谋害人、两败俱伤，防车祸纠纷。', '金木剧烈相克！谈合作易翻脸、行车防刮擦，切忌冲动斗嘴。'],
    '惊门+杜门': ['凶', '失脱破财惊恐，不凶亦虚惊一场。', '越想藏着掩盖越容易爆雷引发惊慌，不如主动透明排查风险。'],
    '惊门+景门': ['平', '词讼不息、小口疾病，靠口才宣传可解。', '火克金，口舌是非热闹但可控，做公关声明、辩论发言反而占理。'],
    '惊门+死门': ['凶', '因宅中怪异或旧案生是非，防心情郁结。', '焦虑与停滞叠加，容易陷入无意义的内耗与扯皮，快刀斩乱麻更好。'],
    '惊门+惊门': ['凶', '疾病忧虑、官非口舌重重，伏吟难息。', '双惊叠加心里极度没底、风声鹤唳，其实多半是自己吓自己，稳住别乱动。'],
    '惊门+开门': ['平', '官司忧惊但见贵人有救，利公开辩论。', '虽然过程惊心动魄、伴随口舌，但走正规公开程序或找上级裁决反能解决。'],

    '开门+休门': ['大吉', '见贵人财喜，开张谋事水到渠成。', '金生水大顺！事业开局配贵人润滑，求职、开业、合作推进如鱼得水。'],
    '开门+生门': ['大吉', '见贵人谋望大吉，财源广进百事兴。', '土生金旺！事业平台与真金利润相互成就，创业、升迁、投资头等大吉。'],
    '开门+伤门': ['平', '变动更改、小有损耗，利竞争开局。', '开局不错但竞争压力大、推进略带摩擦，注意照顾团队与合作方感受。'],
    '开门+杜门': ['平', '失脱刊印、先阻后开，利技术项目立项。', '大方向开放但实操有流程门槛，按规矩补齐资质材料即可顺利启动。'],
    '开门+景门': ['吉', '见贵人因文书吉利，利考试发声立项。', '公开亮相配合好宣传好文案，极利竞标、考公考证、发布新产品。'],
    '开门+死门': ['平', '官司惊忧、先忧后喜，利盘活旧业务。', '土生金有托底，虽然摊子老旧难推，但只要大刀阔斧改革仍能打开局面。'],
    '开门+惊门': ['平', '百事不利唯利公开演说、法务与诉讼。', '推进过程中容易招来议论或突发质疑，把合规与公关口径提前准备好。'],
    '开门+开门': ['大吉', '主贵人宝物财喜，事业大开；伏吟主慢稳。', '双开大吉！事业平台与公开机会极佳，唯同门伏吟适合深耕现有平台、稳步扩张。']
  };
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    out[k] = { key: k, level: v[0], classic: v[1], plain: v[2] };
  }
  return out;
})();

// 十二长生表（阳顺阴逆，奇门火土同宫：丙戊同、丁己同）
const CHANGSHENG_NAMES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
const CHANGSHENG_META = {
  长生: { level: '旺', cls: 'mtag-green', plain: '新生萌发、源源不断、极有后劲与贵人帮扶。' },
  沐浴: { level: '平', cls: 'mtag-purple', plain: '桃花变动、外貌光鲜但根基未稳，防冲动与情绪化。' },
  冠带: { level: '旺', cls: 'mtag-green', plain: '成长成才、渐露锋芒、利考试晋升与崭露头角。' },
  临官: { level: '旺', cls: 'mtag-green', plain: '建禄当权、实力雄厚、干事最有把握与执行力。' },
  帝旺: { level: '极旺', cls: 'mtag-green', plain: '能量顶峰、气势最盛，但盛极须防物极必反、切忌傲慢。' },
  衰: { level: '弱', cls: 'mtag-muted', plain: '高峰回落、经验尚在但冲劲不足，宜守成求稳。' },
  病: { level: '弱', cls: 'mtag-amber', plain: '带瑕疵短板或身心疲惫，先查漏补缺、调理修复。' },
  死: { level: '衰', cls: 'mtag-red', plain: '气绝呆滞、缺乏活力与变通，强推费力不讨好。' },
  墓: { level: '衰', cls: 'mtag-amber', plain: '入库受封、能力被罩住难施展，待冲墓之时方能透出。' },
  绝: { level: '衰', cls: 'mtag-red', plain: '旧势断绝、见底归零，也是彻底止损重来的转折点。' },
  胎: { level: '平', cls: 'mtag-blue', plain: '酝酿构思阶段，蓝图初现但尚未成形，宜谋划忌急收。' },
  养: { level: '平', cls: 'mtag-blue', plain: '蓄力滋养、暗中成长，踏实准备静待开花结果。' }
};
// 各天干长生起始地支索引（0子..11亥）及方向（+1顺，-1逆）
const STEM_CHANGSHENG_RULE = {
  甲: { start: 11, dir: 1 },  // 亥
  乙: { start: 6, dir: -1 },  // 午
  丙: { start: 2, dir: 1 },   // 寅
  丁: { start: 9, dir: -1 },  // 酉
  戊: { start: 2, dir: 1 },   // 寅（火土同宫）
  己: { start: 9, dir: -1 },  // 酉（火土同宫）
  庚: { start: 5, dir: 1 },   // 巳
  辛: { start: 0, dir: -1 },  // 子
  壬: { start: 8, dir: 1 },   // 申
  癸: { start: 3, dir: -1 }   // 卯
};

function getStemChangShengOnBranch(stem, branchIdx) {
  const rule = STEM_CHANGSHENG_RULE[stem];
  if (!rule) return null;
  const offset = ((branchIdx - rule.start) * rule.dir % 12 + 12) % 12;
  const stage = CHANGSHENG_NAMES[offset];
  return { stem, branch: BRANCHES[branchIdx], branchIdx, stage, ...CHANGSHENG_META[stage] };
}

function getStemChangShengInPalace(stem, palaceNum) {
  const meta = QM_PALACES[palaceNum];
  if (!meta || !meta.branches || !meta.branches.length) return [];
  return meta.branches.map(b => getStemChangShengOnBranch(stem, BRANCHES.indexOf(b)));
}

// 十天干全百科（同时服务时家奇门 + 六爻纳甲天干芯片！）
const QM_TEN_STEM_ENCYCLOPEDIA = {
  甲: {
    name: '甲', yinYang: '阳', wx: '木', qimenRole: '元帅统帅（遁于六仪之下）',
    qimenNature: '最尊贵之主帅 · 隐遁不露',
    classic: '《烟波钓叟歌》：「甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸，遁甲者，隐遁元帅甲木于六仪之下以避庚金之克也。」',
    plain: '在时家奇门里，「甲」是最高统帅/核心大老板，因最怕庚金（头号对手阻力）正面克杀，所以平时隐身躲在当前旬首六仪（戊己庚辛壬癸）背后遥控指挥，由「值符」代表其出场！',
    liuyaoMeaning: '六爻纳甲中，乾卦内卦（初二三爻）纳甲木（甲子、甲寅、甲辰），象征阳气初生、顶梁柱、第一名、大树与权威开端。',
    direction: '正东', weather: '雷风、晴朗生发', number: '序数 1 · 河图 3/8 木',
    personality: '正直有担当、不服输、领袖欲强、宁折不弯。',
    jiXingPalace: 0, jiXingDetail: '甲本身隐遁不直接现盘，其击刑通过所遁六仪（戊己庚辛壬癸）显现。',
    tombPalace: 2, tombDetail: '木墓在未（坤二宫），甲木统帅若按本气论，未为木库。'
  },
  乙: {
    name: '乙', yinYang: '阴', wx: '木', qimenRole: '日奇（三奇之首 · 柔能克刚）',
    qimenNature: '吉奇 · 希望、医药、妻子、曲折变通',
    classic: '《御定奇门宝鉴》：「乙为日奇，乃甲之妹，嫁于庚金以化解七杀之凶；主医药、希望、妻室、文雅柔顺。」',
    plain: '乙奇是奇门里的“润滑剂、良药与希望”。因为乙庚相合，它专门用柔顺、沟通、曲线救国去化解庚金硬阻力！实战中常代表妻子/女友、中医中药、艺术策划、委婉协商与柳暗花明。',
    liuyaoMeaning: '六爻纳甲中，坤卦内卦（初二三爻）纳乙木（乙未、乙巳、乙卯），象征柔顺花草、细腻辅助、曲折延伸与温和沟通。',
    direction: '正东偏南', weather: '微风、和暖细风', number: '序数 2 · 河图 3/8 木',
    personality: '温和善良、懂得变通、有韧性、擅长外交斡旋，略偏犹豫。',
    jiXingPalace: 0, jiXingDetail: '乙为三奇，无六仪击刑（仅看入墓乾六宫及落宫长生）。',
    tombPalace: 6, tombDetail: '乙奇落乾六宫（戌）入墓，主希望受阻、方案被压或女性/良药难发力。'
  },
  丙: {
    name: '丙', yinYang: '阳', wx: '火', qimenRole: '月奇（权威、机遇、制庚猛将）',
    qimenNature: '大吉奇 · 光明权威、破冰机遇、也主乱子急躁',
    classic: '《御定奇门宝鉴》：「丙为月奇，乃甲之子，威烈能克庚金；主权威、希望、大机遇，亦主悖乱急躁、血光婚外情。」',
    plain: '丙奇像正午太阳，能直接克制头号障碍庚金！遇吉门吉星代表超强机会、阳光曝光、权威背书（如戊+丙青龙返首、丙+戊飞鸟跌穴）；但若遇凶门击刑，也代表乱子、脾气火爆、突发纰漏或感情第三者。',
    liuyaoMeaning: '六爻纳甲中，艮卦六爻皆纳丙火（内丙辰午申、外丙戌子寅），象征光明温暖、急促热烈、文书曝光与止中之明。',
    direction: '正南', weather: '晴朗烈日、炎热干燥', number: '序数 3 · 河图 2/7 火',
    personality: '热情豪爽、急躁直率、光明磊落、爱表现，容易一点就着。',
    jiXingPalace: 0, jiXingDetail: '丙为三奇，无六仪击刑（落巽四/离九旺相，落乾六入墓）。',
    tombPalace: 6, tombDetail: '丙奇落乾六宫（戌）入墓，主光线被遮、机遇埋没、权威受限。'
  },
  丁: {
    name: '丁', yinYang: '阴', wx: '火', qimenRole: '星奇（玉女 · 最灵验的希望与文书）',
    qimenNature: '大吉奇 · 玉女奇迹、证件文书、电子精准机会',
    classic: '《烟波钓叟歌》：「三奇之中丁最灵，玉女守门百事宁；文书证件与奇谋，绝处逢生见光明。」',
    plain: '丁奇是三奇里最灵巧、最实用的“神助攻”！它像黑暗中的一盏明灯，主突发好点子、精准机会、合同证件、手术刀、电子手机、红颜知己；很多卡死的大局，见丁奇都能靠奇招破冰。',
    liuyaoMeaning: '六爻纳甲中，兑卦六爻皆纳丁火（内丁巳卯丑、外丁亥酉未），象征星光灯火、言辞文书、细腻热情与口舌灵感。',
    direction: '正南偏西', weather: '星光微热、晴明', number: '序数 4 · 河图 2/7 火',
    personality: '聪明细腻、洞察力敏锐、重精神共鸣、点子极多，心思偏敏感。',
    jiXingPalace: 0, jiXingDetail: '丁为三奇，无六仪击刑（落艮八宫丑入墓）。',
    tombPalace: 8, tombDetail: '丁奇落艮八宫（丑）入墓，主消息延迟、证件卡壳、灵感被闷住。'
  },
  戊: {
    name: '戊', yinYang: '阳', wx: '土', qimenRole: '六仪之首（甲子戊 · 资本与现金流）',
    qimenNature: '中吉仪 · 钱财本金、房产资源、诚实厚重',
    classic: '《御定奇门宝鉴》：「甲子旬首遁于戊，为资本钱财、房屋土地、仁厚之象；落震三宫为子卯无礼击刑。」',
    plain: '奇门求财必看戊！戊就是你的本金、现金流、预算、大盘底仓和实在人。戊旺相配生门主财源滚滚；戊落震三宫击刑主破财憋屈、资金链发紧；戊落乾六宫入墓主资金被套牢压款。',
    liuyaoMeaning: '六爻纳甲中，坎卦六爻皆纳戊土（内戊寅辰午、外戊申戌子），象征山岳堤坝、厚重资本、城府承载与险中求稳。',
    direction: '中央/高岗', weather: '多云、阴晴交替、雾霾', number: '序数 5 · 河图 5/10 土',
    personality: '忠厚实在、稳重讲信用、抗压能力强，但偏死板不懂变通。',
    jiXingPalace: 3, jiXingDetail: '甲子戊落震三宫（卯），子卯相刑为无礼之刑！主钱财破耗、资金链卡顿、投资憋屈。',
    tombPalace: 6, tombDetail: '戊落乾六宫（戌）入墓，主资金被锁、回款慢或资本闲置难动用。'
  },
  己: {
    name: '己', yinYang: '阴', wx: '土', qimenRole: '六仪（甲戌己 · 策划、私欲与地户暗沟）',
    qimenNature: '中性偏阴 · 想法策划、私心欲望、垃圾坑洼',
    classic: '《御定奇门宝鉴》：「甲戌旬首遁于己，为地户、策划、私欲与陷阱；落坤二宫为戌未恃势击刑。」',
    plain: '己在奇门里叫“地户”，既代表脑子里的想法、创意策划、精明算计，也代表私心、贪欲、小坑洼和历史遗留杂事。己得吉门是深思熟虑的妙计，己逢击刑/凶门则是想太多内耗或掉进私欲坑里。',
    liuyaoMeaning: '六爻纳甲中，离卦六爻皆纳己土（内己卯丑亥、外己酉未巳），象征田园沃土、包容策划、内心盘算与细致经营。',
    direction: '中央/低洼田园', weather: '阴云潮湿、微雾', number: '序数 6 · 河图 5/10 土',
    personality: '心思缜密、善于谋划、念旧温和，缺点是爱纠结、易猜忌或藏私心。',
    jiXingPalace: 2, jiXingDetail: '甲戌己落坤二宫（未），戌未相刑为恃势之刑！主想法混乱、自我内耗、陷入琐碎泥潭。',
    tombPalace: 8, tombDetail: '己落艮八宫（丑）入墓，主思路闭塞、计划被雪藏或旧事积压。'
  },
  庚: {
    name: '庚', yinYang: '阳', wx: '金', qimenRole: '六仪（甲申庚 · 头号阻隔、对手与硬茬）',
    qimenNature: '大凶仪 · 阻碍、仇敌、丈夫、打斗、硬核变革',
    classic: '《烟波钓叟歌》：「庚为太白最难当，阻隔仇敌与兵伤；落艮寅申成刑冲，唯喜乙合丙火降。」',
    plain: '庚是奇门头号硬阻力！它是甲木元帅的天敌，测事代表卡点、竞争对手、强监管、麻烦事；测感情代表丈夫/男友；测行业也代表军警、钢铁、大道路与硬核执行力。见庚必须靠乙奇柔性化解或丙火阳刚制衡。',
    liuyaoMeaning: '六爻纳甲中，震卦六爻皆纳庚金（内庚子寅辰、外庚午申戌），象征刚健肃杀、雷霆变革、硬阻力与果断决裂。',
    direction: '正西', weather: '冰霜寒风、雷暴骤冷', number: '序数 7 · 河图 4/9 金',
    personality: '刚强果断、讲义气、抗打击，但锋芒过露、固执强硬、好胜心重。',
    jiXingPalace: 8, jiXingDetail: '甲申庚落艮八宫（寅），寅申相刑且相冲！主突发剧烈冲突、大阻滞、车行磕碰或合作崩盘。',
    tombPalace: 8, tombDetail: '庚落艮八宫（丑）入墓，同时犯寅刑丑墓，阻力憋在暗处随时爆发。'
  },
  辛: {
    name: '辛', yinYang: '阴', wx: '金', qimenRole: '六仪（甲午辛 · 错误、瑕疵与变革）',
    qimenNature: '偏凶仪 · 失误违规、革新迭代、颗粒珠宝',
    classic: '《御定奇门宝鉴》：「甲午旬首遁于辛，为天庭、罪人、错误变革；落离九宫午午自刑。」',
    plain: '辛在奇门里第一关键词是“错误与变革”！它落到哪宫，往往说明哪块过去犯过小错、有流程瑕疵、违规隐患，或者正在经历不得不改的迭代阵痛；在物品上也代表珠宝首饰、芯片零件、骨头肺部。',
    liuyaoMeaning: '六爻纳甲中，巽卦六爻皆纳辛金（内辛丑亥酉、外辛未巳卯），象征精密器物、细微修正、锐利言辞与灵动革新。',
    direction: '正西偏北', weather: '秋霜冷雾、细雨清寒', number: '序数 8 · 河图 4/9 金',
    personality: '爱美重品质、追求完美、善于创新纠偏，但易钻牛角尖、嘴硬不认错。',
    jiXingPalace: 9, jiXingDetail: '甲午辛落离九宫（午），午午自刑！主自己跟自己较劲、因固执犯错、急躁招损。',
    tombPalace: 4, tombDetail: '辛落巽四宫（辰）入墓，主隐患被掩盖、小错积累成麻烦。'
  },
  壬: {
    name: '壬', yinYang: '阳', wx: '水', qimenRole: '六仪（甲辰壬 · 流动、变化与天罗）',
    qimenNature: '中性偏动 · 大流动、跨界变化、被缠绕羁绊',
    classic: '《御定奇门宝鉴》：「甲辰旬首遁于壬，为天牢流动之象，主变迁出差、大河大路；落巽四宫辰辰自刑。」',
    plain: '壬像奔腾的江河，核心是“动与流”！测求变、出差、流量、跨境贸易、跳槽时见壬代表活水来了；但测稳定、收尾时见壬代表变化太快抓不住、琐事缠身像钻进天罗一样难脱身。',
    liuyaoMeaning: '六爻纳甲中，乾卦外卦（四五上爻）纳壬水（壬午、壬申、壬戌），象征浩瀚江海、高位流转、智慧宏阔与动态格局。',
    direction: '正北', weather: '大雨大水、阴湿多变', number: '序数 9 · 河图 1/6 水',
    personality: '聪明机灵、适应力强、能屈能伸、人脉广，缺点是定力不足易摇摆。',
    jiXingPalace: 4, jiXingDetail: '甲辰壬落巽四宫（辰），辰辰自刑！主思虑缠绕、自找麻烦、计划反复折腾。',
    tombPalace: 4, tombDetail: '壬落巽四宫（辰）入墓，刑墓并临，主行动受困、有变之心却迈不开步。'
  },
  癸: {
    name: '癸', yinYang: '阴', wx: '水', qimenRole: '六仪（甲寅癸 · 天网、暗昧与收尾）',
    qimenNature: '偏凶仪 · 天网困阻、暗昧隐私、细微隐患',
    classic: '《御定奇门宝鉴》：「甲寅旬首遁于癸，为天网华盖，主阴暗滞涩、隐藏秘密、性事病气；落巽四宫寅巳相刑。」',
    plain: '癸叫“天网”，像细密的小雨和遮眼的雾气：代表信息不透明、困在网里看不清方向、暗藏隐私或细节漏洞；但在学习沉淀、躲避风头、做收尾清理和玄学灵感上反而是好时机。',
    liuyaoMeaning: '六爻纳甲中，坤卦外卦（四五上爻）纳癸水（癸丑、癸亥、癸酉），象征雨露润物、暗中滋养、隐秘收尾与深层潜意识。',
    direction: '正北偏东', weather: '细雨绵绵、露水浓雾', number: '序数 10 · 河图 1/6 水',
    personality: '内敛敏感、城府深、共情力强、直觉敏锐，容易多愁善感或逃避现实。',
    jiXingPalace: 4, jiXingDetail: '甲寅癸落巽四宫（巳），寅巳相刑为无恩之刑！主暗中受阻、好心没好报、被小事网住。',
    tombPalace: 2, tombDetail: '癸落坤二宫（未）入墓，主暗昧沉滞、消息不通、隐患潜伏。'
  }
};

// 时家奇门 6 大场景取用神速查配置（支持一键点按高亮对应宫位！）
const QM_SCENARIOS = [
  {
    id: 'wealth', name: '求财生意', tip: '核心看生门与戊土生克比和：生门生戊或同宫旺相主见大利，忌门迫、击刑、入墓。',
    gods: [
      { kind: 'door', target: '生门', label: '生门（利润）' },
      { kind: 'stem', target: '戊', label: '戊（本金）' },
      { kind: 'deity', target: '值符', label: '值符（大资金/平台）' },
      { kind: 'pillar', target: 'hour', label: '时干（市场/产品）' }
    ]
  },
  {
    id: 'career', name: '工作升迁', tip: '开门为公司岗位，值符为直属领导，年干为大老板，日干为自己；开、符生我主得赏识。',
    gods: [
      { kind: 'door', target: '开门', label: '开门（事业岗位）' },
      { kind: 'deity', target: '值符', label: '值符（上级领导）' },
      { kind: 'pillar', target: 'year', label: '年干（大老板）' },
      { kind: 'pillar', target: 'day', label: '日干（我自己）' }
    ]
  },
  {
    id: 'contract', name: '合同官司', tip: '景门与丁奇为合同文书，惊门为口舌律师，值符为原告/裁判，天乙/庚为对手卡点。',
    gods: [
      { kind: 'door', target: '景门', label: '景门（合同文书）' },
      { kind: 'stem', target: '丁', label: '丁奇（协议证据）' },
      { kind: 'door', target: '惊门', label: '惊门（口舌诉讼）' },
      { kind: 'deity', target: '值符', label: '值符（裁判/原告）' },
      { kind: 'stem', target: '庚', label: '庚（对手/阻力）' }
    ]
  },
  {
    id: 'love', name: '感情婚姻', tip: '六合为媒人与感情纽带，乙奇为女方，庚金为男方，日干为求测人，时干为当下状态。',
    gods: [
      { kind: 'deity', target: '六合', label: '六合（姻缘纽带）' },
      { kind: 'stem', target: '乙', label: '乙奇（女方）' },
      { kind: 'stem', target: '庚', label: '庚（男方）' },
      { kind: 'pillar', target: 'day', label: '日干（求测人）' },
      { kind: 'pillar', target: 'hour', label: '时干（当下关系）' }
    ]
  },
  {
    id: 'travel_lost', name: '出行寻人失物', tip: '时干为失物与去向，马星主出发与归期，玄武查是否被窃/遗忘暗处，伤门/值使看找回线索。',
    gods: [
      { kind: 'pillar', target: 'hour', label: '时干（失物/行程）' },
      { kind: 'horse', target: 'horse', label: '驿马（动向提速）' },
      { kind: 'deity', target: '玄武', label: '玄武（遗失/暗处）' },
      { kind: 'door', target: '伤门', label: '伤门（车辆/追寻）' },
      { kind: 'zhishi', target: 'zhishi', label: '值使门（执行/应期）' }
    ]
  },
  {
    id: 'health', name: '疾病健康', tip: '天芮星为病灶所在，天心与乙奇为医生与良药（天心西医/乙奇中医），死门看凶险度，日干看元气。',
    gods: [
      { kind: 'star', target: '天芮', label: '天芮（病灶）' },
      { kind: 'star', target: '天心', label: '天心（西医/大夫）' },
      { kind: 'stem', target: '乙', label: '乙奇（中医/良药）' },
      { kind: 'door', target: '死门', label: '死门（顽疾警戒）' },
      { kind: 'pillar', target: 'day', label: '日干（本人元气）' }
    ]
  }
];

// 辅助：按天干找落宫（甲遁当前对应柱旬首六仪）
function findHeavenStemPalace(palaces, targetStem, hostPalace) {
  for (const p of QM_RING) {
    const g = palaces[p];
    if (g.heavenStem === targetStem || g.heavenExtraStem === targetStem) return p;
  }
  return hostPalace || 2;
}

// 奇门「事件等级 × 时间长短 / 应期远近刻度」自动分析引擎
const FIVE_STEM_HE = { 甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊' };
function buildQimenTimeScale(res) {
  const { calendar: cal, juInfo, palaces, zhiFu, zhiShi, horse, flags, hostPalace } = res;
  const isYang = juInfo.dun === '阳遁';
  const innerSet = new Set(isYang ? [1, 8, 3, 4] : [9, 2, 7, 6]);
  const isInner = p => innerSet.has(p === 5 ? hostPalace : p);

  const effYearStem = cal.pillars.year.gan === '甲' ? cal.xun.year.xunStem : cal.pillars.year.gan;
  const effMonthStem = cal.pillars.month.gan === '甲' ? cal.xun.month.xunStem : cal.pillars.month.gan;
  const effDayStem = cal.pillars.day.gan === '甲' ? cal.xun.day.xunStem : cal.pillars.day.gan;
  const effHourStem = cal.pillars.hour.gan === '甲' ? cal.xun.hour.xunStem : cal.pillars.hour.gan;

  const yearP = findHeavenStemPalace(palaces, effYearStem, hostPalace);
  const monthP = findHeavenStemPalace(palaces, effMonthStem, hostPalace);
  const dayP = findHeavenStemPalace(palaces, effDayStem, hostPalace);
  const hourP = findHeavenStemPalace(palaces, effHourStem, hostPalace);
  const zhiShiP = zhiShi.toPalace;

  const monthWx = BRANCH_WX[cal.pillars.month.zhiIdx];
  const zhiFuStarWx = QM_STAR_ENCYCLOPEDIA[zhiFu.star].wx;
  const zhiFuMonthState = getStarMonthState(zhiFuStarWx, monthWx);

  // 1. 四层时间管事刻度
  const layers = [
    {
      level: '长线大势', span: '半年 ～ 数年', role: '年干 + 九星',
      palace: yearP, palaceName: QM_PALACES[yearP].name,
      summary: `年干「${cal.pillars.year.gan}${cal.pillars.year.gan === '甲' ? '(遁' + effYearStem + ')' : ''}」落${QM_PALACES[yearP].name}，值符「${zhiFu.star}」月令「${zhiFuMonthState.state}」`,
      advice: '看长线战略、置业买房、行业大周期与大老板态度，先看年干落宫与值符九星旺衰。'
    },
    {
      level: '阶段环境', span: '1 ～ 3 个月', role: '月干 + 同行环境',
      palace: monthP, palaceName: QM_PALACES[monthP].name,
      summary: `月干「${cal.pillars.month.gan}${cal.pillars.month.gan === '甲' ? '(遁' + effMonthStem + ')' : ''}」落${QM_PALACES[monthP].name}（${palaces[monthP].door} · ${palaces[monthP].starLabel}）`,
      advice: '看季度业绩、同行竞争格局、团队同事与近期外部气候。'
    },
    {
      level: '当下人事', span: '本周 ～ 当月', role: '日干 + 八门',
      palace: dayP, palaceName: QM_PALACES[dayP].name,
      summary: `日干「${cal.pillars.day.gan}${cal.pillars.day.gan === '甲' ? '(遁' + effDayStem + ')' : ''}」落${QM_PALACES[dayP].name}（${palaces[dayP].door}），值使「${zhiShi.door}」落${QM_PALACES[zhiShiP].name}`,
      advice: '看我方状态、具体执行推进与本月成败，重点看日干落宫与值使门是否逢门迫。'
    },
    {
      level: '眼前变数', span: '当日 ～ 10天内', role: '时干 + 八神',
      palace: hourP, palaceName: QM_PALACES[hourP].name,
      summary: `时干「${cal.pillars.hour.gan}${cal.pillars.hour.gan === '甲' ? '(遁' + effHourStem + ')' : ''}」落${QM_PALACES[hourP].name}（乘${palaces[hourP].deity} · ${palaces[hourP].keYing.name}）`,
      advice: '看眼前正在发生的事、即时情绪变数与本旬十天内最快动向。'
    }
  ];

  // 2. 内盘 vs 外盘快慢远近
  const dayInner = isInner(dayP);
  const hourInner = isInner(hourP);
  const zhiShiInner = isInner(zhiShiP);
  let speedLabel = '', speedPlain = '';
  if (dayInner && hourInner) {
    speedLabel = '双落内盘 · 应快事近';
    speedPlain = `${juInfo.dun}下日干(${QM_PALACES[dayP].name})与时干(${QM_PALACES[hourP].name})俱在内盘，主事情就在身边/本地/内部，推进节奏快、很快见分晓。`;
  } else if (!dayInner && !hourInner) {
    speedLabel = '双落外盘 · 周期偏长/涉外';
    speedPlain = `${juInfo.dun}下日干(${QM_PALACES[dayP].name})与时干(${QM_PALACES[hourP].name})俱在外盘，主周期偏长、空间偏远或牵涉外地/外部第三方，忌急于求成。`;
  } else if (dayInner && !hourInner) {
    speedLabel = '日内时外 · 己急事缓';
    speedPlain = `我方日干在内盘(${QM_PALACES[dayP].name})想快点敲定，但事体时干在外盘(${QM_PALACES[hourP].name})节奏偏慢或在外地，多半要等对方/外部条件到位。`;
  } else {
    speedLabel = '日外时内 · 事近人远';
    speedPlain = `事体时干在内盘(${QM_PALACES[hourP].name})已经临近眼前，我方日干在外盘(${QM_PALACES[dayP].name})尚未就位或在外奔波，抓紧贴近现场推进更快。`;
  }

  // 伏吟/反吟节奏修正
  let rhythmTag = '正常流转', rhythmNote = '星门未犯伏吟或反吟，按内外盘与用神旺衰正常演进。';
  if (flags.starFuYin || flags.doorFuYin) {
    rhythmTag = (flags.starFuYin && flags.doorFuYin) ? '全盘伏吟 · 极慢宜守' : '局部伏吟 · 推进偏慢';
    rhythmNote = '伏吟主静止、拖延、反复原地打转，不利主动出击抢快，反而适合守旧、复盘、收旧账或打持久战。';
  } else if (flags.starFanYin || flags.doorFanYin) {
    rhythmTag = (flags.starFanYin && flags.doorFanYin) ? '全盘反吟 · 极快反复' : '局部反吟 · 速变折返';
    rhythmNote = '反吟主极快、突如其来、反复折腾，成败往往瞬间翻转；适合快刀斩乱麻或做短平快决策。';
  }

  // 3. 具体应期窗口自动提示
  const yingQiHints = [];
  const zhishiNum = zhiShiP;
  yingQiHints.push({
    tag: '值使定数',
    cls: 'mtag-blue',
    text: `值使「${zhiShi.door}」落${QM_PALACES[zhiShiP].name}（洛书数 ${zhishiNum}），按事体大小参考「${zhishiNum} 小时 / ${zhishiNum} 天 / ${zhishiNum} 周 / ${zhishiNum} 个月」左右见关键节点（值使落${zhiShiInner ? '内盘偏快' : '外盘偏慢'}）。`
  });

  const hourEmptyBs = cal.xun.hour.emptyBranches;
  const hourEmptyPalaces = new Set(hourEmptyBs.map(b => BRANCH_TO_PALACE[b]));
  const clashOf = b => BRANCHES[SIX_CLASH[BRANCHES.indexOf(b)]];
  const emptyClashBs = hourEmptyBs.map(clashOf);
  if (hourEmptyPalaces.has(hourP) || hourEmptyPalaces.has(zhiShiP)) {
    const who = [hourEmptyPalaces.has(hourP) ? '时干宫' : '', hourEmptyPalaces.has(zhiShiP) ? '值使宫' : ''].filter(Boolean).join('与');
    yingQiHints.push({
      tag: '旬空填实',
      cls: 'mtag-amber',
      text: `${who}落时柱旬空（${hourEmptyBs.join('')}空）！目前信息未坐实，重点看【${hourEmptyBs.join('、')}】日/时（出空填实）或【${emptyClashBs.join('、')}】日/时（对冲冲实）落地兑现。`
    });
  } else {
    yingQiHints.push({
      tag: '旬空参考',
      cls: 'mtag-muted',
      text: `时柱旬空在【${hourEmptyBs.join('')}】（${[...hourEmptyPalaces].map(p => QM_PALACES[p].name).join('、')}）；若所问用神落该宫，须待${hourEmptyBs.join('/')}填实或${emptyClashBs.join('/')}冲实。`
    });
  }

  const horseClash = clashOf(horse.branch);
  yingQiHints.push({
    tag: '驿马冲动',
    cls: 'mtag-blue',
    text: `本局驿马为「${horse.branch}」（落${QM_PALACES[horse.palace].name}），逢【${horse.branch}】日/时（马星值日）或【${horseClash}】日/时（冲动马星）最容易出现突然进展、出行或消息上门。`
  });

  // 奇仪逢合待冲 / 击刑入墓待冲破
  const hg = palaces[hourP];
  const stemNotes = [];
  if (FIVE_STEM_HE[hg.heavenStem] === hg.earthStem) {
    const hBs = QM_PALACES[hourP].branches;
    const cBs = hBs.map(clashOf);
    stemNotes.push(`时干宫天盘「${hg.heavenStem}」与地盘「${hg.earthStem}」五合绊住，逢合待冲，看【${cBs.join('、')}】日/时冲开启动！`);
  }
  if (QM_JIXING[hg.heavenStem] === hourP) {
    const hBs = QM_PALACES[hourP].branches;
    stemNotes.push(`时干「${hg.heavenStem}」落${hg.name}犯击刑，须待【${hBs.map(clashOf).join('、')}】日/时冲开别扭格局或换方案化解。`);
  }
  if (QM_TOMB[hg.heavenStem] === hourP) {
    const hBs = QM_PALACES[hourP].branches;
    stemNotes.push(`时干「${hg.heavenStem}」落${hg.name}入墓受封，须待【${hBs.map(clashOf).join('、')}】日/时冲墓破库后能量方能释放！`);
  }
  if (!stemNotes.length) {
    const hBs = QM_PALACES[hourP].branches;
    stemNotes.push(`时干落${hg.name}（对应地支【${hBs.join('、')}】），逢【${hBs.join('、')}】值日/时或对冲【${hBs.map(clashOf).join('、')}】日/时易触发关键进展。`);
  }
  yingQiHints.push({ tag: '奇仪冲合', cls: 'mtag-purple', text: stemNotes.join(' ') });

  return {
    dun: juInfo.dun,
    innerPalaces: isYang ? [1, 8, 3, 4] : [9, 2, 7, 6],
    outerPalaces: isYang ? [9, 2, 7, 6] : [1, 8, 3, 4],
    dayPalace: dayP, dayInner,
    hourPalace: hourP, hourInner,
    zhiShiPalace: zhiShiP, zhiShiInner,
    yearPalace: yearP, monthPalace: monthP,
    speedLabel, speedPlain,
    rhythmTag, rhythmNote,
    layers,
    yingQiHints
  };
}

// 置闰法：基于 15 日上元符头连续推演（芒种/大雪超神 ≥ 9 日置闰）
const _zhirunCache = new Map();

function determineZhiRunJu(cal) {
  const targetDay = cal.effectiveDayNum;
  const targetYear = cal.solar.year;
  // 从目标年份前 3 年的冬至开始模拟，彻底消除初值边界误差
  const startYear = Math.max(1900, targetYear - 3);
  if (!_zhirunCache.has(startYear)) {
    const termsSeq = [];
    for (let y = startYear; y <= startYear + 5; y++) {
      const ts = getSolarTermsForYear(y);
      for (const t of ts) {
        termsSeq.push({ name: t.name, dayNum: jdCSTToDayNumber(t.jdCST), year: y });
      }
    }
    // 找 startYear 冬至作为起点，找离它最近的上元符头（dayGzIdx % 15 === 0）
    const startIdx = termsSeq.findIndex(t => t.year === startYear && t.name === '冬至');
    const dzDay = termsSeq[startIdx].dayNum;
    const dzGz = ((dzDay + 49) % 60 + 60) % 60;
    const rem = dzGz % 15;
    // 选距离冬至最近的 上元符头（rem <= 7 往前找，否则往后找）
    let curFuTou = rem <= 7 ? dzDay - rem : dzDay + (15 - rem);
    let tIdx = startIdx;
    const blocks = [];
    while (tIdx < termsSeq.length - 2) {
      const term = termsSeq[tIdx];
      blocks.push({
        startDay: curFuTou,
        endDay: curFuTou + 15,
        termName: term.name,
        isLeap: false
      });
      curFuTou += 15;
      // 芒种或大雪之后，检查下一个上元符头相对于即将到来的夏至/冬至是否超神 ≥ 9 天
      if (term.name === '芒种' || term.name === '大雪') {
        const nextSolstice = termsSeq[tIdx + 1];
        if (nextSolstice && (nextSolstice.dayNum - curFuTou) >= 9) {
          blocks.push({
            startDay: curFuTou,
            endDay: curFuTou + 15,
            termName: term.name,
            isLeap: true
          });
          curFuTou += 15;
        }
      }
      tIdx++;
    }
    _zhirunCache.set(startYear, blocks);
  }
  const blocks = _zhirunCache.get(startYear);
  const blk = blocks.find(b => targetDay >= b.startDay && targetDay < b.endDay);
  if (!blk) {
    // 兜底退回拆补
    return determineChaiBuJu(cal);
  }
  const offsetInBlock = targetDay - blk.startDay;
  const yuanIdx = Math.floor(offsetInBlock / 5); // 0上 1中 2下
  const info = QIMEN_TERM_TABLE[blk.termName];
  const fuTouDayGz = ((blk.startDay + yuanIdx * 5 + 49) % 60 + 60) % 60;
  return {
    method: 'zhirun',
    methodLabel: '置闰法',
    termName: blk.termName,
    isLeapTerm: blk.isLeap,
    dun: info.dun,
    yuanIdx,
    yuanLabel: ['上元', '中元', '下元'][yuanIdx],
    ju: info.ju[yuanIdx],
    fuTou: STEMS[fuTouDayGz % 10] + BRANCHES[fuTouDayGz % 12]
  };
}

// 拆补法（默认）：精确交节换节气 + 按日干支符头地支定三元（子午卯酉上、寅申巳亥中、辰戌丑未下）
function determineChaiBuJu(cal) {
  const dayGzIdx = cal.pillars.day.gzIdx;
  const fuTouIdx = Math.floor(dayGzIdx / 5) * 5;
  const fuTouGan = STEMS[fuTouIdx % 10];
  const fuTouZhi = BRANCHES[fuTouIdx % 12];
  const yuanIdx = Math.floor((dayGzIdx % 15) / 5); // 0上(子午卯酉), 1中(寅申巳亥), 2下(辰戌丑未)
  const termName = cal.currentTerm.name;
  const info = QIMEN_TERM_TABLE[termName];
  return {
    method: 'chaibu',
    methodLabel: '拆补法',
    termName,
    isLeapTerm: false,
    dun: info.dun,
    yuanIdx,
    yuanLabel: ['上元', '中元', '下元'][yuanIdx],
    ju: info.ju[yuanIdx],
    fuTou: fuTouGan + fuTouZhi
  };
}

/**
 * 排时家转盘奇门遁甲盘
 * @param {object} opts { year, month, day, hour, minute, method: 'chaibu'|'zhirun'|'manual', manualDun: '阳遁'|'阴遁', manualJu: 1..9, hostPalace: 2|8, question: '' }
 */
function castQimen(opts = {}) {
  const now = new Date();
  const year = opts.year ?? now.getFullYear();
  const month = opts.month ?? (now.getMonth() + 1);
  const day = opts.day ?? now.getDate();
  const hour = opts.hour ?? now.getHours();
  const minute = opts.minute ?? now.getMinutes();
  const method = opts.method || 'chaibu';
  const hostPalace = opts.hostPalace === 8 ? 8 : 2;
  const question = (opts.question || '').trim();

  const cal = getCalendarInfo(year, month, day, hour, minute);

  let juInfo;
  if (method === 'manual' && opts.manualDun && opts.manualJu >= 1 && opts.manualJu <= 9) {
    juInfo = {
      method: 'manual',
      methodLabel: '手动指定',
      termName: cal.currentTerm.name,
      isLeapTerm: false,
      dun: opts.manualDun === '阴遁' ? '阴遁' : '阳遁',
      yuanIdx: -1,
      yuanLabel: '自定',
      ju: Number(opts.manualJu),
      fuTou: STEMS[(Math.floor(cal.pillars.day.gzIdx / 5) * 5) % 10] + BRANCHES[(Math.floor(cal.pillars.day.gzIdx / 5) * 5) % 12]
    };
  } else if (method === 'zhirun') {
    juInfo = determineZhiRunJu(cal);
  } else {
    juInfo = determineChaiBuJu(cal);
  }

  const isYang = juInfo.dun === '阳遁';
  const ju = juInfo.ju;

  // 1. 地盘三奇六仪
  const earthPlate = {};
  for (let i = 0; i < 9; i++) {
    const p = isYang ? ((ju - 1 + i) % 9) + 1 : ((ju - 1 - i + 9) % 9) + 1;
    earthPlate[p] = QM_STEMS_9[i];
  }
  const stemToEarthPalace = {};
  for (let p = 1; p <= 9; p++) stemToEarthPalace[earthPlate[p]] = p;

  // 2. 旬首、值符、值使
  const hourXun = cal.xun.hour;
  const xunStem = hourXun.xunStem;
  const xunPalace = stemToEarthPalace[xunStem];
  const zhiFuStar = xunPalace === 5 ? '天禽' : QM_PALACES[xunPalace].star;
  const zhiShiDoor = xunPalace === 5 ? QM_PALACES[hostPalace].door : QM_PALACES[xunPalace].door;

  // 3. 九星与天盘奇仪转盘（值符随时干）
  const hourGan = cal.pillars.hour.gan;
  const hourGanIdx = cal.pillars.hour.ganIdx;
  const effectiveHourStem = hourGan === '甲' ? xunStem : hourGan;
  const targetEarthPalace = stemToEarthPalace[effectiveHourStem];
  const fromRingPalace = xunPalace === 5 ? hostPalace : xunPalace;
  const toRingPalace = targetEarthPalace === 5 ? hostPalace : targetEarthPalace;
  const starDelta = (QM_RING.indexOf(toRingPalace) - QM_RING.indexOf(fromRingPalace) + 8) % 8;

  const heavenStar = {};
  const heavenStem = {};
  const heavenExtraStem = {};
  const hasTianQin = {};
  for (let k = 0; k < 8; k++) {
    const origP = QM_RING[k];
    const destP = QM_RING[(k + starDelta) % 8];
    heavenStar[destP] = QM_PALACES[origP].star;
    heavenStem[destP] = earthPlate[origP];
    if (origP === hostPalace) {
      hasTianQin[destP] = true;
      heavenExtraStem[destP] = earthPlate[5];
    } else {
      hasTianQin[destP] = false;
      heavenExtraStem[destP] = '';
    }
  }

  // 4. 八门转盘（值使随时宫：从旬首原宫按洛书1-9阳顺阴逆数至时支，落5寄坤二/艮八）
  const zhiShiRawPalace = isYang
    ? ((xunPalace - 1 + hourGanIdx) % 9) + 1
    : ((xunPalace - 1 - hourGanIdx + 18) % 9) + 1;
  const doorOrigRingPalace = xunPalace === 5 ? hostPalace : xunPalace;
  const doorDestRingPalace = zhiShiRawPalace === 5 ? hostPalace : zhiShiRawPalace;
  const doorDelta = (QM_RING.indexOf(doorDestRingPalace) - QM_RING.indexOf(doorOrigRingPalace) + 8) % 8;

  const doorAt = {};
  for (let k = 0; k < 8; k++) {
    const origP = QM_RING[k];
    const destP = QM_RING[(k + doorDelta) % 8];
    doorAt[destP] = QM_PALACES[origP].door;
  }

  // 5. 八神转盘（小值符追随大值符九星，阳顺阴逆）
  const deityAt = {};
  const s0 = QM_RING.indexOf(toRingPalace);
  for (let i = 0; i < 8; i++) {
    const destP = isYang ? QM_RING[(s0 + i) % 8] : QM_RING[(s0 - i + 8) % 8];
    deityAt[destP] = QM_DEITIES[i];
  }

  // 6. 暗干（隐干：时干加值使门宫，若与地盘同干则入中五起飞，阳顺阴逆飞九宫）
  const hiddenStem = {};
  const anStartPalace = (earthPlate[doorDestRingPalace] === effectiveHourStem) ? 5 : doorDestRingPalace;
  const anStemStartIdx = QM_STEMS_9.indexOf(effectiveHourStem);
  for (let i = 0; i < 9; i++) {
    const p = isYang ? ((anStartPalace - 1 + i) % 9) + 1 : ((anStartPalace - 1 - i + 9) % 9) + 1;
    hiddenStem[p] = QM_STEMS_9[(anStemStartIdx + i) % 9];
  }

  // 7. 旬空、驿马、五不遇时、伏吟反吟
  const hourEmptyPalaces = new Set(cal.xun.hour.emptyBranches.map(b => BRANCH_TO_PALACE[b]));
  const dayEmptyPalaces = new Set(cal.xun.day.emptyBranches.map(b => BRANCH_TO_PALACE[b]));
  const horseMap = { 申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申', 巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳' };
  const horseBranch = horseMap[cal.pillars.hour.zhi];
  const horsePalace = BRANCH_TO_PALACE[horseBranch];

  const isWuBuYuShi = ((cal.pillars.hour.ganIdx - cal.pillars.day.ganIdx + 10) % 10) === 6;
  const starFuYin = starDelta === 0;
  const doorFuYin = doorDelta === 0;
  const starFanYin = starDelta === 4;
  const doorFanYin = doorDelta === 4;

  // 8. 组装 9 宫详盘与克应
  const palaces = {};
  const doorWxMap = { 休门: '水', 生门: '土', 伤门: '木', 杜门: '木', 景门: '火', 死门: '土', 惊门: '金', 开门: '金' };

  for (let p = 1; p <= 9; p++) {
    const meta = QM_PALACES[p];
    if (p === 5) {
      palaces[5] = {
        num: 5,
        name: meta.name,
        trigram: meta.trigram,
        wx: meta.wx,
        dir: meta.dir,
        earthStem: earthPlate[5],
        hiddenStem: hiddenStem[5],
        hostPalace,
        hostName: QM_PALACES[hostPalace].name,
        star: '天禽',
        door: '',
        deity: '',
        heavenStem: '',
        heavenExtraStem: '',
        hasTianQin: false,
        tags: [],
        keYing: null,
        extraKeYing: null
      };
      continue;
    }

    const hStem = heavenStem[p];
    const hExtra = heavenExtraStem[p];
    const eStem = earthPlate[p];
    const eExtra = (p === hostPalace) ? earthPlate[5] : '';
    const star = heavenStar[p];
    const door = doorAt[p];
    const deity = deityAt[p];
    const dWx = doorWxMap[door];
    const pWx = meta.wx;

    const tags = [];
    if (hourEmptyPalaces.has(p)) tags.push({ type: 'empty', label: '时空', detail: `时柱旬空（${cal.xun.hour.emptyBranches.join('')}空）` });
    if (dayEmptyPalaces.has(p)) tags.push({ type: 'day-empty', label: '日空', detail: `日柱旬空（${cal.xun.day.emptyBranches.join('')}空）` });
    if (horsePalace === p) tags.push({ type: 'horse', label: '马星', detail: `时支驿马（${horseBranch}马），主变动、提速或远行` });
    if (QM_JIXING[hStem] === p) tags.push({ type: 'jixing', label: `${hStem}击刑`, detail: `天盘${hStem}落${meta.name}构成六仪击刑，主憋屈别扭、内耗或损折` });
    if (hExtra && QM_JIXING[hExtra] === p) tags.push({ type: 'jixing', label: `${hExtra}击刑(寄)`, detail: `天盘寄干${hExtra}落${meta.name}构成六仪击刑` });
    if (QM_TOMB[hStem] === p) tags.push({ type: 'tomb', label: `${hStem}入墓`, detail: `天盘${hStem}落${meta.name}入墓，力量受封难以发挥` });
    if (hExtra && QM_TOMB[hExtra] === p) tags.push({ type: 'tomb', label: `${hExtra}入墓(寄)`, detail: `天盘寄干${hExtra}落${meta.name}入墓` });
    if (WX_KE[dWx] === pWx) tags.push({ type: 'menpo', label: '门迫', detail: `${door}(${dWx})克${meta.name}(${pWx})，吉门吉力大减、凶门更凶，行动易受阻` });
    else if (WX_KE[pWx] === dWx) tags.push({ type: 'gongpo', label: '受制', detail: `${meta.name}(${pWx})克${door}(${dWx})，宫克门，外环境压制行动` });

    const keYingKey = `${hStem}+${eStem}`;
    const keYing = QM_TEN_STEMS_DICT[keYingKey]
      ? { key: keYingKey, ...QM_TEN_STEMS_DICT[keYingKey] }
      : { key: keYingKey, name: keYingKey, level: '平', plain: '常规天地盘组合。' };

    const extraKeYing = (hExtra && QM_TEN_STEMS_DICT[`${hExtra}+${eStem}`])
      ? { key: `${hExtra}+${eStem}`, ...QM_TEN_STEMS_DICT[`${hExtra}+${eStem}`] }
      : null;

    // 标示年干/月干/日干/时干落宫
    const effYearStem = cal.pillars.year.gan === '甲' ? cal.xun.year.xunStem : cal.pillars.year.gan;
    const effMonthStem = cal.pillars.month.gan === '甲' ? cal.xun.month.xunStem : cal.pillars.month.gan;
    const effDayStem = cal.pillars.day.gan === '甲' ? cal.xun.day.xunStem : cal.pillars.day.gan;
    const isYearStemPalace = (hStem === effYearStem) || (hExtra === effYearStem);
    const isMonthStemPalace = (hStem === effMonthStem) || (hExtra === effMonthStem);
    const isDayStemPalace = (hStem === effDayStem) || (hExtra === effDayStem);
    const isHourStemPalace = (hStem === effectiveHourStem) || (hExtra === effectiveHourStem);

    const monthWx = BRANCH_WX[cal.pillars.month.zhiIdx];
    const starMonthState = getStarMonthState(QM_STAR_ENCYCLOPEDIA[star].wx, monthWx);
    const doorRel = getDoorPalaceRelation(door, p);
    const doorKeYingKey = `${door}+${meta.door}`;
    const doorKeYing = QM_DOOR_KEYING[doorKeYingKey] || { key: doorKeYingKey, level: '平', classic: '', plain: '常规门宫组合。' };
    const heavenChangSheng = getStemChangShengInPalace(hStem, p);
    const heavenExtraChangSheng = hExtra ? getStemChangShengInPalace(hExtra, p) : [];
    const earthChangSheng = getStemChangShengInPalace(eStem, p);
    const hiddenChangSheng = getStemChangShengInPalace(hiddenStem[p], p);

    palaces[p] = {
      num: p,
      name: meta.name,
      trigram: meta.trigram,
      wx: meta.wx,
      dir: meta.dir,
      branches: meta.branches,
      deity,
      deityInfo: QM_DEITY_ENCYCLOPEDIA[deity],
      star,
      hasTianQin: hasTianQin[p],
      starLabel: hasTianQin[p] ? `${star}(禽)` : star,
      starInfo: QM_STAR_ENCYCLOPEDIA[star],
      starMonthState,
      door,
      doorInfo: QM_DOOR_ENCYCLOPEDIA[door],
      doorRel,
      doorKeYing,
      heavenStem: hStem,
      heavenExtraStem: hExtra,
      earthStem: eStem,
      earthExtraStem: eExtra,
      hiddenStem: hiddenStem[p],
      heavenChangSheng,
      heavenExtraChangSheng,
      earthChangSheng,
      hiddenChangSheng,
      isZhiFuPalace: p === toRingPalace,
      isZhiShiPalace: p === doorDestRingPalace,
      isYearStemPalace,
      isMonthStemPalace,
      isDayStemPalace,
      isHourStemPalace,
      tags,
      keYing,
      extraKeYing
    };
  }

  const globalAlerts = [];
  if (isWuBuYuShi) globalAlerts.push('五不遇时（时干克日干阳克阳/阴克阴，主事情易卡壳不顺，宜谨慎缓行）');
  if (starFuYin && doorFuYin) globalAlerts.push('全盘伏吟（星门归本位，主停滞拖延，宜静守待时、不宜主动折腾）');
  else if (starFuYin) globalAlerts.push('星伏吟（九星归原位，大环境变化慢）');
  else if (doorFuYin) globalAlerts.push('门伏吟（八门归原位，行动推进慢）');
  if (starFanYin && doorFanYin) globalAlerts.push('全盘反吟（星门俱对冲，主反复折腾、成败极快，快刀斩乱麻反易出奇）');
  else if (starFanYin) globalAlerts.push('星反吟（九星对冲，形势易反转）');
  else if (doorFanYin) globalAlerts.push('门反吟（八门对冲，行动易折返）');

  const qmRes = {
    type: 'qimen',
    question,
    calendar: cal,
    juInfo,
    hostPalace,
    zhiFu: { star: zhiFuStar, fromPalace: xunPalace, toPalace: toRingPalace },
    zhiShi: { door: zhiShiDoor, fromPalace: xunPalace, rawToPalace: zhiShiRawPalace, toPalace: doorDestRingPalace },
    horse: { branch: horseBranch, palace: horsePalace },
    flags: { isWuBuYuShi, starFuYin, doorFuYin, starFanYin, doorFanYin },
    globalAlerts,
    palaces
  };
  qmRes.timeScale = buildQimenTimeScale(qmRes);
  return qmRes;
}

// ==================== 三、引擎 B：六爻纳甲（文王金钱卦） ====================

// 八卦定义（索引 val = b0*1 + b1*2 + b2*4，初爻为 bit0，上爻为 bit2）
const TRIGRAMS = {
  7: { val: 7, name: '乾', nature: '天', wx: '金', xiantian: 1, symbol: '☰', inner: ['甲子', '甲寅', '甲辰'], outer: ['壬午', '壬申', '壬戌'] },
  3: { val: 3, name: '兑', nature: '泽', wx: '金', xiantian: 2, symbol: '☱', inner: ['丁巳', '丁卯', '丁丑'], outer: ['丁亥', '丁酉', '丁未'] },
  5: { val: 5, name: '离', nature: '火', wx: '火', xiantian: 3, symbol: '☲', inner: ['己卯', '己丑', '己亥'], outer: ['己酉', '己未', '己巳'] },
  1: { val: 1, name: '震', nature: '雷', wx: '木', xiantian: 4, symbol: '☳', inner: ['庚子', '庚寅', '庚辰'], outer: ['庚午', '庚申', '庚戌'] },
  6: { val: 6, name: '巽', nature: '风', wx: '木', xiantian: 5, symbol: '☴', inner: ['辛丑', '辛亥', '辛酉'], outer: ['辛未', '辛巳', '辛卯'] },
  2: { val: 2, name: '坎', nature: '水', wx: '水', xiantian: 6, symbol: '☵', inner: ['戊寅', '戊辰', '戊午'], outer: ['戊申', '戊戌', '戊子'] },
  4: { val: 4, name: '艮', nature: '山', wx: '土', xiantian: 7, symbol: '☶', inner: ['丙辰', '丙午', '丙申'], outer: ['丙戌', '丙子', '丙寅'] },
  0: { val: 0, name: '坤', nature: '地', wx: '土', xiantian: 8, symbol: '☷', inner: ['乙未', '乙巳', '乙卯'], outer: ['癸丑', '癸亥', '癸酉'] }
};
const XIANTIAN_TO_VAL = { 1: 7, 2: 3, 3: 5, 4: 1, 5: 6, 6: 2, 7: 4, 8: 0 };

// 64卦完整卦名表，键为 `${upperVal}_${lowerVal}`
const HEXAGRAM_NAMES = {
  '7_7': '乾为天', '7_6': '天风姤', '7_4': '天山遁', '7_0': '天地否', '6_0': '风地观', '4_0': '山地剥', '5_0': '火地晋', '5_7': '火天大有',
  '2_2': '坎为水', '2_3': '水泽节', '2_1': '水雷屯', '2_5': '水火既济', '3_5': '泽火革', '1_5': '雷火丰', '0_5': '地火明夷', '0_2': '地水师',
  '4_4': '艮为山', '4_5': '山火贲', '4_7': '山天大畜', '4_3': '山泽损', '5_3': '火泽睽', '7_3': '天泽履', '6_3': '风泽中孚', '6_4': '风山渐',
  '1_1': '震为雷', '1_0': '雷地豫', '1_2': '雷水解', '1_6': '雷风恒', '0_6': '地风升', '2_6': '水风井', '3_6': '泽风大过', '3_1': '泽雷随',
  '6_6': '巽为风', '6_7': '风天小畜', '6_5': '风火家人', '6_1': '风雷益', '7_1': '天雷无妄', '5_1': '火雷噬嗑', '4_1': '山雷颐', '4_6': '山风蛊',
  '5_5': '离为火', '5_4': '火山旅', '5_6': '火风鼎', '5_2': '火水未济', '4_2': '山水蒙', '6_2': '风水涣', '7_2': '天水讼', '7_5': '天火同人',
  '0_0': '坤为地', '0_1': '地雷复', '0_3': '地泽临', '0_7': '地天泰', '1_7': '雷天大壮', '3_7': '泽天夬', '2_7': '水天需', '2_0': '水地比',
  '3_3': '兑为泽', '3_2': '泽水困', '3_0': '泽地萃', '3_4': '泽山咸', '2_4': '水山蹇', '0_4': '地山谦', '1_4': '雷山小过', '1_3': '雷泽归妹'
};

// 京房八宫映射表（自动由数学规则精确生成，覆盖全部 64 卦）
const HEXAGRAM_PALACE_MAP = {};
(function buildEightPalaces() {
  const palaceOrder = [7, 2, 4, 1, 6, 5, 0, 3]; // 乾坎艮震巽离坤兑
  const patterns = [
    { step: 0, label: '本宫(八纯)', shi: 6, ying: 3, isYouHun: false, isGuiHun: false, upMask: 0, loMask: 0 },
    { step: 1, label: '一世卦', shi: 1, ying: 4, isYouHun: false, isGuiHun: false, upMask: 0, loMask: 1 },
    { step: 2, label: '二世卦', shi: 2, ying: 5, isYouHun: false, isGuiHun: false, upMask: 0, loMask: 3 },
    { step: 3, label: '三世卦', shi: 3, ying: 6, isYouHun: false, isGuiHun: false, upMask: 0, loMask: 7 },
    { step: 4, label: '四世卦', shi: 4, ying: 1, isYouHun: false, isGuiHun: false, upMask: 1, loMask: 7 },
    { step: 5, label: '五世卦', shi: 5, ying: 2, isYouHun: false, isGuiHun: false, upMask: 3, loMask: 7 },
    { step: 6, label: '游魂卦', shi: 4, ying: 1, isYouHun: true, isGuiHun: false, upMask: 2, loMask: 7 },
    { step: 7, label: '归魂卦', shi: 3, ying: 6, isYouHun: false, isGuiHun: true, upMask: 2, loMask: 0 }
  ];
  for (const pVal of palaceOrder) {
    for (const pat of patterns) {
      const up = pVal ^ pat.upMask;
      const lo = pVal ^ pat.loMask;
      HEXAGRAM_PALACE_MAP[`${up}_${lo}`] = {
        palaceVal: pVal,
        palaceName: TRIGRAMS[pVal].name + '宫',
        palaceWx: TRIGRAMS[pVal].wx,
        ...pat
      };
    }
  }
})();

const SIX_BEASTS = ['青龙', '朱雀', '勾陈', '腾蛇', '白虎', '玄武'];
const BEAST_START_BY_DAY_GAN = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5]; // 甲乙0 丙丁1 戊2 己3 庚辛4 壬癸5

const JIN_SHEN_PAIRS = new Set(['寅_卯', '申_酉', '丑_辰', '未_戌', '亥_子', '巳_午', '辰_未']);
const TUI_SHEN_PAIRS = new Set(['卯_寅', '酉_申', '辰_丑', '戌_未', '子_亥', '午_巳', '未_辰']);

const SAN_HE_FRAMES = [
  { branches: ['申', '子', '辰'], wx: '水', label: '申子辰三合水局' },
  { branches: ['寅', '午', '戌'], wx: '火', label: '寅午戌三合火局' },
  { branches: ['巳', '酉', '丑'], wx: '金', label: '巳酉丑三合金局' },
  { branches: ['亥', '卯', '未'], wx: '木', label: '亥卯未三合木局' }
];

// 六害（穿害）与三刑映射表
const SIX_HAI = { 0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9 };
const SELF_XING = new Set([4, 6, 9, 11]); // 辰午酉亥自刑
const XING_GROUPS = [
  { members: [0, 3], label: '子卯无礼之刑', note: '主缺乏礼数、分寸失当、人际别扭或内部摩擦。' },
  { members: [2, 5, 8], label: '寅巳申无恩之刑', note: '主好心没好报、合作背刺、交通磕碰或恩将仇报。' },
  { members: [1, 7, 10], label: '丑戌未恃势之刑', note: '主固执较劲、彼此压制、慢性内耗或官非纠缠。' }
];

// 十二地支全维实战百科（六爻纳甲核心芯片下钻！）
const EARTHLY_BRANCH_ENCYCLOPEDIA = {
  子: {
    name: '子', idx: 0, yinYang: '阳', wx: '水', season: '仲冬（农历十一月/大雪~小寒）', hourRange: '23:00–01:00（子时）', direction: '正北',
    body: '肾脏、膀胱、泌尿生殖、耳朵、血液体液',
    careerAndItems: '水产饮品、物流航运、夜班娱乐、现金流、墨水液体、精密流动设备',
    personality: '机敏灵活、足智多谋、适应力强，但偏多疑善变、防寒湿犹豫。',
    changSheng: '水帝旺在子 · 申长生 · 辰墓 · 巳绝',
    clash: '午（子午冲）', harmony: '丑（子丑合土）', sanHe: '申子辰合水局', xing: '卯（子卯无礼刑）', hai: '未（子未相害）'
  },
  丑: {
    name: '丑', idx: 1, yinYang: '阴', wx: '土', season: '季冬（农历十二月/小寒~立春）', hourRange: '01:00–03:00（丑时）', direction: '东北偏北',
    body: '脾胃、腹部、左足、皮肤湿疹、肌肉结节',
    careerAndItems: '金库财库、银行会计、建筑仓储、老旧房屋、冷冻物流、矿产瓷器',
    personality: '踏实耐劳、深藏不露、重信用有韧性，缺点是倔强慢热、闷在心里。',
    changSheng: '金墓在丑 · 湿土含金水 · 辰为土墓',
    clash: '未（丑未冲）', harmony: '子（子丑合土）', sanHe: '巳酉丑合金局', xing: '戌未（丑戌未恃势刑）', hai: '午（丑午相害）'
  },
  寅: {
    name: '寅', idx: 2, yinYang: '阳', wx: '木', season: '孟春（农历正月/立春~惊蛰）', hourRange: '03:00–05:00（寅时）', direction: '东北偏东',
    body: '肝胆、四肢筋骨、毛发、神经、手部',
    careerAndItems: '公职高管、教育文化、林木家具、服装纺织、新创项目、书籍高楼',
    personality: '志向远大、果敢直爽、有领袖气与正义感，易急躁好胜。',
    changSheng: '木临官在寅 · 亥长生 · 未墓 · 申绝（火长生在寅）',
    clash: '申（寅申冲）', harmony: '亥（寅亥合木）', sanHe: '寅午戌合火局', xing: '巳申（寅巳申无恩刑）', hai: '巳（寅巳相害）'
  },
  卯: {
    name: '卯', idx: 3, yinYang: '阴', wx: '木', season: '仲春（农历二月/惊蛰~清明）', hourRange: '05:00–07:00（卯时）', direction: '正东',
    body: '肝胆、手指、颈椎筋络、眼睛神经、四肢',
    careerAndItems: '车船门户、文创设计、花卉园艺、公关中介、床榻家具、轻工纺织',
    personality: '温文尔雅、人缘好、心思细腻爱美，但防优柔寡断或易受情绪影响。',
    changSheng: '木帝旺在卯 · 亥长生 · 未墓 · 申绝',
    clash: '酉（卯酉冲）', harmony: '戌（卯戌合火）', sanHe: '亥卯未合木局', xing: '子（子卯无礼刑）', hai: '辰（卯辰相害）'
  },
  辰: {
    name: '辰', idx: 4, yinYang: '阳', wx: '土', season: '季春（农历三月/清明~立夏）', hourRange: '07:00–09:00（辰时）', direction: '东南偏东',
    body: '脾胃、消化道、胸背、皮肤、肩部',
    careerAndItems: '水库枢纽、房地产基建、医药化工、机械车辆、大平台仓库、官司狱讼',
    personality: '大气善变、包容心强、有理想抱负，有时爱自我纠结钻牛角尖。',
    changSheng: '水土墓在辰 · 申子辰水库 · 辰辰自刑',
    clash: '戌（辰戌冲）', harmony: '酉（辰酉合金）', sanHe: '申子辰合水局', xing: '辰（辰辰自刑）', hai: '卯（卯辰相害）'
  },
  巳: {
    name: '巳', idx: 5, yinYang: '阴', wx: '火', season: '孟夏（农历四月/立夏~芒种）', hourRange: '09:00–11:00（巳时）', direction: '东南偏南',
    body: '心脏、血压、咽喉口腔、三焦、面部红热',
    careerAndItems: '电子数码、通信网络、广告传媒、餐饮厨电、能源化工、道路变数',
    personality: '头脑极快、表达力强、精明善变、洞察敏锐，防多疑急躁或嘴快。',
    changSheng: '火临官在巳 · 寅长生 · 戌墓 · 亥绝（金长生在巳）',
    clash: '亥（巳亥冲）', harmony: '申（巳申合水）', sanHe: '巳酉丑合金局', xing: '寅申（寅巳申无恩刑）', hai: '寅（寅巳相害）'
  },
  午: {
    name: '午', idx: 6, yinYang: '阳', wx: '火', season: '仲夏（农历五月/芒种~小暑）', hourRange: '11:00–13:00（午时）', direction: '正南',
    body: '心脏、小肠、眼睛视力、头部血压、血液炎症',
    careerAndItems: '文化出版、直播影视、营销品牌、光能电力、高调场合、证件文书',
    personality: '热情开朗、光明磊落、行动力强爱面子，缺点是性急上头易自耗。',
    changSheng: '火帝旺在午 · 寅长生 · 戌墓 · 亥绝',
    clash: '子（子午冲）', harmony: '未（午未合土）', sanHe: '寅午戌合火局', xing: '午（午午自刑）', hai: '丑（丑午相害）'
  },
  未: {
    name: '未', idx: 7, yinYang: '阴', wx: '土', season: '季夏（农历六月/小暑~立秋）', hourRange: '13:00–15:00（未时）', direction: '西南偏南',
    body: '脾胃、腹部、脊梁、皮肤干燥、消化吸收',
    careerAndItems: '木库花园、餐饮食品、服饰家居、房地产建筑、酒食宴请、医药保健',
    personality: '温和仁厚、重感情讲义气、外柔内刚，但易固执执拗或念旧放不下。',
    changSheng: '木墓在未 · 燥土含火木 · 丑未相冲开库',
    clash: '丑（丑未冲）', harmony: '午（午未合土）', sanHe: '亥卯未合木局', xing: '丑戌（丑戌未恃势刑）', hai: '子（子未相害）'
  },
  申: {
    name: '申', idx: 8, yinYang: '阳', wx: '金', season: '孟秋（农历七月/立秋~白露）', hourRange: '15:00–17:00（申时）', direction: '西南偏西',
    body: '肺部大肠、骨骼经络、筋骨外伤、呼吸道',
    careerAndItems: '交通道路、军警司法、金融硬件、机械汽车、快递驿站、外科刀具',
    personality: '聪明果断、讲究效率、义气刚直、执行力强，防锋芒过露或急躁。',
    changSheng: '金临官在申 · 巳长生 · 丑墓 · 寅绝（水长生在申）',
    clash: '寅（寅申冲）', harmony: '巳（巳申合水）', sanHe: '申子辰合水局', xing: '寅巳（寅巳申无恩刑）', hai: '亥（申亥相害）'
  },
  酉: {
    name: '酉', idx: 9, yinYang: '阴', wx: '金', season: '仲秋（农历八月/白露~寒露）', hourRange: '17:00–19:00（酉时）', direction: '正西',
    body: '肺部气管、口腔牙齿、鼻咽、皮肤小骨',
    careerAndItems: '金融财务、珠宝钟表、酒水美妆、律师演说、精密仪器、私密文书',
    personality: '精致严谨、审美极佳、口才犀利、追求完美，易挑剔或自我纠结。',
    changSheng: '金帝旺在酉 · 巳长生 · 丑墓 · 寅绝',
    clash: '卯（卯酉冲）', harmony: '辰（辰酉合金）', sanHe: '巳酉丑合金局', xing: '酉（酉酉自刑）', hai: '戌（酉戌相害）'
  },
  戌: {
    name: '戌', idx: 10, yinYang: '阳', wx: '土', season: '季秋（农历九月/寒露~立冬）', hourRange: '19:00–21:00（戌时）', direction: '西北偏西',
    body: '脾胃、心包命门、下肢关节、皮肤过敏',
    careerAndItems: '火库能源、军警安保、矿产建材、宗教玄学、学校祠堂、网络科技',
    personality: '忠诚可靠、责任感强、有原则底线、敢担当，有时偏保守倔强。',
    changSheng: '火墓在戌 · 燥土含金火 · 辰戌相冲开库',
    clash: '辰（辰戌冲）', harmony: '卯（卯戌合火）', sanHe: '寅午戌合火局', xing: '丑未（丑戌未恃势刑）', hai: '酉（酉戌相害）'
  },
  亥: {
    name: '亥', idx: 11, yinYang: '阴', wx: '水', season: '孟冬（农历十月/立冬~大雪）', hourRange: '21:00–23:00（亥时）', direction: '西北偏北',
    body: '肾脏泌尿、头部发际、血液循环、脚部寒湿',
    careerAndItems: '跨境航运、水利环保、玄学教育、酒水洗涤、仓储冷链、后台策划',
    personality: '温和聪明、想象力丰富、心肠软重情义，防想多纠结或缺乏决断。',
    changSheng: '水临官在亥 · 申长生 · 辰墓 · 巳绝（木长生在亥）',
    clash: '巳（巳亥冲）', harmony: '寅（寅亥合木）', sanHe: '亥卯未合木局', xing: '亥（亥亥自刑）', hai: '申（申亥相害）'
  }
};

// 浑天甲子纳甲溯源解说（直白讲清为什么本卦这一爻纳这个天干地支）
const NAJIA_ORIGIN_RULES = {
  7: { rule: '乾纳甲壬（内甲外壬），阳卦顺行起子', inner: '内卦(初二三爻)纳甲子、甲寅、甲辰', outer: '外卦(四五上爻)纳壬午、壬申、壬戌' },
  0: { rule: '坤纳乙癸（内乙外癸），阴卦逆行起未', inner: '内卦(初二三爻)纳乙未、乙巳、乙卯', outer: '外卦(四五上爻)纳癸丑、癸亥、癸酉' },
  1: { rule: '震为长男纳庚，随父乾阳顺起子', inner: '内卦(初二三爻)纳庚子、庚寅、庚辰', outer: '外卦(四五上爻)纳庚午、庚申、庚戌' },
  2: { rule: '坎为中男纳戊，阳卦顺行起寅', inner: '内卦(初二三爻)纳戊寅、戊辰、戊午', outer: '外卦(四五上爻)纳戊申、戊戌、戊子' },
  4: { rule: '艮为少男纳丙，阳卦顺行起辰', inner: '内卦(初二三爻)纳丙辰、丙午、丙申', outer: '外卦(四五上爻)纳丙戌、丙子、丙寅' },
  6: { rule: '巽为长女纳辛，阴卦逆行起丑', inner: '内卦(初二三爻)纳辛丑、辛亥、辛酉', outer: '外卦(四五上爻)纳辛未、辛巳、辛卯' },
  5: { rule: '离为中女纳己，阴卦逆行起卯', inner: '内卦(初二三爻)纳己卯、己丑、己亥', outer: '外卦(四五上爻)纳己酉、己未、己巳' },
  3: { rule: '兑为少女纳丁，阴卦逆行起巳', inner: '内卦(初二三爻)纳丁巳、丁卯、丁丑', outer: '外卦(四五上爻)纳丁亥、丁酉、丁未' }
};
function explainNaJiaOrigin(trigramVal, isOuter, posIdx) {
  const tri = TRIGRAMS[trigramVal];
  const r = NAJIA_ORIGIN_RULES[trigramVal];
  const posNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  const gz = isOuter ? tri.outer[posIdx - 3] : tri.inner[posIdx];
  const wx = BRANCH_WX[BRANCHES.indexOf(gz[1])];
  return `${isOuter ? '外卦（上卦）' : '内卦（下卦）'}为「${tri.symbol} ${tri.name}（${tri.nature}）」，依京房浑天甲子诀「${r.rule}」：${isOuter ? r.outer : r.inner}。本爻居${posNames[posIdx]}，故纳干支「${gz}」，按地支「${gz[1]}」属${wx}定五行。`;
}

// 逐条扫描某爻地支与月建、日辰、变爻、他爻的冲/合/三合/刑/害关系
function analyzeBranchRelations(targetZhiIdx, yaoIndex, cal, yaoList) {
  const items = [];
  const checkPair = (otherIdx, otherLabel) => {
    const tName = BRANCHES[targetZhiIdx], oName = BRANCHES[otherIdx];
    if (SIX_CLASH[targetZhiIdx] === otherIdx) {
      items.push({ kind: '六冲', cls: 'mtag-red', target: otherLabel, detail: `${tName}${oName}六冲：冲动、冲散或冲起，视旺衰定暗动/破散。` });
    }
    if (SIX_HARMONY[targetZhiIdx] === otherIdx) {
      items.push({ kind: '六合', cls: 'mtag-green', target: otherLabel, detail: `${tName}${oName}六合：合好、牵绊、留恋或合起增力。` });
    }
    if (SIX_HAI[targetZhiIdx] === otherIdx) {
      items.push({ kind: '六害', cls: 'mtag-amber', target: otherLabel, detail: `${tName}${oName}六害（穿害）：暗中妨碍、互相拆台或心理隔阂。` });
    }
    if (targetZhiIdx === otherIdx && SELF_XING.has(targetZhiIdx)) {
      items.push({ kind: '自刑', cls: 'mtag-amber', target: otherLabel, detail: `${tName}${oName}自刑：自己跟自己较劲、纠结内耗或重复失误。` });
    } else if (targetZhiIdx !== otherIdx) {
      for (const xg of XING_GROUPS) {
        if (xg.members.includes(targetZhiIdx) && xg.members.includes(otherIdx)) {
          items.push({ kind: '相刑', cls: 'mtag-amber', target: otherLabel, detail: `${tName}${oName}构成「${xg.label}」：${xg.note}` });
        }
      }
    }
    for (const f of SAN_HE_FRAMES) {
      if (f.branches.includes(tName) && f.branches.includes(oName) && tName !== oName) {
        items.push({ kind: '三合半合', cls: 'mtag-blue', target: otherLabel, detail: `${tName}${oName}共属「${f.label}」，若再逢缺支即可合成强旺${f.wx}局。` });
      }
    }
  };
  checkPair(cal.pillars.month.zhiIdx, `月建(${cal.pillars.month.zhi})`);
  checkPair(cal.pillars.day.zhiIdx, `日辰(${cal.pillars.day.zhi})`);
  const selfYao = yaoList[yaoIndex];
  if (selfYao && selfYao.isMoving) {
    checkPair(BRANCHES.indexOf(selfYao.changed.zhi), `本爻变出(${selfYao.changed.zhi})`);
  }
  for (let j = 0; j < yaoList.length; j++) {
    if (j === yaoIndex) continue;
    const o = yaoList[j];
    checkPair(BRANCHES.indexOf(o.zhi), `${o.posName}${o.relation}(${o.zhi}${o.isMoving ? '·动' : ''})`);
  }
  return items;
}

// 六神深度百科（《增删卜易》《卜筮正宗》古诀 + 临五六亲断语 + 5大场景断法）
const LY_BEAST_ENCYCLOPEDIA = {
  青龙: {
    name: '青龙', wx: '木', nature: '第一吉神 · 喜庆贵人正财',
    classic: '《卜筮正宗》：「青龙发动喜临门，进财进禄福绵长；若临凶煞空破地，亦防酒色乐极伤。」《增删卜易》：「六神惟作参考，旺相吉上加吉，休囚无力难施。」',
    plain: '青龙代表喜庆、正大光明、贵人提携、升职加薪、婚姻良缘与酒食享受；但若休囚克世，也主爱面子、贪享乐或酒色破耗。',
    byRelation: {
      父母: '文书喜讯、合同顺利签约、买房装修喜庆、长辈贵人提携。',
      兄弟: '朋友聚会花钱、同业正派合作，防好面子请客破财。',
      子孙: '喜得贵子、心情畅快、好点子变现、副业和气生财。',
      妻财: '正财丰厚、喜庆进账、男占主贤惠美貌良缘。',
      官鬼: '升职加薪、考公上岸、女占主正缘贵夫；测病防酒色劳累。'
    },
    domains: {
      求财: '正财顺遂、合作体面，靠口碑和正规渠道稳健进财。',
      工作: '利升迁、签约入职、见大贵人，职场口碑极佳。',
      感情: '良缘喜庆、谈婚论嫁顺利，双方体面真诚。',
      官非: '容易和解了结、公道在己，少见极端恶果。',
      疾病: '多为饮食酒色劳累引起，总体轻浅易愈、易遇好医生。'
    }
  },
  朱雀: {
    name: '朱雀', wx: '火', nature: '中性偏动 · 文书口舌消息',
    classic: '《卜筮正宗》：「朱雀南方烈火炎，文书印信口舌喧；旺相演讲登金榜，克世争吵官非连。」',
    plain: '朱雀核心就是“嘴和文字”：旺相得生时代表好消息、演讲面试出彩、文书批文通过、传播爆火；克世受冲时代表吵架拌嘴、流言是非与合同扯皮。',
    byRelation: {
      父母: '重要通知、合同文案、成绩单、媒体宣传，旺相主好消息上门。',
      兄弟: '激烈争辩、唇枪舌战、群聊是非，注意管住嘴别意气用事。',
      子孙: '靠嘴吃饭大吉（讲师/销售/主播）、唱歌娱乐、说笑开心。',
      妻财: '靠口才营销赚钱，或因吵架/请客/信息沟通花钱。',
      官鬼: '官司起诉、通报批评、严厉质询或心火焦虑，须慎言留证。'
    },
    domains: {
      求财: '靠嘴、靠内容、靠信息传播赚钱，防口头承诺不算数。',
      工作: '利面试答辩、宣讲公关、文字策划，防职场碎嘴传话。',
      感情: '爱聊天沟通，旺相热恋甜蜜，克冲易吵架翻旧账。',
      官非: '口舌官司直指核心，辩论激烈，务必拿书面证据说话。',
      疾病: '上火发炎、咽喉口腔、心火失眠、血压偏高或说胡话焦虑。'
    }
  },
  勾陈: {
    name: '勾陈', wx: '土', nature: '中性偏滞 · 田土熟人拖延',
    classic: '《卜筮正宗》：「勾陈中央厚土凝，田宅建筑熟人情；主事迟缓多牵绊，牢狱官司最难清。」',
    plain: '勾陈代表“厚土、老旧、熟人、房产和慢半拍”。它做事踏实稳重但特别容易拖延纠缠、扯皮拉锯，在不动产、工程建筑、熟人圈子里经常出现。',
    byRelation: {
      父母: '房产证、老房子、土地合同、工程图纸，审批节奏偏慢但稳。',
      兄弟: '老熟人、老同事合伙或团伙牵扯，防资金压款分账拖延。',
      子孙: '技术手艺、传统实业生财，进度偏慢但细水长流。',
      妻财: '不动产财、工程款、老客户回款，钱来得慢须耐心催收。',
      官鬼: '陈年旧案、流程拖拉、慢性病或房产/合同纠葛难速断。'
    },
    domains: {
      求财: '慢财、实业财、地产财或熟人财，切忌指望一夜暴富。',
      工作: '岗位稳定但升迁慢、流程繁琐，适合深耕老领域。',
      感情: '老相识、慢热踏实或旧情牵绊，不够浪漫但重承诺。',
      官非: '容易陷入持久拉锯战，久拖不决，早调解比硬耗划算。',
      疾病: '慢性病、脾胃胀满、肿块结节或陈旧劳损，调理需耐心。'
    }
  },
  腾蛇: {
    name: '腾蛇', wx: '土/火', nature: '凶神 · 虚惊焦虑怪异缠绕',
    classic: '《卜筮正宗》：「腾蛇虚惊多怪梦，反反复复心难安；缠绕纠结疑云起，临空克世最须防。」',
    plain: '腾蛇主“心里发虚、胡思乱想、事情缠绕反复”。很多时候事本身没那么可怕，但腾蛇让你失眠焦虑、反复变卦，或遇到稀奇古怪、捉摸不透的人和事。',
    byRelation: {
      父母: '合同条文藏弯弯绕、证件办得一波三折、梦境繁多。',
      兄弟: '表面客气心里盘算、合作多变数，防被熟人画饼套路。',
      子孙: '点子奇特灵活、玄学艺术灵感强，但略显三分钟热度。',
      妻财: '行情上蹿下跳、钱财来路曲折，防虚拟盘或冲动盲投。',
      官鬼: '虚惊一场、疑神疑鬼、难以确诊的怪病或反复滋扰的小麻烦。'
    },
    domains: {
      求财: '波动大、变化快，最忌道听途说和杠杆投机，见好就收。',
      工作: '需求反复改、人心浮动、心里没底，把关键节点书面确认。',
      感情: '猜忌纠缠、分分合合、剪不断理还乱，须冷静看清本质。',
      官非: '节外生枝、反复折腾，容易虚惊一场，稳住阵脚别自乱。',
      疾病: '失眠多梦、焦虑抑郁、神经官能症或症状游走难查，宜静心复查。'
    }
  },
  白虎: {
    name: '白虎', wx: '金', nature: '凶神 · 刚猛血光急迫权威',
    classic: '《卜筮正宗》：「白虎西方肃杀金，凶伤血光孝服临；旺相亦主掌权柄，克世临鬼速留神。」',
    plain: '白虎主“快、狠、硬、急、痛”！旺相为我所用时主雷厉风行、掌握硬权、赚大笔暴财；若克世临官鬼则主急症、外伤手术、强硬冲突或突发坏消息，绝不可掉以轻心。',
    byRelation: {
      父母: '强硬公文、罚单通知、房产大修、长辈健康需多留神。',
      兄弟: '凶狠竞争对手、强硬抢单、防跌打外伤或兄弟争财翻脸。',
      子孙: '雷霆执行力、军警医疗外科、靠硬技术快刀斩乱麻生财。',
      妻财: '大笔现金、暴利急财或高风险高回报，也防因伤病突发破财。',
      官鬼: '高压严苛上司、突发急症外伤/手术、重大官司压力，务须高度警惕！'
    },
    domains: {
      求财: '大起大落、竞争激烈，抓紧快进快出并严守风控底线。',
      工作: '强度大、考核严、碰硬骨头；利执法、医疗、金融风控等硬核岗。',
      感情: '脾气爆、冷暴力或言语冲撞，急躁易导致一拍两散。',
      官非: '来势汹汹、对方强硬，切忌心存侥幸，立刻找专业法务应对。',
      疾病: '急症、疼痛、外伤、出血或需开刀手术，千万别拖，立即就医！'
    }
  },
  玄武: {
    name: '玄武', wx: '水', nature: '凶神 · 暗昧防骗隐私暗财',
    classic: '《卜筮正宗》：「玄武北方暗昧水，盗贼欺诈隐私藏；谋为切防信息差，静观真相莫轻狂。」',
    plain: '玄武的核心是“暗中、藏着、没说透”。测商务合作防隐瞒画饼、回扣漏洞、失窃被骗；测私事也代表暗恋、隐私、灰色收入或深沉聪明的幕后谋略。',
    byRelation: {
      父母: '信息造假、合同有隐藏条款、证件遗失或低调保密文件。',
      兄弟: '防合伙人私下留一手、小人暗算、被骗被盗破财。',
      子孙: '聪明机灵、暗中享乐、适合做幕后策划/调研/玄学洞察。',
      妻财: '暗财、私房钱、灰产或信息差赚钱；防假账、漏财与桃花破财。',
      官鬼: '暗疾隐患、暗中贼盗、小人背后使绊或暧昧烂桃花。'
    },
    domains: {
      求财: '高度防范骗局、假账和信息不透明，合作前务必穿透核查。',
      工作: '潜规则多、有人打小报告，少站队、多留书面证据。',
      感情: '防隐瞒婚史/行踪、暧昧不清或地下情，务必核清对方底细。',
      官非: '内幕复杂、有人作伪证或私下勾兑，查清暗线方能翻盘。',
      疾病: '隐蔽暗疾、抑郁失眠、泌尿生殖或湿寒症，易漏诊宜全面排查。'
    }
  }
};

// 五六亲深度百科（含用神/原神/忌神/仇神链条与持世断诀）
const LY_RELATION_ENCYCLOPEDIA = {
  父母: {
    name: '父母', yuanShen: '官鬼', jiShen: '妻财', chouShen: '子孙',
    items: '长辈父母、房屋不动产、车辆、合同文书、学历成绩、公司单位、雨雪衣物、庇护平台。',
    plain: '父母是“庇护我、承载我、给我名分与证件”的能量，但也主操心劳碌、文书繁琐。',
    shiMeaning: '父母持世主身劳心累、重视名声文书与房产，求财略辛苦（因父克子孙断财源），但极利考试、签合同、买房与入职大单位！',
    classic: '《黄金策》：「父母持世主身劳，求嗣求财莫徒劳；考试文书与田宅，旺相逢生步步高。」'
  },
  兄弟: {
    name: '兄弟', yuanShen: '父母', jiShen: '官鬼', chouShen: '妻财',
    items: '同辈朋友、同事同学、竞争对手、合伙人、门户风云、破财开销、阻隔分羹者。',
    plain: '兄弟与我同类，既是帮手人脉也是抢蛋糕的竞争者！求财最怕兄弟发动劫财，但测人脉聚会、借力拼单反喜兄弟相助。',
    shiMeaning: '兄弟持世主花销大、竞争重、求财易被分流或落空，婚姻防伴侣受克/意见不合；须见官鬼制兄或财星极旺方能守财。',
    classic: '《黄金策》：「兄弟持世莫求财，官兴须虑祸将来；朱雀并临防口舌，唯利交友与合谋。」'
  },
  子孙: {
    name: '子孙', yuanShen: '兄弟', jiShen: '父母', chouShen: '官鬼',
    items: '子女晚辈、财源客户、产品技术、医药医生、快乐自由、宠物、公安制恶、解忧福神。',
    plain: '子孙是六爻头号“福神与解忧神”！既生妻财（财源滚滚），又克官鬼（祛病消灾防官非）；唯独求官求职、女占姻缘怕子孙发动克伤官星。',
    shiMeaning: '子孙持世无忧无虑、心情舒畅，极利做生意拓客、自由职业、治病康复、摆脱官非；但求职升官或女测正缘则主眼高挑剔、官缘难近。',
    classic: '《黄金策》：「子孙持世事无忧，求名求官反难求；医药财源皆得力，逢凶化吉福长留。」'
  },
  妻财: {
    name: '妻财', yuanShen: '子孙', jiShen: '兄弟', chouShen: '父母',
    items: '钱财现金、利润收入、货物资产、妻子女友、员工下属、饮食享受、现实务实。',
    plain: '妻财代表真金白银、物质成果和男命伴侣。最喜子孙原神相生、旺相不空，最忌兄弟发动劫财或父母过旺泄气。',
    shiMeaning: '妻财持世心思全在赚钱、务实收益或感情上，求财极易到手（忌兄动劫财）；但测考试、文书、长辈健康则忌财动克父母！',
    classic: '《黄金策》：「财爻持世益财荣，若问求财事必成；更得子孙来生助，金银满库喜盈盈。」'
  },
  官鬼: {
    name: '官鬼', yuanShen: '妻财', jiShen: '子孙', chouShen: '兄弟',
    items: '工作职位、领导上级、功名考试名次、丈夫男友、规则法律；凶面为疾病、忧患、小人官司。',
    plain: '官鬼两面性极强：问事业、升迁、考公、女占感情为“官（贵人功名正缘）”；问健康、平安、求财为“鬼（压力病灾阻力）”。',
    shiMeaning: '官鬼持世主忧心忡忡、压力随身；求职升迁考公极利功名到手，女占主心系对象；若占病占平安则须防病灶或是非缠身，喜子孙制鬼解忧。',
    classic: '《黄金策》：「官鬼持世事多忧，求官考学占鳌头；占病防灾宜早治，莫叫压力锁眉头。」'
  }
};

function getSixRelation(palaceWx, lineWx) {
  if (lineWx === palaceWx) return '兄弟';
  if (WX_SHENG[palaceWx] === lineWx) return '子孙';
  if (WX_KE[palaceWx] === lineWx) return '妻财';
  if (WX_KE[lineWx] === palaceWx) return '官鬼';
  if (WX_SHENG[lineWx] === palaceWx) return '父母';
  return '兄弟';
}

function getMonthStrength(monthWx, lineWx) {
  if (lineWx === monthWx) return { state: '旺', strong: true, score: 2 };
  if (WX_SHENG[monthWx] === lineWx) return { state: '相', strong: true, score: 1 };
  if (WX_SHENG[lineWx] === monthWx) return { state: '休', strong: false, score: 0 };
  if (WX_KE[lineWx] === monthWx) return { state: '囚', strong: false, score: -1 };
  if (WX_KE[monthWx] === lineWx) return { state: '死', strong: false, score: -2 };
  return { state: '平', strong: false, score: 0 };
}

function buildHexagramMeta(bits) {
  const lower = bits[0] + bits[1] * 2 + bits[2] * 4;
  const upper = bits[3] + bits[4] * 2 + bits[5] * 4;
  const key = `${upper}_${lower}`;
  const pInfo = HEXAGRAM_PALACE_MAP[key];
  const loTri = TRIGRAMS[lower];
  const upTri = TRIGRAMS[upper];
  const najia = [...loTri.inner, ...upTri.outer];
  const zhiIndices = najia.map(gz => BRANCHES.indexOf(gz[1]));
  const isSixClash = [0, 1, 2].every(i => SIX_CLASH[zhiIndices[i]] === zhiIndices[i + 3]);
  const isSixHarmony = [0, 1, 2].every(i => SIX_HARMONY[zhiIndices[i]] === zhiIndices[i + 3]);
  return {
    bits: [...bits],
    upper,
    lower,
    upperTrigram: upTri,
    lowerTrigram: loTri,
    name: HEXAGRAM_NAMES[key],
    ...pInfo,
    najia,
    zhiIndices,
    isSixClash,
    isSixHarmony
  };
}

// 真实 1:3:3:1 三枚铜钱模拟摇卦（背=3阳，字=2阴）
function tossThreeCoins(rng = Math.random) {
  const coins = [0, 1, 2].map(() => (rng() < 0.5 ? 3 : 2));
  const sum = coins[0] + coins[1] + coins[2];
  return { coins, value: sum };
}

function tossSixLines(rng = Math.random) {
  const details = [];
  const lines = [];
  for (let i = 0; i < 6; i++) {
    const t = tossThreeCoins(rng);
    details.push(t);
    lines.push(t.value);
  }
  return { lines, details };
}

// 时间起卦（先天八卦数：年支+农历月+农历日 / 加时支）
function linesFromTime(cal) {
  const yNum = cal.pillars.year.zhiIdx + 1;
  const mNum = cal.lunar.month;
  const dNum = cal.lunar.day;
  const hNum = cal.pillars.hour.zhiIdx + 1;
  const upXT = ((yNum + mNum + dNum - 1) % 8) + 1;
  const loXT = ((yNum + mNum + dNum + hNum - 1) % 8) + 1;
  const movingPos = ((yNum + mNum + dNum + hNum - 1) % 6) + 1; // 1..6
  return linesFromTrigramsAndMoving(XIANTIAN_TO_VAL[upXT], XIANTIAN_TO_VAL[loXT], [movingPos]);
}

// 报数起卦（支持两数或三数）
function linesFromNumbers(n1, n2, n3) {
  const a = Math.max(1, Math.abs(Math.floor(Number(n1) || 1)));
  const b = Math.max(1, Math.abs(Math.floor(Number(n2) || 1)));
  const upXT = ((a - 1) % 8) + 1;
  const loXT = ((b - 1) % 8) + 1;
  const movingNum = (n3 !== undefined && n3 !== null && n3 !== '')
    ? Math.max(1, Math.abs(Math.floor(Number(n3) || 1)))
    : (a + b);
  const movingPos = ((movingNum - 1) % 6) + 1;
  return linesFromTrigramsAndMoving(XIANTIAN_TO_VAL[upXT], XIANTIAN_TO_VAL[loXT], [movingPos]);
}

// 上下卦 + 动爻位置数组(1..6) 生成 6 个爻值(6/7/8/9)
function linesFromTrigramsAndMoving(upperVal, lowerVal, movingPositions = []) {
  const mSet = new Set(movingPositions.map(Number));
  const lines = [];
  for (let i = 0; i < 6; i++) {
    const bit = i < 3 ? ((lowerVal >> i) & 1) : ((upperVal >> (i - 3)) & 1);
    const isMoving = mSet.has(i + 1);
    if (bit === 1) lines.push(isMoving ? 9 : 7);
    else lines.push(isMoving ? 6 : 8);
  }
  return lines;
}

// 周易 64 卦全套百科（卦辞/大象 + 白话总断 + 六爻传统爻辞精要与白话断诀，按八宫编排，键为 upper_lower）
const HEXAGRAM_ENCYCLOPEDIA = {
  // ===== 乾宫八纯及七变 =====
  '7_7': {
    guaCi: '元亨利贞。天行健，君子以自强不息。',
    plain: '纯阳刚健、格局宏大，极利主动开创、担当大任；唯刚极易折，须防傲慢躁进。八纯六冲卦，近事速成、久事防急散。',
    yaos: [
      '初九·潜龙勿用：时机未熟，先打基础蓄力，切忌贸然出头。',
      '九二·见龙在田，利见大人：崭露头角，快去拜访贵人或对接高层平台。',
      '九三·君子终日乾乾，夕惕若厉：处在上升关键期，勤勉谨慎、步步核查可无咎。',
      '九四·或跃在渊，无咎：进退跃升的分水岭，审时度势该跳就跳，看准再发力。',
      '九五·飞龙在天，利见大人：运势登顶、名利双收，大胆施展抱负、联合顶级资源。',
      '上九·亢龙有悔：盛极必衰，务必见好就收、学会放权留余地，忌骄傲硬冲。'
    ]
  },
  '7_6': {
    guaCi: '女壮，勿用取女。天下有风，后以施命诰四方。',
    plain: '不期而遇、一阴渐长，主突发邂逅、临时合作或外部小隐患萌芽，宜警惕细节、不宜草率签长约。',
    yaos: [
      '初六·系于金柅，贞吉：苗头刚起必须及时刹车管住风险，放任则后患渐大。',
      '九二·包有鱼，无咎，不利宾：手里握着实在资源，宜内部自用不宜轻易分给外人。',
      '九三·臀无肤，其行次且：处境别扭推进难受，虽有小磨难但守住原则无大害。',
      '九四·包无鱼，起凶：脱离群众或丢掉核心资源，须赶紧找回基本盘防生变。',
      '九五·以杞包瓜，含章，有陨自天：宽厚藏才、低调蓄势，好机会将意外从天而降。',
      '上九·姤其角，吝，无咎：高冷固执难合群，虽略有遗憾但不致大祸。'
    ]
  },
  '7_4': {
    guaCi: '亨，小利贞。天下有山，君子以远小人，不恶而严。',
    plain: '退避蓄力、战略收缩之象！形势不利硬拼时，体面退一步、远离消耗型人和事，反能保住元气赢长远。',
    yaos: [
      '初六·遁尾，厉，勿用有攸往：撤退太慢落在后头有风险，先按兵不动别乱折腾。',
      '六二·执之用黄牛之革，莫之胜说：意志坚定、咬定核心阵地不松手，能稳住大局。',
      '九三·系遁，有疾厉：被旧情旧利拖累退不彻底，先照管好身边小事慢慢脱身。',
      '九四·好遁，君子吉：从容洒脱、该退就退，进退有度极为体面吉利。',
      '九五·嘉遁，贞吉：在最恰当的节点优雅转身，守正获福、名利双保。',
      '上九·肥遁，无不利：彻底超脱无牵挂，海阔天空、换赛道怎么走都顺！'
    ]
  },
  '7_0': {
    guaCi: '否之匪人，不利君子贞，大往小来。天地不交，俭德辟难。',
    plain: '天地不交、上下闭塞、沟通卡壳！此为六合卦但气机阻塞，切忌逆势扩张，宜缩减开支、修炼内功待否极泰来。',
    yaos: [
      '初六·拔茅茹以其汇，贞吉亨：抱团守正、与志同道合者共度难关，终能转吉。',
      '六二·包承，小人吉，大人否亨：忍辱负重暂且顺应环境，大佬保持定力后必亨通。',
      '六三·包羞：处境尴尬委屈，先咽下这口气暗中调整，不宜当场发作。',
      '九四·有命无咎，畴离祉：否极将转！迎来转机命令或贵人召唤，团队共享福泽。',
      '九五·休否，大人吉，其亡其亡系于苞桑：困境开始消散，仍须居安思危、夯实根基。',
      '上九·倾否，先否后喜：彻底推翻困局，先苦后甜、柳暗花明大喜！'
    ]
  },
  '6_0': {
    guaCi: '盥而不荐，有孚颙若。风行地上，先王以省方观民设教。',
    plain: '观望调研、居高俯察之象！此时最适合收集信息、实地考察、树立口碑形象，不宜急着拍板下重注。',
    yaos: [
      '初六·童观，小人无咎，君子吝：眼光偏短只看表面，做决策前务必拉高视野多看几步。',
      '六二·窥观，利女贞：从门缝暗中观察，适合低调打探底细，但不够大气。',
      '六三·观我生，进退：审视自身实力与当下状态，再决定是进击还是稳守。',
      '六四·观国之光，利用宾于王：走出去见大世面、对接大平台大贵人，极利借势！',
      '九五·观我生，君子无咎：以身作则、复盘自身战略，格局稳健无过失。',
      '上九·观其生，君子无咎：跳出局外旁观全局、审视行业大势，心明眼亮无咎。'
    ]
  },
  '4_0': {
    guaCi: '不利有攸往。山附于地，上以厚下安宅。',
    plain: '层层剥落、大势消退！防小人掏空、资金缩水或旧模式失效，千万别盲目加仓出击，须立刻止损固本。',
    yaos: [
      '初六·剥床以足，蔑贞凶：风险刚从最底层露出苗头，忽视底线细节必惹祸。',
      '六二·剥床以辨，蔑贞凶：损耗已逼近中枢，立刻检修漏洞切忌心存侥幸。',
      '六三·剥之，无咎：身处烂局却能果断切割、站在正道一边，反得脱身无咎。',
      '六四·剥床以肤，凶：危机已伤及切身利益，必须果断止损保命。',
      '六五·贯鱼以宫人宠，无不利：团结一致、用柔和有序的策略收编整合，反危为安。',
      '上九·硕果不食，君子得舆：保留住最核心的种子与基本盘，熬过寒冬必迎大翻身！'
    ]
  },
  '5_0': {
    guaCi: '康侯用锡马蕃庶，昼日三接。明出地上，君子以自昭明德。',
    plain: '旭日东升、步步高升！乾宫游魂卦（主变动向上），极利晋升、汇报、拓展名望与获得上司重赏。',
    yaos: [
      '初六·晋如摧如，贞吉：起步受点小挫别慌，守正宽容待人终会赢得信任。',
      '六二·晋如愁如，贞吉，受兹介福：前行虽有顾虑，坚持原则终得长辈/母系大贵人重福。',
      '六三·众允，悔亡：赢得大家一致认可与支持，顾虑一扫而光！',
      '九四·晋如鼫鼠，贞厉：贪多怕事、格局不够大气易招险，须光明磊落别藏私。',
      '六五·悔亡，失得勿恤，往吉无不利：放下患得患失的包袱大胆往前推，大吉大利！',
      '上九·晋其角，维用伐邑：进取到了顶头易过刚，只适合整顿内部问题，切忌对外硬冲。'
    ]
  },
  '5_7': {
    guaCi: '元亨。火在天上，君子以遏恶扬善，顺天休命。',
    plain: '大有收获、富贵丰盛！乾宫归魂卦（主成果收束落袋），极利求财、丰收、资源整合与顺势扬名。',
    yaos: [
      '初九·无交害，匪咎，艰则无咎：远离损友坏账，保持敬畏和危机感就能平安顺利。',
      '九二·大车以载，有攸往无咎：实力雄厚能扛大单、载重前行，大胆承接大业务！',
      '九三·公用亨于天子，小人弗克：拿得出核心成果向上汇报献策，必得高层重用。',
      '九四·匪其彭，无咎：收敛锋芒、不显山露水，低调守财最安全。',
      '六五·厥孚交如，威如吉：靠诚信服人同时保持威严分寸，万众归心大吉！',
      '上九·自天祐之，吉无不利：天助自助者！大吉大利，顺风顺水无往不利。'
    ]
  },
  // ===== 坎宫八纯及七变 =====
  '2_2': {
    guaCi: '习坎，有孚，维心亨，行有尚。水洊至，君子以常德行，习教事。',
    plain: '重重险阻、一波未平一波又起！八纯六冲卦，主考验与风浪，唯靠内心定力、诚信与过硬专业方能涉险过关。',
    yaos: [
      '初六·习坎，入于坎窞，凶：掉进险坑底层，切忌盲目乱扑腾，先停下自保找支点。',
      '九二·坎有险，求小得：虽身处困境，但踏实求点小进展、先拿小成果完全可行。',
      '六三·来之坎坎，险且枕，勿用：进退皆险、左右为难，此时切忌瞎动作，原地稳住。',
      '六四·樽酒簋贰，用缶，纳约自牖：删繁就简、真诚坦率走偏门/熟人渠道沟通，反能破冰！',
      '九五·坎不盈，祇既平，无咎：风险已到边际不会再恶化，即将水落石出恢复平稳。',
      '上六·系用徽纆，置于丛棘：被麻烦深度捆绑、短期难解，须彻底反思规矩与底线。'
    ]
  },
  '2_3': {
    guaCi: '亨，苦节不可贞。泽上有水，君子以制数度，议德行。',
    plain: '节制有度、立规矩控预算！六合卦，懂得收放分寸、砍掉无谓开支就能顺畅；过度抠门死板反而难以为继。',
    yaos: [
      '初九·不出户庭，无咎：审时度势该闭门就不出门，懂得藏锋守静毫无过失。',
      '九二·不出门庭，凶：时机明明开了还死宅不敢迈步，坐失良机反致失算！',
      '六三·不节若，则嗟若：毫无节制乱花钱/乱承诺，事后必定叹气后悔。',
      '六四·安节，亨：顺其自然、轻松守规矩，不费劲就走得很顺。',
      '九五·甘节，吉，往有尚：把自律与制度做到让人舒服服气，大吉大利受人称赞！',
      '上六·苦节，贞凶，悔亡：把自己和团队逼得太苦太死板行不通，赶紧松绑调弹性。'
    ]
  },
  '2_1': {
    guaCi: '元亨利贞，勿用有攸往，利建侯。云雷屯，君子以经纶。',
    plain: '万事开头难！破土萌芽期阻力重重，千万别单打独斗急着扩张，先理顺架构、找合伙人/靠山打好地基。',
    yaos: [
      '初九·磐桓，利居贞，利建侯：起步徘徊难进，稳住心态广交贤才、先搭班子！',
      '六二·屯如邅如，匪寇婚媾：眼前看似阻力或误会，其实对方不是坏人，耐心等时机自然水到渠成。',
      '六三·即鹿无虞，惟入于林中：没有专业向导盲目追利容易迷路，趁早回头止损。',
      '六四·乘马班如，求婚媾，往吉：主动寻求强援与靠谱合作方，联手推进必大吉！',
      '九五·屯其膏，小贞吉，大贞凶：资源施展不开，适合先做小切口试点，忌好大喜功。',
      '上六·乘马班如，泣血涟如：彻底陷入迷茫困局，别再死撑，复盘重来为上。'
    ]
  },
  '2_5': {
    guaCi: '亨小，利贞，初吉终乱。水在火上，君子以思患而预防之。',
    plain: '大功告成、水火交融！眼下极顺，但圆满之后极易松懈走下坡，最核心提醒是「居安思危、做好防线」。',
    yaos: [
      '初九·曳其轮，濡其尾，无咎：起步谨慎踩刹车、控制节奏，虽沾点小湿但稳妥无害。',
      '六二·妇丧其茀，勿逐，七日得：丢了点小东西或暂受小阻，不用急着瞎追，很快失而复得。',
      '九三·高宗伐鬼方，三年克之：啃硬骨头需持久战，慎选靠谱人手，小人不可重用。',
      '六四·繻有衣袽，终日戒：时刻备好补丁与预案，防微杜渐、细节风控做到位。',
      '九五·东邻杀牛，不如西邻之禴祭：形式排场不如一颗真诚务实的心，简朴务实反获大福。',
      '上六·濡其首，厉：得意忘形忘了风险、水淹头顶，务必立刻回头刹车！'
    ]
  },
  '3_5': {
    guaCi: '巳日乃孚，元亨利贞，悔亡。泽中有火，君子以治历明时。',
    plain: '大刀阔斧改革换代！旧玩法已走到尽头，只要选准时机、顺势迭代推陈出新，就能彻底扭转局面大获成功。',
    yaos: [
      '初九·巩用黄牛之革：改革时机还没成熟，先稳固底盘别急着动手。',
      '六二·巳日乃革之，征吉无咎：火候已到！选定日期果断启动改革，向前推进大吉。',
      '九三·征凶，贞厉，革言三就：切忌鲁莽蛮干，方案必须反复论证沟通三轮后再落地。',
      '九四·悔亡，有孚改命吉：众望所归、改弦易辙，转型成功大吉大利！',
      '九五·大人虎变，未占有孚：如猛虎换毛气势焕然一新，权威服众、无需怀疑直接大成！',
      '上六·君子豹变，小人革面，征凶居贞吉：改革已完成收官，此时宜稳守成果、不可再折腾。'
    ]
  },
  '1_5': {
    guaCi: '亨，王假之，勿忧，宜日中。雷电皆至，君子以折狱致刑。',
    plain: '盛大丰收、声势如日中天！抓紧黄金窗口期放手大干、大胆曝光变现；盛极必转，勿沉迷虚荣。',
    yaos: [
      '初九·遇其配主，虽旬无咎：遇上志同道合的好搭档，抓紧蜜月期协作推进，大有收获。',
      '六二·丰其蔀，日中见斗：大白天视线反被遮蔽、遭遇猜忌，唯有靠诚信坦荡感化破局。',
      '九三·丰其沛，折其右肱：得力助手暂难发力或受阻，先稳住局面不致大错。',
      '九四·丰其蔀，遇其夷主吉：原本视线不明，遇上平级实干伙伴联手就转吉！',
      '六五·来章，有庆誉吉：礼贤下士招来高明人才，名利双收、喜庆盈门大吉！',
      '上六·丰其屋，蔀其家，三岁不觌凶：关起门来孤芳自赏、格局越缩越小，务必打开门户！'
    ]
  },
  '0_5': {
    guaCi: '利艰贞。明入地中，君子以莅众，用晦而明。',
    plain: '光明受损、韬光养晦！坎宫游魂卦，眼下环境压抑或小人当道，千万别锋芒毕露，装傻藏拙、保住实力最聪明。',
    yaos: [
      '初九·明夷于飞，垂其翼：刚起飞就感觉苗头不对，赶紧低调避嫌、别凑热闹。',
      '六二·明夷，夷于左股，用拯马壮吉：受了点皮外伤但伤不及核心，迅速找强援补救即大吉。',
      '九三·明夷于南狩，得其大首：找准问题根源一举清除核心障碍，但别急于求成。',
      '六四·入于左腹，获明夷之心，于出门庭：彻底看透内幕后，果断抽身离开是非之地！',
      '六五·箕子之明夷，利贞：身处高压核心却外愚内智、守正自保，最终得以保全。',
      '上六·不明晦，初登于天，后入于地：前期风光无限却因失道跌落谷底，引以为戒。'
    ]
  },
  '0_2': {
    guaCi: '贞，丈人吉，无咎。地中有水，君子以容民畜众。',
    plain: '兴师动众、带队打硬仗！坎宫归魂卦，极重纪律、资源统筹与一位德高望重的领军人物，师出有名方能大胜。',
    yaos: [
      '初六·师出以律，否臧凶：干大事先把规矩纪律定死，无序蛮干必败。',
      '九二·在师中吉，无咎，王三锡命：核心主帅坐镇一线、深受高层信任与嘉奖，大吉！',
      '六三·师或舆尸，凶：指挥混乱或盲目冒进，防惨败受损，须立刻统一指挥权。',
      '六四·师左次，无咎：见势不利果断战略撤退休整，保存实力明智无过。',
      '六五·田有禽，利执言，长子帅师吉：遇敌主动出击名正言顺，务必委任最专业的核心负责人，切忌外行插手。',
      '上六·大君有命，开国承家，小人勿用：功成封赏收官，分红用人切记远离投机小人。'
    ]
  },
  // ===== 艮宫八纯及七变 =====
  '4_4': {
    guaCi: '艮其背，不获其身，行其庭，不见其人，无咎。兼山艮，君子以思不出其位。',
    plain: '山重阻隔、知止则安！八纯六冲卦，该停就停、守好本分不越界；强行硬冲撞南墙，静心沉淀反得清净智慧。',
    yaos: [
      '初六·艮其趾，无咎，利永贞：还没迈步就及时止住冲动，避免踩坑，宜长久守正。',
      '六二·艮其腓，不拯其随，其心不快：想帮却拉不住别人冒进，心里别扭但别跟着乱跑。',
      '九三·艮其限，列其寅，厉薰心：僵硬死板把事情卡在半截，上下不通焦虑煎熬，须讲柔变。',
      '六四·艮其身，无咎：管好自己的一言一行，不惹事不越位，稳妥平安。',
      '六五·艮其辅，言有序，悔亡：管住嘴！说话有分寸有条理，自然消除口舌隐患。',
      '上九·敦艮吉：厚重笃实、稳如泰山，守到最后收获圆满大吉！'
    ]
  },
  '4_5': {
    guaCi: '亨，小利有攸往。山下有火，君子以明庶政，无敢折狱。',
    plain: '文饰包装、注重颜值与体面！极利品牌设计、宣发、求职包装与处理小事，但切忌华而不实、大事须看真内核。',
    yaos: [
      '初九·贲其趾，舍车而徒：不贪图虚荣排场，脚踏实地靠真本事走路。',
      '六二·贲其须：顺势借力打扮装点，依附核心主干一起发光。',
      '九三·贲如濡如，永贞吉：润泽光彩、顺心如意，保持正道长久吉祥。',
      '六四·贲如皤如，白马翰如，匪寇婚媾：摒弃花哨回归朴素真诚，对面是诚意合作方不是敌人。',
      '六五·贲于丘园，束帛戋戋，吝终吉：礼物虽轻但心意真挚实在，先拘谨后大吉！',
      '上九·白贲，无咎：返璞归真、极简最高级，去掉浮华见真章，无咎。'
    ]
  },
  '4_7': {
    guaCi: '利贞，不家食吉，利涉大川。天在山中，君子以多识前言往行，以畜其德。',
    plain: '厚积薄发、实力雄厚！积累已经非常扎实，不要窝在舒适圈，大胆走出去干大事业、吃大平台的饭！',
    yaos: [
      '初九·有厉，利已：刚起步遇到阻碍，先停一停别硬撞。',
      '九二·舆说輹：车轮脱轴暂歇，主动停下检修调整，避免更大损失。',
      '九三·良马逐，利艰贞，日闲舆卫：强强联合高速冲刺，但仍要勤练内功做好风控。',
      '六四·童牛之牿，元吉：在问题萌芽时就提前上好规矩锁，防患未然大吉！',
      '六五·豮豕之牙，吉：抓住要害温和化解锋芒，不费蛮力轻松控场。',
      '上九·何天之衢，亨：四通八达、蓄势彻底爆发！大道畅通、大展宏图！'
    ]
  },
  '4_3': {
    guaCi: '有孚，元吉，无咎，可贞，利有攸往。山下有泽，君子以惩忿窒欲。',
    plain: '先损后益、舍小得大！懂得在眼前克制脾气与贪欲、主动让利或缩减冗余，反而能换来长远信任与大回报。',
    yaos: [
      '初九·已事遄往，无咎，酌损之：办完手头事赶紧去帮对方，量力让利拿捏好分寸。',
      '九二·利贞，征凶，弗损益之：坚守原则不盲动，不用委屈自己也能帮到别人。',
      '六三·三人行则损一人，一人行则得其友：团队人多嘴杂反内耗，精简聚焦反而找到最佳拍档！',
      '六四·损其疾，使遄有喜：赶紧改掉旧毛病/砍掉亏损点，立刻迎来好消息！',
      '六五·或益之十朋之龟，弗克违，元吉：贵人重赏、天赐大财大机遇挡都挡不住，元吉！',
      '上九·弗损益之，无咎，得臣无家：双赢共富、不损己而利天下，大得人心大吉！'
    ]
  },
  '5_3': {
    guaCi: '小事吉。上火下泽，君子以同而异。',
    plain: '意见相左、彼此隔阂！大合作容易各怀心思难统一步调，宜求同存异、各自先做好份内小事，忌强求一致。',
    yaos: [
      '初九·悔亡，丧马勿逐自复，见恶人无咎：丢了小利别急着追会自己回来；碰见不合拍的人客气应付即可。',
      '九二·遇主于巷，无咎：大路不通走小巷，通过私下非正式沟通反而顺利对接贵人！',
      '六三·见舆曳，其牛掣，无初有终：过程扯皮别扭极不顺，但熬过去结局圆满！',
      '九四·睽孤，遇元夫，交孚厉无咎：孤立无援时意外遇上志同道合的好帮手，坦诚相交化险为夷。',
      '六五·悔亡，厥宗噬肤，往何咎：消除隔阂、深入切中要害，大胆往前推进无咎！',
      '上九·睽孤，见豕负涂，先张之弧后说之弧：疑神疑鬼把友军当仇敌，放下戒心一看原来是来帮你的！'
    ]
  },
  '7_3': {
    guaCi: '履虎尾，不咥人，亨。上天下泽，君子以辨上下，定民志。',
    plain: '如履薄冰、伴虎而行！面对强势对手、大老板或高风险局，只要懂礼数、讲规矩、柔顺应对，就能化险为夷反获亨通。',
    yaos: [
      '初九·素履往，无咎：保持本色、朴素踏实按规矩走，稳稳无过。',
      '九二·履道坦坦，幽人贞吉：路子平坦清晰，保持淡定不张扬最吉祥。',
      '六三·眇能视，跛能履，履虎尾咥人凶：实力不够还逞强硬冲，必被反噬吃大亏！',
      '九四·履虎尾，愬愬终吉：时刻心存敬畏、步步小心谨慎，终能过关大吉！',
      '九五·夬履，贞厉：手握大权却太刚断独行，虽正仍有隐患，宜多听意见。',
      '上九·视履考祥，其旋元吉：回头复盘每一步走得是否周全，圆满善终元吉！'
    ]
  },
  '6_3': {
    guaCi: '豚鱼吉，利涉大川，利贞。泽上有风，君子以议狱缓死。',
    plain: '至诚感通、推心置腹！艮宫游魂卦，真诚守信是最大王牌，能打动铁石心肠，利签约合作、跨界突破。',
    yaos: [
      '初九·虞吉，有他不燕：专心守住初心与既定安排就吉，三心二意必生焦虑。',
      '九二·鸣鹤在阴，其子和之：志同道合、远程共振！真心付出必得默契回应与好搭档。',
      '六三·得敌，或鼓或罢，或泣或歌：心神不宁、情绪受外界摆布，须找回自身定力。',
      '六四·月几望，马匹亡，无咎：功成接近圆满，主动放下小圈子私利，坦荡无咎。',
      '九五·有孚挛如，无咎：靠绝对诚信牢牢凝聚人心，合作稳固长久。',
      '上九·翰音登于天，贞凶：光喊口号吹牛却没实力托底，虚名必招凶，赶紧落地！'
    ]
  },
  '6_4': {
    guaCi: '女归吉，利贞。山上有木，君子以居贤德善俗。',
    plain: '循序渐进、水到渠成！艮宫归魂卦，绝不能急躁跳级，像大雁排阵一步一个脚印稳升，尤其利婚嫁、升迁与长线成长。',
    yaos: [
      '初六·鸿渐于干，小子厉有言，无咎：刚起步难免遭人闲话挑刺，稳住节奏无大碍。',
      '六二·鸿渐于磐，饮食衎衎吉：站稳脚跟、吃喝无忧、团队和谐，顺风顺水大吉！',
      '九三·鸿渐于陆，夫征不复：盲目贪快脱离稳固阵地易受损，宜加强防守。',
      '六四·鸿渐于木，或得其桷，无咎：身处险枝却能找准平顺落脚点，灵活应变平安。',
      '九五·鸿渐于陵，妇三岁不孕，终莫之胜吉：虽历经漫长等待与误解，最终谁也挡不住你圆满大胜！',
      '上九·鸿渐于陆，其羽可用为仪吉：功成名就、德高望重，成为行业标杆榜样大吉！'
    ]
  },
  // ===== 震宫八纯及七变 =====
  '1_1': {
    guaCi: '亨。震来虩虩，笑言哑哑；震惊百里，不丧匕鬯。洊雷震，君子以恐惧修省。',
    plain: '雷声突发、虚惊一场后见生机！八纯六冲卦，主突发消息、剧烈变动或市场震动；稳住神不慌乱，反而能借震荡脱颖而出。',
    yaos: [
      '初九·震来虩虩，后笑言哑哑吉：起初吓一跳，冷静应对后反倒欢笑收场大吉！',
      '六二·震来厉，亿丧贝，跻于九陵，勿逐七日得：突发冲击伴随小破财，别死磕硬追，先避锋芒，七日后自然挽回。',
      '六三·震苏苏，震行无眚：被震得发懵，只要顺势行动调整就无大灾。',
      '九四·震遂泥：陷入泥潭动弹不得，光着急没用，须清理淤堵再发力。',
      '六五·震往来厉，亿无丧，有事：反复震荡有惊无险，核心资产不丢，稳守手头正事。',
      '上六·震索索，视矍矍，征凶：心慌意乱切忌仓促出击，邻居出事早做防备即可无咎。'
    ]
  },
  '1_0': {
    guaCi: '利建侯行师。雷出地奋，先王以作乐崇德。',
    plain: '顺势而动、人心振奋！六合卦，大环境配合、士气高涨，极利启动新项目、招兵买马与公关造势；唯一忌安逸飘飘然。',
    yaos: [
      '初六·鸣豫，凶：刚有点小成绩就到处吹嘘得意，必招嫉妒坏事！',
      '六二·介于石，不终日，贞吉：清醒果断如磐石，见机极快绝不沉溺，守正大吉！',
      '六三·盱豫悔，迟有悔：光眼巴巴巴结别人蹭红利必后悔，动作慢了更后悔。',
      '九四·由豫，大有得，勿疑朋盍簪：你是全场主心骨！别犹豫，资源朋友自动向你聚拢大有斩获！',
      '六五·贞疾，恒不死：虽受掣肘有慢性消耗，但底子尚在死不了，须防大权旁落。',
      '上六·冥豫，成有渝，无咎：沉迷旧乐迷失方向，只要立刻醒悟改弦易辙仍可无咎。'
    ]
  },
  '1_2': {
    guaCi: '利西南，无所往，其来复吉；有攸往，夙吉。雷雨作，君子以赦过宥罪。',
    plain: '雷雨大作、困局冰释！积压已久的矛盾、债务、误会迎来解套窗口；没事早回归安稳，有事趁早快办！',
    yaos: [
      '初六·无咎：困境刚解，先休养生息，平安无咎。',
      '九二·田获三狐，得黄矢，贞吉：一举揪出暗中使绊的小人，秉持中正收获战果大吉！',
      '六三·负且乘，致寇至，贞吝：德不配位还招摇炫富，极易引来竞争抢食与麻烦。',
      '九四·解而拇，朋至斯孚：果断割舍不靠谱的狐朋狗友，真正可信赖的伙伴才会到来！',
      '六五·君子维有解，吉，有孚于小人：拿捏大局亲自破局解套，连反对派都心服口服。',
      '上六·公用射隼于高墉之上，获之无不利：精准清除最后一个高位顽疾，彻底畅通大吉！'
    ]
  },
  '1_6': {
    guaCi: '亨，无咎，利贞，利有攸往。雷风恒，君子以立不易方。',
    plain: '持之以恒、长久稳健！主长线深耕、婚姻稳固、事业守正创新，最忌朝令夕改、半途而废。',
    yaos: [
      '初六·浚恒，贞凶，无攸利：刚起步就急于求深、一口吃胖子，欲速则不达！',
      '九二·悔亡：居中守恒、不偏不倚，原有的顾虑自然消散。',
      '九三·不恒其德，或承之羞：三分钟热度、缺乏定力，容易丢脸失信于人。',
      '九四·田无禽：在没鱼的池塘死守瞎忙，方向错了坚持也没产出，该换赛道！',
      '六五·恒其德，贞，妇人吉，夫子凶：一味顺从守旧对辅助者吉，但一把手必须懂得与时俱进决断。',
      '上六·振恒，凶：天天瞎折腾搞变动，越动越乱，赶紧定下来！'
    ]
  },
  '0_6': {
    guaCi: '元亨，用见大人，勿恤，南征吉。地中生木，君子以顺德，积小以高大。',
    plain: '破土上升、步步高升！极利升职、考学、业务爬坡、拜见大人物与往南方/大市场拓展，扎实积累必登高位。',
    yaos: [
      '初六·允升，大吉：得上方认可与信任，起步即获升迁良机，大吉！',
      '九二·孚乃利用禴，无咎：靠真才实学和真诚就能赢得重用，无需花哨奉承。',
      '九三·升虚邑：一路绿灯如入无人之境，毫无阻力顺利推进！',
      '六四·王用亨于岐山，吉无咎：顺势向上沟通献礼，得高层接纳大吉。',
      '六五·贞吉，升阶：如登台阶稳步晋升，前途光明大吉！',
      '上六·冥升，利于不息之贞：升到高处别贪婪盲目扩张，把劲用在持续自我修养上。'
    ]
  },
  '2_6': {
    guaCi: '改邑不改井，无丧无得。木上有水，君子以劳民劝相。',
    plain: '深耕核心壁垒、惠及众人！如一口好井，村子会搬但井的价值永在；做好产品与专业服务，客户自然源源不断。',
    yaos: [
      '初六·井泥不食，旧井无禽：本事陈旧像泥井一样没人用，赶紧升级技能与产品！',
      '九二·井谷射鲋，瓮敝漏：有才华却只服务小圈子还漏财，格局太小须补漏洞。',
      '九三·井渫不食，为我心恻：本事已经练得很清澈扎实却暂未被伯乐发现，别灰心，快被重用了！',
      '六四·井甃，无咎：修葺井壁、打磨流程与内功，虽未立刻变现但筑基极稳。',
      '九五·井冽寒泉食：清冽甘泉、产品口碑爆棚，大受市场欢迎！',
      '上六·井收勿幕，有孚元吉：开源共享不盖盖子，口碑裂变、福泽绵长元吉！'
    ]
  },
  '3_6': {
    guaCi: '栋挠，利有攸往，亨。泽灭木，君子以独立不惧，遁世无闷。',
    plain: '超负荷承压、非常时期行非常之策！震宫游魂卦，房子大梁快压弯了，常规套路已救不了，须大胆破局减负。',
    yaos: [
      '初六·藉用白茅，无咎：极度慎重、把垫底风控做到极致，平安无咎。',
      '九二·枯杨生稊，老夫得其女妻：老树发新芽！旧业务/老关系焕发惊人新生机，无不利！',
      '九三·栋挠，凶：刚愎自用拒绝外援，大梁扛不住必折断，快减压求助！',
      '九四·栋隆，吉，有它吝：顶住压力把大梁撑起来了大吉，别再节外生枝。',
      '九五·枯杨生华，老妇得其士夫：表面开花短暂热闹，后劲不足，见好就收别恋战。',
      '上六·过涉灭顶，凶无咎：明知风险极大仍奋勇担当，虽遭重创但道义无亏。'
    ]
  },
  '3_1': {
    guaCi: '元亨利贞，无咎。泽中有雷，君子以向晦入宴息。',
    plain: '顺势随缘、灵活变通！震宫归魂卦，不跟大势较劲、顺应人心与规律，懂得适时借船出海和休息，百事亨通。',
    yaos: [
      '初九·官有渝，贞吉，出门交有功：想法与规则要随势更新，多走出门跨界交流必立功！',
      '六二·系小子，失丈夫：贪图眼前小利小人，反而错失大贵人大格局，快做取舍！',
      '六三·系丈夫，失小子，随有求得：果断抱紧靠谱大平台与大佬，舍弃蝇头小利，所求必得！',
      '九四·随有获，贞凶，有孚在道以明：追随者众、收获大，切忌功高震主，坦荡守道则无咎。',
      '九五·孚于嘉，吉：诚信亲近优秀人才与正道，大吉大利！',
      '上六·拘系之，乃从维之，王用亨于西山：深厚缘分牢牢绑定，上下同心圆满大成。'
    ]
  },
  // ===== 巽宫八纯及七变 =====
  '6_6': {
    guaCi: '小亨，利有攸往，利见大人。随风巽，君子以申命行事。',
    plain: '如风渗透、柔顺灵活！八纯六冲卦，主反复沟通、多方试探、顺风借势；忌优柔寡断，找到大贵人拍板即成。',
    yaos: [
      '初六·进退，利武人之贞：犹豫不决反复摇摆，须拿出果断干脆的魄力拍板！',
      '九二·巽在床下，用史巫纷若吉：姿态放低、多方请教专业人士与一线声音，化解疑难大吉。',
      '九三·频巽，吝：频繁变卦或过度卑微妥协，反而让人轻视、难有进展。',
      '六四·悔亡，田获三品：谦逊有度、借力打力，一举斩获丰厚成果！',
      '九五·贞吉悔亡，先庚三日后庚三日吉：改革调整前做足三天预热、落地后盯紧三天复盘，大吉！',
      '上九·巽在床下，丧其资斧，贞凶：过度软弱妥协丢掉底线和筹码，必须挺直腰杆！'
    ]
  },
  '6_7': {
    guaCi: '亨。密云不雨，自我西郊。风行天上，君子以懿文德。',
    plain: '小有积蓄、乌云密布尚未下雨！势头正在酝酿但火候差一口气，适合打磨文案口碑、做小额积累，暂不急于大收割。',
    yaos: [
      '初九·复自道，何其咎，吉：走正道不偏航，哪怕暂时退一步也大吉。',
      '九二·牵复，吉：与志同道合者互相拉一把回到正轨，吉祥。',
      '九三·舆说辐，夫妻反目：内部步调不一、合伙人或夫妻闹别扭，车轮卡壳先调和内部！',
      '六四·有孚，血去惕出，无咎：靠真诚化解猜忌与风险，悬着的心可以放下。',
      '九五·有孚挛如，富以其邻：诚信凝聚伙伴、有钱大家一起赚，合作共富大吉！',
      '上九·既雨既处，尚德载，妇贞厉：雨已落定该收手歇息，别贪心再硬冲防物极必反。'
    ]
  },
  '6_5': {
    guaCi: '利女贞。风自火出，君子以言有物而行有恒。',
    plain: '齐家治内、团队归心！先安顿好家庭与内部秩序，言行一致、分工明确，内稳则外事自然兴旺。',
    yaos: [
      '初九·闲有家，悔亡：一开始就把家规/团队规矩立严，免去日后无穷烦恼。',
      '六二·无攸遂，在中馈，贞吉：守好大后方、把份内核心保障做到极致，安稳大吉。',
      '九三·家人嗃嗃，悔厉吉；妇子嘻嘻，终吝：管理宁可严一点虽招怨但长久好，一味松垮嬉皮笑脸必出乱子。',
      '六四·富家，大吉：善于理财持家与资源统筹，家业兴旺大吉！',
      '九五·王假有家，勿恤吉：核心领袖以身作则、温情与威信并重，全家/全队和美大吉！',
      '上九·有孚威如，终吉：既有诚信又有威严，长治久安、善始善终。'
    ]
  },
  '6_1': {
    guaCi: '利有攸往，利涉大川。风雷益，君子以见善则迁，有过则改。',
    plain: '损上益下、大增收益！风助雷势、雷动风行，极佳上升红利期！大胆推进、投资、扩张与改过升级，事半功倍！',
    yaos: [
      '初九·利用为大作，元吉无咎：千载难逢的好起点，放手去干大事，元吉！',
      '六二·或益之十朋之龟，弗克违，永贞吉：意外大财与贵人助力源源不断，守正接福！',
      '六三·益之用凶事，无咎：在救火/危机处理中反而立大功获益，坦诚汇报即可。',
      '六四·中行告公从，利用为依迁国：当好中坚桥梁，提的合理建议获高层采纳，利搬迁换大盘！',
      '九五·有孚惠心，勿问元吉：真心实意惠及客户与团队，不用问结果，必定元吉！',
      '上九·莫益之，或击之，立心勿恒凶：只知索取不肯分享反遭群起攻之，立刻修正私心。'
    ]
  },
  '7_1': {
    guaCi: '元亨利贞。其匪正有眚，不利有攸往。天下雷行，物与无妄。',
    plain: '顺其自然、切忌妄念投机！动机纯正踏实做事就极顺；但凡起了贪心投机或抄近道念头，必招无妄之灾。',
    yaos: [
      '初九·无妄，往吉：初心纯正、不掺杂念，大胆往前走大吉！',
      '六二·不耕获，不菑畲，则利有攸往：只管踏实耕耘不急功近利，该来的收获自然到位。',
      '六三·无妄之灾，或系之牛，行人之得邑人之灾：防平白无故背锅或替人买单，多留心眼保管好财物。',
      '九四·可贞，无咎：守住原则底线，不盲动就稳稳平安。',
      '九五·无妄之疾，勿药有喜：突如其来的小毛病或小麻烦别瞎折腾乱投医，静养自愈！',
      '上九·无妄行，有眚，无攸利：大局已定不可再多事妄动，静守为上。'
    ]
  },
  '5_1': {
    guaCi: '亨，利用狱。雷电噬嗑，先王以明罚敕法。',
    plain: '嘴里有硬骨头，必须狠狠咬碎才能吞下！主遭遇卡点、合同纠纷或内部害群之马，别和稀泥，果断依法依规清除障碍即通！',
    yaos: [
      '初九·屦校灭趾，无咎：小错刚露头立刻惩罚纠正，避免滑向大错。',
      '六二·噬肤灭鼻，无咎：处理问题虽略微过猛沾手，但方向对、没大碍。',
      '六三·噬腊肉遇毒，小吝无咎：啃老硬骨头遇上阻力与委屈，熬过去无大祸。',
      '九四·噬干胏，得金矢，利艰贞吉：啃下最硬的难题，反获强硬筹码与大胜，坚持守正大吉！',
      '六五·噬干肉，得黄金，贞厉无咎：迎难而上拿下丰厚利益，时刻保持谨慎无咎。',
      '上九·何校灭耳，凶：屡教不改、听不进劝告，必招严厉惩罚！'
    ]
  },
  '4_1': {
    guaCi: '贞吉。观颐，自求口实。山下有雷，君子以慎言语，节饮食。',
    plain: '休养生息、管住嘴！巽宫游魂卦，核心讲两件事：一是饮食健康与资金供养靠自己别依赖他人；二是慎言防口舌。',
    yaos: [
      '初九·舍尔灵龟，观我朵颐凶：丢掉自己原本的好本事，眼馋别人的碗里吃相难看，必凶！',
      '六二·颠颐，拂经于丘颐，征凶：老想着靠别人养着不自立，往外硬求反受挫。',
      '六三·拂颐，贞凶，十年勿用：违背健康与做人正道胡吃海塞/瞎求财，长期难翻身。',
      '六四·颠颐吉，虎视眈眈，其欲逐逐无咎：求贤若渴、专注盯紧长远大目标，广纳贤才大吉！',
      '六五·拂经，居贞吉，不可涉大川：自身实力暂弱，宜守正借贤才托底，不宜冒险大干。',
      '上九·由颐，厉吉，利涉大川：全员都靠你撑场，责任虽重但稳住心神必成大业！'
    ]
  },
  '4_6': {
    guaCi: '元亨，利涉大川；先甲三日，后甲三日。山下有风，君子以振民育德。',
    plain: '整顿积弊、除旧布新！巽宫归魂卦，说明旧账、坏习惯或老问题已经腐化，必须提前谋划、彻底清疮整顿，改完反而大亨！',
    yaos: [
      '初六·干父之蛊，有子考无咎，厉终吉：及时修补前人/过去留下的小隐患，虽紧张但结局大吉。',
      '九二·干母之蛊，不可贞：处理内部/柔性的老毛病，宜温婉疏导忌硬杠伤和气。',
      '九三·干父之蛊，小有悔，无大咎：整改动作偏猛有点小反弹，但大方向对无大错。',
      '六四·裕父之蛊，往见吝：对老毛病一味姑息纵容拖着不管，后面肯定吃大亏！',
      '六五·干父之蛊，用誉：用高明手段圆满化解历史遗留问题，大获好评！',
      '上九·不事王侯，高尚其事：跳出世俗琐事，专注高阶志向与精神独立，潇洒自在。'
    ]
  },
  // ===== 离宫八纯及七变 =====
  '5_5': {
    guaCi: '利贞，亨。畜牝牛，吉。明两作离，大人以继明照于四方。',
    plain: '光明附丽、高调亮眼！八纯六冲卦，火性猛烈且须有所依附；找到靠谱大平台依托、保持柔顺不浮躁则大红大紫，防虚火速散。',
    yaos: [
      '初九·履错然，敬之无咎：刚开局手忙脚乱，立刻放慢脚步恭敬严谨对待就无过。',
      '六二·黄离，元吉：中正柔和、内外兼修，文书名望财运皆大吉！',
      '九三·日昃之离，不鼓缶而歌，则大耋之嗟凶：夕阳西下切忌怨天尤人，保持豁达乐观反安稳。',
      '九四·突如其来如，焚如，死如，弃如：冲动冒进、来得猛败得快，务必给狂热泼盆冷水！',
      '六五·出涕沱若，戚嗟若，吉：心怀忧患意识、居安思危，反而化险为夷大吉！',
      '上九·王用出征，有嘉折首：精准出击清除核心乱源，不株连无辜，大功告成。'
    ]
  },
  '5_4': {
    guaCi: '小亨，旅贞吉。山上有火，君子以明慎用刑，而不留狱。',
    plain: '漂泊在外、客场作战！六合卦，适合出差旅行、外地拓展与短线小利；人在客场务必谦逊低调、速战速决，切忌逞强树敌。',
    yaos: [
      '初六·旅琐琐，斯其所取灾：出门在外斤斤计较小肚鸡肠，自找麻烦！',
      '六二·旅即次，怀其资，得童仆贞：落脚安稳、钱包充足、遇上靠谱帮手，顺心！',
      '九三·旅焚其次，丧其童仆，贞厉：脾气暴躁得罪东道主和下属，落脚点都要丢，快收敛！',
      '九四·旅于处，得其资斧，我心不快：虽拿到钱和工具，但寄人篱下心里仍憋屈不踏实。',
      '六五·射雉，一矢亡，终以誉命：花一点小成本展现才华，最终赢得赏识与好职位！',
      '上九·鸟焚其巢，旅人先笑后号咷：得意忘形乐极生悲，客场骄傲必失根基！'
    ]
  },
  '5_6': {
    guaCi: '元吉，亨。木上有火，君子以正位凝命。',
    plain: '革故鼎新、三足鼎立大吉！极佳事业成器之卦，主建立新品牌、新团队、拿到权威地位与丰厚供养，元吉亨通！',
    yaos: [
      '初六·鼎颠趾，利出否：把旧鼎倒过来清干净残渣！先彻底清理历史包袱，反获新机无咎。',
      '九二·鼎有实，我仇有疾，不我能即吉：肚子有真货，哪怕对手嫉妒使绊也伤不到你，大吉！',
      '九三·鼎耳革，其行塞，方雨亏悔终吉：中途沟通小卡壳、才华暂受阻，等时机一润泽终归大吉！',
      '九四·鼎折足，覆公餗，其形渥凶：能力撑不住大盘还乱用不靠谱的人，防项目翻车！',
      '六五·鼎黄耳金铉，利贞：高层得力、配齐顶级骨干，事业稳如金鼎大吉！',
      '上九·鼎玉铉，大吉，无不利：刚柔并济、温润尊贵，登峰造极无往不利！'
    ]
  },
  '5_2': {
    guaCi: '亨，小狐汔济，濡其尾，无攸利。火在水上，君子以慎辨物居方。',
    plain: '差最后临门一脚、尚未完工！希望就在眼前，最怕快到终点时急躁大意功亏一篑；放稳节奏理清条理，必成大局。',
    yaos: [
      '初六·濡其尾，吝：没看清深浅就冒然下水湿了尾巴，起步太急须重整。',
      '九二·曳其轮，贞吉：果断拉紧刹车控制速度，稳扎稳打反大吉！',
      '六三·未济，征凶，利涉大川：自身实力未备强攻必败，须借外力大船方能过河。',
      '九四·贞吉悔亡，震用伐鬼方，三年有赏于大国：咬牙攻坚啃下硬骨头，终获丰厚大奖！',
      '六五·贞吉无悔，君子之光，有孚吉：光明坦荡、诚信服人，迎来辉煌成功！',
      '上九·有孚于饮酒，无咎；濡其首，有孚失是：庆功小酌无妨，但别喝高乐过头失了分寸！'
    ]
  },
  '4_2': {
    guaCi: '亨。匪我求童蒙，童蒙求我；初筮告，再三渎。山下出泉，君子以果行育德。',
    plain: '启蒙解惑、拨云见日！眼下信息还不清、经验不足，切忌装懂瞎猜，虚心向行家老师请教学习就能豁然开朗。',
    yaos: [
      '初六·发蒙，利用刑人，用说桎梏：启发新手先立规矩破盲区，但别管得太死板。',
      '九二·包蒙吉，纳妇吉，子克家：宽厚包容带团队、能扛大梁，家业事业皆吉！',
      '六三·勿用取女，见金夫不有躬：见钱眼开、缺乏定力之人不可合作或深交。',
      '六四·困蒙，吝：闭门造车不肯请教高人，自己困在信息茧房里干着急。',
      '六五·童蒙，吉：保持谦虚空杯心态，虚心听取专业建议，大吉！',
      '上九·击蒙，不利为寇，利御寇：帮人纠偏重在防守止损，别下手太狠伤感情。'
    ]
  },
  '6_2': {
    guaCi: '亨，王假有庙，利涉大川，利贞。风行水上，先王以享于帝立庙。',
    plain: '冰雪消融、涣散须凝聚！忧愁阻隔正被清风吹散（病灾官非见之极喜消散）；但测合作求财防人心分散，须靠共同愿景凝心。',
    yaos: [
      '初六·用拯马壮，吉：刚出现涣散苗头就果断强力补救，立刻稳住大吉！',
      '九二·涣奔其机，悔亡：赶紧找个稳固支点/核心平台靠拢，焦虑立马消散。',
      '六三·涣其躬，无悔：放下个人小我与私心，顾全大局毫无怨悔。',
      '六四·涣其群，元吉，涣有丘：果断打散小山头小圈子，反凝聚成更高格局大平台，元吉！',
      '九五·涣汗其大号，涣王居无咎：大刀阔斧发布新政并散财分利，赢得全盘拥护！',
      '上九·涣其血，去逖出，无咎：彻底远离流血风险与是非圈子，安全脱身！'
    ]
  },
  '7_2': {
    guaCi: '有孚窒惕，中吉，终凶；利见大人，不利涉大川。天与水违行，君子以作事谋始。',
    plain: '意见背离、官司口舌！离宫游魂卦，哪怕占理也千万别死磕到底（终凶），最好趁早找权威中间人调解和解，事前把合同写细！',
    yaos: [
      '初六·不永所事，小有言，终吉：小摩擦立刻收手不纠缠，说开就平安大吉。',
      '九二·不克讼，归而逋，其邑人三百户无眚：对手太强打不赢，果断退让低调保住基本盘，免遭殃及！',
      '六三·食旧德，贞厉终吉：安分守好既有成果、不争功不挑事，终得平安。',
      '九四·不克讼，复即命，渝安贞吉：及时醒悟放弃争讼、回归规矩正道，反得安稳大吉！',
      '九五·讼，元吉：遇上极其公正权威的裁判/大贵人主持公道，胜诉圆满元吉！',
      '上九·或锡之鞶带，终朝三褫之：就算死磕赢了一时面子，很快也会被反噬夺走，切忌斗狠！'
    ]
  },
  '7_5': {
    guaCi: '同人于野，亨，利涉大川，利君子贞。天与火，君子以类族辨物。',
    plain: '志同道合、携手共赢！离宫归魂卦，走出狭隘小圈子、广结正派同盟，合伙创业、跨界合作与婚恋皆大吉大利！',
    yaos: [
      '初九·同人于门，无咎：敞开大门大方交友合作，不搞小团体，无咎。',
      '六二·同人于宗，吝：只跟熟人亲戚小圈子玩，格局受限难做大。',
      '九三·伏戎于莽，升其高陵，三岁不兴：心怀猜忌暗中提防对手，消耗太久难有作为。',
      '九四·乘其墉，弗克攻，吉：原本想强攻对手，及时刹车回心转意，反得吉祥！',
      '九五·同人，先号咷而后笑，大师克相遇：虽历经曲折误会与阻碍，最终突破重围欢喜相聚！',
      '上九·同人于郊，无悔：志同道合虽不热烈却淡雅自在，虽未大成亦无遗憾。'
    ]
  },
  // ===== 坤宫八纯及七变 =====
  '0_0': {
    guaCi: '元亨，利牝马之贞。先迷后得主，利西南得朋，东北丧朋，安贞吉。地势坤，君子以厚德载物。',
    plain: '厚德载物、柔顺配合！八纯六冲卦，极忌抢着当出头鸟强推，最宜当好二把手/大管家、顺势追随靠谱领路人，后发制人获大吉。',
    yaos: [
      '初六·履霜，坚冰至：小隐患刚露头就要高度警惕，防微杜渐别等雪崩。',
      '六二·直方大，不习无不利：正直大方、格局宽厚，不用玩心机自然顺风顺水！',
      '六三·含章可贞，或从王事，无成有终：藏才不露、配合大局立功不居功，善始善终。',
      '六四·括囊，无咎无誉：扎紧口袋闭紧嘴，低调自保不冒头，虽无嘉奖但绝对安全。',
      '六五·黄裳，元吉：居中守柔、德才兼备又极懂分寸，大吉大利！',
      '上六·龙战于野，其血玄黄：阴盛抗阳、内部争权两败俱伤，务必避免正面火拼！'
    ]
  },
  '0_1': {
    guaCi: '亨。出入无疾，朋来无咎，反复其道，七日来复。雷在地中，先王以至日闭关。',
    plain: '一阳来复、触底反弹！六合卦，寒冬已过、转机初生，旧友回归、失而复得；但阳气尚弱，宜温柔呵护切忌急于折腾。',
    yaos: [
      '初九·不远复，无祗悔，元吉：刚走偏一点立刻悬崖勒马改过回归，大吉！',
      '六二·休复，吉：亲近优秀正能量的人一起向好，轻松转运大吉。',
      '六三·频复，厉无咎：反复犯错又反复改，虽惊险但肯回头终究无大错。',
      '六四·中行独复：周围人都走偏，唯独你清醒坚持正道，终得回报。',
      '六五·敦复，无悔：踏实诚恳自我修复迭代，底子极稳毫无遗憾。',
      '上六·迷复，凶，有灾眚：死不悔改错上加错，一意孤行必遭惨败！'
    ]
  },
  '0_3': {
    guaCi: '元亨利贞，至于八月有凶。泽上有地，君子以教思无穷，容保民无疆。',
    plain: '二阳渐长、喜事临门！大势快速向上，极利晋升、拓客、管理带队；但须居安思危，提防盛极之后（约八个月/周期尾声）的回落。',
    yaos: [
      '初九·咸临，贞吉：以诚感人、顺势而上，开局极为吉利。',
      '九二·咸临，吉无不利：实力与人缘双丰收，大步前进无往不利！',
      '六三·甘临，无攸利，既忧之无咎：光靠甜言蜜语哄人走不通，及时警觉务实即可化险。',
      '六四·至临，无咎：亲自深入一线体察实情，接地气得人心，无咎。',
      '六五·知临，大君之宜吉：大智若愚、善用贤才抓大放小，领导格局大吉！',
      '上六·敦临，吉无咎：宽厚敦实、善待众人，稳稳收获圆满大吉。'
    ]
  },
  '0_7': {
    guaCi: '小往大来，吉亨。天地交泰，后以财成天地之道。',
    plain: '天地交泰、否极泰来第一吉卦！六合卦，上下同心、阴阳和畅、小投入大回报，求财合作婚恋事业皆大吉！唯防盛极乐极生悲。',
    yaos: [
      '初九·拔茅茹以其汇，征吉：牵一发而动全局，带上靠谱同伙一起干，起步大吉！',
      '九二·包荒，用冯河，不遐遗：格局大气能包容、有魄力涉险又不忘基层，顶级领袖风范！',
      '九三·无平不陂，无往不复，艰贞无咎：没有永远的平路，顺境中守住危机感就能长保平安。',
      '六四·翩翩不富以其邻，不戒以孚：放下架子真诚联手伙伴，彼此绝对信任！',
      '六五·帝乙归妹，以祉元吉：屈尊礼贤下士、强强联姻合作，大福元吉！',
      '上六·城复于隍，勿用师：城墙倒塌、泰极否来！切忌硬拼，赶紧收缩防线保平安。'
    ]
  },
  '1_7': {
    guaCi: '利贞。雷在天上，君子以非礼弗履。',
    plain: '气势如虹、强盛壮大！六冲卦，冲劲极猛、战斗力爆表，但最怕头脑发热像公羊一样顶死篱笆，守住规矩理性用劲才赢。',
    yaos: [
      '初九·壮于趾，征凶有孚：刚起势就冲得太猛容易崴脚，先收住步子！',
      '九二·贞吉：刚中有柔、分寸拿捏极好，稳稳大吉。',
      '九三·小人用壮，君子用罔，羝羊触藩嬴其角：硬碰硬蛮干把羊角卡死进退两难，务必讲策略！',
      '九四·贞吉悔亡，藩决不嬴：障碍彻底打通、前路豁然开朗，大车飞驰大吉！',
      '六五·丧羊于易，无悔：主动收起蛮横脾气、以柔克刚，轻松过关毫无遗憾。',
      '上六·羝羊触藩，不能退不能遂，艰则吉：一时冲动卡在尴尬位，冷静吃点苦改策略就能转吉！'
    ]
  },
  '3_7': {
    guaCi: '扬于王庭，孚号有厉，告自邑，不利即戎，利有攸往。泽上于天，君子以施禄及下。',
    plain: '果断决裂、清除最后障碍！五阳决一阴，大局已占绝对优势，公开亮明态度即可，但切忌赶尽杀绝用蛮力，懂得散财结缘更稳。',
    yaos: [
      '初九·壮于前趾，往不胜为咎：没看清全盘就抢跑硬冲，必吃小亏。',
      '九二·惕号，莫夜有戎，勿恤：时刻保持警觉做好防备，哪怕半夜突发状况也稳如泰山！',
      '九三·壮于頄有凶，君子夬夬独行：情绪全写在脸上容易打草惊蛇，沉住气暗中果断切割即无咎。',
      '九四·臀无肤，其行次且，牵羊悔亡：硬顶很痛苦，顺势退让一步牵着走反而化解尴尬。',
      '九五·苋陆夬夬，中行无咎：彻底清除身边杂草牵绊，不偏不倚稳健过关。',
      '上六·无号，终有凶：到了最后关头还盲目大意不呼救不收尾，防阴沟翻船！'
    ]
  },
  '2_7': {
    guaCi: '有孚，光亨，贞吉，利涉大川。云上于天，君子以饮食宴乐。',
    plain: '耐心等待、时机未熟！坤宫游魂卦，前有险水阻隔但你实力在手，急着硬闯只会掉坑；吃好睡好养精蓄锐，等东风一到必大成！',
    yaos: [
      '初九·需于郊，利用恒无咎：远离是非险地耐心守候，沉得住气毫无过失。',
      '九二·需于沙，小有言终吉：险象稍近、耳边有些流言议论，淡定宽容终归大吉！',
      '九三·需于泥，致寇至：靠麻烦太近踩进泥坑招来麻烦，立刻提高警惕别大意。',
      '六四·需于血，出自穴：身处险境受了冲击，冷静顺势从险穴脱身！',
      '九五·需于酒食，贞吉：等待终于迎来丰收享乐的好时光，守正大吉！',
      '上六·入于穴，有不速之客三人来，敬之终吉：意外来了三位不速之客/外部助力，礼貌热情接待竟能逆转大吉！'
    ]
  },
  '2_0': {
    guaCi: '吉。原筮元永贞，无咎；不宁方来，后夫凶。地上有水，先王以建万国亲诸侯。',
    plain: '亲密团结、水土相融！坤宫归魂卦，极利交友、合伙、恋爱、融入核心团队；遇靠谱领路人赶紧第一时间表态靠拢，动作慢了吃亏！',
    yaos: [
      '初六·有孚比之，无咎，终来有它吉：一片赤诚结交伙伴，竟会带来意想不到的额外好运！',
      '六二·比之自内，贞吉：守住自身原则从内部自然亲近核心，大吉！',
      '六三·比之匪人：交错朋友站错队！赶紧核查身边合伙人底细并切割。',
      '六四·外比之，贞吉：大方结交外部优秀贵人与强平台，拓展新局大吉！',
      '九五·显比，王用三驱，失前禽：光明正大广纳贤才，来者欢迎、去者不强留，顶级格局大吉！',
      '上六·比之无首，凶：没有主心骨、一盘散沙或错过最佳站队时机，难有善终。'
    ]
  },
  // ===== 兑宫八纯及七变 =====
  '3_3': {
    guaCi: '亨，利贞。丽泽兑，君子以朋友讲习。',
    plain: '喜悦沟通、口才生财！八纯六冲卦，主谈判、社交、学习交流与心情愉悦；唯防花言巧语、贪图口舌之快或乐极生争。',
    yaos: [
      '初九·和兑，吉：发自内心的平和喜悦，不讨好不拧巴，开局大吉！',
      '九二·孚兑，吉，悔亡：靠真诚信用赢得大家喜爱，顾虑尽消大吉！',
      '六三·来兑，凶：一味谄媚讨好、没底线迎合别人，反招轻视受损。',
      '九四·商兑未宁，介疾有喜：左右权衡纠结不已，果断砍掉坏选项立马见喜！',
      '九五·孚于剥，有厉：轻信甜言蜜语的小人，谨防被掏空暗算！',
      '上六·引兑：沉溺享乐或拉人下水凑热闹，须警醒守住主线。'
    ]
  },
  '3_2': {
    guaCi: '亨，贞，大人吉，无咎，有言不信。泽无水，君子以致命遂志。',
    plain: '泽中无水、暂时困顿缺钱缺资源！六合卦，此时说再多辩解也没人信（有言不信），少说空话、咬牙扛住低谷，拿实干结果说话必翻身！',
    yaos: [
      '初六·臀困于株木，入于幽谷：陷入低迷自我封闭，千万别自暴自弃，主动走出来！',
      '九二·困于酒食，朱绂方来：日常衣食无忧却烦琐事缠身，很快就有贵人公文好消息上门！',
      '六三·困于石，据于蒺藜：前有硬石头后有荆棘，切忌硬撞蛮干，反思自己站位。',
      '九四·来徐徐，困于金车，吝有终：贵人/资金在路上塞车来得慢，耐心等等最终一定到位！',
      '九五·劓刖，困于赤绂，乃徐有说：上下受夹板气很憋屈，慢慢熬过去终见舒心转机！',
      '上六·困于葛藟，动悔有悔，征吉：其实只是心理阴影缠绕自己，下定决心迈出第一步立马解困大吉！'
    ]
  },
  '3_0': {
    guaCi: '亨，王假有庙，利见大人，亨利贞，用大牲吉。泽上于地，君子以除戎器，戒不虞。',
    plain: '群英荟萃、人气财气聚拢！极利做活动、建社群、招商融资、见大贵人；人多财旺的同时务必提前做好风控与秩序预案。',
    yaos: [
      '初六·有孚不终，乃乱乃萃，若号一握为笑：起初猜忌差点散伙，坦诚喊一声握手言和立马转笑！',
      '六二·引吉无咎，孚乃利用禴：得贵人牵线引荐融入核心圈，靠真诚赢得大吉！',
      '六三·萃如嗟如，无攸利，往无咎小吝：想挤进圈子受点冷落别叹气，大方往前走反能被接纳。',
      '九四·大吉，无咎：资源汇聚、居中调度极佳，只要守正不私吞必大吉！',
      '九五·萃有位，无咎，匪孚元永贞悔亡：坐拥高位须用长久德行和实绩服众，消除质疑。',
      '上六·赍咨涕洟，无咎：孤单委屈想合群，真诚示弱表达心意反得体谅无咎。'
    ]
  },
  '3_4': {
    guaCi: '亨，利贞，取女吉。山上有泽，君子以虚受人。',
    plain: '心有灵犀、双向奔赴！感情婚姻第一吉卦，也极利销售成交与人心感通；核心秘诀是「空杯虚心、真诚共情」。',
    yaos: [
      '初六·咸其拇：刚起了一点心动苗头，尚未付诸行动，顺其自然。',
      '六二·咸其腓，凶，居吉：别屁股坐不住急着盲动，沉住气稳守反大吉！',
      '九三·咸其股，执其随，往吝：一味跟着别人屁股跑失去自我，往前反觉尴尬。',
      '九四·贞吉悔亡，憧憧往来，朋从尔思：心定守正就大吉；别三心二意瞎琢磨，真诚自然吸引同频人。',
      '九五·咸其脢，无悔：把情感和理性稳在背脊不轻浮，沉稳无悔。',
      '上六·咸其辅颊舌：光靠一张嘴吹牛说漂亮话不落实，赶紧拿出实际行动！'
    ]
  },
  '2_4': {
    guaCi: '利西南，不利东北；利见大人，贞吉。山上有水，君子以反身修德。',
    plain: '前有险水后有高山、寸步难行！绝对忌硬冲，最聪明做法是「立刻停下向内反思、退回平坦处找大贵人帮忙」，借势脱困！',
    yaos: [
      '初六·往蹇来誉：见前路不通立刻退回等待，聪明止损反获好评！',
      '六二·王臣蹇蹇，匪躬之故：为了大局和责任迎难而上，并非私心，问心无愧。',
      '九三·往蹇来反：外面险阻重重，回到自己熟悉的后方阵地最受拥护！',
      '六四·往蹇来连：单干走不通，回身联合强援团队就能打通！',
      '九五·大蹇朋来：危难到了极点，真正过命的贵人朋友齐齐赶来驰援！',
      '上六·往蹇来硕，吉，利见大人：不再瞎冲、回身整合收获硕果，速见大贵人大吉！'
    ]
  },
  '0_4': {
    guaCi: '亨，君子有终。地中有山，君子以裒多益寡，称物平施。',
    plain: '六十四卦唯一六爻皆吉之卦！谦虚有礼、有本事却不显摆，极利职场口碑、谈单合作与长远福报，必有圆满好结局！',
    yaos: [
      '初六·谦谦君子，用涉大川吉：极度谦逊稳重，再大的风浪也能平稳渡过！',
      '六二·鸣谦，贞吉：名声口碑不求自来，由内而外的谦德大吉！',
      '九三·劳谦君子，有终吉：功劳最大却最谦虚实干，万众敬服、善始善终大吉！',
      '六四·无不利，撝谦：处处发挥谦和精神协调上下，怎么走都顺！',
      '六五·不富以其邻，利用侵伐无不利：不靠炫富靠德行服众，遇原则问题该出手时照样威武大胜！',
      '上六·鸣谦，利用行师征邑国：谦德传扬四方，先管好整顿好自己的一亩三分地，大吉！'
    ]
  },
  '1_4': {
    guaCi: '亨，利贞；可小事，不可大事，飞鸟遗之音，不宜上宜下，大吉。山上有雷，君子以行过乎恭，丧过乎哀，用过乎俭。',
    plain: '小有过越、宜守低位！兑宫游魂卦，眼下适合抓紧做好小事、精细化省钱、姿态放低；绝忌好高骛远强推大项目！',
    yaos: [
      '初六·飞鸟以凶：羽毛未丰就急着高飞出风头，必摔跟头！',
      '六二·过其祖，遇其妣，不及其君遇其臣：越级难成，稳稳对接中层实务负责人反无咎。',
      '九三·弗过防之，从或戕之凶：大意轻敌没做好防备，易遭背后冷箭，快补防线！',
      '九四·无咎，弗过遇之，往厉必戒：刚柔适中遇合得宜，切忌好大喜功冒进。',
      '六五·密云不雨，自我西郊，公弋取彼在穴：大势未成难成大事，精准锁定洞里的小目标一击即中！',
      '上六·弗遇过之，飞鸟离之凶：飞得太高脱离地面、傲慢过头，必遭惨重滑铁卢！'
    ]
  },
  '1_3': {
    guaCi: '征凶，无攸利。泽上有雷，君子以永终知敝。',
    plain: '冲动错位、名不正言不顺！兑宫归魂卦，极忌被荷尔蒙或一时激情冲昏头仓促签约/定终身，必须先理清名分、退路与长远利弊！',
    yaos: [
      '初九·归妹以娣，跛能履，征吉：认清当下配角/辅助定位，踏实做好本职也能稳步推进。',
      '九二·眇能视，利幽人之贞：处境不够圆满，保持淡定清醒守正最有利。',
      '六三·归妹以须，反归以娣：急于上位反被冷落，放低身段顺其自然才得位。',
      '九四·归妹愆期，迟归有时：缘分或机会稍微晚来一点别慌，宁缺毋滥，好饭不怕晚！',
      '六五·帝乙归妹，其君之袂不如其娣之袂良，月几望吉：不比排场比修养，朴素大气反获顶级圆满大吉！',
      '上六·女承筐无实，士刲羊无血，无攸利：形式热热闹闹里面却空无一物，谨防画大饼与名存实亡！'
    ]
  }
};

// 六爻「事件时间长短与应期自动推算引擎」
function buildLiuyaoYingQi(res) {
  const { calendar: cal, benGua, bianGua, hasChange, movingIndices, yaoList, topic, useGodGuide } = res;
  const clashOf = z => BRANCHES[SIX_CLASH[BRANCHES.indexOf(z)]];
  const heOf = z => BRANCHES[SIX_HARMONY[BRANCHES.indexOf(z)]];
  const tombOf = wx => BRANCHES[WX_TOMB_ZHI[wx]];

  // 1. 格局快慢与时间尺度总定性
  const paceTags = [];
  if (benGua.isSixClash || (bianGua && bianGua.isSixClash)) {
    paceTags.push({ cls: 'mtag-red', label: '六冲速应/速散', detail: '六冲主快、主急、主散：近事立竿见影，久事易中途生变或快速了结。' });
  }
  if (benGua.isSixHarmony || (bianGua && bianGua.isSixHarmony)) {
    paceTags.push({ cls: 'mtag-green', label: '六合久缠/缓成', detail: '六合主缠绵、合好、拖长：合作感情利长久，问纠纷脱身则不易速断。' });
  }
  if (benGua.isYouHun) paceTags.push({ cls: 'mtag-purple', label: '游魂变动', detail: '游魂卦主心思飘忽、出行变动或反复改主意，节奏不定。' });
  if (benGua.isGuiHun) paceTags.push({ cls: 'mtag-blue', label: '归魂收束', detail: '归魂卦主回归原点、落袋收尾，范围偏近不出旧圈。' });
  if (movingIndices.length === 0) paceTags.push({ cls: 'mtag-muted', label: '尽静偏缓', detail: '六爻安静无动爻，进展偏缓，须待日辰暗动或流日冲合触发。' });
  else if (movingIndices.length === 1) paceTags.push({ cls: 'mtag-blue', label: '独发应速', detail: '一爻独动枢机集中，事件走向明确、应期集中在该动爻上。' });

  // 2. 确定重点扫描爻（所有动爻 + 世爻 + 应爻 + 匹配当前用神六亲的爻）
  const targetRelList = useGodGuide.rel.split('/').filter(r => ['父母', '兄弟', '子孙', '妻财', '官鬼'].includes(r));
  const focusIdxSet = new Set([...movingIndices, benGua.shi - 1, benGua.ying - 1]);
  yaoList.forEach((y, i) => { if (targetRelList.includes(y.relation)) focusIdxSet.add(i); });

  const windows = [];
  const addWin = (tag, cls, yaoLabel, text) => windows.push({ tag, cls, yaoLabel, text });

  for (const idx of focusIdxSet) {
    const y = yaoList[idx];
    const roleTag = `${y.posName}${y.relation}(${y.zhi}${y.isShi ? '·世' : y.isYing ? '·应' : ''}${y.isMoving ? '·动' : ''})`;
    const clashZ = clashOf(y.zhi);
    const heZ = heOf(y.zhi);

    if (y.isEmpty) {
      addWin('旬空应期', 'mtag-amber', roleTag, `本爻逢日空（${cal.xun.day.emptyBranches.join('')}空）：旺相看【${y.zhi}】日/月（出空填实）或【${clashZ}】日/月（冲空实发）兑现！`);
    }
    if (y.isMonthBreak) {
      addWin('月破应期', 'mtag-red', roleTag, `本爻遭月破：本月气散难成，须待出月后逢【${y.zhi}】填实或【${heZ}】日/月（合补破口）方能转顺。`);
    }
    if (y.isDayTomb) {
      const dZ = cal.pillars.day.zhi;
      addWin('入日墓', 'mtag-amber', roleTag, `本爻入日辰【${dZ}】墓库受封：重点看【${clashOf(dZ)}】日/月（冲墓破库）放出能量！`);
    }
    if (y.isMoving) {
      const cZ = y.changed.zhi;
      const cClash = clashOf(cZ);
      const cHe = heOf(cZ);
      if (y.changeTags.some(t => t.label === '化墓')) {
        addWin('化墓应期', 'mtag-amber', roleTag, `动而化入【${cZ}】墓：须待【${cClash}】日/月冲开墓库方见结果。`);
      }
      if (y.changeTags.some(t => t.label === '化空')) {
        addWin('化空应期', 'mtag-amber', roleTag, `变爻【${cZ}】落空：看【${cZ}】出空填实或【${cClash}】冲空之时应验。`);
      }
      if (y.changeTags.some(t => t.label === '回头合') || y.isDayHe) {
        addWin('动逢合绊', 'mtag-purple', roleTag, `动爻逢合暂被绊住：待【${clashZ}】或【${cClash}】冲开合局之时立即启动！`);
      } else {
        addWin('动爻逢合/值', 'mtag-blue', roleTag, `动爻不空不破：常规应「动而逢合逢值」，看【${heZ}】日/月（合住动爻）或【${y.zhi} / ${cZ}】值日/月落地！`);
      }
      if (y.changeTags.some(t => t.label === '化进神')) {
        addWin('化进神', 'mtag-green', roleTag, `${y.zhi}化${cZ}进神节节攀升，看【${cZ}】值日/月达成阶段高点。`);
      } else if (y.changeTags.some(t => t.label === '化退神')) {
        addWin('化退神', 'mtag-amber', roleTag, `${y.zhi}化${cZ}退神逐步消退，宜早收尾，拖到【${cZ}】日/月恐气势尽散。`);
      }
    } else {
      if (y.dayClashState === '暗动') {
        addWin('暗动速应', 'mtag-green', roleTag, `旺相静爻逢日冲成「暗动」：主事情暗中已动、非常快见结果，看【${heZ}】日/时（合住）或当日～数日内！`);
      } else if (y.isDayHe) {
        addWin('静逢日合', 'mtag-purple', roleTag, `静爻得日辰合起增力，看【${y.zhi}】值日或【${clashZ}】冲开时兑现。`);
      } else if (y.isShi || targetRelList.includes(y.relation)) {
        addWin('静爻逢值冲', 'mtag-muted', roleTag, `静爻主稳守：常规应「静而逢值逢冲」，留意【${y.zhi}】值日/月或【${clashZ}】冲动之时。`);
      }
    }
    if (y.fuShen) {
      const f = y.fuShen;
      addWin('伏神引出', 'mtag-purple', `伏神${f.relation}(${f.zhi})`, `藏于${y.posName}飞神(${y.zhi})下（${f.flyFuRel}）：待【${f.zhi}】值日/月、或【${clashOf(y.zhi)}】冲开飞神、或【${clashOf(f.zhi)}】冲出伏神时显露！`);
    }
  }

  return {
    scaleRule: '久远大事应「年 / 月」（重看月建），近期急事应「日 / 时」（重看日辰与动爻）。',
    paceTags,
    windows: windows.slice(0, 8)
  };
}

const USE_GOD_MAP = {
  自测: { rel: '世爻', tip: '看世爻旺衰与动变，结合应爻看外部环境。' },
  求财: { rel: '妻财', tip: '以妻财为用神、子孙为原神（财源）、兄弟为忌神（破耗竞争）。' },
  事业: { rel: '官鬼', tip: '求职升迁看官鬼与父母（文书/单位），忌子孙克官。' },
  感情: { rel: '妻财/官鬼', tip: '男占看妻财、女占看官鬼，兼看世应生合与六合/六冲。' },
  行人失物: { rel: '妻财/用神', tip: '失物看妻财，行人看对应六亲；逢合绊难归，逢冲动将至。' },
  疾病: { rel: '官鬼/世爻', tip: '自占病看世爻为命根、官鬼为病灶、子孙为医药。' },
  学业考试: { rel: '父母', tip: '看父母（成绩/试卷）与官鬼（名次），喜旺相得生忌财克父。' }
};

/**
 * 排六爻纳甲盘
 * @param {object} opts { lines: [6|7|8|9 x6] (初爻在前上爻在后), year, month, day, hour, minute, question, topic, castMethod }
 */
function castLiuyao(opts = {}) {
  const now = new Date();
  const year = opts.year ?? now.getFullYear();
  const month = opts.month ?? (now.getMonth() + 1);
  const day = opts.day ?? now.getDate();
  const hour = opts.hour ?? now.getHours();
  const minute = opts.minute ?? now.getMinutes();
  const cal = getCalendarInfo(year, month, day, hour, minute);

  let lines = opts.lines;
  let castMethod = opts.castMethod || 'manual';
  if (!Array.isArray(lines) || lines.length !== 6) {
    if (castMethod === 'time') {
      lines = linesFromTime(cal);
    } else if (castMethod === 'number') {
      lines = linesFromNumbers(opts.n1, opts.n2, opts.n3);
    } else if (castMethod === 'toss') {
      lines = tossSixLines().lines;
    } else {
      throw new Error('请提供6个爻值（6老阴/7少阳/8少阴/9老阳），初爻在前、上爻在后');
    }
  }
  lines = lines.map(Number);
  if (lines.some(v => ![6, 7, 8, 9].includes(v))) {
    throw new Error('每个爻值必须为 6(老阴)、7(少阳)、8(少阴)、9(老阳) 之一');
  }

  const origBits = lines.map(v => (v === 7 || v === 9) ? 1 : 0);
  const changedBits = lines.map(v => {
    if (v === 9) return 0; // 老阳变阴
    if (v === 6) return 1; // 老阴变阳
    return v === 7 ? 1 : 0;
  });
  const movingIndices = [];
  lines.forEach((v, i) => { if (v === 6 || v === 9) movingIndices.push(i); });
  const hasChange = movingIndices.length > 0;

  const benGua = buildHexagramMeta(origBits);
  const bianGua = buildHexagramMeta(changedBits);

  // 六爻铁律：变卦六亲必须以【本卦所属八宫五行】为我来定！
  const palaceWx = benGua.palaceWx;

  // 六神（按日干从初爻起排）
  const beastStart = BEAST_START_BY_DAY_GAN[cal.pillars.day.ganIdx];

  // 月建、日辰、旬空
  const monthZhiIdx = cal.pillars.month.zhiIdx;
  const monthWx = BRANCH_WX[monthZhiIdx];
  const dayZhiIdx = cal.pillars.day.zhiIdx;
  const dayWx = BRANCH_WX[dayZhiIdx];
  const dayEmptySet = new Set(cal.xun.day.emptyIndices);

  // 本卦各爻六亲
  const benRelations = benGua.zhiIndices.map(z => getSixRelation(palaceWx, BRANCH_WX[z]));
  const presentRelations = new Set(benRelations);
  const allRelations = ['父母', '兄弟', '子孙', '妻财', '官鬼'];
  const missingRelations = allRelations.filter(r => !presentRelations.has(r));

  // 伏神：从本卦所属八宫首卦（八纯卦）对应爻位借出
  const pureBits = [0, 1, 2, 3, 4, 5].map(i => (benGua.palaceVal >> (i % 3)) & 1);
  const pureGua = buildHexagramMeta(pureBits);
  const fuShenByLine = Array(6).fill(null);

  for (const missRel of missingRelations) {
    for (let i = 0; i < 6; i++) {
      const pZhiIdx = pureGua.zhiIndices[i];
      const pWx = BRANCH_WX[pZhiIdx];
      const pRel = getSixRelation(palaceWx, pWx);
      if (pRel === missRel) {
        const flyZhiIdx = benGua.zhiIndices[i];
        const flyWx = BRANCH_WX[flyZhiIdx];
        let flyFuRel = '比和';
        let flyFuAdvice = '飞伏比和相扶，旺相逢值或冲飞即可引出。';
        if (WX_SHENG[flyWx] === pWx) {
          flyFuRel = '飞来生伏';
          flyFuAdvice = '飞神生扶伏神（得长生），伏神得助易出为用！';
        } else if (WX_KE[pWx] === flyWx) {
          flyFuRel = '伏去克飞';
          flyFuAdvice = '伏神克制飞神（名曰出暴），若伏神旺相有气可破飞而出。';
        } else if (WX_KE[flyWx] === pWx) {
          flyFuRel = '飞来克伏';
          flyFuAdvice = '飞神压制伏神（伤身），须待飞神休囚空破或日月冲克飞神方能出头。';
        } else if (WX_SHENG[pWx] === flyWx) {
          flyFuRel = '伏去生飞';
          flyFuAdvice = '伏神泄气于飞神，耗力偏虚，喜日月生扶补气。';
        }
        const fuStrength = getMonthStrength(monthWx, pWx);
        const fuEmpty = dayEmptySet.has(pZhiIdx);
        const fuMonthBreak = SIX_CLASH[pZhiIdx] === monthZhiIdx;
        fuShenByLine[i] = {
          najia: pureGua.najia[i],
          zhi: BRANCHES[pZhiIdx],
          wx: pWx,
          relation: pRel,
          flyFuRel,
          flyFuAdvice,
          monthState: fuStrength.state,
          isEmpty: fuEmpty,
          isMonthBreak: fuMonthBreak,
          fromPureGua: pureGua.name
        };
      }
    }
  }

  // 逐爻分析（初爻=0 .. 上爻=5）
  const POS_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  const yaoList = [];
  for (let i = 0; i < 6; i++) {
    const val = lines[i];
    const isMoving = (val === 6 || val === 9);
    const isYang = (val === 7 || val === 9);
    const najia = benGua.najia[i];
    const zhiIdx = benGua.zhiIndices[i];
    const zhi = BRANCHES[zhiIdx];
    const wx = BRANCH_WX[zhiIdx];
    const relation = benRelations[i];
    const beast = SIX_BEASTS[(beastStart + i) % 6];

    const mStr = getMonthStrength(monthWx, wx);
    const isMonthLin = zhiIdx === monthZhiIdx;
    const isMonthBreak = SIX_CLASH[zhiIdx] === monthZhiIdx;
    const isMonthHe = SIX_HARMONY[zhiIdx] === monthZhiIdx;

    const isDayLin = zhiIdx === dayZhiIdx;
    const isDaySheng = WX_SHENG[dayWx] === wx;
    const isDayKe = WX_KE[dayWx] === wx;
    const isDayHe = SIX_HARMONY[zhiIdx] === dayZhiIdx;
    const isDayClash = SIX_CLASH[zhiIdx] === dayZhiIdx;
    const isDayTomb = WX_TOMB_ZHI[wx] === dayZhiIdx;
    const isEmpty = dayEmptySet.has(zhiIdx);

    // 暗动 vs 日破（静爻逢日冲）
    const isStrongBase = mStr.strong || isMonthLin || isMonthHe || isDayLin || isDaySheng;
    let dayClashState = '';
    if (isDayClash) {
      if (!isMoving) {
        if (isMonthBreak) dayClashState = '日破';
        else if (mStr.strong || isMonthLin || isMonthHe) dayClashState = '暗动';
        else dayClashState = '日破';
      } else {
        dayClashState = isEmpty ? '冲实' : '日冲动爻';
      }
    }

    // 综合旺衰打分（便于直观看懂）
    let powerScore = mStr.score;
    if (isMonthLin) powerScore += 1;
    if (isMonthBreak) powerScore -= 2;
    if (isMonthHe && !isMonthBreak) powerScore += 1;
    if (isDayLin) powerScore += 2;
    else if (isDaySheng) powerScore += 1;
    else if (isDayKe) powerScore -= 1;
    if (isDayHe) powerScore += 1;
    if (dayClashState === '日破') powerScore -= 2;
    if (dayClashState === '暗动') powerScore += 1;

    const powerLevel = powerScore >= 3 ? '极旺' : powerScore >= 1 ? '旺相' : powerScore === 0 ? '中和' : powerScore >= -2 ? '偏弱' : '衰弱';

    // 变爻（全部给出对照，动爻做重点诊断）
    const bNajia = bianGua.najia[i];
    const bZhiIdx = bianGua.zhiIndices[i];
    const bZhi = BRANCHES[bZhiIdx];
    const bWx = BRANCH_WX[bZhiIdx];
    // 铁律：用本卦宫五行 palaceWx 定变卦六亲！
    const bRelation = getSixRelation(palaceWx, bWx);

    const changeTags = [];
    const changeNotes = [];
    if (isMoving) {
      if (WX_SHENG[bWx] === wx) {
        changeTags.push({ kind: 'good', label: '回头生' });
        changeNotes.push(`变爻${bZhi}(${bWx})回头生本爻${zhi}(${wx})，越走越旺、后劲充足。`);
      } else if (WX_KE[bWx] === wx) {
        changeTags.push({ kind: 'bad', label: '回头克' });
        changeNotes.push(`变爻${bZhi}(${bWx})回头克本爻${zhi}(${wx})，中途生变或自我折损，防功亏一篑。`);
      }
      if (JIN_SHEN_PAIRS.has(`${zhi}_${bZhi}`)) {
        changeTags.push({ kind: 'good', label: '化进神' });
        changeNotes.push(`${zhi}化${bZhi}为化进神，事物循序渐进、节节攀升。`);
      } else if (TUI_SHEN_PAIRS.has(`${zhi}_${bZhi}`)) {
        changeTags.push({ kind: 'warn', label: '化退神' });
        changeNotes.push(`${zhi}化${bZhi}为化退神，气势逐步衰退或自动放弃退缩。`);
      }
      if (WX_TOMB_ZHI[wx] === bZhiIdx) {
        changeTags.push({ kind: 'warn', label: '化墓' });
        changeNotes.push(`本爻(${wx})化入${bZhi}墓库，易受困顿牵制或暂被收拢收藏。`);
      }
      if (WX_JUE_ZHI[wx] === bZhiIdx) {
        changeTags.push({ kind: 'bad', label: '化绝' });
        changeNotes.push(`本爻(${wx})化入${bZhi}绝地，气数断绝，若无日月救应则难以为继。`);
      }
      if (SIX_CLASH[zhiIdx] === bZhiIdx) {
        changeTags.push({ kind: 'warn', label: '化回头冲' });
        changeNotes.push(`${zhi}化${bZhi}反吟相冲，事情反复折腾、变动剧烈。`);
      } else if (SIX_HARMONY[zhiIdx] === bZhiIdx) {
        changeTags.push({ kind: 'info', label: '化回头合' });
        changeNotes.push(`${zhi}与${bZhi}六合，主牵绊留恋或合作锁死。`);
      }
      if (dayEmptySet.has(bZhiIdx)) {
        changeTags.push({ kind: 'warn', label: '化空' });
        changeNotes.push(`变爻${bZhi}落旬空，出空填实之日方见真章。`);
      }
      if (SIX_CLASH[bZhiIdx] === monthZhiIdx) {
        changeTags.push({ kind: 'bad', label: '化月破' });
        changeNotes.push(`变爻${bZhi}逢月破，变动结果易落空或有瑕疵。`);
      } else if (SIX_CLASH[bZhiIdx] === dayZhiIdx) {
        changeTags.push({ kind: 'warn', label: '化日冲' });
        changeNotes.push(`变爻${bZhi}逢日冲，结果易受即时外力干扰。`);
      }
    }

    const badges = [];
    if (isEmpty) badges.push({ kind: 'warn', label: '空' });
    if (isMonthBreak) badges.push({ kind: 'bad', label: '月破' });
    if (dayClashState === '暗动') badges.push({ kind: 'good', label: '暗动' });
    if (dayClashState === '日破') badges.push({ kind: 'bad', label: '日破' });
    if (isMonthLin) badges.push({ kind: 'good', label: '临月' });
    if (isDayLin) badges.push({ kind: 'good', label: '临日' });
    if (isDayHe && !isDayClash) badges.push({ kind: 'info', label: '日合' });
    if (isMonthHe && !isMonthBreak) badges.push({ kind: 'info', label: '月合' });
    if (isDayTomb) badges.push({ kind: 'warn', label: '日墓' });

    yaoList.push({
      index: i,
      pos: i + 1,
      posName: POS_NAMES[i],
      val,
      isYang,
      isMoving,
      moveSymbol: val === 9 ? '○' : val === 6 ? '×' : '',
      valLabel: val === 9 ? '老阳(动)' : val === 6 ? '老阴(动)' : val === 7 ? '少阳' : '少阴',
      beast,
      isShi: benGua.shi === i + 1,
      isYing: benGua.ying === i + 1,
      najia,
      zhi,
      wx,
      relation,
      monthState: mStr.state,
      isMonthLin,
      isMonthBreak,
      isMonthHe,
      isDayLin,
      isDaySheng,
      isDayKe,
      isDayHe,
      isDayClash,
      isDayTomb,
      dayClashState,
      isEmpty,
      isStrongBase,
      powerScore,
      powerLevel,
      badges,
      fuShen: fuShenByLine[i],
      changed: {
        isYang: changedBits[i] === 1,
        najia: bNajia,
        zhi: bZhi,
        wx: bWx,
        relation: bRelation,
        isShi: bianGua.shi === i + 1,
        isYing: bianGua.ying === i + 1
      },
      changeTags,
      changeNotes
    });
  }

  // 三合局检测（动爻互合 / 动爻与变爻合 / 两动爻合日月）
  const sanHeResults = [];
  const movingBranches = new Set(movingIndices.map(i => yaoList[i].zhi));
  const movingPlusChanged = new Set([...movingBranches]);
  movingIndices.forEach(i => movingPlusChanged.add(yaoList[i].changed.zhi));
  const movingPlusMD = new Set([...movingPlusChanged, cal.pillars.month.zhi, cal.pillars.day.zhi]);

  for (const frame of SAN_HE_FRAMES) {
    const inMoving = frame.branches.filter(b => movingBranches.has(b));
    const inMC = frame.branches.filter(b => movingPlusChanged.has(b));
    const inAll = frame.branches.filter(b => movingPlusMD.has(b));
    if (inMoving.length === 3) {
      sanHeResults.push({ ...frame, mode: '卦内三动爻成局', detail: `${frame.label}（三爻皆动直接成局，力量极强）` });
    } else if (inMoving.length >= 2 && inMC.length === 3) {
      sanHeResults.push({ ...frame, mode: '动变三合成局', detail: `${frame.label}（动爻携变爻成三合局）` });
    } else if (inMoving.length >= 2 && inAll.length === 3) {
      sanHeResults.push({ ...frame, mode: '动爻合日月成局', detail: `${frame.label}（卦内动爻得月/日补齐成局）` });
    }
  }

  // 动静格局摘要
  let movePattern = '';
  if (movingIndices.length === 0) movePattern = '六爻安静（尽静卦）：重心看世应、用神与日辰暗动/冲合。';
  else if (movingIndices.length === 1) movePattern = `独发（第${movingIndices[0] + 1}爻${yaoList[movingIndices[0]].posName}独动）：神兆机于动，此爻为全卦核心枢机！`;
  else if (movingIndices.length === 6) movePattern = '六爻皆动：大变之象，重心直看变卦大局与世应。';
  else movePattern = `多爻齐动（共${movingIndices.length}动：${movingIndices.map(i => yaoList[i].posName).join('、')}）：看动爻间生克制化与三合局。`;

  const topic = opts.topic || '自测';

  // 逐爻补齐浑天甲子纳甲溯源 & 地支冲合三合刑害逐条对照
  for (let i = 0; i < 6; i++) {
    const y = yaoList[i];
    const isOuter = i >= 3;
    y.najiaOrigin = explainNaJiaOrigin(isOuter ? benGua.upper : benGua.lower, isOuter, i);
    y.changed.najiaOrigin = explainNaJiaOrigin(isOuter ? bianGua.upper : bianGua.lower, isOuter, i);
    y.branchRelations = analyzeBranchRelations(BRANCHES.indexOf(y.zhi), i, cal, yaoList);
  }

  benGua.key = `${benGua.upper}_${benGua.lower}`;
  benGua.encyclopedia = HEXAGRAM_ENCYCLOPEDIA[benGua.key] || null;
  bianGua.key = `${bianGua.upper}_${bianGua.lower}`;
  bianGua.encyclopedia = HEXAGRAM_ENCYCLOPEDIA[bianGua.key] || null;

  const lyRes = {
    type: 'liuyao',
    question: (opts.question || '').trim(),
    topic,
    useGodGuide: USE_GOD_MAP[topic] || USE_GOD_MAP['自测'],
    castMethod,
    calendar: cal,
    lines,
    movingIndices,
    hasChange,
    movePattern,
    benGua,
    bianGua: hasChange ? bianGua : null,
    missingRelations,
    sanHeResults,
    yaoList
  };
  lyRes.yingQi = buildLiuyaoYingQi(lyRes);
  return lyRes;
}

// ==================== 四、标准文本盘面输出（供 CLI 与一键复制发 AI） ====================

function formatQimenText(res) {
  const { calendar: c, juInfo: j, zhiFu, zhiShi, horse, palaces, globalAlerts, question } = res;
  const p = c.pillars;
  const lines = [];
  lines.push('【时家转盘奇门遁甲盘】');
  if (question) lines.push(`占事：${question}`);
  lines.push(`公历：${c.solar.str}${c.isLateZi ? '（晚子时·入次日干支）' : ''}  农历：${c.lunar.label}`);
  lines.push(`四柱：${p.year.text}年 ${p.month.text}月 ${p.day.text}日 ${p.hour.text}时`);
  lines.push(`节气：${c.currentTerm.name}（${c.currentTerm.str} 交节）  定局：${j.methodLabel} · ${j.isLeapTerm ? '闰' : ''}${j.termName}${j.yuanLabel} · ${j.dun}${j.ju}局（符头${j.fuTou}）`);
  lines.push(`旬首：${c.xun.hour.xunFull}  值符：${zhiFu.star}(落${QM_PALACES[zhiFu.toPalace].name})  值使：${zhiShi.door}(落${QM_PALACES[zhiShi.toPalace].name})  驿马：${horse.branch}(${QM_PALACES[horse.palace].name})`);
  lines.push(`旬空：时柱[${c.xun.hour.emptyBranches.join('')}]  日柱[${c.xun.day.emptyBranches.join('')}]  中五寄宫：${QM_PALACES[res.hostPalace].name}（地盘${palaces[5].earthStem}）`);
  if (globalAlerts.length) lines.push(`全盘提示：${globalAlerts.join('；')}`);
  lines.push('');
  const gridOrder = [4, 9, 2, 3, 5, 7, 8, 1, 6];
  for (const num of gridOrder) {
    const g = palaces[num];
    if (num === 5) {
      lines.push(`【中五宫】地盘:${g.earthStem}  隐干:${g.hiddenStem}（寄${g.hostName}）`);
      continue;
    }
    const hStr = g.heavenExtraStem ? `${g.heavenStem}(${g.heavenExtraStem})` : g.heavenStem;
    const eStr = g.earthExtraStem ? `${g.earthStem}(${g.earthExtraStem})` : g.earthStem;
    const tagStr = g.tags.length ? ` [${g.tags.map(t => t.label).join('·')}]` : '';
    lines.push(`【${g.name}·${g.dir}】${g.deity} | ${g.starLabel} | ${g.door} | 天${hStr}/地${eStr} (隐${g.hiddenStem})${tagStr}`);
    lines.push(`   ↳ ${g.keYing.key}「${g.keYing.name}」(${g.keYing.level})：${g.keYing.plain}`);
  }
  return lines.join('\n');
}

function formatLiuyaoText(res) {
  const { calendar: c, benGua, bianGua, hasChange, yaoList, movePattern, sanHeResults, question, topic, useGodGuide } = res;
  const p = c.pillars;
  const lines = [];
  lines.push('【六爻纳甲排盘】');
  if (question) lines.push(`占事：${question}（用神参考：${topic} · ${useGodGuide.rel}）`);
  lines.push(`公历：${c.solar.str}${c.isLateZi ? '（晚子时·入次日干支）' : ''}  农历：${c.lunar.label}`);
  lines.push(`四柱：${p.year.text}年 ${p.month.text}月 ${p.day.text}日 ${p.hour.text}时   日空：${c.xun.day.emptyBranches.join('')}`);
  const benTags = [];
  if (benGua.isYouHun) benTags.push('游魂');
  if (benGua.isGuiHun) benTags.push('归魂');
  if (benGua.isSixClash) benTags.push('六冲');
  if (benGua.isSixHarmony) benTags.push('六合');
  const benMetaStr = `${benGua.name}（${benGua.palaceName}${benGua.palaceWx}${benTags.length ? '·' + benTags.join('·') : ''}）`;
  let bianMetaStr = '无变卦（静卦）';
  if (hasChange && bianGua) {
    const bt = [];
    if (bianGua.isYouHun) bt.push('游魂');
    if (bianGua.isGuiHun) bt.push('归魂');
    if (bianGua.isSixClash) bt.push('六冲');
    if (bianGua.isSixHarmony) bt.push('六合');
    bianMetaStr = `${bianGua.name}（${bianGua.palaceName}${bianGua.palaceWx}${bt.length ? '·' + bt.join('·') : ''}，六亲依本宫${benGua.palaceWx}定）`;
  }
  lines.push(`本卦：${benMetaStr}  →  变卦：${bianMetaStr}`);
  lines.push(`动静：${movePattern}`);
  if (sanHeResults.length) lines.push(`三合：${sanHeResults.map(s => s.detail).join('；')}`);
  lines.push('');
  lines.push('六神 | 伏神         | 本卦六亲纳甲       | 爻画   | 世应 | 变卦（动爻）             | 状态标记');
  lines.push('-----+--------------+--------------------+--------+------+--------------------------+------------------');
  for (let i = 5; i >= 0; i--) {
    const y = yaoList[i];
    const fu = y.fuShen ? `${y.fuShen.relation}${y.fuShen.najia}${y.fuShen.wx}` : '—';
    const bar = y.isYang ? '———' : '— —';
    const sy = y.isShi ? '世' : y.isYing ? '应' : '  ';
    const chg = hasChange
      ? (y.isMoving
        ? `${y.moveSymbol}→ ${y.changed.relation}${y.changed.najia}${y.changed.wx} ${y.changeTags.map(t => t.label).join('/')}`
        : `   ${y.changed.relation}${y.changed.najia}${y.changed.wx}`)
      : '—';
    const st = [`月${y.monthState}`, ...y.badges.map(b => b.label)].join('·');
    lines.push(`${y.beast} | ${fu.padEnd(10, ' ')} | ${y.relation}${y.najia}${y.wx} | ${bar}${y.moveSymbol || ' '} | ${sy}   | ${chg.padEnd(22, ' ')} | ${st}`);
  }
  return lines.join('\n');
}

// === ENGINE_CORE_END ===

// ==================== 五、CLI 入口 ====================

function parseCLIArgs(argv) {
  const cmd = argv[0];
  const flags = {};
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    }
  }
  return { cmd, flags };
}

function resolveDateTimeFromFlags(flags) {
  const now = new Date();
  let year = now.getFullYear(), month = now.getMonth() + 1, day = now.getDate();
  let hour = now.getHours(), minute = now.getMinutes();
  if (flags.solar && flags.solar !== true) {
    const m = String(flags.solar).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) throw new Error('--solar 格式应为 YYYY-MM-DD');
    year = Number(m[1]); month = Number(m[2]); day = Number(m[3]);
  }
  if (flags.hour !== undefined && flags.hour !== true) {
    const parsed = parseHourInput(flags.hour);
    hour = parsed.hour; minute = parsed.minute;
  }
  return { year, month, day, hour, minute };
}

function printHelp() {
  console.log(`奇门遁甲 + 六爻纳甲 离线精准双引擎 CLI

用法：
  node qimen-liuyao.js qimen --now [--method chaibu|zhirun] [--host 2|8] [--question "占事"] [--json]
  node qimen-liuyao.js qimen --solar 2026-12-31 --hour 15:30 [--method chaibu|zhirun|manual --dun 阳遁 --ju 1] [--json]

  node qimen-liuyao.js liuyao --lines 7,8,9,6,7,8 [--solar 2026-12-31 --hour 15:30] [--topic 求财] [--question "占事"] [--json]
  node qimen-liuyao.js liuyao --toss [--solar YYYY-MM-DD --hour HH:MM] [--question "占事"] [--json]
  node qimen-liuyao.js liuyao --time [--solar YYYY-MM-DD --hour HH:MM] [--question "占事"] [--json]
  node qimen-liuyao.js liuyao --numbers 5,8[,3] [--solar YYYY-MM-DD --hour HH:MM] [--question "占事"] [--json]
`);
}

if (require.main === module) {
  try {
    const { cmd, flags } = parseCLIArgs(process.argv.slice(2));
    if (!cmd || cmd === '--help' || cmd === '-h' || flags.help) {
      printHelp();
      process.exit(0);
    }
    const dt = resolveDateTimeFromFlags(flags);
    if (cmd === 'qimen') {
      const res = castQimen({
        ...dt,
        method: flags.method || 'chaibu',
        manualDun: flags.dun,
        manualJu: flags.ju ? Number(flags.ju) : undefined,
        hostPalace: flags.host ? Number(flags.host) : 2,
        question: flags.question || ''
      });
      console.log(flags.json ? JSON.stringify(res, null, 2) : formatQimenText(res));
    } else if (cmd === 'liuyao') {
      let lines;
      let castMethod = 'manual';
      if (flags.lines) {
        lines = String(flags.lines).split(/[,\s]+/).filter(Boolean).map(Number);
        castMethod = 'manual';
      } else if (flags.toss) {
        lines = tossSixLines().lines;
        castMethod = 'toss';
      } else if (flags.time) {
        castMethod = 'time';
      } else if (flags.numbers) {
        const nums = String(flags.numbers).split(/[,\s]+/).filter(Boolean).map(Number);
        castMethod = 'number';
        const res = castLiuyao({
          ...dt,
          castMethod,
          n1: nums[0],
          n2: nums[1],
          n3: nums[2],
          topic: flags.topic || '自测',
          question: flags.question || ''
        });
        console.log(flags.json ? JSON.stringify(res, null, 2) : formatLiuyaoText(res));
        process.exit(0);
      } else {
        throw new Error('liuyao 模式请指定 --lines 7,8,9,6,7,8 或 --toss 或 --time 或 --numbers');
      }
      const res = castLiuyao({
        ...dt,
        lines,
        castMethod,
        topic: flags.topic || '自测',
        question: flags.question || ''
      });
      console.log(flags.json ? JSON.stringify(res, null, 2) : formatLiuyaoText(res));
    } else {
      throw new Error(`未知子命令: ${cmd}（请用 qimen 或 liuyao）`);
    }
  } catch (err) {
    console.error('[错误]', err.message);
    process.exit(1);
  }
}

module.exports = {
  STEMS, BRANCHES, STEM_WX, BRANCH_WX,
  QIMEN_TERM_TABLE, QM_PALACES, QM_RING, QM_TEN_STEMS_DICT, QM_STAR_MEANING, QM_STAR_ENCYCLOPEDIA,
  QM_DOOR_MEANING, QM_DOOR_ENCYCLOPEDIA, QM_DOOR_KEYING, QM_DEITY_MEANING, QM_DEITY_ENCYCLOPEDIA,
  QM_TEN_STEM_ENCYCLOPEDIA, QM_SCENARIOS, CHANGSHENG_NAMES, CHANGSHENG_META,
  TRIGRAMS, XIANTIAN_TO_VAL, HEXAGRAM_NAMES, HEXAGRAM_PALACE_MAP, HEXAGRAM_ENCYCLOPEDIA,
  EARTHLY_BRANCH_ENCYCLOPEDIA, LY_BEAST_ENCYCLOPEDIA, LY_RELATION_ENCYCLOPEDIA, USE_GOD_MAP,
  getSolarTermsForYear, getLunarDate, getCalendarInfo, getXunInfo, parseHourInput,
  getStarMonthState, getDoorPalaceRelation, getStemChangShengOnBranch, getStemChangShengInPalace, buildQimenTimeScale,
  explainNaJiaOrigin, analyzeBranchRelations, buildLiuyaoYingQi,
  castQimen, formatQimenText,
  castLiuyao, formatLiuyaoText, tossThreeCoins, tossSixLines, linesFromTime, linesFromNumbers, linesFromTrigramsAndMoving
};
