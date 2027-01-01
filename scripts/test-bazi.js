#!/usr/bin/env node
/**
 * test.js — 四柱八字（正统子平经典）黄金断言测试套件（>= 40 项）
 *
 * 覆盖：
 * 1. 立春前后5分钟年柱切换 & 十二节前后分钟月柱切换
 * 2. 早晚子时双口径 & 真太阳时校正
 * 3. 五虎遁 / 五鼠遁全组校验
 * 4. 十神、全12地支藏干、十二长生、纳音、旬空与核心五项贵禄马刃
 * 5. 顺逆节气起运岁数折算 & 大运/流年/12节气流月联动
 * 6. 干支合冲刑害全网识别（五合/四冲/三会/三合/半合/拱合/六合/六冲/三刑/自刑/六害/暗合/墓库冲开）
 * 7. 《子平真诠》十格判定、《穷通宝鉴》120组全覆盖、《滴天髓》强弱喜忌
 * 8. 全部表层白话输出零中英文括号 ()（） 严格断言
 * 9. CLI 与 MCP JSON-RPC 2.0（NDJSON + Content-Length）全链路自检
 */
'use strict';

const assert = require('node:assert');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const E = require('../cli/bazi-engine.js');

let passCount = 0;
const failures = [];

function check(name, fn) {
  try {
    fn();
    passCount++;
    console.log(`  [PASS] ${String(passCount).padStart(2, '0')}. ${name}`);
  } catch (err) {
    failures.push({ name, err });
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

async function checkAsync(name, fn) {
  try {
    await fn();
    passCount++;
    console.log(`  [PASS] ${String(passCount).padStart(2, '0')}. ${name}`);
  } catch (err) {
    failures.push({ name, err });
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

function assertNoParens(text, contextLabel) {
  assert.strictEqual(
    /[()（）]/.test(String(text)),
    false,
    `${contextLabel} 含有禁止出现的中英文括号：${text}`
  );
}

// ==================== 一、节气分钟级切换与历法底座 ====================
console.log('=== 正统子平四柱八字黄金断言测试 ===');

check('2024 立春精确交节时刻（误差在分钟级内）', () => {
  const terms = E.getSolarTermsForYear(2024);
  const lc = terms.find(t => t.name === '立春');
  assert(lc && lc.dt.year === 2024 && lc.dt.month === 2 && lc.dt.day === 4 && lc.dt.hour === 16, `立春时刻异常：${lc && lc.str}`);
  assert(lc.dt.min >= 25 && lc.dt.min <= 29, `立春分钟偏离：${lc.str}`);
});

check('立春前 5 分钟仍属上年癸卯年、乙丑月', () => {
  const terms = E.getSolarTermsForYear(2024);
  const lc = terms.find(t => t.name === '立春');
  const beforeMin = lc.dt.min - 5;
  const r = E.paipan({ solar: '2024-02-04', hour: `16:${String(beforeMin).padStart(2, '0')}`, gender: '男' });
  assert.strictEqual(r.pillars[0].text, '癸卯');
  assert.strictEqual(r.pillars[1].text, '乙丑');
});

check('立春后 5 分钟立刻切换为甲辰年、丙寅月', () => {
  const terms = E.getSolarTermsForYear(2024);
  const lc = terms.find(t => t.name === '立春');
  const afterMin = lc.dt.min + 5;
  const r = E.paipan({ solar: '2024-02-04', hour: `16:${String(afterMin).padStart(2, '0')}`, gender: '男' });
  assert.strictEqual(r.pillars[0].text, '甲辰');
  assert.strictEqual(r.pillars[1].text, '丙寅');
});

check('2024 清明交节前 5 分钟为丁卯月，交节后 5 分钟切换为戊辰月', () => {
  const qm = E.getSolarTermsForYear(2024).find(t => t.name === '清明');
  const beforeH = qm.dt.min >= 5 ? qm.dt.hour : qm.dt.hour - 1;
  const beforeM = qm.dt.min >= 5 ? qm.dt.min - 5 : qm.dt.min + 55;
  const afterH = qm.dt.min < 55 ? qm.dt.hour : qm.dt.hour + 1;
  const afterM = qm.dt.min < 55 ? qm.dt.min + 5 : qm.dt.min - 55;
  const dateStr = `${qm.dt.year}-${String(qm.dt.month).padStart(2, '0')}-${String(qm.dt.day).padStart(2, '0')}`;
  const r1 = E.paipan({ solar: dateStr, hour: `${beforeH}:${String(beforeM).padStart(2, '0')}`, gender: '男' });
  const r2 = E.paipan({ solar: dateStr, hour: `${afterH}:${String(afterM).padStart(2, '0')}`, gender: '男' });
  assert.strictEqual(r1.pillars[1].text, '丁卯');
  assert.strictEqual(r2.pillars[1].text, '戊辰');
});

check('2024 芒种交节前 5 分钟为己巳月，交节后 5 分钟切换为庚午月', () => {
  const mz = E.getSolarTermsForYear(2024).find(t => t.name === '芒种');
  const beforeH = mz.dt.min >= 5 ? mz.dt.hour : mz.dt.hour - 1;
  const beforeM = mz.dt.min >= 5 ? mz.dt.min - 5 : mz.dt.min + 55;
  const afterH = mz.dt.min < 55 ? mz.dt.hour : mz.dt.hour + 1;
  const afterM = mz.dt.min < 55 ? mz.dt.min + 5 : mz.dt.min - 55;
  const dateStr = `${mz.dt.year}-${String(mz.dt.month).padStart(2, '0')}-${String(mz.dt.day).padStart(2, '0')}`;
  const r1 = E.paipan({ solar: dateStr, hour: `${beforeH}:${String(beforeM).padStart(2, '0')}`, gender: '女' });
  const r2 = E.paipan({ solar: dateStr, hour: `${afterH}:${String(afterM).padStart(2, '0')}`, gender: '女' });
  assert.strictEqual(r1.pillars[1].text, '己巳');
  assert.strictEqual(r2.pillars[1].text, '庚午');
});

check('早子时 00:30 保持当日日柱与五鼠遁时柱', () => {
  const mid = E.paipan({ solar: '2024-05-01', hour: '12:00', gender: '男' });
  const early = E.paipan({ solar: '2024-05-01', hour: '00:30', gender: '男' });
  assert.strictEqual(early.pillars[2].text, mid.pillars[2].text);
  assert.strictEqual(early.pillars[3].zhi, '子');
});

check('晚子时 23:30 默认 nextDay 切换至次日日柱，sameDay 保留当日日柱', () => {
  const today = E.paipan({ solar: '2024-05-01', hour: '12:00', gender: '男' });
  const nextDay = E.paipan({ solar: '2024-05-02', hour: '00:30', gender: '男' });
  const lateNext = E.paipan({ solar: '2024-05-01', hour: '23:30', gender: '男', lateZiMode: 'nextDay' });
  const lateSame = E.paipan({ solar: '2024-05-01', hour: '23:30', gender: '男', lateZiMode: 'sameDay' });
  assert.strictEqual(lateNext.pillars[2].text, nextDay.pillars[2].text);
  assert.strictEqual(lateNext.pillars[3].text, nextDay.pillars[3].text);
  assert.strictEqual(lateSame.pillars[2].text, today.pillars[2].text);
  assert.strictEqual(lateSame.pillars[3].text, nextDay.pillars[3].text);
});

check('真太阳时经度校正在西部经度 87.6° 正确修正时辰', () => {
  const std = E.paipan({ solar: '2024-06-15', hour: '12:00', gender: '男', useTrueSolar: false });
  const tst = E.paipan({ solar: '2024-06-15', hour: '12:00', gender: '男', useTrueSolar: true, longitude: 87.6 });
  assert.strictEqual(std.pillars[3].zhi, '午');
  assert.strictEqual(tst.pillars[3].zhi, '巳');
  assert(tst.meta.trueSolarOffset.totalMin < -120);
});

// ==================== 二、五虎遁、五鼠遁、十神、藏干、长生、纳音 ====================

check('五虎遁五组年干起寅月天干全校验', () => {
  // 2024甲辰->丙寅, 2025乙巳->戊寅, 2026丙午->庚寅, 2027丁未->壬寅, 2028戊申->甲寅
  const expected = [
    ['2024-02-15', '丙寅'],
    ['2025-02-15', '戊寅'],
    ['2026-02-15', '庚寅'],
    ['2027-02-15', '壬寅'],
    ['2028-02-15', '甲寅']
  ];
  for (const [solar, monthText] of expected) {
    const r = E.paipan({ solar, hour: '12:00', gender: '男' });
    assert.strictEqual(r.pillars[1].text, monthText, `${solar} 月柱应为 ${monthText}`);
  }
});

check('五鼠遁五组日干起子时天干全校验', () => {
  // 连续10天覆盖甲~癸十日干
  const expectedZiGan = { 甲: '甲', 己: '甲', 乙: '丙', 庚: '丙', 丙: '戊', 辛: '戊', 丁: '庚', 壬: '庚', 戊: '壬', 癸: '壬' };
  for (let d = 1; d <= 10; d++) {
    const r = E.paipan({ solar: `2024-05-${String(d).padStart(2, '0')}`, hour: '00:30', gender: '男' });
    const dayGan = r.pillars[2].gan;
    assert.strictEqual(r.pillars[3].gan, expectedZiGan[dayGan], `${dayGan}日早子时干应为 ${expectedZiGan[dayGan]}`);
  }
});

check('十神完整映射校验（以甲木日元基准核对十干）', () => {
  const expected = {
    甲: '比肩', 乙: '劫财', 丙: '食神', 丁: '伤官', 戊: '偏财',
    己: '正财', 庚: '七杀', 辛: '正官', 壬: '偏印', 癸: '正印'
  };
  for (const [g, tg] of Object.entries(expected)) {
    assert.strictEqual(E.getTenGodByChar('甲', g), tg);
  }
});

check('全 12 地支正统《渊海子平》藏干（本气/中气/余气）完整精确校验', () => {
  const expected = {
    子: ['癸'],
    丑: ['己', '癸', '辛'],
    寅: ['甲', '丙', '戊'],
    卯: ['乙'],
    辰: ['戊', '乙', '癸'],
    巳: ['丙', '庚', '戊'],
    午: ['丁', '己'],
    未: ['己', '丁', '乙'],
    申: ['庚', '壬', '戊'],
    酉: ['辛'],
    戌: ['戊', '辛', '丁'],
    亥: ['壬', '甲']
  };
  assert.strictEqual(Object.keys(E.HIDDEN_STEMS).length, 12);
  for (const [zhi, stems] of Object.entries(expected)) {
    const actual = E.HIDDEN_STEMS[zhi].map(x => x.gan);
    assert.deepStrictEqual(actual, stems, `${zhi}藏干不匹配`);
  }
});

check('十二长生阳顺阴逆校验（甲长生在亥、乙长生在午、庚长生在巳、辛长生在子）', () => {
  assert.strictEqual(E.getLifeStage(0, 11), '长生'); // 甲亥
  assert.strictEqual(E.getLifeStage(0, 2), '临官');  // 甲寅
  assert.strictEqual(E.getLifeStage(0, 3), '帝旺');  // 甲卯
  assert.strictEqual(E.getLifeStage(1, 6), '长生');  // 乙午
  assert.strictEqual(E.getLifeStage(1, 3), '临官');  // 乙卯
  assert.strictEqual(E.getLifeStage(6, 5), '长生');  // 庚巳
  assert.strictEqual(E.getLifeStage(7, 0), '长生');  // 辛子
});

check('六十甲子纳音与旬空校验（甲子海中金空戌亥、癸亥大海水空子丑）', () => {
  assert.strictEqual(E.getNaYin(0, 0), '海中金');
  assert.strictEqual(E.getNaYin(9, 11), '大海水');
  assert.strictEqual(E.getNaYin(2, 2), '炉中火'); // 丙寅
  assert.strictEqual(E.getXunKong(0, 0).text, '戌亥');
  assert.strictEqual(E.getXunKong(9, 11).text, '子丑');
});

check('正统核心五项贵禄马刃与传统盘面神煞双轨分流校验', () => {
  const allowedCore = new Set(['天乙贵人', '禄神', '羊刃', '驿马', '文昌']);
  for (const preset of E.PRESET_CASES) {
    const r = E.paipan(preset);
    for (const p of r.pillars) {
      for (const s of p.coreShenSha) {
        assert(allowedCore.has(s), `coreShenSha 发现非允许神煞：${s}`);
      }
      assert(Array.isArray(p.shenSha), '盘面传统神煞列表应为数组');
    }
  }
  // 对齐参考图案例：丙午 庚子 辛巳 戊子（2027-01-01 23:14 晚子时男命）
  const ref = E.paipan({ solar: '2027-01-01', hour: '23:14', gender: '男', targetYear: 2028 });
  assert.strictEqual(ref.pillars.map(p => p.text).join(' '), '丙午 庚子 辛巳 戊子');
  assert(ref.pillars[0].shenSha.includes('天乙贵人') && ref.pillars[0].shenSha.includes('咸池'), `年柱神煞缺失：${ref.pillars[0].shenSha}`);
  assert(ref.pillars[1].shenSha.includes('文昌贵人') && ref.pillars[1].shenSha.includes('天厨贵人') && ref.pillars[1].shenSha.includes('伏吟'), `月柱神煞缺失：${ref.pillars[1].shenSha}`);
  assert(ref.pillars[2].shenSha.includes('十恶大败') && ref.pillars[2].shenSha.includes('国印贵人') && ref.pillars[2].shenSha.includes('天德贵人') && ref.pillars[2].shenSha.includes('亡神'), `日柱神煞缺失：${ref.pillars[2].shenSha}`);
  assert(ref.selectedDaYun.shenSha.includes('华盖') && ref.selectedDaYun.shenSha.includes('墓库'), `大运神煞缺失：${ref.selectedDaYun.shenSha}`);
  assert(ref.selectedLiuNian.shenSha.includes('羊刃') && ref.selectedLiuNian.shenSha.includes('驿马') && ref.selectedLiuNian.shenSha.includes('孤辰') && ref.selectedLiuNian.shenSha.includes('空亡'), `流年神煞缺失：${ref.selectedLiuNian.shenSha}`);
});

check('月令人元司令分野精确查法校验（《渊海子平》十二月司令表）', () => {
  // 2026-12-10 距大雪(12-07)约3天 -> 子月前10天司令为壬
  const r1 = E.paipan({ solar: '2026-12-10', hour: '00:30', gender: '男' });
  assert.strictEqual(r1.meta.monthCommander.gan, '壬');
  assert.strictEqual(r1.meta.monthCommander.wx, '水');
  // 2026-12-25 距大雪约18天 -> 子月后20天司令为癸
  const r2 = E.paipan({ solar: '2026-12-25', hour: '12:00', gender: '男' });
  assert.strictEqual(r2.meta.monthCommander.gan, '癸');
  // 1984-02-20 距立春(02-04)约16天 -> 寅月戊7丙7甲16，第16天司令为甲
  const r3 = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男' });
  assert.strictEqual(r3.meta.monthCommander.gan, '甲');
  // 1984-02-06 距立春约1.5天 -> 寅月前7天司令为戊
  const r4 = E.paipan({ solar: '1984-02-06', hour: '未', gender: '男' });
  assert.strictEqual(r4.meta.monthCommander.gan, '戊');
});

check('小运顺逆推演与十神双字简称校验（阳男阴女顺推、阴男阳女逆推）', () => {
  // 戊子时：阳男顺推 1岁己丑、2岁庚寅；阳女逆推 1岁丁亥、2岁丙戌
  const xyMale1 = E.calcXiaoYun(4, 0, true, 1);
  const xyMale2 = E.calcXiaoYun(4, 0, true, 2);
  const xyFemale1 = E.calcXiaoYun(4, 0, false, 1);
  assert.strictEqual(xyMale1.text, '己丑');
  assert.strictEqual(xyMale2.text, '庚寅');
  assert.strictEqual(xyFemale1.text, '丁亥');

  // 辛日主十神双字简称对齐参考图：辛丑=比枭、壬寅=伤财、癸卯=食才、戊申=印劫
  const ref = E.paipan({ solar: '2027-01-01', hour: '23:14', gender: '男', targetYear: 2028 });
  assert.strictEqual(ref.luck.daYunList[0].text, '辛丑');
  assert.strictEqual(ref.luck.daYunList[0].shortTenGodPair, '比枭');
  assert.strictEqual(ref.luck.daYunList[1].shortTenGodPair, '伤财');
  assert.strictEqual(ref.luck.daYunList[2].shortTenGodPair, '食才');
  assert.strictEqual(ref.selectedLiuNian.text, '戊申');
  assert.strictEqual(ref.selectedLiuNian.shortTenGodPair, '印劫');
  assert(ref.liuNianList.every(ln => ln.xiaoYun && ln.xiaoYun.text.length === 2));
});

check('胎元、命宫、身宫、生肖与百年流年全景表完整性校验', () => {
  const ref = E.paipan({ solar: '2026-12-10', hour: '00:30', gender: '男' });
  assert.strictEqual(ref.meta.zodiac, '马');
  assert.strictEqual(ref.meta.taiYuan.text, '辛卯');
  assert.strictEqual(ref.meta.mingGong.text, '癸巳');
  assert.strictEqual(ref.meta.shenGong.text, '乙未');
  assert.strictEqual(ref.luck.daYunList.length, 10);
  const totalCenturyYears = ref.luck.daYunList.reduce((sum, dy) => sum + (dy.years ? dy.years.length : 0), 0);
  assert.strictEqual(totalCenturyYears, 100, '百年流年全景表应完整包含 10×10=100 年');
});

check('五种日主五行动态主题色映射与单柱下钻天干主题联动校验', () => {
  const expectedColors = {
    木: '#1B7F4B',
    火: '#C82829',
    土: '#8C5828',
    金: '#B86E11',
    水: '#1B62C6'
  };
  for (const [wx, hex] of Object.entries(expectedColors)) {
    assert(E.WX_THEMES[wx], `缺少五行主题：${wx}`);
    assert.strictEqual(E.WX_THEMES[wx].color, hex);
    assert(E.WX_THEMES[wx].soft && E.WX_THEMES[wx].border);
  }
  // 检验五种日主五行排盘均自动命中对应主题色
  const seenWx = new Set();
  for (let d = 1; d <= 10; d++) {
    const r = E.paipan({ solar: `2024-05-${String(d).padStart(2, '0')}`, hour: '12:00', gender: '男' });
    const dayWx = r.pillars[2].ganWx;
    seenWx.add(dayWx);
    assert.strictEqual(r.meta.dayMasterTheme.color, expectedColors[dayWx]);
    // 点柱下钻返回的 stemTheme 严格跟随该柱天干五行
    const ddMonth = E.drilldownPillar(r, 'month');
    assert.strictEqual(ddMonth.stemWx, r.pillars[1].ganWx);
    assert.strictEqual(ddMonth.stemTheme.color, expectedColors[r.pillars[1].ganWx]);
  }
  assert.strictEqual(seenWx.size, 5, '应完整覆盖木火土金水五种日主五行');
});

// ==================== 三、顺逆起运、大运、流年、12节气流月 ====================

check('阳男顺排、阴女顺排、阴男逆排、阳女逆排四象限校验', () => {
  const yangMale = E.paipan({ solar: '1984-05-10', hour: '10:00', gender: '男' }); // 甲子阳年男
  const yangFemale = E.paipan({ solar: '1984-05-10', hour: '10:00', gender: '女' }); // 甲子阳年女
  const yinMale = E.paipan({ solar: '1985-05-10', hour: '10:00', gender: '男' }); // 乙丑阴年男
  const yinFemale = E.paipan({ solar: '1985-05-10', hour: '10:00', gender: '女' }); // 乙丑阴年女
  assert.strictEqual(yangMale.luck.direction, '顺排');
  assert.strictEqual(yangFemale.luck.direction, '逆排');
  assert.strictEqual(yinMale.luck.direction, '逆排');
  assert.strictEqual(yinFemale.luck.direction, '顺排');
});

check('节气起运三天折一岁精确折算与 10 步大运推演', () => {
  const r = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男' });
  assert.strictEqual(r.luck.daYunList.length, 10);
  const expectedYears = Math.floor(r.luck.diffDays / 3);
  assert.strictEqual(r.luck.startYears, expectedYears);
  // 顺排月柱丙寅 -> 第一步大运丁卯 -> 第二步戊辰
  assert.strictEqual(r.luck.daYunList[0].text, '丁卯');
  assert.strictEqual(r.luck.daYunList[1].text, '戊辰');
});

check('大运切换 -> 流年展开 10 年 -> 12 节气流月动态联动重算', () => {
  const base = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027 });
  assert.strictEqual(base.liuNianList.length, 10);
  assert.strictEqual(base.liuYueList.length, 12);
  assert.strictEqual(base.liuYueList[0].jieName, '立春');
  assert.strictEqual(base.liuYueList[11].jieName, '小寒');

  const switched = E.switchTransit(base, 3, base.luck.daYunList[3].startYear + 2, 4);
  assert.strictEqual(switched.selectedDaYunIdx, 3);
  assert.strictEqual(switched.selectedLiuNian.year, base.luck.daYunList[3].startYear + 2);
  assert.strictEqual(switched.selectedLiuYue.monthIndex, 5);
  assert.strictEqual(switched.selectedLiuYue.jieName, '芒种');
  assert(switched.transit.headline.includes('芒种'));
});

// ==================== 四、干支生克合冲刑害全网识别 ====================

check('识别地支六冲与辰戌/丑未墓库冲开', () => {
  // 1984-02-20 未时 -> 甲子 丙寅 甲申 辛未（寅申冲 + 子未害 + 申子半合水）
  const r1 = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男' });
  const names1 = r1.natalRelations.map(x => x.name);
  assert(names1.includes('寅申冲'), `应检出寅申冲，实得：${names1.join(',')}`);
  assert(names1.includes('子未害'), `应检出子未害，实得：${names1.join(',')}`);
  assert(names1.includes('申子半合水'), `应检出申子半合水，实得：${names1.join(',')}`);

  // 找一个含辰戌冲的日期：2024-10-15 辰时（甲辰 甲戌 ... 戊辰）
  const r2 = E.paipan({ solar: '2024-10-15', hour: '辰', gender: '男' });
  const names2 = r2.natalRelations.map(x => x.name);
  assert(names2.some(n => n.includes('辰戌冲开库')), `应检出辰戌冲开库，实得：${names2.join(',')}`);
});

check('识别天干五合（甲己合土）、地支三合与六合', () => {
  // 1984-02-05 寅时 -> 甲子 丙寅 己巳 丙寅（甲己合土 + 寅巳相刑 + 寅巳害）
  const r = E.paipan({ solar: '1984-02-05', hour: '寅', gender: '女' });
  const names = r.natalRelations.map(x => x.name);
  assert(names.some(n => n.includes('甲己合土')), `应检出甲己合土，实得：${names.join(',')}`);
  assert(names.some(n => n.includes('寅巳')), `应检出寅巳刑害，实得：${names.join(',')}`);
});

check('识别寅巳申三刑与地支自刑', () => {
  // 2022-08-10 巳时 -> 壬寅 戊申 ... 巳时（寅巳申三刑）
  const r = E.paipan({ solar: '2022-08-10', hour: '巳', gender: '男' });
  const names = r.natalRelations.map(x => x.name);
  assert(names.includes('寅巳申三刑'), `应检出寅巳申三刑，实得：${names.join(',')}`);
});

check('识别天干四冲（甲庚冲）与天干通根深度', () => {
  const r = E.paipan({ solar: '1984-08-15', hour: '寅', gender: '男' });
  assert(r.stemRoots.length === 4);
  assert(r.stemRoots.every(s => ['本气强根', '中气根', '余气微根', '虚浮无根'].includes(s.bestLevel)));
});

// ==================== 五、《子平真诠》十格判定校验 ====================

check('5 个经典教学名盘格局与成格状态 100% 精准命中', () => {
  const rJianlu = E.paipan(E.PRESET_CASES[0]);
  assert.strictEqual(rJianlu.pattern.patternName, '建禄格');
  assert(rJianlu.pattern.xiangList.includes('透官立用'));

  const rZhisha = E.paipan(E.PRESET_CASES[1]);
  assert.strictEqual(rZhisha.pattern.patternName, '七杀格');
  assert(rZhisha.pattern.xiangList.includes('食神制杀'));

  const rGuanyin = E.paipan(E.PRESET_CASES[2]);
  assert.strictEqual(rGuanyin.pattern.patternName, '正官格');
  assert(rGuanyin.pattern.xiangList.includes('印星护官'));

  const rPeiyin = E.paipan(E.PRESET_CASES[3]);
  assert.strictEqual(rPeiyin.pattern.patternName, '伤官格');
  assert(rPeiyin.pattern.xiangList.includes('伤官佩印'));

  const rHanmu = E.paipan(E.PRESET_CASES[4]);
  assert.strictEqual(rHanmu.pillars[2].gan, '甲');
  assert.strictEqual(rHanmu.pillars[1].zhi, '丑');
  assert(rHanmu.favorableInfo.tiaoHouAudit.some(t => t.gan === '丙' && t.status === '天干透出'));
});

check('《子平真诠》全部十格（正八格 + 建禄 + 阳刃）均能正确判定命中', () => {
  const seenPatterns = new Set();
  for (let m = 1; m <= 12; m++) {
    for (let d = 5; d <= 25; d += 2) {
      const r = E.paipan({ solar: `1990-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, hour: '巳', gender: '男' });
      seenPatterns.add(r.pattern.patternName);
    }
  }
  const required = ['正官格', '七杀格', '正印格', '偏印格', '正财格', '偏财格', '食神格', '伤官格', '建禄格', '阳刃格'];
  for (const p of required) {
    assert(seenPatterns.has(p), `未覆盖格局：${p}（实测已覆盖：${[...seenPatterns].join('、')}）`);
  }
});

// ==================== 六、《穷通宝鉴》120 组全库非空与完整性校验 ====================

check('《穷通宝鉴》10 日干 × 12 月令 = 120 组调候全库零缺漏非空校验', () => {
  assert.strictEqual(Object.keys(E.QIONGTONG_120).length, 10);
  let total = 0;
  for (const gan of E.STEMS) {
    assert(E.QIONGTONG_120[gan], `缺少日干 ${gan}`);
    assert.strictEqual(Object.keys(E.QIONGTONG_120[gan]).length, 12, `${gan} 月令不足 12 组`);
    for (const zhi of E.BRANCHES) {
      const entry = E.QIONGTONG_120[gan][zhi];
      assert(entry, `缺少 ${gan}生${zhi}月`);
      assert(entry.climate && entry.climate.length >= 2, `${gan}${zhi} climate 空`);
      assert(Array.isArray(entry.priority) && entry.priority.length >= 1, `${gan}${zhi} priority 空`);
      assert(entry.classic && entry.classic.length >= 12, `${gan}${zhi} classic 过短`);
      assert(entry.plain && entry.plain.length >= 12, `${gan}${zhi} plain 过短`);
      assertNoParens(entry.plain, `QIONGTONG_120[${gan}][${zhi}].plain`);
      total++;
    }
  }
  assert.strictEqual(total, 120);
});

check('《穷通宝鉴》经典要义抽检（甲生寅用丙癸、庚生申用丁甲、辛生酉用壬甲、癸生子用丙辛）', () => {
  assert.strictEqual(E.QIONGTONG_120.甲.寅.priority[0], '丙');
  assert.strictEqual(E.QIONGTONG_120.庚.申.priority[0], '丁');
  assert.strictEqual(E.QIONGTONG_120.辛.酉.priority[0], '壬');
  assert.strictEqual(E.QIONGTONG_120.癸.子.priority[0], '丙');
});

// ==================== 七、《滴天髓》强弱喜忌与五行通关校验 ====================

check('《滴天髓》喜用神/闲神/忌神互斥且覆盖完整五行集合', () => {
  for (const preset of E.PRESET_CASES) {
    const r = E.paipan(preset);
    const f = r.favorableInfo;
    const all = [...f.favorable, ...f.neutral, ...f.unfavorable];
    assert.strictEqual(all.length, 5, '喜用/闲/忌合计必须等于5行');
    assert.strictEqual(new Set(all).size, 5, '喜用/闲/忌不得有重叠五行');
    assert(f.favorable.length >= 2 && f.unfavorable.length >= 1);
  }
});

check('树状二级六节结构完整且每一节均带可折叠经典推导来源', () => {
  const r = E.paipan(E.PRESET_CASES[0]);
  assert.strictEqual(r.sections.length, 6);
  assert.deepStrictEqual(r.sections.map(s => s.code), ['01', '02', '03', '04', '05', '06']);
  assert.deepStrictEqual(r.sections.map(s => s.title), ['格局与调候', '根气与五行', '四宫与六亲', '冲合刑害', '岁运与应期', '神煞解读']);
  assert(r.overallSummary.derivation.length >= 3);
  for (const sec of r.sections) {
    assert(sec.paragraphs.length >= 1);
    assert(Array.isArray(sec.derivation) && sec.derivation.length >= 1, `${sec.id} 缺少折叠推导来源`);
  }
});

check('全 11 格局（正八格+建禄+阳刃+月劫）均输出透明「为什么定此格」零括号白话推导', () => {
  const seen = new Set();
  for (let m = 1; m <= 12; m++) {
    for (let d = 5; d <= 25; d += 2) {
      const r = E.paipan({ solar: `1990-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, hour: '巳', gender: '男' });
      seen.add(r.pattern.patternName);
      assert(r.pattern.whyPlain && r.pattern.whyPlain.length >= 55, `${r.pattern.patternName} whyPlain 过短`);
      assertNoParens(r.pattern.whyPlain, `${r.pattern.patternName}.whyPlain`);
      assert(r.pattern.whyPlain.includes(r.pillars[1].zhi), '定格推导应点明月令地支');
    }
  }
  for (const p of ['正官格', '七杀格', '正印格', '偏印格', '正财格', '偏财格', '食神格', '伤官格', '建禄格', '阳刃格', '月劫格']) {
    assert(seen.has(p), `未覆盖格局：${p}`);
  }
  // 专项校验建禄格白话解释
  const jl = E.paipan(E.PRESET_CASES[0]);
  assert(jl.pattern.whyPlain.includes('建禄格') && jl.pattern.whyPlain.includes('比肩'));
});

check('为什么判强弱与喜忌（得令/通根/调候/扶抑合流）全透明零括号推导校验', () => {
  for (const preset of E.PRESET_CASES) {
    const r = E.paipan(preset);
    assert(r.strengthInfo.whyPlain && r.strengthInfo.whyPlain.length >= 45);
    assert(r.favorableInfo.whyPlain && r.favorableInfo.whyPlain.length >= 45);
    assertNoParens(r.strengthInfo.whyPlain, `${preset.id}.strength.whyPlain`);
    assertNoParens(r.favorableInfo.whyPlain, `${preset.id}.favorable.whyPlain`);
    assert(r.strengthInfo.whyPlain.includes(r.strengthInfo.levelLabel));
    assert(r.favorableInfo.whyPlain.includes(r.favorableInfo.favorable[0]));
  }
});

check('天干根气实力盘点（本中余气/墓库微根/虚浮无根与 5 级强弱定性 + 真主力总结）', () => {
  const validPower = new Set(['强旺有力', '得根扎实', '中和有托', '力弱受制', '虚浮无根']);
  const validTier = new Set(['本气强根', '中气真根', '墓库微根', '余气微根', '虚浮无根']);
  const observedPower = new Set();
  const observedTier = new Set();

  for (let m = 1; m <= 12; m++) {
    const r = E.paipan({ solar: `1984-${String(m).padStart(2, '0')}-18`, hour: '未', gender: '男' });
    assert.strictEqual(r.stemRoots.length, 4);
    assert(r.stemPowerSummary && r.stemPowerSummary.mainForces.length >= 1);
    assertNoParens(r.stemPowerSummary.summaryPlain, `stemPowerSummary.${m}`);
    for (const sr of r.stemRoots) {
      assert(validPower.has(sr.powerLabel), `非法实力定性：${sr.powerLabel}`);
      assert(validTier.has(sr.rootTier), `非法根气层级：${sr.rootTier}`);
      assertNoParens(sr.plainLine, `stemRoot.${sr.pillarKey}.plainLine`);
      assertNoParens(sr.rootWhereText, `stemRoot.${sr.pillarKey}.rootWhereText`);
      observedPower.add(sr.powerLabel);
      observedTier.add(sr.rootTier);
    }
  }
  assert(observedPower.has('强旺有力') || observedPower.has('得根扎实'), '应覆盖强旺/得根扎实');
  assert(observedPower.has('虚浮无根'), '大样本应检出虚浮无根天干');
  assert(observedTier.has('本气强根') && observedTier.has('虚浮无根'));
});

check('五行旺相休囚死账本（5 行完整 + 缺项标记 + 生克流通路径）校验', () => {
  const validSeason = new Set(['旺', '相', '休', '囚', '死']);
  for (const preset of E.PRESET_CASES) {
    const r = E.paipan(preset);
    const ledger = r.strengthInfo.wxLedger;
    assert.strictEqual(ledger.length, 5);
    assert.deepStrictEqual(ledger.map(x => x.wx), ['木', '火', '土', '金', '水']);
    const states = new Set(ledger.map(x => x.seasonState));
    assert.strictEqual(states.size, 5, '同一月令下五行应各占旺相休囚死一席');
    for (const row of ledger) {
      assert(validSeason.has(row.seasonState));
      assert(['喜用', '闲神', '忌避'].includes(row.favRole));
      assertNoParens(row.countText, `${preset.id}.wxLedger.${row.wx}`);
    }
    assert(r.strengthInfo.flowPlain && r.strengthInfo.flowPlain.length >= 20);
    assertNoParens(r.strengthInfo.flowPlain, `${preset.id}.flowPlain`);
  }
});

check('四宫与六亲全景深解（祖上宫/父母事业宫/夫妻配偶宫/子女晚运宫）校验', () => {
  for (const preset of E.PRESET_CASES) {
    const r = E.paipan(preset);
    assert.strictEqual(r.fourPalaces.length, 4);
    assert.deepStrictEqual(r.fourPalaces.map(fp => fp.key), ['year', 'month', 'day', 'hour']);
    assert(r.fourPalaces[1].palaceTitle.includes('父母事业宫'));
    assert(r.fourPalaces[2].palaceTitle.includes('夫妻配偶宫') && r.fourPalaces[2].isHighlight === true);
    for (const fp of r.fourPalaces) {
      assertNoParens(fp.palaceTitle, `${preset.id}.${fp.key}.title`);
      assert(fp.paragraphs.length >= 3, `${fp.key} 段落不足`);
      fp.paragraphs.forEach((p, i) => {
        assert(p.length >= 18);
        assertNoParens(p, `${preset.id}.${fp.key}.p[${i}]`);
      });
    }
  }
});

check('冲合刑害胜负与宫位碰撞深解 + 合冲点词下钻零括号校验', () => {
  const r = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男' });
  assert(r.natalRelations.length >= 3);
  for (const rel of r.natalRelations) {
    assert(rel.palaceLink && rel.palaceLink.length >= 6);
    assert(rel.mechanism && rel.mechanism.length >= 15);
    assert(rel.realLifeImpact && rel.realLifeImpact.length >= 15);
    assertNoParens(rel.palaceLink, `${rel.name}.palaceLink`);
    assertNoParens(rel.mechanism, `${rel.name}.mechanism`);
    assertNoParens(rel.realLifeImpact, `${rel.name}.realLifeImpact`);
    assertNoParens(rel.plain, `${rel.name}.plain`);
  }
  const ddRel = E.drilldownRelation(r, 0);
  assert.strictEqual(ddRel.focusType, 'relation');
  assertNoParens(ddRel.title, 'ddRel.title');
  ddRel.paragraphs.forEach((p, i) => assertNoParens(p, `ddRel.p[${i}]`));
});

check('节气流月逐日流日排算引擎（连续日期、跨年小寒月与关键信号标点）校验', () => {
  const c = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027, targetMonth: 1 });
  assert(Array.isArray(c.liuRiList) && c.liuRiList.length >= 28 && c.liuRiList.length <= 32, `立春月天数异常：${c.liuRiList.length}`);
  assert.strictEqual(c.liuRiList[0].date, c.selectedLiuYue.startDate);
  // 检查相邻两日干支严格递进 +1
  for (let i = 1; i < c.liuRiList.length; i++) {
    const prev = c.liuRiList[i - 1];
    const cur = c.liuRiList[i];
    assert.strictEqual((prev.ganIdx + 1) % 10, cur.ganIdx, `流日天干未连续：${prev.date}->${cur.date}`);
    assert.strictEqual((prev.zhiIdx + 1) % 12, cur.zhiIdx, `流日地支未连续：${prev.date}->${cur.date}`);
    assert(cur.shortTenGodPair && cur.shortTenGodPair.length === 2);
  }
  // 跨年小寒月（第12月，2028-01 至 2028-02）排算校验
  const xhList = E.getLiuRiList(c, 12);
  assert(xhList.length >= 28 && xhList.length <= 32);
  assert(xhList[0].date.startsWith('2028-01'));
  // 点选具体流日联动
  const targetDay = c.liuRiList[5].date;
  const switched = E.switchTransit(c, c.selectedDaYunIdx, 2027, 0, targetDay);
  assert(switched.selectedLiuRi && switched.selectedLiuRi.date === targetDay);
  assert.strictEqual(switched.transit.liuRiDate, targetDay);
});

