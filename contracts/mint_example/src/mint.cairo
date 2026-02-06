use starknet::ContractAddress;

#[starknet::interface]
pub trait IMintExample<TContractState> {
    fn mint_nft(ref self: TContractState, recipient: ContractAddress);
}

#[starknet::contract]
mod MintExample {
    use openzeppelin_token::erc721::ERC721Component;
    use openzeppelin_introspection::src5::SRC5Component;
    use starknet::ContractAddress;
    use starknet::storage::{StoragePointerReadAccess, StoragePointerWriteAccess};
    use super::IMintExample;

    component!(path: ERC721Component, storage: erc721, event: ERC721Event);
    component!(path: SRC5Component, storage: src5, event: SRC5Event);

    // ERC721 Mixins
    #[abi(embed_v0)]
    impl ERC721Impl = ERC721Component::ERC721Impl<ContractState>;
    #[abi(embed_v0)]
    impl ERC721MetadataImpl = ERC721Component::ERC721MetadataImpl<ContractState>;
    #[abi(embed_v0)]
    impl SRC5Impl = SRC5Component::SRC5Impl<ContractState>;

    // Internal Impls
    impl ERC721InternalImpl = ERC721Component::InternalImpl<ContractState>;

    // Hooks Impl (Required for OZ ERC721)
    impl ERC721HooksEmptyImpl of ERC721Component::ERC721HooksTrait<ContractState> {}

    #[storage]
    struct Storage {
        #[substorage(v0)]
        erc721: ERC721Component::Storage,
        #[substorage(v0)]
        src5: SRC5Component::Storage,
        next_token_id: u256,
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    enum Event {
        #[flat]
        ERC721Event: ERC721Component::Event,
        #[flat]
        SRC5Event: SRC5Component::Event,
    }

    #[constructor]
    fn constructor(ref self: ContractState) {
        let name: ByteArray = "ZKPay Example NFT";
        let symbol: ByteArray = "ZKPX";
        let base_uri: ByteArray = "https://api.zkpay.io/nft/";
        
        self.erc721.initializer(name, symbol, base_uri);
        self.next_token_id.write(1);
    }

    #[abi(embed_v0)]
    impl MintExampleImpl of IMintExample<ContractState> {
        fn mint_nft(ref self: ContractState, recipient: ContractAddress) {
            let token_id = self.next_token_id.read();
            self.erc721.mint(recipient, token_id);
            self.next_token_id.write(token_id + 1);
        }
    }
}
