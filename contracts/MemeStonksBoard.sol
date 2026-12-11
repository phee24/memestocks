// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title MemeStonksBoard
/// @notice Minimal onchain meme board for MemeStonks (Base Stocks Maxxing,
///         Meme and Community Economies track). Stores memes and one vote
///         per address per meme. Deployed on Base Sepolia (testnet only).
contract MemeStonksBoard {
    struct Meme {
        uint256 id;
        string ticker;
        string topText;
        string bottomText;
        string creator;
        uint256 votes;
        uint256 createdAt;
    }

    uint256 public memeCount;
    mapping(uint256 => Meme) private memes;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    event MemeCreated(uint256 indexed id, string ticker, string creator, uint256 createdAt);
    event Voted(uint256 indexed id, address indexed voter, uint256 votes);

    /// @notice Create a meme onchain. Returns the new meme id (1-based).
    function createMeme(
        string calldata ticker,
        string calldata topText,
        string calldata bottomText,
        string calldata creator
    ) external returns (uint256 id) {
        require(bytes(ticker).length > 0, "ticker required");
        require(bytes(topText).length > 0, "top text required");
        require(bytes(bottomText).length > 0, "bottom text required");
        require(bytes(creator).length > 0, "creator required");
        memeCount += 1;
        id = memeCount;
        memes[id] = Meme({
            id: id,
            ticker: ticker,
            topText: topText,
            bottomText: bottomText,
            creator: creator,
            votes: 0,
            createdAt: block.timestamp
        });
        emit MemeCreated(id, ticker, creator, block.timestamp);
    }

    /// @notice Upvote a meme. One vote per address per meme.
    function upvote(uint256 id) external {
        require(id > 0 && id <= memeCount, "meme does not exist");
        require(!hasVoted[id][msg.sender], "already voted");
        hasVoted[id][msg.sender] = true;
        memes[id].votes += 1;
        emit Voted(id, msg.sender, memes[id].votes);
    }

    /// @notice Read a meme by id.
    function getMeme(uint256 id) external view returns (Meme memory) {
        require(id > 0 && id <= memeCount, "meme does not exist");
        return memes[id];
    }
}
