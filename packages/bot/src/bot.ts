import { ethers } from "ethers";
import { getAnalysisMessage, recommendCoin, RiskProfile } from "./analysis";

const RPC_URL = "http://127.0.0.1:8545";
const TRADING_BOT_ADDRESS = process.env.TRADING_BOT_ADDRESS || "";

const BOT_ABI = [
  "function accounts(address owner) external view returns (uint256 deposited, uint8 profile, bool botEnabled)",
  "function executeBotTrade(address user, uint256 tradeAmount) external returns (uint256)",
  "function setKeeper(address newKeeper) external"
];

async function main() {
  if (!TRADING_BOT_ADDRESS) {
    console.error("Please set TRADING_BOT_ADDRESS in environment variables.");
    process.exit(1);
  }

  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const signer = await provider.getSigner(0);
  const keeperAddress = await signer.getAddress();

  const bot = new ethers.Contract(TRADING_BOT_ADDRESS, BOT_ABI, signer);
  console.log("Running keeper bot as", keeperAddress);

  try {
    await bot.setKeeper(keeperAddress);
    console.log("Keeper configured.");
  } catch (error) {
    console.warn("Keeper may already be set or configured by owner.");
  }

  const accountAddresses = [
    await (await provider.getSigner(1)).getAddress(),
    await (await provider.getSigner(2)).getAddress()
  ];

  while (true) {
    for (const userAddress of accountAddresses) {
      const account = await bot.accounts(userAddress);
      if (account.botEnabled && account.deposited.gt(0)) {
        const profile = account.profile === 0 ? "low" : account.profile === 2 ? "high" : "medium" as RiskProfile;
        const tradeAmount = account.deposited.div(10);
        const recommendation = recommendCoin(profile);
        console.log(getAnalysisMessage(profile, ethers.formatUnits(tradeAmount, 6)));
        try {
          const tx = await bot.executeBotTrade(userAddress, tradeAmount);
          await tx.wait();
          console.log(`Executed trade for ${userAddress}: ${tradeAmount.toString()} USDT (${recommendation.symbol})`);
        } catch (error) {
          console.error("Trade execution failed:", error);
        }
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 30_000));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
