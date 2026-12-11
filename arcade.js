/* Arcade: four small canvas games, kept as an optional break from the portfolio.
   Sound is off by default; the toggle in the arcade section turns it on. */

class SoundSynth {
  constructor() {
    this.enabled = false; // sound is off until the visitor turns it on
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
  }

  playTone(freq, type = 'square', duration = 0.08, gainVal = 0.08) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      // Audio not permitted yet or failed
    }
  }

  click() {
    this.playTone(480, 'square', 0.05, 0.04);
  }

  coin() {
    this.playTone(987.77, 'sine', 0.08, 0.08);
    setTimeout(() => this.playTone(1318.51, 'sine', 0.18, 0.08), 80);
  }

  hit() {
    this.playTone(110, 'sawtooth', 0.18, 0.12);
  }

  laser() {
    // Pitch-shifted descending space cannon
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, this.ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.12);
    } catch(e) {}
  }

  odysseyHorn() {
    // Cinematic ominous brass/synthesizer drone chord (Pitch tone of The Odyssey)
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      [65.41, 98.00, 130.81, 196.00].forEach((f) => { // C2 / G2 cinematic pitch
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 1.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 1.2);
      });
    } catch(e) {}
  }

  powerup() {
    const freqs = [330, 392, 659, 523, 587, 784];
    freqs.forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'square', 0.06, 0.05), i * 40);
    });
  }
}

const synth = new SoundSynth();
class OdysseyArcadeManager {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.overlay = document.getElementById('gameOverlay');
    this.startBtn = document.getElementById('startGameBtn');
    this.titleEl = document.getElementById('gameTitle');
    this.descEl = document.getElementById('gameDesc');
    this.instructionsEl = document.getElementById('gameInstructions');
    this.marqueeEl = document.getElementById('marqueeText');

    this.scoreHud = document.getElementById('hudScore');
    this.livesHud = document.getElementById('hudLives');
    this.highScoreDisplay = document.getElementById('highScoreVal');
    this.lastScoreDisplay = document.getElementById('lastScoreVal');

    this.currentGame = 'dodge'; // 'dodge' | 'cyclops' | 'tapestry'
    this.score = 0;
    this.lives = 3;
    this.gameRunning = false;
    this.animId = null;

    // Game 1 & 2: Ship / Player state
    this.player = {
      x: 275,
      y: 330,
      width: 48,
      height: 22,
      speed: 7,
      movingLeft: false,
      movingRight: false
    };

    // Shared Entities
    this.items = [];
    this.lasers = [];
    this.enemies = [];
    this.particles = [];
    this.spawnTimer = 0;

    // Game 3: Odysseus' Great Bow (12 Axes Challenge)
    this.bowGame = {
      bowY: 190,
      bowAngle: 0,
      reticleY: 190,
      reticleSpeed: 4.5,
      reticleDir: 1,
      arrow: null,
      axes: [],
      passedCount: 0,
      shotsLeft: 5,
      wind: 0
    };

    // Game 4: Ithaca Tapestry Matrix State
    this.tapestry = {
      sequence: [],
      playerSequence: [],
      level: 1,
      animating: false,
      grid: [
        { id: 0, x: 170, y: 80, size: 70, color: '#ffffff', label: 'ITHACA', active: false },
        { id: 1, x: 260, y: 80, size: 70, color: '#e4e4e7', label: 'AEAEA', active: false },
        { id: 2, x: 350, y: 80, size: 70, color: '#a1a1aa', label: 'TROY', active: false },
        { id: 3, x: 170, y: 170, size: 70, color: '#ffffff', label: 'OGYGIA', active: false },
        { id: 4, x: 260, y: 170, size: 70, color: '#888888', label: 'CYCLOPS', active: false },
        { id: 5, x: 350, y: 170, size: 70, color: '#cccccc', label: 'SIRENS', active: false }
      ]
    };

