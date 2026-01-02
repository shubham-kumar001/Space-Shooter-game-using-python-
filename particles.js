// Advanced Particle System for Special Effects
class ParticleSystem {
    constructor() {
        this.particles = [];
        this.emitters = [];
    }

    createEmitter(x, y, config) {
        const emitter = {
            x, y,
            type: config.type || 'explosion',
            color: config.color || '#ffffff',
            count: config.count || 20,
            spread: config.spread || Math.PI * 2,
            speed: config.speed || 3,
            size: config.size || 3,
            life: config.life || 1,
            decay: config.decay || 0.02,
            duration: config.duration || 1000,
            created: Date.now(),
            lastEmit: 0,
            rate: config.rate || 100
        };
        
        this.emitters.push(emitter);
        return emitter;
    }

    createExplosion(x, y, color = '#ff5500', count = 30) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 4 + 1;
            const size = Math.random() * 4 + 2;
            
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: size,
                color: color,
                life: 1,
                decay: 0.01 + Math.random() * 0.02,
                gravity: 0.05
            });
        }
    }

    createTrail(x, y, color = '#00ffff', count = 3) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x + (Math.random() - 0.5) * 10,
                y: y + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 2,
                vy: (Math.random() - 0.5) * 2,
                size: Math.random() * 2 + 1,
                color: color,
                life: 0.5,
                decay: 0.05
            });
        }
    }

    createSmoke(x, y, color = '#888888', count = 5) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 1,
                vy: Math.random() * -1 - 0.5,
                size: Math.random() * 8 + 4,
                color: color,
                life: 1.5,
                decay: 0.01,
                grow: 0.1
            });
        }
    }

    createSparkle(x, y, color = '#ffff00', count = 10) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 2 + 0.5;
            
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: Math.random() * 3 + 1,
                color: color,
                life: 0.8,
                decay: 0.05,
                twinkle: Math.random() * Math.PI * 2
            });
        }
    }

    createEnergyOrb(x, y, color = '#00ffff') {
        this.particles.push({
            x, y,
            vx: 0,
            vy: 0,
            size: 15,
            color: color,
            life: 2,
            decay: 0.005,
            pulse: 0
        });
    }

    update() {
        const now = Date.now();
        
        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            
            // Update position
            p.x += p.vx;
            p.y += p.vy;
            
            // Apply gravity
            if (p.gravity) {
                p.vy += p.gravity;
            }
            
            // Grow or shrink
            if (p.grow) {
                p.size += p.grow;
            }
            
            // Update life
            p.life -= p.decay;
            
            // Update pulse for energy orbs
            if (p.pulse !== undefined) {
                p.pulse += 0.1;
                p.size = 15 + Math.sin(p.pulse) * 5;
            }
            
            // Update twinkle for sparkles
            if (p.twinkle !== undefined) {
                p.twinkle += 0.1;
            }
            
            // Remove dead particles
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
        
        // Update emitters
        for (let i = this.emitters.length - 1; i >= 0; i--) {
            const emitter = this.emitters[i];
            
            // Remove expired emitters
            if (now - emitter.created > emitter.duration) {
                this.emitters.splice(i, 1);
                continue;
            }
            
            // Emit particles
            if (now - emitter.lastEmit > emitter.rate) {
                switch(emitter.type) {
                    case 'continuous':
                        this.emitContinuous(emitter);
                        break;
                    case 'burst':
                        this.emitBurst(emitter);
                        break;
                    case 'spiral':
                        this.emitSpiral(emitter);
                        break;
                }
                emitter.lastEmit = now;
            }
        }
    }

    emitContinuous(emitter) {
        for (let i = 0; i < 2; i++) {
            const angle = Math.random() * emitter.spread;
            const speed = emitter.speed * (0.8 + Math.random() * 0.4);
            
            this.particles.push({
                x: emitter.x,
                y: emitter.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: emitter.size * (0.8 + Math.random() * 0.4),
                color: emitter.color,
                life: emitter.life,
                decay: emitter.decay
            });
        }
    }

    emitBurst(emitter) {
        for (let i = 0; i < emitter.count; i++) {
            const angle = Math.random() * emitter.spread;
            const speed = emitter.speed * (0.5 + Math.random() * 0.5);
            
            this.particles.push({
                x: emitter.x,
                y: emitter.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: emitter.size * (0.5 + Math.random() * 0.5),
                color: emitter.color,
                life: emitter.life,
                decay: emitter.decay,
                gravity: 0.1
            });
        }
    }

    emitSpiral(emitter) {
        const time = Date.now() * 0.001;
        const angle = time * 5;
        const radius = 20;
        
        for (let i = 0; i < 3; i++) {
            const particleAngle = angle + (i * Math.PI * 2 / 3);
            const x = emitter.x + Math.cos(particleAngle) * radius;
            const y = emitter.y + Math.sin(particleAngle) * radius;
            
            this.particles.push({
                x, y,
                vx: Math.cos(particleAngle + Math.PI / 2) * 2,
                vy: Math.sin(particleAngle + Math.PI / 2) * 2,
                size: 3,
                color: emitter.color,
                life: 1,
                decay: 0.02
            });
        }
    }

    draw(ctx) {
        for (const p of this.particles) {
            // Calculate opacity and size
            let alpha = p.life;
            let size = p.size;
            
            // Apply twinkle effect
            if (p.twinkle !== undefined) {
                alpha *= 0.5 + Math.sin(p.twinkle) * 0.5;
            }
            
            // Set drawing style
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            
            // Draw particle
            ctx.beginPath();
            ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
            ctx.fill();
            
            // Add glow for energy particles
            if (p.pulse !== undefined) {
                ctx.shadowColor = p.color;
                ctx.shadowBlur = 20;
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        }
        ctx.globalAlpha = 1;
    }

    clear() {
        this.particles = [];
        this.emitters = [];
    }
}

// Create global particle system
const particleSystem = new ParticleSystem();

// Export for use
if (typeof module !== 'undefined') {
    module.exports = { ParticleSystem, particleSystem };
}