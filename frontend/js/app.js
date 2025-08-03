import { Web3Manager } from './web3Manager.js';
import { ContractService } from './contractService.js';
import { UIManager } from './uiManager.js';
import { TweetManager } from './tweetManager.js';
import { MessageManager } from './messageManager.js';
import { FollowManager } from './followManager.js';
import { OperatorManager } from './operatorManager.js';

class DecentralizedTwitterApp {
    constructor() {
        this.web3Manager = new Web3Manager();
        this.contractService = new ContractService(this.web3Manager);
        this.uiManager = new UIManager();
        this.tweetManager = new TweetManager(this.contractService);
        this.followManager = new FollowManager(this.contractService);
        this.operatorManager = new OperatorManager(this.contractService);
        
        this.currentSection = 'home';
        this.init();
    }

    async init() {
        this.setupEventListeners();
        const isConnected = await this.web3Manager.checkWalletConnection();
        
        if (isConnected) {
            this.contractService.initContract();
            this.loadCurrentSectionData();
        }
        
        this.showSection('home');
    }

    setupEventListeners() {
        // Wallet connection
        document.getElementById('connectWallet')?.addEventListener('click', async () => {
            const connected = await this.web3Manager.connectWallet();
            if (connected) {
                this.contractService.initContract();
                this.loadCurrentSectionData();
            }
        });

        document.getElementById('disconnectWallet')?.addEventListener('click', () => {
            this.web3Manager.disconnectWallet();
        });

        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const section = e.currentTarget.dataset.section;
                
                // Check if it's the operators section
                if (section === 'operators') {
                    // Don't prevent default since we want the link to work normally
                    // The operators page will open in a new tab due to target="_blank"
                    return;
                }
                
                // For other sections, prevent default and show section
                e.preventDefault();
                this.showSection(section);
            });
        });

        // Tweet functionality
        document.getElementById('postTweetBtn')?.addEventListener('click', () => {
            this.tweetManager.postTweet();
        });

        document.getElementById('refreshTweets')?.addEventListener('click', () => {
            this.tweetManager.loadTweets();
        });

        // Following
        document.getElementById('followBtn')?.addEventListener('click', () => {
            this.followManager.followUser();
        });

        // New operator event listeners
        document.getElementById('checkOperatorBtn')?.addEventListener('click', () => {
            this.operatorManager.checkOperatorStatus();
        });

        document.getElementById('postOperatorTweetBtn')?.addEventListener('click', () => {
            this.operatorManager.postTweetAsOperator();
        });
    }

    showSection(sectionName) {
        this.currentSection = sectionName;
        this.uiManager.showSection(sectionName);
        this.loadCurrentSectionData();
    }

    async loadCurrentSectionData() {
        if (!this.web3Manager.isConnected()) return;

        switch (this.currentSection) {
            case 'home':
                await this.tweetManager.loadTweets();
                break;
            case 'profile':
                await this.tweetManager.loadUserProfile();
                break;
            case 'following':
                await this.followManager.loadFollowingList();
                break;
        }
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    window.app = new DecentralizedTwitterApp();
});
