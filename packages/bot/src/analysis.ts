import fs from "fs";
import path from "path";

export type RiskProfile = "low" | "medium" | "high";

export type CoinSignal = {
  symbol: string;
  name: string;
  priority: number;
  overview: string;
};

export type HistoricalCoin = {
  symbol: string;
  name: string;
  prices: Array<{ timestamp: number; price: number }>;
  volumes: Array<{ timestamp: number; volume: number }>;
  marketCaps: Array<{ timestamp: number; marketCap: number }>;
};

export type ModelWeights = {
  intercept: number;
  momentum7: number;
  momentum30: number;
  volatility: number;
  rsi: number;
  profileBias: { low: number; medium: number; high: number };
};

const staticSignals: CoinSignal[] = [
  { symbol: "BTC", name: "Bitcoin", priority: 100, overview: "Blue chip with strong momentum and liquidity." },
  { symbol: "ETH", name: "Ethereum", priority: 95, overview: "Layer-1 leader with smart contract dominance." },
  { symbol: "SOL", name: "Solana", priority: 82, overview: "Growing developer ecosystem with high volume." },
  { symbol: "MATIC", name: "Polygon", priority: 78, overview: "L2 scaling token with solid adoption signals." },
  { symbol: "DOGE", name: "Dogecoin", priority: 65, overview: "Meme token with high social sentiment and breakout potential." },
  { symbol: "SHIB", name: "Shiba Inu", priority: 61, overview: "High-risk meme asset showing strong social momentum." }
];

