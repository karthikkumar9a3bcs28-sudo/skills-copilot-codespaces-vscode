import { useEffect, useState } from "react";
import Link from "next/link";

type Prediction = {
  symbol: string;
  score: number;
  predictedReturn: number;
  category: string;
};

type ModelResponse = {
  profile: "low" | "medium" | "high";
  sampleCount: number;
  weights: Record<string, number | Record<string, number>>;
  predictions: Prediction[];
  trainingSummary: { bestFeature: string; averageReturn: number; positiveSignalRate: number };
};

export default function AnalyticsPage() {
  const [data, setData] = useState<ModelResponse | null>(null);
  const [profile, setProfile] = useState("medium");

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/model?profile=${profile}`);
      const json = await res.json();
      setData(json);
    }
    load();
  }, [profile]);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Live ML insights</p>
          <h1>Trading model analytics</h1>
          <p>Inspect the dataset, model weights, and live predictions used by the trading bot.</p>
        </div>
        <div className="page-actions">
          <Link href="/" className="button button-secondary">Home</Link>
          <Link href="/trade" className="button">Open Trading</Link>
        </div>
      </div>

      <section className="card">
        <label>Risk profile</label>
        <select value={profile} onChange={(e) => setProfile(e.target.value)}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </section>

      <section className="card">
        <h2>Model summary</h2>
        <p>Dataset samples: <strong>{data?.sampleCount ?? "—"}</strong></p>
        <p>Best feature: <strong>{data?.trainingSummary.bestFeature ?? "—"}</strong></p>
        <p>Average model return: <strong>{data?.trainingSummary.averageReturn ?? "—"}%</strong></p>
        <p>Positive signal rate: <strong>{data?.trainingSummary.positiveSignalRate ?? "—"}%</strong></p>
      </section>

      <section className="card">
        <h2>Model weights</h2>
        <div className="weight-grid">
          {data && Object.entries(data.weights).map(([key, value]) => (
            <div key={key} className="weight-card">
              <strong>{key}</strong>
              {typeof value === "number" ? (
                <p>{value.toFixed(3)}</p>
              ) : (
                <div className="nested-weights">
                  {Object.entries(value).map(([subKey, subValue]) => (
                    <p key={subKey}>{subKey}: {subValue.toFixed(3)}</p>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Live predictions</h2>
        <div className="prediction-grid">
          {data?.predictions.map((item) => (
            <div key={item.symbol} className="prediction-card">
              <h3>{item.symbol}</h3>
              <p>Score: {item.score}</p>
              <p>Predicted return: {item.predictedReturn}%</p>
              <p>Category: {item.category}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
