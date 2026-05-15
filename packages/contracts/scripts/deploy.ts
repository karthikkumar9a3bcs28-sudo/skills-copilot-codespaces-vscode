import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with", deployer.address);

  const USDT = await ethers.deployContract("USDTToken");
  await USDT.waitForDeployment();
  console.log("USDT deployed to", await USDT.getAddress());

  const Native = await ethers.deployContract("NativeToken");
  await Native.waitForDeployment();
  console.log("Native token deployed to", await Native.getAddress());

  const Dex = await ethers.deployContract("DexRouter", [USDT.target, Native.target]);
  await Dex.waitForDeployment();
  console.log("DEX deployed to", await Dex.getAddress());

  const Treasury = await ethers.deployContract("Treasury", [USDT.target]);
  await Treasury.waitForDeployment();
  console.log("Treasury deployed to", await Treasury.getAddress());

  const Bot = await ethers.deployContract("TradingBot", [USDT.target, Dex.target]);
  await Bot.waitForDeployment();
  console.log("TradingBot deployed to", await Bot.getAddress());

  const Social = await ethers.deployContract("SocialFeed");
  await Social.waitForDeployment();
  console.log("SocialFeed deployed to", await Social.getAddress());

  console.log("Minting liquidity and funding deployer...");
  await (await USDT.mint(deployer.address, ethers.parseEther("1000000"))).wait();
  await (await Native.mint(deployer.address, ethers.parseEther("500000"))).wait();

  const usdtAmount = ethers.parseUnits("500000", 6);
  const nativeAmount = ethers.parseEther("250000");

  await USDT.approve(Dex.target, usdtAmount);
  await Native.approve(Dex.target, nativeAmount);

  await (await Dex.addLiquidity(usdtAmount, nativeAmount)).wait();
  console.log("Liquidity seeded: USDT and QST added to DEX");

  console.log("Deployment complete.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
