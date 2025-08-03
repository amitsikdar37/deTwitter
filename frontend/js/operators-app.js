import { CONFIG } from './config.js';
import { Web3Manager } from './web3Manager.js';
import { ContractService } from './contractService.js';
import { UIManager } from './uiManager.js';
import { OperatorManager } from './operatorManager.js';

class OperatorsApp {
    constructor() {
        this.web3Manager = new Web3Manager();
        this.contractService = new ContractService(this.web3Manager);
        this.uiManager = new UIManager();
        this.operatorManager = new OperatorManager(this.contractService);
        
        this.init();
    }

    async init() {
        // First check if contract address is set
        if (CONFIG.CONTRACT_ADDRESS === 'YOUR_CONTRACT_ADDRESS_HERE') {
            this.uiManager.showError('Please update CONTRACT_ADDRESS in config.js with your deployed contract address');
            return;
        }

        this.setupEventListeners();
        this.setupPageSpecificElements();
        
        // Check wallet connection
        const isConnected = await this.web3Manager.checkWalletConnection();
        
        if (isConnected) {
            // CRITICAL: Initialize contract after wallet is connected
            this.contractService.initContract();
            
            // Verify contract was initialized successfully
            const contractExists = await this.contractService.checkContractDeployment();
            if (contractExists) {
                this.updatePageInfo();
                console.log('Contract successfully initialized');
            } else {
                this.uiManager.showError('Contract not found at the specified address');
            }
        }
    }

    setupEventListeners() {
        // Wallet connection
        document.getElementById('connectWallet')?.addEventListener('click', async () => {
            try {
                this.uiManager.showLoading(true);
                const connected = await this.web3Manager.connectWallet();
                
                if (connected) {
                    // CRITICAL: Initialize contract after successful connection
                    this.contractService.initContract();
                    
                    // Verify contract initialization
                    const contractExists = await this.contractService.checkContractDeployment();
                    if (contractExists) {
                        this.updatePageInfo();
                        this.uiManager.showSuccess('Wallet connected and contract initialized successfully!');
                    } else {
                        this.uiManager.showError('Contract not found at the specified address');
                    }
                }
            } catch (error) {
                console.error('Connection error:', error);
                this.uiManager.showError('Failed to connect wallet: ' + error.message);
            } finally {
                this.uiManager.showLoading(false);
            }
        });

        document.getElementById('disconnectWallet')?.addEventListener('click', () => {
            this.web3Manager.disconnectWallet();
            this.clearPageInfo();
        });

        // Operator management - Enhanced with better validation
        document.getElementById('allowOperatorBtn')?.addEventListener('click', async () => {
            if (!this.validateConnection()) return;
            await this.operatorManager.allowOperator();
        });

        document.getElementById('disallowOperatorBtn')?.addEventListener('click', async () => {
            if (!this.validateConnection()) return;
            await this.operatorManager.disallowOperator();
        });

        document.getElementById('checkOperatorBtn')?.addEventListener('click', async () => {
            if (!this.validateConnection()) return;
            await this.operatorManager.checkOperatorStatus();
        });

        document.getElementById('postOperatorTweetBtn')?.addEventListener('click', async () => {
            if (!this.validateConnection()) return;
            await this.operatorManager.postTweetAsOperator();
        });

        document.getElementById('sendOperatorMessageBtn')?.addEventListener('click', async () => {
            if (!this.validateConnection()) return;
            await this.sendMessageAsOperator();
        });
    }

    // Enhanced validation method
    validateConnection() {
        if (!this.web3Manager.isConnected()) {
            this.uiManager.showError('Please connect your wallet first');
            return false;
        }

        if (!this.contractService.contract) {
            this.uiManager.showError('Contract not initialized. Please reconnect your wallet.');
            console.error('Contract is null - reinitializing...');
            
            // Try to reinitialize contract
            this.contractService.initContract();
            
            if (!this.contractService.contract) {
                this.uiManager.showError('Failed to initialize contract. Check your contract address in config.js');
                return false;
            }
        }

        return true;
    }

