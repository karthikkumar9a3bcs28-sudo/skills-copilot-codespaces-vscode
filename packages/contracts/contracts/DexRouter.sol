// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract DexRouter is Ownable {
    IERC20 public immutable tokenA;
    IERC20 public immutable tokenB;
    uint256 public reserveA;
    uint256 public reserveB;

    event LiquidityAdded(address indexed provider, uint256 amountA, uint256 amountB);
    event TokensSwapped(address indexed trader, address indexed inputToken, uint256 amountIn, uint256 amountOut);

    constructor(IERC20 _tokenA, IERC20 _tokenB) {
        tokenA = _tokenA;
        tokenB = _tokenB;
    }

    function addLiquidity(uint256 amountA, uint256 amountB) external onlyOwner {
        require(tokenA.transferFrom(msg.sender, address(this), amountA), "Transfer A failed");
        require(tokenB.transferFrom(msg.sender, address(this), amountB), "Transfer B failed");
        reserveA += amountA;
        reserveB += amountB;
        emit LiquidityAdded(msg.sender, amountA, amountB);
    }

    function swap(address inputToken, uint256 amountIn) external returns (uint256 amountOut) {
        require(amountIn > 0, "Amount must be positive");

        IERC20 fromToken = IERC20(inputToken);
        IERC20 toToken = inputToken == address(tokenA) ? tokenB : tokenA;
        uint256 reserveIn = inputToken == address(tokenA) ? reserveA : reserveB;
        uint256 reserveOut = inputToken == address(tokenA) ? reserveB : reserveA;
        require(reserveIn > 0 && reserveOut > 0, "Insufficient liquidity");

        uint256 amountInWithFee = (amountIn * 997) / 1000;
        amountOut = (amountInWithFee * reserveOut) / (reserveIn + amountInWithFee);
        require(amountOut > 0, "Insufficient output amount");

        require(fromToken.transferFrom(msg.sender, address(this), amountIn), "Transfer in failed");
        require(toToken.transfer(msg.sender, amountOut), "Transfer out failed");

        if (inputToken == address(tokenA)) {
            reserveA += amountIn;
            reserveB -= amountOut;
        } else {
            reserveB += amountIn;
            reserveA -= amountOut;
        }

        emit TokensSwapped(msg.sender, inputToken, amountIn, amountOut);
    }
}
