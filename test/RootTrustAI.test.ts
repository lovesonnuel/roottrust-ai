import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { RootTrustAIContract, RootTrustToken } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("RootTrust AI Protocol", function () {
  let rootTrustAI: RootTrustAIContract;
  let token: RootTrustToken;
  let owner: SignerWithAddress;
  let validator1: SignerWithAddress;
  let validator2: SignerWithAddress;
  let creator: SignerWithAddress;

  const MIN_STAKE = ethers.parseEther("0.001");
  const REWARD_AMOUNT = ethers.parseEther("100");

  beforeEach(async function () {
    // Get signers
    [owner, validator1, validator2, creator] = await ethers.getSigners();

    // Deploy RootTrust Token
    const RootTrustToken = await ethers.getContractFactory("RootTrustToken");
    token = await RootTrustToken.deploy();
    await token.waitForDeployment();

    // Deploy RootTrust AI Contract
    const RootTrustAIContract = await ethers.getContractFactory("RootTrustAIContract");
    rootTrustAI = await RootTrustAIContract.deploy(await token.getAddress());
    await rootTrustAI.waitForDeployment();

    // Transfer tokens to creator for testing
    await token.transfer(creator.address, ethers.parseEther("1000"));
  });

  describe("Deployment", function () {
    it("Should set the correct token address", async function () {
      expect(await rootTrustAI.rewardToken()).to.equal(await token.getAddress());
    });

    it("Should set correct protocol info", async function () {
      const [name, version] = await rootTrustAI.getProtocolInfo();
      expect(name).to.equal("RootTrust AI");
      expect(version).to.equal("1.0.0");
    });

    it("Should set owner as approved oracle", async function () {
      expect(await rootTrustAI.approvedOracles(owner.address)).to.be.true;
    });

    it("Should set correct minimum stake", async function () {
      expect(await rootTrustAI.MIN_STAKE()).to.equal(MIN_STAKE);
    });
  });

  describe("Task Creation", function () {
    it("Should create a task successfully", async function () {
      const deadline = (await time.latest()) + 86400; // 1 day from now

      // Approve tokens
      await token.connect(creator).approve(await rootTrustAI.getAddress(), REWARD_AMOUNT);

      // Create task
      await expect(
        rootTrustAI.connect(creator).createDataValidationTask(
          "QmDataset123",
          "QmModel456",
          REWARD_AMOUNT,
          deadline,
          MIN_STAKE
        )
      )
        .to.emit(rootTrustAI, "TaskCreated")
        .withArgs(1, creator.address, "QmDataset123", "QmModel456", REWARD_AMOUNT, deadline);

      // Verify task data
      const task = await rootTrustAI.tasks(1);
      expect(task.creator).to.equal(creator.address);
      expect(task.datasetCID).to.equal("QmDataset123");
      expect(task.aiModelCID).to.equal("QmModel456");
      expect(task.rewardPool).to.equal(REWARD_AMOUNT);
      expect(task.isActive).to.be.true;
    });

    it("Should fail with invalid parameters", async function () {
      const deadline = (await time.latest()) + 86400;

      // No token approval
      await expect(
        rootTrustAI.connect(creator).createDataValidationTask(
          "QmDataset123",
          "QmModel456",
          REWARD_AMOUNT,
          deadline,
          MIN_STAKE
        )
      ).to.be.reverted;

      // Approve tokens
      await token.connect(creator).approve(await rootTrustAI.getAddress(), REWARD_AMOUNT);

      // Past deadline
      const pastDeadline = (await time.latest()) - 100;
      await expect(
        rootTrustAI.connect(creator).createDataValidationTask(
          "QmDataset123",
          "QmModel456",
          REWARD_AMOUNT,
          pastDeadline,
          MIN_STAKE
        )
      ).to.be.revertedWith("RootTrust: Deadline must be in future");

      // Stake too low
      await expect(
        rootTrustAI.connect(creator).createDataValidationTask(
          "QmDataset123",
          "QmModel456",
          REWARD_AMOUNT,
          deadline,
          ethers.parseEther("0.0001")
        )
      ).to.be.revertedWith("RootTrust: Stake amount too low");
    });
  });

  describe("Validator Staking", function () {
    let taskId: number;

    beforeEach(async function () {
      const deadline = (await time.latest()) + 86400;
      await token.connect(creator).approve(await rootTrustAI.getAddress(), REWARD_AMOUNT);
      await rootTrustAI.connect(creator).createDataValidationTask(
        "QmDataset123",
        "QmModel456",
        REWARD_AMOUNT,
        deadline,
        MIN_STAKE
      );
      taskId = 1;
    });

    it("Should allow validator to stake", async function () {
      await expect(
        rootTrustAI.connect(validator1).stakeAndParticipate(taskId, {
          value: MIN_STAKE,
        })
      )
        .to.emit(rootTrustAI, "Staked")
        .withArgs(taskId, validator1.address, MIN_STAKE);

      const [stakedAmount] = await rootTrustAI.getValidatorInfo(taskId, validator1.address);
      expect(stakedAmount).to.equal(MIN_STAKE);
    });

    it("Should fail if stake is too low", async function () {
      await expect(
        rootTrustAI.connect(validator1).stakeAndParticipate(taskId, {
          value: ethers.parseEther("0.0005"),
        })
      ).to.be.revertedWith("RootTrust: Insufficient stake amount");
    });

    it("Should fail if validator already participated", async function () {
      await rootTrustAI.connect(validator1).stakeAndParticipate(taskId, {
        value: MIN_STAKE,
      });

      await expect(
        rootTrustAI.connect(validator1).stakeAndParticipate(taskId, {
          value: MIN_STAKE,
        })
      ).to.be.revertedWith("RootTrust: Already participating");
    });
  });

  describe("Validation Submission", function () {
    let taskId: number;

    beforeEach(async function () {
      const deadline = (await time.latest()) + 86400;
      await token.connect(creator).approve(await rootTrustAI.getAddress(), REWARD_AMOUNT);
      await rootTrustAI.connect(creator).createDataValidationTask(
        "QmDataset123",
        "QmModel456",
        REWARD_AMOUNT,
        deadline,
        MIN_STAKE
      );
      taskId = 1;

      // Validator stakes
      await rootTrustAI.connect(validator1).stakeAndParticipate(taskId, {
        value: MIN_STAKE,
      });
    });

    it("Should allow oracle to submit validation results", async function () {
      await expect(
        rootTrustAI.submitValidationResults(
          taskId,
          validator1.address,
          "QmResult789",
          85
        )
      )
        .to.emit(rootTrustAI, "ValidationSubmitted")
        .withArgs(taskId, validator1.address, "QmResult789", 85);

      const [, hasSubmitted, accuracyScore] = await rootTrustAI.getValidatorInfo(
        taskId,
        validator1.address
      );
      expect(hasSubmitted).to.be.true;
      expect(accuracyScore).to.equal(85);
    });

    it("Should update validator reputation", async function () {
      await rootTrustAI.submitValidationResults(
        taskId,
        validator1.address,
        "QmResult789",
        85
      );

      const [tasksParticipated, trustScore] = await rootTrustAI.getValidatorReputation(
        validator1.address
      );
      expect(tasksParticipated).to.equal(1);
      expect(trustScore).to.equal(85);
    });

    it("Should fail if not called by oracle", async function () {
      await expect(
        rootTrustAI.connect(validator1).submitValidationResults(
          taskId,
          validator1.address,
          "QmResult789",
          85
        )
      ).to.be.revertedWith("RootTrust: Not approved oracle");
    });

    it("Should fail with invalid accuracy score", async function () {
      await expect(
        rootTrustAI.submitValidationResults(
          taskId,
          validator1.address,
          "QmResult789",
          150
        )
      ).to.be.revertedWith("RootTrust: Invalid accuracy score");
    });
  });

  describe("Reward Distribution", function () {
    let taskId: number;
    let deadline: number;

    beforeEach(async function () {
      deadline = (await time.latest()) + 3600; // 1 hour
      await token.connect(creator).approve(await rootTrustAI.getAddress(), REWARD_AMOUNT);
      await rootTrustAI.connect(creator).createDataValidationTask(
        "QmDataset123",
        "QmModel456",
        REWARD_AMOUNT,
        deadline,
        MIN_STAKE
      );
      taskId = 1;

      // Two validators stake
      await rootTrustAI.connect(validator1).stakeAndParticipate(taskId, {
        value: MIN_STAKE,
      });
      await rootTrustAI.connect(validator2).stakeAndParticipate(taskId, {
        value: MIN_STAKE,
      });

      // Oracle submits results
      await rootTrustAI.submitValidationResults(taskId, validator1.address, "QmResult1", 80);
      await rootTrustAI.submitValidationResults(taskId, validator2.address, "QmResult2", 90);
    });

    it("Should distribute rewards after deadline", async function () {
      // Fast forward past deadline
      await time.increaseTo(deadline + 1);

      const initialBalance1 = await token.balanceOf(validator1.address);
      const initialBalance2 = await token.balanceOf(validator2.address);

      await rootTrustAI.distributeRewards(taskId);

      const finalBalance1 = await token.balanceOf(validator1.address);
      const finalBalance2 = await token.balanceOf(validator2.address);

      // Both validators should receive rewards (proportional to scores)
      expect(finalBalance1).to.be.greaterThan(initialBalance1);
      expect(finalBalance2).to.be.greaterThan(initialBalance2);

      // Validator2 should receive more (higher score)
      expect(finalBalance2 - initialBalance2).to.be.greaterThan(finalBalance1 - initialBalance1);
    });

    it("Should fail before deadline", async function () {
      await expect(rootTrustAI.distributeRewards(taskId)).to.be.revertedWith(
        "RootTrust: Deadline not reached"
      );
    });

    it("Should mark task as inactive after distribution", async function () {
      await time.increaseTo(deadline + 1);
      await rootTrustAI.distributeRewards(taskId);

      const task = await rootTrustAI.tasks(taskId);
      expect(task.isActive).to.be.false;
    });
  });

  describe("Oracle Management", function () {
    it("Should allow owner to add oracle", async function () {
      await expect(rootTrustAI.addApprovedOracle(validator1.address))
        .to.emit(rootTrustAI, "OracleApproved")
        .withArgs(validator1.address);

      expect(await rootTrustAI.approvedOracles(validator1.address)).to.be.true;
    });

    it("Should allow owner to revoke oracle", async function () {
      await rootTrustAI.addApprovedOracle(validator1.address);

      await expect(rootTrustAI.revokeOracle(validator1.address))
        .to.emit(rootTrustAI, "OracleRevoked")
        .withArgs(validator1.address);

      expect(await rootTrustAI.approvedOracles(validator1.address)).to.be.false;
    });

    it("Should fail if non-owner tries to add oracle", async function () {
      await expect(
        rootTrustAI.connect(validator1).addApprovedOracle(validator2.address)
      ).to.be.reverted;
    });
  });

  describe("Stake Withdrawal", function () {
    let taskId: number;
    let deadline: number;

    beforeEach(async function () {
      deadline = (await time.latest()) + 3600;
      await token.connect(creator).approve(await rootTrustAI.getAddress(), REWARD_AMOUNT);
      await rootTrustAI.connect(creator).createDataValidationTask(
        "QmDataset123",
        "QmModel456",
        REWARD_AMOUNT,
        deadline,
        MIN_STAKE
      );
      taskId = 1;

      await rootTrustAI.connect(validator1).stakeAndParticipate(taskId, {
        value: MIN_STAKE,
      });

      await rootTrustAI.submitValidationResults(taskId, validator1.address, "QmResult1", 85);

      await time.increaseTo(deadline + 1);
      await rootTrustAI.distributeRewards(taskId);
    });

    it("Should allow validator to withdraw stake", async function () {
      const initialBalance = await ethers.provider.getBalance(validator1.address);

      await expect(rootTrustAI.connect(validator1).withdrawStake())
        .to.emit(rootTrustAI, "WithdrawalProcessed")
        .withArgs(validator1.address, MIN_STAKE);

      const finalBalance = await ethers.provider.getBalance(validator1.address);
      expect(finalBalance).to.be.greaterThan(initialBalance);
    });

    it("Should fail if no pending withdrawals", async function () {
      await rootTrustAI.connect(validator1).withdrawStake();

      await expect(
        rootTrustAI.connect(validator1).withdrawStake()
      ).to.be.revertedWith("RootTrust: No pending withdrawals");
    });
  });
});
