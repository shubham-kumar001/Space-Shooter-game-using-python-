// SPACE SHOOTER ULTIMATE EDITION - Game Engine
class SpaceShooterUltimate {
    constructor() {
        console.log("🚀 SPACE SHOOTER ULTIMATE - Initializing...");
        
        // Canvas setup
        this.canvas = document.getElementById('gameCanvas');
        if (!this.canvas) {
            console.error("❌ Canvas not found!");
            alert("Game canvas not found! Please refresh the page.");
            return;
        }
        
        this.ctx = this.canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;
        
        // Game state
        this.gameState = 'playing';
        this.score = 0;
        this.level = 1;
        this.lives = 3;
        this.shield = 100;
        this.missiles = 3;
        this.combo = 0;
        this.comboTimer = 0;
        this.kills = 0;
        this.bossActive = false;
        
        // Player
        this.player = {
            x: 400,
            y: 500,
            width: 50,
            height: 35,
            speed: 6,
            color: '#00ffff',
            invulnerable: 0,
            weapons: {
                primary: {
                    type: 'laser',
                    damage: 15,
                    speed: 12,
                    cooldown: 150,
                    lastShot: 0,
                    color: '#00ffff'
                },
                missile: {
                    damage: 50,
                    speed: 8,
                    cooldown: 500,
                    lastShot: 0
                }
            },
            upgrades: {
                rapidFire: false,
                tripleShot: false,
                shieldRegen: false
            }
        };
        
        // Game objects
        this.bullets = [];
        this.enemies = [];
        this.enemyBullets = [];
        this.powerups = [];
        this.particles = [];
        this.effects = [];
        this.boss = null;
        this.stars = [];
        
        // Controls
        this.keys = {};
        this.mouse = { x: 0, y: 0, down: false };
        this.touch = null;
        
        // Timing
        this.lastTime = 0;
        this.deltaTime = 0;
        this.enemySpawnTimer = 0;
        this.enemySpawnRate = 120;
        this.powerupSpawnTimer = 0;
        this.wave = 1;
        this.waveEnemies = 10;
        this.enemiesSpawned = 0;
        
        // Audio
        this.audio = {
            enabled: true,
            volume: 0.5,
            sounds: {}
        };
        
        // Initialize
        this.init();
    }
    
    init() {
        console.log("🎮 Game initializing...");
        
        // Setup canvas
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        window.addEventListener('orientationchange', () => this.resizeCanvas());
        
        // Setup controls
        this.setupControls();
        
        // Create stars
        this.createStars();
        
        // Start game loop
        console.log("▶ Starting game loop...");
        this.gameLoop();
        
        // Initial HUD update
        this.updateHUD();
        
        // Welcome message
        this.showMessage("SPACE SHOOTER ULTIMATE", '#ffff00', 3000);
        setTimeout(() => {
            this.showMessage("DESTROY ALL ENEMIES!", '#00ffff', 2000);
        }, 1000);
    }
    
    resizeCanvas() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        this.canvas.width = width;
        this.canvas.height = height;
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';
        
        // Center player
        this.player.x = width / 2 - this.player.width / 2;
        this.player.y = height - 150;
        
