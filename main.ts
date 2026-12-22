// Entry: z-score mean-reversion on hourly bars (long-only, small slices, cash-heavy).
//
// The dev window's baselines say the market fell (buy-and-hold -869.34 USDC); the best baseline
// (macd-cci, -20.22) won by holding little and fading extremes. This bot does the same with a
// z-score: per symbol, a rolling 24-bar mean and deviation; when the latest close z < ENTRY_Z it
// buys one small slice; when z bounces past EXIT_Z, or the hold ages out, it sells it all.
//
//   - History: each symbol's closes (as floats at its price_scale) per batch, enough for the window.
//   - Entry: z < ENTRY_Z, not held, fewer than MAX_POSITIONS held, and no drawdown brake on
//     (equity still above BRAKE_EQUITY of its peak). Buy notional: TARGET_WEIGHT of equity, capped
//     by caps.max_weight_bps and cash; below fees.min_notional_quote_units it skips.
//   - Exit: z > EXIT_Z, or held for more than MAX_HOLD bars (time stop). Sells the whole position.
//   - A sell's proceeds never fund a buy of the same reply: exits and entries decided on the same
//     bar send the exits first; a buy blocked by cash retries when its signal is still live.
//   - Slippage wide open (MAX_SLIPPAGE_BPS = 10_000): the modelled impact is what it is.
//   - Deterministic: no clock, no Math.random, no unordered iteration; every float op is fixed-order.
//
// The grader runs `node /bot/main.ts` with this repository mounted at /bot; vendor/makefun-bars.ts
// is a byte-identical copy of the kit's sdk/makefun-bars.ts.

import { BPS, runBars, type BarsState, type BuyInput, type OrderInput } from './vendor/makefun-bars.ts';

const WINDOW = 24;
const ENTRY_Z = -1.25;
const EXIT_Z = 0.0;
const MAX_HOLD = 24;
const MAX_POSITIONS = 4;
const TARGET_WEIGHT_BPS = 1350;
const BRAKE_EQUITY = 0.97;      // stop new entries when equity is below 97% of its peak
const MAX_SLIPPAGE_BPS = 10_000;

/** Each symbol's close history as floats at its price_scale, pushed once per batch. */
const history = new Map<string, number[]>();
/** First bar seq each held position was bought on (from state), for the time stop. */
const holdSince = new Map<string, number>();
let peakEquity = 0;

function closes(symbol: string): number[] {
  return history.get(symbol) ?? [];
}

/** z-score of the latest close against the rolling WINDOW mean and deviation, or null. */
function z(symbol: string): number | null {
  const h = closes(symbol);
  if (h.length < WINDOW) return null;
  const win = h.slice(h.length - WINDOW);
  let mean = 0;
  for (const p of win) mean += p;
  mean /= WINDOW;
  let varsum = 0;
  for (const p of win) { const d = p - mean; varsum += d * d; }
  const sd = Math.sqrt(varsum / WINDOW);
  if (sd <= 0) return null;
  return (h[h.length - 1] - mean) / sd;
}

function trackHold(state: BarsState): void {
  for (const symbol of state.positions.keys()) {
    if (!holdSince.has(symbol)) holdSince.set(symbol, state.seq);
  }
  for (const symbol of [...holdSince.keys()]) {
    if (!state.positions.has(symbol)) holdSince.delete(symbol);
  }
}

await runBars({
  onBatch(state, batch): OrderInput[] {
    for (const { symbol } of state.hello.symbols) {
      const c = state.close(symbol);
      if (c !== null) {
        // For a z-score only the ratio of one symbol's closes to each other matters, so the raw
        // integer close as a float is the price in any fixed unit.
        closes(symbol).push(Number(c));
        history.set(symbol, closes(symbol));
      }
    }
    trackHold(state);
    if (state.equity > peakEquity) peakEquity = state.equity;
    if (state.warmingUp) return [];

    const orders: OrderInput[] = [];
    const { caps, fees } = state.hello;
    const minNotional = BigInt(fees.min_notional_quote_units);

    // Exits first: reversion past EXIT_Z, or the time stop.
    const heldSymbols = [...state.positions.keys()]; // insertion order is deterministic here
    for (const symbol of heldSymbols) {
      const zz = z(symbol);
      const age = state.seq - (holdSince.get(symbol) ?? state.seq);
      if ((zz !== null && zz > EXIT_Z) || age >= MAX_HOLD) {
        const p = state.positions.get(symbol)!;
        if (p.qty > 0n) orders.push({ side: 'sell', symbol, qty: p.qty, max_slippage_bps: MAX_SLIPPAGE_BPS });
      }
    }
    if (orders.length > 0) return orders; // sells fill next open; entries wait for the cash

    // Entries: oversold, un-held, room, and the brake off.
    if (state.positions.size >= MAX_POSITIONS) return [];
    if (peakEquity > 0n && state.equity * 100n < peakEquity * BigInt(Math.round(BRAKE_EQUITY * 100))) return [];
    const slice = (BigInt(TARGET_WEIGHT_BPS) * state.equity) / BPS;
    const byWeight = (BigInt(caps.max_weight_bps) * state.equity) / BPS;
    const spend = slice < byWeight ? slice : byWeight;
    if (spend < minNotional || spend > state.cash) return [];
    for (const { symbol } of state.hello.symbols) {
      if (state.positions.size >= MAX_POSITIONS) break;
      if (state.positions.has(symbol) || state.close(symbol) === null) continue;
      const zz = z(symbol);
      if (zz === null || zz >= ENTRY_Z) continue;
      if (spend > state.cash) break;
      orders.push({ side: 'buy', symbol, notional_quote_units: spend, max_slippage_bps: MAX_SLIPPAGE_BPS } satisfies BuyInput);
    }
    return orders;
  },
});
