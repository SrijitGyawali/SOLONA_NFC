import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  VersionedTransaction,
  sendAndConfirmTransaction,
  SystemProgram,
} from '@solana/web3.js';
import bs58 from 'bs58';

export interface TapRequest {
  payload: {
    program_id: string;
    cluster_id: number;
    action: number;
    mint: string;
    amount: number;
    target: string;
    nonce: number;
    timestamp: number;
  };
  signature: string; // base64 encoded [u8; 64]
  recovery_id: number;
}

export interface RegistryData {
  chip_pubkey: number[];
  owner_sol: string;
  nonce: number;
  daily_limit: number;
  daily_spend: number;
  last_day: number;
  frozen: boolean;
  vault_bump: number;
  token_mint: string;
}

export async function buildTransaction(
  connection: Connection,
  relayerKeypair: Keypair,
  request: TapRequest,
  programId: PublicKey,
): Promise<VersionedTransaction> {
  // Pre-validate timestamp (< 5 minutes)
  const now = Math.floor(Date.now() / 1000);
  const timeDiff = now - request.payload.timestamp;
  
  if (timeDiff < 0 || timeDiff > 300) {
    throw new Error('Timestamp is stale or invalid');
  }

  // Derive registry PDA
  const ownerSol = new PublicKey(request.payload.program_id); // This should come from registry
  const chipPubkey = Buffer.from(request.payload.program_id); // This should be the actual chip pubkey
  
  // For now, we'll need to fetch the registry to get the actual owner and chip_pubkey
  // This is a simplified version - in production, you'd fetch the registry account
  
  // Build instruction
  const instruction = {
    programId: programId,
    keys: [
      { pubkey: new PublicKey(''), isSigner: false, isWritable: true }, // registry
      { pubkey: new PublicKey(''), isSigner: false, isWritable: true }, // vault_ata
      { pubkey: new PublicKey(''), isSigner: false, isWritable: true }, // target_ata
      { pubkey: new PublicKey(''), isSigner: false, isWritable: false }, // token_program
      // ... other accounts
    ],
    data: Buffer.alloc(0), // Serialized instruction data
  };

  // Create versioned transaction
  const messageV0 = {
    header: {
      numRequiredSignatures: 1,
      numReadonlySignedAccounts: 0,
      numReadonlyUnsignedAccounts: 1,
    },
    recentBlockhash: (await connection.getLatestBlockhash()).blockhash,
    instructions: [instruction],
    addressTableLookups: [],
  };

  const transaction = new VersionedTransaction(messageV0);
  
  // Sign as fee-payer
  transaction.sign([relayerKeypair]);
  
  return transaction;
}

export async function submitTransaction(
  connection: Connection,
  transaction: VersionedTransaction,
): Promise<string> {
  const signature = await connection.sendTransaction(transaction, {
    skipPreflight: false,
    maxRetries: 3,
  });
  
  // Wait for confirmation
  await connection.confirmTransaction(signature, 'confirmed');
  
  return signature;
}

export async function fetchRegistry(
  connection: Connection,
  registryPda: PublicKey,
): Promise<RegistryData | null> {
  try {
    const accountInfo = await connection.getAccountInfo(registryPda);
    if (!accountInfo) {
      return null;
    }
    
    // Deserialize registry data (simplified - would need proper Borsh deserialization)
    // This is a placeholder - actual implementation would use Borsh
    return null;
  } catch (error) {
    console.error('Error fetching registry:', error);
    return null;
  }
}
