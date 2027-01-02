<div align="center">

![东方术数开源工作台 · 四柱八字 · 大六壬 · 时家奇门 · 六爻纳甲](./assets/hero-banner.jpg)

# 东方五门术数极简排盘工作台 (`san-shi-liuyao`)

**四柱八字（正统子平） · 大六壬 · 时家奇门遁甲 · 六爻纳甲 · 离线单文件 PWA · 同构 CLI · 零依赖 7 工具 MCP Server**

[![在线直开总门户](https://img.shields.io/badge/在线直开总门户-GitHub_Pages-2563EB?style=for-the-badge)](https://kevennod9511.github.io/san-shi-liuyao/)
[![四柱八字在线直开](https://img.shields.io/badge/四柱八字在线直开-正统子平经典-1B7F4B?style=for-the-badge)](https://kevennod9511.github.io/san-shi-liuyao/bazi.html)
[![30秒全景演示短片](https://img.shields.io/badge/30秒全景演示短片-MP4_1080P-C81E3A?style=for-the-badge)](https://github.com/kevennod9511/ziwei-12base-trainer/releases/tag/v2.0.0)
[![姊妹仓：紫微纯净排盘与盲练](https://img.shields.io/badge/姊妹仓-紫微斗数_·_盲练沙盘-7C3AED?style=for-the-badge)](https://github.com/kevennod9511/ziwei-12base-trainer)
[![MIT License](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge)](./LICENSE)

</div>

---

## 📱 界面实拍画廊 / Live Preview

### 四柱八字（正统子平）· 手机竖屏三联画廊

![四柱八字正统子平手机三联展示](./assets/bazi-mobile-showcase.jpg)

### 四柱八字（正统子平）· 桌面宽屏左盘右解双栏

![四柱八字桌面宽屏左盘右解实拍](./assets/bazi-desktop.jpg)

### 大六壬 · 时家奇门 · 六爻纳甲 实机三联展示

![大六壬 · 时家奇门 · 六爻纳甲 实机三联展示](./assets/sanshi-mobile-showcase.jpg)

> **30 秒全景演示短片（紫微 · 奇门 · 大六壬 · 六爻）**：点击前往 [Release v2.0.0 观看 / 下载 MP4](https://github.com/kevennod9511/ziwei-12base-trainer/releases/tag/v2.0.0)

---

## ✨ 核心亮点 / Highlights

- **100% 离线与零依赖（Zero Dependencies）**：所有网页（含 `docs/bazi.html`）均为单文件纯 HTML（无外部 CDN、无追踪脚本，下载即可离线双击运行）；Node.js CLI 与 MCP Server 不依赖任何第三方 npm 包，原生 `node >= 18` 开箱即跑。
- **五门顶栏胶囊一键互跳**：`紫微` · `八字` · `六壬` · `奇门` · `六爻` 全端顶栏配齐统一风格快切胶囊（手机 `390px` 单行不溢出），实现「北紫微 · 南子平 · 三式六爻」五门直连。
- **本地案主档案库（客观事实档 vs 推演单盲排复盘 · 与紫微仓同源共享 · JSON 导入导出）**：
  - `docs/bazi.html` 内置纯浏览器本地案主档案滑出抽屉（零上传，自动无损迁移旧书签），支持搜索、关系分类筛选与纯客观背景事实档维护；
  - 载入案主排盘时严格贯彻「盲排分家」：盘面仅展示可折叠的「案主客观背景」，默认屏蔽历史推演单防先入为主，随时支持 `+ 记本次推演单`（`[八字]`）与按需展开 `历史推演对账`；
  - 与姊妹仓「紫微斗数」在 GitHub Pages 同源下共享 `EASTERN_CASES_ARCHIVE_V1`，在紫微端建好的案主（含农历自动转公历坐标）切到八字页即可秒调排盘，同一份档案下同览 `[八字]` 与 `[紫微]` 历次推演记录，并支持一键导出 / 导入 JSON 智能合并备份。
- **一键「复制问盘」高水准提示词**：全部五门看盘页均内置纯离线「复制问盘」按钮，支持一键复制已核准的完整结构化排盘账本与正统算理提问导语，直接喂给任意 AI 深度问盘（无需 AI 自行重排出错）。
- **Web × CLI × MCP 三端内核同构（100% Isomorphic）**：网页端、命令行与 AI MCP 工具共享同一套天文节气与术数排盘引擎，结果 100% 一致。
- **专业级算法口径（Traditional Precision）**：
  - **四柱八字（Orthodox Ziping Bazi）**：
    - 1900–2100 分钟级立春与十二节精确交节换年月柱、支持真太阳时经度均时差校正与早/晚子时双口径；
    - 天机式 8 列专业命盘（左 `流日｜流月｜流年｜大运` 竖线分隔右四柱 + 一排 10 列大运流年轨 + 节气流日日历）与日主五行动态主题色联动；
    - **《子平真诠》月令十格定格原由与成败救应** + **《穷通宝鉴》10 日干 × 12 月令 = 120 组寒暖调候全库核查** + **《滴天髓》天干根气账本与五行旺相休囚死分布**；
    - **四宫六亲全景画像**、**全量 26 项传统神煞点词即解**（含喜忌联动与古籍字根推导）、以及 **L1–L4 大运 / 流年 / 节气流月 / 逐日流日四级应期与事件量级推演**；
    - **本地案主档案库**：顶栏一键打开「档案」抽屉，客观事实档与推演单盲排隔离，与姊妹仓紫微斗数同源共享案主及 `[紫微]` / `[八字]` 历次复盘单，支持离线 JSON 导入导出。
  - **大六壬（Da Liuren）**：分钟级太阳真黄经交中气换月将（支持交节/手动切换）、活时覆盖、完整九宗门发三传（含涉害深浅孟仲季见机察微复等）、双派昼夜贵人（`甲戊庚牛羊` / `甲羊戊庚牛`）、真太阳时与本命行年。
  - **奇门遁甲（Qimen Dunjia）**：时家转盘奇门，拆补法 / 置闰法 / 手动定局三法切换、寄坤二/寄艮八、81 组十干克应精解、自动标示空亡/驿马/击刑/门迫/入墓/五不遇时。
  - **六爻纳甲（Liuyao Najia）**：手动录铜钱、真实 `1:3:3:1` 二项分布铜钱摇卦、时间/报数起卦；京房八宫、浑天甲子纳甲、变卦六亲随本宫、缺亲自动借本宫首卦取伏神、月建旺衰、暗动/日破、旬空与化进退墓绝诊断。
- **开箱即用 GitHub Pages 部署**：仓库内置 `.github/workflows/pages.yml`，推送至 `main` 分支即可自动上线在线纯静态排盘页。

---

## 🌐 在线体验 / Live Demo (GitHub Pages PWA)

> 手机端打开下方网址后，点击浏览器「分享 → 添加到主屏幕」即可像原生 App 一样全屏运行，五门工具顶栏一键秒切：
>
> - 五门总门户：`https://kevennod9511.github.io/san-shi-liuyao/`
> - **四柱八字（正统子平）**：`https://kevennod9511.github.io/san-shi-liuyao/bazi.html`
> - 大六壬：`https://kevennod9511.github.io/san-shi-liuyao/liuren.html`
> - 奇门遁甲：`https://kevennod9511.github.io/san-shi-liuyao/qimen-liuyao.html#qimen`
> - 六爻纳甲：`https://kevennod9511.github.io/san-shi-liuyao/qimen-liuyao.html#liuyao`
> - 紫微斗数（北紫微姊妹仓联动）：`https://kevennod9511.github.io/ziwei-12base-trainer/`

---

## 💻 CLI 命令行用法 / CLI Usage

```bash
# 1. 四柱八字（正统子平）：公历生辰排盘 / 指定流年流月 / 真太阳时 / JSON 输出
node ./cli/bazi-cli.js --solar 1984-02-20 --hour 14:00 --gender 男 --year 2027
node ./cli/bazi-cli.js --solar 1984-02-20 --hour 14:00 --gender 男 --year 2027 --month 1 --json
node ./cli/bazi-cli.js --solar 1990-05-18 --hour 23:30 --gender 男 --late-zi sameDay --true-solar --lon 113.26

# 2. 大六壬：正时起课 / 指定公历时间 + 活时 / JSON 输出
node ./cli/liuren-paipan.js --now --question "项目合作推进"
node ./cli/liuren-paipan.js --solar 2026-12-31 --hour 15:30 --guiren daquan --json

# 3. 奇门遁甲：拆补法正时起局 / 置闰法 / 手动选局
node ./cli/qimen-liuyao.js qimen --now --question "业务谈判走势"
node ./cli/qimen-liuyao.js qimen --solar 2026-12-31 --hour 15:30 --method zhirun --json

# 4. 六爻纳甲：手动录六爻（6老阴 7少阳 8少阴 9老阳，初爻在前上爻在后）/ 模拟铜钱摇卦 / 报数起卦
node ./cli/qimen-liuyao.js liuyao --lines 7,8,9,6,7,8 --solar 2026-12-31 --hour 15:30 --topic 求财
node ./cli/qimen-liuyao.js liuyao --toss --question "近期出行顺畅度"
node ./cli/qimen-liuyao.js liuyao --numbers 5,8 --question "报数占测" --json
```

---

## 🤖 MCP Server 接入指南 / AI MCP Integration

内置零外部依赖的标准 stdio JSON-RPC 2.0 MCP Server（`mcp-server/index.js`，同时兼容 NDJSON 与 `Content-Length` 双帧协议），支持 **Claude Desktop、Cursor、Antigravity** 等全部标准 MCP 客户端，统一暴露 **7 大零依赖术数工具**：

| Tool Name | 所属门类 | 功能说明 |
| :--- | :--- | :--- |
| `bazi_paipan` | 四柱八字 | 完整四柱排盘、子平十格成败、穷通 120 组调候、滴天髓喜忌、根气五行账本与四级岁运 |
| `bazi_drilldown_pillar` | 四柱八字 | 针对年/月/日/时/大运/流年/流月/流日任一柱位、十神或十二长生专项下钻拆解 |
| `bazi_drilldown_shensha` | 四柱八字 | 针对 26 项传统神煞结合落柱与喜忌输出零括号白话精解及古籍字根推导 |
| `bazi_transit_analysis` | 四柱八字 | L1–L4 大运 / 流年 / 12 节气流月 / 逐日流日动态合冲刑害与事件量级联动推演 |
| `liuren_paipan` | 大六壬 | 大六壬排盘（四课、九宗门三传、天地盘、十二天将与神煞） |
| `qimen_paipan` | 奇门遁甲 | 时家转盘奇门排局（拆补/置闰/手动、九宫星门神仪与十干克应） |
| `liuyao_paipan` | 六爻纳甲 | 六爻纳甲装卦/摇卦（手动/真概率摇钱/时间/报数、飞伏神与旺衰诊断） |

### Claude Desktop / Cursor / Antigravity 配置示例

将以下配置加入对应客户端的 `mcpServers` 配置中（将 `/abs/path/to/san-shi-liuyao` 替换为你的本地绝对路径）：

```json
{
  "mcpServers": {
    "san-shi-liuyao": {
      "command": "node",
      "args": [
        "/abs/path/to/san-shi-liuyao/mcp-server/index.js"
      ]
    }
  }
}
```

### 运行内置自动化测试（67 项八字断言 + 7 工具 MCP 双帧握手）

```bash
npm run test:bazi
npm run test:mcp
```

---

## 📁 仓库结构 / Project Structure

```text
san-shi-liuyao/
├── .github/workflows/pages.yml   # GitHub Pages 自动部署工作流
├── assets/                       # README 轻量化实机展示图（含四柱八字手机三联与桌面双栏）
├── docs/
│   ├── index.html                # 纯静态东方五门术数总门户导航页
│   ├── bazi.html                 # 正统子平四柱八字零依赖单文件工作台（含五门顶栏快切）
│   ├── liuren.html               # 大六壬极简排盘工作台（含五门顶栏快切）
│   └── qimen-liuyao.html         # 奇门遁甲 + 六爻纳甲双模工作台（含五门顶栏快切）
├── cli/
│   ├── bazi-engine.js            # 正统子平四柱八字同构排盘引擎
│   ├── bazi-cli.js               # 四柱八字离线 CLI 工具
│   ├── liuren-paipan.js          # 大六壬离线同构引擎 CLI
│   └── qimen-liuyao.js           # 奇门遁甲 + 六爻纳甲离线同构引擎 CLI
├── mcp-server/
│   ├── index.js                  # 零依赖标准 stdio JSON-RPC 2.0 MCP Server（7 大工具）
│   └── package.json
├── scripts/
│   ├── test-bazi.js              # 四柱八字 67 项黄金断言自动化测试套件
│   └── test-mcp.js               # JSON-RPC 2.0 双帧格式（NDJSON + Content-Length）7 工具验收测试
├── package.json
├── LICENSE                       # MIT
└── README.md
```

---

## 📜 开源协议 / License

[MIT License](./LICENSE)
