'use client';

import { useState, useEffect } from 'react';
import { secp256k1 } from '@noble/secp256k1';
import { PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import { Payload, serializePayload } from '@/lib/nfc';
import { keccak256 } from '@noble/hashes/sha3';

interface MockNFCProps {
  onSign: (signature: Uint8Array, recoveryId: number) => void;
  payload: Payload;
}

export function MockNFC({ onSign, payload }: MockNFCProps) {
  const [privateKey, setPrivateKey] = useState<Uint8Array | null>(null);
  const [publicKey, setPublicKey] = useState<string>('');

  // Load keypair on mount
  useEffect(() => {
    const storedPrivKey = localStorage.getItem('mock_nfc_private_key');
    const storedPubKey = localStorage.getItem('mock_nfc_public_key');
    
    if (storedPrivKey && storedPubKey) {
      const privKey = new Uint8Array(storedPrivKey.split(',').map(Number));
      setPrivateKey(privKey);
      setPublicKey(storedPubKey);
    }
  }, []);

  // Generate or load test keypair
  const generateKeypair = () => {
    // Generate a random private key for testing
    const privKey = secp256k1.utils.randomPrivateKey();
    const pubKey = secp256k1.getPublicKey(privKey, false); // uncompressed for 64 bytes
    
    setPrivateKey(privKey);
    const pubKeyStr = bs58.encode(pubKey);
    setPublicKey(pubKeyStr);
    
    // Store in localStorage for persistence
    localStorage.setItem('mock_nfc_private_key', Array.from(privKey).join(','));
    localStorage.setItem('mock_nfc_public_key', pubKeyStr);
  };

  const signPayload = async () => {
    if (!privateKey) {
      alert('Please generate or load a keypair first');
      return;
    }

    try {
      // Serialize payload
      const payloadBytes = serializePayload(payload);
      
      // Hash with keccak256
      const hash = keccak256(payloadBytes);
      
      // Sign with secp256k1 (low-S enforced by @noble/secp256k1)
      const signature = secp256k1.sign(hash, privateKey);
      
      // Extract signature and recovery ID
      const sigBytes = signature.toCompactRawBytes();
      const recoveryId = signature.recovery || 0;
      
      onSign(sigBytes, recoveryId);
    } catch (error) {
      console.error('Error signing payload:', error);
      alert('Failed to sign payload');
    }
  };

  return (
    <div className="mock-nfc-container p-4 border rounded-lg">
      <h3 className="text-lg font-semibold mb-4">Mock NFC (Demo Fallback)</h3>
      
      {!privateKey ? (
        <button
          onClick={generateKeypair}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Generate Test Keypair
        </button>
      ) : (
        <div>
          <p className="text-sm text-gray-600 mb-2">
            Public Key: {publicKey.slice(0, 16)}...
          </p>
          <button
            onClick={signPayload}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
          >
            Simulate NFC Tap
          </button>
        </div>
      )}
    </div>
  );
}
