/**
 * GoliathTank.js - Heavy Armored Siege Behemoth (Bigger Enemy Unit)
 * Features:
 * - 2.5x larger scale than scout tanks with heavy reactive armor side skirts
 * - Twin alternating 155mm cannons that fire heavy explosive shells
 * - Dual targeting lasers, dynamic track marks & heavy engine rumble
 * - High durability (280 HP) and devastating combat presence
 */
import * as THREE from 'three';

export class GoliathTank {
  constructor(scene, assetManager, particleSystem, soundManager, bulletSystem, id) {
    this.scene = scene;
    this.assets = assetManager;
    this.particles = particleSystem;
    this.sound = soundManager;
    this.bullets = bulletSystem;
    this.id = id;

    this.isPlayer = false;
    this.isBoss = false;
    this.isGoliath = true;
    this.alive = false;
    this.hitRadius = 2.6;
    this.hitSound = 'boss-hit';

    this.maxHealth = 280;
    this.health = 280;
    this.damage = 20;

    // Movement & AI
    this.position = new THREE.Vector3();
    this.yaw = 0;
    this.speed = 0;
    this.maxSpeed = 5.6;
    this.turnSpeed = 1.6;

    this.state = 'ADVANCE';
    this.stateTimer = 0;

    this.fireCooldown = 1.8;
    this.fireTimer = 2.0;
    this.barrelIndex = 0; // Alternates between twin barrels
    this.stunTimer = 0;

    this.trackMarkTimer = 0;

    this.setupMesh();
    this.setupLaserSights();
    this.setupHealthBar();
  }

