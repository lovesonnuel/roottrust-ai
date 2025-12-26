# RootTrust AI - Deployment Guide

This guide will help you deploy the RootTrust AI smart contracts to Rootstock networks.

## Prerequisites

1. **Node.js and npm** installed
2. **RBTC** for gas fees (testnet or mainnet)
3. **Private key** of deployment wallet with RBTC

## Getting Testnet RBTC

For Rootstock testnet deployment, you'll need testnet RBTC:

1. Visit the [Rootstock Testnet Faucet](https://faucet.rootstock.io/)
2. Enter your wallet address
3. Request testnet RBTC

## Setup

1. **Create `.env` file** from the example:
   ```bash
   cp .env.example .env
   ```

2. **Add your private key** to `.env`:
   ```
   PRIVATE_KEY=your_private_key_here_without_0x_prefix
   ```

   ⚠️ **IMPORTANT**: Never commit your `.env` file to version control!

## Deployment Steps

### 1. Compile Contracts

```bash
npm run compile
```

### 2. Deploy to Local Network (Testing)

```bash
npm run deploy:local
```

This deploys to a local Hardhat network for testing.

### 3. Deploy to Rootstock Testnet

```bash
npm run deploy:testnet
```

**Expected Output:**
```
🚀 Deploying RootTrust AI Protocol to Rootstock...
✅ RootTrust Token deployed to: 0x...
✅ RootTrust AI Contract deployed to: 0x...
```

Deployment info will be saved to `deployments/latest-31.json`

### 4. Verify Contracts (Testnet)

After deployment, verify your contracts on the Rootstock Explorer:

```bash
npm run verify:testnet
```

### 5. Check Deployment Info

```bash
npm run check
```

This displays all deployments and their current state.

## Deploy to Mainnet

⚠️ **WARNING**: Mainnet deployment uses real RBTC. Double-check everything!

1. Ensure you have enough RBTC for gas fees (~0.01 RBTC)
2. Deploy:
   ```bash
   npm run deploy:mainnet
   ```

3. Verify contracts:
   ```bash
   npm run verify:mainnet
   ```

## Post-Deployment

After successful deployment:

1. **Update `.env`** with contract addresses (shown in deployment output)

2. **Save contract addresses** for frontend and oracle:
   - RootTrust Token (RTTA): `0x...`
   - RootTrust AI Contract: `0x...`

3. **Configure Oracle Service** with the contract address

4. **Update Frontend** configuration with contract addresses

## Network Information

### Rootstock Testnet
- Chain ID: `31`
- RPC URL: `https://public-node.testnet.rsk.co`
- Explorer: `https://explorer.testnet.rootstock.io/`
- Faucet: `https://faucet.rootstock.io/`

### Rootstock Mainnet
- Chain ID: `30`
- RPC URL: `https://public-node.rsk.co`
- Explorer: `https://explorer.rootstock.io/`

## Troubleshooting

### Insufficient Funds
```
Error: insufficient funds for gas
```
**Solution**: Get more RBTC from the faucet (testnet) or add RBTC to your wallet (mainnet)

### Nonce Too Low
```
Error: nonce has already been used
```
**Solution**: Wait a few seconds and try again, or clear your Hardhat cache:
```bash
npm run clean
```

### Compilation Errors
```bash
npm run clean
npm run compile
```

## Security Best Practices

1. ✅ **Never share your private key**
2. ✅ **Use a separate wallet for deployment**
3. ✅ **Test on testnet first**
4. ✅ **Verify contracts after deployment**
5. ✅ **Keep deployment info backed up**

## Contract Verification

Contract verification on Rootstock Explorer allows users to:
- Read contract source code
- Interact with contract functions directly
- Build trust in your protocol

Verification is done automatically with:
```bash
npm run verify:testnet
# or
npm run verify:mainnet
```

## Next Steps

After deployment:

1. **Set up Frontend** - Update contract addresses in frontend config
2. **Deploy Oracle Service** - Configure Python oracle with contract address
3. **Create Initial Tasks** - Test the validation workflow
4. **Monitor Contracts** - Use block explorer to track activity

## Support

For issues or questions:
- Check Hardhat documentation: https://hardhat.org/docs
- Rootstock documentation: https://dev.rootstock.io/
