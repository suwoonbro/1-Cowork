// ============================================================
// Operation Pyongyang - 친구를 구출하라!
// A Galaga-style shooting game
// ============================================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 480;
canvas.height = 720;

// ============================================================
// Game State
// ============================================================
const GAME_STATE = {
    TITLE: 'title',
    SELECT: 'select',
    STORY_INTRO: 'story_intro',
    PLAYING: 'playing',
    STAGE_CLEAR: 'stage_clear',
    BOSS_WARNING: 'boss_warning',
    GAME_OVER: 'game_over',
    ENDING: 'ending',
    PAUSED: 'paused'
};

let state = GAME_STATE.TITLE;
let selectedAircraft = null;
let score = 0;
let stage = 1;
let maxStage = 3;
let stageTimer = 0;
let stageEnemiesSpawned = 0;
let stageEnemiesRequired = [15, 25, 35];
let bossSpawned = false;
let textFlashTimer = 0;
let storyIndex = 0;
let warningTimer = 0;
let clearTimer = 0;
let titleStars = [];
let selectHover = -1;

// Initialize title stars
for (let i = 0; i < 100; i++) {
    titleStars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        speed: 0.5 + Math.random() * 2,
        size: Math.random() * 2 + 0.5
    });
}

// ============================================================
// Aircraft Definitions
// ============================================================
const AIRCRAFT = {
    korean_air: {
        name: '대한항공',
        nameEn: 'KOREAN AIR',
        color: '#4A90D9',
        accentColor: '#C0D8F0',
        speed: 5,
        fireRate: 8,
        bulletDamage: 1,
        hp: 5,
        specialName: '태극 미사일 폭풍',
        specialDesc: '화면 전체에 태극 문양 미사일 발사',
        specialColor: '#FF0000',
        description: '균형 잡힌 성능의 플래그십 전투기'
    },
    asiana: {
        name: '아시아나항공',
        nameEn: 'ASIANA',
        color: '#C73E3A',
        accentColor: '#F5C97E',
        speed: 4,
        fireRate: 12,
        bulletDamage: 2,
        hp: 7,
        specialName: '스타얼라이언스 실드',
        specialDesc: '무적 실드 + 주변 적 자동 파괴',
        specialColor: '#FFD700',
        description: '높은 체력과 강력한 화력의 중전투기'
    },
    jeju_air: {
        name: '제주항공',
        nameEn: 'JEJU AIR',
        color: '#FF6B00',
        accentColor: '#FFD700',
        speed: 7,
        fireRate: 5,
        bulletDamage: 1,
        hp: 3,
        specialName: '감귤 폭탄 세례',
        specialDesc: '감귤 폭탄이 화면을 뒤덮음',
        specialColor: '#FFA500',
        description: '빠른 속도와 높은 연사력의 경전투기'
    }
};

// ============================================================
// Story Texts
// ============================================================
const STORY_INTRO_TEXTS = [
    '202X년, 한반도에 긴장이 고조되던 어느 날...',
    '당신의 절친한 친구가 북한에 억류되었다는\n긴급 소식이 전해졌다.',
    '친구는 평양 어딘가에 갇혀 있다.\n지금 가지 않으면 영영 볼 수 없을지도 모른다.',
    '당신은 결심했다.\n직접 가서 친구를 구출하겠다고.',
    '"기다려, 내가 반드시 데리러 간다!"',
    '작전명: Operation Pyongyang\n목표: 평양 돌입, 친구 구출'
];

const STAGE_TEXTS = [
    { name: 'STAGE 1: 휴전선 돌파', desc: '북한 국경을 향해 출격한다' },
    { name: 'STAGE 2: 평양 상공', desc: '평양 하늘에서 적의 주력 부대와 교전' },
    { name: 'STAGE 3: 최종 결전', desc: '친구가 갇힌 기지를 향해 돌격하라!' }
];

const ENDING_TEXTS = [
    '적 기지를 완파하고,\n당신은 마침내 친구를 발견했다!',
    '"...정말 와줬구나!"',
    '친구는 눈물을 글썽이며\n당신에게 달려왔다.',
    '두 사람은 함께 탈출에 성공하고,\n무사히 대한민국으로 귀환했다.',
    '작전 완료.\n당신은 진정한 영웅이다.',
    '- THE END -\n\n감사합니다!'
];

// ============================================================
// Player
// ============================================================
let player = null;

function createPlayer(type) {
    const ac = AIRCRAFT[type];
    return {
        type: type,
        x: canvas.width / 2,
        y: canvas.height - 80,
        width: 40,
        height: 48,
        speed: ac.speed,
        hp: ac.hp,
        maxHp: ac.hp,
        fireRate: ac.fireRate,
        fireTimer: 0,
        bulletDamage: ac.bulletDamage,
        specialUses: 2,
        specialActive: false,
        specialTimer: 0,
        invincible: false,
        invincibleTimer: 0,
        hitFlash: 0
    };
}

// ============================================================
// Game Objects
// ============================================================
let bullets = [];
let enemyBullets = [];
let enemies = [];
let particles = [];
let explosions = [];
let powerUps = [];
let specialEffects = [];

// ============================================================
// Input
// ============================================================
const keys = {};
let mouseX = 0;
let mouseY = 0;
let mouseDown = false;

