# Decentralized AI Trading Platform

This repository contains a full-stack proof-of-concept for a decentralized crypto trading platform with:

- AI-enabled trading bot logic
- Smart contracts for tokenized USDT, native protocol token, DEX, treasury, bot, and social feed
- A web dashboard for wallet creation, risk management, swaps, and social chat
- A keeper bot service that can execute automated on-chain trades

## Structure

- `packages/contracts` — Hardhat smart contract suite and deployment scripts
- `packages/app` — Next.js web dashboard for wallet, bot, trading, and social interaction
- `packages/bot` — Node.js keeper service that drives the on-chain trading bot

## Quick start

1. Install dependencies

   ```bash
   npm install
   ```

2. Start a local Hardhat node in a terminal

   ```bash
   cd packages/contracts
   npx hardhat node
   ```

3. Deploy the contracts to the local node

   ```bash
   npm run deploy
   ```

4. Set deployed addresses in `packages/app/.env.local` (create it) with:

   ```env
   NEXT_PUBLIC_USDT_ADDRESS=0x...
   NEXT_PUBLIC_ROUTER_ADDRESS=0x...
   NEXT_PUBLIC_BOT_ADDRESS=0x...
   NEXT_PUBLIC_SOCIAL_ADDRESS=0x...
   ```

5. Run the frontend

   ```bash
   npm run start:app
   ```

6. Open the model analytics page

   Visit `http://localhost:3004/analytics` after starting the app to inspect live trading model weights, dataset signals, and predictions.

7. Import historical market data for AI recommendations

   ```bash
   cd packages/bot
   npm run import-data
   ```

8. Train the model

   ```bash
   cd packages/bot
   npm run train-model -- medium
   ```

9. Run the keeper bot

   ```bash
   cd packages/bot
   TRADING_BOT_ADDRESS=0x... npm start
   ```

## What was completed

- Token contracts for USDT and native protocol token
- Treasury contract to collect on-chain fees
- DEX router contract with constant-product swapping
- Trading bot contract with risk profile, deposit, and on-chain execution
- Social feed contract storing IPFS references
- Web API for market intelligence and coin recommendations
- Web app that creates a wallet, deposits funds, toggles the bot, performs swaps, posts to social, and surfaces recommended buys
- Keeper bot service that can execute trades and log analysis suggestions for live fund management

## Deployment-level architecture

- `packages/contracts` deploys smart contracts to a local Hardhat network
- `packages/app` runs a production-ready Next.js frontend with server-side market analytics
- `packages/bot` runs a keeper service that executes automated trade cycles and logs AI-backed buy recommendations

## Notes

This implementation is a strong architectural starting point. Production-ready versions require:

- audited contracts
- secure quantum-safe cryptographic wallet infrastructure
- real decentralized storage (IPFS / Filecoin)
- live market oracles and automated on-chain trading strategies
- token bridges and bank on/off ramps
