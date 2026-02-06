use starknet::ContractAddress;

#[starknet::interface]
pub trait IShieldedPool<TContractState> {
    fn deposit(ref self: TContractState, commitment: u256, amount: u256);
    fn withdraw(
        ref self: TContractState,
        proof_with_hints: Span<felt252>,
        nullifier: u256,
        recipient: ContractAddress,
        amount: u256,
        commitment: u256,
        callback_target: ContractAddress,
        callback_selector: felt252,
        callback_args: Span<felt252>
    );
    fn is_nullifier_used(self: @TContractState, nullifier: u256) -> bool;
    fn is_commitment_deposited(self: @TContractState, commitment: u256) -> bool;
}

#[starknet::contract]
mod ShieldedPool {
    use starknet::{ContractAddress, get_caller_address, get_contract_address};
    use starknet::storage::{
        StoragePointerReadAccess, StoragePointerWriteAccess, StorageMapReadAccess, StorageMapWriteAccess
    };
    use openzeppelin_token::erc20::interface::{IERC20Dispatcher, IERC20DispatcherTrait};
    use verifier::groth16_verifier::{IGroth16VerifierBN254Dispatcher, IGroth16VerifierBN254DispatcherTrait};
    use core::array::SpanTrait;
    use core::traits::Into;
    use core::option::OptionTrait;
    use core::poseidon::poseidon_hash_span;
    use super::IShieldedPool;

    #[storage]
    struct Storage {
        token: ContractAddress,
        verifier: ContractAddress,
        commitments: starknet::storage::Map<u256, bool>,
        nullifiers: starknet::storage::Map<u256, bool>,
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    enum Event {
        Deposit: Deposit,
        Withdraw: Withdraw,
        CallbackExecuted: CallbackExecuted,
    }

    #[derive(Drop, starknet::Event)]
    struct Deposit {
        #[key]
        commitment: u256,
        amount: u256,
    }

    #[derive(Drop, starknet::Event)]
    struct Withdraw {
        #[key]
        nullifier: u256,
        recipient: ContractAddress,
        amount: u256,
    }

    #[derive(Drop, starknet::Event)]
    struct CallbackExecuted {
        target: ContractAddress,
        selector: felt252,
        success: bool
    }

    #[constructor]
    fn constructor(
        ref self: ContractState,
        token: ContractAddress,
        verifier: ContractAddress
    ) {
        self.token.write(token);
        self.verifier.write(verifier);
    }

    #[abi(embed_v0)]
    impl ShieldedPoolImpl of IShieldedPool<ContractState> {
        fn deposit(ref self: ContractState, commitment: u256, amount: u256) {
            let caller = get_caller_address();
            let token_dispatcher = IERC20Dispatcher { contract_address: self.token.read() };
            token_dispatcher.transfer_from(caller, get_contract_address(), amount);
            self.commitments.write(commitment, true);
            self.emit(Deposit { commitment, amount });
        }

        fn withdraw(
            ref self: ContractState,
            proof_with_hints: Span<felt252>,
            nullifier: u256,
            recipient: ContractAddress,
            amount: u256,
            commitment: u256,
            callback_target: ContractAddress,
            callback_selector: felt252,
            callback_args: Span<felt252>
        ) {
            // 1. Basic checks
            assert(!self.nullifiers.read(nullifier), 'Nullifier already used');
            assert(self.commitments.read(commitment), 'Commitment not found');

            // 2. Verify ZK Proof
            let verifier_dispatcher = IGroth16VerifierBN254Dispatcher { 
                contract_address: self.verifier.read() 
            };
            
            let public_inputs = match verifier_dispatcher.verify_groth16_proof_bn254(proof_with_hints) {
                Result::Ok(inputs) => inputs,
                Result::Err(e) => {
                    panic!("ZK Proof Verification Failed: {}", e);
                }
            };

                    // Public inputs order from Circom (Total 7):
                    // 0: amount, 1: recipient, 2: commitment, 3: nullifier,
                    // 4: callbackTarget, 5: callbackSelector, 6: callbackArgsHash
                    let p_amount: u256 = *public_inputs.at(0);
                    let p_recipient_u256: u256 = *public_inputs.at(1);
                    let p_commitment: u256 = *public_inputs.at(2);
                    let p_nullifier: u256 = *public_inputs.at(3);
                    let p_cb_target_u256: u256 = *public_inputs.at(4);
                    let p_cb_selector_u256: u256 = *public_inputs.at(5);
                    let p_cb_args_hash_u256: u256 = *public_inputs.at(6);

            // Reconstruct Cairo types from u256 proof inputs
            let p_recipient_felt: felt252 = p_recipient_u256.try_into().expect('Invalid recipient address');
            let p_recipient: ContractAddress = p_recipient_felt.try_into().unwrap();

            let p_cb_target_felt: felt252 = p_cb_target_u256.try_into().expect('Invalid callback target');
            let p_cb_target: ContractAddress = p_cb_target_felt.try_into().unwrap();

            let p_cb_selector: felt252 = p_cb_selector_u256.try_into().expect('Invalid callback selector');
            
            let p_cb_args_hash: felt252 = p_cb_args_hash_u256.try_into().expect('Invalid callback args hash');

            // Compute hash of the provided callback args to verify against the proof
            let actual_args_hash = poseidon_hash_span(callback_args);

            // 3. SOUNDNESS CHECKS
            assert(p_amount == amount, 'Amount mismatch');
            assert(p_recipient == recipient, 'Recipient mismatch');
            assert(p_commitment == commitment, 'Commitment mismatch');
            assert(p_nullifier == nullifier, 'Nullifier mismatch');
            assert(p_cb_target == callback_target, 'CB Target mismatch');
            assert(p_cb_selector == callback_selector, 'CB Selector mismatch');
            assert(p_cb_args_hash == actual_args_hash, 'CB Args mismatch');

            // 4. Effects (Nullify)
            self.nullifiers.write(nullifier, true);
            
            // 5. Interactions - Transfer Funds
            let token_dispatcher = IERC20Dispatcher { contract_address: self.token.read() };
            token_dispatcher.transfer(recipient, amount);

            // 6. Programmable Action - Execute Callback if target is not zero
            if (callback_target.into() != 0) {
                match starknet::syscalls::call_contract_syscall(callback_target, callback_selector, callback_args) {
                    Result::Ok(_) => {
                        self.emit(CallbackExecuted { target: callback_target, selector: callback_selector, success: true });
                    },
                    Result::Err(_revert_reason) => {
                        // We emit an event instead of reverting so the withdrawal still completes
                        self.emit(CallbackExecuted { target: callback_target, selector: callback_selector, success: false });
                    }
                }
            }

            self.emit(Withdraw { nullifier, recipient, amount });
        }

        fn is_nullifier_used(self: @ContractState, nullifier: u256) -> bool {
            self.nullifiers.read(nullifier)
        }

        fn is_commitment_deposited(self: @ContractState, commitment: u256) -> bool {
            self.commitments.read(commitment)
        }
    }
}
