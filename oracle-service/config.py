import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    # Oracle wallet
    ORACLE_PRIVATE_KEY = os.getenv('ROOTTRUST_ORACLE_PRIVATE_KEY')

    # Contract addresses
    CONTRACT_ADDRESS = os.getenv('ROOTTRUST_CONTRACT_ADDRESS', '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512')
    TOKEN_ADDRESS = os.getenv('ROOTTRUST_TOKEN_ADDRESS', '0x5FbDB2315678afecb367f032d93F642f64180aa3')

    # Network
    RPC_URL = os.getenv('RPC_URL', 'http://127.0.0.1:8545')
    CHAIN_ID = int(os.getenv('CHAIN_ID', '1337'))

    # Flask
    HOST = os.getenv('ORACLE_HOST', '0.0.0.0')
    PORT = int(os.getenv('ORACLE_PORT', '5000'))
    DEBUG = os.getenv('DEBUG', 'True').lower() == 'true'