document.addEventListener('keydown', e => {
    keys[e.key] = true;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
    }

    if (state === GAME_STATE.TITLE && (e.key === 'Enter' || e.key === ' ')) {
        state = GAME_STATE.SELECT;
    } else if (state === GAME_STATE.SELECT) {
        if (e.key === '1') selectAndStart('korean_air');
        else if (e.key === '2') selectAndStart('asiana');
        else if (e.key === '3') selectAndStart('jeju_air');
    } else if (state === GAME_STATE.STORY_INTRO) {
        if (e.key === 'Enter' || e.key === ' ') {
            storyIndex++;
            if (storyIndex >= STORY_INTRO_TEXTS.length) {
                startStage();
            }
        }
    } else if (state === GAME_STATE.PLAYING) {
        if (e.key === 'x' || e.key === 'X') {
            activateSpecial();
        }
        if (e.key === 'p' || e.key === 'P') {
            state = GAME_STATE.PAUSED;
        }
    } else if (state === GAME_STATE.PAUSED) {
        if (e.key === 'p' || e.key === 'P') {
            state = GAME_STATE.PLAYING;
        }
    } else if (state === GAME_STATE.GAME_OVER) {
        if (e.key === 'Enter' || e.key === ' ') {
            resetGame();
        }
    } else if (state === GAME_STATE.ENDING) {
        if (e.key === 'Enter' || e.key === ' ') {
            storyIndex++;
            if (storyIndex >= ENDING_TEXTS.length) {
                resetGame();
            }
        }
    }
});

document.addEventListener('keyup', e => {
    keys[e.key] = false;
});

canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
});

canvas.addEventListener('click', e => {
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const cy = (e.clientY - rect.top) * (canvas.height / rect.height);

    if (state === GAME_STATE.TITLE) {
        state = GAME_STATE.SELECT;
    } else if (state === GAME_STATE.SELECT) {
        const types = ['korean_air', 'asiana', 'jeju_air'];
        for (let i = 0; i < 3; i++) {
            const bx = 40, by = 180 + i * 170, bw = 400, bh = 150;
            if (cx >= bx && cx <= bx + bw && cy >= by && cy <= by + bh) {
                selectAndStart(types[i]);
            }
        }
    } else if (state === GAME_STATE.STORY_INTRO) {
        storyIndex++;
        if (storyIndex >= STORY_INTRO_TEXTS.length) startStage();
    } else if (state === GAME_STATE.GAME_OVER) {
        resetGame();
    } else if (state === GAME_STATE.ENDING) {
        storyIndex++;
        if (storyIndex >= ENDING_TEXTS.length) resetGame();
    }
});

// ============================================================
// Game Logic
// ============================================================
function selectAndStart(type) {
    selectedAircraft = type;
    player = createPlayer(type);
    state = GAME_STATE.STORY_INTRO;
    storyIndex = 0;
    score = 0;
    stage = 1;
}

function startStage() {
    state = GAME_STATE.PLAYING;
    enemies = [];
    enemyBullets = [];
    bullets = [];
    particles = [];
    explosions = [];
    specialEffects = [];
    stageTimer = 0;
    stageEnemiesSpawned = 0;
    bossSpawned = false;
    if (player) {
        player.y = canvas.height - 80;
        player.x = canvas.width / 2;
    }
}

function resetGame() {
    state = GAME_STATE.TITLE;
    player = null;
    selectedAircraft = null;
    score = 0;
    stage = 1;
    enemies = [];
    bullets = [];
    enemyBullets = [];
    particles = [];
    explosions = [];
    specialEffects = [];
    powerUps = [];
}

function activateSpecial() {
    if (!player || player.specialUses <= 0 || player.specialActive) return;
    player.specialUses--;
    player.specialActive = true;
    player.specialTimer = 120; // 2 seconds at 60fps

    const ac = AIRCRAFT[player.type];

    if (player.type === 'korean_air') {
        // 태극 미사일 폭풍 - missiles fly outward in all directions
        for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
            specialEffects.push({
                type: 'taegeuk_missile',
                x: player.x,
                y: player.y,
                vx: Math.cos(angle) * 5,
                vy: Math.sin(angle) * 5,
                damage: 5,
                radius: 8,
                life: 90,
                rotation: angle,
                trail: []
            });
        }
    } else if (player.type === 'asiana') {
        // 스타얼라이언스 실드 - invincible shield + area damage
        player.invincible = true;
        player.invincibleTimer = 180;
        specialEffects.push({
            type: 'alliance_shield',
            life: 180,
            radius: 0,
            maxRadius: 120,
            damage: 3
        });
    } else if (player.type === 'jeju_air') {
        // 감귤 폭탄 세례 - orange bombs rain down
        for (let i = 0; i < 20; i++) {
            specialEffects.push({
                type: 'tangerine_bomb',
                x: Math.random() * canvas.width,
                y: -20 - Math.random() * 200,
                vy: 3 + Math.random() * 3,
                damage: 4,
                radius: 15,
                life: 120,
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.2
            });
        }
    }
}

function spawnEnemy() {
    const types = ['basic', 'zigzag', 'fast', 'heavy'];
    let type = 'basic';

    if (stage === 1) {
        type = Math.random() < 0.7 ? 'basic' : 'zigzag';
    } else if (stage === 2) {
        const r = Math.random();
        if (r < 0.3) type = 'basic';
        else if (r < 0.6) type = 'zigzag';
        else if (r < 0.85) type = 'fast';
        else type = 'heavy';
    } else {
        const r = Math.random();
        if (r < 0.2) type = 'basic';
        else if (r < 0.4) type = 'zigzag';
        else if (r < 0.7) type = 'fast';
        else type = 'heavy';
    }

    const configs = {
        basic: { hp: 2, speed: 1.5, width: 32, height: 32, score: 100, fireRate: 120, color: '#8B7355' },
        zigzag: { hp: 2, speed: 2, width: 28, height: 28, score: 150, fireRate: 90, color: '#6B5B3A', zigzag: true },
        fast: { hp: 1, speed: 3.5, width: 24, height: 24, score: 200, fireRate: 60, color: '#5A4A2A' },
        heavy: { hp: 5, speed: 1, width: 40, height: 40, score: 300, fireRate: 80, color: '#4A3A1A' }
    };

    const cfg = configs[type];
    const enemy = {
        type: type,
        x: 30 + Math.random() * (canvas.width - 60),
        y: -40,
        width: cfg.width,
        height: cfg.height,
        hp: cfg.hp + Math.floor(stage / 2),
        maxHp: cfg.hp + Math.floor(stage / 2),
        speed: cfg.speed + stage * 0.2,
        score: cfg.score * stage,
        fireRate: Math.max(30, cfg.fireRate - stage * 10),
        fireTimer: Math.random() * cfg.fireRate,
        color: cfg.color,
        zigzag: cfg.zigzag || false,
        zigzagTimer: 0,
        phase: Math.random() * Math.PI * 2
    };

    enemies.push(enemy);
    stageEnemiesSpawned++;
}

