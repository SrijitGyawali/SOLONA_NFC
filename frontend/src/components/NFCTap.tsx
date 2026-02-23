'use client';

import { useState } from 'react';
import { PublicKey } from '@solana/web3.js';
import { Payload, readNFCChip, isNFCSupported, serializePayload } from '@/lib/nfc';
import { confirmTransaction, getExplorerUrl } from '@/lib/solana';

interface NFCTapProps {
  payload: Payload;
  relayerUrl: string;
  onSuccess: (signature: string) => void;
  onError: (error: string) => void;
}

export function NFCTap({ payload, relayerUrl, onSuccess, onError }: NFCTapProps) {
  const [isReading, setIsReading] = useState(false);
  const [status, setStatus] = useState<string>('');

  const handleTap = async () => {
    if (!isNFCSupported()) {
      onError('Web NFC API is not supported in this browser');
      return;
    }

    setIsReading(true);
    setStatus('Reading NFC chip...');

    try {
      // Read signature from NFC chip
      const { signature, recoveryId } = await readNFCChip();
      
      setStatus('Sending to relayer...');
      
      // Send to relayer
      const response = await fetch(`${relayerUrl}/tap`, {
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
      setStatus('Confirming transaction...');
      
      // Wait for confirmation
      await confirmTransaction(result.signature);
      
      setStatus('Transaction confirmed!');
      onSuccess(result.signature);
    } catch (error: any) {
      console.error('NFC tap error:', error);
      onError(error.message || 'Failed to process NFC tap');
    } finally {
      setIsReading(false);
    }
  };

  return (
    <div className="nfc-tap-container">
      <button
        onClick={handleTap}
        disabled={isReading}
        className="px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isReading ? status : 'Tap NFC Chip'}
      </button>
    </div>
  );
}
