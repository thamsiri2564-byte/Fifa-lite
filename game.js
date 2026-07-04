// ============================================
//  FIFA LITE — Game Engine
// ============================================

// === CONSTANTS ===
const GAME_W = 960;
const GAME_H = 640;
const FIELD_PAD = 45;
const FIELD_X = FIELD_PAD;
const FIELD_Y = FIELD_PAD;
const FIELD_W = GAME_W - FIELD_PAD * 2; // 870
const FIELD_H = GAME_H - FIELD_PAD * 2; // 550

const GOAL_DEPTH = 22;
const GOAL_H = 120;
const GOAL_TOP = FIELD_Y + (FIELD_H - GOAL_H) / 2;
const GOAL_BOT = GOAL_TOP + GOAL_H;
const GOAL_LEFT_X = FIELD_X;
const GOAL_RIGHT_X = FIELD_X + FIELD_W;

const PENALTY_W = 130;
const PENALTY_H = 260;
const SIXYARD_W = 50;
const SIXYARD_H = 150;
const CENTER_R = 65;
const CORNER_R = 16;

const BALL_R = 5;
const PLAYER_R = 13;
const PICKUP_RANGE = 18;
const TACKLE_RANGE = 26;
const PASS_SPEED = 9;
const SHOT_SPEED = 16;
const BALL_FRICTION = 0.983;
const PLAYER_SPEED = 1.8;
const SPRINT_MULT = 1.45;
const GK_SPEED = 1.5;
const HALF_DURATION = 120; // seconds per half
const GOAL_DISPLAY_TIME = 2500; // ms
const KICKOFF_DISPLAY_TIME = 1800;

// === TEAMS DATA ===
const TEAMS = [
    { name: 'FC Catalonia',  short: 'CAT', primary: '#a10045', secondary: '#004d98', gk: '#2ecc71', rating: 5, emoji: '🔴' },
    { name: 'Royal Madrid',  short: 'RMA', primary: '#ffffff', secondary: '#febe10', gk: '#2d3436', rating: 5, emoji: '⚪' },
    { name: 'Red United',    short: 'RDU', primary: '#da291c', secondary: '#ffffff', gk: '#16a085', rating: 4, emoji: '🔴' },
    { name: 'Bayern FC',     short: 'BAY', primary: '#dc052d', secondary: '#ffffff', gk: '#f39c12', rating: 5, emoji: '🔴' },
    { name: 'Paris Elite',   short: 'PAR', primary: '#004170', secondary: '#da291c', gk: '#e67e22', rating: 4, emoji: '🔵' },
    { name: 'London Blues',  short: 'LBL', primary: '#034694', secondary: '#ffffff', gk: '#f1c40f', rating: 4, emoji: '🔵' },
    { name: 'Torino Stars',  short: 'TOR', primary: '#000000', secondary: '#ffffff', gk: '#e74c3c', rating: 4, emoji: '⚫' },
    { name: 'Mersey Reds',   short: 'MER', primary: '#c8102e', secondary: '#f6eb61', gk: '#1abc9c', rating: 4, emoji: '🔴' },
];

const PLAYER_NAMES = [
    'Silva', 'Martinez', 'Müller', 'Rossi', 'Santos', 'Kim', 'Tanaka', 'Smith',
    'Garcia', 'Lopez', 'Chen', 'Ali', 'Dubois', 'Weber', 'Ivanov', 'Novak',
    'Hansen', 'Costa', 'Ferreira', 'Schmidt', 'Andersen', 'Berg', 'Torres',
    'Moreno', 'Blanc', 'Eriksen', 'Larsson', 'Diaz', 'Nakamura', 'Park',
    'Okafor', 'Salah', 'Mbappe', 'Kane', 'Haaland', 'Bellingham', 'Pedri',
    'Saka', 'Foden', 'Vinicius'
];

const POSITIONS = ['GK', 'LB', 'RB', 'CM', 'ST'];
// Formation positions (normalized 0-1, for team attacking RIGHT)
const FORMATION = [
    { x: 0.06, y: 0.50 }, // GK
    { x: 0.24, y: 0.22 }, // LB
    { x: 0.24, y: 0.78 }, // RB
    { x: 0.44, y: 0.50 }, // CM
    { x: 0.66, y: 0.50 }, // ST
];

// Attacking shift offsets when team has possession
const ATK_SHIFT = [
    { x: 0.04, y: 0 },
    { x: 0.12, y: -0.02 },
    { x: 0.12, y: 0.02 },
    { x: 0.12, y: 0 },
    { x: 0.10, y: 0 },
];
const DEF_SHIFT = [
    { x: -0.02, y: 0 },
    { x: -0.04, y: 0.03 },
    { x: -0.04, y: -0.03 },
    { x: -0.08, y: 0 },
    { x: -0.14, y: 0 },
];

// === UTILITIES ===
function dist(x1, y1, x2, y2) { return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2); }
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function angle(x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); }
function randRange(a, b) { return a + Math.random() * (b - a); }
function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// === SOUND MANAGER (Web Audio API) ===
class SoundManager {
    constructor() {
        this.ctx = null;
        this.enabled = true;
    }
    init() {
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) { this.enabled = false; }
    }
    play(type) {
        if (!this.enabled || !this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        try {
            if (type === 'kick') this._kick();
            else if (type === 'whistle') this._whistle();
            else if (type === 'goal') this._goal();
            else if (type === 'post') this._post();
        } catch (e) {}
    }
    _kick() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(); osc.stop(this.ctx.currentTime + 0.1);
    }
    _whistle() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(1200, this.ctx.currentTime + 0.15);
        osc.frequency.linearRampToValueAtTime(800, this.ctx.currentTime + 0.4);
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime + 0.3);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(); osc.stop(this.ctx.currentTime + 0.5);
    }
    _goal() {
        [400, 500, 600, 800].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.08, this.ctx.currentTime + i * 0.12);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + i * 0.12 + 0.3);
            osc.connect(gain).connect(this.ctx.destination);
            osc.start(this.ctx.currentTime + i * 0.12);
            osc.stop(this.ctx.currentTime + i * 0.12 + 0.3);
        });
    }
    _post() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2500, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(); osc.stop(this.ctx.currentTime + 0.3);
    }
}

// === INPUT MANAGER ===
class InputManager {
    constructor() {
        this.keys = {};
        this.justPressed = {};
        window.addEventListener('keydown', e => {
            if (!this.keys[e.code]) this.justPressed[e.code] = true;
            this.keys[e.code] = true;
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                e.preventDefault();
            }
        });
        window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    }
    isDown(code) { return !!this.keys[code]; }
    wasPressed(code) {
        if (this.justPressed[code]) { this.justPressed[code] = false; return true; }
        return false;
    }
    clearJustPressed() { this.justPressed = {}; }
}

