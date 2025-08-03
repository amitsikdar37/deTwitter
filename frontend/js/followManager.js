import { UIManager } from './uiManager.js';
import { isValidAddress, formatAddress } from './utils.js';
import { SETTINGS } from './config.js';

export class FollowManager {
    constructor(contractService) {
        this.contractService = contractService;
        this.uiManager = new UIManager();
    }

    async followUser() {
        const addressToFollow = document.getElementById('followAddress').value.trim();
        
        if (!addressToFollow) {
            this.uiManager.showError('Please enter an address to follow');
            return false;
        }
        
        if (!isValidAddress(addressToFollow, this.contractService.web3Manager.web3)) {
            this.uiManager.showError('Invalid address');
            return false;
        }

        if (addressToFollow.toLowerCase() === this.contractService.web3Manager.userAccount.toLowerCase()) {
            this.uiManager.showError('You cannot follow yourself');
            return false;
        }

        try {
            const receipt = await this.contractService.followUser(addressToFollow);
            
            if (receipt) {
                document.getElementById('followAddress').value = '';
                this.uiManager.showSuccess('User followed successfully!');
                this.uiManager.addToRecentActivity('Followed user', receipt.transactionHash);
                this.loadFollowingList(); // Refresh the following list
                return true;
            }
        } catch (error) {
            console.error('Error following user:', error);
            return false;
        }
        
        return false;
    }

    async loadFollowingList() {
        if (!this.contractService.contract || !this.contractService.web3Manager.userAccount) return;

        try {
            const followingList = document.getElementById('followingList');
            followingList.innerHTML = '<div class="loading">Loading following list...</div>';
            
            const followingAddresses = [];
            
            try {
                for (let i = 0; i < SETTINGS.MAX_FOLLOWING_CHECK; i++) {
                    const address = await this.contractService.getFollowingAddress(
                        this.contractService.web3Manager.userAccount, 
                        i
                    );
                    
                    if (address && address !== '0x0000000000000000000000000000000000000000') {
                        followingAddresses.push(address);
                    } else {
                        break;
                    }
                }
            } catch (error) {
                // Expected when we reach the end of the array
            }
            
            this.renderFollowingList(followingAddresses);
            document.getElementById('followingCount').textContent = followingAddresses.length;
            
        } catch (error) {
            console.error('Error loading following list:', error);
            document.getElementById('followingList').innerHTML = '<div class="error">Failed to load following list</div>';
        }
    }

    renderFollowingList(addresses) {
        const followingList = document.getElementById('followingList');
        
        if (addresses.length === 0) {
            followingList.innerHTML = '<div class="no-content">You are not following anyone yet.</div>';
            return;
        }
        
        followingList.innerHTML = '';
        addresses.forEach(address => {
            const div = document.createElement('div');
            div.className = 'following-item';
            div.innerHTML = `
                <img src="https://via.placeholder.com/40" alt="Profile">
                <div class="follow-info">
                    <h4>${formatAddress(address)}</h4>
                    <span class="following-address">${address}</span>
                </div>
                <button class="unfollow-btn" onclick="navigator.clipboard.writeText('${address}')">Copy Address</button>
            `;
            followingList.appendChild(div);
        });
    }
}
