import fs from "fs";
import path from "path";
import { ethers } from "hardhat";

async function main() {
  console.log("📊 RootTrust AI Deployment Info\n");

  const deploymentsDir = path.join(__dirname, "..", "deployments");

  if (!fs.existsSync(deploymentsDir)) {
    console.log("❌ No deployments found. Please deploy contracts first.");
    process.exit(1);
  }

  const files = fs.readdirSync(deploymentsDir).filter(f => f.startsWith("latest-"));

  if (files.length === 0) {
    console.log("❌ No deployment files found.");
    process.exit(1);
  }

  console.log("=".repeat(60));

  for (const file of files) {
    const filePath = path.join(deploymentsDir, file);
    const deployment = JSON.parse(fs.readFileSync(filePath, "utf-8"));

    console.log(`\n📍 Network: ${deployment.network} (Chain ID: ${deployment.chainId})`);
    console.log(`⏰ Deployed: ${new Date(deployment.timestamp).toLocaleString()}`);
    console.log(`👤 Deployer: ${deployment.deployer}`);

    console.log("\n💎 RootTrust Token (RTTA):");
    console.log(`   Address: ${deployment.contracts.RootTrustToken.address}`);
    console.log(`   Symbol: ${deployment.contracts.RootTrustToken.symbol}`);
    console.log(`   Initial Supply: ${deployment.contracts.RootTrustToken.initialSupply}`);
    console.log(`   Max Supply: ${deployment.contracts.RootTrustToken.maxSupply}`);

    console.log("\n🤖 RootTrust AI Contract:");
    console.log(`   Address: ${deployment.contracts.RootTrustAIContract.address}`);
    console.log(`   Version: ${deployment.contracts.RootTrustAIContract.version}`);
    console.log(`   Min Stake: ${deployment.contracts.RootTrustAIContract.minStake} RBTC`);

    try {
      const network = await ethers.provider.getNetwork();
      if (network.chainId.toString() === deployment.chainId) {
        console.log("\n🔗 Live Contract State:");

        const tokenContract = await ethers.getContractAt(
          "RootTrustToken",
          deployment.contracts.RootTrustToken.address
        );

        const aiContract = await ethers.getContractAt(
          "RootTrustAIContract",
          deployment.contracts.RootTrustAIContract.address
        );

        const totalSupply = await tokenContract.totalSupply();
        const taskCounter = await aiContract.taskCounter();

        console.log(`   Token Total Supply: ${ethers.formatEther(totalSupply)} RTTA`);
        console.log(`   Total Tasks Created: ${taskCounter.toString()}`);
      }
    } catch (error) {
    }

    console.log("\n" + "=".repeat(60));
  }

  console.log("\n📝 Environment Variables for .env:");
  const latestMainDeployment = files.find(f => f.includes("31") || f.includes("30"));
  if (latestMainDeployment) {
    const deployment = JSON.parse(
      fs.readFileSync(path.join(deploymentsDir, latestMainDeployment), "utf-8")
    );
    console.log(`ROOTTRUST_CONTRACT_ADDRESS=${deployment.contracts.RootTrustAIContract.address}`);
    console.log(`ROOTTRUST_TOKEN_ADDRESS=${deployment.contracts.RootTrustToken.address}`);
  }
  console.log();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
