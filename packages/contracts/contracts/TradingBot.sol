// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface IDexRouter {
    function swap(address inputToken, uint256 amountIn) external returns (uint256 amountOut);
}

contract TradingBot is Ownable {
    enum RiskProfile { Low, Medium, High }

    struct Account {
        uint256 deposited;
        RiskProfile profile;
        bool botEnabled;
    }

    IERC20 public immutable usdt;
    IDexRouter public immutable dex;
    address public keeper;

    mapping(address => Account) public accounts;

    event Deposited(address indexed user, uint256 amount, RiskProfile profile);
    event ProfileUpdated(address indexed user, RiskProfile profile);
    event BotToggled(address indexed user, bool enabled);
    event BotTrade(address indexed user, uint256 amountIn, uint256 amountOut);
    event Withdrawn(address indexed user, uint256 amount);

    constructor(IERC20 usdtToken, IDexRouter dexRouter) {
        usdt = usdtToken;
        dex = dexRouter;
        keeper = msg.sender;
    }

    modifier onlyKeeper() {
        require(msg.sender == keeper || msg.sender == owner(), "Only keeper or owner");
        _;
    }

    function setKeeper(address newKeeper) external onlyOwner {
        keeper = newKeeper;
    }

    function deposit(uint256 amount, RiskProfile profile) external {
        require(amount > 0, "Amount must be positive");
        require(usdt.transferFrom(msg.sender, address(this), amount), "Deposit failed");
        Account storage account = accounts[msg.sender];
        account.deposited += amount;
        account.profile = profile;
        emit Deposited(msg.sender, amount, profile);
    }

    function updateRiskProfile(RiskProfile profile) external {
        accounts[msg.sender].profile = profile;
        emit ProfileUpdated(msg.sender, profile);
    }

    function toggleBot(bool enabled) external {
        accounts[msg.sender].botEnabled = enabled;
        emit BotToggled(msg.sender, enabled);
    }

    function executeBotTrade(address user, uint256 tradeAmount) external onlyKeeper returns (uint256 amountOut) {
        Account storage account = accounts[user];
        require(account.botEnabled, "Bot not enabled");
        require(tradeAmount > 0 && tradeAmount <= account.deposited, "Invalid trade amount");

        uint256 maxExposure = tradeAmount;
        if (account.profile == RiskProfile.Low) {
            maxExposure = (tradeAmount * 30) / 100;
        } else if (account.profile == RiskProfile.Medium) {
            maxExposure = (tradeAmount * 50) / 100;
        } else {
            maxExposure = (tradeAmount * 70) / 100;
        }

        uint256 amountIn = maxExposure;
        require(usdt.approve(address(dex), amountIn), "Approve failed");
        amountOut = dex.swap(address(usdt), amountIn);
        account.deposited = account.deposited - amountIn + amountOut;
        emit BotTrade(user, amountIn, amountOut);
    }

    function withdraw(uint256 amount) external {
        Account storage account = accounts[msg.sender];
        require(amount > 0 && amount <= account.deposited, "Invalid withdraw amount");
        account.deposited -= amount;
        require(usdt.transfer(msg.sender, amount), "Withdraw failed");
        emit Withdrawn(msg.sender, amount);
    }
}
