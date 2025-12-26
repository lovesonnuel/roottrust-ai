from flask import Flask, request, jsonify
from web3 import Web3
import json
import logging
from datetime import datetime
from config import Config

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger('RootTrustOracle')

app = Flask(__name__)

class RootTrustOracle:
    def __init__(self):
        self.w3 = Web3(Web3.HTTPProvider(Config.RPC_URL))

        if not self.w3.is_connected():
            raise Exception(f"Failed to connect to {Config.RPC_URL}")

        logger.info(f"✅ Connected to blockchain at {Config.RPC_URL}")
        logger.info(f"Chain ID: {self.w3.eth.chain_id}")

        with open('../artifacts/contracts/RootTrustAIContract.sol/RootTrustAIContract.json', 'r') as f:
            contract_json = json.load(f)
            self.contract_abi = contract_json['abi']

        self.contract = self.w3.eth.contract(
            address=Web3.to_checksum_address(Config.CONTRACT_ADDRESS),
            abi=self.contract_abi
        )

        if not Config.ORACLE_PRIVATE_KEY:
            raise Exception("ORACLE_PRIVATE_KEY not set in environment")

        self.account = self.w3.eth.account.from_key(Config.ORACLE_PRIVATE_KEY)
        logger.info(f"Oracle address: {self.account.address}")

        balance = self.w3.eth.get_balance(self.account.address)
        logger.info(f"Oracle balance: {self.w3.from_wei(balance, 'ether')} ETH")

    def validate_ai_model(self, dataset_cid, model_cid, validation_cid):
        """
        Validates an AI model against a dataset
        Returns accuracy score (0-100)

        In production, this would:
        1. Download model and dataset from IPFS
        2. Run actual validation tests
        3. Calculate real metrics

        For now, returns mock data
        """
        logger.info(f"Validating model {model_cid} with dataset {dataset_cid}")

        accuracy = 85  # Mock score
        precision = 87
        recall = 83
        f1_score = 85

        metrics = {
            'accuracy': accuracy,
            'precision': precision,
            'recall': recall,
            'f1_score': f1_score,
            'overall_score': accuracy,  # accuracy as overall score
            'validation_timestamp': datetime.utcnow().isoformat(),
            'oracle_version': 'RootTrust-v1.0'
        }

        logger.info(f"Validation complete. Score: {accuracy}")
        return metrics

    def submit_to_blockchain(self, task_id, validator_address, result_cid, score):
        """
        Submits validation results to the blockchain
        """
        try:
            validator_address = Web3.to_checksum_address(validator_address)

            logger.info(f"Submitting validation for task {task_id}, validator {validator_address}")

            # Build transaction
            txn = self.contract.functions.submitValidationResults(
                task_id,
                validator_address,
                result_cid,
                score
            ).build_transaction({
                'from': self.account.address,
                'nonce': self.w3.eth.get_transaction_count(self.account.address),
                'gas': 300000,
                'gasPrice': self.w3.eth.gas_price,
            })

            signed_txn = self.w3.eth.account.sign_transaction(txn, Config.ORACLE_PRIVATE_KEY)

            # Send transaction (handle both old and new web3.py versions)
            raw_tx = signed_txn.rawTransaction if hasattr(signed_txn, 'rawTransaction') else signed_txn.raw_transaction
            tx_hash = self.w3.eth.send_raw_transaction(raw_tx)

            logger.info(f"Transaction sent: {tx_hash.hex()}")

            # Wait for receipt
            receipt = self.w3.eth.wait_for_transaction_receipt(tx_hash)

            if receipt['status'] == 1:
                logger.info(f"✅ Validation submitted successfully!")
                return tx_hash.hex()
            else:
                logger.error("Transaction failed")
                return None

        except Exception as e:
            logger.error(f"Error submitting to blockchain: {e}")
            raise

# Initialize oracle
oracle = RootTrustOracle()

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'RootTrust AI Oracle',
        'version': '1.0.0',
        'network': Config.RPC_URL,
        'oracle_address': oracle.account.address
    })

@app.route('/validate', methods=['POST'])
def validate():
    """
    Main validation endpoint

    Request body:
    {
        "task_id": 1,
        "validator_address": "0x...",
        "dataset_cid": "Qm...",
        "model_cid": "Qm...",
        "validation_cid": "Qm..."
    }
    """
    try:
        data = request.json

        # Validate required fields
        required = ['task_id', 'validator_address', 'dataset_cid', 'model_cid', 'validation_cid']
        for field in required:
            if field not in data:
                return jsonify({'error': f'Missing field: {field}'}), 400

        task_id = int(data['task_id'])
        validator_address = data['validator_address']
        dataset_cid = data['dataset_cid']
        model_cid = data['model_cid']
        validation_cid = data['validation_cid']

        logger.info(f"Received validation request for task {task_id}")

        # Perform AI validation
        metrics = oracle.validate_ai_model(dataset_cid, model_cid, validation_cid)

        # Submit to blockchain
        tx_hash = oracle.submit_to_blockchain(
            task_id,
            validator_address,
            validation_cid,
            metrics['overall_score']
        )

        return jsonify({
            'success': True,
            'transaction_hash': tx_hash,
            'metrics': metrics,
            'timestamp': datetime.utcnow().isoformat()
        })

    except Exception as e:
        logger.error(f"Error in validation: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/reputation/<address>', methods=['GET'])
def get_reputation(address):
    """Get validator reputation from blockchain"""
    try:
        address = Web3.to_checksum_address(address)

        reputation = oracle.contract.functions.getValidatorReputation(address).call()

        return jsonify({
            'validator': address,
            'tasks_participated': reputation[0],
            'trust_score': reputation[1],
            'total_earnings': str(reputation[2]),
            'successful_validations': reputation[3]
        })

    except Exception as e:
        logger.error(f"Error getting reputation: {e}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    logger.info("🚀 Starting RootTrust AI Oracle Service")
    logger.info(f"Listening on {Config.HOST}:{Config.PORT}")
    app.run(host=Config.HOST, port=Config.PORT, debug=Config.DEBUG)
