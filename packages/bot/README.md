# Keeper Bot Service

The keeper bot scans enabled accounts and executes on-chain trades for the AI trading bot.

## Configuration

Set the bot contract address before running:

```bash
TRADING_BOT_ADDRESS=0x... npm start
```

## Commands

- `npm start` — launch the bot and process trades every 30 seconds
- `npm run import-data` — fetch real CoinGecko historical market data into `packages/bot/data/historical.json`
- `npm run train-model [profile]` — train the bot's model and surface the recommended coin for the given risk profile (default `medium`)
