// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title RootTrust AI - Bitcoin-Secured AI Data Validation
 * @dev Community-driven AI validation protocol secured by Rootstock
 * @notice This contract manages AI model validation tasks, validator staking, and rewards
 */
contract RootTrustAIContract is ReentrancyGuard, Ownable {

    // Data Structures
    struct DataValidationTask {
        uint256 taskId;
        address creator;
        string datasetCID; // IPFS content identifier
        string aiModelCID; // AI model to validate against
        uint256 rewardPool;
        uint256 submissionDeadline;
        uint256 minStakeAmount;
        bool isActive;
        uint256 totalStaked;
        address[] validatorAddresses;
    }

    struct Validator {
        uint256 stakedAmount;
        bool hasSubmitted;
        string validationResultCID;
        uint256 accuracyScore;
        bool isApproved;
        uint256 submissionTime;
    }

    struct ValidatorReputation {
        uint256 totalTasksParticipated;
        uint256 totalAccuracyScore;
        uint256 totalEarnings;
        uint256 trustScore;
        uint256 successfulValidations;
    }

    // State Variables
    IERC20 public rewardToken;
    uint256 public taskCounter;
    uint256 public constant MIN_STAKE = 0.001 ether;
    string public constant PROTOCOL_NAME = "RootTrust AI";
    string public constant VERSION = "1.0.0";

    mapping(uint256 => DataValidationTask) public tasks;
    mapping(uint256 => mapping(address => Validator)) public taskValidators;
    mapping(address => ValidatorReputation) public validatorReputations;
    mapping(address => uint256) public pendingWithdrawals;
    mapping(address => bool) public approvedOracles;

    // Events
    event TaskCreated(
        uint256 indexed taskId,
        address indexed creator,
        string datasetCID,
        string aiModelCID,
        uint256 rewardPool,
        uint256 submissionDeadline
    );
    event ValidationSubmitted(
        uint256 indexed taskId,
        address indexed validator,
        string resultCID,
        uint256 accuracyScore
    );
    event RewardsDistributed(
        uint256 indexed taskId,
        address[] validators,
        uint256[] rewards
    );
    event Staked(
        uint256 indexed taskId,
        address indexed validator,
        uint256 amount
    );
    event StakeReturned(
        uint256 indexed taskId,
        address indexed validator,
        uint256 amount
    );
    event ReputationUpdated(
        address indexed validator,
        uint256 newTrustScore
    );
    event OracleApproved(address indexed oracle);
    event OracleRevoked(address indexed oracle);
    event TaskCompleted(
        uint256 indexed taskId,
        uint256 totalRewardsDistributed
    );
    event WithdrawalProcessed(
        address indexed validator,
        uint256 amount
    );

    // Modifiers
    modifier onlyApprovedOracle() {
        require(approvedOracles[msg.sender], "RootTrust: Not approved oracle");
        _;
    }

    modifier taskExists(uint256 _taskId) {
        require(_taskId > 0 && _taskId < taskCounter, "RootTrust: Task does not exist");
        _;
    }

    modifier taskActive(uint256 _taskId) {
        require(tasks[_taskId].isActive, "RootTrust: Task not active");
        _;
    }

    /**
     * @dev Constructor initializes the contract with reward token
     * @param _rewardToken Address of the RTTA token contract
     */
    constructor(address _rewardToken) Ownable(msg.sender) {
        require(_rewardToken != address(0), "RootTrust: Invalid token address");
        rewardToken = IERC20(_rewardToken);
        taskCounter = 1;
        approvedOracles[msg.sender] = true;
        emit OracleApproved(msg.sender);
    }

    /**
     * @dev Creates a new AI model validation task
     * @param _datasetCID IPFS CID of the validation dataset
     * @param _aiModelCID IPFS CID of the AI model to validate
     * @param _rewardAmount Total RTTA tokens to distribute to validators
     * @param _submissionDeadline Unix timestamp for submission deadline
     * @param _minStakeAmount Minimum RBTC stake required per validator
     */
    function createDataValidationTask(
        string memory _datasetCID,
        string memory _aiModelCID,
        uint256 _rewardAmount,
        uint256 _submissionDeadline,
        uint256 _minStakeAmount
    ) external nonReentrant {
        require(bytes(_datasetCID).length > 0, "RootTrust: Dataset CID required");
        require(bytes(_aiModelCID).length > 0, "RootTrust: Model CID required");
        require(_rewardAmount > 0, "RootTrust: Reward must be greater than 0");
        require(_submissionDeadline > block.timestamp, "RootTrust: Deadline must be in future");
        require(_minStakeAmount >= MIN_STAKE, "RootTrust: Stake amount too low");

        // Transfer reward tokens from creator to contract
        require(
            rewardToken.transferFrom(msg.sender, address(this), _rewardAmount),
            "RootTrust: Token transfer failed"
        );

        DataValidationTask storage newTask = tasks[taskCounter];
        newTask.taskId = taskCounter;
        newTask.creator = msg.sender;
        newTask.datasetCID = _datasetCID;
        newTask.aiModelCID = _aiModelCID;
        newTask.rewardPool = _rewardAmount;
        newTask.submissionDeadline = _submissionDeadline;
        newTask.minStakeAmount = _minStakeAmount;
        newTask.isActive = true;

        emit TaskCreated(
            taskCounter,
            msg.sender,
            _datasetCID,
            _aiModelCID,
            _rewardAmount,
            _submissionDeadline
        );

        taskCounter++;
    }

    /**
     * @dev Allows validators to stake RBTC and participate in validation
     * @param _taskId ID of the task to participate in
     */
    function stakeAndParticipate(uint256 _taskId)
        external
        payable
        nonReentrant
        taskExists(_taskId)
        taskActive(_taskId)
    {
        DataValidationTask storage task = tasks[_taskId];
        require(block.timestamp < task.submissionDeadline, "RootTrust: Submission deadline passed");
        require(msg.value >= task.minStakeAmount, "RootTrust: Insufficient stake amount");
        require(taskValidators[_taskId][msg.sender].stakedAmount == 0, "RootTrust: Already participating");

        taskValidators[_taskId][msg.sender] = Validator({
            stakedAmount: msg.value,
            hasSubmitted: false,
            validationResultCID: "",
            accuracyScore: 0,
            isApproved: false,
            submissionTime: 0
        });

        task.validatorAddresses.push(msg.sender);
        task.totalStaked += msg.value;

        emit Staked(_taskId, msg.sender, msg.value);
    }

    /**
     * @dev Oracle submits validation results for a validator
     * @param _taskId Task ID
     * @param _validator Address of the validator
     * @param _validationResultCID IPFS CID of validation results
     * @param _accuracyScore Accuracy score (0-100)
     */
    function submitValidationResults(
        uint256 _taskId,
        address _validator,
        string memory _validationResultCID,
        uint256 _accuracyScore
    ) external onlyApprovedOracle taskExists(_taskId) {
        require(taskValidators[_taskId][_validator].stakedAmount > 0, "RootTrust: Not a validator");
        require(!taskValidators[_taskId][_validator].hasSubmitted, "RootTrust: Already submitted");
        require(_accuracyScore <= 100, "RootTrust: Invalid accuracy score");
        require(bytes(_validationResultCID).length > 0, "RootTrust: Result CID required");

        Validator storage validator = taskValidators[_taskId][_validator];
        validator.hasSubmitted = true;
        validator.validationResultCID = _validationResultCID;
        validator.accuracyScore = _accuracyScore;
        validator.submissionTime = block.timestamp;

        // Update reputation
        _updateValidatorReputation(_validator, _accuracyScore);

        emit ValidationSubmitted(_taskId, _validator, _validationResultCID, _accuracyScore);
    }

    /**
     * @dev Internal function to update validator reputation
     * @param _validator Address of the validator
     * @param _accuracyScore Latest accuracy score
     */
    function _updateValidatorReputation(address _validator, uint256 _accuracyScore) internal {
        ValidatorReputation storage rep = validatorReputations[_validator];
        rep.totalTasksParticipated += 1;
        rep.totalAccuracyScore += _accuracyScore;

        if (_accuracyScore >= 80) {
            rep.successfulValidations += 1;
        }

        // Calculate trust score (weighted average)
        rep.trustScore = rep.totalAccuracyScore / rep.totalTasksParticipated;

        // Bonus for high success rate
        if (rep.totalTasksParticipated >= 5 &&
            rep.successfulValidations * 100 / rep.totalTasksParticipated >= 90) {
            rep.trustScore = rep.trustScore > 95 ? 100 : rep.trustScore + 5;
        }

        emit ReputationUpdated(_validator, rep.trustScore);
    }

    /**
     * @dev Distributes rewards to approved validators
     * @param _taskId Task ID to distribute rewards for
     */
    function distributeRewards(uint256 _taskId)
        external
        onlyOwner
        taskExists(_taskId)
        taskActive(_taskId)
        nonReentrant
    {
        DataValidationTask storage task = tasks[_taskId];
        require(block.timestamp >= task.submissionDeadline, "RootTrust: Deadline not reached");

        uint256 approvedCount = 0;
        uint256 totalScores = 0;

        // Count approved validators and total scores
        for (uint256 i = 0; i < task.validatorAddresses.length; i++) {
            address validatorAddr = task.validatorAddresses[i];
            Validator storage validator = taskValidators[_taskId][validatorAddr];

            if (validator.hasSubmitted && validator.accuracyScore >= 70) {
                validator.isApproved = true;
                approvedCount++;
                totalScores += validator.accuracyScore;
            }
        }

        require(approvedCount > 0, "RootTrust: No approved validators");

        address[] memory rewardedValidators = new address[](approvedCount);
        uint256[] memory rewardAmounts = new uint256[](approvedCount);
        uint256 index = 0;
        uint256 totalDistributed = 0;

        // Distribute rewards proportionally based on accuracy scores
        for (uint256 i = 0; i < task.validatorAddresses.length; i++) {
            address validatorAddr = task.validatorAddresses[i];
            Validator storage validator = taskValidators[_taskId][validatorAddr];

            if (validator.isApproved) {
                uint256 reward = (task.rewardPool * validator.accuracyScore) / totalScores;

                rewardedValidators[index] = validatorAddr;
                rewardAmounts[index] = reward;
                totalDistributed += reward;

                // Return stake
                pendingWithdrawals[validatorAddr] += validator.stakedAmount;

                // Update earnings
                validatorReputations[validatorAddr].totalEarnings += reward;

                // Transfer reward tokens
                require(
                    rewardToken.transfer(validatorAddr, reward),
                    "RootTrust: Reward transfer failed"
                );

                index++;
            }
        }

        task.isActive = false;

        emit RewardsDistributed(_taskId, rewardedValidators, rewardAmounts);
        emit TaskCompleted(_taskId, totalDistributed);
    }

    /**
     * @dev Allows validators to withdraw their returned stakes
     */
    function withdrawStake() external nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        require(amount > 0, "RootTrust: No pending withdrawals");

        pendingWithdrawals[msg.sender] = 0;

        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "RootTrust: Withdrawal failed");

        emit WithdrawalProcessed(msg.sender, amount);
    }

    /**
     * @dev Adds an approved oracle address
     * @param _oracle Address to approve as oracle
     */
    function addApprovedOracle(address _oracle) external onlyOwner {
        require(_oracle != address(0), "RootTrust: Invalid oracle address");
        approvedOracles[_oracle] = true;
        emit OracleApproved(_oracle);
    }

    /**
     * @dev Removes an approved oracle address
     * @param _oracle Address to revoke oracle status from
     */
    function revokeOracle(address _oracle) external onlyOwner {
        approvedOracles[_oracle] = false;
        emit OracleRevoked(_oracle);
    }

    /**
     * @dev Returns validator information for a specific task
     * @param _taskId Task ID
     * @param _validator Validator address
     * @return stakedAmount Amount of RBTC staked by validator
     * @return hasSubmitted Whether validator has submitted results
     * @return accuracyScore Validator's accuracy score
     * @return isApproved Whether validator is approved for rewards
     */
    function getValidatorInfo(uint256 _taskId, address _validator)
        external
        view
        taskExists(_taskId)
        returns (
            uint256 stakedAmount,
            bool hasSubmitted,
            uint256 accuracyScore,
            bool isApproved
        )
    {
        Validator memory v = taskValidators[_taskId][_validator];
        return (v.stakedAmount, v.hasSubmitted, v.accuracyScore, v.isApproved);
    }

    /**
     * @dev Returns all validators for a specific task
     * @param _taskId Task ID
     * @return Array of validator addresses
     */
    function getTaskValidators(uint256 _taskId)
        external
        view
        taskExists(_taskId)
        returns (address[] memory)
    {
        return tasks[_taskId].validatorAddresses;
    }

    /**
     * @dev Returns protocol information
     * @return name Protocol name
     * @return version Protocol version
     */
    function getProtocolInfo() external pure returns (string memory name, string memory version) {
        return (PROTOCOL_NAME, VERSION);
    }

    /**
     * @dev Returns validator reputation details
     * @param _validator Validator address
     * @return totalTasksParticipated Total number of tasks validator participated in
     * @return trustScore Validator's trust score (0-100)
     * @return totalEarnings Total RTTA tokens earned
     * @return successfulValidations Number of successful validations
     */
    function getValidatorReputation(address _validator)
        external
        view
        returns (
            uint256 totalTasksParticipated,
            uint256 trustScore,
            uint256 totalEarnings,
            uint256 successfulValidations
        )
    {
        ValidatorReputation memory rep = validatorReputations[_validator];
        return (
            rep.totalTasksParticipated,
            rep.trustScore,
            rep.totalEarnings,
            rep.successfulValidations
        );
    }
}
