#!/usr/bin/env node
/**
 * mcp-server/index.js — 零外部依赖标准 stdio JSON-RPC 2.0 MCP Server
 *
 * 提供七大东方术数离线精准排盘工具：
 * 1. liuren_paipan          — 大六壬排盘、九宗门三传、四课天地盘与神煞
 * 2. qimen_paipan           — 时家转盘奇门排局、九宫星门神仪与十干克应
 * 3. liuyao_paipan          — 六爻纳甲摇卦/装卦、世应六亲、飞伏神与旺衰诊断
 * 4. bazi_paipan            — 正统子平四柱八字排盘、子平十格、穷通120组调候、滴天髓喜忌与岁运
 * 5. bazi_drilldown_pillar  — 四柱八字指定柱位/十神/十二长生专项下钻拆解
 * 6. bazi_drilldown_shensha — 四柱八字 26 项传统神煞按落柱与喜忌点词精解
 * 7. bazi_transit_analysis  — 四柱八字 L1–L4 大运流年流月流日四级应期联动推演
 *
 * 协议兼容：
 * - MCP protocolVersion: 2025-03-26 / 2024-11-05
 * - 自动识别 NDJSON 按行分隔与 Content-Length 帧头两种 stdio 传输格式
 * - stdout 严格仅输出 JSON-RPC 报文，日志仅输出至 stderr
 */
'use strict';

const path = require('node:path');
const LiurenEngine = require(path.join(__dirname, '..', 'cli', 'liuren-paipan.js'));
const QimenLiuyaoEngine = require(path.join(__dirname, '..', 'cli', 'qimen-liuyao.js'));
const BaziEngine = require(path.join(__dirname, '..', 'cli', 'bazi-engine.js'));

if (process.stdout && typeof process.stdout.on === 'function') {
  process.stdout.on('error', (err) => {
    if (err && err.code === 'EPIPE') process.exit(0);
  });
}

const SERVER_INFO = {
  name: 'san-shi-liuyao-mcp',
  version: '2.0.0'
};

const SUPPORTED_PROTOCOL_VERSIONS = ['2025-03-26', '2024-11-05'];

