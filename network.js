// WebSocket client for multiplayer functionality
class NetworkManager {
    constructor() {
        this.socket = null;
        this.connected = false;
        this.players = new Map();
        this.playerId = null;
        this.roomId = null;
        this.playerName = 'Player';
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000;
    }

    connect(serverUrl = null) {
        if (this.socket && this.connected) {
            return Promise.resolve();
        }

        return new Promise((resolve, reject) => {
            try {
                const url = serverUrl || window.location.origin;
                console.log(`Connecting to server: ${url}`);
                
                this.socket = io(url, {
                    transports: ['websocket', 'polling'],
                    upgrade: true,
                    reconnection: true,
                    reconnectionAttempts: this.maxReconnectAttempts,
                    reconnectionDelay: this.reconnectDelay
                });

                this.socket.on('connect', () => {
                    console.log('✅ Connected to server');
                    this.connected = true;
                    this.playerId = this.socket.id;
                    this.reconnectAttempts = 0;
                    
                    // Auto-join default room if we have a name
                    if (this.playerName) {
                        this.joinRoom('default', this.playerName).then(resolve).catch(reject);
                    } else {
                        resolve();
                    }
                });

                this.socket.on('disconnect', (reason) => {
                    console.log(`🔌 Disconnected from server: ${reason}`);
                    this.connected = false;
                    this.players.clear();
                    
                    if (reason === 'io server disconnect') {
                        // Server initiated disconnect, try to reconnect
                        this.socket.connect();
                    }
                });

                this.socket.on('reconnect', (attempt) => {
                    console.log(`🔄 Reconnected after ${attempt} attempts`);
                    this.connected = true;
                });

                this.socket.on('reconnect_attempt', (attempt) => {
                    console.log(`🔄 Reconnection attempt ${attempt}`);
                    this.reconnectAttempts = attempt;
                });

                this.socket.on('reconnect_error', (error) => {
                    console.error('❌ Reconnection error:', error);
                });

                this.socket.on('connect_error', (error) => {
                    console.error('❌ Connection error:', error);
                    reject(error);
                });

                // Game events
                this.socket.on('player_join', (data) => {
                    this.handlePlayerJoin(data);
                });

                this.socket.on('player_update', (data) => {
                    this.handlePlayerUpdate(data);
                });

                this.socket.on('player_move', (data) => {
                    this.handlePlayerMove(data);
                });

                this.socket.on('player_shoot', (data) => {
                    this.handlePlayerShoot(data);
                });

                this.socket.on('enemy_destroyed', (data) => {
                    this.handleEnemyDestroyed(data);
                });

                this.socket.on('score_update', (data) => {
                    this.handleScoreUpdate(data);
                });

                this.socket.on('highscores_update', (data) => {
                    this.handleHighscoresUpdate(data);
                });

                this.socket.on('player_left', (data) => {
                    this.handlePlayerLeft(data);
                });

                this.socket.on('game_state', (data) => {
                    this.handleGameState(data);
                });

                this.socket.on('room_info', (data) => {
                    this.handleRoomInfo(data);
                });

                // Error handling
                this.socket.on('error', (error) => {
                    console.error('❌ Socket error:', error);
                });

            } catch (error) {
                console.error('❌ Failed to connect:', error);
                reject(error);
            }
        });
    }

    disconnect() {
        if (this.socket) {
            this.leaveRoom();
            this.socket.disconnect();
            this.socket = null;
            this.connected = false;
            this.players.clear();
            console.log('👋 Disconnected from server');
        }
    }

    setPlayerName(name) {
        this.playerName = name || 'Player';
    }

