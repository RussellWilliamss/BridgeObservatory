import { SwftClient, validateConfig, compareDecimals } from './lab.js';
import { setTimeout as sleep } from 'node:timers/promises';

export function decimalToUnits(amount, decimals) {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 255) throw new Error('Invalid token decimals.');
  if (typeof amount !== 'string' || !/^(0|[1-9]\d*)(\.\d+)?$/.test(amount)) throw new Error('Invalid decimal amount.');
  const [whole, fraction = ''] = amount.split('.');
  if (fraction.length > decimals) throw new Error('Amount exceeds token precision.');
  const units = BigInt(whole + fraction.padEnd(decimals, '0'));
  if (units <= 0n) throw new Error('Amount must be positive.');
  return units.toString();
}


const decimal = (value) => typeof value === 'string' && /^(0|[1-9]\d*)(\.\d+)?$/.test(value);
const positive = (value) => decimal(value) && /[1-9]/.test(value);
const identity = (token) => JSON.stringify([token.chain, token.address]);
export const crossEnabled = (value) => value === 1 || value === '1';
const validFlag = (value) => [0, 1, '0', '1'].includes(value);

export class BridgersClient extends SwftClient {
  async request(endpoint, body) {
    const response = await this.fetchImpl(this.baseUrl + endpoint, {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(this.timeoutMs), redirect: 'error'
    });
    if (!response.ok) throw new Error('Bridgers HTTP error: ' + response.status);
    let payload;
    try { payload = await response.json(); } catch { throw new Error('Bridgers returned invalid JSON.'); }
    if (!payload || ![100, '100'].includes(payload.resCode)) throw new Error('Bridgers rejected the API request.');
    return payload.data;
  }
  coins(chain) {
    if (chain !== undefined && (typeof chain !== 'string' || !chain.trim())) throw new Error('Chain filter must be a non-empty string.');
    return this.request('/api/exchangeRecord/getToken', chain === undefined ? {} : { chain });
  }
  quote(pair) {
    if (!this.sourceFlag || !pair.equipmentNo) throw new Error('sourceFlag and equipmentNo are required.');
    const fixedRateFlag = pair.fixedRateFlag ?? 0;
    if (![0, 1].includes(fixedRateFlag)) throw new Error('Invalid fixedRateFlag.');
    if (pair.sourceType !== undefined && !['', 'H5', 'IOS', 'Android'].includes(pair.sourceType)) throw new Error('Invalid sourceType.');
    return this.request('/api/sswap/quote', {
      fromTokenAddress: pair.from.address, toTokenAddress: pair.to.address,
      fromTokenChain: pair.from.chain, toTokenChain: pair.to.chain,
      fromTokenAmount: decimalToUnits(pair.amount, pair.from.decimals),
      equipmentNo: pair.equipmentNo, sourceFlag: this.sourceFlag, fixedRateFlag,
      ...(pair.userAddress ? { userAddr: pair.userAddress } : {}),
      ...(pair.sourceType !== undefined ? { sourceType: pair.sourceType } : {})
    });
  }
}

