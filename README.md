# ZKPay 🛡️
**Stateless Shielded Payment Gateway on Starknet**

ZKPay is a private payment gateway built on Starknet. It allows users to deposit funds into a common pool and withdraw them to any recipient address without leaving an on-chain link between the sender and the receiver. 

The protocol uses **Zero-Knowledge Proofs (Groth16)** to ensure that while the withdrawal is verified by the blockchain, the specific deposit being claimed remains a secret known only to the user.

---

## 🏗️ How it Works (The Privacy Model)

### 1. The Flow
1.  **Deposit**: You create a "Commitment" (a hash of a secret, an amount, and optional callback data) and send funds to the `ShieldedPool` contract.
2.  **Shielding**: Your funds sit in the pool along with everyone else's. On-chain, only your commitment is visible—no one knows the secret or the purpose of the payment yet.
3.  **Prove**: When it's time to claim, you generate a **ZK-Proof** locally in your browser. This proof mathematically "links" your knowledge of the secret to a valid on-chain commitment without revealing *which* commitment it is.
4.  **Release**: The `ShieldedPool` verifies the proof using a **Garaga Verifier**. If valid, it releases the funds to the recipient and records a "Nullifier" to prevent you from claiming the same deposit twice.

### 🔒 What is Private? 
*   **The Link**: Observers cannot link a specific deposit transaction to a specific withdrawal transaction.
*   **The Secret**: Your invoice secret never leaves your browser.
*   **Programmable Actions**: Callback parameters are hidden inside the commitment until the moment of withdrawal.