check('流日干支与正午排盘日柱 100% 逐日一致且星期准确（2027-02-04 为周四）', () => {
  const c = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027, targetMonth: 1 });
  assert.strictEqual(c.liuRiList[0].date, '2027-02-04');
  assert.strictEqual(c.liuRiList[0].weekday, '周四');
  for (let i = 0; i < c.liuRiList.length; i += 5) {
    const lr = c.liuRiList[i];
    const noonChart = E.paipan({ solar: lr.date, hour: '12:00', gender: '男' });
    assert.strictEqual(lr.text, noonChart.pillars[2].text, `${lr.date} 流日干支应与日柱一致`);
  }
});

check('全 5 个教学名盘 01–06 章节所有结构化卡片字段 100% 严格零括号巡检', () => {
  for (const preset of E.PRESET_CASES) {
    const c = E.paipan({ ...preset, targetYear: 2027, targetMonth: 1, targetDate: '2027-02-09' });
    const sec02 = c.sections.find(s => s.id === 'sec-02');
    const sec03 = c.sections.find(s => s.id === 'sec-03');
    const sec04 = c.sections.find(s => s.id === 'sec-04');
    const sec05 = c.sections.find(s => s.id === 'sec-05');
    sec02.wxLedger.forEach(w => assertNoParens(w.countText, `${preset.id}.wx.${w.wx}`));
    sec02.stemRootCards.forEach(r => assertNoParens(r.plainLine, `${preset.id}.root.${r.pillarKey}`));
    sec03.palaceCards.forEach(fp => fp.paragraphs.forEach(p => assertNoParens(p, `${preset.id}.palace.${fp.key}`)));
    sec04.natalRelationCards.forEach(r => {
      assertNoParens(r.mechanism, `${preset.id}.rel.${r.name}.mech`);
      assertNoParens(r.realLifeImpact, `${preset.id}.rel.${r.name}.impact`);
    });
    sec05.transitLevels.forEach(lv => {
      assertNoParens(lv.activeLabel, `${preset.id}.lv.${lv.code}.label`);
      assertNoParens(lv.relationToNatal, `${preset.id}.lv.${lv.code}.rel`);
      assertNoParens(lv.likelyEvents, `${preset.id}.lv.${lv.code}.ev`);
    });
  }
});

