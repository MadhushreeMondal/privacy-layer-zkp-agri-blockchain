# Agri-ZKP Research Platform

Research-grade blockchain application for privacy-preserving agricultural compliance using **Circom**, **SnarkJS**, **React**, **Node.js**, and **Solidity**.

## Features

- **Full ZKP pipeline**: Input → Witness → Proof → Verify → Result (with detailed logs)
- **Role-based access**: Farmer, Distributor, Retailer, Regulator
- **Analytics dashboard**: Production, pricing, storage, verification metrics
- **Multi-chain simulation**: Farmer Chain & Market Chain with cross-chain ZKP verification
- **Hash-only on-chain storage**: Off-chain payloads with SHA-256 integrity checks
- **Security testing lab**: Tampered proofs, invalid signals, hash mismatch scenarios
- **Smart contracts**: `AgriculturalRegistry.sol` with Hardhat + Ethers.js integration
- **Performance metrics**: Proof/witness times, proof size, dataset size

## Quick start

### 1. Backend

```bash
cd backend
npm install
npm run ingest-data    # optional: refresh datasets
npm run setup-zkp      # requires Circom installed
npm run dev
```

API: `http://localhost:4000`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

UI: `http://localhost:5173`

> **Do not open `index.html` directly in the browser** (file://). Use `npm run dev` or build and open via the backend (see below).

### 3. Production-style (single server)

```bash
cd frontend && npm run build
cd ../backend && npm run dev
```

Open `http://localhost:4000` — the API serves the built React app.

### 4. Smart contracts (optional)

```bash
cd contracts
npm install
npm run compile
npm run deploy
```

For live wallet interaction, run `npm run node` in another terminal, then `npm run deploy:local`.

## Demo accounts

| Role        | Username     | Password    |
|-------------|--------------|-------------|
| Farmer      | farmer       | farmer123   |
| Distributor | distributor  | dist123     |
| Retailer    | retailer     | retail123   |
| Regulator   | regulator    | reg123      |

## API overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | Authenticate |
| GET | `/modules` | List ZKP modules |
| GET | `/crop/:name` | Crop thresholds |
| POST | `/zkp/pipeline` | Full ZKP workflow |
| POST | `/generate-proof` | Generate proof |
| POST | `/verify-proof` | Verify proof |
| GET | `/analytics/dashboard` | Analytics (regulator) |
| GET | `/metrics/performance/summary` | Performance metrics |
| POST | `/data/register` | Register off-chain data hash |
| POST | `/data/verify` | Integrity verification |
| GET | `/chains` | Multi-chain state |
| POST | `/chains/cross-verify` | Cross-chain ZKP verify |
| POST | `/security/test` | Security scenarios |
| GET | `/contract/deployment` | Contract address |

Protected routes require header: `Authorization: Bearer <token>`

## Project structure

```
newzkp/
├── index.html              # Launcher (redirects to dev server or API)
├── frontend/               # React + Vite UI
├── backend/                # Express API + ZKP service
│   ├── zkp/circuits/       # Circom circuits
│   └── data/               # Datasets & storage
└── contracts/              # Hardhat + Solidity
```

## ZKP modules

1. Fair Price Verification  
2. Organic Compliance  
3. Yield Verification  
4. Inventory Proof  
5. Storage Compliance  

## Troubleshooting blank page

1. Run `cd frontend && npm run dev` — do not double-click `index.html`.
2. Ensure the backend is running on port 4000 for API calls.
3. Run `npm run setup-zkp` if proof generation fails (missing artifacts).
4. Use `npm run build` in frontend, then access via `http://localhost:4000`.
