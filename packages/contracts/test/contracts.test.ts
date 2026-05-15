import { expect } from "chai";
import { ethers } from "hardhat";

describe("DApp Smart Contracts", function () {
  it("deploys all core contracts and allows basic trading workflow", async function () {
    const [owner, user] = await ethers.getSigners();

    const USDT = await ethers.deployContract("USDTToken");
    await USDT.waitForDeployment();

    const Native = await ethers.deployContract("NativeToken");
    await Native.waitForDeployment();

    const Dex = await ethers.deployContract("DexRouter", [USDT.target, Native.target]);
    await Dex.waitForDeployment();

    const Treasury = await ethers.deployContract("Treasury", [USDT.target]);
    await Treasury.waitForDeployment();

    const Bot = await ethers.deployContract("TradingBot", [USDT.target, Dex.target]);
    await Bot.waitForDeployment();

    const Social = await ethers.deployContract("SocialFeed");
    await Social.waitForDeployment();

    await (await USDT.mint(user.address, ethers.parseUnits("1000", 6))).wait();
    await (await Native.mint(owner.address, ethers.parseEther("500000"))).wait();
    await USDT.connect(owner).approve(Dex.target, ethers.parseUnits("500000", 6));
    await Native.connect(owner).approve(Dex.target, ethers.parseEther("250000"));
    await (await Dex.addLiquidity(ethers.parseUnits("500000", 6), ethers.parseEther("250000"))).wait();

    await USDT.connect(user).approve(Bot.target, ethers.parseUnits("500", 6));
    await (await Bot.connect(user).deposit(ethers.parseUnits("500", 6), 1)).wait();
    await (await Bot.connect(user).toggleBot(true)).wait();
    const account = await Bot.accounts(user.address);
    expect(account.deposited).to.equal(ethers.parseUnits("500", 6));
    expect(account.botEnabled).to.equal(true);

    await Bot.connect(owner).setKeeper(owner.address);
    await (await Bot.connect(owner).executeBotTrade(user.address, ethers.parseUnits("100", 6))).wait();
    const after = await Bot.accounts(user.address);
    expect(after.deposited).to.be.greaterThan(0);

    await (await Social.connect(user).createPost("QmExampleCID")).wait();
    expect(await Social.totalPosts()).to.equal(1);
  });
});
