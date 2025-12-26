import { ethers } from "hardhat";
import fs from "fs";
import path from "path";

async function main() {
  console.log("🚀 Deploying RootTrust AI Protocol to Rootstock...\n");

  const [deployer] = await ethers.getSigners();

  console.log("📋 Deployment Details:");
  console.log("=".repeat(50));
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "RBTC");
  console.log("=".repeat(50), "\n");

  // Deploy RootTrust Token (RTTA)
  console.log("📦 Step 1: Deploying RootTrust Token (RTTA)...");
  const RootTrustToken = await ethers.getContractFactory("RootTrustToken");
  const rewardToken = await RootTrustToken.deploy();
  await rewardToken.waitForDeployment();
  const tokenAddress = await rewardToken.getAddress();
  console.log("✅ RootTrust Token deployed to:", tokenAddress);

  // Get token details
  const tokenName = await rewardToken.name();
  const tokenSymbol = await rewardToken.symbol();
  const totalSupply = await rewardToken.totalSupply();
  const maxSupply = await rewardToken.MAX_SUPPLY();

  console.log("   Token Name:", tokenName);
  console.log("   Token Symbol:", tokenSymbol);
  console.log("   Initial Supply:", ethers.formatEther(totalSupply), "RTTA");
  console.log("   Max Supply:", ethers.formatEther(maxSupply), "RTTA\n");

  // Deploy main RootTrust AI Contract
  console.log("🤖 Step 2: Deploying RootTrust AI Contract...");
  const RootTrustAIContract = await ethers.getContractFactory("RootTrustAIContract");
  const roottrustAI = await RootTrustAIContract.deploy(tokenAddress);
  await roottrustAI.waitForDeployment();
  const contractAddress = await roottrustAI.getAddress();
  console.log("✅ RootTrust AI Contract deployed to:", contractAddress);

  // Get protocol details
  const [protocolName, protocolVersion] = await roottrustAI.getProtocolInfo();
  const minStake = await roottrustAI.MIN_STAKE();

  console.log("   Protocol Name:", protocolName);
  console.log("   Protocol Version:", protocolVersion);
  console.log("   Minimum Stake:", ethers.formatEther(minStake), "RBTC\n");

  // Approve some tokens for initial tasks (optional)
  console.log("💰 Step 3: Approving tokens for initial setup...");
  const approvalAmount = ethers.parseEther("1000"); // 1000 RTTA for testing
  const approveTx = await rewardToken.approve(contractAddress, approvalAmount);
  await approveTx.wait();
  console.log("✅ Approved", ethers.formatEther(approvalAmount), "RTTA for contract usage\n");

  // Save deployment info
  const deploymentInfo = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      RootTrustToken: {
        address: tokenAddress,
        name: tokenName,
        symbol: tokenSymbol,
        initialSupply: ethers.formatEther(totalSupply),
        maxSupply: ethers.formatEther(maxSupply)
      },
      RootTrustAIContract: {
        address: contractAddress,
        protocolName: protocolName,
        version: protocolVersion,
        minStake: ethers.formatEther(minStake),
        rewardToken: tokenAddress
      }
    }
  };

  // Create deployments directory if it doesn't exist
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  // Save deployment info to file
  const deploymentFileName = `deployment-${deploymentInfo.chainId}-${Date.now()}.json`;
  const deploymentFilePath = path.join(deploymentsDir, deploymentFileName);
  fs.writeFileSync(deploymentFilePath, JSON.stringify(deploymentInfo, null, 2));

  // Also save as latest
  const latestFilePath = path.join(deploymentsDir, `latest-${deploymentInfo.chainId}.json`);
  fs.writeFileSync(latestFilePath, JSON.stringify(deploymentInfo, null, 2));

  console.log("📄 Deployment Summary:");
  console.log("=".repeat(50));
  console.log("Network:", deploymentInfo.network);
  console.log("Chain ID:", deploymentInfo.chainId);
  console.log("Deployer:", deployer.address);
  console.log("\n📝 Contract Addresses:");
  console.log("RootTrust Token (RTTA):", tokenAddress);
  console.log("RootTrust AI Contract:", contractAddress);
  console.log("\n💾 Deployment info saved to:", deploymentFileName);
  console.log("=".repeat(50));

  console.log("\n✨ Deployment completed successfully!\n");

  console.log("📋 Next Steps:");
  console.log("1. Update your .env file with:");
  console.log("   ROOTTRUST_CONTRACT_ADDRESS=" + contractAddress);
  console.log("2. Verify contracts on block explorer (if on testnet/mainnet)");
  console.log("3. Update frontend config with contract addresses");
  console.log("4. Configure oracle service with contract address\n");

  // Return addresses for use in scripts
  return {
    token: tokenAddress,
    contract: contractAddress
  };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
