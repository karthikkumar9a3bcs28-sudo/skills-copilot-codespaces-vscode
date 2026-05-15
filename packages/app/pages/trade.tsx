import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ethers } from "ethers";

const PAIRS = [
  { symbol: "BTC/USDT", price: "59,400" },
  { symbol: "ETH/USDT", price: "3,760" },
  { symbol: "SOL/USDT", price: "120" },
  { symbol: "MATIC/USDT", price: "0.90" },
  { symbol: "DOGE/USDT", price: "0.06" }
];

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

export default function TradePage() {
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [symbol, setSymbol] = useState("BTC/USDT");
  const [amount, setAmount] = useState("100");
  const [status, setStatus] = useState("Connect a wallet and choose a pair to trade.");

  useEffect(() => {
    setWallet(loadWallet());
  }, []);

  const walletAddress = useMemo(() => wallet?.address ?? "", [wallet]);

  const executeTrade = async () => {
    if (!wallet) {
      setStatus("Create a wallet first on the Wallet page.");
      return;
    }
    setStatus(`Order submitted: Buy ${amount} USDT worth of ${symbol}.`);
    await new Promise((resolve) => setTimeout(resolve, 700));
    setStatus(`Trade confirmed: ${symbol} order completed.`);
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Step 2</p>
          <h1>Trading Floor</h1>
          <p>A Binance-style trading page with active pair selection and order placement.</p>
        </div>
        <div className="page-actions">
          <Link href="/wallet" className="button button-secondary">Back to Wallet</Link>
          <Link href="/social" className="button">Go to Social Feed</Link>
        </div>
      </div>

      <div className="trade-grid">
        <section className="card trade-card">
          <h2>Order ticket</h2>
          <label>Trading pair</label>
          <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
            {PAIRS.map((pair) => (
              <option key={pair.symbol} value={pair.symbol}>{pair.symbol}</option>
            ))}
          </select>

          <label>Amount USDT</label>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} />

          <button className="button" onClick={executeTrade}>Buy {symbol.split("/")[0]}</button>
          <p className="trade-status">{status}</p>
        </section>

        <section className="card market-card">
          <h2>Market pairs</h2>
          <div className="market-list">
            {PAIRS.map((pair) => (
              <div key={pair.symbol} className="market-row">
                <strong>{pair.symbol}</strong>
                <span>${pair.price}</span>
              </div>
            ))}
          </div>

          <div className="wallet-box">
            <h3>Wallet</h3>
            {wallet ? (
              <p>{walletAddress}</p>
            ) : (
              <p className="hint">No wallet connected. Go to Wallet first.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
