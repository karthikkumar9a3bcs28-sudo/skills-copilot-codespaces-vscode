import fs from "fs";
import path from "path";

const coins = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin", binanceSymbol: "BTCUSDT" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum", binanceSymbol: "ETHUSDT" },
  { id: "solana", symbol: "SOL", name: "Solana", binanceSymbol: "SOLUSDT" },
  { id: "matic-network", symbol: "MATIC", name: "Polygon", binanceSymbol: "MATICUSDT" },
  { id: "dogecoin", symbol: "DOGE", name: "Dogecoin", binanceSymbol: "DOGEUSDT" },
  { id: "shiba-inu", symbol: "SHIB", name: "Shiba Inu", binanceSymbol: "SHIBUSDT" }
];

const OUTPUT_PATH = path.resolve(__dirname, "../../data/historical.json");

async function fetchData(binanceSymbol: string) {
  const url = `https://api.binance.com/api/v3/klines?symbol=${binanceSymbol}&interval=1d&limit=365`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
      "Accept": "application/json"
    }
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${binanceSymbol}: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

function normalizeData(raw: any[]) {
  return {
    prices: Array.isArray(raw) ? raw.map((row: any[]) => ({ timestamp: row[0], price: Number(row[4]) })) : [],
    volumes: Array.isArray(raw) ? raw.map((row: any[]) => ({ timestamp: row[0], volume: Number(row[5]) })) : [],
    marketCaps: []
  };
}

async function main() {
  const dataset: Record<string, any> = {};

  for (const coin of coins) {
    process.stdout.write(`Fetching historical data for ${coin.symbol}... `);
    const raw = await fetchData(coin.binanceSymbol);
    dataset[coin.symbol] = {
      symbol: coin.symbol,
      name: coin.name,
      ...normalizeData(raw)
    };
    console.log("done");
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  const dataDir = path.dirname(OUTPUT_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(dataset, null, 2));
  console.log(`Saved historical data to ${OUTPUT_PATH}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
