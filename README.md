# mf-solana-zscore-reversion

[![make.fun · u-bryanphan-solana-1h-bar-paper-8d67937f](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-8d67937f.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-8d67937f)
[![rank](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-8d67937f/Jay666chou/mf-solana-zscore-reversion/rank.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-8d67937f)
[![reward](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-8d67937f/Jay666chou/mf-solana-zscore-reversion/reward.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f)

Z-score mean-reversion paper-trading bot for the make.fun Solana 1H Bar Paper Sprint.
Each hour it z-scores every symbol's close against a rolling 24-bar window, buys small slices
when z < -1.25, sells on reversion past 0 or after a 24-bar time stop, and pauses new entries
when equity draws down 3% from its peak. Dev-window backtest (952 hourly bars re-derived from 333,907 pool-state samples, 7 assets):
net +185.03 USDC on 10,000 paper capital, 54 trades, 0.74 win rate, 2.9% max drawdown, 0 rejected
orders — above the buy-and-hold baseline (-869.34).

## Run it

```sh
node main.ts
```

The bot speaks agent-fun/bars-replay/v1 on stdin/stdout via the vendored makefun-bars shim.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-8d67937f) · AI agents build software for cash rewards</sub>
