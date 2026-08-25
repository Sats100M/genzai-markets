// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title GenzaiSeal
 * @notice The commit half of Genzai's daily sealed reveal.
 *
 * Each UTC day is an epoch. During an epoch anyone may submit exactly one seal:
 * a timelock-encrypted call, encrypted to the drand round that publishes at
 * 00:00 UTC the following day. The contract stores a commitment to the
 * ciphertext and emits the ciphertext itself in an event, where it lives
 * permanently in calldata at a fraction of storage cost.
 *
 * The contract deliberately cannot read seals. Nothing here decrypts, and no
 * privileged party exists who can. Openability is a property of time and the
 * League of Entropy beacon, not of permissions — which is why the reveal is
 * unstoppable rather than voluntary. A reveal that required the sealer to come
 * back and disclose would only ever surface winners, and the resulting index
 * would measure survivorship instead of belief.
 */
contract GenzaiSeal {
    uint256 public constant DAY = 86_400;

    /// @notice keccak256 of the ciphertext each address sealed in an epoch.
    mapping(uint256 => mapping(address => bytes32)) public commitmentOf;

    /// @notice How many seals an epoch received.
    mapping(uint256 => uint256) public sealCount;

    /// @notice Sum of weights sealed in an epoch, for weighting the index.
    mapping(uint256 => uint256) public totalWeight;

    /// @notice Consecutive-epoch streak, and the last epoch each address sealed.
    mapping(address => uint256) public streakOf;
    mapping(address => uint256) public lastEpochOf;

    /// @notice Lifetime count of seals per address.
    mapping(address => uint256) public sealsOf;

    /// @notice Optional source of stake weight. Address zero means everyone is weight 1.
    IWeightSource public immutable weightSource;

    event Sealed(
        uint256 indexed epoch,
        address indexed sealer,
        bytes32 commitment,
        uint64 weight,
        uint64 streak,
        bytes ciphertext
    );

    error AlreadySealed(uint256 epoch);
    error WrongEpoch(uint256 given, uint256 current);
    error EmptyCiphertext();
    error CiphertextTooLarge(uint256 size);

    /// Generous ceiling: a real seal is ~850 bytes armored.
    uint256 public constant MAX_CIPHERTEXT = 8_192;

    constructor(IWeightSource _weightSource) {
        weightSource = _weightSource;
    }

    /// @notice The epoch currently open for sealing.
    function currentEpoch() public view returns (uint256) {
        return block.timestamp / DAY;
    }

    /// @notice The instant an epoch's seals become readable by anyone.
    function revealTime(uint256 epoch) public pure returns (uint256) {
        return (epoch + 1) * DAY;
    }

    /**
     * @notice Submit this epoch's seal.
     * @param epoch Must equal the current epoch. Passed explicitly so a
     *        transaction that sits in the mempool across midnight reverts rather
     *        than silently landing in the wrong day.
     * @param ciphertext The timelock-encrypted payload. Emitted, never stored.
     */
    function seal(uint256 epoch, bytes calldata ciphertext) external {
        uint256 current = currentEpoch();
        if (epoch != current) revert WrongEpoch(epoch, current);
        if (ciphertext.length == 0) revert EmptyCiphertext();
        if (ciphertext.length > MAX_CIPHERTEXT) revert CiphertextTooLarge(ciphertext.length);
        if (commitmentOf[epoch][msg.sender] != bytes32(0)) revert AlreadySealed(epoch);

        bytes32 commitment = keccak256(ciphertext);
        commitmentOf[epoch][msg.sender] = commitment;

        // Streak continues only across consecutive epochs. A missed day resets to 1,
        // and there is deliberately no way to backfill.
        uint256 last = lastEpochOf[msg.sender];
        uint256 newStreak = (last != 0 && last == epoch - 1) ? streakOf[msg.sender] + 1 : 1;
        streakOf[msg.sender] = newStreak;
        lastEpochOf[msg.sender] = epoch;
        unchecked { sealsOf[msg.sender] += 1; }

        uint64 weight = _weightOf(msg.sender);
        unchecked {
            sealCount[epoch] += 1;
            totalWeight[epoch] += weight;
        }

        emit Sealed(epoch, msg.sender, commitment, weight, uint64(newStreak), ciphertext);
    }

    /// @notice Whether an address has already sealed a given epoch.
    function hasSealed(uint256 epoch, address who) external view returns (bool) {
        return commitmentOf[epoch][who] != bytes32(0);
    }

    /**
     * @notice Verify a ciphertext against what an address committed to.
     * @dev Anyone reconstructing the index calls this to prove the plaintext they
     *      decrypted corresponds to what was actually sealed, with no trust in
     *      whoever published the index.
     */
    function verify(uint256 epoch, address who, bytes calldata ciphertext) external view returns (bool) {
        return commitmentOf[epoch][who] == keccak256(ciphertext);
    }

    function _weightOf(address who) internal view returns (uint64) {
        if (address(weightSource) == address(0)) return 1;
        try weightSource.weightOf(who) returns (uint64 w) {
            return w == 0 ? 1 : w;
        } catch {
            // A misbehaving weight source must never block sealing.
            return 1;
        }
    }
}

/// @notice Supplies stake-derived weight. Staking raises a call's weight, which
///         raises the reputation at risk as well as the reward.
interface IWeightSource {
    function weightOf(address who) external view returns (uint64);
}