    joinRoom(roomId = 'default', playerName = null) {
        if (!this.connected || !this.socket) {
            return Promise.reject('Not connected to server');
        }

        if (playerName) {
            this.setPlayerName(playerName);
        }

        return new Promise((resolve, reject) => {
            this.socket.emit('join_room', {
                roomId: roomId,
                playerName: this.playerName,
                timestamp: Date.now()
            }, (response) => {
                if (response && response.success) {
                    this.roomId = roomId;
                    console.log(`🎮 Joined room: ${roomId} as ${this.playerName}`);
                    resolve(response);
                } else {
                    const error = response?.error || 'Failed to join room';
                    console.error(`❌ Failed to join room: ${error}`);
                    reject(error);
                }
            });
        });
    }

    leaveRoom() {
        if (this.socket && this.roomId) {
            this.socket.emit('leave_room', { 
                roomId: this.roomId,
                playerId: this.playerId 
            });
            this.roomId = null;
            this.players.clear();
            console.log(`🚪 Left room`);
        }
    }

    // Player actions
    sendPlayerJoin() {
        if (this.socket && this.connected) {
            this.socket.emit('player_join', {
                playerId: this.playerId,
                playerName: this.playerName,
                roomId: this.roomId,
                timestamp: Date.now()
            });
        }
    }

    sendPlayerMove(x, y, rotation = 0, velocity = { x: 0, y: 0 }) {
        if (this.socket && this.connected) {
            this.socket.emit('player_move', {
                x,
                y,
                rotation,
                velocity,
                playerId: this.playerId,
                roomId: this.roomId,
                timestamp: Date.now()
            });
        }
    }

    sendPlayerShoot(x, y, angle, bulletType = 'plasma', damage = 10) {
        if (this.socket && this.connected) {
            this.socket.emit('player_shoot', {
                x,
                y,
                angle,
                bulletType,
                damage,
                playerId: this.playerId,
                roomId: this.roomId,
                timestamp: Date.now()
            });
        }
    }

    sendEnemyDestroyed(score, enemyType, position = { x: 0, y: 0 }) {
        if (this.socket && this.connected) {
            this.socket.emit('enemy_destroyed', {
                score,
                enemyType,
                position,
                playerId: this.playerId,
                roomId: this.roomId,
                timestamp: Date.now()
            });
        }
    }

    sendPowerupCollected(powerupType, position = { x: 0, y: 0 }) {
        if (this.socket && this.connected) {
            this.socket.emit('powerup_collected', {
                powerupType,
                position,
                playerId: this.playerId,
                roomId: this.roomId,
                timestamp: Date.now()
            });
        }
    }

    sendPlayerHit(damage, remainingShield) {
        if (this.socket && this.connected) {
            this.socket.emit('player_hit', {
                damage,
                remainingShield,
                playerId: this.playerId,
                roomId: this.roomId,
                timestamp: Date.now()
            });
        }
    }

    submitScore(score, level = 1) {
        if (this.socket && this.connected) {
            this.socket.emit('submit_score', {
                player: this.playerName,
                score,
                level,
                timestamp: Date.now()
            });
        }
    }

    requestHighscores() {
        if (this.socket && this.connected) {
            this.socket.emit('get_highscores');
        }
    }

    requestRoomList() {
        if (this.socket && this.connected) {
            this.socket.emit('get_rooms');
        }
    }

    createRoom(roomName, maxPlayers = 4, password = null) {
        if (this.socket && this.connected) {
            return new Promise((resolve, reject) => {
                this.socket.emit('create_room', {
                    roomName,
                    maxPlayers,
                    password,
                    playerId: this.playerId,
                    playerName: this.playerName
                }, (response) => {
                    if (response && response.success) {
                        this.roomId = response.roomId;
                        resolve(response);
                    } else {
                        reject(response?.error || 'Failed to create room');
                    }
                });
            });
        }
        return Promise.reject('Not connected');
    }

    // Event handlers
    handlePlayerJoin(data) {
        if (data.playerId !== this.playerId) {
            console.log(`👤 Player joined: ${data.playerName} (${data.playerId})`);
            this.players.set(data.playerId, {
                ...data,
                x: data.x || 0,
                y: data.y || 0,
                rotation: 0,
                score: 0,
                lastUpdate: Date.now()
            });
            this.updatePlayerList();
            this.showNotification(`${data.playerName} joined the game`, 'info');
        }
    }

