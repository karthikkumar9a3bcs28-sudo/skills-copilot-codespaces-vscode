import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { ethers } from "ethers";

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

function saveWallet(wallet: WalletState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("dappWallet", JSON.stringify(wallet));
}

export default function WalletPage() {
  const router = useRouter();
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [status, setStatus] = useState("Create a wallet to begin the demo.");

  useEffect(() => {
    setWallet(loadWallet());
  }, []);

  const createWallet = () => {
    const randomWallet = ethers.Wallet.createRandom();
    const newWallet = {
      address: randomWallet.address,
      mnemonic: randomWallet.mnemonic?.phrase ?? "",
      privateKey: randomWallet.privateKey
    };
    saveWallet(newWallet);
    setWallet(newWallet);
    setStatus("Wallet created. You can now continue to trading.");
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Step 1</p>
          <h1>Wallet Creation</h1>
          <p>Create a wallet first, then continue to the trading and social sections.</p>
        </div>
        <div className="page-actions">
          <button className="button" onClick={createWallet}>Create Wallet</button>
          <button className="button button-secondary" onClick={() => router.push("/trade")}>Go to Trading</button>
        </div>
      </div>

      <section className="card">
        <h2>Wallet status</h2>
        <p>{status}</p>
        {wallet ? (
          <>
            <p><strong>Address:</strong> {wallet.address}</p>
            <label>Secret recovery phrase</label>
            <textarea readOnly value={wallet.mnemonic} rows={3} />
            <p className="hint">Your wallet is saved in local storage for the demo.</p>
          </>
        ) : (
          <p>No wallet created yet. Press the button above to generate a new wallet.</p>
        )}
      </section>

      <section className="card">
        <h2>Next step</h2>
        <p>Once your wallet is created, open the trading page to place a swap order.</p>
        <div className="nav-links">
          <button className="button button-sm" onClick={() => router.push("/trade")}>Open Trading</button>
          <button className="button button-sm" onClick={() => router.push("/social")}>Open Social Feed</button>
        </div>
      </section>
    </div>
  );
}
