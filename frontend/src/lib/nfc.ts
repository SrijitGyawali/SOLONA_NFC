import { PublicKey } from '@solana/web3.js';
import { serialize } from 'borsh';

export interface Payload {
  program_id: PublicKey;
  cluster_id: number;
  action: number; // 0 = transfer, 1 = swap
  mint: PublicKey;
  amount: number;
  target: PublicKey;
  nonce: number;
  timestamp: number;
}

export class PayloadSchema {
  program_id: Uint8Array;
  cluster_id: number;
  action: number;
  mint: Uint8Array;
  amount: number;
  target: Uint8Array;
  nonce: number;
  timestamp: number;

  constructor(payload: Payload) {
    this.program_id = payload.program_id.toBytes();
    this.cluster_id = payload.cluster_id;
    this.action = payload.action;
    this.mint = payload.mint.toBytes();
    this.amount = payload.amount;
    this.target = payload.target.toBytes();
    this.nonce = payload.nonce;
    this.timestamp = payload.timestamp;
  }
}

// Borsh schema for serialization
const payloadSchema = new Map([
  [
    PayloadSchema,
    {
      kind: 'struct',
      fields: [
        ['program_id', [32]],
        ['cluster_id', 'u8'],
        ['action', 'u8'],
        ['mint', [32]],
        ['amount', 'u64'],
        ['target', [32]],
        ['nonce', 'u64'],
        ['timestamp', 'i64'],
      ],
    },
  ],
]);

export function serializePayload(payload: Payload): Uint8Array {
  const schema = new PayloadSchema(payload);
  return serialize(payloadSchema, schema);
}

export async function readNFCChip(): Promise<{ signature: Uint8Array; recoveryId: number }> {
  if (!('NDEFReader' in window)) {
    throw new Error('Web NFC API is not supported in this browser');
  }

  const reader = new (window as any).NDEFReader();
  
  return new Promise((resolve, reject) => {
    reader.onreading = async (event: any) => {
      try {
        // Read the signature from the NFC chip
        // This is a simplified version - actual implementation would
        // communicate with the chip via APDU commands
        const message = event.message;
        const record = message.records[0];
        
        // Parse signature and recovery ID from NFC data
        // Format: [64 bytes signature][1 byte recovery_id]
        const data = new Uint8Array(record.data);
        const signature = data.slice(0, 64);
        const recoveryId = data[64];
        
        resolve({ signature, recoveryId });
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = (error: any) => {
      reject(new Error(`NFC read error: ${error.message}`));
    };

    reader.scan().catch(reject);
  });
}

export function isNFCSupported(): boolean {
  return 'NDEFReader' in window;
}
