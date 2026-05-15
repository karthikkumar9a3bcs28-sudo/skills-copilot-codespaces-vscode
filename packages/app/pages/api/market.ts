import fs from "fs";
import path from "path";
import type { NextApiRequest, NextApiResponse } from "next";
import { getMarketSummary, MarketHistorical, MarketSummary } from "../../lib/market-data";

function loadHistoricalData(): Record<string, MarketHistorical> | undefined {
  const filePath = path.resolve(process.cwd(), "../../data/historical.json");
  if (!fs.existsSync(filePath)) return undefined;
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw) as Record<string, MarketHistorical>;
  } catch {
    return undefined;
  }
}

export default function handler(req: NextApiRequest, res: NextApiResponse<MarketSummary | { error: string }>) {
  const profileQuery = String(req.query.profile || "medium").toLowerCase();
  const profile = profileQuery === "low" || profileQuery === "high" ? profileQuery : "medium";

  try {
    const historical = loadHistoricalData();
    const summary = getMarketSummary(profile as "low" | "medium" | "high", historical);
    return res.status(200).json(summary);
  } catch (error) {
    return res.status(500).json({ error: "Unable to generate market summary" });
  }
}