function spawnBoss() {
    const bossConfigs = [
        { name: '구형 미그-21', hp: 50, width: 80, height: 80, speed: 1, score: 5000, color: '#5C4033' },
        { name: '녹슨 수호이-25', hp: 80, width: 90, height: 90, speed: 1.2, score: 8000, color: '#4A3728' },
        { name: '김씨 전용기', hp: 120, width: 100, height: 100, speed: 0.8, score: 15000, color: '#3A2A1A' }
    ];

    const cfg = bossConfigs[stage - 1];
    enemies.push({
        type: 'boss',
        name: cfg.name,
        x: canvas.width / 2,
        y: -100,
        targetY: 80,
        width: cfg.width,
        height: cfg.height,
        hp: cfg.hp,
        maxHp: cfg.hp,
        speed: cfg.speed,
        score: cfg.score,
        color: cfg.color,
        fireRate: 30,
        fireTimer: 0,
        phase: 0,
        pattern: 0,
        patternTimer: 0,
        entering: true
    });
    bossSpawned = true;
}

function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 20 + Math.random() * 20,
            maxLife: 40,
            color: color,
            size: 1 + Math.random() * 3
        });
    }
}

function spawnExplosion(x, y, size) {
    explosions.push({
        x: x, y: y,
        radius: 0,
        maxRadius: size,
        life: 30,
        maxLife: 30
    });
    spawnParticles(x, y, '#FF6600', 15);
    spawnParticles(x, y, '#FFcc00', 10);
}

