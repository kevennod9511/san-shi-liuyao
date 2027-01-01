#!/usr/bin/env node
/**
 * scripts/test-mcp.js — 零依赖 MCP Server 自动化 JSON-RPC 2.0 握手与七大工具实测脚本
 * 覆盖：liuren_paipan, qimen_paipan, liuyao_paipan, bazi_paipan, bazi_drilldown_pillar, bazi_drilldown_shensha, bazi_transit_analysis
 */
'use strict';

const assert = require('node:assert');
const path = require('node:path');
const { spawn } = require('node:child_process');

const SERVER_PATH = path.join(__dirname, '..', 'mcp-server', 'index.js');

function runSession(framing) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER_PATH], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let stderr = '';
    child.stderr.on('data', (d) => { stderr += d.toString('utf8'); });

    const responses = new Map();
    let buf = Buffer.alloc(0);

    function parseIncoming() {
      while (buf.length > 0) {
        if (framing === 'content-length') {
          const sep = buf.indexOf('\r\n\r\n');
          if (sep === -1) break;
          const head = buf.subarray(0, sep).toString('ascii');
          const m = head.match(/Content-Length:\s*(\d+)/i);
          if (!m) return reject(new Error(`Invalid header: ${head}`));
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

    child.stdout.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      try { parseIncoming(); } catch (err) { reject(err); }
    });

    function send(obj) {
      const payload = JSON.stringify(obj);
      if (framing === 'content-length') {
        const byteLen = Buffer.byteLength(payload, 'utf8');
        child.stdin.write(`Content-Length: ${byteLen}\r\n\r\n${payload}`);
      } else {
        child.stdin.write(`${payload}\n`);
      }
    }

    send({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test-mcp', version: '2.0.0' } }
    });
    send({ jsonrpc: '2.0', method: 'notifications/initialized' });
    send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
    send({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'liuren_paipan',
        arguments: { solar: '2026-12-31', hour: '15:30', question: '测试大六壬排盘' }
      }
    });
    send({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'qimen_paipan',
        arguments: { solar: '2026-12-31', hour: '15:30', method: 'chaibu', question: '测试时家奇门' }
      }
    });
    send({
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: {
        name: 'liuyao_paipan',
        arguments: { mode: 'manual', lines: [7, 8, 9, 6, 7, 8], solar: '2026-12-31', hour: '15:30', topic: '求财', question: '测试六爻装卦' }
      }
    });
    send({
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: {
        name: 'bazi_paipan',
        arguments: { solar: '1984-02-20', hour: '14:00', gender: '男', targetYear: 2027 }
      }
    });
    send({
      jsonrpc: '2.0',
      id: 7,
      method: 'tools/call',
      params: {
        name: 'bazi_drilldown_pillar',
        arguments: { solar: '1984-02-20', hour: '未', gender: '男', pillarKey: 'month' }
      }
    });
    send({
      jsonrpc: '2.0',
      id: 8,
      method: 'tools/call',
      params: {
        name: 'bazi_drilldown_shensha',
        arguments: { solar: '1984-02-20', hour: '未', gender: '男', shenSha: '天乙贵人', pillarKey: 'hour' }
      }
    });
    send({
      jsonrpc: '2.0',
      id: 9,
      method: 'tools/call',
      params: {
        name: 'bazi_transit_analysis',
        arguments: { solar: '1984-02-20', hour: '未', gender: '男', targetYear: 2027, targetMonthIndex: 1, targetDate: '2027-02-09' }
      }
    });
    child.stdin.end();

    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(`MCP process exited with ${code}: ${stderr}`));
      if (stderr.trim()) return reject(new Error(`Unexpected stderr: ${stderr}`));
      resolve(responses);
    });
  });
}

async function main() {
  for (const framing of ['ndjson', 'content-length']) {
    const res = await runSession(framing);

    const init = res.get(1);
    assert(init && init.result && init.result.protocolVersion === '2025-03-26', `[${framing}] initialize failed`);
    assert(init.result.serverInfo.name === 'san-shi-liuyao-mcp', `[${framing}] serverInfo mismatch`);

    const list = res.get(2);
    assert(list && list.result && Array.isArray(list.result.tools), `[${framing}] tools/list failed`);
    const names = list.result.tools.map((t) => t.name).sort();
    assert.deepStrictEqual(
      names,
      [
        'bazi_drilldown_pillar',
        'bazi_drilldown_shensha',
        'bazi_paipan',
        'bazi_transit_analysis',
        'liuren_paipan',
        'liuyao_paipan',
        'qimen_paipan'
      ],
      `[${framing}] unexpected tools: ${names}`
    );

    const lr = res.get(3);
    assert(lr && lr.result && !lr.result.isError, `[${framing}] liuren_paipan error`);
    assert(lr.result.content[0].text.includes('【大六壬'), `[${framing}] liuren text missing header`);
    assert(lr.result.structuredContent.data.sanChuan.length === 3, `[${framing}] liuren sanChuan length != 3`);

    const qm = res.get(4);
    assert(qm && qm.result && !qm.result.isError, `[${framing}] qimen_paipan error`);
    assert(qm.result.content[0].text.includes('奇门'), `[${framing}] qimen text missing header`);
    assert(qm.result.structuredContent.data.juInfo && qm.result.structuredContent.data.juInfo.ju >= 1, `[${framing}] qimen ju invalid`);

    const ly = res.get(5);
    assert(ly && ly.result && !ly.result.isError, `[${framing}] liuyao_paipan error`);
    assert(ly.result.content[0].text.includes('六爻'), `[${framing}] liuyao text missing header`);
    assert(ly.result.structuredContent.data.yaoList.length === 6, `[${framing}] liuyao yaoList length != 6`);

    const bz = res.get(6);
    assert(bz && bz.result && !bz.result.isError, `[${framing}] bazi_paipan error`);
    assert.strictEqual(bz.result.structuredContent.pillars.map((p) => p.text).join(' '), '甲子 丙寅 甲申 辛未');
    assert.strictEqual(bz.result.structuredContent.pattern.patternName, '建禄格');

    const bp = res.get(7);
    assert(bp && bp.result && !bp.result.isError, `[${framing}] bazi_drilldown_pillar error`);
    assert.strictEqual(bp.result.structuredContent.focusKey, 'month');

    const bs = res.get(8);
    assert(bs && bs.result && !bs.result.isError, `[${framing}] bazi_drilldown_shensha error`);
    assert.strictEqual(bs.result.structuredContent.title, '天乙贵人 · 时柱');

    const bt = res.get(9);
    assert(bt && bt.result && !bt.result.isError, `[${framing}] bazi_transit_analysis error`);
    assert.strictEqual(bt.result.structuredContent.selectedLiuNian.year, 2027);
    assert.strictEqual(bt.result.structuredContent.selectedLiuRi.date, '2027-02-09');
    assert.strictEqual(bt.result.structuredContent.transit.levels.length, 4);

    console.log(`[PASS] MCP ${framing} framing: initialize + tools/list (7 tools) + all 7 tools called & verified`);
  }
}

main().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