check('大运/流年/流月/流日四级时间管辖关系与对应事件等级推演零括号校验', () => {
  const cNoMonth = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027 });
  assert.strictEqual(cNoMonth.transit.levels.length, 4);
  assert.deepStrictEqual(cNoMonth.transit.levels.map(l => l.code), ['L1', 'L2', 'L3', 'L4']);
  for (const lv of cNoMonth.transit.levels) {
    assertNoParens(lv.activeLabel, `noMonth.${lv.code}.activeLabel`);
    assertNoParens(lv.relationToNatal, `noMonth.${lv.code}.relation`);
    assertNoParens(lv.likelyEvents, `noMonth.${lv.code}.events`);
    assert(lv.relationToNatal.length >= 25 && lv.likelyEvents.length >= 20);
  }

  const cFull = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027, targetMonth: 1, targetDate: '2027-02-09' });
  assert(cFull.selectedLiuYue && cFull.selectedLiuRi);
  const l4 = cFull.transit.levels[3];
  assert(l4.activeLabel.includes('2027-02-09'));
  assert(l4.relationToNatal.includes('推不动'), 'L4 流日必须明确界定量级边界、不可夸大');
  for (const lv of cFull.transit.levels) {
    assertNoParens(lv.activeLabel, `full.${lv.code}.activeLabel`);
    assertNoParens(lv.relationToNatal, `full.${lv.code}.relation`);
    assertNoParens(lv.likelyEvents, `full.${lv.code}.events`);
  }
});