// ============================================================
// Update Functions
// ============================================================
function updatePlaying() {
    if (!player) return;
    stageTimer++;

    // Player movement
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) player.x -= player.speed;
    if (keys['ArrowRight'] || keys['d'] || keys['D']) player.x += player.speed;
    if (keys['ArrowUp'] || keys['w'] || keys['W']) player.y -= player.speed;
    if (keys['ArrowDown'] || keys['s'] || keys['S']) player.y += player.speed;

    player.x = Math.max(player.width / 2, Math.min(canvas.width - player.width / 2, player.x));
    player.y = Math.max(player.height / 2, Math.min(canvas.height - player.height / 2, player.y));

    // Player firing
    player.fireTimer++;
    if (player.fireTimer >= player.fireRate) {
        player.fireTimer = 0;
        // Main bullet
        bullets.push({
            x: player.x,
            y: player.y - player.height / 2,
            vx: 0,
            vy: -8,
            damage: player.bulletDamage,
            width: 4,
            height: 12,
            color: AIRCRAFT[player.type].accentColor
        });
        // Spread based on aircraft
        if (player.type === 'jeju_air') {
            bullets.push({
                x: player.x - 10, y: player.y - player.height / 2 + 5,
                vx: -1, vy: -8, damage: player.bulletDamage,
                width: 3, height: 10, color: '#FFD700'
            });
            bullets.push({
                x: player.x + 10, y: player.y - player.height / 2 + 5,
                vx: 1, vy: -8, damage: player.bulletDamage,
                width: 3, height: 10, color: '#FFD700'
            });
        } else if (player.type === 'asiana') {
            bullets.push({
                x: player.x - 15, y: player.y - player.height / 2 + 8,
                vx: 0, vy: -7, damage: player.bulletDamage,
                width: 5, height: 14, color: '#F5C97E'
            });
            bullets.push({
                x: player.x + 15, y: player.y - player.height / 2 + 8,
                vx: 0, vy: -7, damage: player.bulletDamage,
                width: 5, height: 14, color: '#F5C97E'
            });
        }
    }

    // Spawn enemies
    const spawnRate = Math.max(30, 90 - stage * 15);
    if (stageTimer % spawnRate === 0 && stageEnemiesSpawned < stageEnemiesRequired[stage - 1] && !bossSpawned) {
        spawnEnemy();
    }

    // Check if should spawn boss
    if (stageEnemiesSpawned >= stageEnemiesRequired[stage - 1] && !bossSpawned) {
        const nonBoss = enemies.filter(e => e.type !== 'boss');
        if (nonBoss.length === 0) {
            state = GAME_STATE.BOSS_WARNING;
            warningTimer = 120;
        }
    }

    // Update bullets
    bullets = bullets.filter(b => {
        b.x += b.vx;
        b.y += b.vy;
        return b.y > -20 && b.y < canvas.height + 20 && b.x > -20 && b.x < canvas.width + 20;
    });

    // Update enemy bullets
    enemyBullets = enemyBullets.filter(b => {
        b.x += b.vx;
        b.y += b.vy;
        return b.y > -20 && b.y < canvas.height + 20 && b.x > -20 && b.x < canvas.width + 20;
    });

    // Update enemies
    enemies.forEach(enemy => {
        if (enemy.type === 'boss') {
            updateBoss(enemy);
        } else {
            enemy.y += enemy.speed;
            if (enemy.zigzag) {
                enemy.zigzagTimer += 0.05;
                enemy.x += Math.sin(enemy.zigzagTimer + enemy.phase) * 2;
            }
            // Enemy shooting
            enemy.fireTimer++;
            if (enemy.fireTimer >= enemy.fireRate && enemy.y > 0 && enemy.y < canvas.height * 0.6) {
                enemy.fireTimer = 0;
                const dx = player.x - enemy.x;
                const dy = player.y - enemy.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 0) {
                    enemyBullets.push({
                        x: enemy.x,
                        y: enemy.y + enemy.height / 2,
                        vx: (dx / dist) * 3,
                        vy: (dy / dist) * 3,
                        damage: 1,
                        radius: 4,
                        color: '#FF4444'
                    });
                }
            }
        }
    });

    // Remove off-screen enemies
    enemies = enemies.filter(e => e.y < canvas.height + 60 || e.type === 'boss');

    // Bullet-enemy collisions
    bullets.forEach(b => {
        enemies.forEach(enemy => {
            if (checkCollision(b.x - b.width / 2, b.y - b.height / 2, b.width, b.height,
                enemy.x - enemy.width / 2, enemy.y - enemy.height / 2, enemy.width, enemy.height)) {
                enemy.hp -= b.damage;
                b.hit = true;
                spawnParticles(b.x, b.y, '#FFA500', 3);
                if (enemy.hp <= 0) {
                    score += enemy.score;
                    spawnExplosion(enemy.x, enemy.y, enemy.type === 'boss' ? 80 : 30);
                    enemy.dead = true;
                    // Drop power-up chance
                    if (Math.random() < 0.1) {
                        powerUps.push({
                            x: enemy.x, y: enemy.y,
                            type: Math.random() < 0.5 ? 'heal' : 'score',
                            vy: 1.5, size: 12, life: 300
                        });
                    }
                }
            }
        });
    });
    bullets = bullets.filter(b => !b.hit);
    enemies = enemies.filter(e => !e.dead);

    // Boss defeated check
    if (bossSpawned && enemies.filter(e => e.type === 'boss').length === 0) {
        if (stage >= maxStage) {
            state = GAME_STATE.ENDING;
            storyIndex = 0;
        } else {
            state = GAME_STATE.STAGE_CLEAR;
            clearTimer = 180;
        }
    }

    // Enemy bullet-player collisions
    if (!player.invincible) {
        enemyBullets.forEach(b => {
            const dist = Math.sqrt((b.x - player.x) ** 2 + (b.y - player.y) ** 2);
            if (dist < b.radius + 15) {
                player.hp -= b.damage;
                player.hitFlash = 10;
                player.invincible = true;
                player.invincibleTimer = 60;
                b.hit = true;
                spawnParticles(player.x, player.y, AIRCRAFT[player.type].color, 8);
                if (player.hp <= 0) {
                    spawnExplosion(player.x, player.y, 50);
                    state = GAME_STATE.GAME_OVER;
                }
            }
        });
        enemyBullets = enemyBullets.filter(b => !b.hit);

        // Enemy-player collisions
        enemies.forEach(enemy => {
            if (checkCollision(
                player.x - player.width / 2, player.y - player.height / 2, player.width, player.height,
                enemy.x - enemy.width / 2, enemy.y - enemy.height / 2, enemy.width, enemy.height
            )) {
                player.hp -= 2;
                player.hitFlash = 10;
                player.invincible = true;
                player.invincibleTimer = 90;
                spawnParticles(player.x, player.y, '#FF0000', 10);
                if (player.hp <= 0) {
                    spawnExplosion(player.x, player.y, 50);
                    state = GAME_STATE.GAME_OVER;
                }
            }
        });
    }

    // Update invincibility
    if (player.invincible) {
        player.invincibleTimer--;
        if (player.invincibleTimer <= 0) {
            player.invincible = false;
        }
    }
    if (player.hitFlash > 0) player.hitFlash--;

    // Update special effects
    updateSpecialEffects();

    // Update power-ups
    powerUps.forEach(p => {
        p.y += p.vy;
        p.life--;
        const dist = Math.sqrt((p.x - player.x) ** 2 + (p.y - player.y) ** 2);
        if (dist < 25) {
            if (p.type === 'heal') {
                player.hp = Math.min(player.maxHp, player.hp + 1);
            } else {
                score += 500;
            }
            p.collected = true;
            spawnParticles(p.x, p.y, p.type === 'heal' ? '#00FF00' : '#FFD700', 8);
        }
    });
    powerUps = powerUps.filter(p => !p.collected && p.life > 0 && p.y < canvas.height + 20);

    // Update particles
    particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.98;
        p.vy *= 0.98;
        p.life--;
    });
    particles = particles.filter(p => p.life > 0);

    // Update explosions
    explosions.forEach(e => {
        e.life--;
        e.radius = e.maxRadius * (1 - e.life / e.maxLife);
    });
    explosions = explosions.filter(e => e.life > 0);

    // Special active timer
    if (player.specialActive) {
        player.specialTimer--;
        if (player.specialTimer <= 0) {
            player.specialActive = false;
        }
    }
}

function updateBoss(boss) {
    if (boss.entering) {
        boss.y += 1;
        if (boss.y >= boss.targetY) {
            boss.entering = false;
        }
        return;
    }

    boss.phase += 0.02;
    boss.x = canvas.width / 2 + Math.sin(boss.phase) * (canvas.width / 3);

    boss.patternTimer++;
    if (boss.patternTimer > 180) {
        boss.pattern = (boss.pattern + 1) % 3;
        boss.patternTimer = 0;
    }

    boss.fireTimer++;
    if (boss.pattern === 0 && boss.fireTimer >= 20) {
        // Spread shot
        boss.fireTimer = 0;
        for (let i = -2; i <= 2; i++) {
            const angle = Math.PI / 2 + i * 0.3;
            enemyBullets.push({
                x: boss.x, y: boss.y + boss.height / 2,
                vx: Math.cos(angle) * 3, vy: Math.sin(angle) * 3,
                damage: 1, radius: 5, color: '#FF6666'
            });
        }
    } else if (boss.pattern === 1 && boss.fireTimer >= 5) {
        // Rapid fire
        boss.fireTimer = 0;
        if (player) {
            const dx = player.x - boss.x;
            const dy = player.y - boss.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            enemyBullets.push({
                x: boss.x, y: boss.y + boss.height / 2,
                vx: (dx / dist) * 4, vy: (dy / dist) * 4,
                damage: 1, radius: 4, color: '#FF4444'
            });
        }
    } else if (boss.pattern === 2 && boss.fireTimer >= 30) {
        // Circle burst
        boss.fireTimer = 0;
        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 / 12) * i + boss.phase;
            enemyBullets.push({
                x: boss.x, y: boss.y,
                vx: Math.cos(angle) * 2.5, vy: Math.sin(angle) * 2.5,
                damage: 1, radius: 5, color: '#FF8888'
            });
        }
    }
}

