// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

contract demo {
    struct Tweet {
        uint ID;
        address author;
        string content;
        uint creationTimestamp;
    }

    struct Message {
        uint ID;
        string content;
        address sender;
        address reciever;
        uint creationTimestamp;
    }

    mapping ( uint => Tweet ) public tweets;
    mapping ( address => uint[] )public tweetsOf;
    mapping ( address => mapping ( address => Message[] )) public conversations;
    mapping ( address => mapping ( address => bool )) public operators;
    mapping ( address => address[] ) public following;


    uint tweetId = 1;
    uint messageId = 1;

    function allow( address _operator ) external {
        require(_operator != msg.sender, 'Cannot Allow Self Operator');
        operators[msg.sender][_operator] = true;
    }

    function disallow(address _operator) external {
        require(_operator != msg.sender, 'Cannot Allow Self Operator');
        operators[msg.sender][_operator] = false;
    }

    function _tweet( address _from, string memory _content ) internal {
        tweets[tweetId] = Tweet({
            ID: tweetId,
            author: _from,
            content: _content,
            creationTimestamp: block.timestamp
        });

        tweetsOf[_from].push(tweetId);

        tweetId ++ ; 
    }
    
    function _sendMessage( address _from, address _to, string memory _content ) internal {
        conversations[_from][_to].push(
            Message({
                ID: messageId,
                content: _content,
                sender: _from,
                reciever: _to,
                creationTimestamp: block.timestamp 
            })
        );

        messageId++ ; 
    }

    function tweet( string memory _content ) external {
        _tweet( msg.sender, _content );
    }

    function tweet( address _from, string memory _content ) external {
        require( operators[_from][msg.sender], 'You Are Not An Operator' );
        _tweet( _from, _content );
    }

    function sendMessage( string memory _content, address _to ) external {
        _sendMessage( msg.sender, _to, _content );
    }

    function sendMessage ( address _from, address _to, string memory _content ) external {
        require ( operators[_from][msg.sender], 'You Are Not An Operator' );
        _sendMessage( _from, _to, _content );
    }

    function follow(address _followed) external {
        require( msg.sender != _followed, 'Cannot Follow Yourself');
        following[ msg.sender ].push( _followed );
    }

    function getLatestTweets( uint count ) external view returns( Tweet[] memory ) {
        uint total = tweetId - 1;
        uint limit = count < total ? count : total;
        Tweet[] memory items = new Tweet[](limit);

        uint idx = 0;
        for(uint i = total; i > 0 && idx < limit; i--) {
            items[idx++] = tweets[i];
        }
        return items;
    }

    function getLatestTweetsOf(address user, uint count) external view returns (Tweet[] memory) {
        uint[] storage ids = tweetsOf[user];
        uint total = ids.length;
        uint limit = count < total ? count : total;
        Tweet[] memory items = new Tweet[](limit);

        uint idx = 0;
        for (uint i = total; i > 0 && idx < limit; i--) {
            items[idx++] = tweets[ids[i-1]];
        }
        return items;
    }
}

