export type CoinCategory = "stable" | "bluechip" | "alt" | "meme";

export type MarketCoin = {
  symbol: string;
  name: string;
  price: number;
  rsi: number;
  change24h: number;
  volume: number;
  marketCap: number;
  sentiment: number;
  category: CoinCategory;
};

export type MarketHistorical = {
  symbol: string;
  name: string;
  prices: Array<{ timestamp: number; price: number }>;
  volumes: Array<{ timestamp: number; volume: number }>;
  marketCaps: Array<{ timestamp: number; marketCap: number }>;
};

export type MarketSummary = {
  profile: "low" | "medium" | "high";
  recommendations: Array<{
    symbol: string;
    name: string;
    score: number;
    rationale: string;
    category: CoinCategory;
  }>;
  strategy: string;
  signal: string;
};

export const marketData: MarketCoin[] = [
  { symbol: "BTC", name: "Bitcoin", price: 69250, rsi: 59, change24h: 2.4, volume: 40_000_000_000, marketCap: 1_330_000_000_000, sentiment: 0.6, category: "bluechip" },
  { symbol: "ETH", name: "Ethereum", price: 3450, rsi: 56, change24h: 3.1, volume: 25_000_000_000, marketCap: 410_000_000_000, sentiment: 0.62, category: "bluechip" },
  { symbol: "SOL", name: "Solana", price: 180, rsi: 46, change24h: 4.7, volume: 6_800_000_000, marketCap: 72_000_000_000, sentiment: 0.45, category: "alt" },
  { symbol: "MATIC", name: "Polygon", price: 1.45, rsi: 51, change24h: 2.0, volume: 1_600_000_000, marketCap: 13_000_000_000, sentiment: 0.47, category: "alt" },
  { symbol: "DOGE", name: "Dogecoin", price: 0.20, rsi: 71, change24h: 8.5, volume: 3_900_000_000, marketCap: 28_000_000_000, sentiment: 0.72, category: "meme" },
  { symbol: "SHIB", name: "Shiba Inu", price: 0.000028, rsi: 69, change24h: 12.4, volume: 2_400_000_000, marketCap: 15_000_000_000, sentiment: 0.65, category: "meme" }
];

const profileCategoryWeight: Record<"low" | "medium" | "high", Record<CoinCategory, number>> = {
  low: { stable: 2, bluechip: 1.6, alt: 0.9, meme: 0.4 },
  medium: { stable: 1, bluechip: 1.4, alt: 1.2, meme: 0.7 },
  high: { stable: 0.7, bluechip: 1.0, alt: 1.4, meme: 1.8 }
};

function normalize(value: number, min: number, max: number) {
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

function recentReturn(prices: Array<{ price: number }>, days: number) {
  if (prices.length <= days) return 0;
  const latest = prices[prices.length - 1].price;
  const earlier = prices[prices.length - 1 - days].price;
  return (latest - earlier) / earlier;
}

function volatility(prices: Array<{ price: number }>, days: number) {
  const slice = prices.slice(-days);
  if (slice.length < 2) return 0;
  const returns = slice.slice(1).map((item, index) => {
    const prev = slice[index].price;
    return Math.log(item.price / prev);
  });
  const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length;
  const variance = returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) / returns.length;
  return Math.sqrt(variance);
}

function computeRSI(prices: Array<{ price: number }>) {
  const slice = prices.slice(-15);
  if (slice.length < 2) return 50;
  const changes = slice.slice(1).map((item, index) => item.price - slice[index].price);
  const gains = changes.filter((delta) => delta > 0).reduce((sum, delta) => sum + delta, 0) / changes.length;
  const losses = Math.abs(changes.filter((delta) => delta < 0).reduce((sum, delta) => sum + delta, 0)) / changes.length;
  if (gains + losses === 0) return 50;
  const rs = gains / Math.max(losses, 1e-8);
  return 100 - 100 / (1 + rs);
}

function buildCoinScore(coin: MarketCoin, historical?: MarketHistorical) {
  const rsiScore = 1 - Math.abs(coin.rsi - 50) / 50;
  const momentumScore = normalize(coin.change24h, -10, 15);
  const volumeScore = normalize(coin.volume, 0, 40_000_000_000);
  const sentimentScore = normalize(coin.sentiment, -1, 1);
  const marketCapScore = normalize(Math.log10(coin.marketCap + 1), 8, 12);

  let score = rsiScore * 0.2 + momentumScore * 0.25 + volumeScore * 0.2 + sentimentScore * 0.15 + marketCapScore * 0.2;

  if (historical && historical.prices.length >= 30) {
    const momentum7 = normalize(recentReturn(historical.prices, 7) * 100, -20, 30);
    const momentum30 = normalize(recentReturn(historical.prices, 30) * 100, -25, 35);
    const vol30 = 1 - normalize(volatility(historical.prices, 30) * 100, 0, 15);
    const rsiHistorical = normalize(computeRSI(historical.prices), 30, 70);
    score = score * 0.5 + momentum7 * 0.15 + momentum30 * 0.15 + vol30 * 0.1 + rsiHistorical * 0.1;
  }

  return score;
}

export function getMarketSummary(profile: "low" | "medium" | "high", historical?: Record<string, MarketHistorical>): MarketSummary {
  const sorted = marketData
    .map((coin) => {
      const historicalCoin = historical?.[coin.symbol];
      const score = buildCoinScore(coin, historicalCoin) * profileCategoryWeight[profile][coin.category];
      return { coin, score };
    })
    .sort((a, b) => b.score - a.score);

  const recommendations = sorted.slice(0, 4).map(({ coin, score }) => ({
    symbol: coin.symbol,
    name: coin.name,
    score: Number((score * 100).toFixed(1)),
    category: coin.category,
    rationale: coin.category === "stable"
      ? "Preserves capital while offering liquidity for risk allocation."
      : coin.category === "bluechip"
      ? "Core portfolio asset with resilient performance and market depth."
      : coin.category === "alt"
      ? "Growth candidate with strong trend signals and improving volume."
      : "High-upside meme candidate with aggressive sentiment and event-driven momentum."
  }));

  const strategy = profile === "low"
    ? "Emphasize stablecoins and blue-chip crypto with a cushion against volatility."
    : profile === "medium"
    ? "Blend blue chips and selected altcoins for balanced growth with carry."
    : "Target high-momentum altcoins and meme assets while maintaining a small stable reserve.";

  const signal = profile === "low"
    ? "Market conditions favor protective allocations and careful rebalancing."
    : profile === "medium"
    ? "Balanced momentum is present; favor diversified entries across blue chips and alts."
    : "High-risk appetite is supported by volatility structure; seek tactical upside exposure.";

  return {
    profile,
    recommendations,
    strategy,
    signal
  };
}
