// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title AgriculturalRegistry
 * @notice Stores only SHA-256 data hashes on-chain; full agricultural payloads remain off-chain.
 */
contract AgriculturalRegistry {
    struct Record {
        bytes32 dataHash;
        address registrant;
        string crop;
        string module;
        uint256 timestamp;
        bool verified;
    }

    address public owner;
    uint256 public recordCount;
    mapping(uint256 => Record) public records;
    mapping(bytes32 => uint256) public hashToRecordId;

    event RecordRegistered(
        uint256 indexed recordId,
        bytes32 indexed dataHash,
        address indexed registrant,
        string crop,
        string module
    );
    event RecordVerified(uint256 indexed recordId, bool valid);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function registerDataHash(
        bytes32 dataHash,
        string calldata crop,
        string calldata module
    ) external returns (uint256 recordId) {
        require(dataHash != bytes32(0), "Invalid hash");
        require(hashToRecordId[dataHash] == 0, "Hash already registered");

        recordCount += 1;
        recordId = recordCount;
        records[recordId] = Record({
            dataHash: dataHash,
            registrant: msg.sender,
            crop: crop,
            module: module,
            timestamp: block.timestamp,
            verified: false
        });
        hashToRecordId[dataHash] = recordId;

        emit RecordRegistered(recordId, dataHash, msg.sender, crop, module);
    }

    function verifyRecord(uint256 recordId, bytes32 recomputedHash) external {
        Record storage record = records[recordId];
        require(record.dataHash != bytes32(0), "Record not found");
        bool valid = record.dataHash == recomputedHash;
        record.verified = valid;
        emit RecordVerified(recordId, valid);
    }

    function getRecord(uint256 recordId) external view returns (Record memory) {
        return records[recordId];
    }
}
