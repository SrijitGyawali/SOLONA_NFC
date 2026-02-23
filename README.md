# NFC Smart Vault

Solana-Powered NFC Smart Account Infrastructure

## Overview

NFC Smart Vault is a gasless, hardware-secured smart account system on Solana. Users tap an NFC chip to authorize on-chain actions — SPL token transfers or Jupiter swaps — without connecting a traditional wallet.

## Features

- **Tap-to-transact**: One NFC tap triggers a complete on-chain action in 3-5 seconds
- **Gasless UX**: Relayer pays SOL fees, vault owner never touches gas
- **Hardware security**: Private key lives in NFC chip, never exposed to software
- **Spending controls**: Daily limits, freeze switch, nonce replay protection
- **DeFi-ready**: Native Jupiter V6 CPI integration for token swaps
- **Audit-hardened**: All critical security review findings addressed

## Project Structure

```
nfc-smart-vault/
├── program/          # Anchor program (Rust)
├── relayer/          # Node.js backend
└── frontend/         # Next.js DApp
```

## Setup

### Prerequisites

- Rust and Anchor framework
- Node.js 18+
- Solana CLI
- A Solana wallet with devnet SOL

### Anchor Program

```bash
cd program
anchor build
anchor deploy --provider.cluster devnet
```

### Relayer

```bash
cd relayer
npm install
cp .env.example .env
# Edit .env with your relayer private key and RPC URL
npm run build
npm start
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

### Relayer (.env)
```
RPC_URL=https://api.devnet.solana.com
RELAYER_PRIVATE_KEY=your_relayer_wallet_private_key_here
PORT=3001
CORS_ORIGIN=http://localhost:3000
JUPITER_API_URL=https://quote-api.jup.ag/v6
PROGRAM_ID=your_program_id_here
```

### Frontend (.env.local)
```
NEXT_PUBLIC_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_PROGRAM_ID=your_program_id_here
NEXT_PUBLIC_RELAYER_URL=http://localhost:3001
```

## Demo Flow

1. Connect wallet → Initialize vault
2. Deposit test tokens
3. Tap NFC chip (or use Mock NFC) → Transfer succeeds
4. Tap again → Swap succeeds (if implemented)
5. Attempt transfer above daily limit → Error shown
6. Click Emergency Freeze → Vault frozen
7. Attempt tap → VaultFrozen error

## Security Features

All critical security fixes from the audit are implemented:

1. High-S signature rejection
2. Secp256k1 program ID validation
3. Domain separation checks
4. CPI target validation
5. Account reload after CPI
6. ATA existence guarantees
7. Daily amount clarity
8. PDA bump canonicalization
9. Error handling improvements
10. Rate limiting

## License

MIT
