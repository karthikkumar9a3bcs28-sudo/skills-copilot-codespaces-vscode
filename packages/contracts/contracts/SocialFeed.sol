// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract SocialFeed is Ownable {
    struct Post {
        address author;
        string cid;
        uint256 timestamp;
    }

    Post[] public posts;

    event PostCreated(address indexed author, uint256 indexed postId, string cid);

    function createPost(string calldata cid) external {
        posts.push(Post({author: msg.sender, cid: cid, timestamp: block.timestamp}));
        emit PostCreated(msg.sender, posts.length - 1, cid);
    }

    function getPost(uint256 index) external view returns (Post memory) {
        require(index < posts.length, "Invalid post index");
        return posts[index];
    }

    function totalPosts() external view returns (uint256) {
        return posts.length;
    }
}