function updateSpecialEffects() {
    specialEffects.forEach(ef => {
        ef.life--;

        if (ef.type === 'taegeuk_missile') {
            ef.x += ef.vx;
            ef.y += ef.vy;
            ef.trail.push({ x: ef.x, y: ef.y, life: 15 });
            ef.trail = ef.trail.filter(t => { t.life--; return t.life > 0; });
            ef.rotation += 0.1;

            enemies.forEach(enemy => {
                const dist = Math.sqrt((ef.x - enemy.x) ** 2 + (ef.y - enemy.y) ** 2);
                if (dist < ef.radius + enemy.width / 2) {
                    enemy.hp -= ef.damage;
                    spawnParticles(ef.x, ef.y, '#FF0000', 5);
                    if (enemy.hp <= 0) {
                        score += enemy.score;
                        spawnExplosion(enemy.x, enemy.y, enemy.type === 'boss' ? 80 : 30);
                        enemy.dead = true;
                    }
                }
            });
        } else if (ef.type === 'alliance_shield') {
            ef.radius = Math.min(ef.maxRadius, ef.radius + 3);
            if (player) {
                enemies.forEach(enemy => {
                    const dist = Math.sqrt((player.x - enemy.x) ** 2 + (player.y - enemy.y) ** 2);
                    if (dist < ef.radius) {
                        enemy.hp -= 0.5;
                        if (enemy.hp <= 0) {
                            score += enemy.score;
                            spawnExplosion(enemy.x, enemy.y, enemy.type === 'boss' ? 80 : 30);
                            enemy.dead = true;
                        }
                    }
                });
                // Destroy nearby enemy bullets
                enemyBullets = enemyBullets.filter(b => {
                    const dist = Math.sqrt((player.x - b.x) ** 2 + (player.y - b.y) ** 2);
                    if (dist < ef.radius) {
                        spawnParticles(b.x, b.y, '#FFD700', 3);
                        return false;
                    }
                    return true;
                });
            }
        } else if (ef.type === 'tangerine_bomb') {
            ef.y += ef.vy;
            ef.rotation += ef.rotSpeed;

            enemies.forEach(enemy => {
                const dist = Math.sqrt((ef.x - enemy.x) ** 2 + (ef.y - enemy.y) ** 2);
                if (dist < ef.radius + enemy.width / 2) {
                    enemy.hp -= ef.damage;
                    spawnParticles(ef.x, ef.y, '#FFA500', 5);
                    ef.life = 0;
                    if (enemy.hp <= 0) {
                        score += enemy.score;
                        spawnExplosion(enemy.x, enemy.y, enemy.type === 'boss' ? 80 : 30);
                        enemy.dead = true;
                    }
                }
            });
        }
    });

    specialEffects = specialEffects.filter(ef => ef.life > 0);
    enemies = enemies.filter(e => !e.dead);
}