    this.loadHighScores();
    this.bindEvents();
    this.setGameMode('dodge');
  }

  loadHighScores() {
    const key = `odyssey_high_${this.currentGame}`;
    this.highScore = parseInt(localStorage.getItem(key) || '0', 10);
    if (this.highScoreDisplay) this.highScoreDisplay.textContent = this.highScore;
  }

  setGameMode(mode) {
    this.currentGame = mode;
    this.gameRunning = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.loadHighScores();

    // Update Tab Buttons
    document.querySelectorAll('.arcade-tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-game') === mode);
    });

    if (mode === 'dodge') {
      this.titleEl.textContent = 'NEURAL ODYSSEY';
      this.descEl.innerHTML = 'Guide Odysseus\' Star-Vessel past Scylla & Charybdis! Collect <span class="green-text">Golden Ambrosia Chunks (+10 pts)</span> and dodge <span class="red-text">Siren Glitches</span>.';
      this.instructionsEl.innerHTML = '<span>[ &larr; / A ] Port</span> &bull; <span>[ &rarr; / D ] Starboard</span> &bull; <span>[ Touch / Mouse ] Steer</span>';
      this.marqueeEl.innerHTML = '<i class="fa-solid fa-anchor"></i> VOYAGE I: NEURAL ODYSSEY &bull; DODGE THE SIRENS &bull; SAFE PASSAGE TO ITHACA';
      this.startBtn.innerHTML = '<i class="fa-solid fa-play"></i> LAUNCH VOYAGE';
    } else if (mode === 'cyclops') {
      this.titleEl.textContent = 'CYCLOPS DEFENSE';
      this.descEl.innerHTML = 'Deep Space Polyphemus & Cyclops Drones are targeting your fleet! Use [SPACE] or Button [A] to fire <span class="green-text">Disruptor Cannons</span> before they breach your hull.';
      this.instructionsEl.innerHTML = '<span>[ &larr; / &rarr; ] Move Ship</span> &bull; <span>[ SPACE / A Button ] Fire Cannon</span>';
      this.marqueeEl.innerHTML = '<i class="fa-solid fa-eye"></i> VOYAGE II: CYCLOPS DEFENSE &bull; QUANTUM DISRUPTORS READY &bull; REPEL SPACE GIANTS';
      this.startBtn.innerHTML = '<i class="fa-solid fa-crosshairs"></i> COMMENCE BATTLE';
    } else if (mode === 'bow') {
      this.titleEl.textContent = 'ODYSSEUS\' GREAT BOW';
      this.descEl.innerHTML = 'String the great bow of King Odysseus! Time your release when the oscillating reticle aligns with the 12 bronze axes. Thread the arrow clean through all ring sockets!';
      this.instructionsEl.innerHTML = '<span>[ SPACE / A Button / Click ] Release Arrow when Aligned</span> &bull; <span>[ 5 Quiver Arrows ]</span>';
      this.marqueeEl.innerHTML = '<i class="fa-solid fa-crosshairs"></i> VOYAGE III: THE 12 AXE HEADS &bull; ONLY ODYSSEUS CAN STRING THE SACRED BOW';
      this.startBtn.innerHTML = '<i class="fa-solid fa-bullseye"></i> STRING THE BOW';
    } else if (mode === 'tapestry') {
      this.titleEl.textContent = 'ITHACA TAPESTRY MATRIX';
      this.descEl.innerHTML = 'Decode Penelope\'s warp pattern! Watch the celestial navigation glyphs light up in sequence, then click or press the nodes in the exact Odyssey memory order.';
      this.instructionsEl.innerHTML = '<span>[ Click / Tap Glyphs ] Follow Celestial Star Sequence</span>';
      this.marqueeEl.innerHTML = '<i class="fa-solid fa-puzzle-piece"></i> VOYAGE IV: ITHACA MATRIX &bull; PENELOPE\'S TAPESTRY &bull; RECALL STAR COORDINATES';
      this.startBtn.innerHTML = '<i class="fa-solid fa-brain"></i> BEGIN RECONSTRUCTION';
    }

    this.overlay.style.display = 'flex';
    this.renderIdlePreview();
  }

  bindEvents() {
    // Mode Switcher Tabs
    document.querySelectorAll('.arcade-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        synth.click();
        const mode = btn.getAttribute('data-game');
        this.setGameMode(mode);
      });
    });

    if (this.startBtn) {
      this.startBtn.addEventListener('click', () => {
        synth.odysseyHorn();
        this.startGame();
      });
    }

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      // Only steer the game while it is running and the visitor is not typing in a form.
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
      if (!this.gameRunning || typing) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.player.movingLeft = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        this.player.movingRight = true;
      }
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (this.currentGame === 'cyclops' && this.gameRunning) {
          this.fireLaser();
        } else if (this.currentGame === 'bow' && this.gameRunning) {
          this.releaseBowArrow();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.player.movingLeft = false;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.player.movingRight = false;
      }
    });

    // Cabinet buttons
    const btnLeft = document.getElementById('btnLeft');
    const btnRight = document.getElementById('btnRight');
    if (btnLeft && btnRight) {
      const startL = (e) => { e.preventDefault(); this.player.movingLeft = true; synth.click(); };
      const stopL = (e) => { e.preventDefault(); this.player.movingLeft = false; };
      btnLeft.addEventListener('mousedown', startL);
      btnLeft.addEventListener('mouseup', stopL);
      btnLeft.addEventListener('touchstart', startL);
      btnLeft.addEventListener('touchend', stopL);

      const startR = (e) => { e.preventDefault(); this.player.movingRight = true; synth.click(); };
      const stopR = (e) => { e.preventDefault(); this.player.movingRight = false; };
      btnRight.addEventListener('mousedown', startR);
      btnRight.addEventListener('mouseup', stopR);
      btnRight.addEventListener('touchstart', startR);
      btnRight.addEventListener('touchend', stopR);
    }

    const actionA = document.getElementById('btnActionA');
    if (actionA) {
      actionA.addEventListener('click', () => {
        if (this.currentGame === 'cyclops' && this.gameRunning) {
          this.fireLaser();
        } else if (this.currentGame === 'bow' && this.gameRunning) {
          this.releaseBowArrow();
        } else if (!this.gameRunning) {
          this.startGame();
        }
      });
    }

    const actionB = document.getElementById('btnActionB');
    if (actionB) {
      actionB.addEventListener('click', () => {
        if (!this.gameRunning) this.startGame();
      });
    }

    // Tapestry canvas click handler / Bow release
    this.canvas.addEventListener('click', (e) => {
      if (!this.gameRunning) return;
      if (this.currentGame === 'bow') {
        this.releaseBowArrow();
        return;
      }
      if (this.currentGame !== 'tapestry' || this.tapestry.animating) return;
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const clickX = (e.clientX - rect.left) * scaleX;
      const clickY = (e.clientY - rect.top) * scaleY;

      this.tapestry.grid.forEach((node) => {
        if (
          clickX >= node.x && clickX <= node.x + node.size &&
          clickY >= node.y && clickY <= node.y + node.size
        ) {
          this.handleTapestryInput(node.id);
        }
      });
    });
  }

  fireLaser() {
    synth.laser();
    this.lasers.push({
      x: this.player.x + this.player.width / 2 - 2,
      y: this.player.y - 4,
      width: 4,
      height: 14,
      speed: 9
    });
  }

  startGame() {
    this.score = 0;
    this.lives = 3;
    this.items = [];
    this.lasers = [];
    this.enemies = [];
    this.particles = [];
    this.player.x = (this.canvas.width - this.player.width) / 2;
    this.gameRunning = true;
    this.overlay.style.display = 'none';

    if (this.currentGame === 'bow') {
      this.initBowRound();
    } else if (this.currentGame === 'tapestry') {
      this.initTapestryRound();
    }

    this.updateHud();

    if (this.animId) cancelAnimationFrame(this.animId);
    this.loop();
  }

  gameOver(customMsg) {
    this.gameRunning = false;
    synth.hit();

    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem(`odyssey_high_${this.currentGame}`, this.highScore);
      if (this.highScoreDisplay) this.highScoreDisplay.textContent = this.highScore;
    }

    if (this.lastScoreDisplay) this.lastScoreDisplay.textContent = this.score;
    this.titleEl.textContent = 'HULL BREACHED!';
    this.titleEl.style.color = 'var(--arcade-red)';
    this.descEl.innerHTML = customMsg || `Vessel lost in the cosmic ocean! Voyage Score: <strong>${this.score} pts</strong>. Try again!`;
    this.startBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> RE-ENTER THE VOYAGE';
    this.overlay.style.display = 'flex';
  }

  victory(customMsg) {
    this.gameRunning = false;
    synth.powerup();

    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem(`odyssey_high_${this.currentGame}`, this.highScore);
      if (this.highScoreDisplay) this.highScoreDisplay.textContent = this.highScore;
    }

    if (this.lastScoreDisplay) this.lastScoreDisplay.textContent = this.score;
    this.titleEl.textContent = 'KINGDOM RECLAIMED!';
    this.titleEl.style.color = 'var(--neon-cyan)';
    this.descEl.innerHTML = customMsg || `Odysseus has threaded the 12 bronze axes! Score: <strong>${this.score} pts</strong>. Ithaca honors its true king!`;
    this.startBtn.innerHTML = '<i class="fa-solid fa-trophy"></i> CLAIM VICTORY';
    this.overlay.style.display = 'flex';
  }

  updateHud() {
    if (this.scoreHud) this.scoreHud.textContent = this.score;
    if (this.livesHud) {
      if (this.currentGame === 'tapestry') {
        this.livesHud.textContent = `L-${this.tapestry.level}`;
      } else if (this.currentGame === 'bow') {
        this.livesHud.textContent = `${this.bowGame.shotsLeft} ARROWS`;
      } else {
        let hearts = '';
        for (let i = 0; i < this.lives; i++) hearts += '♥';
        this.livesHud.textContent = hearts || 'EMPTY';
      }
    }
  }

  explode(x, y, color) {
    for (let i = 0; i < 12; i++) {
      this.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        life: 1,
        color: color
      });
    }
  }

  renderIdlePreview() {
    this.ctx.fillStyle = '#050505';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Stars
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    for (let i = 0; i < 35; i++) {
      this.ctx.fillRect((i * 37) % 600, (i * 29) % 380, 2, 2);
    }
  }

  // --- Odysseus Bow Game Methods ---
  initBowRound() {
    this.bowGame.reticleY = 190;
    this.bowGame.reticleDir = 1;
    this.bowGame.reticleSpeed = 4.0;
    this.bowGame.arrow = null;
    this.bowGame.shotsLeft = 5;
    this.bowGame.passedCount = 0;
    this.bowGame.axes = [];

    // Setup 12 Axe Heads in a row from left to right
    const startX = 160;
    const spacing = 32;
    for (let i = 0; i < 12; i++) {
      this.bowGame.axes.push({
        x: startX + i * spacing,
        targetY: 190 + Math.sin(i * 0.4) * 8, // slight wave
        ringRadius: 10,
        cleared: false
      });
    }
  }

  releaseBowArrow() {
    if (this.bowGame.arrow || this.bowGame.shotsLeft <= 0) return;
    synth.laser();
    this.bowGame.shotsLeft--;
    this.updateHud();

    // Aim based on oscillating reticle
    const angle = (this.bowGame.reticleY - 190) * 0.005;
    this.bowGame.arrow = {
      x: 70,
      y: 190,
      vx: 12,
      vy: (this.bowGame.reticleY - 190) * 0.08,
      inFlight: true,
      ringsPierced: 0
    };
  }

  updateBowGame() {
    const bg = this.bowGame;

    // Draw Great Bow on Left
    this.ctx.strokeStyle = '#e4e4e7';
    this.ctx.lineWidth = 4;
    this.ctx.beginPath();
    this.ctx.arc(45, 190, 48, -Math.PI / 2.6, Math.PI / 2.6, false);
    this.ctx.stroke();

    // Bowstring
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(60, 150);
    if (!bg.arrow) {
      this.ctx.lineTo(bg.reticleY > 190 ? 45 : 48, 190);
    } else {
      this.ctx.lineTo(60, 190);
    }
    this.ctx.lineTo(60, 230);
    this.ctx.stroke();

    // Draw the 12 Axe Heads with rings
    bg.axes.forEach((axe, index) => {
      // Axe shaft
      this.ctx.strokeStyle = '#475569';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(axe.x, axe.targetY - 26);
      this.ctx.lineTo(axe.x, axe.targetY + 45);
      this.ctx.stroke();

      // Axe Blade
      this.ctx.fillStyle = axe.cleared ? '#ffffff' : '#64748b';
      this.ctx.beginPath();
      this.ctx.moveTo(axe.x - 6, axe.targetY - 18);
      this.ctx.lineTo(axe.x + 8, axe.targetY - 24);
      this.ctx.lineTo(axe.x + 8, axe.targetY - 6);
      this.ctx.closePath();
      this.ctx.fill();

      // Iron Ring Socket (Hole to shoot through)
      this.ctx.strokeStyle = axe.cleared ? '#ffffff' : '#94a3b8';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(axe.x, axe.targetY, axe.ringRadius, 0, Math.PI * 2);
      this.ctx.stroke();

      // Ring index marker
      this.ctx.fillStyle = axe.cleared ? '#ffffff' : '#64748b';
      this.ctx.font = '7px "Press Start 2P"';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`${index + 1}`, axe.x, axe.targetY + 34);
    });

    // Reticle Oscillating movement when aiming
    if (!bg.arrow) {
      bg.reticleY += bg.reticleSpeed * bg.reticleDir;
      if (bg.reticleY > 260) {
        bg.reticleY = 260;
        bg.reticleDir = -1;
      } else if (bg.reticleY < 120) {
        bg.reticleY = 120;
        bg.reticleDir = 1;
      }

      // Draw Aiming Reticle
      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(160, bg.reticleY, 14, 0, Math.PI * 2);
      this.ctx.moveTo(140, bg.reticleY);
      this.ctx.lineTo(180, bg.reticleY);
      this.ctx.moveTo(160, bg.reticleY - 20);
      this.ctx.lineTo(160, bg.reticleY + 20);
      this.ctx.stroke();

      // Aim Laser guideline
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      this.ctx.setLineDash([4, 4]);
      this.ctx.beginPath();
      this.ctx.moveTo(60, 190);
      this.ctx.lineTo(550, bg.reticleY + (bg.reticleY - 190) * 2.8);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }

    // Arrow Flight Simulation
    if (bg.arrow && bg.arrow.inFlight) {
      const arr = bg.arrow;
      arr.x += arr.vx;
      arr.y += arr.vy;

      // Draw Gold/Cyan Sacred Arrow
      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(arr.x - 22, arr.y);
      this.ctx.lineTo(arr.x, arr.y);
      this.ctx.stroke();

      // Arrow tip
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.moveTo(arr.x + 6, arr.y);
      this.ctx.lineTo(arr.x, arr.y - 4);
      this.ctx.lineTo(arr.x, arr.y + 4);
      this.ctx.closePath();
      this.ctx.fill();

      // Arrow feathers
      this.ctx.strokeStyle = '#e4e4e7';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(arr.x - 22, arr.y - 4);
      this.ctx.lineTo(arr.x - 16, arr.y);
      this.ctx.lineTo(arr.x - 22, arr.y + 4);
      this.ctx.stroke();

      // Check collision with Axes
      bg.axes.forEach((axe) => {
        if (!axe.cleared && Math.abs(arr.x - axe.x) < 8) {
          const distFromHole = Math.abs(arr.y - axe.targetY);
          if (distFromHole <= axe.ringRadius) {
            // Passed through ring socket!
            axe.cleared = true;
            arr.ringsPierced++;
            this.score += 25;
            synth.coin();
            this.explode(axe.x, axe.targetY, '#ffffff');
            this.updateHud();
          } else {
            // Struck axe shaft/metal rim!
            synth.hit();
            this.explode(axe.x, arr.y, '#ffffff');
            arr.inFlight = false;
            bg.arrow = null;
          }
        }
      });

      // Cleared all 12 axes?
      if (arr.ringsPierced >= 12) {
        this.score += 300;
        this.updateHud();
        this.victory('ODYSSEUS PIERCED ALL 12 AXE RINGS! THE SUITORS FLEE IN TERROR!');
        return;
      }

      // Flew off screen
      if (arr.x > this.canvas.width + 40) {
        arr.inFlight = false;
        bg.arrow = null;
      }
    }

    // Check Out of Shots
    if (!bg.arrow && bg.shotsLeft <= 0 && this.gameRunning) {
      if (bg.axes.filter(a => a.cleared).length < 12) {
        this.gameOver(`Quiver exhausted! Odysseus pierced ${bg.axes.filter(a => a.cleared).length}/12 axe rings.`);
      }
    }
  }

  // --- Tapestry Memory Game Functions ---
  initTapestryRound() {
    this.tapestry.sequence = [];
    this.tapestry.playerSequence = [];
    this.tapestry.level = 1;
    this.nextTapestrySequence();
  }

  nextTapestrySequence() {
    this.tapestry.playerSequence = [];
    this.tapestry.sequence.push(Math.floor(Math.random() * this.tapestry.grid.length));
    this.tapestry.animating = true;
    this.updateHud();

    // Playback sequence
    let step = 0;
    const interval = setInterval(() => {
      if (step < this.tapestry.sequence.length) {
        const nodeId = this.tapestry.sequence[step];
        this.highlightTapestryNode(nodeId);
        synth.playTone(300 + nodeId * 80, 'sine', 0.2, 0.08);
        step++;
      } else {
        clearInterval(interval);
        this.tapestry.animating = false;
      }
    }, 600);
  }

  highlightTapestryNode(nodeId) {
    const node = this.tapestry.grid.find((n) => n.id === nodeId);
    if (!node) return;
    node.active = true;
    setTimeout(() => { node.active = false; }, 320);
  }

  handleTapestryInput(nodeId) {
    this.highlightTapestryNode(nodeId);
    synth.playTone(300 + nodeId * 80, 'sine', 0.15, 0.08);
    this.tapestry.playerSequence.push(nodeId);

    const curIdx = this.tapestry.playerSequence.length - 1;
    if (this.tapestry.playerSequence[curIdx] !== this.tapestry.sequence[curIdx]) {
      this.gameOver(`Navigation warp snapped at Level ${this.tapestry.level}! Ithaca remains elusive.`);
      return;
    }

    if (this.tapestry.playerSequence.length === this.tapestry.sequence.length) {
      synth.coin();
      this.score += this.tapestry.level * 25;
      this.tapestry.level++;
      this.updateHud();
      setTimeout(() => this.nextTapestrySequence(), 800);
    }
  }

  // --- Main Animation Loop ---
  loop() {
    if (!this.gameRunning) return;

    this.ctx.fillStyle = '#050505';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Stars drift
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let i = 0; i < 20; i++) {
      this.ctx.fillRect((i * 45 + Date.now() * 0.03) % 600, (i * 35) % 380, 2, 2);
    }

    // Route depending on game
    if (this.currentGame === 'dodge') {
      this.updateDodgeGame();
    } else if (this.currentGame === 'cyclops') {
      this.updateCyclopsGame();
    } else if (this.currentGame === 'bow') {
      this.updateBowGame();
    } else if (this.currentGame === 'tapestry') {
      this.renderTapestry();
    }

    // Particle FX
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.life;
      this.ctx.fillRect(p.x, p.y, 3, 3);
      this.ctx.globalAlpha = 1;
    }

    this.animId = requestAnimationFrame(() => this.loop());
  }

  // GAME 1: Neural Dodge (Scylla & Ambrosia)
  updateDodgeGame() {
    // Player Move
    if (this.player.movingLeft && this.player.x > 0) this.player.x -= this.player.speed;
    if (this.player.movingRight && this.player.x < this.canvas.width - this.player.width) this.player.x += this.player.speed;

    // Draw Odysseus Vessel
    this.drawShip(this.player.x, this.player.y, '#ffffff');

    this.spawnTimer++;
    if (this.spawnTimer > 32) {
      const isGood = Math.random() > 0.36;
      this.items.push({
        x: Math.random() * (this.canvas.width - 30) + 15,
        y: -20,
        radius: isGood ? 10 : 12,
        speed: Math.random() * 2 + 2.5 + this.score * 0.015,
        isGood: isGood
      });
      this.spawnTimer = 0;
    }

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.y += it.speed;

      this.ctx.fillStyle = it.isGood ? '#ffffff' : '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(it.x, it.y, it.radius, 0, Math.PI * 2);
      this.ctx.fill();

      // Collision
      if (
        it.y + it.radius >= this.player.y &&
        it.y - it.radius <= this.player.y + this.player.height &&
        it.x + it.radius >= this.player.x &&
        it.x - it.radius <= this.player.x + this.player.width
      ) {
        if (it.isGood) {
          synth.coin();
          this.score += 10;
          this.explode(it.x, it.y, '#ffffff');
        } else {
          synth.hit();
          this.lives--;
          this.explode(it.x, it.y, '#ffffff');
          if (this.lives <= 0) {
            this.updateHud();
            this.gameOver('Scylla & the Sirens devoured your starship!');
            return;
          }
        }
        this.updateHud();
        this.items.splice(i, 1);
        continue;
      }

      if (it.y > this.canvas.height + 20) this.items.splice(i, 1);
    }
  }

  // GAME 2: Cyclops Defense (Invaders style space shooter)
  updateCyclopsGame() {
    if (this.player.movingLeft && this.player.x > 0) this.player.x -= this.player.speed;
    if (this.player.movingRight && this.player.x < this.canvas.width - this.player.width) this.player.x += this.player.speed;

    this.drawShip(this.player.x, this.player.y, '#e4e4e7');

    // Update Lasers
    for (let l = this.lasers.length - 1; l >= 0; l--) {
      const laser = this.lasers[l];
      laser.y -= laser.speed;

      this.ctx.fillStyle = '#ffffff';
      this.ctx.shadowColor = '#ffffff';
      this.ctx.shadowBlur = 8;
      this.ctx.fillRect(laser.x, laser.y, laser.width, laser.height);
      this.ctx.shadowBlur = 0;

      if (laser.y < -10) this.lasers.splice(l, 1);
    }

    // Spawn Cyclops Drones
    this.spawnTimer++;
    if (this.spawnTimer > 40) {
      this.enemies.push({
        x: Math.random() * (this.canvas.width - 40) + 20,
        y: -30,
        width: 32,
        height: 32,
        speed: 1.8 + Math.min(this.score * 0.01, 3),
        eyePulse: 0
      });
      this.spawnTimer = 0;
    }

    // Update Enemies
    for (let e = this.enemies.length - 1; e >= 0; e--) {
      const en = this.enemies[e];
      en.y += en.speed;

      // Draw Cyclops Drone
      this.ctx.fillStyle = '#a1a1aa';
      this.ctx.fillRect(en.x, en.y, en.width, en.height);
      // Cyclops Single Eye
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(en.x + en.width / 2, en.y + en.height / 2, 7, 0, Math.PI * 2);
      this.ctx.fill();

      // Check collision with Lasers
      for (let l = this.lasers.length - 1; l >= 0; l--) {
        const laser = this.lasers[l];
        if (
          laser.x >= en.x && laser.x <= en.x + en.width &&
          laser.y >= en.y && laser.y <= en.y + en.height
        ) {
          synth.hit();
          this.score += 20;
          this.explode(en.x + en.width / 2, en.y + en.height / 2, '#a1a1aa');
          this.enemies.splice(e, 1);
          this.lasers.splice(l, 1);
          this.updateHud();
          break;
        }
      }

      // Check collision with Player or bottom
      if (en.y + en.height >= this.player.y && en.x + en.width >= this.player.x && en.x <= this.player.x + this.player.width) {
        synth.hit();
        this.lives--;
        this.explode(en.x + en.width / 2, en.y + en.height / 2, '#ffffff');
        this.enemies.splice(e, 1);
        if (this.lives <= 0) {
          this.updateHud();
          this.gameOver('Polyphemus\' deep-space cyclopes overwhelmed your shields!');
          return;
        }
        this.updateHud();
      } else if (en.y > this.canvas.height) {
        this.enemies.splice(e, 1);
      }
    }
  }

  // GAME 3: Ithaca Matrix Tapestry Canvas Render
  renderTapestry() {
    this.ctx.font = '11px "Press Start 2P"';
    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText(
      this.tapestry.animating ? 'OBSERVE CELESTIAL PATTERN...' : 'RECONSTRUCT THE TAPESTRY (CLICK NODES)',
      this.canvas.width / 2, 45
    );

    this.tapestry.grid.forEach((node) => {
      this.ctx.fillStyle = node.active ? '#ffffff' : (this.tapestry.animating ? 'rgba(8, 20, 38, 0.9)' : 'rgba(15, 28, 52, 0.85)');
      this.ctx.strokeStyle = node.active ? '#ffffff' : node.color;
      this.ctx.lineWidth = node.active ? 4 : 2;

      this.ctx.beginPath();
      this.ctx.roundRect(node.x, node.y, node.size, node.size, 10);
      this.ctx.fill();
      this.ctx.stroke();

      if (node.active) {
        this.ctx.shadowColor = node.color;
        this.ctx.shadowBlur = 18;
      }

      this.ctx.fillStyle = node.active ? '#000000' : '#ffffff';
      this.ctx.font = '8px "Press Start 2P"';
      this.ctx.fillText(node.label, node.x + node.size / 2, node.y + node.size / 2 + 4);
      this.ctx.shadowBlur = 0;
    });
  }

  drawShip(x, y, color) {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    // Starship aerodynamic prow
    this.ctx.moveTo(x + this.player.width / 2, y);
    this.ctx.lineTo(x + this.player.width, y + this.player.height);
    this.ctx.lineTo(x + this.player.width / 2, y + this.player.height - 5);
    this.ctx.lineTo(x, y + this.player.height);
    this.ctx.closePath();
    this.ctx.fill();

    // Thruster glow
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(x + this.player.width / 2 - 3, y + this.player.height - 2, 6, 5);
  }
}

// --- 8. Contact Form Handler (Transmit Packet) ---

document.addEventListener('DOMContentLoaded', () => {
  new OdysseyArcadeManager();
  const toggle = document.getElementById('arcadeSound');
  if (toggle) {
    toggle.addEventListener('click', () => {
      synth.enabled = !synth.enabled;
      toggle.setAttribute('aria-pressed', String(synth.enabled));
      toggle.innerHTML = synth.enabled
        ? '<i class="fa-solid fa-volume-high"></i> Sound on'
        : '<i class="fa-solid fa-volume-xmark"></i> Sound off';
      if (synth.enabled) synth.coin();
    });
  }
});
