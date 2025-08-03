import { CONFIG } from './config.js';
import { UIManager } from './uiManager.js';

export class ContractService {
    constructor(web3Manager) {
        this.web3Manager = web3Manager;
        this.contract = null;
        this.uiManager = new UIManager();
        this.initContract();
    }

    initContract() {
        if (this.web3Manager.web3) {
            this.contract = new this.web3Manager.web3.eth.Contract(
                CONFIG.CONTRACT_ABI, 
                CONFIG.CONTRACT_ADDRESS
            );
        }
    }

    async checkContractDeployment() {
        try {
            const code = await this.web3Manager.web3.eth.getCode(CONFIG.CONTRACT_ADDRESS);
            console.log('Contract code length:', code.length);
            
            if (code === '0x' || code === '0x0') {
                console.error('No contract deployed at address:', CONFIG.CONTRACT_ADDRESS);
                return false;
            }
            
            console.log('Contract exists at:', CONFIG.CONTRACT_ADDRESS);
            return true;
        } catch (error) {
            console.error('Error checking contract deployment:', error);
            return false;
        }
    }

    async executeTransaction(method, params = [], showLoading = true) {
        if (!this.web3Manager.isConnected()) {
            this.uiManager.showError('Please connect your wallet first');
            return null;
        }

        try {
            if (showLoading) this.uiManager.showLoading(true);
            
            const gasEstimate = await method.estimateGas({ 
                from: this.web3Manager.userAccount 
            });
            
            const receipt = await method.send({
                from: this.web3Manager.userAccount,
                gas: Math.floor(gasEstimate * CONFIG.SETTINGS.GAS_MULTIPLIER)
            });
            
            return receipt;
        } catch (error) {
            console.error('Transaction error:', error);
            this.uiManager.showError('Transaction failed: ' + (error.message || 'Unknown error'));
            return null;
        } finally {
            if (showLoading) this.uiManager.showLoading(false);
        }
    }

    async callContractMethod(method, ...params) {
        try {
            return await method.call();
        } catch (error) {
            console.error('Contract call error:', error);
            throw error;
        }
    }

    // Contract method wrappers
    async getLatestTweets(count) {
        return await this.callContractMethod(
            this.contract.methods.getLatestTweets(count)
        );
    }

    async getLatestTweetsOf(user, count) {
        return await this.callContractMethod(
            this.contract.methods.getLatestTweetsOf(user, count)
        );
    }

    async postTweet(content) {
        const method = this.contract.methods.tweet(content);
        return await this.executeTransaction(method);
    }

    async sendMessage(content, recipient) {
        const method = this.contract.methods.sendMessage(content, recipient);
        return await this.executeTransaction(method);
    }

    async followUser(address) {
        const method = this.contract.methods.follow(address);
        return await this.executeTransaction(method);
    }

    async allowOperator(operatorAddress) {
        const method = this.contract.methods.allow(operatorAddress);
        return await this.executeTransaction(method);
    }

    async disallowOperator(operatorAddress) {
        const method = this.contract.methods.disallow(operatorAddress);
        return await this.executeTransaction(method);
    }

    async getFollowingAddress(userAddress, index) {
        return await this.callContractMethod(
            this.contract.methods.following(userAddress, index)
        );
    }
    
    async checkOperatorStatus(owner, operator) {
        return await this.callContractMethod(
            this.contract.methods.operators(owner, operator)
        );
    }

    async postTweetAsOperator(fromAddress, content) {
        const method = this.contract.methods.tweet(fromAddress, content);
        return await this.executeTransaction(method);
    }

    async sendMessageAsOperator(fromAddress, toAddress, content) {
        const method = this.contract.methods.sendMessage(fromAddress, toAddress, content);
        return await this.executeTransaction(method);
    }

    async allowOperator(operatorAddress) {
        if (!this.contract) {
            throw new Error('Contract not initialized. Please connect your wallet and try again.');
        }
        
        const method = this.contract.methods.allow(operatorAddress);
        return await this.executeTransaction(method);
    }

    async disallowOperator(operatorAddress) {
        if (!this.contract) {
            throw new Error('Contract not initialized. Please connect your wallet and try again.');
        }
        
        const method = this.contract.methods.disallow(operatorAddress);
        return await this.executeTransaction(method);
    }

    async checkOperatorStatus(owner, operator) {
        if (!this.contract) {
            throw new Error('Contract not initialized. Please connect your wallet and try again.');
        }
        
        return await this.callContractMethod(
            this.contract.methods.operators(owner, operator)
        );
    }
}