// === PARTICLE ===
class Particle {
    constructor(x, y, vx, vy, color, life, size) {
        this.x = x; this.y = y; this.vx = vx; this.vy = vy;
        this.color = color; this.life = life; this.maxLife = life;
        this.size = size || 3;
    }
    update(dt) {
        this.x += this.vx * dt; this.y += this.vy * dt;
        this.vx *= 0.96; this.vy *= 0.96;
        this.life -= dt;
    }
    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

// === PLAYER ===
class Player {
    constructor(team, index, teamData, isHome) {
        this.team = team; // 'home' or 'away'
        this.index = index;
        this.teamData = teamData;
        this.isHome = isHome;
        this.pos = POSITIONS[index];
        this.isGK = index === 0;
        this.name = '';
        this.number = index === 0 ? 1 : index + 5;
        this.x = 0; this.y = 0;
        this.vx = 0; this.vy = 0;
        this.baseX = 0; this.baseY = 0; // formation position
        this.speed = this.isGK ? GK_SPEED : PLAYER_SPEED;
        this.hasBall = false;
        this.facingAngle = isHome ? 0 : Math.PI;
        this.tackleCooldown = 0;
        this.kickCooldown = 0;
        this.stamina = 100;

        // Human appearance attributes
        const skinPalette = ['#ffd8b3', '#f5c298', '#dfa276', '#8d5524', '#5c3818'];
        const hairPalette = ['#090806', '#2c1608', '#a56b46', '#e2b13c', '#b85621'];
        this.skinColor = skinPalette[Math.floor(Math.random() * skinPalette.length)];
        this.hairColor = hairPalette[Math.floor(Math.random() * hairPalette.length)];
        this.hairStyle = Math.floor(Math.random() * 4); // 0: crop, 1: buzz, 2: long/wavy, 3: bald
        this.shoeColor = Math.random() > 0.5 ? '#111111' : '#ffffff';
    }

    setFormationPos(attackingRight, half) {
        let fx = FORMATION[this.index].x;
        let fy = FORMATION[this.index].y;
        if (!attackingRight) {
            fx = 1 - fx;
            fy = fy; // keep y the same, no vertical flip needed
        }
        this.baseX = FIELD_X + fx * FIELD_W;
        this.baseY = FIELD_Y + fy * FIELD_H;
    }