// ============================================================================
// 1. MCP Tools Schema 定义（7 大零依赖术数工具）
// ============================================================================
function buildToolDefinitions() {
  const baziBaseBirthProps = {
    solar: {
      type: 'string',
      description: '公历出生日期 YYYY-MM-DD（1900–2100），如 1984-02-20'
    },
    hour: {
      type: 'string',
      description: '出生时间或时辰，支持 HH:MM、0-23、或 子~亥/早子/晚子，如 14:00 或 未'
    },
    gender: {
      type: 'string',
      enum: ['男', '女'],
      description: '命造性别：男 或 女'
    },
    useTrueSolar: {
      type: 'boolean',
      description: '可选：是否开启真太阳时（经度差 + 均时差）校正，默认 false'
    },
    longitude: {
      type: 'number',
      description: '可选：东经度数（默认 120.0），仅在 useTrueSolar 为 true 时生效'
    },
    lateZiMode: {
      type: 'string',
      enum: ['nextDay', 'sameDay'],
      description: '可选：晚子时 23:00–24:00 口径，nextDay（默认正统晚子入次日）| sameDay（夜子同日柱）'
    }
  };

  return [
    {
      name: 'liuren_paipan',
      description:
        '大六壬离线精准排盘：基于分钟级太阳黄经交中气换月将（支持交节/手动月将、活时覆盖、大全甲戊庚牛羊与清宫考订甲羊戊庚牛双派贵人、真太阳时校正与本命行年），完整输出四柱旬空、四课、九宗门发三传、天地盘十二天将、课格与关键神煞。',
      inputSchema: {
        type: 'object',
        properties: {
          solar: {
            type: 'string',
            description: '可选：公历日期 YYYY-MM-DD（省略则取当前北京时间）'
          },
          hour: {
            type: 'string',
            description: '可选：时间或时辰，支持 HH:mm（如 15:30）、0-23、或 子~亥/早子/晚子（省略则取当前时间）'
          },
          zhanShi: {
            type: 'string',
            description: '可选：活时占时地支（子~亥），仅覆盖加月将之占时而不改四柱'
          },
          yuejiangMode: {
            type: 'string',
            enum: ['zhongqi', 'jieqi', 'manual'],
            description: '可选：月将口径，zhongqi（默认正统交中气）| jieqi（交节换将）| manual（手动指定）'
          },
          yuejiang: {
            type: 'string',
            description: '可选：手动指定月将地支（子~亥，传入时自动启用 manual 模式）'
          },
          dayNight: {
            type: 'string',
            enum: ['auto', 'day', 'night'],
            description: '可选：昼夜贵人模式，auto（默认卯~申昼、酉~寅夜）| day | night'
          },
          guirenFormula: {
            type: 'string',
            enum: ['daquan', 'jiayang'],
            description: '可选：贵人口诀，daquan（默认《直指》/《大全》甲戊庚牛羊）| jiayang（《星历考原》甲羊戊庚牛）'
          },
          lateZiMode: {
            type: 'string',
            enum: ['nextDay', 'sameDay'],
            description: '可选：晚子时(23:00-24:00)日柱口径，默认 nextDay'
          },
          useTrueSolar: {
            type: 'boolean',
            description: '可选：是否开启真太阳时换算（默认 false）'
          },
          longitude: {
            type: 'number',
            description: '可选：东经度数（默认 120.0，用于真太阳时换算）'
          },
          birthYear: {
            type: 'integer',
            description: '可选：命主出生公历年份（计算本命与行年落宫）'
          },
          gender: {
            type: 'string',
            enum: ['男', '女'],
            description: '可选：命主性别（男一岁起丙寅顺行，女一岁起壬申逆行）'
          },
          question: {
            type: 'string',
            description: '可选：占问事项说明'
          }
        }
      }
    },
    {
      name: 'qimen_paipan',
      description:
        '时家转盘奇门遁甲离线排盘：支持拆补法（默认，精确至分钟的24节气交节）、置闰法与手动指定阴阳遁1~9局，支持寄坤二（默认）或寄艮八，输出九宫天地盘奇仪、九星、八门、八神、隐干、旬空驿马、击刑门迫入墓预警与十干克应精解。',
      inputSchema: {
        type: 'object',
        properties: {
          solar: {
            type: 'string',
            description: '可选：公历日期 YYYY-MM-DD（省略则取当前时间）'
          },
          hour: {
            type: 'string',
            description: '可选：时间或时辰，支持 HH:mm（如 15:30）、0-23 或 子~亥（省略则取当前时间）'
          },
          method: {
            type: 'string',
            enum: ['chaibu', 'zhirun', 'manual'],
            description: '可选：定局方式，chaibu（默认拆补法）| zhirun（置闰法）| manual（手动定局）'
          },
          manualDun: {
            type: 'string',
            enum: ['阳遁', '阴遁'],
            description: '可选：method=manual 时指定阳遁或阴遁'
          },
          manualJu: {
            type: 'integer',
            minimum: 1,
            maximum: 9,
            description: '可选：method=manual 时指定 1~9 局'
          },
          hostPalace: {
            type: 'integer',
            enum: [2, 8],
            description: '可选：中五宫寄宫位置，2（默认寄坤二）或 8（寄艮八）'
          },
          question: {
            type: 'string',
            description: '可选：占问事项说明'
          }
        }
      }
    },
    {
      name: 'liuyao_paipan',
      description:
        '六爻纳甲（文王金钱卦）离线排盘与诊断：支持手动传入六爻（6老阴/7少阳/8少阴/9老阳）、真实 1:3:3:1 铜钱概率摇卦（toss）、时间起卦（time）与报数起卦（number）；自动排京房八宫、世应、浑天甲子纳甲、变卦六亲、缺亲借本宫伏神、六神、月建旺衰、暗动日破、旬空与化进退墓绝。',
      inputSchema: {
        type: 'object',
        properties: {
          mode: {
            type: 'string',
            enum: ['manual', 'toss', 'time', 'number'],
            description: '起卦方式：manual（手动传 lines，默认）| toss（真实铜钱概率模拟摇卦）| time（时间起卦）| number（报数起卦）'
          },
          lines: {
            type: 'array',
            items: { type: 'integer', enum: [6, 7, 8, 9] },
            minItems: 6,
            maxItems: 6,
            description: 'mode=manual 时必填：6个爻值数组（初爻在前、上爻在后），6=老阴(变阳)、7=少阳、8=少阴、9=老阳(变阴)'
          },
          numbers: {
            type: 'array',
            items: { type: 'integer' },
            minItems: 2,
            maxItems: 3,
            description: 'mode=number 时必填：2~3 个正整数 [上卦数, 下卦数, 可选动爻数]'
          },
          solar: {
            type: 'string',
            description: '可选：起卦公历日期 YYYY-MM-DD（省略则取当前时间）'
          },
          hour: {
            type: 'string',
            description: '可选：起卦时间或时辰，支持 HH:mm、0-23 或 子~亥（省略则取当前时间）'
          },
          topic: {
            type: 'string',
            description: '可选：占测事项类别（如 自测、求财、事业、感情、健康、考试、出行、官司），用于提示用神'
          },
          question: {
            type: 'string',
            description: '可选：具体占问事项'
          }
        }
      }
    },
    {
      name: 'bazi_paipan',
      description:
        '正统子平经典四柱八字离线精准排盘：基于分钟级立春与十二节交节切换年月柱，完整输出四柱干支、十神、地支藏干、十二长生、纳音、旬空、干支合冲刑害、《子平真诠》月令格局与成败救应、《穷通宝鉴》120组调候核查、《滴天髓》强弱喜忌与实岁节气起运大运流年。',
      inputSchema: {
        type: 'object',
        required: ['solar'],
        properties: {
          ...baziBaseBirthProps,
          targetYear: {
            type: 'integer',
            description: '可选：默认聚焦推演的流年年份，如 2027'
          },
          targetMonth: {
            type: 'integer',
            minimum: 1,
            maximum: 12,
            description: '可选：默认聚焦推演的节气流月序号（1=寅月立春起至12=丑月小寒起）'
          },
          targetMonthIndex: {
            type: 'integer',
            minimum: 1,
            maximum: 12,
            description: '可选：targetMonth 别名，1=寅月立春起至12=丑月小寒起'
          },
          targetDate: {
            type: 'string',
            description: '可选：默认聚焦推演的流日公历日期 YYYY-MM-DD，如 2027-02-09'
          }
        }
      }
    },
    {
      name: 'bazi_drilldown_pillar',
      description:
        '针对四柱八字的指定柱位（year/month/day/hour/dayun/liunian/liuyue/liuri）、指定十神或十二长生进行子平经典专项下钻拆解，返回零括号白话解读与折叠推导来源。',
      inputSchema: {
        type: 'object',
        required: ['solar'],
        properties: {
          ...baziBaseBirthProps,
          pillarKey: {
            type: 'string',
            enum: ['year', 'month', 'day', 'hour', 'dayun', 'liunian', 'liuyue', 'liuri'],
            description: '可选：要下钻的柱位键名（默认 day）'
          },
          tenGod: {
            type: 'string',
            description: '可选：要下钻的十神名称（如 正官、七杀、食神、伤官、正印、偏印、正财、偏财、比肩、劫财）'
          },
          lifeStage: {
            type: 'string',
            description: '可选：要下钻的十二长生地势名称（如 长生、临官、帝旺、墓、绝）'
          },
          targetYear: {
            type: 'integer',
            description: '可选：当 pillarKey 为 dayun/liunian/liuyue/liuri 时指定流年年份'
          },
          targetMonth: {
            type: 'integer',
            minimum: 1,
            maximum: 12,
            description: '可选：当 pillarKey 为 liuyue/liuri 时指定节气流月（1–12）'
          },
          targetDate: {
            type: 'string',
            description: '可选：当 pillarKey 为 liuri 时指定流日公历日期 YYYY-MM-DD'
          }
        }
      }
    },
    {
      name: 'bazi_drilldown_shensha',
      description:
        '针对盘面出现的全量 26 项传统神煞（天乙贵人、太极贵人、天德贵人、月德贵人、德秀贵人、文昌贵人、福星贵人、国印贵人、天厨贵人、禄神、羊刃、驿马、华盖、咸池、将星、金舆、学堂、十恶大败、孤辰、寡宿、亡神、劫煞、空亡、伏吟、反吟、墓库）结合具体落柱（年/月/日/时/大运/流年/流月）与本盘喜忌输出零括号白话解说及古籍字根推导。',
      inputSchema: {
        type: 'object',
        required: ['solar', 'shenSha'],
        properties: {
          ...baziBaseBirthProps,
          shenSha: {
            type: 'string',
            description: '要查询解读的神煞名称，如 天乙贵人、驿马、十恶大败、亡神、空亡 等'
          },
          pillarKey: {
            type: 'string',
            enum: ['year', 'month', 'day', 'hour', 'dayun', 'liunian', 'liuyue', 'liuri'],
            description: '可选：指定该神煞所落柱位；省略时自动定位盘面首个命中柱位'
          },
          targetYear: {
            type: 'integer',
            description: '可选：推演目标流年年份'
          },
          targetMonth: {
            type: 'integer',
            minimum: 1,
            maximum: 12,
            description: '可选：推演目标节气流月序号（1–12）'
          },
          targetDate: {
            type: 'string',
            description: '可选：推演目标流日公历日期 YYYY-MM-DD'
          }
        }
      }
    },
    {
      name: 'bazi_transit_analysis',
      description:
        '正统子平四级岁运应期联动推演：输入出生信息与目标流年（可选大运序号、节气流月与具体流日日期），实时重算大运、流年、12节气流月与逐日流日与原局的关系及对应事件量级推演。',
      inputSchema: {
        type: 'object',
        required: ['solar'],
        properties: {
          ...baziBaseBirthProps,
          daYunIdx: {
            type: 'integer',
            minimum: 0,
            maximum: 9,
            description: '可选：指定第几步大运（0–9）；若省略则按 targetYear 自动匹配对应大运'
          },
          targetYear: {
            type: 'integer',
            description: '目标推演公历流年年份，如 2027'
          },
          targetMonth: {
            type: 'integer',
            minimum: 1,
            maximum: 12,
            description: '可选：目标推演的 12 节气流月序号（1=寅月立春起至12=丑月小寒起）'
          },
          targetMonthIndex: {
            type: 'integer',
            minimum: 1,
            maximum: 12,
            description: '可选：targetMonth 别名，目标推演节气流月序号（1–12）'
          },
          targetDate: {
            type: 'string',
            description: '可选：目标推演的流日公历日期 YYYY-MM-DD，如 2027-02-09'
          }
        }
      }
    }
  ];
}

