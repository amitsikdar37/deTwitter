import { CONFIG } from './config.js';
import { Web3Manager } from './web3Manager.js';
import { ContractService } from './contractService.js';
import { UIManager } from './uiManager.js';
import { MessageManager } from './messageManager.js';
import { formatAddress, getTimeAgo } from './utils.js';

class MessagesApp {
    constructor() {
        this.web3Manager = new Web3Manager();
        this.contractService = new ContractService(this.web3Manager);
        this.uiManager = new UIManager();
        this.messageManager = new MessageManager(this.contractService);
        
        this.currentConversation = null;
        this.conversations = new Map();
        this.init();
    }

    async init() {
        // Check contract address
        if (CONFIG.CONTRACT_ADDRESS === 'YOUR_CONTRACT_ADDRESS_HERE') {
            this.uiManager.showError('Please update CONTRACT_ADDRESS in config.js with your deployed contract address');
            return;
        }

        this.setupEventListeners();
        this.setupPageSpecificElements();
        
        const isConnected = await this.web3Manager.checkWalletConnection();
        
        if (isConnected) {
            this.contractService.initContract();
            const contractExists = await this.contractService.checkContractDeployment();
            if (contractExists) {
                this.updatePageInfo();
                this.loadConversations();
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
                    this.contractService.initContract();
                    const contractExists = await this.contractService.checkContractDeployment();
                    if (contractExists) {
                        this.updatePageInfo();
                        this.loadConversations();
                        this.uiManager.showSuccess('Wallet connected successfully!');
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

        // Message functionality
        document.getElementById('sendMessageBtn')?.addEventListener('click', async () => {
            if (!this.validateConnection()) return;
            await this.sendMessage();
        });

        document.getElementById('validateAddressBtn')?.addEventListener('click', () => {
            this.validateRecipientAddress();
        });

        document.getElementById('refreshConversations')?.addEventListener('click', async () => {
            if (!this.validateConnection()) return;
            await this.loadConversations();
        });

        // Search functionality
        document.getElementById('searchConversations')?.addEventListener('input', (e) => {
            this.filterConversations(e.target.value);
        });

        // Clear chat
        document.getElementById('clearChatBtn')?.addEventListener('click', () => {
            this.clearCurrentChat();
        });
    }

    setupPageSpecificElements() {
        // Message character counter
        const messageContent = document.getElementById('messageContent');
        if (messageContent) {
            messageContent.addEventListener('input', () => this.updateMessageCharCount());
        }

        // Recipient address input
        const recipientAddress = document.getElementById('recipientAddress');
        if (recipientAddress) {
            recipientAddress.addEventListener('input', () => {
                this.resetValidation();
            });
            
            recipientAddress.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.validateRecipientAddress();
                }
            });
        }
    }

    validateConnection() {
        if (!this.web3Manager.isConnected()) {
            this.uiManager.showError('Please connect your wallet first');
            return false;
        }

        if (!this.contractService.contract) {
            this.uiManager.showError('Contract not initialized. Please reconnect your wallet.');
            return false;
        }

        return true;
    }

    updateMessageCharCount() {
        const content = document.getElementById('messageContent')?.value || '';
        const charCount = document.getElementById('messageCharCount');
        const sendBtn = document.getElementById('sendMessageBtn');
        
        if (!charCount || !sendBtn) return;
        
        charCount.textContent = content.length;
        
        if (content.length > 400) {
            charCount.parentElement.classList.add('warning');
        } else {
            charCount.parentElement.classList.remove('warning');
        }
        
        if (content.length > 500) {
            charCount.parentElement.classList.add('danger');
            sendBtn.disabled = true;
        } else {
            charCount.parentElement.classList.remove('danger');
            sendBtn.disabled = content.trim().length === 0;
        }
    }

    validateRecipientAddress() {
        const recipientInput = document.getElementById('recipientAddress');
        const address = recipientInput.value.trim();
        
        if (!address) {
            this.uiManager.showError('Please enter a recipient address');
            return false;
        }
        
        if (!this.web3Manager.web3?.utils.isAddress(address)) {
            this.uiManager.showError('Invalid Ethereum address');
            recipientInput.classList.add('error');
            return false;
        }
        
        if (address.toLowerCase() === this.web3Manager.userAccount?.toLowerCase()) {
            this.uiManager.showError('You cannot send a message to yourself');
            recipientInput.classList.add('error');
            return false;
        }
        
        recipientInput.classList.remove('error');
        recipientInput.classList.add('valid');
        this.uiManager.showSuccess('Valid address!');
        
        // Load conversation with this address
        this.loadConversationWith(address);
        
        return true;
    }