    getTargetPos(ballX, ballY, teamHasBall, attackingRight) {
        let fx = FORMATION[this.index].x;
        let fy = FORMATION[this.index].y;

        // Apply shift based on possession
        const shift = teamHasBall ? ATK_SHIFT[this.index] : DEF_SHIFT[this.index];
        fx += shift.x;
        fy += shift.y;

        // Shift based on ball position (players drift toward ball)
        const ballNormX = (ballX - FIELD_X) / FIELD_W;
        const ballNormY = (ballY - FIELD_Y) / FIELD_H;
        if (!this.isGK) {
            fx += (ballNormX - 0.5) * 0.15;
            fy += (ballNormY - 0.5) * 0.12;
        }

        fx = clamp(fx, 0.03, 0.97);
        fy = clamp(fy, 0.06, 0.94);

        if (!attackingRight) {
            fx = 1 - fx;
        }

        return {
            x: FIELD_X + fx * FIELD_W,
            y: FIELD_Y + fy * FIELD_H
        };
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        // Keep inside field (with small margin for GK in goal)
        const margin = this.isGK ? -GOAL_DEPTH : 2;
        this.x = clamp(this.x, FIELD_X - margin, FIELD_X + FIELD_W + margin);
        this.y = clamp(this.y, FIELD_Y + 2, FIELD_Y + FIELD_H - 2);

        // Prevent outfield players from entering the goal areas (6-yard boxes)
        if (!this.isGK) {
            const sixTop = FIELD_Y + (FIELD_H - SIXYARD_H) / 2;
            const sixBot = sixTop + SIXYARD_H;

            // Left goal area (6-yard box)
            if (this.x < FIELD_X + SIXYARD_W + PLAYER_R && this.y > sixTop - PLAYER_R && this.y < sixBot + PLAYER_R) {
                const distToRightEdge = (FIELD_X + SIXYARD_W + PLAYER_R) - this.x;
                const distToTopEdge = this.y - (sixTop - PLAYER_R);
                const distToBottomEdge = (sixBot + PLAYER_R) - this.y;

                const minDist = Math.min(distToRightEdge, distToTopEdge, distToBottomEdge);
                if (minDist === distToRightEdge) {
                    this.x = FIELD_X + SIXYARD_W + PLAYER_R;
                    this.vx = 0;
                } else if (minDist === distToTopEdge) {
                    this.y = sixTop - PLAYER_R;
                    this.vy = 0;
                } else {
                    this.y = sixBot + PLAYER_R;
                    this.vy = 0;
                }
            }

            // Right goal area (6-yard box)
            const rightGoalAreaLeftX = FIELD_X + FIELD_W - SIXYARD_W;
            if (this.x > rightGoalAreaLeftX - PLAYER_R && this.y > sixTop - PLAYER_R && this.y < sixBot + PLAYER_R) {
                const distToLeftEdge = this.x - (rightGoalAreaLeftX - PLAYER_R);
                const distToTopEdge = this.y - (sixTop - PLAYER_R);
                const distToBottomEdge = (sixBot + PLAYER_R) - this.y;

                const minDist = Math.min(distToLeftEdge, distToTopEdge, distToBottomEdge);
                if (minDist === distToLeftEdge) {
                    this.x = rightGoalAreaLeftX - PLAYER_R;
                    this.vx = 0;
                } else if (minDist === distToTopEdge) {
                    this.y = sixTop - PLAYER_R;
                    this.vy = 0;
                } else {
                    this.y = sixBot + PLAYER_R;
                    this.vy = 0;
                }
            }
        }

        this.vx *= 0.85;
        this.vy *= 0.85;

        if (this.tackleCooldown > 0) this.tackleCooldown -= dt;
        if (this.kickCooldown > 0) this.kickCooldown -= dt;
        if (this.stamina < 100) this.stamina += 0.05 * dt;
    }
}

// === BALL ===
class Ball {
    constructor() { this.reset(); }
    reset() {
        this.x = FIELD_X + FIELD_W / 2;
        this.y = FIELD_Y + FIELD_H / 2;
        this.vx = 0; this.vy = 0;
        this.owner = null;
        this.lastToucher = null;
        this.noPick = 0; // frames where the last kicker can't pick it back up
    }
    update(dt) {
        if (this.owner) {
            // Follow owner with slight offset
            const ox = Math.cos(this.owner.facingAngle) * (PLAYER_R + BALL_R + 2);
            const oy = Math.sin(this.owner.facingAngle) * (PLAYER_R + BALL_R + 2);
            this.x = lerp(this.x, this.owner.x + ox, 0.4);
            this.y = lerp(this.y, this.owner.y + oy, 0.4);
            this.vx = 0; this.vy = 0;
        } else {
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            this.vx *= BALL_FRICTION;
            this.vy *= BALL_FRICTION;
            if (Math.abs(this.vx) < 0.05) this.vx = 0;
            if (Math.abs(this.vy) < 0.05) this.vy = 0;

            // Bounce off top/bottom
            if (this.y < FIELD_Y + BALL_R) { this.y = FIELD_Y + BALL_R; this.vy *= -0.6; }
            if (this.y > FIELD_Y + FIELD_H - BALL_R) { this.y = FIELD_Y + FIELD_H - BALL_R; this.vy *= -0.6; }
        }
        if (this.noPick > 0) this.noPick -= dt;
    }
}

// ============================================
// === GAME ENGINE ===
// ============================================
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = 'idle'; // idle, kickoff, playing, goal, halftime, fulltime, paused
        this.ball = new Ball();
        this.homePlayers = [];
        this.awayPlayers = [];
        this.selectedPlayer = null;
        this.homeTeam = null;
        this.awayTeam = null;
        this.homeScore = 0;
        this.awayScore = 0;
        this.half = 1;
        this.matchTime = 0; // seconds elapsed in current half
        this.particles = [];
        this.homeAttackingRight = true;
        this.lastTime = 0;
        this.animFrame = null;
        this.scale = 1;
        this.grassFrame = 0;
        this.kickoffInterval = null;

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const hudH = 56;
        const availW = window.innerWidth;
        const availH = window.innerHeight - hudH;
        const scale = Math.min(availW / GAME_W, availH / GAME_H);
        this.canvas.width = GAME_W;
        this.canvas.height = GAME_H;
        this.canvas.style.width = (GAME_W * scale) + 'px';
        this.canvas.style.height = (GAME_H * scale) + 'px';
        this.canvas.style.marginTop = hudH + 'px';
        this.scale = scale;
    }

    init(homeIdx, awayIdx) {
        sound.init();
        if (this.kickoffInterval) {
            clearInterval(this.kickoffInterval);
            this.kickoffInterval = null;
        }
        this.homeTeam = TEAMS[homeIdx];
        this.awayTeam = TEAMS[awayIdx];
        this.homeScore = 0;
        this.awayScore = 0;
        this.half = 1;
        this.matchTime = 0;
        this.homeAttackingRight = true;
        this.particles = [];
        this.ball.reset();
        this.createPlayers();
        this.resetPositions();
        this.selectNearestPlayer();
        ui.updateHUD();
    }

    createPlayers() {
        this.homePlayers = [];
        this.awayPlayers = [];
        const namePool = shuffleArray(PLAYER_NAMES);
        for (let i = 0; i < 5; i++) {
            const hp = new Player('home', i, this.homeTeam, true);
            hp.name = namePool[i];
            this.homePlayers.push(hp);
            const ap = new Player('away', i, this.awayTeam, false);
            ap.name = namePool[i + 5];
            this.awayPlayers.push(ap);
        }
    }

    resetPositions() {
        this.homePlayers.forEach(p => {
            p.setFormationPos(this.homeAttackingRight);
            p.x = p.baseX; p.y = p.baseY;
            p.vx = 0; p.vy = 0;
            p.facingAngle = this.homeAttackingRight ? 0 : Math.PI;
        });
        this.awayPlayers.forEach(p => {
            p.setFormationPos(!this.homeAttackingRight);
            p.x = p.baseX; p.y = p.baseY;
            p.vx = 0; p.vy = 0;
            p.facingAngle = this.homeAttackingRight ? Math.PI : 0;
        });
        this.ball.reset();
        this.ball.owner = null;
    }

    selectNearestPlayer() {
        let best = null, bestDist = Infinity;
        for (const p of this.homePlayers) {
            if (p.isGK) continue;
            const d = dist(p.x, p.y, this.ball.x, this.ball.y);
            if (d < bestDist) { bestDist = d; best = p; }
        }
        this.selectedPlayer = best || this.homePlayers[1];
    }

    start() {
        this.triggerKickoff();

        if (this.animFrame) cancelAnimationFrame(this.animFrame);
        this.lastTime = 0;
        this.animFrame = requestAnimationFrame(t => this.gameLoop(t));
    }

    triggerKickoff() {
        if (this.kickoffInterval) clearInterval(this.kickoffInterval);
        this.state = 'kickoff';
        let count = 3;
        this.showOverlay('kickoff', count);
        sound.play('kick');

        this.kickoffInterval = setInterval(() => {
            count--;
            if (count > 0) {
                this.showOverlay('kickoff', count);
                sound.play('kick');
            } else if (count === 0) {
                this.showOverlay('kickoff', 'GO!');
                sound.play('whistle');
                this.state = 'playing';
            } else {
                clearInterval(this.kickoffInterval);
                this.kickoffInterval = null;
                this.hideOverlay('kickoff');
            }
        }, 1000);
    }

    gameLoop(timestamp) {
        if (!this.lastTime) this.lastTime = timestamp;
        let dt = (timestamp - this.lastTime) / 16.67;
        dt = Math.min(dt, 3);
        this.lastTime = timestamp;

        this.grassFrame += dt;

        if (this.state === 'playing') {
            this.update(dt);
        }
        this.updateParticles(dt);
        this.render();

        this.animFrame = requestAnimationFrame(t => this.gameLoop(t));
    }

    // ========================
    // UPDATE
    // ========================
    update(dt) {
        this.handlePlayerInput(dt);
        this.updateAITeam(dt);
        this.updateTeammateAI(dt);

        // Update all players
        [...this.homePlayers, ...this.awayPlayers].forEach(p => p.update(dt));
        this.ball.update(dt);

        this.handleBallPickup();
        this.checkGoal();
        this.checkOutOfBounds();
        this.updateTimer(dt);
        input.clearJustPressed();
    }

    // --- Player Input ---
    handlePlayerInput(dt) {
        if (!this.selectedPlayer) return;
        const p = this.selectedPlayer;
        let dx = 0, dy = 0;
        if (input.isDown('ArrowLeft'))  dx -= 1;
        if (input.isDown('ArrowRight')) dx += 1;
        if (input.isDown('ArrowUp'))    dy -= 1;
        if (input.isDown('ArrowDown'))  dy += 1;

        if (dx !== 0 || dy !== 0) {
            const len = Math.sqrt(dx * dx + dy * dy);
            dx /= len; dy /= len;
            let spd = p.speed;
            if (input.isDown('KeyC') && p.stamina > 0) {
                spd *= SPRINT_MULT;
                p.stamina -= 0.3 * dt;
            }
            p.vx += dx * spd * 0.5 * dt;
            p.vy += dy * spd * 0.5 * dt;
            p.facingAngle = Math.atan2(dy, dx);
        }

        // Pass
        if (input.wasPressed('KeyZ') && p.hasBall) {
            this.pass(p);
        }
        // Shoot
        if (input.wasPressed('KeyX') && p.hasBall) {
            this.shoot(p);
        }
        // Switch player
        if (input.wasPressed('Space')) {
            this.switchPlayer();
        }
        // Tackle
        if (input.wasPressed('KeyA') && !p.hasBall && p.tackleCooldown <= 0) {
            this.tackle(p);
        }
        // Pause
        if (input.wasPressed('Escape')) {
            this.pause();
        }
    }

    pass(player) {
        let bestTarget = null, bestScore = -Infinity;
        const teammates = player.team === 'home' ? this.homePlayers : this.awayPlayers;
        for (const t of teammates) {
            if (t === player || t.isGK) continue;
            const d = dist(player.x, player.y, t.x, t.y);
            if (d < 30 || d > 450) continue;
            const a = angle(player.x, player.y, t.x, t.y);
            let angleDiff = Math.abs(a - player.facingAngle);
            if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
            if (angleDiff > Math.PI * 0.75) continue;
            const score = (1 - angleDiff / Math.PI) * 100 - d * 0.1;
            if (score > bestScore) { bestScore = score; bestTarget = t; }
        }
        if (!bestTarget) {
            // Pass in facing direction
            bestTarget = null;
        }

        player.hasBall = false;
        this.ball.owner = null;
        this.ball.lastToucher = player;
        this.ball.noPick = 12;

        if (bestTarget) {
            const a = angle(player.x, player.y, bestTarget.x, bestTarget.y);
            const d = dist(player.x, player.y, bestTarget.x, bestTarget.y);
            const spd = clamp(d / 40, PASS_SPEED * 0.6, PASS_SPEED);
            this.ball.vx = Math.cos(a) * spd;
            this.ball.vy = Math.sin(a) * spd;
        } else {
            this.ball.vx = Math.cos(player.facingAngle) * PASS_SPEED * 0.8;
            this.ball.vy = Math.sin(player.facingAngle) * PASS_SPEED * 0.8;
        }
        sound.play('kick');
        player.kickCooldown = 8;
    }

    shoot(player) {
        const attackingRight = (player.team === 'home') === this.homeAttackingRight;
        const goalX = attackingRight ? GOAL_RIGHT_X + GOAL_DEPTH : GOAL_LEFT_X - GOAL_DEPTH;
        const goalY = GOAL_TOP + GOAL_H * (0.2 + Math.random() * 0.6);
        const a = angle(player.x, player.y, goalX, goalY);

        player.hasBall = false;
        this.ball.owner = null;
        this.ball.lastToucher = player;
        this.ball.noPick = 15;

        // Add slight inaccuracy
        const inaccuracy = (Math.random() - 0.5) * 0.15;
        this.ball.vx = Math.cos(a + inaccuracy) * SHOT_SPEED;
        this.ball.vy = Math.sin(a + inaccuracy) * SHOT_SPEED;
        sound.play('kick');
        player.kickCooldown = 10;

        // Shot particles
        for (let i = 0; i < 8; i++) {
            this.particles.push(new Particle(
                this.ball.x, this.ball.y,
                Math.cos(a) * randRange(1, 4) + randRange(-1, 1),
                Math.sin(a) * randRange(1, 4) + randRange(-1, 1),
                '#ffffff', randRange(10, 20), 2
            ));
        }
    }

    switchPlayer() {
        let best = null, bestDist = Infinity;
        for (const p of this.homePlayers) {
            if (p === this.selectedPlayer || p.isGK) continue;
            const d = dist(p.x, p.y, this.ball.x, this.ball.y);
            if (d < bestDist) { bestDist = d; best = p; }
        }
        if (best) this.selectedPlayer = best;
    }

    tackle(player) {
        const a = angle(player.x, player.y, this.ball.x, this.ball.y);
        player.vx += Math.cos(a) * 6;
        player.vy += Math.sin(a) * 6;
        player.tackleCooldown = 30;

        // Check if close to ball carrier
        const allOpp = player.team === 'home' ? this.awayPlayers : this.homePlayers;
        for (const opp of allOpp) {
            if (opp.hasBall && dist(player.x, player.y, opp.x, opp.y) < TACKLE_RANGE + 10) {
                if (Math.random() < 0.65) {
                    opp.hasBall = false;
                    this.ball.owner = null;
                    this.ball.vx = (Math.random() - 0.5) * 5;
                    this.ball.vy = (Math.random() - 0.5) * 5;
                    this.ball.noPick = 8;
                    sound.play('kick');
                }
                break;
            }
        }
    }

    // --- Ball Pickup ---
    handleBallPickup() {
        if (this.ball.owner) return;
        const allPlayers = [...this.homePlayers, ...this.awayPlayers];
        let closest = null, closestDist = PICKUP_RANGE;
        for (const p of allPlayers) {
            if (p.kickCooldown > 0 && p === this.ball.lastToucher && this.ball.noPick > 0) continue;
            const d = dist(p.x, p.y, this.ball.x, this.ball.y);
            if (d < closestDist) { closestDist = d; closest = p; }
        }
        if (closest) {
            closest.hasBall = true;
            this.ball.owner = closest;
            this.ball.lastToucher = closest;
            this.ball.noPick = 0;

            // Auto-switch to this player if on home team
            if (closest.team === 'home' && !closest.isGK) {
                this.selectedPlayer = closest;
            }
        }
    }

    // --- AI Team ---
    updateAITeam(dt) {
        const hasBall = this.awayPlayers.some(p => p.hasBall);
        const attackingRight = !this.homeAttackingRight;
        const goalX = attackingRight ? GOAL_RIGHT_X : GOAL_LEFT_X;

        for (const p of this.awayPlayers) {
            if (p.isGK) {
                this.updateGKAI(p, dt, attackingRight);
                continue;
            }

            if (p.hasBall) {
                this.updateBallCarrierAI(p, dt, attackingRight);
            } else if (hasBall) {
                this.updateSupportAI(p, dt, attackingRight);
            } else {
                this.updateDefenseAI(p, dt, attackingRight);
            }
        }
    }

    updateBallCarrierAI(p, dt, attackingRight) {
        const goalX = attackingRight ? GOAL_RIGHT_X : GOAL_LEFT_X;
        const goalY = FIELD_Y + FIELD_H / 2;
        const distToGoal = dist(p.x, p.y, goalX, goalY);

        // Check for nearby opponents
        const opponents = p.team === 'home' ? this.awayPlayers : this.homePlayers;
        let nearestOppDist = Infinity;
        for (const o of opponents) {
            const d = dist(p.x, p.y, o.x, o.y);
            if (d < nearestOppDist) nearestOppDist = d;
        }

        // Shoot if close to goal
        if (distToGoal < 220 && Math.random() < 0.03 * dt) {
            this.aiShoot(p, attackingRight);
            return;
        }

        // Pass if pressured
        if (nearestOppDist < 60 && Math.random() < 0.04 * dt) {
            this.aiPass(p);
            return;
        }

        // Dribble toward goal
        const a = angle(p.x, p.y, goalX, goalY + (Math.random() - 0.5) * 100);
        p.vx += Math.cos(a) * p.speed * 0.35 * dt;
        p.vy += Math.sin(a) * p.speed * 0.35 * dt;
        p.facingAngle = a;
    }

    updateSupportAI(p, dt, attackingRight) {
        const target = p.getTargetPos(this.ball.x, this.ball.y, true, attackingRight);
        const a = angle(p.x, p.y, target.x, target.y);
        const d = dist(p.x, p.y, target.x, target.y);
        if (d > 15) {
            p.vx += Math.cos(a) * p.speed * 0.3 * dt;
            p.vy += Math.sin(a) * p.speed * 0.3 * dt;
        }
        p.facingAngle = angle(p.x, p.y, this.ball.x, this.ball.y);
    }

    updateDefenseAI(p, dt, attackingRight) {
        // Nearest outfield player chases ball
        let isNearest = true;
        const teammates = p.team === 'home' ? this.homePlayers : this.awayPlayers;
        const myDist = dist(p.x, p.y, this.ball.x, this.ball.y);
        for (const t of teammates) {
            if (t === p || t.isGK) continue;
            if (dist(t.x, t.y, this.ball.x, this.ball.y) < myDist) { isNearest = false; break; }
        }

        if (isNearest && myDist < 300) {
            // Chase ball
            const a = angle(p.x, p.y, this.ball.x, this.ball.y);
            p.vx += Math.cos(a) * p.speed * 0.4 * dt;
            p.vy += Math.sin(a) * p.speed * 0.4 * dt;
            p.facingAngle = a;

            // Attempt tackle if close
            if (this.ball.owner && this.ball.owner.team !== p.team &&
                myDist < TACKLE_RANGE + 5 && p.tackleCooldown <= 0) {
                if (Math.random() < 0.5) {
                    this.ball.owner.hasBall = false;
                    this.ball.owner = null;
                    this.ball.vx = (Math.random() - 0.5) * 4;
                    this.ball.vy = (Math.random() - 0.5) * 4;
                    this.ball.noPick = 8;
                    p.tackleCooldown = 35;
                    sound.play('kick');
                } else {
                    p.tackleCooldown = 25;
                }
            }
        } else {
            // Return to defensive position
            const target = p.getTargetPos(this.ball.x, this.ball.y, false, attackingRight);
            const a = angle(p.x, p.y, target.x, target.y);
            const d = dist(p.x, p.y, target.x, target.y);
            if (d > 15) {
                p.vx += Math.cos(a) * p.speed * 0.28 * dt;
                p.vy += Math.sin(a) * p.speed * 0.28 * dt;
            }
            p.facingAngle = angle(p.x, p.y, this.ball.x, this.ball.y);
        }
    }

    updateGKAI(p, dt, attackingRight) {
        const goalX = attackingRight ? GOAL_LEFT_X : GOAL_RIGHT_X;
        const goalCenterY = FIELD_Y + FIELD_H / 2;
        const ballDistToGoal = dist(this.ball.x, this.ball.y, goalX, goalCenterY);

        // Position on goal line based on ball position
        let targetX = goalX + (attackingRight ? -1 : 1) * 10;
        const ballAngle = angle(goalX, goalCenterY, this.ball.x, this.ball.y);
        let targetY = goalCenterY + Math.sin(ballAngle) * Math.min(ballDistToGoal * 0.2, GOAL_H * 0.35);
        targetY = clamp(targetY, GOAL_TOP + 10, GOAL_BOT - 10);

        // Rush out if ball is very close and loose
        if (!this.ball.owner && ballDistToGoal < 100) {
            targetX = this.ball.x;
            targetY = this.ball.y;
        }

        const a = angle(p.x, p.y, targetX, targetY);
        const d = dist(p.x, p.y, targetX, targetY);
        if (d > 5) {
            const spd = d > 30 ? p.speed * 0.5 : p.speed * 0.25;
            p.vx += Math.cos(a) * spd * dt;
            p.vy += Math.sin(a) * spd * dt;
        }
        p.facingAngle = angle(p.x, p.y, this.ball.x, this.ball.y);
    }

    aiShoot(p, attackingRight) {
        const goalX = attackingRight ? GOAL_RIGHT_X + GOAL_DEPTH : GOAL_LEFT_X - GOAL_DEPTH;
        const goalY = GOAL_TOP + GOAL_H * (0.15 + Math.random() * 0.7);
        const a = angle(p.x, p.y, goalX, goalY);
        const inaccuracy = (Math.random() - 0.5) * 0.2;

        p.hasBall = false;
        this.ball.owner = null;
        this.ball.lastToucher = p;
        this.ball.noPick = 15;
        this.ball.vx = Math.cos(a + inaccuracy) * SHOT_SPEED;
        this.ball.vy = Math.sin(a + inaccuracy) * SHOT_SPEED;
        sound.play('kick');
        p.kickCooldown = 10;

        for (let i = 0; i < 6; i++) {
            this.particles.push(new Particle(
                this.ball.x, this.ball.y,
                Math.cos(a) * randRange(1, 3) + randRange(-1, 1),
                Math.sin(a) * randRange(1, 3) + randRange(-1, 1),
                '#ffffff', randRange(8, 15), 2
            ));
        }
    }

    aiPass(p) {
        const teammates = p.team === 'home' ? this.homePlayers : this.awayPlayers;
        let bestTarget = null, bestDist = Infinity;
        for (const t of teammates) {
            if (t === p || t.isGK) continue;
            const d = dist(p.x, p.y, t.x, t.y);
            if (d > 30 && d < 400 && d < bestDist) { bestDist = d; bestTarget = t; }
        }
        if (bestTarget) {
            const a = angle(p.x, p.y, bestTarget.x, bestTarget.y);
            p.hasBall = false;
            this.ball.owner = null;
            this.ball.lastToucher = p;
            this.ball.noPick = 12;
            const inaccuracy = (Math.random() - 0.5) * 0.1;
            const spd = clamp(bestDist / 40, PASS_SPEED * 0.5, PASS_SPEED);
            this.ball.vx = Math.cos(a + inaccuracy) * spd;
            this.ball.vy = Math.sin(a + inaccuracy) * spd;
            sound.play('kick');
            p.kickCooldown = 8;
        }
    }

    // --- Teammate AI (user's non-selected players) ---
    updateTeammateAI(dt) {
        for (const p of this.homePlayers) {
            if (p === this.selectedPlayer) continue;
            if (p.isGK) {
                this.updateGKAI(p, dt, this.homeAttackingRight);
                continue;
            }
            if (p.hasBall) {
                // Teammate has ball, auto-pass after a moment
                if (Math.random() < 0.02 * dt) {
                    this.aiPass(p);
                }
                continue;
            }

            const hasBall = this.homePlayers.some(pl => pl.hasBall);
            const target = p.getTargetPos(this.ball.x, this.ball.y, hasBall, this.homeAttackingRight);
            const a = angle(p.x, p.y, target.x, target.y);
            const d = dist(p.x, p.y, target.x, target.y);
            if (d > 12) {
                p.vx += Math.cos(a) * p.speed * 0.28 * dt;
                p.vy += Math.sin(a) * p.speed * 0.28 * dt;
            }
            p.facingAngle = angle(p.x, p.y, this.ball.x, this.ball.y);
        }
    }

    // --- Goal Detection ---
    checkGoal() {
        const bx = this.ball.x, by = this.ball.y;

        // Left goal (ball goes past left boundary in goal area)
        if (bx < GOAL_LEFT_X - BALL_R && by > GOAL_TOP && by < GOAL_BOT) {
            // Who scores? The team attacking left
            if (this.homeAttackingRight) {
                this.scoreGoal('away'); // away attacks left
            } else {
                this.scoreGoal('home');
            }
            return;
        }

        // Right goal
        if (bx > GOAL_RIGHT_X + BALL_R && by > GOAL_TOP && by < GOAL_BOT) {
            if (this.homeAttackingRight) {
                this.scoreGoal('home');
            } else {
                this.scoreGoal('away');
            }
            return;
        }

        // Hit the post (ball at goal line but outside goal opening)
        if ((bx < GOAL_LEFT_X + BALL_R || bx > GOAL_RIGHT_X - BALL_R) &&
            (by <= GOAL_TOP || by >= GOAL_BOT)) {
            // Bounce off the post/wall
        }
    }

    scoreGoal(team) {
        this.state = 'goal';
        if (team === 'home') this.homeScore++;
        else this.awayScore++;

        const scorer = this.ball.lastToucher;
        const scorerName = scorer ? scorer.name : 'Unknown';
        const teamName = team === 'home' ? this.homeTeam.short : this.awayTeam.short;

        document.getElementById('goal-scorer').textContent = `${scorerName} — ${teamName}`;
        this.showOverlay('goal');
        sound.play('goal');

        // Goal celebration particles
        const gx = this.ball.x, gy = this.ball.y;
        const colors = team === 'home'
            ? [this.homeTeam.primary, this.homeTeam.secondary, '#ffffff', '#ffd32a']
            : [this.awayTeam.primary, this.awayTeam.secondary, '#ffffff', '#ffd32a'];
        for (let i = 0; i < 60; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = randRange(1, 6);
            this.particles.push(new Particle(
                gx, gy,
                Math.cos(a) * spd, Math.sin(a) * spd,
                colors[Math.floor(Math.random() * colors.length)],
                randRange(30, 80), randRange(2, 5)
            ));
        }

        ui.updateHUD();

        setTimeout(() => {
            this.hideOverlay('goal');
            this.ball.owner = null;
            this.homePlayers.forEach(p => p.hasBall = false);
            this.awayPlayers.forEach(p => p.hasBall = false);
            this.resetPositions();
            this.selectNearestPlayer();
            this.triggerKickoff();
        }, GOAL_DISPLAY_TIME);
    }

    // --- Out of Bounds ---
    checkOutOfBounds() {
        if (this.ball.owner) return;
        const bx = this.ball.x, by = this.ball.y;

        // Left/right out (goal kick / goal handled separately)
        if (bx < GOAL_LEFT_X - GOAL_DEPTH - 10 || bx > GOAL_RIGHT_X + GOAL_DEPTH + 10) {
            // Goal kick
            this.ball.vx = 0; this.ball.vy = 0;
            if (bx < FIELD_X) {
                this.ball.x = FIELD_X + SIXYARD_W + 20;
            } else {
                this.ball.x = FIELD_X + FIELD_W - SIXYARD_W - 20;
            }
            this.ball.y = FIELD_Y + FIELD_H / 2;
            this.ball.noPick = 0;
        }

        // Top/bottom bounce is already handled in Ball.update
    }

    // --- Timer ---
    updateTimer(dt) {
        this.matchTime += dt / 60; // convert frames to seconds (at 60fps)
        if (this.matchTime >= HALF_DURATION) {
            if (this.half === 1) {
                this.halfTime();
            } else {
                this.fullTime();
            }
        }
        ui.updateTimer(this.matchTime, this.half);
    }

    halfTime() {
        this.state = 'halftime';
        sound.play('whistle');
        document.getElementById('ht-home-name').textContent = this.homeTeam.short;
        document.getElementById('ht-away-name').textContent = this.awayTeam.short;
        document.getElementById('ht-score-home').textContent = this.homeScore;
        document.getElementById('ht-score-away').textContent = this.awayScore;
        this.showOverlay('halftime');
    }

    startSecondHalf() {
        this.half = 2;
        this.matchTime = 0;
        this.homeAttackingRight = !this.homeAttackingRight;
        this.homePlayers.forEach(p => p.hasBall = false);
        this.awayPlayers.forEach(p => p.hasBall = false);
        this.ball.owner = null;
        this.resetPositions();
        this.selectNearestPlayer();
        this.hideOverlay('halftime');

        document.getElementById('hud-half').textContent = '2ND HALF';
        ui.updateHUD();
        this.triggerKickoff();
    }

    fullTime() {
        this.state = 'fulltime';
        sound.play('whistle');
        document.getElementById('ft-home-name').textContent = this.homeTeam.short;
        document.getElementById('ft-away-name').textContent = this.awayTeam.short;
        document.getElementById('ft-score-home').textContent = this.homeScore;
        document.getElementById('ft-score-away').textContent = this.awayScore;

        let result = 'DRAW';
        if (this.homeScore > this.awayScore) result = `${this.homeTeam.name} WINS!`;
        else if (this.awayScore > this.homeScore) result = `${this.awayTeam.name} WINS!`;
        document.getElementById('fulltime-result').textContent = result;
        this.showOverlay('fulltime');
    }

    pause() {
        if (this.state === 'playing') {
            this.state = 'paused';
            this.showOverlay('pause');
        }
    }

    resume() {
        if (this.state === 'paused') {
            this.hideOverlay('pause');
            this.state = 'playing';
        }
    }

    // --- Particles ---
    updateParticles(dt) {
        this.particles = this.particles.filter(p => {
            p.update(dt);
            return p.life > 0;
        });
    }

    // --- Overlays ---
    showOverlay(name, text) {
        const el = document.getElementById('overlay-' + name);
        if (el) el.classList.remove('hidden');
        if (name === 'kickoff' && text) {
            document.getElementById('kickoff-text').textContent = text;
        }
    }
    hideOverlay(name) {
        const el = document.getElementById('overlay-' + name);
        if (el) el.classList.add('hidden');
    }

    // ========================
    // RENDER
    // ========================
    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, GAME_W, GAME_H);

        this.drawField(ctx);
        this.drawPlayers(ctx);
        this.drawBall(ctx);
        this.drawParticles(ctx);
        this.drawIndicators(ctx);
    }

    drawField(ctx) {
        // Outer area (dark green)
        ctx.fillStyle = '#1a5c2e';
        ctx.fillRect(0, 0, GAME_W, GAME_H);

        // Grass stripes
        const stripeW = FIELD_W / 12;
        for (let i = 0; i < 12; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#2d8c4e' : '#34a058';
            ctx.fillRect(FIELD_X + i * stripeW, FIELD_Y, stripeW + 1, FIELD_H);
        }

        // Field outline
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2;
        ctx.strokeRect(FIELD_X, FIELD_Y, FIELD_W, FIELD_H);

        // Center line
        ctx.beginPath();
        ctx.moveTo(FIELD_X + FIELD_W / 2, FIELD_Y);
        ctx.lineTo(FIELD_X + FIELD_W / 2, FIELD_Y + FIELD_H);
        ctx.stroke();

        // Center circle
        ctx.beginPath();
        ctx.arc(FIELD_X + FIELD_W / 2, FIELD_Y + FIELD_H / 2, CENTER_R, 0, Math.PI * 2);
        ctx.stroke();

        // Center spot
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(FIELD_X + FIELD_W / 2, FIELD_Y + FIELD_H / 2, 3, 0, Math.PI * 2);
        ctx.fill();

        // Penalty areas
        const penaltyTop = FIELD_Y + (FIELD_H - PENALTY_H) / 2;
        ctx.strokeRect(FIELD_X, penaltyTop, PENALTY_W, PENALTY_H);
        ctx.strokeRect(FIELD_X + FIELD_W - PENALTY_W, penaltyTop, PENALTY_W, PENALTY_H);

        // 6-yard boxes
        const sixTop = FIELD_Y + (FIELD_H - SIXYARD_H) / 2;
        ctx.strokeRect(FIELD_X, sixTop, SIXYARD_W, SIXYARD_H);
        ctx.strokeRect(FIELD_X + FIELD_W - SIXYARD_W, sixTop, SIXYARD_W, SIXYARD_H);

        // Penalty spots
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(FIELD_X + PENALTY_W - 20, FIELD_Y + FIELD_H / 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(FIELD_X + FIELD_W - PENALTY_W + 20, FIELD_Y + FIELD_H / 2, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Corner arcs
        const corners = [
            [FIELD_X, FIELD_Y], [FIELD_X + FIELD_W, FIELD_Y],
            [FIELD_X, FIELD_Y + FIELD_H], [FIELD_X + FIELD_W, FIELD_Y + FIELD_H]
        ];
        corners.forEach(([cx, cy], i) => {
            const startAngle = [0, Math.PI / 2, -Math.PI / 2, Math.PI][i];
            ctx.beginPath();
            ctx.arc(cx, cy, CORNER_R, startAngle, startAngle + Math.PI / 2);
            ctx.stroke();
        });

        // Penalty arcs
        ctx.beginPath();
        ctx.arc(FIELD_X + PENALTY_W - 20, FIELD_Y + FIELD_H / 2, 36, -0.6, 0.6);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(FIELD_X + FIELD_W - PENALTY_W + 20, FIELD_Y + FIELD_H / 2, 36, Math.PI - 0.6, Math.PI + 0.6);
        ctx.stroke();

        // Goals
        // Left goal
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(FIELD_X - GOAL_DEPTH, GOAL_TOP, GOAL_DEPTH, GOAL_H);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(FIELD_X - GOAL_DEPTH, GOAL_TOP, GOAL_DEPTH, GOAL_H);

        // Right goal
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(GOAL_RIGHT_X, GOAL_TOP, GOAL_DEPTH, GOAL_H);
        ctx.strokeRect(GOAL_RIGHT_X, GOAL_TOP, GOAL_DEPTH, GOAL_H);

        // Goal net pattern
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 0.5;
        for (let y = GOAL_TOP; y <= GOAL_BOT; y += 8) {
            ctx.beginPath();
            ctx.moveTo(FIELD_X - GOAL_DEPTH, y);
            ctx.lineTo(FIELD_X, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(GOAL_RIGHT_X, y);
            ctx.lineTo(GOAL_RIGHT_X + GOAL_DEPTH, y);
            ctx.stroke();
        }
        for (let x = FIELD_X - GOAL_DEPTH; x <= FIELD_X; x += 8) {
            ctx.beginPath();
            ctx.moveTo(x, GOAL_TOP);
            ctx.lineTo(x, GOAL_BOT);
            ctx.stroke();
        }
        for (let x = GOAL_RIGHT_X; x <= GOAL_RIGHT_X + GOAL_DEPTH; x += 8) {
            ctx.beginPath();
            ctx.moveTo(x, GOAL_TOP);
            ctx.lineTo(x, GOAL_BOT);
            ctx.stroke();
        }

        // Goal posts
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(FIELD_X - 2, GOAL_TOP - 3, 4, 6);
        ctx.fillRect(FIELD_X - 2, GOAL_BOT - 3, 4, 6);
        ctx.fillRect(GOAL_RIGHT_X - 2, GOAL_TOP - 3, 4, 6);
        ctx.fillRect(GOAL_RIGHT_X - 2, GOAL_BOT - 3, 4, 6);
    }

    drawPlayers(ctx) {
        const allPlayers = [...this.awayPlayers, ...this.homePlayers]; // draw home on top

        for (const p of allPlayers) {
            const isSelected = p === this.selectedPlayer;
            const isHome = p.team === 'home';
            const td = p.teamData;
            const color = p.isGK ? td.gk : td.primary;
            const secColor = td.secondary;

            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.beginPath();
            ctx.ellipse(p.x + 2, p.y + PLAYER_R * 0.8, PLAYER_R * 0.8, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
            ctx.fill();

            // Save context to rotate relative to facing angle
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.facingAngle);

            // 1. Running shoes / feet animation
            const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
            if (speed > 0.15) {
                const swing = Math.sin(Date.now() * 0.02 * speed) * PLAYER_R * 0.4;
                ctx.fillStyle = p.shoeColor;
                // Left foot
                ctx.beginPath();
                ctx.arc(-PLAYER_R * 0.35 + swing, -PLAYER_R * 0.5, PLAYER_R * 0.22, 0, Math.PI * 2);
                ctx.fill();
                // Right foot
                ctx.beginPath();
                ctx.arc(-PLAYER_R * 0.35 - swing, PLAYER_R * 0.5, PLAYER_R * 0.22, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Standing feet
                ctx.fillStyle = p.shoeColor;
                ctx.beginPath();
                ctx.arc(-PLAYER_R * 0.3, -PLAYER_R * 0.4, PLAYER_R * 0.2, 0, Math.PI * 2);
                ctx.arc(-PLAYER_R * 0.3, PLAYER_R * 0.4, PLAYER_R * 0.2, 0, Math.PI * 2);
                ctx.fill();
            }

            // 2. Torso / Shoulders (ellipse)
            ctx.fillStyle = color;
            ctx.strokeStyle = secColor;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(-PLAYER_R * 0.05, 0, PLAYER_R * 0.65, PLAYER_R * 0.95, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // 2.5. Jersey Number (on their back - layered under the head)
            ctx.fillStyle = p.isGK ? '#ffffff' : (this.getContrastColor(color));
            ctx.font = 'bold 9px Outfit';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.save();
            ctx.translate(-PLAYER_R * 0.35, 0); // Center on the back of the jersey capsule
            ctx.rotate(-Math.PI / 2);
            ctx.fillText(p.number, 0, 0);
            ctx.restore();

            // GK Gloves or Regular Hands
            if (p.isGK) {
                // GK Gloves (bright orange gloves)
                ctx.fillStyle = '#ff5722';
                ctx.beginPath();
                ctx.arc(PLAYER_R * 0.3, -PLAYER_R * 1.0, PLAYER_R * 0.28, 0, Math.PI * 2);
                ctx.arc(PLAYER_R * 0.3, PLAYER_R * 1.0, PLAYER_R * 0.28, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Sleeves (Jersey)
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.ellipse(-PLAYER_R * 0.05, -PLAYER_R * 0.9, PLAYER_R * 0.25, PLAYER_R * 0.32, Math.PI/6, 0, Math.PI*2);
                ctx.ellipse(-PLAYER_R * 0.05, PLAYER_R * 0.9, PLAYER_R * 0.25, PLAYER_R * 0.32, -Math.PI/6, 0, Math.PI*2);
                ctx.fill();

                // Hands (Skin tone)
                ctx.fillStyle = p.skinColor;
                ctx.beginPath();
                ctx.arc(PLAYER_R * 0.2, -PLAYER_R * 0.95, PLAYER_R * 0.2, 0, Math.PI * 2);
                ctx.arc(PLAYER_R * 0.2, PLAYER_R * 0.95, PLAYER_R * 0.2, 0, Math.PI * 2);
                ctx.fill();
            }

            // 3. Head (circular)
            ctx.fillStyle = p.skinColor;
            ctx.beginPath();
            ctx.arc(0, 0, PLAYER_R * 0.44, 0, Math.PI * 2);
            ctx.fill();

            // 4. Hair
            if (p.hairStyle !== 3) { // not bald
                ctx.fillStyle = p.hairColor;
                ctx.beginPath();
                if (p.hairStyle === 0) { // crop cut
                    ctx.arc(-PLAYER_R * 0.08, 0, PLAYER_R * 0.38, Math.PI * 0.4, Math.PI * 1.6);
                } else if (p.hairStyle === 1) { // buzz cut
                    ctx.arc(-PLAYER_R * 0.05, 0, PLAYER_R * 0.4, Math.PI * 0.45, Math.PI * 1.55);
                } else { // long/wavy hair
                    ctx.arc(-PLAYER_R * 0.12, 0, PLAYER_R * 0.42, Math.PI * 0.3, Math.PI * 1.7);
                    ctx.arc(-PLAYER_R * 0.25, -PLAYER_R * 0.1, PLAYER_R * 0.2, 0, Math.PI * 2);
                    ctx.arc(-PLAYER_R * 0.25, PLAYER_R * 0.1, PLAYER_R * 0.2, 0, Math.PI * 2);
                }
                ctx.fill();
            }


            ctx.restore();

            // Selected indicator
            if (isSelected) {
                const pulse = Math.sin(Date.now() / 200) * 0.2 + 0.8;
                ctx.strokeStyle = `rgba(0, 229, 160, ${pulse})`;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(p.x, p.y, PLAYER_R + 8, 0, Math.PI * 2);
                ctx.stroke();

                // Player name
                ctx.fillStyle = '#00e5a0';
                ctx.font = 'bold 11px Outfit';
                ctx.fillText(p.name, p.x, p.y - PLAYER_R - 14);
            }

            // Has ball indicator
            if (p.hasBall) {
                ctx.strokeStyle = 'rgba(255,255,255,0.6)';
                ctx.lineWidth = 1.2;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.arc(p.x, p.y, PLAYER_R + 11, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }
    }

    getContrastColor(hex) {
        if (!hex || hex[0] !== '#') return '#ffffff';
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance > 0.5 ? '#1a1a2e' : '#ffffff';
    }

    drawBall(ctx) {
        const b = this.ball;

        // Ball shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(b.x + 2, b.y + BALL_R + 2, BALL_R * 0.9, BALL_R * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Speed trail
        const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (speed > 4 && !b.owner) {
            const trailLen = Math.min(speed * 2, 20);
            const a = Math.atan2(-b.vy, -b.vx);
            ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            ctx.lineWidth = BALL_R * 1.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(b.x + Math.cos(a) * trailLen, b.y + Math.sin(a) * trailLen);
            ctx.stroke();
        }

        // Ball
        const gradient = ctx.createRadialGradient(b.x - 1, b.y - 1, 0, b.x, b.y, BALL_R);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(1, '#cccccc');
        ctx.fillStyle = gradient;
        ctx.strokeStyle = '#555555';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pentagon pattern (simplified)
        ctx.fillStyle = '#444444';
        ctx.beginPath();
        ctx.arc(b.x + 1, b.y - 1, BALL_R * 0.35, 0, Math.PI * 2);
        ctx.fill();
    }

    drawParticles(ctx) {
        for (const p of this.particles) p.draw(ctx);
    }

    drawIndicators(ctx) {
        // Draw arrow pointing to ball if ball is off-screen (shouldn't happen with fixed field, but just in case)
        // Draw formation dots (subtle)
        if (this.state !== 'playing' && this.state !== 'kickoff') return;

        // Stamina bar for selected player
        if (this.selectedPlayer) {
            const p = this.selectedPlayer;
            const barW = 24, barH = 3;
            const bx = p.x - barW / 2;
            const by = p.y + PLAYER_R + 14;
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.fillRect(bx, by, barW, barH);
            const pct = p.stamina / 100;
            const color = pct > 0.5 ? '#00e5a0' : pct > 0.25 ? '#ffd32a' : '#e74c3c';
            ctx.fillStyle = color;
            ctx.fillRect(bx, by, barW * pct, barH);
        }
    }
}

// ============================================
// === UI CONTROLLER ===
// ============================================
class UIController {
    constructor() {
        this.selectedHome = -1;
        this.selectedAway = -1;
        this.populateTeamCards();
    }

    showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById('screen-' + id).classList.add('active');
    }

    goToMenu() {
        if (game.animFrame) {
            cancelAnimationFrame(game.animFrame);
            game.animFrame = null;
        }
        if (game.kickoffInterval) {
            clearInterval(game.kickoffInterval);
            game.kickoffInterval = null;
        }
        game.state = 'idle';
        this.hideAllOverlays();
        this.showScreen('menu');
    }

    goToTeamSelect() {
        this.selectedHome = -1;
        this.selectedAway = -1;
        this.updateTeamSelection();
        this.showScreen('teamselect');
    }

    showHowToPlay() {
        this.showScreen('howtoplay');
    }

    populateTeamCards() {
        const homeGrid = document.getElementById('teams-home');
        const awayGrid = document.getElementById('teams-away');
        homeGrid.innerHTML = '';
        awayGrid.innerHTML = '';

        TEAMS.forEach((team, i) => {
            homeGrid.appendChild(this.createTeamCard(team, i, 'home'));
            awayGrid.appendChild(this.createTeamCard(team, i, 'away'));
        });
    }

    createTeamCard(team, index, side) {
        const card = document.createElement('div');
        card.className = 'team-card';
        card.id = `team-${side}-${index}`;
        card.innerHTML = `
            <div class="team-card-badge" style="background:${team.primary};color:${team.secondary};border-color:${team.secondary}">${team.short[0]}</div>
            <div class="team-card-info">
                <div class="team-card-name">${team.name}</div>
                <div class="team-card-rating">${'★'.repeat(team.rating)}${'☆'.repeat(5 - team.rating)}</div>
            </div>
        `;
        card.addEventListener('click', () => this.selectTeam(index, side));
        return card;
    }

    selectTeam(index, side) {
        if (side === 'home') {
            this.selectedHome = index;
            // If same as away, deselect away
            if (this.selectedAway === index) this.selectedAway = -1;
        } else {
            this.selectedAway = index;
            if (this.selectedHome === index) this.selectedHome = -1;
        }
        this.updateTeamSelection();
    }

    updateTeamSelection() {
        // Update card styles
        TEAMS.forEach((_, i) => {
            const hCard = document.getElementById(`team-home-${i}`);
            const aCard = document.getElementById(`team-away-${i}`);
            hCard.classList.toggle('selected', this.selectedHome === i);
            aCard.classList.toggle('selected', this.selectedAway === i);
        });

        // Update start button
        const btn = document.getElementById('btn-start-match');
        const ready = this.selectedHome >= 0 && this.selectedAway >= 0;
        btn.disabled = !ready;
        btn.classList.toggle('btn-disabled', !ready);
    }

    startMatch() {
        if (this.selectedHome < 0 || this.selectedAway < 0) return;

        this.showScreen('match');
        game.init(this.selectedHome, this.selectedAway);

        // Set HUD
        const ht = TEAMS[this.selectedHome];
        const at = TEAMS[this.selectedAway];
        document.getElementById('hud-home-name').textContent = ht.short;
        document.getElementById('hud-away-name').textContent = at.short;
        document.getElementById('hud-home-badge').style.background = ht.primary;
        document.getElementById('hud-home-badge').style.color = ht.secondary;
        document.getElementById('hud-home-badge').textContent = ht.short[0];
        document.getElementById('hud-home-badge').style.borderColor = ht.secondary;
        document.getElementById('hud-away-badge').style.background = at.primary;
        document.getElementById('hud-away-badge').style.color = at.secondary;
        document.getElementById('hud-away-badge').textContent = at.short[0];
        document.getElementById('hud-away-badge').style.borderColor = at.secondary;
        document.getElementById('hud-half').textContent = '1ST HALF';

        game.start();
    }

    rematch() {
        this.hideAllOverlays();
        game.init(this.selectedHome, this.selectedAway);
        document.getElementById('hud-half').textContent = '1ST HALF';
        game.start();
    }

    hideAllOverlays() {
        ['goal', 'halftime', 'fulltime', 'kickoff', 'pause'].forEach(name => {
            game.hideOverlay(name);
        });
    }

    updateHUD() {
        document.getElementById('hud-score-home').textContent = game.homeScore;
        document.getElementById('hud-score-away').textContent = game.awayScore;
    }

    updateTimer(seconds, half) {
        // Display as game time: 0' - 45' for first half, 45' - 90' for second half
        const gameMinutes = Math.floor((seconds / HALF_DURATION) * 45);
        const displayMin = half === 1 ? gameMinutes : 45 + gameMinutes;
        const displaySec = Math.floor((seconds % (HALF_DURATION / 45)) * (45 / HALF_DURATION) * 60) % 60;
        document.getElementById('hud-timer').textContent =
            `${String(displayMin).padStart(2, '0')}:${String(displaySec % 60).padStart(2, '0')}`;
    }
}

// ============================================
// === INITIALIZATION ===
// ============================================
const sound = new SoundManager();
const input = new InputManager();
const game = new Game();
const ui = new UIController();