  setupMesh() {
    this.group = new THREE.Group();

    // Heavy Desert Tiger / Obsidian Camouflage Armor Materials
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x24272e, // Heavy gunmetal obsidian
      roughness: 0.45,
      metalness: 0.65
    });
    const armorPlateMat = new THREE.MeshStandardMaterial({
      color: 0x8a4b18, // Rust Tiger Orange Reactive Armor
      roughness: 0.4,
      metalness: 0.5
    });
    const treadMat = new THREE.MeshStandardMaterial({
      color: 0x111317,
      roughness: 0.9,
      metalness: 0.15
    });
    const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xff1133 });

    // 1. Massive Chassis (Scaled for heavy behemoth silhouette)
    this.body = new THREE.Group();
    this.body.position.y = 0.7;

    const mainHullGeo = new THREE.BoxGeometry(4.8, 1.3, 3.4);
    const mainHull = new THREE.Mesh(mainHullGeo, hullMat);
    mainHull.castShadow = true;
    mainHull.receiveShadow = true;
    this.body.add(mainHull);

    // Front Sloped Glacis
    const glacisGeo = new THREE.BoxGeometry(1.4, 0.9, 3.35);
    const glacis = new THREE.Mesh(glacisGeo, armorPlateMat);
    glacis.rotation.z = -Math.PI / 5;
    glacis.position.set(2.0, 0.2, 0);
    glacis.castShadow = true;
    this.body.add(glacis);

    // Heavy Track Assemblies (Left and Right)
    for (let side of [-1.85, 1.85]) {
      const trackGeo = new THREE.BoxGeometry(5.2, 1.1, 0.65);
      const trackMesh = new THREE.Mesh(trackGeo, treadMat);
      trackMesh.position.set(0, -0.15, side);
      trackMesh.castShadow = true;
      trackMesh.receiveShadow = true;
      this.body.add(trackMesh);

      // Heavy Reactive Armor Side Skirts
      const skirtGeo = new THREE.BoxGeometry(4.2, 0.65, 0.15);
      const skirt = new THREE.Mesh(skirtGeo, armorPlateMat);
      skirt.position.set(0, 0.2, side + Math.sign(side) * 0.38);
      skirt.castShadow = true;
      this.body.add(skirt);

      // Road Wheels
      for (let wx = -1.8; wx <= 1.8; wx += 0.9) {
        const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.7, 12);
        wheelGeo.rotateX(Math.PI / 2);
        const wheel = new THREE.Mesh(wheelGeo, hullMat);
        wheel.position.set(wx, -0.15, side);
        this.body.add(wheel);
      }
    }

    // Engine Exhausts
    const exhaustGeo = new THREE.BoxGeometry(0.8, 0.25, 2.0);
    const exhaust = new THREE.Mesh(exhaustGeo, hullMat);
    exhaust.position.set(-2.0, 0.6, 0);
    this.body.add(exhaust);

    this.group.add(this.body);

    // 2. Heavy Dual Turret
    this.turret = new THREE.Group();
    this.turret.position.set(0.1, 1.6, 0);

    const turretGeo = new THREE.BoxGeometry(2.6, 1.1, 2.4);
    const turretMesh = new THREE.Mesh(turretGeo, hullMat);
    turretMesh.castShadow = true;
    this.turret.add(turretMesh);

    // Commander Cupola with Red Optic Sensor
    const cupolaGeo = new THREE.CylinderGeometry(0.45, 0.5, 0.35, 10);
    const cupola = new THREE.Mesh(cupolaGeo, armorPlateMat);
    cupola.position.set(-0.4, 0.65, 0.5);
    this.turret.add(cupola);

    const opticGeo = new THREE.BoxGeometry(0.25, 0.12, 0.35);
    const optic = new THREE.Mesh(opticGeo, redGlowMat);
    optic.position.set(0.2, 0.7, 0.5);
    this.turret.add(optic);

    // 3. Twin 155mm Cannons
    this.barrels = [];
    for (let bz of [-0.55, 0.55]) {
      const barrelGroup = new THREE.Group();
      barrelGroup.position.set(1.1, 0.1, bz);

      const barrelGeo = new THREE.CylinderGeometry(0.18, 0.2, 3.6, 12);
      barrelGeo.rotateZ(-Math.PI / 2);
      const barrelMesh = new THREE.Mesh(barrelGeo, hullMat);
      barrelMesh.position.set(1.8, 0, 0);
      barrelMesh.castShadow = true;
      barrelGroup.add(barrelMesh);

      // Muzzle Brake
      const brakeGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.55, 12);
      brakeGeo.rotateZ(-Math.PI / 2);
      const brake = new THREE.Mesh(brakeGeo, armorPlateMat);
      brake.position.set(3.5, 0, 0);
      barrelGroup.add(brake);

      this.turret.add(barrelGroup);
      this.barrels.push({ group: barrelGroup, origX: 1.1, recoil: 0 });
    }

    this.group.add(this.turret);
    this.group.visible = false;
    this.scene.add(this.group);
  }

  setupLaserSights() {
    this.lasers = [];
    for (let bz of [-0.55, 0.55]) {
      const laserGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(38, 0, 0)
      ]);
      const laserMat = new THREE.LineBasicMaterial({
        color: 0xff1122,
        transparent: true,
        opacity: 0.0
      });
      const laser = new THREE.Line(laserGeo, laserMat);
      laser.position.set(3.6, 0.1, bz);
      this.turret.add(laser);
      this.lasers.push(laser);
    }
  }

  setupHealthBar() {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 34;
    this.hpCanvas = canvas;
    this.hpCtx = canvas.getContext('2d');

    this.hpTexture = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({
      map: this.hpTexture,
      depthTest: false
    });
    this.hpSprite = new THREE.Sprite(spriteMat);
    this.hpSprite.scale.set(4.2, 0.9, 1);
    this.hpSprite.position.set(0, 3.4, 0);
    this.group.add(this.hpSprite);
    this.updateHealthBar();
  }

  updateHealthBar() {
    if (!this.hpCtx) return;
    const ctx = this.hpCtx;
    ctx.clearRect(0, 0, 160, 34);

    // Label with Skull
    ctx.fillStyle = '#ff8822';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('💀 GOLIATH BEHEMOTH', 8, 12);

    // Track
    ctx.fillStyle = 'rgba(10, 12, 16, 0.85)';
    ctx.fillRect(8, 16, 144, 12);
    ctx.strokeStyle = '#ff6600';
    ctx.strokeRect(8, 16, 144, 12);

    // Fill
    const pct = Math.max(0, this.health / this.maxHealth);
    ctx.fillStyle = '#ff4400';
    ctx.fillRect(9, 17, 142 * pct, 10);
    this.hpTexture.needsUpdate = true;
  }

  spawn(x, z, yaw = 0) {
    this.position.set(x, 0, z);
    this.yaw = yaw;
    this.speed = 0;
    this.health = this.maxHealth;
    this.alive = true;
    this.fireTimer = 2.0;

    this.group.position.set(this.position.x, 0, this.position.z);
    this.group.rotation.y = this.yaw;
    this.group.visible = true;
    this.updateHealthBar();
  }

  update(dt, player) {
    if (!this.alive) {
      if (Math.random() < 0.35) {
        this.particles.emitSmoke(
          new THREE.Vector3(this.position.x, 1.4, this.position.z),
          1,
          0.9,
          0x18181b
        );
      }
      return;
    }

    const distToPlayer = player && player.alive
      ? Math.hypot(player.position.x - this.position.x, player.position.z - this.position.z)
      : 999;

    // Movement & AI: Advance steadily towards the player
    if (player && player.alive) {
      const targetDx = player.position.x - this.position.x;
      const targetDz = player.position.z - this.position.z;
      const targetAngle = Math.atan2(-targetDz, targetDx);
      let diff = targetAngle - this.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));

      this.yaw += Math.sign(diff) * Math.min(Math.abs(diff), this.turnSpeed * dt);

      if (distToPlayer > 22) {
        const forwardX = Math.cos(this.yaw);
        const forwardZ = -Math.sin(this.yaw);
        this.speed = THREE.MathUtils.lerp(this.speed, this.maxSpeed, dt * 1.5);
        this.position.x += forwardX * this.speed * dt;
        this.position.z += forwardZ * this.speed * dt;

        // Clamp inside arena boundary ring
        const goliathDist = Math.hypot(this.position.x, this.position.z);
        if (goliathDist > 210) {
          const a = Math.atan2(this.position.z, this.position.x);
          this.position.x = Math.cos(a) * 210;
          this.position.z = Math.sin(a) * 210;
        }
      } else {
        this.speed *= 0.88;
      }
    }

    this.group.position.set(this.position.x, 0, this.position.z);
    this.group.rotation.y = this.yaw;

    // Track Marks & Exhaust
    if (Math.abs(this.speed) > 1.0) {
      this.trackMarkTimer += dt;
      if (this.trackMarkTimer > 0.12) {
        this.trackMarkTimer = 0;
        const exhaust = new THREE.Vector3(
          this.position.x - Math.cos(this.yaw) * 2.2,
          0.8,
          this.position.z + Math.sin(this.yaw) * 2.2
        );
        this.particles.emitSmoke(exhaust, 1, 0.7, 0x1f232b);
      }
    }

    // Turret aim at player
    if (player && player.alive) {
      const aimDx = player.position.x - this.position.x;
      const aimDz = player.position.z - this.position.z;
      const aimYaw = Math.atan2(-aimDz, aimDx);
      let turretRel = aimYaw - this.yaw;
      turretRel = Math.atan2(Math.sin(turretRel), Math.cos(turretRel));

      if (this.turret) {
        this.turret.rotation.y = THREE.MathUtils.lerp(this.turret.rotation.y, turretRel, dt * 8);
      }

      // Laser warning line fades in when aiming and close
      const laserOpacity = distToPlayer < 55 ? Math.min(0.65, (this.fireCooldown - this.fireTimer) / 1.5) : 0;
      for (let l of this.lasers) {
        l.material.opacity = laserOpacity;
      }

      // Alternating Firing Logic
      this.fireTimer -= dt;
      if (this.fireTimer <= 0 && distToPlayer < 58) {
        this.shoot(player);
      }
    }

    // Barrel Recoil Recovery
    for (let b of this.barrels) {
      if (b.recoil > 0) {
        b.recoil = Math.max(0, b.recoil - dt * 4.0);
        b.group.position.x = b.origX - b.recoil * 0.45;
      }
    }
  }

  shoot(player) {
    this.fireTimer = this.fireCooldown + (Math.random() * 0.3 - 0.15);
    const barrelObj = this.barrels[this.barrelIndex];
    barrelObj.recoil = 1.0;

    // Alternating barrel offset
    const bz = this.barrelIndex === 0 ? -0.55 : 0.55;
    this.barrelIndex = (this.barrelIndex + 1) % this.barrels.length;

    const muzzleOffset = new THREE.Vector3(4.8, 1.7, bz);
    if (this.turret) muzzleOffset.applyEuler(this.turret.rotation);
    muzzleOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

    const origin = this.position.clone().add(muzzleOffset);
    const dir = muzzleOffset.clone().normalize();
    dir.y = 0;

    // Fire heavy AP shell with ground shockwave
    this.bullets.fire(origin, dir, false, this.damage, 58, false);
    this.sound.play('boss-shoot', { position: origin, volume: 0.85 });
  }

  takeDamage(amount, hitPos) {
    if (!this.alive) return;
    this.health = Math.max(0, this.health - amount);
    this.updateHealthBar();

    this.particles.emitSparks(hitPos, 14, { r: 1, g: 0.6, b: 0.1 });
    this.sound.play('boss-hit', { position: hitPos, volume: 0.8 });

    if (this.health <= 0) {
      this.die();
    }
  }

  die() {
    this.alive = false;
    this.group.visible = false;

    // Multi-stage massive explosion
    this.particles.emitExplosion(this.position, 2.4);
    this.particles.emitImpactCrater(this.position, 2.0);
    this.sound.play('boss-explode', { position: this.position, volume: 1.1 });
  }
}