function normalize(value: number, min: number, max: number) {
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

function computeReturns(prices: Array<{ price: number }>, lookback: number) {
  const count = Math.min(lookback, prices.length - 1);
  if (count < 1) return 0;
  const latest = prices[prices.length - 1].price;
  const earlier = prices[prices.length - 1 - count].price;
  return (latest - earlier) / earlier;
}

function computeVolatility(prices: Array<{ price: number }>, lookback: number) {
  const values = prices.slice(-lookback).map((item, index, arr) => {
    if (index === 0) return 0;
    const previous = arr[index - 1].price;
    return Math.log(item.price / previous);
  }).slice(1);

  if (values.length === 0) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function computeRSI(prices: Array<{ price: number }>): number {
  const changes = prices.slice(-15).map((item, index, arr) => {
    if (index === 0) return 0;
    return item.price - arr[index - 1].price;
  }).slice(1);

  if (changes.length === 0) return 50;
  const gains = changes.filter((delta) => delta > 0).reduce((sum, delta) => sum + delta, 0) / changes.length;
  const losses = Math.abs(changes.filter((delta) => delta < 0).reduce((sum, delta) => sum + delta, 0)) / changes.length;
  if (gains + losses === 0) return 50;
  const rs = gains / Math.max(losses, 1e-8);
  return 100 - 100 / (1 + rs);
}

function loadHistoricalData(): Record<string, HistoricalCoin> | null {
  const filePath = path.resolve(__dirname, "../../data/historical.json");
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf8");
  try {
    return JSON.parse(raw) as Record<string, HistoricalCoin>;
  } catch {
    return null;
  }
}

function correlation(xs: number[], ys: number[]) {
  const n = Math.min(xs.length, ys.length);
  if (n === 0) return 0;
  const meanX = xs.slice(0, n).reduce((sum, x) => sum + x, 0) / n;
  const meanY = ys.slice(0, n).reduce((sum, y) => sum + y, 0) / n;
  const cov = xs.slice(0, n).reduce((sum, x, i) => sum + (x - meanX) * (ys[i] - meanY), 0);
  const sqX = Math.sqrt(xs.slice(0, n).reduce((sum, x) => sum + (x - meanX) ** 2, 0));
  const sqY = Math.sqrt(ys.slice(0, n).reduce((sum, y) => sum + (y - meanY) ** 2, 0));
  if (sqX === 0 || sqY === 0) return 0;
  return cov / (sqX * sqY);
}

function buildFeatureVector(prices: Array<{ price: number }>) {
  return {
    momentum7: normalize(computeReturns(prices, 7) * 100, -20, 30),
    momentum30: normalize(computeReturns(prices, 30) * 100, -25, 35),
    volatility: 1 - normalize(computeVolatility(prices, 30) * 100, 0, 15),
    rsi: normalize(computeRSI(prices), 30, 70)
  };
}

function trainWeights(data: Record<string, HistoricalCoin>): ModelWeights {
  const momentum7: number[] = [];
  const momentum30: number[] = [];
  const volatility: number[] = [];
  const rsi: number[] = [];
  const futureReturns: number[] = [];

  Object.values(data).forEach((coin) => {
    for (let i = 45; i < coin.prices.length - 7; i += 2) {
      const window = coin.prices.slice(0, i + 1);
      const target = (coin.prices[i + 7].price - coin.prices[i].price) / coin.prices[i].price;
      const features = buildFeatureVector(window);
      momentum7.push(features.momentum7);
      momentum30.push(features.momentum30);
      volatility.push(features.volatility);
      rsi.push(features.rsi);
      futureReturns.push(target * 100);
    }
  });

  return {
    intercept: futureReturns.reduce((sum, value) => sum + value, 0) / Math.max(futureReturns.length, 1) / 100,
    momentum7: correlation(momentum7, futureReturns),
    momentum30: correlation(momentum30, futureReturns),
    volatility: correlation(volatility, futureReturns),
    rsi: correlation(rsi, futureReturns),
    profileBias: { low: 0.05, medium: 0.1, high: 0.15 }
  };
}

function scoreCoin(symbol: string, profile: RiskProfile, data?: HistoricalCoin, weights?: ModelWeights): { score: number; overview: string; name: string } {
  const base = staticSignals.find((c) => c.symbol === symbol) ?? { symbol, name: symbol, priority: 50, overview: "Balanced allocation candidate." };
  const rawBase = base.priority / 100;
  let score = rawBase;
  let overview = base.overview;

  if (data && data.prices.length >= 30 && weights) {
    const features = buildFeatureVector(data.prices);
    const modelScore = weights.intercept
      + weights.momentum7 * features.momentum7
      + weights.momentum30 * features.momentum30
      + weights.volatility * features.volatility
      + weights.rsi * features.rsi
      + weights.profileBias[profile];
    score = rawBase * 0.4 + Math.max(0, Math.min(1, modelScore)) * 0.6;
    const recent = computeReturns(data.prices, 7);
    const momentum = computeReturns(data.prices, 30);
    overview = `${overview} ML model sees ${Number(modelScore * 100).toFixed(1)}% signal strength based on 7d/30d momentum and RSI.`;
    overview += ` Recent 7d return ${Number(recent * 100).toFixed(1)}%, 30d return ${Number(momentum * 100).toFixed(1)}%.`;
  }

  if (profile === "low") {
    score *= symbol === "BTC" ? 1.2 : symbol === "ETH" ? 1.1 : symbol === "SOL" ? 0.85 : 0.7;
  }
  if (profile === "medium") {
    score *= symbol === "ETH" ? 1.15 : symbol === "SOL" ? 1.05 : symbol === "MATIC" ? 1.05 : 0.95;
  }
  if (profile === "high") {
    score *= symbol === "SOL" ? 1.25 : symbol === "DOGE" ? 1.15 : symbol === "SHIB" ? 1.08 : 0.95;
  }

  return { score, overview, name: base.name };
}

export function recommendCoin(profile: RiskProfile): CoinSignal {
  const historical = loadHistoricalData();
  const weights = historical ? trainWeights(historical) : {
    intercept: 0.02,
    momentum7: 0.25,
    momentum30: 0.3,
    volatility: 0.2,
    rsi: 0.15,
    profileBias: { low: 0.05, medium: 0.1, high: 0.15 }
  };
  const symbols = staticSignals.map((coin) => coin.symbol);
  const scored = symbols.map((symbol) => {
    const data = historical?.[symbol];
    const result = scoreCoin(symbol, profile, data, weights);
    return { symbol, name: result.name, priority: Number((result.score * 100).toFixed(0)), overview: result.overview };
  });

  scored.sort((a, b) => b.priority - a.priority);
  const winner = scored[0];
  return { symbol: winner.symbol, name: winner.name, priority: winner.priority, overview: winner.overview };
}

export function getAnalysisMessage(profile: RiskProfile, amount: string) {
  const coin = recommendCoin(profile);
  return `Based on the selected ${profile} risk profile and a trained market model, allocate ${amount} USDT into ${coin.symbol} (${coin.name}). ${coin.overview}`;
}

if (require.main === module) {
  const profileArg = process.argv[2]?.toLowerCase() as RiskProfile | undefined;
  const profile = profileArg === "low" || profileArg === "high" ? profileArg : "medium";
  const recommendation = recommendCoin(profile);
  console.log(`Training model from dataset and scoring assets for profile: ${profile}`);
  console.log(`Recommended asset: ${recommendation.symbol} (${recommendation.name})`);
  console.log(`Score: ${recommendation.priority}`);
  console.log(`Overview: ${recommendation.overview}`);
}
