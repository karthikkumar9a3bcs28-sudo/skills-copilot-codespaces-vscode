import Link from "next/link";

export default function Home() {
  return (
    <div className="container">
      <header className="hero">
        <div>
          <p className="eyebrow">Demo Flow</p>
          <h1>Trade like Binance. Share like Instagram.</h1>
          <p className="hero-copy">
            Start by creating a wallet, then jump to the trading floor and social feed. Each step is a separate page so the experience feels like a real app.
          </p>
          <div className="hero-buttons">
            <Link href="/wallet" className="button">Create Wallet</Link>
            <Link href="/analytics" className="button button-secondary">Explore ML Model</Link>
          </div>
        </div>
      </header>

      <section className="steps">
        <div className="step-card">
          <span className="step-badge">1</span>
          <h2>Wallet Setup</h2>
          <p>Create a secure wallet, store your mnemonic, and move to the next step automatically.</p>
          <Link href="/wallet" className="button button-sm">Start Wallet Setup</Link>
        </div>
        <div className="step-card">
          <span className="step-badge">2</span>
          <h2>Trading Dashboard</h2>
          <p>Use a Binance-style order ticket, choose a market, and execute swaps from your wallet.</p>
          <Link href="/trade" className="button button-sm">Open Trading</Link>
        </div>
        <div className="step-card">
          <span className="step-badge">3</span>
          <h2>Social Feed</h2>
          <p>Post and browse market signals with an Instagram-inspired feed.</p>
          <Link href="/social" className="button button-sm">View Feed</Link>
        </div>
        <div className="step-card">
          <span className="step-badge">4</span>
          <h2>Model Analytics</h2>
          <p>Inspect the live trading model, dataset summary, and prediction scores.</p>
          <Link href="/analytics" className="button button-sm">View Model</Link>
        </div>
      </section>

      <section className="info-grid">
        <div className="card">
          <h3>Multi-page flow</h3>
          <p>Each page now represents a real app section: wallet creation, trading, social activity, and model analytics.</p>
        </div>
        <div className="card">
          <h3>Wallet-first experience</h3>
          <p>Your wallet is the first step. Trading and posting require an active wallet state.</p>
        </div>
        <div className="card">
          <h3>Live model demo</h3>
          <p>Browse dataset-driven predictions and see the weights that power bot trading recommendations.</p>
        </div>
      </section>
    </div>
  );
}
