'use client';

import { useState, useEffect } from 'react';
import { PublicKey } from '@solana/web3.js';
import { getTokenAccountBalance } from '@/lib/solana';

interface VaultCardProps {
  vaultAta: PublicKey;
  dailyLimit: number;
  dailySpend: number;
  frozen: boolean;
  onFreeze: () => void;
  onDeposit: () => void;
}

export function VaultCard({
  vaultAta,
  dailyLimit,
  dailySpend,
  frozen,
  onFreeze,
  onDeposit,
}: VaultCardProps) {
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const bal = await getTokenAccountBalance(vaultAta);
        setBalance(bal);
      } catch (error) {
        console.error('Error fetching balance:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBalance();
    const interval = setInterval(fetchBalance, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, [vaultAta]);

  const dailyLimitPercent = dailyLimit > 0 ? (dailySpend / dailyLimit) * 100 : 0;

  return (
    <div className="vault-card p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-4">Vault Status</h2>
      
      <div className="mb-4">
        <p className="text-gray-600">Balance</p>
        <p className="text-3xl font-bold">
          {loading ? 'Loading...' : `${(balance / 1e6).toFixed(2)}`}
        </p>
      </div>

      <div className="mb-4">
        <div className="flex justify-between mb-2">
          <p className="text-gray-600">Daily Limit</p>
          <p className="font-semibold">
            {dailySpend.toLocaleString()} / {dailyLimit.toLocaleString()}
          </p>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2.5">
          <div
            className={`h-2.5 rounded-full ${
              dailyLimitPercent >= 100 ? 'bg-red-500' : 'bg-blue-500'
            }`}
            style={{ width: `${Math.min(dailyLimitPercent, 100)}%` }}
          />
        </div>
      </div>

      <div className="mb-4">
        <p className={`text-sm font-semibold ${frozen ? 'text-red-600' : 'text-green-600'}`}>
          Status: {frozen ? 'Frozen' : 'Active'}
        </p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={onDeposit}
          className="flex-1 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Deposit
        </button>
        <button
          onClick={onFreeze}
          className="flex-1 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          {frozen ? 'Unfreeze' : 'Freeze'}
        </button>
      </div>
    </div>
  );
}
