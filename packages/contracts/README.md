# Contracts Package

This package contains the smart contracts for the decentralized trading platform, including:

- `USDTToken.sol` — ERC-20 stablecoin simulation for platform funds
- `NativeToken.sol` — native token for gas, protocol incentives, and staking
- `Treasury.sol` — fee collection contract storing platform fees in USDT
- `DexRouter.sol` — simple on-chain swap router with constant-product liquidity
- `TradingBot.sol` — user deposit, risk profile, and bot trade execution logic
- `SocialFeed.sol` — decentralized feed contract storing IPFS references

## Commands

- `npm run build` — compile contracts
- `npm run test` — run the contract test suite
- `npm run deploy` — deploy to local Hardhat node