    handlePlayerUpdate(data) {
        if (data.playerId !== this.playerId) {
            const player = this.players.get(data.playerId);
            if (player) {
                Object.assign(player, data);
                player.lastUpdate = Date.now();
            } else {
                this.players.set(data.playerId, {
                    ...data,
                    lastUpdate: Date.now()
                });
            }
        }
    }

    handlePlayerMove(data) {
        if (data.playerId !== this.playerId) {
            const player = this.players.get(data.playerId);
            if (player) {
                player.x = data.x;
                player.y = data.y;
                player.rotation = data.rotation || 0;
                player.velocity = data.velocity || { x: 0, y: 0 };
                player.lastUpdate = Date.now();
            }
        }
    }

    handlePlayerShoot(data) {
        if (data.playerId !== this.playerId && typeof window.game !== 'undefined') {
            // Add bullet to game from other player
            const bullet = {
                x: data.x,
                y: data.y,
                width: 10,
                height: 20,
                speed: 10,
                damage: data.damage || 10,
                type: 'multiplayer',
                color: '#ffff00',
                angle: data.angle,
                playerId: data.playerId
            };
            
            if (window.game && window.game.gameState) {
                window.game.gameState.bullets.push(bullet);
                
                // Visual effect
                window.game.createParticles(data.x, data.y, '#ffff00', 5);
            }
        }
    }

    handleEnemyDestroyed(data) {
        console.log(`🎯 ${data.playerId} destroyed ${data.enemyType} for ${data.score} points`);
        
        // Update score display if needed
        if (window.game && data.playerId !== this.playerId) {
            window.game.showMessage(`${data.playerId.slice(0, 4)}: +${data.score}`, '#ff0');
        }
    }

    handleScoreUpdate(data) {
        if (data.playerId !== this.playerId) {
            const player = this.players.get(data.playerId);
            if (player) {
                player.score = data.score;
                this.updatePlayerList();
            }
        }
    }

    handleHighscoresUpdate(data) {
        // Update highscores display
        const highscoresList = document.getElementById('highscores-list');
        if (highscoresList) {
            highscoresList.innerHTML = '';
            
            if (!data || data.length === 0) {
                highscoresList.innerHTML = '<div class="no-scores">No highscores yet</div>';
                return;
            }
            
            data.forEach((score, index) => {
                const scoreElement = document.createElement('div');
                scoreElement.className = 'highscore-item';
                scoreElement.innerHTML = `
                    <span class="highscore-rank">#${index + 1}</span>
                    <span class="highscore-name">${score.player}</span>
                    <span class="highscore-score">${score.score.toLocaleString()}</span>
                    <span class="highscore-level">Level ${score.level || 1}</span>
                `;
                highscoresList.appendChild(scoreElement);
            });
        }
    }

    handlePlayerLeft(data) {
        if (this.players.has(data.playerId)) {
            const player = this.players.get(data.playerId);
            console.log(`👋 Player left: ${player.playerName || data.playerId}`);
            this.players.delete(data.playerId);
            this.updatePlayerList();
            this.showNotification(`${player.playerName || 'A player'} left the game`, 'info');
        }
    }

    handleGameState(data) {
        // Handle full game state sync (for rejoining)
        console.log('Received game state:', data);
        // Implement game state restoration if needed
    }

    handleRoomInfo(data) {
        console.log('Room info:', data);
        // Update room information display
        this.updateRoomInfo(data);
    }

