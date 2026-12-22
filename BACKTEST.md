# Backtest evidence (dev window, grade-local --driver process)

Reproduce (kit at u-bryanphan-solana-1h-bar-paper-8d67937f-kit, bot at this repo):

```sh
cd <kit> && node cli/makefun.mjs grade-local --kit . --bot <this repo> --driver process
```

| bot | net PnL USDC | trades | win rate | max dd | guardrails |
|---|---|---|---|---|---|
| buy-and-hold (house baseline) | -869.34 | 7 | 0.00 | 10.9% | not met (trades<8) |
| momentum | -268.23 | 19 | 0.55 | 5.7% | met |
| adx-momentum | -114.42 | 11 | 0.29 | 1.4% | met |
| ema-cross | -173.04 | 28 | 0.12 | 2.5% | met |
| macd-cci | -20.22 | 17 | 0.70 | 2.5% | met |
| rsi-bollinger | -56.49 | 8 | 0.43 | 5.2% | met |
| hold-cash | 0.00 | 0 | n/a | 0% | not met |
| **this entry (z-score reversion)** | **+185.03** | 54 | 0.74 | 2.9% | **met** |

This entry: return 1.85% on 10,000 paper USDC; fees 74.44 (2x-fee net +110.45); exposure 0.32;
sharpe 0.047; 0 rejected orders; two executions byte-identical
(action_log_sha256 8a7e44d14cd6b0d658b771ad0b00b255fb3beec4dc14b8084b80e6487e04b0f5).
Parameters picked by grid search over ~30 configs on the same dev window
(WINDOW 12/24/48, ENTRY_Z -1.0..-2.0, EXIT_Z -0.25..1.0, MAX_HOLD 8/16/20/24/28/32,
TARGET_WEIGHT 800..2000 bps, MAX_POSITIONS 4/6).