    // Rest of your methods remain the same...
    setupPageSpecificElements() {
        const operatorTweetContent = document.getElementById('operatorTweetContent');
        if (operatorTweetContent) {
            operatorTweetContent.addEventListener('input', () => this.updateOperatorCharCount());
        }

        const checkAddressInput = document.getElementById('checkOperatorAddress');
        if (checkAddressInput) {
            checkAddressInput.addEventListener('input', () => {
                const resultDiv = document.getElementById('operatorStatusResult');
                if (resultDiv) {
                    resultDiv.innerHTML = '';
                    resultDiv.className = 'operator-status-result';
                }
            });
        }
    }

    updateOperatorCharCount() {
        const content = document.getElementById('operatorTweetContent')?.value || '';
        const charCount = document.getElementById('operatorCharCount');
        const postBtn = document.getElementById('postOperatorTweetBtn');
        
        if (!charCount || !postBtn) return;
        
        charCount.textContent = content.length;
        
        if (content.length > 250) {
            charCount.parentElement.classList.add('warning');
        } else {
            charCount.parentElement.classList.remove('warning');
        }
        
        if (content.length > 280) {
            charCount.parentElement.classList.add('danger');
            postBtn.disabled = true;
        } else {
            charCount.parentElement.classList.remove('danger');
            postBtn.disabled = content.trim().length === 0;
        }
    }

    async sendMessageAsOperator() {
        const fromAddress = document.getElementById('messageFromAddress')?.value.trim();
        const toAddress = document.getElementById('messageToAddress')?.value.trim();
        const content = document.getElementById('operatorMessageContent')?.value.trim();
        
        if (!fromAddress || !toAddress || !content) {
            this.uiManager.showError('Please fill in all fields');
            return;
        }
        
        if (!this.web3Manager.web3?.utils.isAddress(fromAddress)) {
            this.uiManager.showError('Invalid from address');
            return;
        }
        
        if (!this.web3Manager.web3?.utils.isAddress(toAddress)) {
            this.uiManager.showError('Invalid to address');
            return;
        }

        try {
            const receipt = await this.contractService.sendMessageAsOperator(fromAddress, toAddress, content);
            
            if (receipt) {
                document.getElementById('messageFromAddress').value = '';
                document.getElementById('messageToAddress').value = '';
                document.getElementById('operatorMessageContent').value = '';
                this.uiManager.showSuccess('Message sent as operator successfully!');
                this.uiManager.addToRecentActivity('Message sent as operator', receipt.transactionHash);
            }
        } catch (error) {
            console.error('Error sending message as operator:', error);
            if (error.message.includes('You Are Not An Operator')) {
                this.uiManager.showError('You are not authorized as an operator for this address');
            } else {
                this.uiManager.showError('Failed to send message as operator: ' + (error.message || 'Unknown error'));
            }
        }
    }

    updatePageInfo() {
        if (this.web3Manager.userAccount) {
            const userAddressElement = document.getElementById('userAddress');
            if (userAddressElement) {
                userAddressElement.textContent = 
                    `${this.web3Manager.userAccount.substring(0, 6)}...${this.web3Manager.userAccount.substring(38)}`;
            }
        }
        
        this.web3Manager.updateNetworkInfo();
    }

    clearPageInfo() {
        const elements = {
            'userAddress': 'Not connected',
            'networkName': 'Not connected',
            'contractAddress': 'Not deployed'
        };
        
        Object.entries(elements).forEach(([id, text]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = text;
        });
        
        // Clear form fields
        const inputs = ['operatorAddress', 'checkOperatorAddress', 'tweetForAddress', 'operatorTweetContent', 'messageFromAddress', 'messageToAddress', 'operatorMessageContent'];
        inputs.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.value = '';
        });
        
        // Clear status result
        const resultDiv = document.getElementById('operatorStatusResult');
        if (resultDiv) {
            resultDiv.innerHTML = '';
            resultDiv.className = 'operator-status-result';
        }
        
        // Clear activity
        const activityElement = document.getElementById('recentActivity');
        if (activityElement) {
            activityElement.innerHTML = '<div class="no-activity">No recent activity</div>';
        }
    }
}

// Initialize with error handling
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.operatorsApp = new OperatorsApp();
    } catch (error) {
        console.error('Failed to initialize operators app:', error);
    }
});
