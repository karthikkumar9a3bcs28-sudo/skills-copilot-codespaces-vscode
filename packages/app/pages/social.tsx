import { useEffect, useState } from "react";
import Link from "next/link";

type WalletState = {
  address: string;
  mnemonic: string;
  privateKey: string;
};

function loadWallet(): WalletState | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem("dappWallet");
  return raw ? JSON.parse(raw) as WalletState : null;
}

export default function SocialPage() {
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [feed, setFeed] = useState<Array<{ id: number; author: string; caption: string }>>([
    { id: 1, author: "MarketBot", caption: "Bullish breakout on BTC — watch the 58k resistance." },
    { id: 2, author: "AlphaTrader", caption: "ETH momentum is heating up. Time to allocate." }
  ]);
  const [status, setStatus] = useState("Share signals and browse market posts.");

  useEffect(() => {
    setWallet(loadWallet());
  }, []);

  const postSignal = () => {
    if (!wallet) {
      setStatus("Create a wallet first before posting to the feed.");
      return;
    }
    const nextId = feed.length + 1;
    setFeed([{ id: nextId, author: "You", caption: "Live demo market signal: buy the dip with your bot." }, ...feed]);
    setStatus("Signal posted to the feed.");
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Step 3</p>
          <h1>Social Feed</h1>
          <p>An Instagram-style feed for trading signals and market commentary.</p>
        </div>
        <div className="page-actions">
          <Link href="/trade" className="button button-secondary">Back to Trading</Link>
          <Link href="/wallet" className="button">Wallet</Link>
        </div>
      </div>

      <section className="card">
        <div className="social-header">
          <div>
            <strong>{wallet ? "Connected wallet" : "No wallet"}</strong>
            <p>{wallet ? wallet.address : "Create a wallet to post signals."}</p>
          </div>
          <button className="button" onClick={postSignal}>Post Signal</button>
        </div>
        <p className="hint">{status}</p>
      </section>

      <div className="social-feed">
        {feed.map((post) => (
          <article key={post.id} className="social-card">
            <div className="social-top">
              <div className="profile-avatar">{post.author.slice(0, 2).toUpperCase()}</div>
              <div>
                <strong>{post.author}</strong>
                <p>Trading community</p>
              </div>
            </div>
            <div className="social-image" />
            <div className="social-caption">
              <p>{post.caption}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