// ============================================================================
// 2. 日期时间解析辅助
// ============================================================================
function resolveBeijingDateTime(solar, hourInput, parseHourFn) {
  const now = new Date();
  const bj = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
  let year = bj.getFullYear();
  let month = bj.getMonth() + 1;
  let day = bj.getDate();
  let hour = bj.getHours();
  let minute = bj.getMinutes();

  if (solar) {
    const m = String(solar).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) throw new Error(`无效公历日期 solar: "${solar}"，格式应为 YYYY-MM-DD`);
    year = parseInt(m[1], 10);
    month = parseInt(m[2], 10);
    day = parseInt(m[3], 10);
    if (hourInput === undefined || hourInput === null || hourInput === '') {
      hour = 12;
      minute = 0;
    }
  }

  if (hourInput !== undefined && hourInput !== null && hourInput !== '') {
    const parsed = parseHourFn(hourInput);
    hour = parsed.hour;
    minute = parsed.minute;
  }

  return { year, month, day, hour, minute };
}

// ============================================================================
// 3. 七大工具执行器
// ============================================================================
function runLiurenTool(args) {
  const dt = resolveBeijingDateTime(args.solar, args.hour, LiurenEngine.parseHourInput);
  const opts = {
    ...dt,
    useTrueSolar: Boolean(args.useTrueSolar),
    longitude: typeof args.longitude === 'number' ? args.longitude : 120.0,
    lateZiMode: args.lateZiMode === 'sameDay' ? 'sameDay' : 'nextDay',
    dayNight: ['day', 'night'].includes(args.dayNight) ? args.dayNight : 'auto',
    guirenFormula: args.guirenFormula === 'jiayang' ? 'jiayang' : 'daquan',
    yuejiangMode: ['zhongqi', 'jieqi', 'manual'].includes(args.yuejiangMode) ? args.yuejiangMode : 'zhongqi',
    question: args.question ? String(args.question).trim() : ''
  };

  if (args.zhanShi) {
    const bi = LiurenEngine.BRANCHES.indexOf(String(args.zhanShi).replace(/时$/, '').trim());
    if (bi < 0) throw new Error(`无效占时地支 zhanShi: "${args.zhanShi}"`);
    opts.zhanShi = bi;
  }

  if (args.yuejiang) {
    const yi = LiurenEngine.BRANCHES.indexOf(String(args.yuejiang).replace(/将$/, '').trim());
    if (yi < 0) throw new Error(`无效月将地支 yuejiang: "${args.yuejiang}"`);
    opts.yuejiangMode = 'manual';
    opts.manualYuejiang = yi;
  }

  if (args.birthYear != null) {
    opts.birthYear = parseInt(args.birthYear, 10);
    opts.gender = args.gender === '女' ? '女' : '男';
  }

  const chart = LiurenEngine.castChart(opts);
  const plainText = LiurenEngine.formatPlainText(chart);
  const data = { ...chart };
  delete data.heavenOn;
  delete data.earthUnder;

  return {
    text: plainText,
    structuredContent: {
      tool: 'liuren_paipan',
      summary: plainText,
      data
    }
  };
}

