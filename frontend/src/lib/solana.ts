import { Connection, PublicKey, Commitment } from '@solana/web3.js';

const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://api.devnet.solana.com';
const PROGRAM_ID = process.env.NEXT_PUBLIC_PROGRAM_ID || 'Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS';

export const connection = new Connection(RPC_URL, 'confirmed' as Commitment);

export const PROGRAM_ID_PUBKEY = new PublicKey(PROGRAM_ID);

export async function getTokenAccountBalance(
  tokenAccount: PublicKey,
): Promise<number> {
  try {
    const balance = await connection.getTokenAccountBalance(tokenAccount);
    return parseInt(balance.value.amount);
  } catch (error) {
    console.error('Error fetching token balance:', error);
    return 0;
  }
}

export async function getAccountInfo(account: PublicKey) {
  try {
    return await connection.getAccountInfo(account);
  } catch (error) {
    console.error('Error fetching account info:', error);
    return null;
  }
}

export async function confirmTransaction(
  signature: string,
  commitment: Commitment = 'confirmed',
): Promise<void> {
  await connection.confirmTransaction(signature, commitment);
}

export function getExplorerUrl(signature: string, cluster: string = 'devnet'): string {
  return `https://solscan.io/tx/${signature}?cluster=${cluster}`;
}
