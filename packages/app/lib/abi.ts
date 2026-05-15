export const USDT_ABI = [
  "function transferFrom(address from, address to, uint256 amount) external returns (bool)",
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function balanceOf(address owner) external view returns (uint256)",
  "function decimals() external view returns (uint8)"
];

export const ROUTER_ABI = [
  "function swap(address inputToken, uint256 amountIn) external returns (uint256)",
  "function addLiquidity(uint256 amountA, uint256 amountB) external"
];

export const BOT_ABI = [
  "function deposit(uint256 amount, uint8 profile) external",
  "function toggleBot(bool enabled) external",
  "function updateRiskProfile(uint8 profile) external",
  "function accounts(address owner) external view returns (uint256 deposited, uint8 profile, bool botEnabled)"
];

export const SOCIAL_ABI = [
  "function createPost(string cid) external",
  "function totalPosts() external view returns (uint256)"
];
