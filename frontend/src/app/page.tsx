'use client';

import { useState, useEffect, useMemo } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
import { PublicKey, SystemProgram } from '@solana/web3.js';
import { VaultCard } from '@/components/VaultCard';
import { NFCTap } from '@/components/NFCTap';
import { MockNFC } from '@/components/MockNFC';
import { Payload, serializePayload } from '@/lib/nfc';
import { PROGRAM_ID_PUBKEY, connection } from '@/lib/solana';
import { getExplorerUrl } from '@/lib/solana';

const RELAYER_URL = process.env.NEXT_PUBLIC_RELAYER_URL || 'http://localhost:3001';

export default function Home() {
  const { publicKey } = useWallet();
  const { connection: walletConnection } = useConnection();
  const [vaultRegistry, setVaultRegistry] = useState<PublicKey | null>(null);
  const [vaultAta, setVaultAta] = useState<PublicKey | null>(null);
  const [dailyLimit, setDailyLimit] = useState<number>(1000000); // 1 token with 6 decimals
  const [dailySpend, setDailySpend] = useState<number>(0);
  const [frozen, setFrozen] = useState<boolean>(false);
  const [nonce, setNonce] = useState<number>(0);
  const [useMockNFC, setUseMockNFC] = useState<boolean>(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Derive vault registry PDA
  const deriveVaultPDA = async (chipPubkey: Uint8Array) => {
    if (!publicKey) return null;
    
    const [pda] = await PublicKey.findProgramAddress(
      [
        Buffer.from('vault'),
        publicKey.toBuffer(),
        Buffer.from(chipPubkey),
      ],
      PROGRAM_ID_PUBKEY
    );
    
    return pda;
  };

  // Build payload for tap
  const buildPayload = (action: number, mint: PublicKey, amount: number, target: PublicKey): Payload => {
    return {
      program_id: PROGRAM_ID_PUBKEY,
      cluster_id: 1, // devnet
      action,
      mint,
      amount,
      target,
      nonce,
      timestamp: Math.floor(Date.now() / 1000),
    };
  };

  // Handle NFC tap (real or mock)
  const handleNFCTap = async (signature: Uint8Array, recoveryId: number, payload: Payload) => {
    try {
      const response = await fetch(`${RELAYER_URL}/tap`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          payload: {
            program_id: payload.program_id.toString(),
            cluster_id: payload.cluster_id,
            action: payload.action,
            mint: payload.mint.toString(),
            amount: payload.amount,
            target: payload.target.toString(),
            nonce: payload.nonce,
            timestamp: payload.timestamp,
          },
          signature: Array.from(signature).map(b => b.toString(16).padStart(2, '0')).join(''),
          recovery_id: recoveryId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Relayer error');
      }

      const result = await response.json();
      
      // Wait for confirmation
      await connection.confirmTransaction(result.signature, 'confirmed');
      
      setToast({
        message: `Transaction confirmed! ${getExplorerUrl(result.signature)}`,
        type: 'success',
      });
      
      // Update nonce
      setNonce(n => n + 1);
    } catch (error: any) {
      setToast({
        message: error.message || 'Transaction failed',
        type: 'error',
      });
    }
  };

  // Initialize vault
  const initializeVault = async () => {
    if (!publicKey) {
      alert('Please connect your wallet');
      return;
    }

    // For demo, we'll use a mock chip pubkey
    // In production, this would come from the NFC chip
    const mockChipPubkey = new Uint8Array(64).fill(0); // Placeholder
    
    try {
      // Call init_vault instruction
      // This is simplified - actual implementation would use Anchor client
      setToast({
        message: 'Vault initialization would be called here',
        type: 'success',
      });
    } catch (error: any) {
      setToast({
        message: error.message || 'Failed to initialize vault',
        type: 'error',
      });
    }
  };

  // Emergency freeze
  const handleFreeze = async () => {
    if (!publicKey) {
      alert('Please connect your wallet');
      return;
    }

    try {
      // Call emergency_freeze instruction
      // This is simplified - actual implementation would use Anchor client
      setFrozen(!frozen);
      setToast({
        message: frozen ? 'Vault unfrozen' : 'Vault frozen',
        type: 'success',
      });
    } catch (error: any) {
      setToast({
        message: error.message || 'Failed to freeze vault',
        type: 'error',
      });
    }
  };

  // Example transfer payload
  const transferPayload = useMemo(() => {
    if (!vaultAta) return null;
    // Use a test token mint and target
    const testMint = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'); // USDC devnet
    const testTarget = new PublicKey('11111111111111111111111111111111'); // Placeholder
    return buildPayload(0, testMint, 100000, testTarget);
  }, [vaultAta, nonce]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-500 to-blue-600 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8 text-center">
          NFC Smart Vault
        </h1>

        <div className="mb-4 flex justify-end">
          <WalletMultiButton />
        </div>

        {!publicKey ? (
          <div className="bg-white rounded-lg p-8 text-center">
            <p className="text-xl mb-4">Please connect your wallet to continue</p>
            <p className="text-gray-600">Use the button above to connect</p>
          </div>
        ) : (
          <div className="space-y-6">
            <VaultCard
              vaultAta={vaultAta || new PublicKey('11111111111111111111111111111111')}
              dailyLimit={dailyLimit}
              dailySpend={dailySpend}
              frozen={frozen}
              onFreeze={handleFreeze}
              onDeposit={() => setToast({ message: 'Deposit functionality', type: 'info' as any })}
            />

            <div className="bg-white rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">NFC Tap</h2>
              
              <div className="mb-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={useMockNFC}
                    onChange={(e) => setUseMockNFC(e.target.checked)}
                  />
                  Use Mock NFC (Demo Mode)
                </label>
              </div>

              {useMockNFC && transferPayload ? (
                <MockNFC
                  payload={transferPayload}
                  onSign={(sig, recId) => handleNFCTap(sig, recId, transferPayload)}
                />
              ) : transferPayload ? (
                <NFCTap
                  payload={transferPayload}
                  relayerUrl={RELAYER_URL}
                  onSuccess={(sig) => {
                    setToast({
                      message: `Success! ${getExplorerUrl(sig)}`,
                      type: 'success',
                    });
                  }}
                  onError={(err) => {
                    setToast({
                      message: err,
                      type: 'error',
                    });
                  }}
                />
              ) : (
                <p className="text-gray-600">Initialize vault first</p>
              )}
            </div>

            {!vaultRegistry && (
              <div className="bg-white rounded-lg p-6">
                <button
                  onClick={initializeVault}
                  className="w-full px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                >
                  Initialize Vault
                </button>
              </div>
            )}
          </div>
        )}

        {toast && (
          <div
            className={`fixed bottom-4 right-4 p-4 rounded-lg shadow-lg ${
              toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'
            } text-white`}
          >
            <p>{toast.message}</p>
            <button
              onClick={() => setToast(null)}
              className="mt-2 text-sm underline"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