        console.log(`📐 Canvas resized: ${width}x${height}`);
    }
    
    setupControls() {
        // Keyboard
        window.addEventListener('keydown', (e) => {
            const key = e.key.toLowerCase();
            this.keys[key] = true;
            
            // Game controls
            if (key === 'escape') this.togglePause();
            if (key === ' ' || key === 'spacebar') this.shoot();
            if (key === 'm') this.fireMissile();
            if (key === 'p') this.player.upgrades.tripleShot = !this.player.upgrades.tripleShot;
            if (key === 'r') this.player.upgrades.rapidFire = !this.player.upgrades.rapidFire;
            if (key === 'h') this.player.shield = Math.min(this.player.shield + 20, 100);
            
            // Debug
            if (key === 'd' && e.ctrlKey) this.debugMode = !this.debugMode;
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // Mouse
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        
        this.canvas.addEventListener('mousedown', (e) => {
            this.mouse.down = true;
            this.shoot();
        });
        
        this.canvas.addEventListener('mouseup', () => {
            this.mouse.down = false;
        });
        
        // Touch
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.touch = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY
            };
            this.shoot();
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (this.touch) {
                this.touch.x = e.touches[0].clientX;
                this.touch.y = e.touches[0].clientY;
            }
        });
        
        this.canvas.addEventListener('touchend', () => {
            this.touch = null;
        });
        
        console.log("🎮 Controls initialized");
    }
    
    createStars() {
        this.stars = [];
        for (let i = 0; i < 200; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2 + 0.5,
                speed: Math.random() * 0.5 + 0.1,
                brightness: Math.random() * 0.7 + 0.3,
                twinkle: Math.random() * Math.PI * 2
            });
        }
    }
    
    gameLoop(timestamp = 0) {
        // Calculate delta time
        this.deltaTime = timestamp - this.lastTime || 16;
        this.lastTime = timestamp;
        
        // Update game state
        if (this.gameState === 'playing') {
            this.update();
        }
        
        // Draw everything
        this.draw();
        
        // Continue loop
        requestAnimationFrame((t) => this.gameLoop(t));
    }
    
    update() {
        // Update player
        this.updatePlayer();
        
        // Update combo timer
        if (this.combo > 0) {
            this.comboTimer += this.deltaTime;
            if (this.comboTimer > 3000) {
                this.combo = 0;
                this.comboTimer = 0;
            }
        }
        
        // Update invulnerability
        if (this.player.invulnerable > 0) {
            this.player.invulnerable -= this.deltaTime;
        }
        
        // Update objects
        this.updateBullets();
        this.updateEnemies();
        this.updateEnemyBullets();
        this.updatePowerups();
        this.updateParticles();
        this.updateEffects();
        
        // Spawn enemies
        this.spawnEnemies();
        
        // Spawn powerups
        this.spawnPowerups();
        
        // Update boss
        this.updateBoss();
        
        // Check collisions
        this.checkCollisions();
        
        // Regenerate shield
        if (this.player.upgrades.shieldRegen && this.shield < 100) {
            this.shield += 0.05;
        }
        
        // Auto-shoot if mouse/touch held
        if (this.mouse.down || this.touch) {
            this.shoot();
        }
    }
    
    updatePlayer() {
        let dx = 0, dy = 0;
        
        // Keyboard movement
        if (this.keys['arrowleft'] || this.keys['a']) dx -= 1;
        if (this.keys['arrowright'] || this.keys['d']) dx += 1;
        if (this.keys['arrowup'] || this.keys['w']) dy -= 1;
        if (this.keys['arrowdown'] || this.keys['s']) dy += 1;
        
        // Mouse/touch movement
        if (this.mouse.x && this.mouse.y) {
            const targetX = this.mouse.x - this.player.width / 2;
            const targetY = this.mouse.y - this.player.height / 2;
            dx += (targetX - this.player.x) * 0.1;
            dy += (targetY - this.player.y) * 0.1;
        }
        
        if (this.touch) {
            const targetX = this.touch.x - this.player.width / 2;
            const targetY = this.touch.y - this.player.height / 2;
            dx += (targetX - this.player.x) * 0.2;
            dy += (targetY - this.player.y) * 0.2;
        }
        
        // Normalize diagonal movement
        if (dx !== 0 && dy !== 0) {
            dx *= 0.7071; // 1/√2
            dy *= 0.7071;
        }
        
        // Apply movement
        this.player.x += dx * this.player.speed;
        this.player.y += dy * this.player.speed;
        
        // Boundary checking
        this.player.x = Math.max(0, Math.min(this.canvas.width - this.player.width, this.player.x));
        this.player.y = Math.max(0, Math.min(this.canvas.height - this.player.height, this.player.y));
    }
    
    shoot() {
        const now = Date.now();
        const weapon = this.player.weapons.primary;
        const cooldown = this.player.upgrades.rapidFire ? weapon.cooldown / 2 : weapon.cooldown;
        
        if (now - weapon.lastShot > cooldown) {
            // Create bullets
            if (this.player.upgrades.tripleShot) {
                // Triple shot
                this.createBullet(this.player.x + this.player.width / 2 - 2.5, this.player.y, 0);
                this.createBullet(this.player.x + 10, this.player.y, -0.1);
                this.createBullet(this.player.x + this.player.width - 20, this.player.y, 0.1);
            } else {
                // Single shot
                this.createBullet(this.player.x + this.player.width / 2 - 2.5, this.player.y, 0);
            }
            
            weapon.lastShot = now;
            
            // Muzzle flash
            this.createParticle(
                this.player.x + this.player.width / 2,
                this.player.y,
                0, -2,
                '#ffff00',
                10, 5, 0.1
            );
        }
    }
    
    createBullet(x, y, angle = 0) {
        const weapon = this.player.weapons.primary;
        this.bullets.push({
            x: x,
            y: y,
            width: 5,
            height: 15,
            vx: Math.sin(angle) * 2,
            vy: -weapon.speed,
            damage: weapon.damage,
            color: weapon.color,
            trail: []
        });
    }
    
    fireMissile() {
        if (this.missiles > 0) {
            const now = Date.now();
            const weapon = this.player.weapons.missile;
            
            if (now - weapon.lastShot > weapon.cooldown) {
                // Find target
                let target = null;
                let minDist = Infinity;
                
                for (const enemy of this.enemies) {
                    const dx = enemy.x - this.player.x;
                    const dy = enemy.y - this.player.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < minDist) {
                        minDist = dist;
                        target = enemy;
                    }
                }
                
                // Create missile
                this.bullets.push({
                    x: this.player.x + this.player.width / 2 - 10,
                    y: this.player.y,
                    width: 20,
                    height: 30,
                    vx: 0,
                    vy: -weapon.speed,
                    damage: weapon.damage,
                    color: '#ff8800',
                    isMissile: true,
                    target: target,
                    trail: []
                });
                
                this.missiles--;
                weapon.lastShot = now;
                this.updateHUD();
                
                // Missile launch effect
                this.createExplosion(
                    this.player.x + this.player.width / 2,
                    this.player.y,
                    '#ff8800',
                    20
                );
                
                this.showMessage("MISSILE LAUNCHED!", '#ff8800', 1000);
            }
        }
    }
    
    spawnEnemies() {
        if (this.bossActive) return;
        
        this.enemySpawnTimer += this.deltaTime;
        
        if (this.enemySpawnTimer > this.enemySpawnRate && this.enemiesSpawned < this.waveEnemies) {
            const types = [
                { name: 'Scout', health: 30, speed: 2, color: '#ff5555', score: 100, width: 35, height: 25 },
                { name: 'Fighter', health: 50, speed: 1.5, color: '#ff8800', score: 150, width: 45, height: 35 },
                { name: 'Bomber', health: 80, speed: 1, color: '#ff0000', score: 200, width: 60, height: 45 }
            ];
            
            const type = types[Math.floor(Math.random() * types.length)];
            
            this.enemies.push({
                x: Math.random() * (this.canvas.width - type.width),
                y: -type.height,
                width: type.width,
                height: type.height,
                vx: (Math.random() - 0.5) * 0.5,
                vy: type.speed,
                health: type.health,
                maxHealth: type.health,
                color: type.color,
                score: type.score,
                type: type.name,
                lastShot: 0,
                shootCooldown: 1500 + Math.random() * 1000
            });
            
            this.enemiesSpawned++;
            this.enemySpawnTimer = 0;
            
            // Adjust spawn rate based on level
            this.enemySpawnRate = Math.max(30, 120 - (this.level * 10));
        }
        
        // Check if wave complete
        if (this.enemiesSpawned >= this.waveEnemies && this.enemies.length === 0) {
            this.nextWave();
        }
        
        // Spawn boss every 5 waves
        if (this.level % 5 === 0 && !this.bossActive && this.enemies.length === 0) {
            this.spawnBoss();
        }
    }
    
    nextWave() {
        this.wave++;
        this.enemiesSpawned = 0;
        this.waveEnemies = 10 + this.wave * 2;
        
        this.levelUp();
    }
    
    levelUp() {
        this.level++;
        this.shield = 100; // Full heal on level up
        
        // Every 3 levels, get an upgrade
        if (this.level % 3 === 0) {
            const upgrades = ['rapidFire', 'tripleShot', 'shieldRegen'];
            const upgrade = upgrades[Math.floor(Math.random() * upgrades.length)];
            this.player.upgrades[upgrade] = true;
            
            this.showMessage(`${upgrade.toUpperCase()} UNLOCKED!`, '#00ff00', 2000);
        }
        
        // Every 5 levels, get extra life
        if (this.level % 5 === 0) {
            this.lives++;
            this.showMessage("EXTRA LIFE!", '#ffff00', 2000);
        }
        
        this.updateHUD();
        this.showMessage(`LEVEL ${this.level}`, '#ff00ff', 1500);
        
        // Create level up effect
        this.createEffect('level-up', this.canvas.width / 2, this.canvas.height / 2, `LEVEL ${this.level}`);
    }
    
    spawnBoss() {
        this.bossActive = true;
        
        this.boss = {
            x: this.canvas.width / 2 - 100,
            y: -200,
            width: 200,
            height: 150,
            vx: 1,
            vy: 0.5,
            health: 1000 + (this.level * 200),
            maxHealth: 1000 + (this.level * 200),
            color: '#ff00ff',
            phase: 1,
            lastShot: 0,
            pattern: 0,
            invulnerable: 0
        };
        
        this.showMessage("WARNING: BOSS INCOMING!", '#ff0000', 3000);
        this.createEffect('boss-spawn', this.canvas.width / 2, 100);
    }
    
    updateBoss() {
        if (!this.boss) return;
        
        // Boss movement
        this.boss.x += this.boss.vx;
        this.boss.y += this.boss.vy;
        
        // Bounce off walls
        if (this.boss.x <= 0 || this.boss.x + this.boss.width >= this.canvas.width) {
            this.boss.vx *= -1;
        }
        
        if (this.boss.y <= 50 || this.boss.y + this.boss.height >= this.canvas.height / 2) {
            this.boss.vy *= -1;
        }
        
        // Boss shooting
        const now = Date.now();
        if (now - this.boss.lastShot > 1000) {
            this.bossShoot();
            this.boss.lastShot = now;
            this.boss.pattern = (this.boss.pattern + 1) % 3;
        }
        
        // Update invulnerability
        if (this.boss.invulnerable > 0) {
            this.boss.invulnerable -= this.deltaTime;
        }
        
        // Boss phase transitions
        const healthPercent = this.boss.health / this.boss.maxHealth;
        if (healthPercent < 0.7 && this.boss.phase === 1) {
            this.boss.phase = 2;
            this.boss.vx *= 1.5;
            this.boss.vy *= 1.5;
            this.showMessage("BOSS ENRAGED!", '#ff0000', 2000);
        }
        
        if (healthPercent < 0.3 && this.boss.phase === 2) {
            this.boss.phase = 3;
            this.showMessage("BOSS CRITICAL!", '#ff0000', 2000);
        }
        
        // Update boss health in HUD if needed
    }
    
    bossShoot() {
        if (!this.boss) return;
        
        const patterns = [
            // Pattern 1: Spread shot
            () => {
                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI * 2 * i) / 8;
                    this.createEnemyBullet(
                        this.boss.x + this.boss.width / 2,
                        this.boss.y + this.boss.height,
                        Math.cos(angle) * 3,
                        Math.sin(angle) * 3,
                        20,
                        '#ff00ff'
                    );
                }
            },
            
            // Pattern 2: Targeted shot
            () => {
                const dx = this.player.x - this.boss.x;
                const dy = this.player.y - this.boss.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const speed = 4;
                
                this.createEnemyBullet(
                    this.boss.x + this.boss.width / 2,
                    this.boss.y + this.boss.height,
                    (dx / dist) * speed,
                    (dy / dist) * speed,
                    25,
                    '#ff5555'
                );
            },
            
            // Pattern 3: Wave shot
            () => {
                for (let i = -3; i <= 3; i++) {
                    this.createEnemyBullet(
                        this.boss.x + this.boss.width / 2,
                        this.boss.y + this.boss.height,
                        Math.sin(Date.now() / 500 + i) * 2,
                        3,
                        15,
                        '#ffff00'
                    );
                }
            }
        ];
        
        patterns[this.boss.pattern]();
    }
    
    createEnemyBullet(x, y, vx, vy, damage, color) {
        this.enemyBullets.push({
            x: x,
            y: y,
            width: 8,
            height: 8,
            vx: vx,
            vy: vy,
            damage: damage,
            color: color
        });
    }
    
    spawnPowerups() {
        this.powerupSpawnTimer += this.deltaTime;
        
        if (this.powerupSpawnTimer > 8000) { // Every 8 seconds
            const types = [
                { name: 'shield', color: '#00ffff', value: 30 },
                { name: 'missile', color: '#ff8800', value: 2 },
                { name: 'life', color: '#00ff00', value: 1 },
                { name: 'rapid', color: '#ffff00', value: 1 },
                { name: 'triple', color: '#ff00ff', value: 1 }
            ];
            
            const type = types[Math.floor(Math.random() * types.length)];
            
            this.powerups.push({
                x: Math.random() * (this.canvas.width - 30),
                y: -30,
                width: 30,
                height: 30,
                vy: 2,
                type: type.name,
                color: type.color,
                value: type.value,
                rotation: 0
            });
            
            this.powerupSpawnTimer = 0;
        }
    }
    
    updateBullets() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            // Update position
            bullet.x += bullet.vx;
            bullet.y += bullet.vy;
            
            // Add trail
            bullet.trail.push({ x: bullet.x, y: bullet.y });
            if (bullet.trail.length > 10) bullet.trail.shift();
            
            // Missile homing
            if (bullet.isMissile && bullet.target) {
                const dx = bullet.target.x - bullet.x;
                const dy = bullet.target.y - bullet.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const speed = 0.1;
                
                bullet.vx += (dx / dist) * speed;
                bullet.vy += (dy / dist) * speed;
                
                // Limit speed
                const currentSpeed = Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy);
                const maxSpeed = 8;
                if (currentSpeed > maxSpeed) {
                    bullet.vx = (bullet.vx / currentSpeed) * maxSpeed;
                    bullet.vy = (bullet.vy / currentSpeed) * maxSpeed;
                }
                
                // Add smoke trail
                if (Math.random() < 0.3) {
                    this.createParticle(
                        bullet.x, bullet.y,
                        (Math.random() - 0.5) * 1,
                        (Math.random() - 0.5) * 1,
                        '#ff8800',
                        5, 8, 0.05
                    );
                }
            }
            
            // Remove if off screen
            if (bullet.y < -50 || bullet.y > this.canvas.height + 50 ||
                bullet.x < -50 || bullet.x > this.canvas.width + 50) {
                this.bullets.splice(i, 1);
            }
        }
    }
    
    updateEnemies() {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            
            // Update position
            enemy.x += enemy.vx;
            enemy.y += enemy.vy;
            
            // Bounce off walls
            if (enemy.x <= 0 || enemy.x + enemy.width >= this.canvas.width) {
                enemy.vx *= -1;
            }
            
            // Enemy shooting
            const now = Date.now();
            if (now - enemy.lastShot > enemy.shootCooldown) {
                this.enemyShoot(enemy);
                enemy.lastShot = now;
            }
            
            // Remove if off screen
            if (enemy.y > this.canvas.height + 100) {
                this.enemies.splice(i, 1);
            }
        }
    }
    
    enemyShoot(enemy) {
        const dx = this.player.x - enemy.x;
        const dy = this.player.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const speed = 3;
        
        this.createEnemyBullet(
            enemy.x + enemy.width / 2,
            enemy.y + enemy.height,
            (dx / dist) * speed,
            (dy / dist) * speed,
            10,
            enemy.color
        );
    }
    
    updateEnemyBullets() {
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];
            
            bullet.x += bullet.vx;
            bullet.y += bullet.vy;
            
            // Remove if off screen
            if (bullet.y > this.canvas.height + 50 || bullet.y < -50 ||
                bullet.x < -50 || bullet.x > this.canvas.width + 50) {
                this.enemyBullets.splice(i, 1);
            }
        }
    }
    
    updatePowerups() {
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const powerup = this.powerups[i];
            
            powerup.y += powerup.vy;
            powerup.rotation += 0.05;
            
            // Remove if off screen
            if (powerup.y > this.canvas.height + 50) {
                this.powerups.splice(i, 1);
            }
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    updateEffects() {
        for (let i = this.effects.length - 1; i >= 0; i--) {
            const effect = this.effects[i];
            effect.duration -= this.deltaTime;
            
            if (effect.duration <= 0) {
                this.effects.splice(i, 1);
            }
        }
    }
    
    createParticle(x, y, vx, vy, color, size, life, decay) {
        this.particles.push({
            x, y, vx, vy,
            color: color,
            size: size || 3,
            life: life || 1,
            decay: decay || 0.02
        });
    }
    
    createExplosion(x, y, color, count = 20) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 3 + 1;
            this.createParticle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                color,
                Math.random() * 4 + 2,
                1, 0.02
            );
        }
    }
    
    createEffect(type, x, y, text = '') {
        this.effects.push({
            type: type,
            x: x,
            y: y,
            text: text,
            duration: type === 'level-up' ? 1500 : 2000,
            startTime: Date.now()
        });
    }
    
    checkCollisions() {
        // Player bullets vs Enemies
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            // Check vs regular enemies
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const enemy = this.enemies[j];
                
                if (this.isColliding(bullet, enemy)) {
                    this.hitEnemy(enemy, bullet.damage, bullet);
                    this.bullets.splice(i, 1);
                    break;
                }
            }
            
            // Check vs boss
            if (this.boss && this.isColliding(bullet, this.boss) && this.boss.invulnerable <= 0) {
                this.hitBoss(bullet.damage, bullet);
                this.bullets.splice(i, 1);
            }
        }
        
        // Enemy bullets vs Player
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];
            
            if (this.player.invulnerable <= 0 && this.isColliding(bullet, this.player)) {
                this.takeDamage(bullet.damage);
                this.createExplosion(bullet.x, bullet.y, bullet.color);
                this.enemyBullets.splice(i, 1);
            }
        }
        
        // Enemies vs Player
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            
            if (this.player.invulnerable <= 0 && this.isColliding(enemy, this.player)) {
                this.takeDamage(30);
                this.hitEnemy(enemy, enemy.health, null, true);
            }
        }
        
        // Boss vs Player
        if (this.boss && this.player.invulnerable <= 0 && this.isColliding(this.boss, this.player)) {
            this.takeDamage(50);
            this.player.x -= 50; // Knockback
        }
        
        // Powerups vs Player
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const powerup = this.powerups[i];
            
            if (this.isColliding(powerup, this.player)) {
                this.collectPowerup(powerup);
                this.powerups.splice(i, 1);
            }
        }
    }
    
    isColliding(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }
    
    hitEnemy(enemy, damage, bullet, instantKill = false) {
        if (instantKill) {
            enemy.health = 0;
        } else {
            enemy.health -= damage;
        }
        
        // Hit effect
        if (bullet) {
            this.createExplosion(bullet.x, bullet.y, bullet.color, 5);
        }
        
        // Enemy hit effect
        this.createExplosion(
            enemy.x + enemy.width / 2,
            enemy.y + enemy.height / 2,
            enemy.color,
            10
        );
        
        // Check if enemy destroyed
        if (enemy.health <= 0) {
            // Add score
            let score = enemy.score;
            this.kills++;
            
            // Combo bonus
            if (this.combo > 0) {
                score += this.combo * 50;
            }
            
            this.score += score;
            this.combo++;
            this.comboTimer = 0;
            
            // Show combo if > 1
            if (this.combo > 1) {
                this.showMessage(`COMBO x${this.combo}! +${score}`, '#ff00ff', 1500);
                this.createEffect('combo', enemy.x, enemy.y, `x${this.combo}!`);
            }
            
            // Big explosion
            this.createExplosion(
                enemy.x + enemy.width / 2,
                enemy.y + enemy.height / 2,
                enemy.color,
                30
            );
            
            // Chance to drop powerup
            if (Math.random() < 0.3) {
                this.spawnPowerupAt(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
            }
            
            // Remove enemy
            const index = this.enemies.indexOf(enemy);
            if (index > -1) this.enemies.splice(index, 1);
            
            // Update HUD
            this.updateHUD();
        }
    }
    
    hitBoss(damage, bullet) {
        if (this.boss.invulnerable > 0) return;
        
        this.boss.health -= damage;
        
        // Hit effect
        this.createExplosion(bullet.x, bullet.y, bullet.color, 10);
        
        // Boss flash
        this.boss.invulnerable = 100;
        
        // Check if boss defeated
        if (this.boss.health <= 0) {
            this.defeatBoss();
        }
        
        this.updateHUD();
    }
    
    defeatBoss() {
        const bossScore = 5000 + (this.level * 1000);
        this.score += bossScore;
        
        // Mega explosion
        for (let i = 0; i < 100; i++) {
            setTimeout(() => {
                this.createExplosion(
                    this.boss.x + Math.random() * this.boss.width,
                    this.boss.y + Math.random() * this.boss.height,
                    ['#ff00ff', '#ffff00', '#00ffff'][Math.floor(Math.random() * 3)],
                    10
                );
            }, i * 20);
        }
        
        this.showMessage(`BOSS DEFEATED! +${bossScore}`, '#ffff00', 3000);
        this.createEffect('level-up', this.canvas.width / 2, this.canvas.height / 2, 'BOSS SLAIN!');
        
        // Drop multiple powerups
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                this.spawnPowerupAt(
                    this.boss.x + this.boss.width / 2,
                    this.boss.y + this.boss.height / 2
                );
            }, i * 200);
        }
        
        // Reset boss state
        this.boss = null;
        this.bossActive = false;
        this.nextWave();
    }
    
    takeDamage(amount) {
        if (this.player.invulnerable > 0) return;
        
        this.shield -= amount;
        
        // Shield broken effect
        if (this.shield <= 0) {
            this.lives--;
            this.shield = 100;
            
            if (this.lives <= 0) {
                this.gameOver();
            } else {
                this.showMessage(`SHIP DESTROYED! LIVES: ${this.lives}`, '#ff0000', 2000);
                this.player.invulnerable = 2000; // 2 seconds invulnerability
            }
        } else {
            // Regular hit
            this.showMessage(`SHIELD -${amount}`, '#ff5555', 1000);
            this.player.invulnerable = 500; // 0.5 seconds invulnerability
        }
        
        // Screen shake
        this.createEffect('hit-flash', 0, 0);
        this.canvas.classList.add('screen-shake');
        setTimeout(() => this.canvas.classList.remove('screen-shake'), 300);
        
        // Hit particles
        this.createExplosion(
            this.player.x + this.player.width / 2,
            this.player.y + this.player.height / 2,
            '#ff0000',
            15
        );
        
        this.updateHUD();
    }
    
    collectPowerup(powerup) {
        let message = '';
        let color = powerup.color;
        
        switch(powerup.type) {
            case 'shield':
                this.shield = Math.min(this.shield + powerup.value, 100);
                message = `SHIELD +${powerup.value}%`;
                break;
                
            case 'missile':
                this.missiles += powerup.value;
                message = `MISSILES +${powerup.value}`;
                break;
                
            case 'life':
                this.lives += powerup.value;
                message = 'EXTRA LIFE!';
                color = '#00ff00';
                break;
                
            case 'rapid':
                this.player.upgrades.rapidFire = true;
                message = 'RAPID FIRE!';
                break;
                
            case 'triple':
                this.player.upgrades.tripleShot = true;
                message = 'TRIPLE SHOT!';
                break;
        }
        
        this.showMessage(message, color, 1500);
        
        // Collection effect
        this.createExplosion(
            powerup.x + powerup.width / 2,
            powerup.y + powerup.height / 2,
            powerup.color,
            20
        );
        
        this.updateHUD();
    }
    
    spawnPowerupAt(x, y) {
        const types = ['shield', 'missile', 'life', 'rapid', 'triple'];
        const type = types[Math.floor(Math.random() * types.length)];
        const colors = {
            'shield': '#00ffff',
            'missile': '#ff8800',
            'life': '#00ff00',
            'rapid': '#ffff00',
            'triple': '#ff00ff'
        };
        
        this.powerups.push({
            x: x - 15,
            y: y - 15,
            width: 30,
            height: 30,
            vy: 1,
            type: type,
            color: colors[type],
            value: type === 'shield' ? 30 : 
                   type === 'missile' ? 2 : 1,
            rotation: 0
        });
    }
    
    showMessage(text, color, duration = 2000) {
        // Create message element
        const message = document.createElement('div');
        message.className = 'game-message';
        message.textContent = text;
        message.style.color = color;
        
        const container = document.getElementById('gameMessages');
        if (container) {
            container.appendChild(message);
            
            // Remove after duration
            setTimeout(() => {
                message.style.opacity = '0';
                setTimeout(() => message.remove(), 500);
            }, duration);
        }
    }
    
    updateHUD() {
        if (window.updateHUD) {
            window.updateHUD({
                score: this.score,
                level: this.level,
                lives: this.lives,
                shield: this.shield,
                missiles: this.missiles
            });
        }
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            if (window.togglePauseMenu) {
                window.togglePauseMenu(true);
            }
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            if (window.togglePauseMenu) {
                window.togglePauseMenu(false);
            }
        }
    }
    
    gameOver() {
        this.gameState = 'gameover';
        
        // Game over effect
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                this.createExplosion(
                    this.player.x + Math.random() * this.player.width,
                    this.player.y + Math.random() * this.player.height,
                    '#ff0000',
                    20
                );
            }, i * 50);
        }
        
        // Show game over screen
        setTimeout(() => {
            if (window.showGameOver) {
                window.showGameOver(this.score);
            }
        }, 1000);
    }
    
    // Drawing methods
    draw() {
        // Clear with fade effect
        this.ctx.fillStyle = 'rgba(0, 0, 10, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw stars
        this.drawStars();
        
        // Draw particles
        this.drawParticles();
        
        // Draw powerups
        this.drawPowerups();
        
        // Draw enemy bullets
        this.drawEnemyBullets();
        
        // Draw enemies
        this.drawEnemies();
        
        // Draw boss
        this.drawBoss();
        
        // Draw bullets
        this.drawBullets();
        
        // Draw player
        this.drawPlayer();
        
        // Draw effects
        this.drawEffects();
        
        // Draw debug info if enabled
        if (this.debugMode) {
            this.drawDebugInfo();
        }
    }
    
    drawStars() {
        const time = Date.now() * 0.001;
        
        for (const star of this.stars) {
            // Move stars
            star.y += star.speed;
            if (star.y > this.canvas.height) {
                star.y = 0;
                star.x = Math.random() * this.canvas.width;
            }
            
            // Twinkle effect
            const twinkle = Math.sin(time * 2 + star.twinkle) * 0.3 + 0.7;
            
            this.ctx.globalAlpha = star.brightness * twinkle;
            this.ctx.fillStyle = 'white';
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.globalAlpha = 1;
    }
    
    drawPlayer() {
        const p = this.player;
        
        // Draw shield if invulnerable
        if (p.invulnerable > 0 && Math.floor(p.invulnerable / 100) % 2 === 0) {
            this.ctx.strokeStyle = '#00ffff';
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.arc(
                p.x + p.width / 2,
                p.y + p.height / 2,
                p.width / 2 + 10,
                0, Math.PI * 2
            );
            this.ctx.stroke();
        }
        
        // Draw ship body
        this.ctx.fillStyle = p.color;
        this.ctx.beginPath();
        this.ctx.moveTo(p.x + p.width / 2, p.y);
        this.ctx.lineTo(p.x + p.width, p.y + p.height);
        this.ctx.lineTo(p.x, p.y + p.height);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Draw engine glow
        const engineGlow = Math.sin(Date.now() * 0.01) * 5 + 10;
        this.ctx.fillStyle = '#ffff00';
        this.ctx.beginPath();
        this.ctx.moveTo(p.x + p.width / 2 - 8, p.y + p.height);
        this.ctx.lineTo(p.x + p.width / 2 + 8, p.y + p.height);
        this.ctx.lineTo(p.x + p.width / 2, p.y + p.height + engineGlow);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Draw upgrade indicators
        if (p.upgrades.tripleShot) {
            this.ctx.fillStyle = '#ff00ff';
            this.ctx.beginPath();
            this.ctx.arc(p.x + 10, p.y + 5, 3, 0, Math.PI * 2);
            this.ctx.arc(p.x + p.width - 10, p.y + 5, 3, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        if (p.upgrades.rapidFire) {
            this.ctx.fillStyle = '#ffff00';
            this.ctx.beginPath();
            this.ctx.arc(p.x + p.width / 2, p.y + 10, 3, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    drawBullets() {
        for (const bullet of this.bullets) {
            // Draw trail
            if (bullet.trail.length > 1) {
                this.ctx.strokeStyle = bullet.color;
                this.ctx.lineWidth = 2;
                this.ctx.lineCap = 'round';
                this.ctx.beginPath();
                this.ctx.moveTo(bullet.trail[0].x, bullet.trail[0].y);
                
                for (let i = 1; i < bullet.trail.length; i++) {
                    this.ctx.lineTo(bullet.trail[i].x, bullet.trail[i].y);
                }
                this.ctx.stroke();
            }
            
            // Draw bullet
            if (bullet.isMissile) {
                // Draw missile
                this.ctx.fillStyle = bullet.color;
                this.ctx.save();
                this.ctx.translate(bullet.x + bullet.width / 2, bullet.y + bullet.height / 2);
                this.ctx.rotate(Math.atan2(bullet.vy, bullet.vx) + Math.PI / 2);
                this.ctx.beginPath();
                this.ctx.moveTo(0, -bullet.height / 2);
                this.ctx.lineTo(bullet.width / 2, bullet.height / 2);
                this.ctx.lineTo(-bullet.width / 2, bullet.height / 2);
                this.ctx.closePath();
                this.ctx.fill();
                this.ctx.restore();
            } else {
                // Draw laser
                this.ctx.fillStyle = bullet.color;
                this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
                
                // Add glow
                this.ctx.shadowColor = bullet.color;
                this.ctx.shadowBlur = 10;
                this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
                this.ctx.shadowBlur = 0;
            }
        }
    }
    
    drawEnemies() {
        for (const enemy of this.enemies) {
            // Draw enemy ship
            this.ctx.fillStyle = enemy.color;
            this.ctx.beginPath();
            this.ctx.moveTo(enemy.x + enemy.width / 2, enemy.y);
            this.ctx.lineTo(enemy.x, enemy.y + enemy.height);
            this.ctx.lineTo(enemy.x + enemy.width, enemy.y + enemy.height);
            this.ctx.closePath();
            this.ctx.fill();
            
            // Draw health bar
            const healthPercent = enemy.health / enemy.maxHealth;
            this.ctx.fillStyle = '#ff0000';
            this.ctx.fillRect(enemy.x, enemy.y - 10, enemy.width, 5);
            this.ctx.fillStyle = healthPercent > 0.5 ? '#00ff00' : '#ffff00';
            this.ctx.fillRect(enemy.x, enemy.y - 10, enemy.width * healthPercent, 5);
        }
    }
    
    drawEnemyBullets() {
        for (const bullet of this.enemyBullets) {
            this.ctx.fillStyle = bullet.color;
            this.ctx.beginPath();
            this.ctx.arc(bullet.x, bullet.y, bullet.width / 2, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Add glow
            this.ctx.shadowColor = bullet.color;
            this.ctx.shadowBlur = 15;
            this.ctx.fill();
            this.ctx.shadowBlur = 0;
        }
    }
    
    drawPowerups() {
        for (const powerup of this.powerups) {
            this.ctx.save();
            this.ctx.translate(powerup.x + powerup.width / 2, powerup.y + powerup.height / 2);
            this.ctx.rotate(powerup.rotation);
            
            // Draw powerup
            this.ctx.fillStyle = powerup.color;
            this.ctx.beginPath();
            this.ctx.arc(0, 0, powerup.width / 2, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Add pulsing glow
            const pulse = Math.sin(Date.now() * 0.005) * 0.2 + 0.8;
            this.ctx.shadowColor = powerup.color;
            this.ctx.shadowBlur = 20 * pulse;
            this.ctx.fill();
            this.ctx.shadowBlur = 0;
            
            // Draw symbol
            this.ctx.fillStyle = '#000';
            this.ctx.font = 'bold 14px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            
            let symbol = '';
            switch(powerup.type) {
                case 'shield': symbol = 'S'; break;
                case 'missile': symbol = 'M'; break;
                case 'life': symbol = '+'; break;
                case 'rapid': symbol = 'R'; break;
                case 'triple': symbol = 'T'; break;
            }
            
            this.ctx.fillText(symbol, 0, 0);
            this.ctx.restore();
        }
    }
    
    drawParticles() {
        for (const p of this.particles) {
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.globalAlpha = 1;
    }
    
    drawBoss() {
        if (!this.boss) return;
        
        const boss = this.boss;
        
        // Draw boss with flashing effect if invulnerable
        if (boss.invulnerable > 0 && Math.floor(boss.invulnerable / 50) % 2 === 0) {
            this.ctx.fillStyle = '#ffffff';
        } else {
            this.ctx.fillStyle = boss.color;
        }
        
        // Draw boss ship
        this.ctx.beginPath();
        this.ctx.ellipse(
            boss.x + boss.width / 2,
            boss.y + boss.height / 2,
            boss.width / 2,
            boss.height / 2,
            0, 0, Math.PI * 2
        );
        this.ctx.fill();
        
        // Add glow
        this.ctx.shadowColor = boss.color;
        this.ctx.shadowBlur = 30;
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
        
        // Draw boss health bar
        const healthPercent = boss.health / boss.maxHealth;
        this.ctx.fillStyle = '#ff0000';
        this.ctx.fillRect(boss.x, boss.y - 20, boss.width, 10);
        this.ctx.fillStyle = healthPercent > 0.5 ? '#00ff00' : 
                            healthPercent > 0.2 ? '#ffff00' : '#ff0000';
        this.ctx.fillRect(boss.x, boss.y - 20, boss.width * healthPercent, 10);
        
        // Draw boss name
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 16px Orbitron';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`BOSS - PHASE ${boss.phase}`, boss.x + boss.width / 2, boss.y - 30);
    }
    
    drawEffects() {
        for (const effect of this.effects) {
            switch(effect.type) {
                case 'hit-flash':
                    this.ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
                    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
                    break;
                    
                case 'level-up':
                    this.ctx.fillStyle = '#ffff00';
                    this.ctx.font = 'bold 60px Orbitron';
                    this.ctx.textAlign = 'center';
                    this.ctx.textBaseline = 'middle';
                    this.ctx.shadowColor = '#ffff00';
                    this.ctx.shadowBlur = 20;
                    this.ctx.fillText(effect.text, effect.x, effect.y);
                    this.ctx.shadowBlur = 0;
                    break;
                    
                case 'combo':
                    this.ctx.fillStyle = '#ff00ff';
                    this.ctx.font = 'bold 40px Orbitron';
                    this.ctx.textAlign = 'center';
                    this.ctx.textBaseline = 'middle';
                    this.ctx.shadowColor = '#ff00ff';
                    this.ctx.shadowBlur = 15;
                    this.ctx.fillText(effect.text, effect.x, effect.y);
                    this.ctx.shadowBlur = 0;
                    break;
            }
        }
    }
    
    drawDebugInfo() {
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '14px monospace';
        this.ctx.textAlign = 'left';
        
        let y = 30;
        const lines = [
            `FPS: ${Math.round(1000 / this.deltaTime)}`,
            `Enemies: ${this.enemies.length}`,
            `Bullets: ${this.bullets.length}`,
            `Particles: ${this.particles.length}`,
            `Combo: ${this.combo}`,
            `Kills: ${this.kills}`,
            `Wave: ${this.wave}/${this.waveEnemies}`,
            `Upgrades: ${Object.values(this.player.upgrades).filter(v => v).length}`
        ];
        
        for (const line of lines) {
            this.ctx.fillText(line, 10, y);
            y += 20;
        }
    }
    
    // Public methods for UI
    restartGame() {
        // Reset all game state
        this.gameState = 'playing';
        this.score = 0;
        this.level = 1;
        this.lives = 3;
        this.shield = 100;
        this.missiles = 3;
        this.combo = 0;
        this.comboTimer = 0;
        this.kills = 0;
        this.bossActive = false;
        
        // Clear all objects
        this.bullets = [];
        this.enemies = [];
        this.enemyBullets = [];
        this.powerups = [];
        this.particles = [];
        this.effects = [];
        this.boss = null;
        
        // Reset player
        this.player.x = this.canvas.width / 2 - this.player.width / 2;
        this.player.y = this.canvas.height - 150;
        this.player.invulnerable = 0;
        this.player.upgrades = {
            rapidFire: false,
            tripleShot: false,
            shieldRegen: false
        };
        
        // Reset wave
        this.wave = 1;
        this.waveEnemies = 10;
        this.enemiesSpawned = 0;
        this.enemySpawnTimer = 0;
        
        // Update HUD
        this.updateHUD();
        
        // Welcome back
        this.showMessage("NEW GAME STARTED!", '#00ffff', 2000);
    }
    
    stopGame() {
        this.gameState = 'stopped';
    }
}

// Initialize game
window.initGame = function() {
    console.log("🎮 Initializing Space Shooter Ultimate...");
    window.game = new SpaceShooterUltimate();
};