### 🌐 What is Public?
*   **Amounts**: The amount being withdrawn is public (to ensure the pool isn't drained).
*   **The Nullifier**: A unique hash is published on-chain to prevent double-spending.
*   **Contract Interaction**: The fact that *someone* is depositing or withdrawing is visible.

---

## ⚙️ Programmable Callbacks

ZKPay supports **Programmable Actions** (callbacks) that are triggered automatically when a payment is claimed. Unlike traditional gateways, these callbacks happen during **Withdrawal** rather than **Deposit**.

### Why Withdrawal and not Deposit?

1.  **Security (Anti-Hijacking)**: If callbacks happened at deposit, a malicious customer could "hijack" the payment by providing their own callback parameters (e.g., minting an NFT to themselves instead of the merchant). By placing it at withdrawal, the callback is protected by the **ZK-Proof**. Only the holder of the invoice secret (the merchant) can reveal and trigger the action.
2.  **Privacy (Shielded Metadata)**: Callback parameters (like order IDs or recipient addresses) remain hidden inside the ZK commitment while the funds are in the pool. They are only revealed at the moment of claim, keeping the purpose of the transaction private.
3.  **The "Pay-to-Unlock" Model**: 
    *   **The Old Way**: A merchant waits for a "PaymentReceived" callback to ship an item.
    *   **The ZKPay Way**: The merchant knows the customer has paid by checking `is_commitment_deposited` on-chain. The **Callback** is then used to "unlock" or "release" the digital asset (like minting an NFT or updating a database) exactly when the merchant claims their funds. This ensures the action and the revenue collection happen in one atomic, secure step.

---

## 🚀 Setup & Installation

### 1. Prerequisites
You need the following tools installed on your system:
*   **Cairo & Scarb**: `v2.14.0`
*   **Starknet Foundry (sncast)**: `v0.53.0`
*   **Node.js**: `v20+`
*   **Circom**: [Installation Guide](https://docs.circom.io/getting-started/installation/)
*   **SnarkJS**: `npm install -g snarkjs`
*   **Garaga CLI**: `pip install garaga`

---

## 🛠️ Step-by-Step Guide to Run ZKPay

### Phase 1: Zero-Knowledge Circuits
Navigate to the `circom_circuits` folder to build the privacy logic.

```bash
cd circom_circuits

# 1. Install dependencies
npm install

# 2. Compile the circuit
mkdir -p build
circom shielded_pool.circom --wasm --r1cs -o ./build -l node_modules

# 3. Generate Development "Powers of Tau" (One-time setup)
snarkjs powersoftau new bn128 12 pot12_0000.ptau -v
snarkjs powersoftau contribute pot12_0000.ptau pot12_0001.ptau --name="First contribution" -v -e="random text"
snarkjs powersoftau prepare phase2 pot12_0001.ptau powersOfTau28_hez_final_12.ptau -v

# 4. Setup Groth16 Proving Key
snarkjs groth16 setup build/shielded_pool.r1cs powersOfTau28_hez_final_12.ptau shielded_pool_final.zkey

# 5. Export Verification Key (JSON)
snarkjs zkey export verificationkey shielded_pool_final.zkey verification_key.json

# 6. Generate Cairo Verifier (Garaga)
# When prompted for project name, enter: verifier
garaga gen --system groth16 --vk verification_key.json

# 7. Move generated files to the Smart Contract package
mv verifier/src/groth16_verifier.cairo ../contracts/verifier/src/
mv verifier/src/groth16_verifier_constants.cairo ../contracts/verifier/src/

# 8. Sync ZK artifacts to the Frontend
cp build/shielded_pool_js/shielded_pool.wasm ../frontend/public/circuits/
cp shielded_pool_final.zkey ../frontend/public/circuits/shielded_pool.zkey
cp verification_key.json ../frontend/public/circuits/verification_key.json
```

---

### Phase 2: Smart Contracts
Build and deploy the verifier and the shielded pool to Starknet Sepolia.

```bash
cd ../contracts

# 1. Build all contracts
scarb build

# 2. Declare and Deploy the Verifier
sncast --account <YOUR_ACCOUNT> declare --package verifier --contract-name Groth16VerifierBN254 --network sepolia
sncast --account <YOUR_ACCOUNT> deploy --class-hash <VERIFIER_CLASS_HASH> --network sepolia

# 3. Declare and Deploy the Shielded Pool
sncast --account <YOUR_ACCOUNT> declare --package pool --contract-name ShieldedPool --network sepolia
sncast --account <YOUR_ACCOUNT> deploy \
  --class-hash <POOL_CLASS_HASH> \
  --constructor-calldata <WBTC_TOKEN_ADDRESS> <VERIFIER_CONTRACT_ADDRESS> \
  --network sepolia
```

---

### Phase 3: Frontend
Connect your frontend to the deployed contracts.

```bash
cd ../frontend

# 1. Install dependencies
npm install

# 2. Configure environment
# Copy the example and fill in your NEW contract addresses
cp .env.example .env.local

# 3. Run the app
npm run dev
```

### Deployed Contract Addresses (Starknet Sepolia)
> **Note:** We use a custom WBTC token rather than the canonical Ekubo WBTC. At the time of development, the Ekubo testnet did not have sufficient STRK/WBTC liquidity available.

*   **WBTC Token** (custom): `0x073f419715bf83f4fb40325052d34a8dd477bc6a0af788ed98d9754e0d1cd241`
*   **Groth16 Verifier**: `0x07dd1b1e5a31daac2e43e105b95c83ec20b909e0b68053ce2c244b1fcaaf81c1`
*   **ShieldedPool**: `0x0620bc4942a2cd2c5bb453b8525c24fb4aa3ab04cdf74a20e774f3ebef9b3a93`

---

## 🎨 Mint Example (Callback Demo)
The `mint_example` is a dummy NFT contract used to demonstrate ZKPay's "Programmable Actions" (callbacks). It allows minting a ZKPX NFT to any recipient address as part of the withdrawal flow.

### Deployment Commands
```bash
# 1. Declare the NFT Class
sncast --account <ACCOUNT_NAME> declare --package mint_example --contract-name MintExample --network sepolia

# 2. Deploy the NFT Contract
sncast --account <ACCOUNT_NAME> deploy --class-hash 0x748553d1ce66310cb38ad624790a90360569fee697606cb7f66ddabd493391 --network sepolia
```

### Deployed Artifacts (Recorded for Reference)
*   **Class Hash**: `0x748553d1ce66310cb38ad624790a90360569fee697606cb7f66ddabd493391`
*   **Declaration TX**: `0x783b6e50161d832c15f46cb835f9df42b95ecbeab008ac25bd1e8cb6dde00e4`
*   **Contract Address**: `0x07662848608bda643d029f98231dd8378e5a544fc87ba90dd36d27a27153a8e6`
*   **Deployment TX**: `0x00f379321f2295dc4654740881a73a94e478cb6a1e79dfa7637f3dd079980122`

---

## 📜 Technical Stack
*   **Smart Contracts**: Cairo 2.14.0 (Starknet)
*   **ZK-Proof System**: Circom / Groth16 (BN254)
*   **On-chain Verifier**: Garaga 1.0.1
*   **Frontend**: Next.js 15, Starknet.js v9, Snarkjs
*   **Cryptography**: Poseidon Hash (Optimized for ZK)
