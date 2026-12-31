<div align="center">

![东方术数开源工作台 · 大六壬 · 时家奇门 · 六爻纳甲](./assets/hero-banner.jpg)

# 东方三式与六爻极简排盘工作台 (`san-shi-liuyao`)

**大六壬 · 时家奇门遁甲 · 六爻纳甲 · 离线单文件 PWA · 同构 CLI · 零依赖 MCP Server**

[![在线直开体验](https://img.shields.io/badge/在线直开体验-GitHub_Pages-2563EB?style=for-the-badge)](https://kevennod9511.github.io/san-shi-liuyao/)
[![30秒全景演示短片](https://img.shields.io/badge/30秒全景演示短片-MP4_1080P-C81E3A?style=for-the-badge)](https://github.com/kevennod9511/ziwei-12base-trainer/releases/tag/v2.0.0)
[![姊妹仓：紫微纯净排盘与盲练](https://img.shields.io/badge/姊妹仓-紫微斗数_·_盲练沙盘-7C3AED?style=for-the-badge)](https://github.com/kevennod9511/ziwei-12base-trainer)
[![MIT License](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge)](./LICENSE)

</div>

---

## 📱 界面实拍画廊 / Live Preview

![大六壬 · 时家奇门 · 六爻纳甲 实机三联展示](./assets/sanshi-mobile-showcase.jpg)

> **30 秒四术数全景演示短片（紫微 · 奇门 · 大六壬 · 六爻）**：点击前往 [Release v2.0.0 观看 / 下载 MP4](https://github.com/kevennod9511/ziwei-12base-trainer/releases/tag/v2.0.0)

---

## ✨ 核心亮点 / Highlights

- **100% 离线与零依赖（Zero Dependencies）**：所有网页为单文件纯 HTML（无外部 CDN、无追踪脚本），Node.js CLI 与 MCP Server 不依赖任何第三方 npm 包，原生 `node >= 18` 开箱即跑。
- **Web × CLI × MCP 三端内核同构（100% Isomorphic）**：网页端、命令行与 AI MCP 工具共享同一套天文节气与术数排盘引擎，结果完全一致。
- **专业级算法口径（Traditional Precision）**：
  - **大六壬（Da Liuren）**：分钟级太阳真黄经交中气换月将（支持交节/手动切换）、活时覆盖、完整九宗门发三传（含涉害深浅孟仲季见机察微复等）、双派昼夜贵人（`甲戊庚牛羊` / `甲羊戊庚牛`）、真太阳时与本命行年。
  - **奇门遁甲（Qimen Dunjia）**：时家转盘奇门，拆补法 / 置闰法 / 手动定局三法切换、寄坤二/寄艮八、81 组十干克应精解、自动标示空亡/驿马/击刑/门迫/入墓/五不遇时。
  - **六爻纳甲（Liuyao Najia）**：手动录铜钱、真实 `1:3:3:1` 二项分布铜钱摇卦、时间/报数起卦；京房八宫、浑天甲子纳甲、变卦六亲随本宫、缺亲自动借本宫首卦取伏神、月建旺衰、暗动/日破、旬空与化进退墓绝诊断。
- **开箱即用 GitHub Pages 部署**：仓库内置 `.github/workflows/pages.yml`，推送至 `main` 分支即可自动上线在线纯静态排盘页。

---

## 🌐 在线体验 / Live Demo (GitHub Pages PWA)

> 手机端打开下方网址后，点击浏览器「分享 → 添加到主屏幕」即可像原生 App 一样全屏运行，四门工具一键秒切：
>
> - 总门户：`https://kevennod9511.github.io/san-shi-liuyao/`
> - 大六壬：`https://kevennod9511.github.io/san-shi-liuyao/liuren.html`
> - 奇门遁甲：`https://kevennod9511.github.io/san-shi-liuyao/qimen-liuyao.html#qimen`
> - 六爻纳甲：`https://kevennod9511.github.io/san-shi-liuyao/qimen-liuyao.html#liuyao`
> - 紫微斗数（姊妹仓联动）：`https://kevennod9511.github.io/ziwei-12base-trainer/`

---

## 💻 CLI 命令行用法 / CLI Usage

```bash
# 1. 大六壬：正时起课 / 指定公历时间 + 活时 / JSON 输出
node ./cli/liuren-paipan.js --now --question "项目合作推进"
node ./cli/liuren-paipan.js --solar 2026-12-31 --hour 15:30 --guiren daquan --json

# 2. 奇门遁甲：拆补法正时起局 / 置闰法 / 手动选局
node ./cli/qimen-liuyao.js qimen --now --question "业务谈判走势"
node ./cli/qimen-liuyao.js qimen --solar 2026-12-31 --hour 15:30 --method zhirun --json

# 3. 六爻纳甲：手动录六爻（6老阴 7少阳 8少阴 9老阳，初爻在前上爻在后）/ 模拟铜钱摇卦 / 报数起卦
node ./cli/qimen-liuyao.js liuyao --lines 7,8,9,6,7,8 --solar 2026-12-31 --hour 15:30 --topic 求财
node ./cli/qimen-liuyao.js liuyao --toss --question "近期出行顺畅度"
node ./cli/qimen-liuyao.js liuyao --numbers 5,8 --question "报数占测" --json
```

---

## 🤖 MCP Server 接入指南 / AI MCP Integration

内置零外部依赖的标准 stdio JSON-RPC 2.0 MCP Server（`mcp-server/index.js`），支持 **Claude Desktop、Cursor、Antigravity** 等全部标准 MCP 客户端，暴露三大工具：

| Tool Name | 功能说明 |
| :--- | :--- |
| `liuren_paipan` | 大六壬排盘（四课、九宗门三传、天地盘、十二天将与神煞） |
| `qimen_paipan` | 时家转盘奇门排局（拆补/置闰/手动、九宫星门神仪与十干克应） |
| `liuyao_paipan` | 六爻纳甲装卦/摇卦（手动/真概率摇钱/时间/报数、飞伏神与旺衰诊断） |

### Claude Desktop / Cursor / Antigravity 配置示例

将以下配置加入对应客户端的 `mcpServers` 配置中（将 `/abs/path/to/san-shi-liuyao-workbench` 替换为你的本地绝对路径）：

```json
{
  "mcpServers": {
    "san-shi-liuyao": {
      "command": "node",
      "args": [
        "/abs/path/to/san-shi-liuyao-workbench/mcp-server/index.js"
      ]
    }
  }
}
```

### 运行内置 MCP 自动化握手测试

```bash
npm run test:mcp
```

---

## 📁 仓库结构 / Project Structure

```text
san-shi-liuyao-workbench/
├── .github/workflows/pages.yml   # GitHub Pages 自动部署工作流
├── assets/                       # README 轻量化实机展示图
├── docs/
│   ├── index.html                # 纯静态三合一门户导航页
│   ├── liuren.html               # 大六壬极简排盘工作台（带静态快切胶囊）
│   └── qimen-liuyao.html         # 奇门遁甲 + 六爻纳甲双模工作台（带静态快切胶囊）
├── cli/
│   ├── liuren-paipan.js          # 大六壬离线同构引擎 CLI
│   └── qimen-liuyao.js           # 奇门遁甲 + 六爻纳甲离线同构引擎 CLI
├── mcp-server/
│   ├── index.js                  # 零依赖标准 stdio JSON-RPC 2.0 MCP Server
│   └── package.json
├── scripts/
│   └── test-mcp.js               # JSON-RPC 2.0 双帧格式（NDJSON + Content-Length）自动验收测试
├── package.json
├── LICENSE                       # MIT
└── README.md
```

---

## 📜 开源协议 / License

[MIT License](./LICENSE)
