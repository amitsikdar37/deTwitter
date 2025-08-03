import { UIManager } from './uiManager.js';
import { SETTINGS } from './config.js';

export class TweetManager {
    constructor(contractService) {
        this.contractService = contractService;
        this.uiManager = new UIManager();
    }

    async postTweet() {
        const content = document.getElementById('tweetContent').value.trim();
        
        if (!content) {
            this.uiManager.showError('Tweet content cannot be empty');
            return false;
        }

        if (content.length > SETTINGS.MAX_TWEET_LENGTH) {
            this.uiManager.showError('Tweet is too long');
            return false;
        }

        try {
            const receipt = await this.contractService.postTweet(content);
            
            if (receipt) {
                document.getElementById('tweetContent').value = '';
                this.uiManager.updateCharCount();
                this.uiManager.showSuccess('Tweet posted successfully!');
                this.uiManager.addToRecentActivity('Tweet posted', receipt.transactionHash);
                
                // Reload tweets after delay
                setTimeout(() => this.loadTweets(), 2000);
                return true;
            }
        } catch (error) {
            console.error('Error posting tweet:', error);
            return false;
        }
        
        return false;
    }

    async loadTweets() {
        if (!this.contractService.contract) return;

        try {
            const contractExists = await this.contractService.checkContractDeployment();
            if (!contractExists) return;

            console.log('Loading tweets from contract...');
            
            const tweets = await this.contractService.getLatestTweets(SETTINGS.TWEETS_PER_PAGE);
            console.log('Loaded tweets:', tweets);
            
            this.renderTweets(tweets);
            document.getElementById('totalTweets').textContent = tweets.length;
            
        } catch (error) {
            console.error('Error loading tweets:', error);
            
            if (error.message.includes('Returned values aren\'t valid')) {
                console.log('Contract might be empty or not properly deployed');
                this.renderTweets([]);
                this.uiManager.showError('No tweets found. Contract might be empty.');
            } else {
                this.uiManager.showError('Failed to load tweets: ' + error.message);
            }
        }
    }

    renderTweets(tweets) {
        const feed = document.getElementById('tweetFeed');
        feed.innerHTML = '';

        if (!tweets || tweets.length === 0) {
            feed.innerHTML = `
                <div class="no-content">
                    <h3>No tweets found</h3>
                    <p>Be the first to tweet on this decentralized platform!</p>
                </div>
            `;
            return;
        }

        tweets.forEach((tweet, index) => {
            console.log(`Tweet ${index}:`, tweet);
            const tweetElement = this.uiManager.createTweetElement(
                tweet, 
                this.contractService.web3Manager.userAccount
            );
            feed.appendChild(tweetElement);
        });
    }

    async loadUserProfile() {
        if (!this.contractService.contract || !this.contractService.web3Manager.userAccount) return;

        try {
            const userTweets = await this.contractService.getLatestTweetsOf(
                this.contractService.web3Manager.userAccount, 
                SETTINGS.TWEETS_PER_PAGE
            );
            
            document.getElementById('tweetCount').textContent = userTweets.length;
            
            const userTweetsContainer = document.getElementById('userTweets');
            userTweetsContainer.innerHTML = '';
            
            if (userTweets.length === 0) {
                userTweetsContainer.innerHTML = '<div class="no-content">You haven\'t posted any tweets yet.</div>';
            } else {
                userTweets.forEach(tweet => {
                    const tweetElement = this.uiManager.createTweetElement(
                        tweet, 
                        this.contractService.web3Manager.userAccount
                    );
                    userTweetsContainer.appendChild(tweetElement);
                });
            }
            
        } catch (error) {
            console.error('Error loading user profile:', error);
        }
    }
}
