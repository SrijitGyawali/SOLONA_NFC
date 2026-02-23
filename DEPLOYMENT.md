# Deployment Guide

## Quick Start for Hackathon Demo

### 1. Anchor Program Deployment

```bash
cd program

# Build the program
anchor build

# Deploy to devnet
anchor deploy --provider.cluster devnet

# Note the program ID from the output and update:
# - program/src/lib.rs (declare_id!)
# - program/Anchor.toml
# - relayer/.env (PROGRAM_ID)
# - frontend/.env.local (NEXT_PUBLIC_PROGRAM_ID)
```

### 2. Relayer Setup

```bash
cd relayer

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with:
# - RELAYER_PRIVATE_KEY: Your relayer wallet private key (as JSON array)
# - RPC_URL: Solana devnet RPC (e.g., https://api.devnet.solana.com)
# - PROGRAM_ID: Your deployed program ID
# - PORT: 3001 (default)
# - CORS_ORIGIN: http://localhost:3000

# Build and start
npm run build
npm start
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env.local file
echo "NEXT_PUBLIC_RPC_URL=https://api.devnet.solana.com" > .env.local
echo "NEXT_PUBLIC_PROGRAM_ID=YOUR_PROGRAM_ID_HERE" >> .env.local
echo "NEXT_PUBLIC_RELAYER_URL=http://localhost:3001" >> .env.local

# Start development server
npm run dev
```

## Testing the Demo

### Initialize Vault

1. Connect wallet in frontend
2. Click "Initialize Vault"
3. For demo, use Mock NFC to generate a test keypair
4. Note the chip public key (needed for vault initialization)

### Test Transfer

1. Deposit tokens to vault ATA (manual or via UI)
2. Use Mock NFC to simulate tap
3. Verify transaction on Solscan

### Test Daily Limit

1. Set a low daily limit
2. Attempt multiple transfers
3. Verify limit enforcement

### Test Freeze

1. Click "Emergency Freeze"
2. Attempt a tap
3. Verify VaultFrozen error

## Troubleshooting

### Program Build Errors

- Ensure Rust and Anchor are properly installed
- Check Cargo.toml dependencies
- Run `anchor clean` and rebuild

### Relayer Errors

- Verify RPC URL is accessible
- Check relayer wallet has SOL for fees
- Ensure PROGRAM_ID matches deployed program

### Frontend Errors

- Check wallet adapter is properly configured
- Verify environment variables are set
- Check browser console for errors

## Demo Checklist

- [ ] Program deployed to devnet
- [ ] Relayer running and funded
- [ ] Frontend accessible
- [ ] Wallet connection working
- [ ] Vault initialization successful
- [ ] Mock NFC keypair generated
- [ ] Transfer test successful
- [ ] Daily limit test successful
- [ ] Freeze test successful

## Notes for Judges

- Mock NFC is enabled by default for demo reliability
- All critical security fixes are implemented
- Rate limiting is active on relayer
- Transaction confirmations use 'confirmed' commitment for speed
