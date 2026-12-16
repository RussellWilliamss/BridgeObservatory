import test from 'node:test';
import assert from 'node:assert/strict';
import { BridgersClient, validateBridgersQuote, runBridgersLab } from '../src/bridgers.js';
const token = { chain: 'ETH', address: 'example-token', symbol: 'EXAMPLE', decimals: 6 };
const pair = { from: token, to: token, amount: '2', equipmentNo: 'test-device', depositCoinCode: 'A', receiveCoinCode: 'B' };
const valid = { txData: { amountOutMin: '100000', toTokenAmount: '0.1', fromTokenAmount: '2000000', fromTokenDecimal: 6, toTokenDecimal: 6, fee: 0.002, recommendedSlippage: 0.02 } };
test('only resCode 100 succeeds; fallback code and prior success aliases fail', async () => {
  for (const body of [{ resCode: 0 }, { resCode: 200 }, { code: 100 }, {}, { resCode: '777' }]) {
    const client = new BridgersClient({ baseUrl: 'https://example.com', fetchImpl: async () => new Response(JSON.stringify(body)) });
    await assert.rejects(client.coins(), /rejected/);
  }
  for (const code of [100, '100']) {
    const client = new BridgersClient({ baseUrl: 'https://example.com', fetchImpl: async (url, options) => {
      assert.deepEqual(JSON.parse(options.body), {});
      return new Response(JSON.stringify({ resCode: code, data: { tokens: [] } }));
    } });
    assert.deepEqual(await client.coins(), { tokens: [] });
  }
});
test('quote output distinguishes integer base units, decimal tokens and numeric ratios', () => {
  assert.deepEqual(validateBridgersQuote(valid, pair).issues, []);
  assert.ok(validateBridgersQuote({ txData: { ...valid.txData, amountOutMin: '1.2' } }, pair).issues.length);
  assert.ok(validateBridgersQuote({ txData: { ...valid.txData, toTokenDecimal: 18 } }, pair).issues.length);
  assert.ok(validateBridgersQuote({ txData: { ...valid.txData, fromTokenAmount: '2' } }, pair).issues.length);
  assert.ok(validateBridgersQuote({ ...valid.txData }, pair).issues.length);
});
test('numeric and string availability flags control whether quotes run', async () => {
  const config = { timeoutMs: 1000, delayMs: 0, tokens: [], pairs: [pair] };
  for (const flag of [0, '0', 1, '1', undefined, true]) {
    let called = false;
    const report = await runBridgersLab(config, { async coins() { return { tokens: [{ ...token, isCrossEnable: flag }] }; }, async quote() { called = true; return valid; } });
    assert.equal(called, flag === 1 || flag === '1');
    assert.equal(report.passed, flag === 1 || flag === '1');
  }
});

test('explicit chain filters and optional wallet fields follow the documented request', async () => {
  const requests = [];
  const client = new BridgersClient({ baseUrl: 'https://example.com', sourceFlag: 'test', fetchImpl: async (url, options) => {
    requests.push(JSON.parse(options.body)); return new Response(JSON.stringify({ resCode: '100', data: valid }));
  } });
  await client.coins('ETH'); assert.deepEqual(requests[0], { chain: 'ETH' });
  await client.quote({ ...pair, slippage: '0.99' });
  assert.equal('slippage' in requests[1], false); assert.equal('userAddr' in requests[1], false);
  assert.deepEqual(Object.keys(requests[1]).sort(), ['equipmentNo', 'fixedRateFlag', 'fromTokenAddress', 'fromTokenAmount', 'fromTokenChain', 'sourceFlag', 'toTokenAddress', 'toTokenChain'].sort());
});
