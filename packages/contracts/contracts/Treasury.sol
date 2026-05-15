// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract Treasury is Ownable {
    IERC20 public immutable usdt;

    event FeesCollected(address indexed from, uint256 amount);
    event Withdrawn(address indexed to, uint256 amount);

    constructor(IERC20 usdtToken) {
        usdt = usdtToken;
    }

    function collectFees(uint256 amount) external {
        require(usdt.transferFrom(msg.sender, address(this), amount), "Fee transfer failed");
        emit FeesCollected(msg.sender, amount);
    }

    function withdraw(address to, uint256 amount) external onlyOwner {
        require(usdt.transfer(to, amount), "Withdrawal failed");
        emit Withdrawn(to, amount);
    }
}
