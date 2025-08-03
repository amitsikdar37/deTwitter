import { UIManager } from './uiManager.js';
import { isValidAddress, formatAddress } from './utils.js';
import { CONFIG } from './config.js';

export class OperatorManager {
    constructor(contractService) {
        this.contractService = contractService;
        this.uiManager = new UIManager();
        this.setupOperatorEventListeners();
    }

    setupOperatorEventListeners() {
        // Character counter for operator tweet
        const operatorTweetContent = document.getElementById('operatorTweetContent');
        if (operatorTweetContent) {
            operatorTweetContent.addEventListener('input', this.updateOperatorCharCount.bind(this));
        }
    }

    updateOperatorCharCount() {
        const content = document.getElementById('operatorTweetContent').value;
        const charCount = document.getElementById('operatorCharCount');
        const postBtn = document.getElementById('postOperatorTweetBtn');
        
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

    async allowOperator() {
        const operatorAddress = document.getElementById('operatorAddress').value.trim();
        
        if (!this.validateOperatorAddress(operatorAddress)) return false;

        try {
            const receipt = await this.contractService.allowOperator(operatorAddress);
            
            if (receipt) {
                document.getElementById('operatorAddress').value = '';
                this.uiManager.showSuccess('Operator allowed successfully!');
                this.uiManager.addToRecentActivity('Operator allowed', receipt.transactionHash);
                this.loadCurrentOperators(); // Refresh operators list
                return true;
            }
        } catch (error) {
            console.error('Error allowing operator:', error);
            return false;
        }
        
        return false;
    }

    async disallowOperator() {
        const operatorAddress = document.getElementById('operatorAddress').value.trim();
        
        if (!this.validateOperatorAddress(operatorAddress)) return false;

        try {
            const receipt = await this.contractService.disallowOperator(operatorAddress);
            
            if (receipt) {
                document.getElementById('operatorAddress').value = '';
                this.uiManager.showSuccess('Operator disallowed successfully!');
                this.uiManager.addToRecentActivity('Operator disallowed', receipt.transactionHash);
                this.loadCurrentOperators(); // Refresh operators list
                return true;
            }
        } catch (error) {
            console.error('Error disallowing operator:', error);
            return false;
        }
        
        return false;
    }

    async checkOperatorStatus() {
        const addressToCheck = document.getElementById('checkOperatorAddress').value.trim();
        
        if (!addressToCheck) {
            this.uiManager.showError('Please enter an address to check');
            return;
        }
        
        if (!isValidAddress(addressToCheck, this.contractService.web3Manager.web3)) {
            this.uiManager.showError('Invalid address');
            return;
        }

        try {
            const isOperator = await this.contractService.checkOperatorStatus(
                this.contractService.web3Manager.userAccount, 
                addressToCheck
            );
            
            const resultDiv = document.getElementById('operatorStatusResult');
            
            if (isOperator) {
                resultDiv.className = 'operator-status-result allowed';
                resultDiv.innerHTML = `
                    <i class="fas fa-check-circle"></i>
                    ${formatAddress(addressToCheck)} is authorized as your operator
                `;
            } else {
                resultDiv.className = 'operator-status-result not-allowed';
                resultDiv.innerHTML = `
                    <i class="fas fa-times-circle"></i>
                    ${formatAddress(addressToCheck)} is not authorized as your operator
                `;
            }
            
        } catch (error) {
            console.error('Error checking operator status:', error);
            this.uiManager.showError('Failed to check operator status');
        }
    }

    async postTweetAsOperator() {
        const targetAddress = document.getElementById('tweetForAddress').value.trim();
        const content = document.getElementById('operatorTweetContent').value.trim();
        
        if (!targetAddress || !content) {
            this.uiManager.showError('Please fill in both target address and tweet content');
            return false;
        }
        
        if (!isValidAddress(targetAddress, this.contractService.web3Manager.web3)) {
            this.uiManager.showError('Invalid target address');
            return false;
        }

        if (content.length > CONFIG.SETTINGS.MAX_TWEET_LENGTH) {
            this.uiManager.showError('Tweet is too long');
            return false;
        }

        try {
            const receipt = await this.contractService.postTweetAsOperator(targetAddress, content);
            
            if (receipt) {
                document.getElementById('tweetForAddress').value = '';
                document.getElementById('operatorTweetContent').value = '';
                this.updateOperatorCharCount();
                this.uiManager.showSuccess('Tweet posted as operator successfully!');
                this.uiManager.addToRecentActivity('Tweet posted as operator', receipt.transactionHash);
                return true;
            }
        } catch (error) {
            console.error('Error posting tweet as operator:', error);
            if (error.message.includes('You Are Not An Operator')) {
                this.uiManager.showError('You are not authorized as an operator for this address');
            } else {
                this.uiManager.showError('Failed to post tweet as operator');
            }
            return false;
        }
        
        return false;
    }

    async loadCurrentOperators() {
        // Note: Since the contract doesn't have a direct way to get all operators,
        // this is a placeholder. In a real implementation, you might want to:
        // 1. Track operators in local storage
        // 2. Add events to the contract to track operator changes
        // 3. Add a getter function to the contract
        
        const operatorsList = document.getElementById('currentOperatorsList');
        operatorsList.innerHTML = `
            <div class="no-content">
                <p>To view current operators, you need to check individual addresses using the "Check Status" feature above.</p>
                <p><small>Consider adding the addresses you've granted operator permissions to your notes.</small></p>
            </div>
        `;
    }

    validateOperatorAddress(operatorAddress) {
        if (!operatorAddress) {
            this.uiManager.showError('Please enter an operator address');
            return false;
        }
        
        if (!isValidAddress(operatorAddress, this.contractService.web3Manager.web3)) {
            this.uiManager.showError('Invalid address');
            return false;
        }

        if (operatorAddress.toLowerCase() === this.contractService.web3Manager.userAccount.toLowerCase()) {
            this.uiManager.showError('You cannot set yourself as an operator');
            return false;
        }

        return true;
    }

    initializeOperatorSection() {
        this.loadCurrentOperators();
        
        // Clear any previous results
        const resultDiv = document.getElementById('operatorStatusResult');
        if (resultDiv) {
            resultDiv.innerHTML = '';
            resultDiv.className = 'operator-status-result';
        }
    }
}
