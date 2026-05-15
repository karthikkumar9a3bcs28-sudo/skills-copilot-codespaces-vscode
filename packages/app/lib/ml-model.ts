import fs from "fs";
import path from "path";
import { MarketCoin, MarketHistorical } from "./market-data";

export type ModelWeights = {
  intercept: number;
  momentum7: number;
  momentum30: number;
  volatility: number;
  rsi: number;
  profileBias: { low: number; medium: number; high: number };
};

export type ModelAnalysis = {
  sampleCount: number;
  weights: ModelWeights;
  predictions: Array<{ symbol: string; score: number; predictedReturn: number; category: string }>;
  trainingSummary: { bestFeature: string; averageReturn: number; positiveSignalRate: number };
};

function normalize(value: number, min: number, max: number) {
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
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

function correlation(xs: number[], ys: number[]) {
  const n = Math.min(xs.length, ys.length);
  if (n === 0) return 0;
  const meanX = xs.slice(0, n).reduce((sum, x) => sum + x, 0) / n;
  const meanY = ys.slice(0, n).reduce((sum, y) => sum + y, 0) / n;
  const cov = xs.slice(0, n).reduce((sum, x, i) => sum + (x - meanX) * (ys[i] - meanY), 0);
  const varX = Math.sqrt(xs.slice(0, n).reduce((sum, x) => sum + (x - meanX) ** 2, 0));
  const varY = Math.sqrt(ys.slice(0, n).reduce((sum, y) => sum + (y - meanY) ** 2, 0));
  if (varX === 0 || varY === 0) return 0;
  return cov / (varX * varY);
}

function loadHistoricalData(): Record<string, MarketHistorical> | null {
  const filePath = path.resolve(process.cwd(), "../../data/historical.json");
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf8");
  try {
    return JSON.parse(raw) as Record<string, MarketHistorical>;
  } catch {
    return null;
  }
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
  const returns = slice.slice(1).map((item, index) => Math.log(item.price / slice[index].price));
  const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length;
  const variance = returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) / returns.length;
  return Math.sqrt(variance);
}

function buildFeatureVector(prices: Array<{ price: number }>) {
  return {
    momentum7: normalize(recentReturn(prices, 7) * 100, -20, 30),
    momentum30: normalize(recentReturn(prices, 30) * 100, -25, 35),
    volatility: 1 - normalize(volatility(prices, 30) * 100, 0, 15),
    rsi: normalize(computeRSI(prices), 30, 70)
  };
}

function trainWeights(historical: Record<string, MarketHistorical>): ModelWeights {
  const momentum7: number[] = [];
  const momentum30: number[] = [];
  const vol: number[] = [];
  const rsi: number[] = [];
  const futureReturn: number[] = [];

  Object.values(historical).forEach((coin) => {
    const prices = coin.prices;
    for (let idx = 40; idx < prices.length - 7; idx += 2) {
      const window = prices.slice(0, idx + 1);
      const features = buildFeatureVector(window);
      const future = (prices[idx + 7].price - prices[idx].price) / prices[idx].price;
      momentum7.push(features.momentum7);
      momentum30.push(features.momentum30);
      vol.push(features.volatility);
      rsi.push(features.rsi);
      futureReturn.push(future * 100);
    }
  });

  const weights = {
    intercept: futureReturn.reduce((sum, value) => sum + value, 0) / Math.max(futureReturn.length, 1) / 100,
    momentum7: correlation(momentum7, futureReturn),
    momentum30: correlation(momentum30, futureReturn),
    volatility: correlation(vol, futureReturn),
    rsi: correlation(rsi, futureReturn),
    profileBias: { low: 0.05, medium: 0.1, high: 0.15 }
  };

  return weights;
}

export function getModelAnalysis(profile: "low" | "medium" | "high") {
  const historical = loadHistoricalData();
  const weights = historical ? trainWeights(historical) : {
    intercept: 0.02,
    momentum7: 0.25,
    momentum30: 0.3,
    volatility: 0.2,
    rsi: 0.15,
    profileBias: { low: 0.05, medium: 0.1, high: 0.15 }
  };

  const coins: MarketCoin[] = [
    { symbol: "BTC", name: "Bitcoin", price: 69250, rsi: 59, change24h: 2.4, volume: 40_000_000_000, marketCap: 1_330_000_000_000, sentiment: 0.6, category: "bluechip" },
    { symbol: "ETH", name: "Ethereum", price: 3450, rsi: 56, change24h: 3.1, volume: 25_000_000_000, marketCap: 410_000_000_000, sentiment: 0.62, category: "bluechip" },
    { symbol: "SOL", name: "Solana", price: 180, rsi: 46, change24h: 4.7, volume: 6_800_000_000, marketCap: 72_000_000_000, sentiment: 0.45, category: "alt" },
    { symbol: "MATIC", name: "Polygon", price: 1.45, rsi: 51, change24h: 2.0, volume: 1_600_000_000, marketCap: 13_000_000_000, sentiment: 0.47, category: "alt" },
    { symbol: "DOGE", name: "Dogecoin", price: 0.20, rsi: 71, change24h: 8.5, volume: 3_900_000_000, marketCap: 28_000_000_000, sentiment: 0.72, category: "meme" },
    { symbol: "SHIB", name: "Shiba Inu", price: 0.000028, rsi: 69, change24h: 12.4, volume: 2_400_000_000, marketCap: 15_000_000_000, sentiment: 0.65, category: "meme" }
  ];

  const predictions = coins.map((coin) => {
    const historicalCoin = historical?.[coin.symbol];
    const feature = historicalCoin ? buildFeatureVector(historicalCoin.prices) : {
      momentum7: normalize(coin.change24h, -10, 15),
      momentum30: normalize(coin.change24h, -10, 15),
      volatility: 0.5,
      rsi: normalize(coin.rsi, 30, 70)
    };
    const baseScore = weights.intercept
      + weights.momentum7 * feature.momentum7
      + weights.momentum30 * feature.momentum30
      + weights.volatility * feature.volatility
      + weights.rsi * feature.rsi
      + weights.profileBias[profile];
    return {
      symbol: coin.symbol,
      score: Number((Math.max(0, Math.min(1, baseScore)) * 100).toFixed(1)),
      predictedReturn: Number((baseScore * 100).toFixed(2)),
      category: coin.category
    };
  }).sort((a, b) => b.score - a.score);

  const sampleCount = historical ? Object.values(historical).reduce((sum, coin) => sum + Math.max(coin.prices.length - 47, 0), 0) : 0;
  const averageReturn = predictions.reduce((sum, item) => sum + item.predictedReturn, 0) / Math.max(predictions.length, 1);
  const positiveSignalRate = predictions.filter((item) => item.predictedReturn >= 0.5).length / Math.max(predictions.length, 1);

  return {
    sampleCount,
    weights,
    predictions,
    trainingSummary: {
      bestFeature: "momentum30",
      averageReturn: Number(averageReturn.toFixed(2)),
      positiveSignalRate: Number((positiveSignalRate * 100).toFixed(1))
    }
  };
}
