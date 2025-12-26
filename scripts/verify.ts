import { run } from "hardhat";
import fs from "fs";
import path from "path";

async function main() {
  console.log("🔍 Verifying RootTrust AI Contracts on Rootstock Explorer...\n");

  // Read latest deployment info
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  const chainId = process.env.CHAIN_ID || "31"; // Default to testnet
  const latestFilePath = path.join(deploymentsDir, `latest-${chainId}.json`);

  if (!fs.existsSync(latestFilePath)) {
    console.error("❌ No deployment found for chain ID:", chainId);
    console.log("Please deploy contracts first using: npm run deploy:testnet");
    process.exit(1);
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(latestFilePath, "utf-8"));

  console.log("📋 Verifying contracts on chain:", deploymentInfo.chainId);
  console.log("=".repeat(50));

  // Verify RootTrust Token
  console.log("\n📦 Verifying RootTrust Token...");
  try {
    await run("verify:verify", {
      address: deploymentInfo.contracts.RootTrustToken.address,
      constructorArguments: [],
    });
    console.log("✅ RootTrust Token verified!");
  } catch (error: any) {
    if (error.message.includes("Already Verified")) {
      console.log("✅ RootTrust Token already verified!");
    } else {
      console.error("❌ Error verifying token:", error.message);
    }
  }

  // Verify RootTrust AI Contract
  console.log("\n🤖 Verifying RootTrust AI Contract...");
  try {
    await run("verify:verify", {
      address: deploymentInfo.contracts.RootTrustAIContract.address,
      constructorArguments: [deploymentInfo.contracts.RootTrustToken.address],
    });
    console.log("✅ RootTrust AI Contract verified!");
  } catch (error: any) {
    if (error.message.includes("Already Verified")) {
      console.log("✅ RootTrust AI Contract already verified!");
    } else {
      console.error("❌ Error verifying contract:", error.message);
    }
  }

  console.log("\n" + "=".repeat(50));
  console.log("✨ Verification process completed!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Verification failed:", error);
    process.exit(1);
  });
