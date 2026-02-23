import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { rateLimiter } from './rateLimiter';
import { buildTransaction, submitTransaction, TapRequest } from './transaction';
import { fetchJupiterQuote, buildJupiterSwapTransaction } from './jupiter';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Solana connection
const connection = new Connection(
  process.env.RPC_URL || 'https://api.devnet.solana.com',
  'confirmed'
);

// Initialize relayer keypair
const relayerKeypair = Keypair.fromSecretKey(
  Buffer.from(JSON.parse(process.env.RELAYER_PRIVATE_KEY || '[]'))
);

const PROGRAM_ID = new PublicKey(
  process.env.PROGRAM_ID || 'Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS'
);

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use(rateLimiter); // Critical Fix #10: Rate limiting

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Main tap endpoint
app.post('/tap', async (req: Request, res: Response) => {
  try {
    const request: TapRequest = req.body;

    // Validate request
    if (!request.payload || !request.signature || request.recovery_id === undefined) {
      return res.status(400).json({ error: 'Invalid request format' });
    }

    // Pre-validate timestamp
    const now = Math.floor(Date.now() / 1000);
    const timeDiff = now - request.payload.timestamp;
    
    if (timeDiff < 0 || timeDiff > 300) {
      return res.status(400).json({ 
        error: 'StaleTimestamp',
        message: 'Timestamp is stale or invalid' 
      });
    }

    // Fetch registry to check nonce
    // Note: In production, you'd derive the PDA and fetch the registry account
    // For now, this is a placeholder
    
    // Build transaction
    let transaction;
    if (request.payload.action === 1) {
      // Swap action - fetch Jupiter quote and build swap transaction
      const quote = await fetchJupiterQuote(request.payload);
      transaction = await buildJupiterSwapTransaction(
        connection,
        relayerKeypair,
        request,
        quote,
        PROGRAM_ID
      );
    } else {
      // Transfer action
      transaction = await buildTransaction(
        connection,
        relayerKeypair,
        request,
        PROGRAM_ID
      );
    }

    // Submit transaction
    const signature = await submitTransaction(connection, transaction);

    res.json({
      success: true,
      signature,
      explorerUrl: `https://solscan.io/tx/${signature}?cluster=devnet`,
    });
  } catch (error: any) {
    console.error('Error processing tap:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Relayer server running on port ${PORT}`);
  console.log(`RPC: ${process.env.RPC_URL || 'https://api.devnet.solana.com'}`);
  console.log(`Program ID: ${PROGRAM_ID.toString()}`);
});
