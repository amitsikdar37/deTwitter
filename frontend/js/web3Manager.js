import { CONFIG } from './config.js';
import { UIManager } from './uiManager.js';

export class Web3Manager {
    constructor() {
        this.web3 = null;
        this.userAccount = null;
        this.uiManager = new UIManager();
    }

    async connectWallet() {
        try {
            if (typeof window.ethereum === 'undefined') {
                this.uiManager.showError('Please install MetaMask to use this application');
                return false;
            }

            this.web3 = new Web3(window.ethereum);
            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            this.userAccount = accounts[0];
            
            console.log('Connected account:', this.userAccount);
            
            if (CONFIG.CONTRACT_ADDRESS === 'YOUR_CONTRACT_ADDRESS_HERE') {
                this.uiManager.showError('Please update CONTRACT_ADDRESS with your deployed contract address');
                return false;
            }
            
            this.setupAccountChangeListener();
            this.uiManager.updateWalletUI(this.userAccount);
            await this.updateNetworkInfo();
            
            return true;
        } catch (error) {
            console.error('Error connecting wallet:', error);
            this.uiManager.showError('Failed to connect wallet: ' + error.message);
            return false;
        }
    }

    disconnectWallet() {
        this.web3 = null;
        this.userAccount = null;
        this.uiManager.updateWalletDisconnectedUI();
    }

    setupAccountChangeListener() {
        window.ethereum.on('accountsChanged', (accounts) => {
            if (accounts.length === 0) {
                this.disconnectWallet();
            } else {
                this.userAccount = accounts[0];
                this.uiManager.updateWalletUI(this.userAccount);
                // Trigger reload of user-specific data
                window.app.loadCurrentSectionData();
            }
        });
    }

    async updateNetworkInfo() {
        try {
            const networkId = await this.web3.eth.net.getId();
            const networkName = CONFIG.NETWORKS[networkId] || `Network ${networkId}`;
            this.uiManager.updateContractInfo(networkName, CONFIG.CONTRACT_ADDRESS);
        } catch (error) {
            console.error('Error updating network info:', error);
        }
    }

    async checkWalletConnection() {
        if (typeof window.ethereum === 'undefined') return false;
        
        this.web3 = new Web3(window.ethereum);
        const accounts = await this.web3.eth.getAccounts();
        
        if (accounts.length > 0) {
            this.userAccount = accounts[0];
            this.uiManager.updateWalletUI(this.userAccount);
            await this.updateNetworkInfo();
            return true;
        }
        return false;
    }

    isConnected() {
        return this.web3 !== null && this.userAccount !== null;
    }
}