function runQimenTool(args) {
  const dt = resolveBeijingDateTime(args.solar, args.hour, QimenLiuyaoEngine.parseHourInput);
  const res = QimenLiuyaoEngine.castQimen({
    ...dt,
    method: ['chaibu', 'zhirun', 'manual'].includes(args.method) ? args.method : 'chaibu',
    manualDun: args.manualDun,
    manualJu: args.manualJu != null ? Number(args.manualJu) : undefined,
    hostPalace: args.hostPalace === 8 ? 8 : 2,
    question: args.question ? String(args.question).trim() : ''
  });
  const plainText = QimenLiuyaoEngine.formatQimenText(res);
  return {
    text: plainText,
    structuredContent: {
      tool: 'qimen_paipan',
      summary: plainText,
      data: res
    }
  };
}

function runLiuyaoTool(args) {
  const dt = resolveBeijingDateTime(args.solar, args.hour, QimenLiuyaoEngine.parseHourInput);
  const mode = args.mode || (Array.isArray(args.lines) ? 'manual' : Array.isArray(args.numbers) ? 'number' : 'toss');

  const opts = {
    ...dt,
    castMethod: mode,
    topic: args.topic ? String(args.topic).trim() : '自测',
    question: args.question ? String(args.question).trim() : ''
  };

  if (mode === 'manual') {
    if (!Array.isArray(args.lines) || args.lines.length !== 6) {
      throw new Error('mode=manual 时必须传入包含 6 个数字(6/7/8/9)的 lines 数组（初爻在前、上爻在后）');
    }
    opts.lines = args.lines.map(Number);
  } else if (mode === 'number') {
    if (!Array.isArray(args.numbers) || args.numbers.length < 2) {
      throw new Error('mode=number 时必须传入 2~3 个正整数的 numbers 数组');
    }
    opts.n1 = Number(args.numbers[0]);
    opts.n2 = Number(args.numbers[1]);
    if (args.numbers[2] != null) opts.n3 = Number(args.numbers[2]);
  }

  const res = QimenLiuyaoEngine.castLiuyao(opts);
  const plainText = QimenLiuyaoEngine.formatLiuyaoText(res);
  return {
    text: plainText,
    structuredContent: {
      tool: 'liuyao_paipan',
      summary: plainText,
      data: res
    }
  };
}