    resetValidation() {
        const recipientInput = document.getElementById('recipientAddress');
        if (recipientInput) {
            recipientInput.classList.remove('error', 'valid');
        }
    }

    async sendMessage() {
        const recipientAddress = document.getElementById('recipientAddress')?.value.trim();
        const content = document.getElementById('messageContent')?.value.trim();
        
        if (!recipientAddress || !content) {
            this.uiManager.showError('Please fill in both recipient address and message content');
            return;
        }
        
        if (!this.validateRecipientAddress()) {
            return;
        }

        try {
            const receipt = await this.messageManager.sendMessage();
            
            if (receipt) {
                // Add message to current conversation immediately
                this.addMessageToConversation(recipientAddress, {
                    content: content,
                    sender: this.web3Manager.userAccount,
                    receiver: recipientAddress,
                    timestamp: Date.now() / 1000,
                    sent: true
                });
                
                // Clear input
                document.getElementById('messageContent').value = '';
                this.updateMessageCharCount();
                
                // Refresh conversations list
                setTimeout(() => this.loadConversations(), 2000);
            }
        } catch (error) {
            console.error('Error sending message:', error);
        }
    }

    async loadConversations() {
        if (!this.web3Manager.userAccount) return;
        
        try {
            // This is a placeholder since the contract doesn't have a direct way to get conversations
            // In a real implementation, you would need to track conversations
            this.renderConversationsList();
            this.updateStats();
            
        } catch (error) {
            console.error('Error loading conversations:', error);
            this.uiManager.showError('Failed to load conversations');
        }
    }

    renderConversationsList() {
        const conversationsList = document.getElementById('conversationsList');
        
        if (this.conversations.size === 0) {
            conversationsList.innerHTML = `
                <div class="no-conversations">
                    <div style="text-align: center; padding: 40px 20px; color: #71767b;">
                        <i class="fas fa-comments" style="font-size: 48px; margin-bottom: 16px; color: #2f3336;"></i>
                        <h3>No conversations yet</h3>
                        <p>Start a conversation by entering an address and sending a message</p>
                    </div>
                </div>
            `;
            return;
        }
        
        conversationsList.innerHTML = '';
        
        Array.from(this.conversations.entries()).forEach(([address, messages]) => {
            const lastMessage = messages[messages.length - 1];
            const conversationItem = this.createConversationItem(address, lastMessage);
            conversationsList.appendChild(conversationItem);
        });
    }

    createConversationItem(address, lastMessage) {
        const div = document.createElement('div');
        div.className = 'conversation-item';
        div.dataset.address = address;
        
        const timeAgo = lastMessage ? getTimeAgo(new Date(lastMessage.timestamp * 1000)) : '';
        const preview = lastMessage ? 
            (lastMessage.sent ? `You: ${lastMessage.content}` : lastMessage.content) : 
            'No messages';
        
        div.innerHTML = `
            <div class="conversation-avatar">
                ${address.substring(2, 4).toUpperCase()}
            </div>
            <div class="conversation-info">
                <div class="conversation-address">${formatAddress(address)}</div>
                <div class="conversation-preview">${preview.substring(0, 50)}${preview.length > 50 ? '...' : ''}</div>
            </div>
            <div class="conversation-meta">
                ${timeAgo}
            </div>
        `;
        
        div.addEventListener('click', () => {
            this.selectConversation(address);
        });
        
        return div;
    }