    // UI updates
    updatePlayerList() {
        const playerListElement = document.getElementById('player-list');
        if (playerListElement) {
            playerListElement.innerHTML = '';
            
            // Add local player
            const localPlayerElement = document.createElement('div');
            localPlayerElement.className = 'player-item local';
            localPlayerElement.innerHTML = `
                <span class="player-name">${this.playerName} (You)</span>
                <span class="player-score">${window.game?.gameState?.score || 0}</span>
            `;
            playerListElement.appendChild(localPlayerElement);
            
            // Add other players
            this.players.forEach((player, id) => {
                const playerElement = document.createElement('div');
                playerElement.className = 'player-item';
                playerElement.innerHTML = `
                    <span class="player-name">${player.playerName || 'Player'} (${id.slice(0, 4)})</span>
                    <span class="player-score">${player.score || 0}</span>
                `;
                playerListElement.appendChild(playerElement);
            });
            
            // Update player count
            const playerCountElement = document.getElementById('player-count');
            if (playerCountElement) {
                playerCountElement.textContent = `Players: ${this.getPlayerCount()}`;
            }
        }
    }

    updateRoomInfo(roomInfo) {
        const roomInfoElement = document.getElementById('room-info');
        if (roomInfoElement && roomInfo) {
            roomInfoElement.innerHTML = `
                <div>Room: ${roomInfo.roomId || this.roomId}</div>
                <div>Players: ${roomInfo.playerCount || this.getPlayerCount()}</div>
                <div>Status: ${roomInfo.status || 'Playing'}</div>
            `;
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'info' ? '#0a3d62' : type === 'success' ? '#2ecc71' : '#e74c3c'};
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Utility methods
    getPlayerCount() {
        return this.players.size + 1; // +1 for local player
    }

    getPlayer(playerId) {
        return this.players.get(playerId);
    }

    getAllPlayers() {
        return Array.from(this.players.values());
    }

    isConnected() {
        return this.connected;
    }

    getConnectionStatus() {
        return {
            connected: this.connected,
            playerId: this.playerId,
            roomId: this.roomId,
            playerCount: this.getPlayerCount(),
            players: this.getAllPlayers()
        };
    }

    // Cleanup old players (for garbage collection)
    cleanupOldPlayers(timeout = 10000) {
        const now = Date.now();
        for (const [playerId, player] of this.players.entries()) {
            if (now - player.lastUpdate > timeout) {
                console.log(`Removing inactive player: ${playerId}`);
                this.players.delete(playerId);
            }
        }
    }
}

// Add CSS for notifications
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    
    .player-list {
        position: fixed;
        top: 100px;
        right: 20px;
        background: rgba(0, 0, 0, 0.8);
        border: 1px solid #0ff;
        border-radius: 5px;
        padding: 10px;
        max-width: 200px;
        z-index: 100;
    }
    
    .player-item {
        display: flex;
        justify-content: space-between;
        padding: 5px;
        margin: 2px 0;
        background: rgba(0, 255, 255, 0.1);
        border-radius: 3px;
    }
    
    .player-item.local {
        background: rgba(255, 255, 0, 0.2);
        font-weight: bold;
    }
    
    .player-name {
        color: #0ff;
    }
    
    .player-score {
        color: #ff0;
        font-weight: bold;
    }
    
    .room-info {
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(0, 0, 0, 0.8);
        border: 1px solid #0ff;
        border-radius: 5px;
        padding: 10px;
        color: #0ff;
        z-index: 100;
    }
`;
document.head.appendChild(notificationStyles);

// Global network manager instance
const networkManager = new NetworkManager();

// Auto-connect on page load if we're in game
if (window.location.pathname === '/' || window.location.pathname.includes('game')) {
    window.addEventListener('load', () => {
        // Small delay to let page load
        setTimeout(() => {
            if (document.getElementById('multiplayer-toggle')) {
                networkManager.connect().then(() => {
                    console.log('Network ready');
                }).catch(error => {
                    console.warn('Network connection failed:', error);
                });
            }
        }, 1000);
    });
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { NetworkManager, networkManager };
}

// Make it available globally for debugging
window.networkManager = networkManager;