export function validateBridgersQuote(result, pair) {
  const data = result?.txData;
  const issues = [], fields = {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { issues: ['Expected data.txData object.'], fields };
  if (typeof data.amountOutMin !== 'string' || !/^[0-9]+$/.test(data.amountOutMin) || BigInt(data.amountOutMin) <= 0n) issues.push('amountOutMin must be a positive integer string in receive-token base units.');
  else fields.amountOutMin = data.amountOutMin;
  if (!positive(data.toTokenAmount)) issues.push('toTokenAmount must be a positive decimal string in receive-token whole units.');
  else fields.toTokenAmount = data.toTokenAmount;
  for (const [field, expected] of [['fromTokenDecimal', pair.from.decimals], ['toTokenDecimal', pair.to.decimals]]) {
    if (!Number.isInteger(data[field]) || data[field] !== expected) issues.push(field + ' does not match the catalog decimals.');
    else fields[field] = data[field];
  }
  if (data.fromTokenAmount !== decimalToUnits(pair.amount, pair.from.decimals)) issues.push('fromTokenAmount does not match the requested base-unit amount.');
  else fields.fromTokenAmount = data.fromTokenAmount;
  for (const field of ['depositMin', 'depositMax', 'chainFee']) {
    if (data[field] === undefined) continue;
    if (!decimal(data[field])) issues.push('Invalid decimal string: ' + field);
    else fields[field] = data[field];
  }
  for (const field of ['fee', 'recommendedSlippage']) {
    if (data[field] === undefined) continue;
    if (typeof data[field] !== 'number' || !Number.isFinite(data[field]) || data[field] < 0 || data[field] > 1) issues.push('Invalid numeric ratio: ' + field);
    else fields[field] = data[field];
  }
  if (decimal(data.depositMin) && decimal(data.depositMax) && compareDecimals(data.depositMin, data.depositMax) > 0) issues.push('depositMin exceeds depositMax.');
  return { issues, fields };
}

export async function runBridgersLab(config, client) {
  validateConfig(config);
  for (const pair of config.pairs) {
    for (const token of [pair.from, pair.to]) {
      if (!token || !['chain', 'address', 'symbol'].every((key) => typeof token[key] === 'string' && token[key])) throw new Error('Explicit chain, address and symbol are required.');
      decimalToUnits('1', token.decimals);
    }
    decimalToUnits(pair.amount, pair.from.decimals);
    if (typeof pair.equipmentNo !== 'string' || !pair.equipmentNo.trim()) throw new Error('equipmentNo is required.');
  }
  const report = { generatedAt: new Date().toISOString(), mode: 'bridgers live', mappingStatus: 'failed', mappingFindings: [], quotes: [], errors: [],
    notes: ['amountOutMin uses receive-token base units; toTokenAmount uses whole-token units.',
      'fee is a numeric ratio. No net receive amount is calculated.',
      'Catalog flags accept numeric 0/1 and documented string 0/1.',
      'Deposit range denomination and chainFee units require partner confirmation. No orders are submitted.'] };
  let catalog;
  try {
    const result = await client.coins();
    if (!Array.isArray(result?.tokens) || result.tokens.some((token) => !token || !['chain', 'address', 'symbol'].every((key) => typeof token[key] === 'string' && token[key]) || !Number.isInteger(token.decimals) || token.decimals < 0 || token.decimals > 255 || !validFlag(token.isCrossEnable))) throw new Error('Invalid catalog.');
    catalog = result.tokens; report.mappingStatus = 'passed';
  } catch { report.errors.push({ stage: 'coin-list', message: 'Catalog request failed or data.tokens schema is invalid.' }); }
  for (const pair of config.pairs) {
    await sleep(config.delayMs);
    const item = { depositCoinCode: pair.depositCoinCode, receiveCoinCode: pair.receiveCoinCode, issues: [], fields: {},
      units: { amountOutMin: 'receive-token-base-units', toTokenAmount: 'receive-token-whole-units', fromTokenAmount: 'send-token-base-units', fee: 'ratio' } };
    if (!catalog) { report.quotes.push({ ...item, status: 'skipped', issues: ['Catalog validation unavailable.'] }); continue; }
    for (const token of [pair.from, pair.to]) {
      const matches = catalog.filter((entry) => identity(entry) === identity(token));
      if (matches.length !== 1 || !crossEnabled(matches[0].isCrossEnable) || matches[0].decimals !== token.decimals || matches[0].symbol !== token.symbol) item.issues.push('Catalog token identity, isCrossEnable or decimals do not match.');
    }
    if (item.issues.length) { report.mappingStatus = 'failed'; report.quotes.push({ ...item, status: 'skipped' }); continue; }
    const start = performance.now();
    try { Object.assign(item, validateBridgersQuote(await client.quote(pair), pair)); }
    catch { item.issues.push('Quote request failed. Check provider configuration and request parameters.'); }
    report.quotes.push({ ...item, status: item.issues.length ? 'failed' : 'passed', latencyMs: Math.round(performance.now() - start) });
  }
  report.passed = report.mappingStatus === 'passed' && report.quotes.every((quote) => quote.status === 'passed');
  return report;
}
