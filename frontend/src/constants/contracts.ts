export const WBTC_ADDRESS = process.env.NEXT_PUBLIC_WBTC_ADDRESS || "0x0";
export const VERIFIER_ADDRESS = process.env.NEXT_PUBLIC_VERIFIER_ADDRESS || "0x0";
export const POOL_ADDRESS = process.env.NEXT_PUBLIC_POOL_ADDRESS || "0x0";

export const POOL_ABI = [
  {
    "name": "ShieldedPoolImpl",
    "type": "impl",
    "interface_name": "pool::shielded_pool::IShieldedPool"
  },
  {
    "name": "pool::shielded_pool::IShieldedPool",
    "type": "interface",
    "items": [
      {
        "name": "deposit",
        "type": "function",
        "inputs": [
          { "name": "commitment", "type": "core::integer::u256" },
          { "name": "amount", "type": "core::integer::u256" }
        ],
        "outputs": [],
        "state_mutability": "external"
      },
      {
        "name": "withdraw",
        "type": "function",
        "inputs": [
          { "name": "proof_with_hints", "type": "core::span::Span::<core::felt252>" },
          { "name": "nullifier", "type": "core::integer::u256" },
          { "name": "recipient", "type": "core::starknet::contract_address::ContractAddress" },
          { "name": "amount", "type": "core::integer::u256" },
          { "name": "commitment", "type": "core::integer::u256" },
          { "name": "callback_target", "type": "core::starknet::contract_address::ContractAddress" },
          { "name": "callback_selector", "type": "core::felt252" },
          { "name": "callback_args", "type": "core::span::Span::<core::felt252>" }
        ],
        "outputs": [],
        "state_mutability": "external"
      },
      {
        "name": "is_nullifier_used",
        "type": "function",
        "inputs": [{ "name": "nullifier", "type": "core::integer::u256" }],
        "outputs": [{ "type": "core::bool" }],
        "state_mutability": "view"
      },
      {
        "name": "is_commitment_deposited",
        "type": "function",
        "inputs": [{ "name": "commitment", "type": "core::integer::u256" }],
        "outputs": [{ "type": "core::bool" }],
        "state_mutability": "view"
      }
    ]
  }
];

export const ERC20_ABI = [
  {
    "name": "transfer",
    "type": "function",
    "inputs": [
      { "name": "recipient", "type": "core::starknet::contract_address::ContractAddress" },
      { "name": "amount", "type": "core::integer::u256" }
    ],
    "outputs": [{ "name": "success", "type": "core::bool" }],
    "state_mutability": "external"
  },
  {
    "name": "approve",
    "type": "function",
    "inputs": [
      { "name": "spender", "type": "core::starknet::contract_address::ContractAddress" },
      { "name": "amount", "type": "core::integer::u256" }
    ],
    "outputs": [{ "name": "success", "type": "core::bool" }],
    "state_mutability": "external"
  },
  {
    "name": "balance_of",
    "type": "function",
    "inputs": [{ "name": "account", "type": "core::starknet::contract_address::ContractAddress" }],
    "outputs": [{ "name": "balance", "type": "core::integer::u256" }],
    "state_mutability": "view"
  }
];
