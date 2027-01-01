#!/usr/bin/env node
/**
 * bazi-cli.js — 正统子平经典四柱八字命令行排盘工具
 *
 * 用法示例：
 *   node bazi-cli.js --solar 1984-02-20 --hour 14:00 --gender 男 --year 2027
 *   node bazi-cli.js --solar 1984-01-11 --hour 寅 --gender 女 --year 2027 --month 3 --json
 *   node bazi-cli.js --solar 1990-05-18 --hour 23:30 --gender 男 --late-zi sameDay --true-solar --lon 113.26
 */
'use strict';

if (process.stdout && typeof process.stdout.on === 'function') {
  process.stdout.on('error', (err) => {
    if (err && err.code === 'EPIPE') process.exit(0);
  });
}

const BaziEngine = require('./bazi-engine.js');

function printHelp() {
  console.log(`四柱八字（正统子平经典）CLI 工具

用法:
  node bazi-cli.js --solar YYYY-MM-DD --hour <HH:MM|0-23|子~亥|早子|晚子> --gender <男|女> [选项]

选项:
  --solar YYYY-MM-DD       公历出生日期（1900–2100）
  --hour <时间或时辰>       出生时间或时辰，默认 10:00
  --gender <男|女>          命造性别，默认 男
  --year YYYY              推算流年年份，默认当年
  --month 1-12             推算指定节气流月（1=寅月立春起，12=丑月小寒起）
  --true-solar             开启真太阳时经度与均时差校正
  --lon <经度>              东经度数，默认 120.0
  --late-zi <nextDay|sameDay>  晚子时口径：nextDay 晚子入次日（默认），sameDay 夜子同日柱
  --json                   输出完整结构化 JSON
  --help                   显示本帮助`);
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--true-solar') {
      opts.useTrueSolar = true;
    } else if (arg === '--solar') {
      opts.solar = argv[++i];
    } else if (arg === '--hour') {
      opts.hour = argv[++i];
    } else if (arg === '--gender') {
      opts.gender = argv[++i];
    } else if (arg === '--year') {
      opts.targetYear = Number(argv[++i]);
    } else if (arg === '--month') {
      opts.targetMonth = Number(argv[++i]);
    } else if (arg === '--lon') {
      opts.longitude = Number(argv[++i]);
    } else if (arg === '--late-zi') {
      opts.lateZiMode = argv[++i];
    }
  }
  return opts;
}

function formatSummary(chart) {
  const lines = [];
  lines.push('============================================================');
  lines.push(`正统子平四柱八字 · ${chart.meta.gender}造 | 公历 ${chart.meta.solarInput} | 农历 ${chart.meta.lunarLabel}`);
  if (chart.meta.useTrueSolar) {
    lines.push(`真太阳时校正：东经 ${chart.meta.longitude}°（偏移 ${chart.meta.trueSolarOffset.totalMin} 分钟）-> ${chart.meta.effectiveSolar}`);
  }
  lines.push(`当前节气：${chart.meta.curJie.name}（${chart.meta.curJie.time}） | 日空：${chart.meta.dayXunKong} | 年空：${chart.meta.yearXunKong}`);
  lines.push('------------------------------------------------------------');
  lines.push('柱位   | 天干十神 | 干支 | 藏干与副星                 | 日主长生 | 纳音');
  for (const p of chart.pillars) {
    const hiddenStr = p.hiddenStems.map(h => `${h.gan}${h.tenGod}`).join(' ');
    lines.push(
      `${p.title} | ${p.tenGod.padEnd(4, '　')} | ${p.text} | ${hiddenStr.padEnd(16, '　')} | ${p.dayLifeStage.padEnd(4, '　')} | ${p.naYin}`
    );
  }
  lines.push('------------------------------------------------------------');
  lines.push(`总定调：${chart.overallSummary.headline}`);
  lines.push(`白话总论：${chart.overallSummary.plainText}`);
  lines.push(`《子平真诠》格局：${chart.pattern.patternName}（${chart.pattern.statusLabel}）`);
  lines.push(`《穷通宝鉴》调候：${chart.qiongtong.dayGan}生${chart.qiongtong.monthZhi}月（${chart.qiongtong.climate}），先急用神：${chart.qiongtong.priority.join('、')}`);
  lines.push(`《滴天髓》喜忌：日主${chart.strengthInfo.levelLabel} | 喜用：${chart.favorableInfo.favorable.join('、')} | 忌避：${chart.favorableInfo.unfavorable.join('、')}`);
  lines.push(`起运与大运：${chart.luck.direction}，${chart.luck.startAgeText}（约 ${chart.luck.startLuckDate} 交运）`);
  lines.push(`大运序列：${chart.luck.daYunList.map(d => `${d.text}(${d.startYear})`).join(' -> ')}`);
  lines.push(`当前岁运：${chart.transit.headline}`);
  lines.push('============================================================');
  return lines.join('\n');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    process.exit(0);
  }
  try {
    const chart = BaziEngine.paipan(opts);
    if (opts.json) {
      process.stdout.write(JSON.stringify(chart, null, 2) + '\n');
    } else {
      process.stdout.write(formatSummary(chart) + '\n');
    }
  } catch (err) {
    process.stderr.write(`错误：${err.message}\n`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { parseArgs, formatSummary };
