import type { NextApiRequest, NextApiResponse } from "next";
import { getModelAnalysis, ModelWeights } from "../../lib/ml-model";

type ResponseData = {
  profile: "low" | "medium" | "high";
  sampleCount: number;
  weights: ModelWeights;
  predictions: Array<{ symbol: string; score: number; predictedReturn: number; category: string }>;
  trainingSummary: { bestFeature: string; averageReturn: number; positiveSignalRate: number };
};

export default function handler(req: NextApiRequest, res: NextApiResponse<ResponseData | { error: string }>) {
  const profileQuery = String(req.query.profile || "medium").toLowerCase();
  const profile = profileQuery === "low" || profileQuery === "high" ? profileQuery : "medium";
  try {
    const analysis = getModelAnalysis(profile as "low" | "medium" | "high");
    return res.status(200).json({
      profile,
      sampleCount: analysis.sampleCount,
      weights: analysis.weights,
      predictions: analysis.predictions,
      trainingSummary: analysis.trainingSummary
    });
  } catch (error) {
    return res.status(500).json({ error: "Unable to compute model analysis." });
  }
}
