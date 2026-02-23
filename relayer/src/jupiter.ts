import {
  Connection,
  Keypair,
  PublicKey,
  VersionedTransaction,
} from '@solana/web3.js';

export interface JupiterQuote {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  priceImpactPct: string;
  routePlan: any[];
  contextSlot: number;
  timeTaken: number;
}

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
  signature: string;
  recovery_id: number;
}

export async function fetchJupiterQuote(
  payload: any,
): Promise<JupiterQuote> {
  const jupiterApiUrl = process.env.JUPITER_API_URL || 'https://quote-api.jup.ag/v6';
  
  const params = new URLSearchParams({
    inputMint: payload.mint,
    outputMint: payload.target,
    amount: payload.amount.toString(),
    slippageBps: '50', // 0.5% slippage
    onlyDirectRoutes: 'false',
    asLegacyTransaction: 'false',
  });

  const response = await fetch(`${jupiterApiUrl}/quote?${params}`);
  
  if (!response.ok) {
    throw new Error(`Jupiter API error: ${response.statusText}`);
  }

  return await response.json();
}

export async function buildJupiterSwapTransaction(
  connection: Connection,
  relayerKeypair: Keypair,
  request: TapRequest,
  quote: JupiterQuote,
  programId: PublicKey,
): Promise<VersionedTransaction> {
  // Get swap transaction from Jupiter
  const jupiterSwapUrl = process.env.JUPITER_API_URL || 'https://quote-api.jup.ag/v6';
  
  const swapResponse = await fetch(`${jupiterSwapUrl}/swap`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      quoteResponse: quote,
      userPublicKey: relayerKeypair.publicKey.toString(),
      wrapAndUnwrapSol: true,
      dynamicComputeUnitLimit: true,
      prioritizationFeeLamports: 'auto',
    }),
  });

  if (!swapResponse.ok) {
    throw new Error(`Jupiter swap API error: ${swapResponse.statusText}`);
  }

  const swapData = await swapResponse.json();
  
  // Deserialize the transaction
  const swapTransactionBuf = Buffer.from(swapData.swapTransaction, 'base64');
  const transaction = VersionedTransaction.deserialize(swapTransactionBuf);
  
  // Sign with relayer
  transaction.sign([relayerKeypair]);
  
  return transaction;
}
