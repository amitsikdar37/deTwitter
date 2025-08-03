import { formatAddress, getTimeAgo, escapeHtml } from './utils.js';

export class UIManager {
    constructor() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Character counter for tweet compose
        const tweetContent = document.getElementById('tweetContent');
        if (tweetContent) {
            tweetContent.addEventListener('input', this.updateCharCount);
        }
    }

    updateWalletUI(userAccount) {
        const connectBtn = document.getElementById('connectWallet');
        const walletInfo = document.getElementById('walletInfo');
        const walletAddress = document.getElementById('walletAddress');
        
        if (connectBtn) connectBtn.style.display = 'none';
        if (walletInfo) walletInfo.style.display = 'flex';
        if (walletAddress) walletAddress.textContent = formatAddress(userAccount);
        
        // Only enable tweet functionality if elements exist (main page only)
        const tweetBtn = document.getElementById('tweetBtn');
        const postTweetBtn = document.getElementById('postTweetBtn');
        
        if (tweetBtn) tweetBtn.disabled = false;
        if (postTweetBtn) postTweetBtn.disabled = false;  
    }

    updateWalletDisconnectedUI() {
        document.getElementById('connectWallet').style.display = 'block';
        document.getElementById('walletInfo').style.display = 'none';
        
        // Disable tweet functionality
        document.getElementById('tweetBtn').disabled = true;
        document.getElementById('postTweetBtn').disabled = true;
        
        this.clearContent();
    }

    updateContractInfo(networkName, contractAddress) {
        document.getElementById('networkName').textContent = networkName;
        document.getElementById('contractAddress').textContent = formatAddress(contractAddress);
    }

    updateCharCount() {
        const content = document.getElementById('tweetContent').value;
        const charCount = document.getElementById('charCount');
        const postBtn = document.getElementById('postTweetBtn');
        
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

    showLoading(show) {
        document.getElementById('loadingModal').style.display = show ? 'flex' : 'none';
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}-toast`;
        toast.textContent = message;
        
        const backgroundColor = {
            'error': '#f91880',
            'success': '#00ba7c',
            'info': '#1d9bf0'
        };
        
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background-color: ${backgroundColor[type]};
            color: white;
            padding: 12px 24px;
            border-radius: 8px;
            z-index: 3000;
            font-weight: 500;
            animation: slideDown 0.3s ease-out;
        `;
        
        document.body.appendChild(toast);
        setTimeout(() => {
            if (document.body.contains(toast)) {
                document.body.removeChild(toast);
            }
        }, 5000);
    }

    showError(message) {
        this.showToast(message, 'error');
    }

    showSuccess(message) {
        this.showToast(message, 'success');
    }

    addToRecentActivity(action, txHash) {
        const activityList = document.getElementById('recentActivity');
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        activityItem.innerHTML = `
            <div>${action}</div>
            <small>Tx: ${txHash.substring(0, 10)}...</small>
        `;
        
        activityList.insertBefore(activityItem, activityList.firstChild);
        
        // Keep only the last 5 activities
        while (activityList.children.length > 5) {
            activityList.removeChild(activityList.lastChild);
        }
    }

    clearContent() {
        const elements = [
            'tweetFeed', 'userTweets', 'followingList', 
            'conversationsList', 'recentActivity'
        ];
        
        elements.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.innerHTML = '';
        });
        
        const counters = ['totalTweets', 'tweetCount', 'followingCount'];
        counters.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.textContent = '0';
        });
    }

    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });
        
        // Show selected section
        const targetSection = document.getElementById(`${sectionName}Section`);
        if (targetSection) {
            targetSection.classList.add('active');
        }
        
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const navItem = document.querySelector(`[data-section="${sectionName}"]`);
        if (navItem) {
            navItem.classList.add('active');
        }
    }

    createTweetElement(tweet, currentUser) {
        const div = document.createElement('div');
        div.className = 'tweet';
        
        const timestamp = new Date(parseInt(tweet.creationTimestamp) * 1000);
        const timeAgo = getTimeAgo(timestamp);
        const isOwnTweet = tweet.author.toLowerCase() === currentUser?.toLowerCase();
        
        div.innerHTML = `
            <img src="https://avatar.iran.liara.run/public/11" alt="Profile" class="tweet-avatar">
            <div class="tweet-content">
                <div class="tweet-header">
                    <h4 class="${isOwnTweet ? 'own-tweet' : ''}">${formatAddress(tweet.author)}</h4>
                    <span class="username">@${tweet.author.substring(0, 8)}</span>
                    <span class="time">·</span>
                    <span class="time">${timeAgo}</span>
                    ${isOwnTweet ? '<span class="own-badge">You</span>' : ''}
                </div>
                <div class="tweet-text">${escapeHtml(tweet.content)}</div>
                <div class="tweet-meta">
                    <small>Tweet ID: ${tweet.ID}</small>
                </div>
                <div class="tweet-actions">
                    <div class="action">
                        <i class="fas fa-comment"></i>
                        <span>0</span>
                    </div>
                    <div class="action">
                        <i class="fas fa-retweet"></i>
                        <span>0</span>
                    </div>
                    <div class="action like">
                        <i class="fas fa-heart"></i>
                        <span>0</span>
                    </div>
                    <div class="action">
                        <i class="fas fa-share"></i>
                    </div>
                </div>
            </div>
        `;
        
        return div;
    }
}