function runBaziPaipanTool(args) {
  const chart = BaziEngine.paipan(args);
  return {
    text: JSON.stringify(chart, null, 2),
    structuredContent: chart
  };
}

function runBaziDrilldownPillarTool(args) {
  const chart = BaziEngine.paipan(args);
  const result = args.lifeStage
    ? BaziEngine.drilldownLifeStage(chart, args.lifeStage, args.pillarKey)
    : (args.tenGod
      ? BaziEngine.drilldownTenGod(chart, args.tenGod)
      : BaziEngine.drilldownPillar(chart, args.pillarKey || 'day'));
  return {
    text: JSON.stringify(result, null, 2),
    structuredContent: result
  };
}

function runBaziDrilldownShenshaTool(args) {
  const chart = BaziEngine.paipan(args);
  const result = BaziEngine.drilldownShenSha(chart, args.shenSha, args.pillarKey);
  return {
    text: JSON.stringify(result, null, 2),
    structuredContent: result
  };
}

function runBaziTransitAnalysisTool(args) {
  let chart = BaziEngine.paipan(args);
  const dyIdx = Number.isInteger(args.daYunIdx) ? args.daYunIdx : chart.selectedDaYunIdx;
  const yr = Number.isInteger(args.targetYear) ? args.targetYear : chart.selectedLiuNian.year;
  const reqMonth = args.targetMonthIndex !== undefined ? args.targetMonthIndex : args.targetMonth;
  let moIdx = Number.isInteger(reqMonth) ? reqMonth - 1 : (chart.selectedLiuYue ? chart.selectedLiuYue.monthIndex - 1 : null);
  const targetDate = typeof args.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.targetDate.trim())
    ? args.targetDate.trim()
    : null;
  if (targetDate && moIdx === null) {
    const m = chart.liuYueList.findIndex((ly) => targetDate >= ly.startDate && targetDate < ly.endDate);
    if (m >= 0) moIdx = m;
  }
  chart = BaziEngine.switchTransit(chart, dyIdx, yr, moIdx, targetDate);
  const payload = {
    meta: chart.meta,
    luck: {
      direction: chart.luck.direction,
      startAgeText: chart.luck.startAgeText,
      startLuckDate: chart.luck.startLuckDate
    },
    selectedDaYun: chart.selectedDaYun,
    selectedLiuNian: chart.selectedLiuNian,
    selectedLiuYue: chart.selectedLiuYue,
    selectedLiuRi: chart.selectedLiuRi,
    liuYueList: chart.liuYueList,
    liuRiList: chart.liuRiList,
    transit: chart.transit
  };
  return {
    text: JSON.stringify(payload, null, 2),
    structuredContent: payload
  };
}

