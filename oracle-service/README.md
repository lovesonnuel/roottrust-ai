# RootTrust AI Oracle Service

Python Flask service that validates AI models and submits results to the blockchain.

## Setup

1. **Create virtual environment:**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env
   ```

4. **Run the oracle:**
   ```bash
   python oracle.py
   ```

## API Endpoints

### Health Check
```bash
GET /health
```

Response:
```json
{
  "status": "healthy",
  "service": "RootTrust AI Oracle",
  "version": "1.0.0",
  "oracle_address": "0xf39F..."
}
```

### Validate AI Model
```bash
POST /validate
Content-Type: application/json

{
  "task_id": 1,
  "validator_address": "0x...",
  "dataset_cid": "QmXxx...",
  "model_cid": "QmYyy...",
  "validation_cid": "QmZzz..."
}
```

Response:
```json
{
  "success": true,
  "transaction_hash": "0xabc...",
  "metrics": {
    "accuracy": 85,
    "precision": 87,
    "recall": 83,
    "overall_score": 85
  }
}
```

### Get Validator Reputation
```bash
GET /reputation/0x...
```

## Architecture

```
oracle.py          # Main Flask application
config.py          # Configuration management
requirements.txt   # Python dependencies
```

## How It Works

1. Validator submits validation request to oracle
2. Oracle validates AI model (currently mock data)
3. Oracle calculates scores (accuracy, precision, recall)
4. Oracle submits results to smart contract
5. Smart contract updates validator reputation

## Development

For production deployment, implement actual AI validation:

```python
def validate_ai_model(self, dataset_cid, model_cid, validation_cid):
    # 1. Download from IPFS
    dataset = download_from_ipfs(dataset_cid)
    model = download_from_ipfs(model_cid)

    # 2. Run validation
    results = run_model_validation(model, dataset)

    # 3. Calculate metrics
    return calculate_metrics(results)
```

## Testing

```bash
# Test health endpoint
curl http://localhost:5000/health

# Test validation (requires running contracts)
curl -X POST http://localhost:5000/validate \
  -H "Content-Type: application/json" \
  -d '{
    "task_id": 1,
    "validator_address": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    "dataset_cid": "QmTest123",
    "model_cid": "QmModel456",
    "validation_cid": "QmResult789"
  }'
```