function checkCollision(x1, y1, w1, h1, x2, y2, w2, h2) {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

// ============================================================
// Drawing Functions
// ============================================================
function drawStars() {
    titleStars.forEach(star => {
        star.y += star.speed;
        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + star.size / 3})`;
        ctx.fillRect(star.x, star.y, star.size, star.size);
    });
}

function drawTitle() {
    ctx.fillStyle = '#000011';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars();

    textFlashTimer += 0.03;

    // Title
    ctx.save();
    ctx.shadowColor = '#4A90D9';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 36px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OPERATION', canvas.width / 2, 200);
    ctx.font = 'bold 48px "Segoe UI", sans-serif';
    ctx.fillStyle = '#FF6B00';
    ctx.shadowColor = '#FF6B00';
    ctx.fillText('PYONGYANG', canvas.width / 2, 260);
    ctx.restore();

    ctx.fillStyle = '#AAB';
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('친구를 구출하라!', canvas.width / 2, 300);

    // Draw a small aircraft preview
    drawMiniAircraft(canvas.width / 2, 400, 'korean_air', 1.5);

    // Blink text
    const alpha = 0.5 + Math.sin(textFlashTimer * 3) * 0.5;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO START', canvas.width / 2, 550);

    ctx.fillStyle = '#667';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText('A Galaga-style Shooting Game', canvas.width / 2, 650);
}

function drawSelect() {
    ctx.fillStyle = '#000011';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars();

    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 28px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('기체를 선택하세요', canvas.width / 2, 60);

    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillStyle = '#889';
    ctx.fillText('숫자 키(1, 2, 3) 또는 클릭으로 선택', canvas.width / 2, 90);

    const types = ['korean_air', 'asiana', 'jeju_air'];
    types.forEach((type, i) => {
        const ac = AIRCRAFT[type];
        const bx = 40, by = 180 + i * 170, bw = 400, bh = 150;

        // Card background
        const isHover = mouseX >= bx && mouseX <= bx + bw && mouseY >= by && mouseY <= by + bh;
        ctx.fillStyle = isHover ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = isHover ? ac.color : 'rgba(255,255,255,0.1)';
        ctx.lineWidth = isHover ? 2 : 1;
        roundRect(ctx, bx, by, bw, bh, 10);
        ctx.fill();
        ctx.stroke();

        // Number
        ctx.fillStyle = ac.color;
        ctx.font = 'bold 20px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`[${i + 1}]`, bx + 15, by + 30);

        // Aircraft name
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 22px "Segoe UI", sans-serif';
        ctx.fillText(ac.name, bx + 75, by + 32);

        // Description
        ctx.fillStyle = '#AAB';
        ctx.font = '13px "Segoe UI", sans-serif';
        ctx.fillText(ac.description, bx + 75, by + 55);

        // Stats
        ctx.fillStyle = '#889';
        ctx.font = '12px "Segoe UI", sans-serif';
        ctx.fillText(`속도: ${'★'.repeat(Math.round(ac.speed / 2))}${'☆'.repeat(4 - Math.round(ac.speed / 2))}`, bx + 75, by + 80);
        ctx.fillText(`화력: ${'★'.repeat(ac.bulletDamage)}${'☆'.repeat(3 - ac.bulletDamage)}`, bx + 75, by + 98);
        ctx.fillText(`체력: ${'★'.repeat(Math.round(ac.hp / 2))}${'☆'.repeat(4 - Math.round(ac.hp / 2))}`, bx + 250, by + 80);

        // Special ability
        ctx.fillStyle = ac.specialColor || '#FFD700';
        ctx.font = 'bold 12px "Segoe UI", sans-serif';
        ctx.fillText(`필살기: ${ac.specialName}`, bx + 75, by + 122);
        ctx.fillStyle = '#778';
        ctx.font = '11px "Segoe UI", sans-serif';
        ctx.fillText(ac.specialDesc, bx + 75, by + 140);

        // Mini aircraft
        drawMiniAircraft(bx + 38, by + 75, type, 1.2);
    });
}

function drawStoryIntro() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars();

    ctx.fillStyle = '#FFF';
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';

    const text = STORY_INTRO_TEXTS[storyIndex];
    const lines = text.split('\n');
    lines.forEach((line, i) => {
        ctx.fillText(line, canvas.width / 2, canvas.height / 2 - 20 + i * 30);
    });

    textFlashTimer += 0.03;
    const alpha = 0.3 + Math.sin(textFlashTimer * 3) * 0.3;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText('ENTER / CLICK', canvas.width / 2, canvas.height - 60);

    ctx.fillStyle = '#556';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText(`${storyIndex + 1} / ${STORY_INTRO_TEXTS.length}`, canvas.width / 2, canvas.height - 30);
}

function drawBossWarning() {
    ctx.fillStyle = '#000011';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars();

    warningTimer--;
    const flash = Math.sin(warningTimer * 0.2) > 0;
    if (flash) {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.15)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.fillStyle = '#FF0000';
    ctx.font = 'bold 40px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WARNING!', canvas.width / 2, canvas.height / 2 - 30);

    ctx.fillStyle = '#FFF';
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.fillText('보스 출현!', canvas.width / 2, canvas.height / 2 + 20);

    if (warningTimer <= 0) {
        state = GAME_STATE.PLAYING;
        spawnBoss();
    }
}

function drawStageClear() {
    ctx.fillStyle = '#000011';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars();

    clearTimer--;

    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 36px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STAGE CLEAR!', canvas.width / 2, canvas.height / 2 - 20);

    ctx.fillStyle = '#FFF';
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.fillText(`SCORE: ${score}`, canvas.width / 2, canvas.height / 2 + 30);

    if (clearTimer <= 0) {
        stage++;
        startStage();
    }
}

function drawPlaying() {
    // Background
    ctx.fillStyle = '#000011';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars();

    // Draw special effects (behind everything)
    drawSpecialEffects();

    // Draw power-ups
    powerUps.forEach(p => {
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.type === 'heal') {
            ctx.fillStyle = '#00FF00';
            ctx.font = '16px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('+', 0, 5);
        } else {
            ctx.fillStyle = '#FFD700';
            ctx.font = '16px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('$', 0, 5);
        }
        ctx.restore();
    });

    // Draw bullets
    bullets.forEach(b => {
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 6;
        ctx.fillRect(b.x - b.width / 2, b.y - b.height / 2, b.width, b.height);
        ctx.shadowBlur = 0;
    });

    // Draw enemy bullets
    enemyBullets.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
    });

    // Draw enemies
    enemies.forEach(enemy => {
        if (enemy.type === 'boss') {
            drawBoss(enemy);
        } else {
            drawEnemy(enemy);
        }
    });

    // Draw player
    if (player && state === GAME_STATE.PLAYING) {
        if (player.invincible && Math.floor(Date.now() / 50) % 2 === 0) {
            // Blink when invincible
        } else {
            drawPlayerAircraft();
        }
    }

    // Draw particles
    particles.forEach(p => {
        const alpha = p.life / p.maxLife;
        ctx.fillStyle = p.color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    });

    // Draw explosions
    explosions.forEach(e => {
        const alpha = e.life / e.maxLife;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 150, 0, ${alpha * 0.5})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 100, ${alpha * 0.7})`;
        ctx.fill();
    });

    // HUD
    drawHUD();
}