function executeTool(name, args) {
  const a = args || {};
  if (name === 'liuren_paipan') return runLiurenTool(a);
  if (name === 'qimen_paipan') return runQimenTool(a);
  if (name === 'liuyao_paipan') return runLiuyaoTool(a);
  if (name === 'bazi_paipan') return runBaziPaipanTool(a);
  if (name === 'bazi_drilldown_pillar') return runBaziDrilldownPillarTool(a);
  if (name === 'bazi_drilldown_shensha') return runBaziDrilldownShenshaTool(a);
  if (name === 'bazi_transit_analysis') return runBaziTransitAnalysisTool(a);
  throw new Error(`未知工具: ${name}`);
}

// ============================================================================
// 4. JSON-RPC 2.0 stdio 双帧格式传输层（NDJSON + Content-Length）
// ============================================================================
let responseFraming = 'ndjson';

function writeMessage(obj) {
  const payload = JSON.stringify(obj);
  if (responseFraming === 'content-length') {
    const byteLen = Buffer.byteLength(payload, 'utf8');
    process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${payload}`);
  } else {
    process.stdout.write(`${payload}\n`);
  }
}

function sendResult(id, result) {
  writeMessage({ jsonrpc: '2.0', id, result });
}

function sendError(id, code, message, data) {
  const errObj = { code, message };
  if (data !== undefined) errObj.data = data;
  writeMessage({ jsonrpc: '2.0', id, error: errObj });
}

function handleJsonRpcMessage(msg) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') {
    if (msg && msg.id !== undefined) sendError(msg.id, -32600, 'Invalid Request');
    return;
  }

  const { id, method, params } = msg;
  const isNotification = id === undefined || id === null;

  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    return;
  }

  if (method === 'initialize') {
    const clientVer = params && params.protocolVersion ? String(params.protocolVersion) : '2024-11-05';
    const negotiated = SUPPORTED_PROTOCOL_VERSIONS.includes(clientVer) ? clientVer : '2024-11-05';
    sendResult(id, {
      protocolVersion: negotiated,
      capabilities: { tools: { listChanged: false } },
      serverInfo: SERVER_INFO
    });
    return;
  }

  if (method === 'ping') {
    if (!isNotification) sendResult(id, {});
    return;
  }

  if (method === 'tools/list') {
    sendResult(id, { tools: buildToolDefinitions() });
    return;
  }

  if (method === 'resources/list') {
    sendResult(id, { resources: [] });
    return;
  }

  if (method === 'prompts/list') {
    sendResult(id, { prompts: [] });
    return;
  }

  if (method === 'tools/call') {
    const toolName = params && params.name;
    const toolArgs = (params && params.arguments) || {};
    if (!toolName || typeof toolName !== 'string') {
      sendError(id, -32602, 'Missing tool name');
      return;
    }
    try {
      const output = executeTool(toolName, toolArgs);
      sendResult(id, {
        content: [
          {
            type: 'text',
            text: output.text
          }
        ],
        structuredContent: output.structuredContent,
        isError: false
      });
    } catch (err) {
      sendResult(id, {
        content: [
          {
            type: 'text',
            text: `执行失败: ${err && err.message ? err.message : String(err)}`
          }
        ],
        isError: true
      });
    }
    return;
  }

  if (!isNotification) {
    sendError(id, -32601, `Method not found: ${method}`);
  }
}

let rawBuffer = Buffer.alloc(0);

function drainBuffer() {
  while (rawBuffer.length > 0) {
    let leadingTrim = 0;
    while (
      leadingTrim < rawBuffer.length &&
      (rawBuffer[leadingTrim] === 0x0d ||
        rawBuffer[leadingTrim] === 0x0a ||
        rawBuffer[leadingTrim] === 0x20 ||
        rawBuffer[leadingTrim] === 0x09)
    ) {
      leadingTrim++;
    }
    if (leadingTrim > 0) {
      rawBuffer = rawBuffer.subarray(leadingTrim);
      if (rawBuffer.length === 0) break;
    }

    const headPreview = rawBuffer.subarray(0, Math.min(rawBuffer.length, 32)).toString('ascii');
    if (/^content-length:/i.test(headPreview)) {
      const sepCrlf = rawBuffer.indexOf('\r\n\r\n');
      const sepLf = rawBuffer.indexOf('\n\n');
      let sepIdx = -1;
      let sepLen = 0;
      if (sepCrlf !== -1 && (sepLf === -1 || sepCrlf < sepLf)) {
        sepIdx = sepCrlf;
        sepLen = 4;
      } else if (sepLf !== -1) {
        sepIdx = sepLf;
        sepLen = 2;
      }
      if (sepIdx === -1) break;

      const headerText = rawBuffer.subarray(0, sepIdx).toString('ascii');
      const m = headerText.match(/content-length:\s*(\d+)/i);
      if (!m) {
        rawBuffer = rawBuffer.subarray(sepIdx + sepLen);
        continue;
      }
      const contentLen = parseInt(m[1], 10);
      const bodyStart = sepIdx + sepLen;
      if (rawBuffer.length < bodyStart + contentLen) break;

      responseFraming = 'content-length';
      const bodyStr = rawBuffer.subarray(bodyStart, bodyStart + contentLen).toString('utf8');
      rawBuffer = rawBuffer.subarray(bodyStart + contentLen);
      try {
        handleJsonRpcMessage(JSON.parse(bodyStr));
      } catch (err) {
        sendError(null, -32700, `Parse error: ${err.message}`);
      }
      continue;
    }

    const nlIdx = rawBuffer.indexOf(0x0a);
    if (nlIdx === -1) break;
    const lineStr = rawBuffer.subarray(0, nlIdx).toString('utf8').trim();
    rawBuffer = rawBuffer.subarray(nlIdx + 1);
    if (!lineStr) continue;
    responseFraming = 'ndjson';
    try {
      handleJsonRpcMessage(JSON.parse(lineStr));
    } catch (err) {
      sendError(null, -32700, `Parse error: ${err.message}`);
    }
  }
}

process.stdin.on('data', (chunk) => {
  const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
  rawBuffer = Buffer.concat([rawBuffer, buf]);
  drainBuffer();
});

process.stdin.on('end', () => {
  const rest = rawBuffer.toString('utf8').trim();
  if (rest && rest.startsWith('{')) {
    try {
      handleJsonRpcMessage(JSON.parse(rest));
    } catch (_) {
      // ignore incomplete trailing payload
    }
  }
});

process.stdin.resume();