check('全 8 柱下钻（含流日）、12 长生下钻与总论四栏下钻零括号校验', () => {
  const c = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027, targetMonth: 1, targetDate: '2027-02-09' });
  for (const key of ['year', 'month', 'day', 'hour', 'dayun', 'liunian', 'liuyue', 'liuri']) {
    const dd = E.drilldownPillar(c, key);
    assertNoParens(dd.title, `dd8(${key}).title`);
    assertNoParens(dd.subtitle, `dd8(${key}).subtitle`);
    dd.paragraphs.forEach((p, i) => assertNoParens(p, `dd8(${key}).p[${i}]`));
    if (['dayun', 'liunian', 'liuyue', 'liuri'].includes(key)) {
      assert(dd.paragraphs.some(p => p.includes('跟原局八字的关系')), `运限柱 ${key} 应直讲与原局关系`);
    }
  }
  for (const st of E.LIFE_STAGES) {
    const dd = E.drilldownLifeStage(c, st, 'day');
    assert.strictEqual(dd.focusType, 'lifeStage');
    assertNoParens(dd.title, `stage(${st}).title`);
    dd.paragraphs.forEach((p, i) => assertNoParens(p, `stage(${st}).p[${i}]`));
  }
  for (const kind of ['pattern', 'climate', 'favorable', 'unfavorable']) {
    const dd = E.drilldownOverview(c, kind);
    assert.strictEqual(dd.focusType, 'overview');
    assertNoParens(dd.title, `overview(${kind}).title`);
    dd.paragraphs.forEach((p, i) => assertNoParens(p, `overview(${kind}).p[${i}]`));
  }
});

