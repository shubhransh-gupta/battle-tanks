/**
 * main.js - Main Game Controller & Wave Combat Loop for Better Tanks (Dhamaka Edition)
 */
import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { Input } from './core/Input.js';
import { AssetManager } from './managers/AssetManager.js';
import { SoundManager } from './managers/SoundManager.js';
import { BollywoodMusic } from './audio/BollywoodMusic.js';
import { ParticleSystem } from './world/Particles.js';
import { Arena } from './world/Arena.js';
import { BulletSystem } from './entities/Bullet.js';
import { PlayerTank } from './entities/PlayerTank.js';
import { FodderTank } from './entities/FodderTank.js';
import { BossTank } from './entities/BossTank.js';
import { PropManager } from './entities/Prop.js';
import { CollectibleManager } from './entities/Collectible.js';
import { HUD } from './ui/HUD.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.hudContainer = document.getElementById('app-hud');

    // 1. Core Systems
    this.engine = new Engine(this.canvas);
    this.input = new Input(this.canvas, this.engine.camera);
    this.sound = new SoundManager();
    this.music = new BollywoodMusic(this.sound);
    this.assets = new AssetManager(this.engine.renderer);
    this.particles = new ParticleSystem(this.engine.scene);
    this.props = new PropManager(this.engine.scene, this.assets, this.particles, this.sound);
    this.bullets = new BulletSystem(this.engine.scene, this.assets, this.particles, this.sound);
    this.collectibles = new CollectibleManager(this.engine.scene, this.assets, this.sound, this.particles);

    // 2. Entities (Instantiated after assets load)
    this.player = null;
    this.enemies = [];
    this.boss = null;

    // 3. UI
    this.hud = new HUD(this.hudContainer);

    // 4. Game State
    this.isRunning = false;
    this.wave = 1;
    this.maxWaves = 5;
    this.score = 0;
    this.kills = 0;
    this.waveInProgress = false;

    // Time tracking
    this.lastTime = performance.now();

    this.bindCallbacks();
  }

  bindCallbacks() {
    this.hud.onStart = () => {
      this.sound.init();
      this.music.init(this.sound.ctx);
      this.music.play();
      this.music.speakQuote('start');
      this.startBattle();
    };

    this.hud.onRestart = () => {
      this.startBattle();
    };

    this.hud.onToggleMute = () => {
      return this.sound.toggleMute();
    };

    this.hud.onToggleMusic = () => {
      return this.music.toggle();
    };

    this.hud.onSelectMusic = (trackIndex) => {
      const track = this.music.setTrack(trackIndex);
      this.hud.showBollywoodCallout(`SONG: ${track.title}`);
      return track;
    };

    this.hud.onNextMusic = () => {
      const track = this.music.nextTrack();
      if (this.hud.elements.musicSelect) {
        this.hud.elements.musicSelect.value = String(this.music.currentTrackIndex);
      }
      this.hud.showBollywoodCallout(`SONG: ${track.title}`);
      return track;
    };

    this.hud.onToggleCamera = () => {
      return this.engine.toggleCameraMode();
    };

    this.input.onKeyAction = (code) => {
      if (code === 'KeyR') {
        if (!this.player || !this.player.alive) {
          this.startBattle();
        } else {
          this.player.repair(60);
          this.hud.showBollywoodCallout('HULL REPAIRED! 💪');
        }
      } else if (code === 'KeyM') {
        const isMuted = this.sound.toggleMute();
        const btn = document.getElementById('btn-sound');
        if (btn) btn.textContent = isMuted ? '🔇' : '🔊';
      } else if (code === 'KeyP') {
        const playing = this.music.toggle();
        const btn = document.getElementById('btn-music-toggle');
        if (btn) btn.textContent = playing ? '🎶 PAUSE' : '🎶 PLAY';
      } else if (code === 'KeyN') {
        const track = this.music.nextTrack();
        if (this.hud.elements.musicSelect) {
          this.hud.elements.musicSelect.value = String(this.music.currentTrackIndex);
        }
        this.hud.showBollywoodCallout(`SONG: ${track.title}`);
      } else if (code === 'KeyC') {
        this.engine.toggleCameraMode();
      } else if (code === 'KeyF') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
  }

  async init() {
    // 1. Preload 3D Models, Textures and Transcoders FIRST
    await this.assets.loadAll((progress) => {});

    // 2. NOW instantiate Player and Boss Tanks with loaded models!
    this.player = new PlayerTank(this.engine.scene, this.assets, this.particles, this.sound, this.bullets);
    this.player.spawn(-40, -3.5, 0);

    this.boss = new BossTank(this.engine.scene, this.assets, this.particles, this.sound, this.bullets);

    // 3. Build Arena terrain & strategic obstacles
    this.arena = new Arena(this.engine.scene, this.assets, this.props);

    // 4. Spawn initial field collectibles across tactical sectors
    this.collectibles.spawn('tools', 0, 24);
    this.collectibles.spawn('fuel', -35, -20);
    this.collectibles.spawn('gear', 35, 15);
    this.collectibles.spawn('tools', -90, -45); // near North Bridge
    this.collectibles.spawn('fuel', 75, 60);    // near South Bridge
    this.collectibles.spawn('circuit', -120, 25);
    this.collectibles.spawn('gear', 110, -25);

    // 5. Start RAF loop
    requestAnimationFrame((t) => this.loop(t));
  }

  startBattle() {
    this.wave = 1;
    this.score = 0;
    this.kills = 0;
    this.isRunning = true;

    // Clear active enemies
    for (let e of this.enemies) {
      this.engine.scene.remove(e.group);
    }
    this.enemies = [];

    // Clear boss if alive
    if (this.boss) {
      this.boss.alive = false;
      this.boss.group.visible = false;
    }

    // Spawn player on West Highway road facing East towards Central Bridge
    this.player.spawn(-40, -3.5, 0);

    // Start Wave 1
    this.startWave(this.wave);
  }

  startWave(waveNum) {
    this.wave = waveNum;
    this.waveInProgress = true;

    // Boss Wave!
    if (waveNum === 5) {
      this.boss.spawn(0, -110, Math.PI);
      this.engine.addShake(1.4);
      this.hud.showBollywoodCallout('⚠️ WARNING: TITAN MK-IV BOSS DETECTED! ⚠️');
      this.music.speakQuote('boss');

      // Escort fodder tanks
      this.spawnFodder(-35, -95);
      this.spawnFodder(35, -95);
      this.spawnFodder(-70, -110);
      return;
    }

    // Normal waves: spawn fodder squad across tactical sectors
    const count = Math.min(8, 2 + waveNum);
    this.hud.showBollywoodCallout(`WAVE ${waveNum}: COMBAT SQUAD ENGAGED! 🔥`);

    const spawnPositions = [
      { x: 55, z: -55 },
      { x: -65, z: -45 },
      { x: 75, z: 45 },
      { x: -75, z: 60 },
      { x: 0, z: -95 },
      { x: 95, z: -20 },
      { x: -95, z: 20 },
      { x: 45, z: 95 },
      { x: -45, z: 105 },
      { x: 125, z: -60 },
      { x: -130, z: -70 }
    ];

    for (let i = 0; i < count; i++) {
      const sp = spawnPositions[i % spawnPositions.length];
      const jitterX = (Math.random() * 2 - 1) * 6;
      const jitterZ = (Math.random() * 2 - 1) * 6;
      this.spawnFodder(sp.x + jitterX, sp.z + jitterZ);
    }
  }

  spawnFodder(x, z) {
    const fodder = new FodderTank(
      this.engine.scene,
      this.assets,
      this.particles,
      this.sound,
      this.bullets,
      this.enemies.length
    );
    fodder.spawn(x, z, Math.random() * Math.PI * 2);
    this.enemies.push(fodder);
  }

  loop(timestamp) {
    requestAnimationFrame((t) => this.loop(t));

    const dt = Math.min(0.06, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;

    this.update(dt);
    this.engine.render();
  }

  update(dt) {
    if (!this.player) return;

    // 1. Update Input
    this.input.update(this.player.position);

    // 2. Update Sound listener position to follow player
    this.sound.setPlayerPosition(this.player.position.x, this.player.position.z);

    // 3. Update Player Tank
    if (!this.isRunning) {
      // Title showcase: smoothly rotate player tank so user can see it proudly!
      this.player.yaw += dt * 0.45;
      this.player.group.rotation.y = this.player.yaw;
    } else {
      // Check river / water interaction
      let inRiver = false;
      if (this.arena && this.arena.isPointInRiver(this.player.position.x, this.player.position.z)) {
        const onBridge = this.arena.isPointOnBridge(this.player.position.x, this.player.position.z);
        if (!onBridge) {
          inRiver = true;
          if (Math.abs(this.player.speed) > 1.2 && Math.random() < 0.35) {
            this.particles.emitSparks(
              new THREE.Vector3(this.player.position.x, 0.1, this.player.position.z),
              4,
              { r: 0.6, g: 0.85, b: 1.0 },
              0.5
            );
          }
        }
      }

      this.player.update(dt, this.input, inRiver);

      // Resolve obstacle collisions with boulders & heavy props
      this.props.resolveTankCollision(this.player.position, 2.2);
    }

    // 4. Update Fodder Enemies
    let activeEnemyCount = 0;
    for (let enemy of this.enemies) {
      if (enemy.alive) {
        activeEnemyCount++;
        enemy.update(dt, this.player);
        this.props.resolveTankCollision(enemy.position, 2.0);
      }
    }

    // 5. Update Boss Tank
    if (this.boss && this.boss.alive) {
      activeEnemyCount++;
      this.boss.update(dt, this.player, () => {
        this.spawnFodder(this.boss.position.x - 14, this.boss.position.z);
        this.spawnFodder(this.boss.position.x + 14, this.boss.position.z);
        this.hud.showBollywoodCallout('TITAN ENRAGED! DHAMAKA! 💥');
      });
      this.props.resolveTankCollision(this.boss.position, 4.2);
    }

    // 6. Update Bullets & Collisions
    const combatTargets = [this.player, ...this.enemies];
    if (this.boss && this.boss.alive) combatTargets.push(this.boss);

    this.bullets.update(dt, combatTargets, (bullet, target) => {
      this.engine.addShake(bullet.isPlayer ? 0.35 : 0.6);

      if (!target.alive) {
        if (!target.isPlayer) {
          this.kills++;
          const pts = target.isBoss ? 3500 : 450;
          this.score += pts;

          // Bollywood callout on kill!
          const calloutText = this.music.speakQuote('kill') || 'DHAMAKA!';
          this.hud.showBollywoodCallout(calloutText);

          // Drop collectibles
          if (Math.random() < 0.45) {
            const dropType = Math.random() < 0.5 ? 'tools' : 'fuel';
            this.collectibles.spawn(dropType, target.position.x, target.position.z);
          }

          // If Boss was killed -> Victory!
          if (target.isBoss) {
            setTimeout(() => {
              this.music.speakQuote('victory');
              this.hud.showVictory(this.score, this.kills);
            }, 1200);
          }
        } else {
          // Player destroyed -> Game Over!
          setTimeout(() => {
            this.music.speakQuote('defeat');
            this.hud.showGameOver(this.score, this.kills, this.wave);
          }, 1000);
        }
      }
    });

    // Check bullet collisions with fences & barrels
    for (let b of this.bullets.bullets) {
      if (b.active) {
        if (this.props.checkBulletHit(b)) {
          this.bullets.deactivateBullet(b);
        }
      }
    }

    // 7. Update Props (Explosive Barrels)
    this.props.update(dt, combatTargets, (explodePos) => {
      this.engine.addShake(1.3);
      this.hud.showBollywoodCallout('💥 MEGA BLAST! 💥');
    });

    // 8. Update Field Collectibles
    this.collectibles.update(dt, this.player, (collectedType) => {
      if (collectedType === 'gear') {
        this.score += 500;
        this.hud.showBollywoodCallout('+500 GEAR POINTS! ⚙️');
      }
      if (collectedType === 'circuit') {
        this.score += 250;
        this.hud.showBollywoodCallout('+250 TECH BONUS! ⚡');
      }
      if (collectedType === 'tools') {
        this.hud.showBollywoodCallout('HULL REPAIRED! 🛠️');
      }
      if (collectedType === 'fuel') {
        this.hud.showBollywoodCallout('NITRO BOOST CHARGED! 🚀');
      }
    });

    // 9. Update Particles & VFX
    this.particles.update(dt);

    // 10. Update Arena environment (water animation)
    if (this.arena) {
      this.arena.update(dt);
    }

    // 11. Wave Progression Check
    if (this.isRunning && this.waveInProgress && activeEnemyCount === 0 && this.player.alive) {
      if (this.wave < this.maxWaves) {
        this.waveInProgress = false;
        setTimeout(() => {
          this.startWave(this.wave + 1);
        }, 2000);
      }
    }

    // 12. Update Camera
    this.engine.update(dt, this.player.position, this.input.aimPoint, this.player.yaw);

    // 13. Update HUD & Minimap with live EQ levels & Topographic Radar
    const eqLevels = this.music.getVisualizerLevels();
    this.hud.update(
      this.player,
      this.boss,
      {
        wave: this.wave,
        activeEnemies: activeEnemyCount,
        score: this.score,
        kills: this.kills
      },
      this.engine.fps,
      this.input.mouseScreen,
      eqLevels
    );

    this.hud.updateMinimap(this.player, this.enemies, this.boss, this.collectibles, this.arena);
  }
}

// Start game on load
window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.init();
});