function drawPlayerAircraft() {
    if (!player) return;
    const ac = AIRCRAFT[player.type];

    ctx.save();
    ctx.translate(player.x, player.y);

    if (player.hitFlash > 0) {
        ctx.shadowColor = '#FFF';
        ctx.shadowBlur = 15;
    }

    // Engine flame
    const flameH = 8 + Math.random() * 6;
    ctx.fillStyle = '#FF6600';
    ctx.beginPath();
    ctx.moveTo(-8, player.height / 2 - 5);
    ctx.lineTo(0, player.height / 2 + flameH);
    ctx.lineTo(8, player.height / 2 - 5);
    ctx.fill();
    ctx.fillStyle = '#FFCC00';
    ctx.beginPath();
    ctx.moveTo(-4, player.height / 2 - 5);
    ctx.lineTo(0, player.height / 2 + flameH * 0.6);
    ctx.lineTo(4, player.height / 2 - 5);
    ctx.fill();

    // Body
    ctx.fillStyle = ac.color;
    ctx.beginPath();
    ctx.moveTo(0, -player.height / 2);
    ctx.lineTo(-player.width / 2, player.height / 2 - 8);
    ctx.lineTo(-player.width / 2 + 8, player.height / 2);
    ctx.lineTo(player.width / 2 - 8, player.height / 2);
    ctx.lineTo(player.width / 2, player.height / 2 - 8);
    ctx.closePath();
    ctx.fill();

    // Wings
    ctx.fillStyle = ac.accentColor;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-player.width / 2 - 5, 12);
    ctx.lineTo(-player.width / 2 + 5, 15);
    ctx.lineTo(-3, 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(player.width / 2 + 5, 12);
    ctx.lineTo(player.width / 2 - 5, 15);
    ctx.lineTo(3, 8);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = '#AAE';
    ctx.beginPath();
    ctx.ellipse(0, -8, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Airline marking
    if (player.type === 'korean_air') {
        // Taegeuk-like circle
        ctx.fillStyle = '#C73E3A';
        ctx.beginPath();
        ctx.arc(0, 5, 4, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#1E4D8C';
        ctx.beginPath();
        ctx.arc(0, 5, 4, Math.PI, Math.PI * 2);
        ctx.fill();
    } else if (player.type === 'asiana') {
        // Star mark
        ctx.fillStyle = '#FFD700';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', 0, 10);
    } else if (player.type === 'jeju_air') {
        // Orange circle
        ctx.fillStyle = '#FF6B00';
        ctx.beginPath();
        ctx.arc(0, 5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(0, 5, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

function drawEnemy(enemy) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    // Rusty body
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.moveTo(0, -enemy.height / 2);
    ctx.lineTo(enemy.width / 2, enemy.height / 2 - 5);
    ctx.lineTo(enemy.width / 2 - 5, enemy.height / 2);
    ctx.lineTo(-enemy.width / 2 + 5, enemy.height / 2);
    ctx.lineTo(-enemy.width / 2, enemy.height / 2 - 5);
    ctx.closePath();
    ctx.fill();

    // Rusty wings
    ctx.fillStyle = '#7A6A4A';
    ctx.beginPath();
    ctx.moveTo(-5, -3);
    ctx.lineTo(-enemy.width / 2 - 8, 5);
    ctx.lineTo(-enemy.width / 2, 8);
    ctx.lineTo(-3, 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, -3);
    ctx.lineTo(enemy.width / 2 + 8, 5);
    ctx.lineTo(enemy.width / 2, 8);
    ctx.lineTo(3, 4);
    ctx.closePath();
    ctx.fill();

    // Red star marking
    ctx.fillStyle = '#CC0000';
    ctx.font = `${enemy.width * 0.3}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('★', 0, 5);

    // Rust spots
    ctx.fillStyle = 'rgba(139, 90, 43, 0.5)';
    ctx.beginPath();
    ctx.arc(-5, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7, 2, 2, 0, Math.PI * 2);
    ctx.fill();

    // HP bar for heavy/boss enemies
    if (enemy.maxHp > 3) {
        const barW = enemy.width;
        const barH = 3;
        ctx.fillStyle = '#333';
        ctx.fillRect(-barW / 2, -enemy.height / 2 - 8, barW, barH);
        ctx.fillStyle = '#FF4444';
        ctx.fillRect(-barW / 2, -enemy.height / 2 - 8, barW * (enemy.hp / enemy.maxHp), barH);
    }

    ctx.restore();
}

function drawBoss(boss) {
    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Large rusty body
    const w = boss.width;
    const h = boss.height;

    // Main body
    ctx.fillStyle = boss.color;
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(w / 2 - 10, -h / 4);
    ctx.lineTo(w / 2, h / 4);
    ctx.lineTo(w / 2 - 15, h / 2);
    ctx.lineTo(-w / 2 + 15, h / 2);
    ctx.lineTo(-w / 2, h / 4);
    ctx.lineTo(-w / 2 + 10, -h / 4);
    ctx.closePath();
    ctx.fill();

    // Wings
    ctx.fillStyle = '#5A4A3A';
    ctx.beginPath();
    ctx.moveTo(-w / 4, -5);
    ctx.lineTo(-w / 2 - 20, 10);
    ctx.lineTo(-w / 2 - 10, 18);
    ctx.lineTo(-w / 4 + 5, 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w / 4, -5);
    ctx.lineTo(w / 2 + 20, 10);
    ctx.lineTo(w / 2 + 10, 18);
    ctx.lineTo(w / 4 - 5, 10);
    ctx.closePath();
    ctx.fill();

    // Big red star
    ctx.fillStyle = '#CC0000';
    ctx.font = `${w * 0.35}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('★', 0, 10);

    // Rust patches
    for (let i = 0; i < 5; i++) {
        ctx.fillStyle = `rgba(139, 90, 43, ${0.3 + Math.random() * 0.2})`;
        ctx.beginPath();
        ctx.arc(
            (Math.random() - 0.5) * w * 0.6,
            (Math.random() - 0.5) * h * 0.5,
            3 + Math.random() * 4,
            0, Math.PI * 2
        );
        ctx.fill();
    }

    // HP bar
    const barW = w + 20;
    const barH = 6;
    ctx.fillStyle = '#333';
    ctx.fillRect(-barW / 2, -h / 2 - 15, barW, barH);
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(-barW / 2, -h / 2 - 15, barW * (boss.hp / boss.maxHp), barH);
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    ctx.strokeRect(-barW / 2, -h / 2 - 15, barW, barH);

    // Boss name
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.fillText(boss.name, 0, -h / 2 - 20);

    ctx.restore();
}

function drawSpecialEffects() {
    specialEffects.forEach(ef => {
        if (ef.type === 'taegeuk_missile') {
            // Trail
            ef.trail.forEach(t => {
                const alpha = t.life / 15;
                ctx.fillStyle = `rgba(255, 0, 0, ${alpha * 0.5})`;
                ctx.beginPath();
                ctx.arc(t.x, t.y, 3, 0, Math.PI * 2);
                ctx.fill();
            });
            // Missile
            ctx.save();
            ctx.translate(ef.x, ef.y);
            ctx.rotate(ef.rotation);
            // Taegeuk pattern
            ctx.fillStyle = '#C73E3A';
            ctx.beginPath();
            ctx.arc(0, 0, ef.radius, 0, Math.PI);
            ctx.fill();
            ctx.fillStyle = '#1E4D8C';
            ctx.beginPath();
            ctx.arc(0, 0, ef.radius, Math.PI, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (ef.type === 'alliance_shield' && player) {
            const alpha = ef.life / 180;
            ctx.beginPath();
            ctx.arc(player.x, player.y, ef.radius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = `rgba(255, 215, 0, ${alpha * 0.1})`;
            ctx.fill();
            // Star sparkles around shield
            for (let i = 0; i < 5; i++) {
                const angle = (Date.now() / 500 + i * Math.PI * 2 / 5) % (Math.PI * 2);
                const sx = player.x + Math.cos(angle) * ef.radius;
                const sy = player.y + Math.sin(angle) * ef.radius;
                ctx.fillStyle = `rgba(255, 255, 200, ${alpha})`;
                ctx.font = '10px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('✦', sx, sy);
            }
        } else if (ef.type === 'tangerine_bomb') {
            ctx.save();
            ctx.translate(ef.x, ef.y);
            ctx.rotate(ef.rotation);
            // Orange / tangerine
            ctx.fillStyle = '#FFA500';
            ctx.beginPath();
            ctx.arc(0, 0, ef.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FF8C00';
            ctx.beginPath();
            ctx.arc(0, 0, ef.radius * 0.7, 0, Math.PI * 2);
            ctx.fill();
            // Leaf
            ctx.fillStyle = '#228B22';
            ctx.beginPath();
            ctx.ellipse(0, -ef.radius + 2, 3, 6, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    });
}

function drawHUD() {
    if (!player) return;
    const ac = AIRCRAFT[player.type];

    // Top bar background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, canvas.width, 50);

    // Stage info
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`STAGE ${stage}`, 10, 20);

    // Score
    ctx.fillStyle = '#FFF';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE: ${score.toLocaleString()}`, canvas.width - 10, 20);

    // HP bar
    ctx.fillStyle = '#333';
    ctx.fillRect(10, 30, 120, 10);
    const hpRatio = player.hp / player.maxHp;
    ctx.fillStyle = hpRatio > 0.5 ? '#00CC44' : hpRatio > 0.25 ? '#FFAA00' : '#FF2222';
    ctx.fillRect(10, 30, 120 * hpRatio, 10);
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 30, 120, 10);
    ctx.fillStyle = '#FFF';
    ctx.font = '9px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`HP ${player.hp}/${player.maxHp}`, 14, 39);

    // Special uses
    ctx.fillStyle = ac.specialColor || '#FFD700';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    const specialText = `[X] ${ac.specialName}: ${player.specialUses}`;
    ctx.fillText(specialText, canvas.width - 10, 42);

    // Aircraft name
    ctx.fillStyle = ac.color;
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(ac.name, 140, 39);
}

function drawGameOver() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#FF0000';
    ctx.font = 'bold 48px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 40);

    ctx.fillStyle = '#FFF';
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.fillText(`SCORE: ${score.toLocaleString()}`, canvas.width / 2, canvas.height / 2 + 20);

    ctx.fillStyle = '#AAA';
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.fillText('친구를 구하지 못했다...', canvas.width / 2, canvas.height / 2 + 60);

    textFlashTimer += 0.03;
    const alpha = 0.3 + Math.sin(textFlashTimer * 3) * 0.3;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.font = '15px "Segoe UI", sans-serif';
    ctx.fillText('PRESS ENTER TO RETRY', canvas.width / 2, canvas.height / 2 + 120);
}

function drawEnding() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars();

    const text = ENDING_TEXTS[storyIndex];
    const lines = text.split('\n');

    ctx.fillStyle = '#FFD700';
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    lines.forEach((line, i) => {
        ctx.fillText(line, canvas.width / 2, canvas.height / 2 - 20 + i * 35);
    });

    ctx.fillStyle = '#FFF';
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.fillText(`FINAL SCORE: ${score.toLocaleString()}`, canvas.width / 2, canvas.height / 2 + 100);

    textFlashTimer += 0.03;
    const alpha = 0.3 + Math.sin(textFlashTimer * 3) * 0.3;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText('ENTER / CLICK', canvas.width / 2, canvas.height - 40);
}

function drawPaused() {
    drawPlaying();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 36px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.fillText('P를 눌러 계속하기', canvas.width / 2, canvas.height / 2 + 40);
}

function drawMiniAircraft(x, y, type, scale) {
    const ac = AIRCRAFT[type];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Body
    ctx.fillStyle = ac.color;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-15, 12);
    ctx.lineTo(-11, 18);
    ctx.lineTo(11, 18);
    ctx.lineTo(15, 12);
    ctx.closePath();
    ctx.fill();

    // Wings
    ctx.fillStyle = ac.accentColor;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-20, 8);
    ctx.lineTo(-15, 12);
    ctx.lineTo(-3, 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(20, 8);
    ctx.lineTo(15, 12);
    ctx.lineTo(3, 6);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = '#AAE';
    ctx.beginPath();
    ctx.ellipse(0, -4, 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// ============================================================
// Utility
// ============================================================
function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

// ============================================================
// Main Loop
// ============================================================
function gameLoop() {
    switch (state) {
        case GAME_STATE.TITLE:
            drawTitle();
            break;
        case GAME_STATE.SELECT:
            drawSelect();
            break;
        case GAME_STATE.STORY_INTRO:
            drawStoryIntro();
            break;
        case GAME_STATE.BOSS_WARNING:
            drawBossWarning();
            break;
        case GAME_STATE.PLAYING:
            updatePlaying();
            drawPlaying();
            break;
        case GAME_STATE.STAGE_CLEAR:
            drawStageClear();
            break;
        case GAME_STATE.GAME_OVER:
            drawGameOver();
            break;
        case GAME_STATE.ENDING:
            drawEnding();
            break;
        case GAME_STATE.PAUSED:
            drawPaused();
            break;
    }

    requestAnimationFrame(gameLoop);
}

gameLoop();