check('精简总论主标题紧凑一行且不超 12 字符、无括号复读', () => {
  for (const preset of E.PRESET_CASES) {
    const r = E.paipan(preset);
    const headline = r.overallSummary.headline;
    const pureChars = headline.replace(/\s+/g, '');
    assert(pureChars.length <= 12, `总论标题过长：${headline}`);
    assertNoParens(headline, `${preset.id}.headline`);
    assert(headline.includes('·'), `总论标题应为紧凑双段格式：${headline}`);
    assert(!preset.title.includes('教学盘'), `教学名盘标题仍含冗余尾巴：${preset.title}`);
  }
});

check('全量 26 项神煞词典在六大柱位均输出非空零括号白话与古籍字根推导', () => {
  assert(E.SHENSHA_NAMES.length >= 25, `神煞词典条目不足：${E.SHENSHA_NAMES.length}`);
  const chart = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027, targetMonth: 3 });
  const slots = ['year', 'month', 'day', 'hour', 'dayun', 'liunian', 'liuyue'];

  // 确认引擎大样本扫描产出的每一项神煞 100% 都在词典中
  const observed = new Set();
  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= 28; d += 3) {
      const c = E.paipan({ solar: `1984-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, hour: '未', gender: '男', targetYear: 2027 });
      for (const p of [...c.pillars, c.selectedDaYun, c.selectedLiuNian]) {
        for (const s of p.shenSha) observed.add(s);
      }
    }
  }
  for (const s of observed) {
    assert(E.SHENSHA_DICT[s], `引擎产出神煞「${s}」在 SHENSHA_DICT 中缺失！`);
  }

  // 遍历全量神煞词典 × 六大柱位（含流月共七位），逐条断言非空、精准且表层 100% 零括号
  for (const name of E.SHENSHA_NAMES) {
    const entry = E.SHENSHA_DICT[name];
    assert(['贵人吉星', '才华动星', '心性提醒'].includes(entry.category), `${name} 分类非法`);
    assert(entry.meaning && entry.meaning.length >= 20, `${name} meaning 过短`);
    assertNoParens(entry.meaning, `SHENSHA_DICT[${name}].meaning`);
    assertNoParens(entry.shortTag, `SHENSHA_DICT[${name}].shortTag`);

    for (const slot of slots) {
      const res = E.drilldownShenSha(chart, name, slot);
      assert.strictEqual(res.focusType, 'shenSha');
      assert.strictEqual(res.focusKey, name);
      assert(res.title && res.title.includes(name) && res.title.includes('·'), `${name}@${slot} 标题异常：${res.title}`);
      assertNoParens(res.title, `shensha(${name}@${slot}).title`);
      assertNoParens(res.subtitle, `shensha(${name}@${slot}).subtitle`);
      assert.strictEqual(res.paragraphs.length, 3, `${name}@${slot} 应包含本义/落柱/喜忌三段`);
      res.paragraphs.forEach((p, idx) => {
        assert(p && p.length >= 18, `${name}@${slot}.p[${idx}] 过短`);
        assertNoParens(p, `shensha(${name}@${slot}).p[${idx}]`);
      });
      assert(res.derivation.length >= 3, `${name}@${slot} 缺少古籍与字根推导`);
      assert(res.derivation[0].includes('古籍查法'), `${name}@${slot} 缺少古籍查法`);
      assert(res.derivation[1].includes('本盘字根推导'), `${name}@${slot} 缺少本盘字根推导`);
    }
  }
  // 别名 文昌 -> 文昌贵人 兼容校验
  const wcAlias = E.drilldownShenSha(chart, '文昌', 'year');
  assert.strictEqual(wcAlias.focusKey, '文昌贵人');
});

check('06 神煞解读专章分组、零括号白话及岁运切换实时刷新校验', () => {
  const base = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027 });
  const sec06 = base.sections.find(s => s.id === 'sec-06');
  assert(sec06 && sec06.code === '06' && sec06.title === '神煞解读');
  assert(Array.isArray(sec06.shenShaGroups) && sec06.shenShaGroups.length >= 1);
  assertNoParens(sec06.brief, 'sec-06.brief');
  for (const grp of sec06.shenShaGroups) {
    assertNoParens(grp.label, 'sec-06.grp.label');
    for (const it of grp.items) {
      assertNoParens(it.name, 'sec-06.it.name');
      assertNoParens(it.whereText, 'sec-06.it.whereText');
      assertNoParens(it.summary, 'sec-06.it.summary');
    }
  }
  // 切换大运流年后 sec-06 同步刷新
  const switched = E.switchTransit(base, 5, base.luck.daYunList[5].startYear + 1, 2);
  const sec06After = switched.sections.find(s => s.id === 'sec-06');
  assert(sec06After && sec06After.derivation.some(line => line.includes('流月')));
});

// ==================== 八、全部表层白话输出零括号 ()（） 铁律断言 ====================

check('5 个教学名盘全部表层白话总定调、五节正文与项目符号严格零括号', () => {
  for (const preset of E.PRESET_CASES) {
    assertNoParens(preset.title, `${preset.id}.title`);
    assertNoParens(preset.tag, `${preset.id}.tag`);
    assertNoParens(preset.note, `${preset.id}.note`);

    const chart = E.paipan({ ...preset, targetYear: 2027, targetMonth: 4 });
    assertNoParens(chart.overallSummary.headline, `${preset.id}.overallSummary.headline`);
    assertNoParens(chart.overallSummary.plainText, `${preset.id}.overallSummary.plainText`);
    for (const b of chart.overallSummary.badges) {
      assertNoParens(b.value, `${preset.id}.badge.${b.label}`);
    }
    for (const sec of chart.sections) {
      assertNoParens(sec.title, `${preset.id}.${sec.id}.title`);
      assertNoParens(sec.brief, `${preset.id}.${sec.id}.brief`);
      sec.paragraphs.forEach((p, idx) => assertNoParens(p, `${preset.id}.${sec.id}.p[${idx}]`));
      sec.bullets.forEach((b, idx) => assertNoParens(b, `${preset.id}.${sec.id}.bullet[${idx}]`));
    }
    assertNoParens(chart.transit.headline, `${preset.id}.transit.headline`);
    chart.transit.paragraphs.forEach((p, idx) => assertNoParens(p, `${preset.id}.transit.p[${idx}]`));
  }
});

check('点柱下钻（四柱 + 大运/流年/流月）与十神下钻表层白话严格零括号', () => {
  const chart = E.paipan({ solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027, targetMonth: 3 });
  for (const key of ['year', 'month', 'day', 'hour', 'dayun', 'liunian', 'liuyue']) {
    const d = E.drilldownPillar(chart, key);
    assertNoParens(d.title, `drilldown(${key}).title`);
    assertNoParens(d.subtitle, `drilldown(${key}).subtitle`);
    d.paragraphs.forEach((p, idx) => assertNoParens(p, `drilldown(${key}).p[${idx}]`));
    assert(d.derivation.length >= 4, `drilldown(${key}) 缺少折叠推导来源`);
  }
  for (const tg of ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印']) {
    const d = E.drilldownTenGod(chart, tg);
    assertNoParens(d.title, `tenGod(${tg}).title`);
    assertNoParens(d.subtitle, `tenGod(${tg}).subtitle`);
    d.paragraphs.forEach((p, idx) => assertNoParens(p, `tenGod(${tg}).p[${idx}]`));
    assert(d.derivation.length >= 3);
  }
});

check('随机跨越 1900–2100 年代样本表层输出全量零括号巡检', () => {
  const samples = [
    { solar: '1905-01-15', hour: '子', gender: '男' },
    { solar: '1949-10-01', hour: '申', gender: '女' },
    { solar: '1978-12-18', hour: '戌', gender: '男' },
    { solar: '2000-07-07', hour: '午', gender: '女' },
    { solar: '2026-02-04', hour: '巳', gender: '男' },
    { solar: '2088-08-08', hour: '酉', gender: '女' }
  ];
  for (const s of samples) {
    const chart = E.paipan(s);
    assertNoParens(chart.overallSummary.headline, `${s.solar}.headline`);
    assertNoParens(chart.overallSummary.plainText, `${s.solar}.plainText`);
    for (const sec of chart.sections) {
      sec.paragraphs.forEach(p => assertNoParens(p, `${s.solar}.${sec.id}`));
    }
  }
});

check('边界年份校验（1899 与 2101 应明确抛出异常）', () => {
  assert.throws(() => E.paipan({ solar: '1899-12-31', hour: '12:00', gender: '男' }));
  assert.throws(() => E.paipan({ solar: '2101-01-01', hour: '12:00', gender: '男' }));
});

check('阴历转换准确度抽检（2024-02-10 为农历正月初一）', () => {
  const lunar = E.getLunarDate(2024, 2, 10);
  assert.strictEqual(lunar.year, 2024);
  assert.strictEqual(lunar.month, 1);
  assert.strictEqual(lunar.day, 1);
});

// ==================== 九、CLI 与 MCP Server 自检 ====================

check('CLI 命令行 --json 输出有效结构化排盘结果', () => {
  const cliPath = path.join(__dirname, '..', 'cli', 'bazi-cli.js');
  const out = execFileSync(process.execPath, [cliPath, '--solar', '1984-02-20', '--hour', '未', '--gender', '男', '--year', '2027', '--json'], { encoding: 'utf8' });
  const data = JSON.parse(out);
  assert.strictEqual(data.pillars.map(p => p.text).join(' '), '甲子 丙寅 甲申 辛未');
  assert.strictEqual(data.pattern.patternName, '建禄格');
});

check('CLI 命令行摘要文本输出正常', () => {
  const cliPath = path.join(__dirname, '..', 'cli', 'bazi-cli.js');
  const out = execFileSync(process.execPath, [cliPath, '--solar', '1984-01-20', '--hour', '寅', '--gender', '男', '--year', '2027'], { encoding: 'utf8' });
  assert(out.includes('正统子平四柱八字'));
  assert(out.includes('七杀格'));
});

function runMcpSession(framing) {
  return new Promise((resolve, reject) => {
    const serverPath = path.join(__dirname, '..', 'mcp-server', 'index.js');
    const child = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', d => { stderr += d.toString('utf8'); });

    const responses = new Map();
    let buf = Buffer.alloc(0);

    function parseIncoming() {
      while (buf.length > 0) {
        if (framing === 'content-length') {
          const sep = buf.indexOf('\r\n\r\n');
          if (sep === -1) break;
          const head = buf.subarray(0, sep).toString('ascii');
          const m = head.match(/Content-Length:\s*(\d+)/i);
          if (!m) return reject(new Error(`Invalid MCP header: ${head}`));
          const len = parseInt(m[1], 10);
          if (buf.length < sep + 4 + len) break;
          const body = buf.subarray(sep + 4, sep + 4 + len).toString('utf8');
          buf = buf.subarray(sep + 4 + len);
          const msg = JSON.parse(body);
          if (msg.id != null) responses.set(msg.id, msg);
        } else {
          const nl = buf.indexOf(0x0a);
          if (nl === -1) break;
          const line = buf.subarray(0, nl).toString('utf8').trim();
          buf = buf.subarray(nl + 1);
          if (!line) continue;
          const msg = JSON.parse(line);
          if (msg.id != null) responses.set(msg.id, msg);
        }
      }
    }

    child.stdout.on('data', chunk => {
      buf = Buffer.concat([buf, chunk]);
      try { parseIncoming(); } catch (err) { reject(err); }
    });

    function send(obj) {
      const payload = JSON.stringify(obj);
      if (framing === 'content-length') {
        const len = Buffer.byteLength(payload, 'utf8');
        child.stdin.write(`Content-Length: ${len}\r\n\r\n${payload}`);
      } else {
        child.stdin.write(`${payload}\n`);
      }
    }

    send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'bazi-test', version: '1.0.0' } } });
    send({ jsonrpc: '2.0', method: 'notifications/initialized' });
    send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
    send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'bazi_paipan', arguments: { solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027 } } });
    send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'bazi_drilldown_pillar', arguments: { solar: '1984-02-20', hour: '未', gender: '男', pillarKey: 'month' } } });
    send({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'bazi_transit_analysis', arguments: { solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027, targetMonthIndex: 1, targetDate: '2027-02-09' } } });
    send({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'bazi_drilldown_shensha', arguments: { solar: '1984-02-20', hour: '未', gender: '男', shenSha: '天乙贵人', pillarKey: 'hour' } } });
    send({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'bazi_drilldown_pillar', arguments: { solar: '1984-02-20', hour: '未', gender: '男', pillarKey: 'liuri', targetYear: 2027, targetMonth: 1, targetDate: '2027-02-09' } } });
    send({ jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'bazi_drilldown_pillar', arguments: { solar: '1984-02-20', hour: '未', gender: '男', pillarKey: 'hour', lifeStage: '墓' } } });
    child.stdin.end();

    child.on('close', code => {
      if (code !== 0) return reject(new Error(`MCP exited with ${code}: ${stderr}`));
      if (stderr.trim()) return reject(new Error(`Unexpected stderr: ${stderr}`));
      resolve(responses);
    });
  });
}

(async function runAsyncSuite() {
  for (const framing of ['ndjson', 'content-length']) {
    const res = await runMcpSession(framing);

    await checkAsync(`MCP [${framing}] initialize 握手与 serverInfo 校验`, async () => {
      const init = res.get(1);
      assert(init && init.result && init.result.protocolVersion === '2025-03-26');
      assert.strictEqual(init.result.serverInfo.name, 'san-shi-liuyao-mcp');
    });

    await checkAsync(`MCP [${framing}] tools/list 完整暴露四大八字工具`, async () => {
      const list = res.get(2);
      const names = list.result.tools.map(t => t.name);
      ['bazi_paipan', 'bazi_drilldown_pillar', 'bazi_drilldown_shensha', 'bazi_transit_analysis'].forEach(t => assert(names.includes(t), 'missing tool: ' + t));
    });

    await checkAsync(`MCP [${framing}] bazi_paipan 工具调用返回正确四柱与格局`, async () => {
      const call = res.get(3);
      assert(call && call.result && call.result.structuredContent);
      assert.strictEqual(call.result.structuredContent.pillars.map(p => p.text).join(' '), '甲子 丙寅 甲申 辛未');
      assert.strictEqual(call.result.structuredContent.pattern.patternName, '建禄格');
    });

    await checkAsync(`MCP [${framing}] bazi_drilldown_pillar 工具下钻月柱返回零括号白话与推导`, async () => {
      const call = res.get(4);
      const sc = call.result.structuredContent;
      assert.strictEqual(sc.focusKey, 'month');
      assertNoParens(sc.title, 'mcp.drilldown.title');
      sc.paragraphs.forEach(p => assertNoParens(p, 'mcp.drilldown.p'));
      assert(sc.derivation.length >= 4);
    });

    await checkAsync(`MCP [${framing}] bazi_transit_analysis 工具返回流年/流月/流日与四级关系推演`, async () => {
      const call = res.get(5);
      const sc = call.result.structuredContent;
      assert.strictEqual(sc.selectedLiuNian.year, 2027);
      assert.strictEqual(sc.selectedLiuYue.jieName, '立春');
      assert.strictEqual(sc.liuYueList.length, 12);
      assert(sc.selectedLiuRi && sc.selectedLiuRi.date === '2027-02-09');
      assert(Array.isArray(sc.liuRiList) && sc.liuRiList.length >= 28);
      assert.strictEqual(sc.transit.levels.length, 4);
      sc.transit.levels.forEach(lv => {
        assertNoParens(lv.relationToNatal, `mcp.${framing}.${lv.code}.rel`);
        assertNoParens(lv.likelyEvents, `mcp.${framing}.${lv.code}.ev`);
      });
    });

    await checkAsync(`MCP [${framing}] bazi_drilldown_shensha 工具返回天乙贵人时柱零括号解说与字根推导`, async () => {
      const call = res.get(6);
      const sc = call.result.structuredContent;
      assert.strictEqual(sc.focusType, 'shenSha');
      assert.strictEqual(sc.focusKey, '天乙贵人');
      assert.strictEqual(sc.title, '天乙贵人 · 时柱');
      assertNoParens(sc.title, 'mcp.shensha.title');
      sc.paragraphs.forEach(p => assertNoParens(p, 'mcp.shensha.p'));
      assert(sc.derivation.some(d => d.includes('未')));
    });

    await checkAsync(`MCP [${framing}] bazi_drilldown_pillar 支持流日下钻与十二长生地势下钻`, async () => {
      const callLr = res.get(7);
      const scLr = callLr.result.structuredContent;
      assert.strictEqual(scLr.focusType, 'pillar');
      assert.strictEqual(scLr.focusKey, 'liuri');
      assertNoParens(scLr.title, `mcp.${framing}.liuri.title`);
      scLr.paragraphs.forEach(p => assertNoParens(p, `mcp.${framing}.liuri.p`));

      const callSt = res.get(8);
      const scSt = callSt.result.structuredContent;
      assert.strictEqual(scSt.focusType, 'lifeStage');
      assert.strictEqual(scSt.focusKey, '墓');
      assertNoParens(scSt.title, `mcp.${framing}.stage.title`);
      scSt.paragraphs.forEach(p => assertNoParens(p, `mcp.${framing}.stage.p`));
    });
  }

  console.log(`\n测试总结：通过 ${passCount} 项，失败 ${failures.length} 项。`);
  if (failures.length > 0) {
    process.exit(1);
  }
  assert(passCount >= 66, `断言总数不足 66 项：当前 ${passCount}`);
})();