    selectConversation(address) {
        // Update UI to show selected conversation
        document.querySelectorAll('.conversation-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const selectedItem = document.querySelector(`[data-address="${address}"]`);
        if (selectedItem) {
            selectedItem.classList.add('active');
        }
        
        // Update recipient input
        document.getElementById('recipientAddress').value = address;
        this.validateRecipientAddress();
        
        // Load conversation messages
        this.loadConversationWith(address);
    }

    loadConversationWith(address) {
        this.currentConversation = address;
        
        // Update chat header
        const chatPartner = document.getElementById('chatPartner');
        const chatStatus = document.getElementById('chatStatus');
        const clearChatBtn = document.getElementById('clearChatBtn');
        
        chatPartner.innerHTML = `
            <i class="fas fa-user-circle"></i>
            <span>${formatAddress(address)}</span>
        `;
        
        chatStatus.textContent = `Address: ${address}`;
        clearChatBtn.style.display = 'block';
        
        // Render messages
        this.renderMessages(address);
    }

    renderMessages(address) {
        const messagesArea = document.getElementById('messagesArea');
        const messages = this.conversations.get(address) || [];
        
        if (messages.length === 0) {
            messagesArea.innerHTML = `
                <div class="no-conversation">
                    <i class="fas fa-comments"></i>
                    <h3>Start a conversation</h3>
                    <p>Send the first message to ${formatAddress(address)}</p>
                </div>
            `;
            return;
        }
        
        messagesArea.innerHTML = '';
        
        messages.forEach(message => {
            const messageElement = this.createMessageBubble(message);
            messagesArea.appendChild(messageElement);
        });
        
        // Scroll to bottom
        messagesArea.scrollTop = messagesArea.scrollHeight;
    }

    createMessageBubble(message) {
        const div = document.createElement('div');
        div.className = `message-bubble ${message.sent ? 'sent' : 'received'}`;
        
        const timestamp = new Date(message.timestamp * 1000);
        const timeString = timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        div.innerHTML = `
            <div class="message-content">${message.content}</div>
            <div class="message-timestamp">${timeString}</div>
        `;
        
        return div;
    }

    addMessageToConversation(address, message) {
        if (!this.conversations.has(address)) {
            this.conversations.set(address, []);
        }
        
        this.conversations.get(address).push(message);
        
        // If this is the current conversation, update the display
        if (this.currentConversation === address) {
            this.renderMessages(address);
        }
        
        // Update conversations list
        this.renderConversationsList();
    }

    clearCurrentChat() {
        if (!this.currentConversation) return;
        
        const messagesArea = document.getElementById('messagesArea');
        messagesArea.innerHTML = `
            <div class="no-conversation">
                <i class="fas fa-comments"></i>
                <h3>No conversation selected</h3>
                <p>Choose a conversation from the left panel or start a new message</p>
            </div>
        `;
        
        document.getElementById('chatPartner').innerHTML = `
            <i class="fas fa-user-circle"></i>
            <span>Select a conversation</span>
        `;
        
        document.getElementById('chatStatus').textContent = '';
        document.getElementById('clearChatBtn').style.display = 'none';
        document.getElementById('recipientAddress').value = '';
        
        this.currentConversation = null;
        
        // Remove active state from conversation items
        document.querySelectorAll('.conversation-item').forEach(item => {
            item.classList.remove('active');
        });
    }

    filterConversations(searchTerm) {
        const conversations = document.querySelectorAll('.conversation-item');
        
        conversations.forEach(item => {
            const address = item.dataset.address;
            const text = item.textContent.toLowerCase();
            
            if (address.toLowerCase().includes(searchTerm.toLowerCase()) || 
                text.includes(searchTerm.toLowerCase())) {
                item.style.display = 'flex';
            } else {
                item.style.display = 'none';
            }
        });
    }

    updateStats() {
        // Update statistics (placeholder values since we can't easily get real stats from contract)
        document.getElementById('sentMessagesCount').textContent = '0';
        document.getElementById('receivedMessagesCount').textContent = '0';
        document.getElementById('totalConversationsCount').textContent = this.conversations.size;
    }

    updatePageInfo() {
        if (this.web3Manager.userAccount) {
            const userAddressElements = document.querySelectorAll('#userAddress');
            userAddressElements.forEach(element => {
                if (element) {
                    element.textContent = formatAddress(this.web3Manager.userAccount);
                }
            });
        }
        
        this.web3Manager.updateNetworkInfo();
        
        // Update network in stats
        this.web3Manager.web3?.eth.net.getId().then(networkId => {
            const networkName = CONFIG.NETWORKS[networkId] || `Network ${networkId}`;
            document.getElementById('networkName').textContent = networkName;
        });
    }

    clearPageInfo() {
        // Clear all data
        this.conversations.clear();
        this.currentConversation = null;
        
        // Reset UI
        this.renderConversationsList();
        this.clearCurrentChat();
        this.updateStats();
        
        // Clear form fields
        const inputs = ['recipientAddress', 'messageContent', 'searchConversations'];
        inputs.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.value = '';
        });
        
        document.getElementById('networkName').textContent = 'Not connected';
    }
}

// Initialize the messages app
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.messagesApp = new MessagesApp();
    } catch (error) {
        console.error('Failed to initialize messages app:', error);
    }
});
