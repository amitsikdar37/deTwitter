import { UIManager } from './uiManager.js';
import { isValidAddress } from './utils.js';

export class MessageManager {
    constructor(contractService) {
        this.contractService = contractService;
        this.uiManager = new UIManager();
    }

    async sendMessage() {
        const recipient = document.getElementById('recipientAddress').value.trim();
        const content = document.getElementById('messageContent').value.trim();
        
        if (!recipient || !content) {
            this.uiManager.showError('Please fill in both recipient address and message content');
            return false;
        }
        
        if (!isValidAddress(recipient, this.contractService.web3Manager.web3)) {
            this.uiManager.showError('Invalid recipient address');
            return false;
        }

        try {
            const receipt = await this.contractService.sendMessage(content, recipient);
            
            if (receipt) {
                document.getElementById('recipientAddress').value = '';
                document.getElementById('messageContent').value = '';
                this.uiManager.showSuccess('Message sent successfully!');
                this.uiManager.addToRecentActivity('Message sent', receipt.transactionHash);
                return true;
            }
        } catch (error) {
            console.error('Error sending message:', error);
            return false;
        }
        
        return false;
    }

    loadConversations() {
        const conversationsList = document.getElementById('conversationsList');
        conversationsList.innerHTML = '<div class="no-content">Conversations feature requires additional contract functions to display message history.</div>';
    }
}
