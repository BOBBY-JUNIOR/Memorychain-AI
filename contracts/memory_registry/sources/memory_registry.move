module memory_registry::memory_registry {
    use std::string::{Self, String};
    use sui::object::{Self, UID};
    use sui::transfer;
    use sui::tx_context::{Self, TxContext};
    use sui::event;
    use sui::clock::{Self, Clock};

    /// A memory object owned by a user wallet
    public struct MemoryObject has key, store {
        id: UID,
        content_hash: String,
        walrus_blob_id: String,
        category: String,
        importance_score: u64,
        timestamp: u64,
        owner: address,
        verified: bool,
    }

    /// Admin capability for admin-level operations
    public struct AdminCap has key, store {
        id: UID,
    }

    // Events
    public struct MemoryRegistered has copy, drop {
        object_id: address,
        content_hash: String,
        walrus_blob_id: String,
        owner: address,
    }

    public struct MemoryVerified has copy, drop {
        object_id: address,
        verified_by: address,
    }

    public struct MemoryTransferred has copy, drop {
        object_id: address,
        from: address,
        to: address,
    }

    /// Initialize module — mint admin cap to deployer
    fun init(ctx: &mut TxContext) {
        transfer::transfer(
            AdminCap { id: object::new(ctx) },
            tx_context::sender(ctx)
        );
    }

    /// Register a new memory — caller becomes owner
    public entry fun register_memory(
        content_hash: String,
        walrus_blob_id: String,
        category: String,
        importance_score: u64,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let owner = tx_context::sender(ctx);
        let memory = MemoryObject {
            id: object::new(ctx),
            content_hash,
            walrus_blob_id,
            category,
            importance_score,
            timestamp: clock::timestamp_ms(clock),
            owner,
            verified: false,
        };

        event::emit(MemoryRegistered {
            object_id: object::uid_to_address(&memory.id),
            content_hash: memory.content_hash,
            walrus_blob_id: memory.walrus_blob_id,
            owner,
        });

        transfer::transfer(memory, owner);
    }

    /// Owner can self-verify their memory
    public entry fun verify_memory(memory: &mut MemoryObject, ctx: &mut TxContext) {
        assert!(memory.owner == tx_context::sender(ctx), 0);
        memory.verified = true;
        event::emit(MemoryVerified {
            object_id: object::uid_to_address(&memory.id),
            verified_by: tx_context::sender(ctx),
        });
    }

    /// Transfer memory ownership
    public entry fun transfer_memory(memory: MemoryObject, to: address, ctx: &mut TxContext) {
        let from = tx_context::sender(ctx);
        assert!(memory.owner == from, 0);

        event::emit(MemoryTransferred {
            object_id: object::uid_to_address(&memory.id),
            from,
            to,
        });

        transfer::transfer(memory, to);
    }

    /// Admin can verify any memory
    public entry fun admin_verify_memory(
        _cap: &AdminCap,
        memory: &mut MemoryObject,
        ctx: &mut TxContext,
    ) {
        memory.verified = true;
        event::emit(MemoryVerified {
            object_id: object::uid_to_address(&memory.id),
            verified_by: tx_context::sender(ctx),
        });
    }

    // === Getters ===
    public fun content_hash(m: &MemoryObject): &String { &m.content_hash }
    public fun walrus_blob_id(m: &MemoryObject): &String { &m.walrus_blob_id }
    public fun category(m: &MemoryObject): &String { &m.category }
    public fun importance_score(m: &MemoryObject): u64 { m.importance_score }
    public fun is_verified(m: &MemoryObject): bool { m.verified }
    public fun owner(m: &MemoryObject): address { m.owner }
    public fun timestamp(m: &MemoryObject): u64 { m.timestamp }
}
