# 🔐 RootTrust AI

**Bitcoin-Secured AI Data Validation Protocol**

RootTrust AI is a decentralized protocol for validating AI models through community-driven consensus, secured by Bitcoin's computational power via the Rootstock blockchain.

## Overview

RootTrust AI creates a global marketplace for AI validation where:
- **AI Developers** submit models for validation and offer RTTA token rewards
- **Validators** stake RBTC to participate and earn rewards for accurate validations
- **Oracle Service** performs AI model validation and submits results on-chain
- **Smart Contracts** manage tasks, calculate trust scores, and distribute rewards

All validation records are permanently stored on Rootstock, inheriting Bitcoin's security.

## Features

✅ **Community-Driven Validation** - Decentralized AI model verification
✅ **Bitcoin Security** - Secured by Rootstock (Bitcoin sidechain)
✅ **Trust Scoring** - Reputation system for validators
✅ **Automated Rewards** - RTTA token distribution based on accuracy
✅ **IPFS Integration** - Decentralized storage for models and datasets
✅ **Oracle Service** - Automated AI validation and result submission

## Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────────┐
│   Frontend  │ ───► │   Rootstock  │ ◄─── │ Oracle Service  │
│   (React)   │      │  Blockchain  │      │   (Python)      │
└─────────────┘      └──────────────┘      └─────────────────┘
      │                     │                        │
      │              Smart Contracts          AI Validation
      │              • RootTrustAI            • Model Testing
      │              • RTTA Token             • Score Calc
      └──────────────────┴──────────────────────────┘
```

## Quick Start

### Prerequisites

- Node.js 18+ (for contracts & frontend)
- Python 3.12+ (for oracle service)
- MetaMask browser extension
- Git

### 1. Clone & Install

```bash
git clone <repository-url>
cd roottrust-ai

# Install contract dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Setup Environment

```bash
# Copy environment file
cp .env.example .env

# Edit .env with your private key (for testnet/mainnet)
# For local testing, the default Hardhat key is already configured
```

### 3. Run Locally

**Terminal 1 - Blockchain:**
```bash
npx hardhat node
```

**Terminal 2 - Deploy Contracts:**
```bash
npm run deploy:local
```

**Terminal 3 - Oracle Service:**
```bash
cd oracle-service
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python3 oracle.py
```

**Terminal 4 - Frontend:**
```bash
cd frontend
npm start
```

Open http://localhost:3000 and connect MetaMask to `http://127.0.0.1:8545` (Chain ID: 1337)

## Usage

### For AI Developers (Task Creators)

1. **Connect Wallet** with RTTA tokens
2. **Create Task** with:
   - Dataset IPFS CID
   - AI Model IPFS CID
   - Reward amount (RTTA)
   - Minimum stake requirement
   - Submission deadline
3. **Approve Tokens** and confirm transaction
4. **Wait for Validators** to participate
5. **Distribute Rewards** after deadline

### For Validators

1. **Connect Wallet** with RBTC for staking
2. **Browse Available Tasks** in "All Tasks" tab
3. **Stake & Participate** by sending minimum stake
4. **Perform Validation** (submit to oracle)
5. **Earn Rewards** based on accuracy score
6. **Build Reputation** with consistent performance
7. **Withdraw Stakes** after task completion

### Using the Oracle API

**Validate AI Model:**
```bash
curl -X POST http://localhost:5000/validate \
  -H "Content-Type: application/json" \
  -d '{
    "task_id": 1,
    "validator_address": "0x...",
    "dataset_cid": "QmDataset...",
    "model_cid": "QmModel...",
    "validation_cid": "QmResult..."
  }'
```

**Check Validator Reputation:**
```bash
curl http://localhost:5000/reputation/0x...
```

## Development

### Run Tests

```bash
npm test
```

**Test Coverage:**
- Contract deployment ✓
- Task creation & validation ✓
- Validator staking ✓
- Oracle submissions ✓
- Reward distribution ✓
- Access control ✓

### Compile Contracts

```bash
npm run compile
```

### Deploy to Testnet

1. Get testnet RBTC from https://faucet.rootstock.io/
2. Add your private key to `.env`
3. Deploy:

```bash
npm run deploy:testnet
npm run verify:testnet
```

### Check Deployment

```bash
npm run check
```

## Project Structure

```
roottrust-ai/
├── contracts/                 # Solidity smart contracts
│   ├── RootTrustAIContract.sol
│   └── RootTrustToken.sol
├── frontend/                  # React web application
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── contracts/        # ABIs and addresses
│   │   ├── hooks/           # Custom hooks (useWeb3)
│   │   └── App.tsx
│   └── package.json
├── oracle-service/           # Python validation service
│   ├── oracle.py            # Main Flask application
│   ├── config.py            # Configuration
│   └── requirements.txt
├── scripts/                  # Deployment scripts
│   ├── deploy.ts
│   ├── verify.ts
│   └── check-deployment.ts
├── test/                     # Hardhat tests
│   └── RootTrustAI.test.ts
├── hardhat.config.ts        # Hardhat configuration
└── README.md
```

## Technology Stack

- **Smart Contracts:** Solidity 0.8.20, OpenZeppelin
- **Blockchain:** Rootstock (Bitcoin sidechain)
- **Frontend:** React, TypeScript, ethers.js
- **Oracle:** Python, Flask, web3.py
- **Storage:** IPFS (decentralized file storage)
- **Testing:** Hardhat, Mocha, Chai

## Security Considerations

- ✅ ReentrancyGuard on critical functions
- ✅ Access control with Ownable pattern
- ✅ Input validation on all parameters
- ✅ SafeERC20 for token transfers
- ✅ Comprehensive test coverage
- ⚠️ Oracle centralization (consider multi-oracle setup)
- ⚠️ Audit recommended before mainnet deployment

## Gas Optimization

Average gas costs:
- Create Task: ~249,532 gas
- Stake & Participate: ~128,230 gas
- Submit Validation: ~212,775 gas
- Distribute Rewards: ~202,055 gas

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

ISC License

## Support

- Documentation: See `DEPLOYMENT.md` for deployment guide
---

**Built with ❤️ for the future of trustworthy AI**
