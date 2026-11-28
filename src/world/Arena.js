/**
 * Arena.js - Expansive Natural Battlefield Environment
 * Features:
 * - Massive 540x540 natural terrain with lush grass & mountain valley ridges
 * - Flowing winding river with animated water shader & riverbeds
 * - 3 Strategic wooden/stone military bridges with railings
 * - Interconnected dirt roads, tank trails & tactical crossings
 * - Hundreds of instanced pine firs, broadleaf oak trees, bushes & fallen logs (locked 60 FPS)
 * - Natural granite rock boulders & stone formations for tactical bullet cover
 * - Wooden watchtowers, sandbag bunkers, military checkpoints & field supply camps
 * - Topographic minimap radar rendering of rivers, roads & bridges
 */
import * as THREE from 'three';

export class Arena {
  constructor(scene, assetManager, propManager) {
    this.scene = scene;
    this.assets = assetManager;
    this.props = propManager;

    this.mapRadius = 220;
    this.groundSize = 540;

    // Define River Spline Nodes (winding northwest to southeast)
    this.riverPoints = [
      new THREE.Vector2(-240, -145),
      new THREE.Vector2(-170, -110),
      new THREE.Vector2(-105, -60),
      new THREE.Vector2(-45, -20),
      new THREE.Vector2(20, 15),
      new THREE.Vector2(85, 65),
      new THREE.Vector2(150, 120),
      new THREE.Vector2(240, 185)
    ];
    this.riverCurve = new THREE.SplineCurve(this.riverPoints);
    this.riverWidth = 22;

    // Strategic Bridges across the river
    this.bridges = [
      {
        id: 'north-bridge',
        name: 'NORTH RAPIDS BRIDGE',
        pos: new THREE.Vector3(-105, 0.45, -60),
        angle: 0.88,
        length: 28,
        width: 9.5
      },
      {
        id: 'central-bridge',
        name: 'CENTRAL GRAND SPAN',
        pos: new THREE.Vector3(-12, 0.5, -2),
        angle: 0.92,
        length: 30,
        width: 11.5
      },
      {
        id: 'south-bridge',
        name: 'DELTA OUTPOST BRIDGE',
        pos: new THREE.Vector3(85, 0.45, 65),
        angle: 0.94,
        length: 28,
        width: 9.5
      }
    ];

    // Roadway path segments connecting sectors
    this.roadSegments = [
      // Main Cross Highway: East Outpost -> Central Bridge -> West Supply Camp
      [
        new THREE.Vector2(-190, -10),
        new THREE.Vector2(-120, -5),
        new THREE.Vector2(-50, -3),
        new THREE.Vector2(-12, -2), // Central Bridge
        new THREE.Vector2(35, 0),
        new THREE.Vector2(110, 10),
        new THREE.Vector2(185, 25)
      ],
      // North Ridge Route: Central -> North Bridge -> Northern Fortress
      [
        new THREE.Vector2(-12, -2),
        new THREE.Vector2(-55, -30),
        new THREE.Vector2(-105, -60), // North Bridge
        new THREE.Vector2(-120, -110),
        new THREE.Vector2(-70, -150),
        new THREE.Vector2(0, -160),
        new THREE.Vector2(70, -140)
      ],
      // South Woods Trail: Central -> South Bridge -> Southern Pines
      [
        new THREE.Vector2(-12, -2),
        new THREE.Vector2(25, 30),
        new THREE.Vector2(85, 65), // South Bridge
        new THREE.Vector2(130, 95),
        new THREE.Vector2(120, 160),
        new THREE.Vector2(20, 175),
        new THREE.Vector2(-80, 150)
      ]
    ];

    this.waterTime = 0;

    this.buildTerrain();
    this.buildPerimeterHills();
    this.buildRiver();
    this.buildBridges();
    this.buildRoads();
    this.buildInstancedForest();
    this.buildInstancedBoulders();
    this.buildTacticalOutposts();
    this.populateStrategicProps();
  }

  // --- 1. Natural Terrain Ground ---
  buildTerrain() {
    // Generate organic canvas texture with rich grass tones and subtle loam dirt
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Base rich meadow green
    ctx.fillStyle = '#2d5725';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle natural grass blades & mossy patches
    for (let i = 0; i < 4000; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const r = Math.random() * 18 + 4;
      const greenTones = ['#284f22', '#33632b', '#3b7132', '#417d37', '#254420', '#305228'];
      ctx.fillStyle = greenTones[Math.floor(Math.random() * greenTones.length)];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Earthy soil flecks
    for (let i = 0; i < 1500; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      ctx.fillStyle = Math.random() < 0.5 ? '#483c2a' : '#3a4a2c';
      ctx.fillRect(x, y, Math.random() * 3 + 1, Math.random() * 3 + 1);
    }

    const groundTex = new THREE.CanvasTexture(canvas);
    groundTex.wrapS = THREE.RepeatWrapping;
    groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(16, 16);

    const groundGeo = new THREE.PlaneGeometry(this.groundSize, this.groundSize, 64, 64);
    groundGeo.rotateX(-Math.PI / 2);

    // Subtle gentle rolling undulation on terrain vertices
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);

      // Keep combat center flat for smooth tank driving, roll slightly on outer ridges
      if (dist > 70) {
        const factor = (dist - 70) / 180;
        const wave = Math.sin(x * 0.04) * Math.cos(z * 0.04) * 1.8;
        pos.setY(i, wave * factor);
      }
    }
    groundGeo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.9,
      metalness: 0.05
    });

    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.position.y = -0.05;
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // Boundary Ring Marker: Natural tactical boundary perimeter
    const boundaryGeo = new THREE.RingGeometry(this.mapRadius - 1.5, this.mapRadius + 1.5, 96);
    boundaryGeo.rotateX(-Math.PI / 2);
    const boundaryMat = new THREE.MeshBasicMaterial({
      color: 0x48bb78,
      opacity: 0.45,
      transparent: true,
      side: THREE.DoubleSide
    });
    this.boundaryRing = new THREE.Mesh(boundaryGeo, boundaryMat);
    this.boundaryRing.position.y = 0.04;
    this.scene.add(this.boundaryRing);
  }

  // --- 2. Perimeter Mountain Range & Natural Ridge Backdrop ---
  buildPerimeterHills() {
    const hillCount = 36;
    const hillGeo = new THREE.ConeGeometry(32, 28, 7);
    const hillMat = new THREE.MeshStandardMaterial({
      color: 0x223d24,
      roughness: 0.95,
      metalness: 0.05,
      flatShading: true
    });

    const hillsGroup = new THREE.Group();
    for (let i = 0; i < hillCount; i++) {
      const angle = (i / hillCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      const radius = this.mapRadius + 22 + Math.random() * 25;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const scaleY = 0.7 + Math.random() * 0.8;
      const scaleXZ = 0.8 + Math.random() * 0.6;

      const hill = new THREE.Mesh(hillGeo, hillMat);
      hill.position.set(x, 10 * scaleY - 2, z);
      hill.scale.set(scaleXZ, scaleY, scaleXZ);
      hill.rotation.y = Math.random() * Math.PI * 2;
      hill.castShadow = true;
      hill.receiveShadow = true;
      hillsGroup.add(hill);
    }
    this.scene.add(hillsGroup);
  }

  // --- 3. Flowing River System ---
  buildRiver() {
    const segments = 120;
    const halfWidth = this.riverWidth / 2;

    const riverBedGeo = new THREE.BufferGeometry();
    const waterGeo = new THREE.BufferGeometry();

    const bedPositions = [];
    const waterPositions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const pt = this.riverCurve.getPoint(t);
      const tangent = this.riverCurve.getTangent(t);
      const normal = new THREE.Vector2(-tangent.y, tangent.x).normalize();

      // Left and right bank coordinates
      const leftX = pt.x + normal.x * halfWidth;
      const leftZ = pt.y + normal.y * halfWidth;
      const rightX = pt.x - normal.x * halfWidth;
      const rightZ = pt.y - normal.y * halfWidth;

      // Riverbed sits at y = -0.85
      bedPositions.push(leftX, -0.85, leftZ);
      bedPositions.push(rightX, -0.85, rightZ);

      // Water surface sits at y = -0.25 (below ground level 0)
      waterPositions.push(leftX, -0.25, leftZ);
      waterPositions.push(rightX, -0.25, rightZ);

      uvs.push(0, t * 12);
      uvs.push(1, t * 12);

      if (i < segments) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    // 1. Dark gravel riverbed
    riverBedGeo.setAttribute('position', new THREE.Float32BufferAttribute(bedPositions, 3));
    riverBedGeo.setIndex(indices);
    riverBedGeo.computeVertexNormals();
    const bedMat = new THREE.MeshStandardMaterial({
      color: 0x162218,
      roughness: 0.95,
      metalness: 0.1
    });
    const riverBed = new THREE.Mesh(riverBedGeo, bedMat);
    riverBed.receiveShadow = true;
    this.scene.add(riverBed);

    // 2. Animated translucent reflective water plane
    waterGeo.setAttribute('position', new THREE.Float32BufferAttribute(waterPositions, 3));
    waterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    waterGeo.setIndex(indices);
    waterGeo.computeVertexNormals();

    // Procedural water caustics / foam texture
    const waterCanvas = document.createElement('canvas');
    waterCanvas.width = 256;
    waterCanvas.height = 256;
    const wCtx = waterCanvas.getContext('2d');
    wCtx.fillStyle = '#1e758a';
    wCtx.fillRect(0, 0, 256, 256);

    // Foam highlights
    wCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    wCtx.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      wCtx.beginPath();
      wCtx.arc(Math.random() * 256, Math.random() * 256, Math.random() * 35 + 10, 0, Math.PI * 2);
      wCtx.stroke();
    }

    this.waterTexture = new THREE.CanvasTexture(waterCanvas);
    this.waterTexture.wrapS = THREE.RepeatWrapping;
    this.waterTexture.wrapT = THREE.RepeatWrapping;
    this.waterTexture.repeat.set(2, 8);

    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x229bb3,
      map: this.waterTexture,
      roughness: 0.12,
      metalness: 0.25,
      transparent: true,
      opacity: 0.82
    });

    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // 3. Riverbank shoreline pebble edges
    this.buildRiverbanks();
  }

  buildRiverbanks() {
    const pebbleGeo = new THREE.DodecahedronGeometry(0.7, 1);
    const pebbleMat = new THREE.MeshStandardMaterial({
      color: 0x475549,
      roughness: 0.9,
      flatShading: true
    });

    const pebbleGroup = new THREE.Group();
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const pt = this.riverCurve.getPoint(t);
      const tangent = this.riverCurve.getTangent(t);
      const normal = new THREE.Vector2(-tangent.y, tangent.x).normalize();

      // Place pebbles along left and right banks
      for (let side of [-1, 1]) {
        if (Math.random() < 0.65) {
          const dist = this.riverWidth / 2 + (Math.random() * 2 - 0.5);
          const px = pt.x + normal.x * dist * side;
          const pz = pt.y + normal.y * dist * side;

          const stone = new THREE.Mesh(pebbleGeo, pebbleMat);
          stone.position.set(px, 0.1, pz);
          const s = 0.5 + Math.random() * 0.9;
          stone.scale.set(s * 1.3, s * 0.6, s * 1.1);
          stone.rotation.set(Math.random(), Math.random(), Math.random());
          pebbleGroup.add(stone);
        }
      }
    }
    this.scene.add(pebbleGroup);
  }

  // --- 4. Strategic Military Bridges ---
  buildBridges() {
    this.bridgeMeshes = [];

    const plankMat = new THREE.MeshStandardMaterial({
      color: 0x5a3e26, // Weathered oak timber
      roughness: 0.85,
      metalness: 0.1
    });

    const stoneArchMat = new THREE.MeshStandardMaterial({
      color: 0x4a535c, // Riverbed granite support
      roughness: 0.9,
      metalness: 0.15
    });

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x3d2b1c, // Heavy log guardrails
      roughness: 0.9
    });

    for (let b of this.bridges) {
      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.copy(b.pos);
      bridgeGroup.rotation.y = b.angle;

      // 1. Deck Floor (Heavy timber planks)
      const deckGeo = new THREE.BoxGeometry(b.width, 0.45, b.length);
      const deck = new THREE.Mesh(deckGeo, plankMat);
      deck.position.y = 0;
      deck.castShadow = true;
      deck.receiveShadow = true;
      bridgeGroup.add(deck);

      // Subtle cross-plank grooves
      const plankCount = Math.floor(b.length / 1.2);
      for (let p = 0; p < plankCount; p++) {
        const pz = -b.length / 2 + p * 1.2 + 0.6;
        const lineGeo = new THREE.BoxGeometry(b.width - 0.2, 0.05, 0.12);
        const line = new THREE.Mesh(lineGeo, railMat);
        line.position.set(0, 0.23, pz);
        bridgeGroup.add(line);
      }

      // 2. Stone Abutments / Foundation Pillars
      for (let pz of [-b.length * 0.35, 0, b.length * 0.35]) {
        const pillarGeo = new THREE.CylinderGeometry(1.4, 1.8, 4.0, 8);
        const pillar = new THREE.Mesh(pillarGeo, stoneArchMat);
        pillar.position.set(0, -1.8, pz);
        pillar.castShadow = true;
        bridgeGroup.add(pillar);
      }

      // 3. Wooden Guardrails on both sides
      for (let side of [-1, 1]) {
        const rx = (b.width / 2 - 0.3) * side;

        // Long top rail
        const railBarGeo = new THREE.BoxGeometry(0.3, 0.3, b.length);
        const railBar = new THREE.Mesh(railBarGeo, railMat);
        railBar.position.set(rx, 1.05, 0);
        railBar.castShadow = true;
        bridgeGroup.add(railBar);

        // Vertical posts
        const postCount = 7;
        for (let j = 0; j < postCount; j++) {
          const pz = -b.length / 2 + (j / (postCount - 1)) * b.length;
          const postGeo = new THREE.BoxGeometry(0.35, 1.3, 0.35);
          const post = new THREE.Mesh(postGeo, railMat);
          post.position.set(rx, 0.65, pz);
          post.castShadow = true;
          bridgeGroup.add(post);
        }
      }

      // 4. Tactical Bridge Entry Markers (Chevron striped posts)
      const markerGeo = new THREE.CylinderGeometry(0.25, 0.25, 2.2, 8);
      const markerMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
      for (let pz of [-b.length / 2 - 0.8, b.length / 2 + 0.8]) {
        for (let side of [-1, 1]) {
          const marker = new THREE.Mesh(markerGeo, markerMat);
          marker.position.set((b.width / 2) * side, 1.1, pz);
          bridgeGroup.add(marker);
        }
      }

      this.scene.add(bridgeGroup);
      this.bridgeMeshes.push(bridgeGroup);
    }
  }

  // --- 5. Natural Dirt Roadways & Paths ---
  buildRoads() {
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x6e5843, // Earthy packed dirt / gravel
      roughness: 0.95,
      metalness: 0.05
    });

    const roadWidth = 8.5;

    for (let segPoints of this.roadSegments) {
      const curve = new THREE.SplineCurve(segPoints);
      const steps = 70;
      const roadGeo = new THREE.BufferGeometry();
      const positions = [];
      const indices = [];

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const pt = curve.getPoint(t);
        const tangent = curve.getTangent(t);
        const normal = new THREE.Vector2(-tangent.y, tangent.x).normalize();

        const lx = pt.x + normal.x * (roadWidth / 2);
        const lz = pt.y + normal.y * (roadWidth / 2);
        const rx = pt.x - normal.x * (roadWidth / 2);
        const rz = pt.y - normal.y * (roadWidth / 2);

        // Sit slightly above ground
        positions.push(lx, 0.02, lz);
        positions.push(rx, 0.02, rz);

        if (i < steps) {
          const base = i * 2;
          indices.push(base, base + 1, base + 2);
          indices.push(base + 1, base + 3, base + 2);
        }
      }

      roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      roadGeo.setIndex(indices);
      roadGeo.computeVertexNormals();

      const roadMesh = new THREE.Mesh(roadGeo, roadMat);
      roadMesh.receiveShadow = true;
      this.scene.add(roadMesh);
    }
  }

  // --- 6. Instanced Forest (Trees & Foliage for 60 FPS) ---
  buildInstancedForest() {
    // 1. Pine / Conifer Tree Instanced Geometry
    // Merge trunk and 3 cone tiers into single geometry
    const pineGeo = new THREE.BufferGeometry();
    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 2.2, 7);
    trunkGeo.translate(0, 1.1, 0);

    const cone1 = new THREE.ConeGeometry(2.6, 2.8, 7);
    cone1.translate(0, 3.2, 0);
    const cone2 = new THREE.ConeGeometry(2.0, 2.5, 7);
    cone2.translate(0, 4.6, 0);
    const cone3 = new THREE.ConeGeometry(1.3, 2.2, 7);
    cone3.translate(0, 5.8, 0);

    // Merge geometries
    const pineTrunkMat = new THREE.MeshStandardMaterial({
      color: 0x483526,
      roughness: 0.9
    });
    const pineNeedleMat = new THREE.MeshStandardMaterial({
      color: 0x224920, // Deep evergreen
      roughness: 0.85,
      flatShading: true
    });

    const pineCount = 280;
    this.pineMesh = new THREE.InstancedMesh(cone1, pineNeedleMat, pineCount);
    this.pineMesh.castShadow = true;
    this.pineMesh.receiveShadow = true;

    // Separate trunk instanced mesh
    this.pineTrunkMesh = new THREE.InstancedMesh(trunkGeo, pineTrunkMat, pineCount);
    this.pineTrunkMesh.castShadow = true;

    // 2. Broadleaf / Oak Tree
    const oakCrownGeo = new THREE.DodecahedronGeometry(2.6, 1);
    const oakCrownMat = new THREE.MeshStandardMaterial({
      color: 0x3d752c, // Fresh leafy canopy
      roughness: 0.88,
      flatShading: true
    });
    const oakCount = 180;
    this.oakMesh = new THREE.InstancedMesh(oakCrownGeo, oakCrownMat, oakCount);
    this.oakMesh.castShadow = true;
    this.oakMesh.receiveShadow = true;

    // 3. Shrub / Bush Clusters
    const bushGeo = new THREE.DodecahedronGeometry(1.3, 1);
    const bushMat = new THREE.MeshStandardMaterial({
      color: 0x326227,
      roughness: 0.9,
      flatShading: true
    });
    const bushCount = 260;
    this.bushMesh = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
    this.bushMesh.castShadow = true;
    this.bushMesh.receiveShadow = true;

    // Matrix helpers
    const dummy = new THREE.Object3D();

    // Populate Pine Trees across map (clusters on outer perimeter & river valleys)
    let pineIdx = 0;
    while (pineIdx < pineCount) {
      const angle = Math.random() * Math.PI * 2;
      const r = 25 + Math.random() * (this.mapRadius - 35);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      // Avoid placing in middle of river or roads
      if (this.isPointInRiver(x, z, 5) || this.isPointOnRoad(x, z, 7)) continue;

      const scale = 0.75 + Math.random() * 0.7;
      dummy.position.set(x, 0, z);
      dummy.scale.set(scale, scale * (0.9 + Math.random() * 0.3), scale);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.updateMatrix();

      this.pineMesh.setMatrixAt(pineIdx, dummy.matrix);
      this.pineTrunkMesh.setMatrixAt(pineIdx, dummy.matrix);

      // Register collision for tree trunk
      if (pineIdx % 2 === 0) {
        this.props.addTreeObstacle(x, z, 0.85 * scale);
      }
      pineIdx++;
    }

    // Populate Oak Trees in open meadow copses
    let oakIdx = 0;
    while (oakIdx < oakCount) {
      const angle = Math.random() * Math.PI * 2;
      const r = 18 + Math.random() * (this.mapRadius - 45);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      if (this.isPointInRiver(x, z, 6) || this.isPointOnRoad(x, z, 8)) continue;

      const scale = 0.8 + Math.random() * 0.6;
      dummy.position.set(x, 2.5 * scale, z);
      dummy.scale.set(scale * 1.2, scale * 0.9, scale * 1.1);
      dummy.rotation.set(Math.random() * 0.2, Math.random() * Math.PI * 2, Math.random() * 0.2);
      dummy.updateMatrix();

      this.oakMesh.setMatrixAt(oakIdx, dummy.matrix);

      if (oakIdx % 2 === 0) {
        this.props.addTreeObstacle(x, z, 1.1 * scale);
      }
      oakIdx++;
    }

    // Populate Bushes along paths and riverbanks
    let bushIdx = 0;
    while (bushIdx < bushCount) {
      const angle = Math.random() * Math.PI * 2;
      const r = 12 + Math.random() * (this.mapRadius - 20);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      if (this.isPointInRiver(x, z, 2)) continue;

      const scale = 0.6 + Math.random() * 0.7;
      dummy.position.set(x, 0.5 * scale, z);
      dummy.scale.set(scale * 1.3, scale * 0.8, scale * 1.1);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.updateMatrix();

      this.bushMesh.setMatrixAt(bushIdx, dummy.matrix);
      bushIdx++;
    }

    this.pineMesh.instanceMatrix.needsUpdate = true;
    this.pineTrunkMesh.instanceMatrix.needsUpdate = true;
    this.oakMesh.instanceMatrix.needsUpdate = true;
    this.bushMesh.instanceMatrix.needsUpdate = true;

    this.scene.add(this.pineMesh);
    this.scene.add(this.pineTrunkMesh);
    this.scene.add(this.oakMesh);
    this.scene.add(this.bushMesh);
  }

  // --- 7. Instanced Granite Rock Boulders (Tactical Cover) ---
  buildInstancedBoulders() {
    const boulderGeo = new THREE.DodecahedronGeometry(2.0, 1);
    const boulderMat = new THREE.MeshStandardMaterial({
      color: 0x566068, // Weathered granite stone
      roughness: 0.92,
      metalness: 0.1,
      flatShading: true
    });

    const boulderCount = 140;
    this.boulderMesh = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCount);
    this.boulderMesh.castShadow = true;
    this.boulderMesh.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let bIdx = 0;

    while (bIdx < boulderCount) {
      const angle = Math.random() * Math.PI * 2;
      const r = 20 + Math.random() * (this.mapRadius - 30);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      if (this.isPointInRiver(x, z, 4) || this.isPointOnRoad(x, z, 6)) continue;

      const scale = 0.7 + Math.random() * 1.1;
      dummy.position.set(x, 1.2 * scale - 0.2, z);
      dummy.scale.set(scale * (1.0 + Math.random() * 0.5), scale * 0.8, scale * (1.0 + Math.random() * 0.4));
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      dummy.updateMatrix();

      this.boulderMesh.setMatrixAt(bIdx, dummy.matrix);

      // Register solid rock cover in PropManager
      this.props.addRockBoulder(x, z, 1.8 * scale);
      bIdx++;
    }

    this.boulderMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.boulderMesh);
  }

  // --- 8. Tactical Outposts, Watchtowers & Bunkers ---
  buildTacticalOutposts() {
    const outpostPositions = [
      { x: -140, z: -35, name: 'WEST HILL OBSERVATION POST' },
      { x: 130, z: -40, name: 'EAST RIDGE COMMAND' },
      { x: -50, z: 95, name: 'SOUTH FOREST BUNKER' },
      { x: 60, z: -115, name: 'NORTH DEFENSE OUTPOST' }
    ];

    for (let op of outpostPositions) {
      this.buildWatchtower(op.x, op.z);
      this.buildSandbagNest(op.x + 8, op.z + 4);
    }
  }

  buildWatchtower(x, z) {
    const towerGroup = new THREE.Group();
    towerGroup.position.set(x, 0, z);

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x4d3824,
      roughness: 0.9
    });

    // 4 Heavy timber leg stilts
    for (let lx of [-2.5, 2.5]) {
      for (let lz of [-2.5, 2.5]) {
        const legGeo = new THREE.CylinderGeometry(0.25, 0.35, 11, 6);
        const leg = new THREE.Mesh(legGeo, woodMat);
        leg.position.set(lx, 5.5, lz);
        leg.rotation.z = lx > 0 ? 0.08 : -0.08;
        leg.castShadow = true;
        towerGroup.add(leg);
      }
    }

    // Platform cabin
    const deckGeo = new THREE.BoxGeometry(6.2, 0.4, 6.2);
    const deck = new THREE.Mesh(deckGeo, woodMat);
    deck.position.y = 10.8;
    deck.castShadow = true;
    towerGroup.add(deck);

    // Cabin roof
    const roofGeo = new THREE.ConeGeometry(5.2, 2.4, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, woodMat);
    roof.position.y = 14.2;
    roof.castShadow = true;
    towerGroup.add(roof);

    // Glowing military spotlight
    const spotGeo = new THREE.CylinderGeometry(0.5, 0.7, 0.8, 8);
    spotGeo.rotateX(Math.PI / 2);
    const spotMat = new THREE.MeshBasicMaterial({ color: 0x38dbff });
    const spot = new THREE.Mesh(spotGeo, spotMat);
    spot.position.set(0, 11.4, 2.6);
    towerGroup.add(spot);

    this.scene.add(towerGroup);

    // Register tower base as solid obstacle
    this.props.addHeavyCover('metal-box', x, z, 0);
  }

  buildSandbagNest(x, z) {
    const sandbagMat = new THREE.MeshStandardMaterial({
      color: 0x8a7b64,
      roughness: 0.95
    });

    const nestGroup = new THREE.Group();
    nestGroup.position.set(x, 0, z);

    for (let a = 0; a < 5; a++) {
      const angle = (a / 4) * Math.PI - Math.PI / 2;
      const bx = Math.cos(angle) * 3.5;
      const bz = Math.sin(angle) * 3.5;
      const bagGeo = new THREE.BoxGeometry(1.4, 0.7, 0.8);
      const bag = new THREE.Mesh(bagGeo, sandbagMat);
      bag.position.set(bx, 0.35, bz);
      bag.rotation.y = -angle;
      bag.castShadow = true;
      nestGroup.add(bag);
    }

    this.scene.add(nestGroup);
  }

  // --- 9. Tactical Barrels & Dynamic Battlefield Props ---
  populateStrategicProps() {
    // Strategic explosive barrel clusters placed near bridges and outposts
    const barrelClusters = [
      // Near North Bridge
      { x: -95, z: -52 },
      { x: -93, z: -50 },
      { x: -115, z: -68 },
      // Near Central Bridge
      { x: -22, z: -10 },
      { x: -20, z: -8 },
      { x: 8, z: 8 },
      { x: 10, z: 10 },
      // Near South Bridge
      { x: 74, z: 58 },
      { x: 96, z: 72 },
      // Outpost supply points
      { x: -132, z: -30 },
      { x: 138, z: -35 },
      { x: -42, z: 102 },
      { x: 68, z: -110 },
      // Ambient combat chokepoints
      { x: -50, z: -80 },
      { x: 50, z: 70 },
      { x: -70, z: 40 },
      { x: 70, z: -40 }
    ];

    for (let bp of barrelClusters) {
      this.props.addExplosiveBarrel(bp.x, bp.z);
    }

    // Concrete barricades guarding bridge entries
    const bridgeFences = [
      { x: -120, z: -62, rot: 0.88 },
      { x: -88, z: -45, rot: 0.88 },
      { x: -28, z: -8, rot: 0.92 },
      { x: 6, z: 12, rot: 0.92 },
      { x: 72, z: 55, rot: 0.94 },
      { x: 100, z: 78, rot: 0.94 }
    ];

    for (let bf of bridgeFences) {
      this.props.addConcreteFence(bf.x, bf.z, bf.rot);
    }
  }

  // --- Spatial Query Helpers ---
  isPointInRiver(x, z, extraMargin = 0) {
    const halfW = this.riverWidth / 2 + extraMargin;
    // Check distance to spline
    let minDist = Infinity;
    const samples = 35;
    for (let i = 0; i <= samples; i++) {
      const pt = this.riverCurve.getPoint(i / samples);
      const d = Math.hypot(x - pt.x, z - pt.y);
      if (d < minDist) minDist = d;
    }
    return minDist < halfW;
  }

  isPointOnBridge(x, z) {
    for (let b of this.bridges) {
      const dx = x - b.pos.x;
      const dz = z - b.pos.z;
      // Rotate by -b.angle
      const cos = Math.cos(-b.angle);
      const sin = Math.sin(-b.angle);
      const localX = dx * cos - dz * sin;
      const localZ = dx * sin + dz * cos;

      if (Math.abs(localX) <= b.width / 2 && Math.abs(localZ) <= b.length / 2 + 1.5) {
        return true;
      }
    }
    return false;
  }

  isPointOnRoad(x, z, tolerance = 5) {
    for (let seg of this.roadSegments) {
      for (let i = 0; i < seg.length - 1; i++) {
        const p1 = seg[i];
        const p2 = seg[i + 1];
        const dist = this.distToSegment(x, z, p1.x, p1.y, p2.x, p2.y);
        if (dist < tolerance) return true;
      }
    }
    return false;
  }

  distToSegment(px, pz, x1, z1, x2, z2) {
    const l2 = (x2 - x1) ** 2 + (z2 - z1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, pz - z1);
    let t = ((px - x1) * (x2 - x1) + (pz - z1) * (z2 - z1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), pz - (z1 + t * (z2 - z1)));
  }

  // --- Real-Time Update (Water Wave Animation) ---
  update(dt) {
    this.waterTime += dt;
    if (this.waterTexture) {
      this.waterTexture.offset.y = (this.waterTime * 0.08) % 1.0;
      this.waterTexture.offset.x = Math.sin(this.waterTime * 0.5) * 0.02;
    }
  }

  // --- Minimap Topographic Radar Rendering ---
  drawMinimapTopology(ctx, cx, cy, scale) {
    // 1. Natural meadow green terrain background
    ctx.fillStyle = '#18331b';
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.fill();

    // 2. Dirt Roadways
    ctx.strokeStyle = '#5a4635';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let seg of this.roadSegments) {
      ctx.beginPath();
      for (let i = 0; i < seg.length; i++) {
        const sx = cx + seg[i].x * scale;
        const sy = cy + seg[i].y * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // 3. Winding River (Glowing Tactical Blue)
    ctx.strokeStyle = '#1ba8c2';
    ctx.lineWidth = this.riverWidth * scale;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const pt = this.riverCurve.getPoint(i / 30);
      const rx = cx + pt.x * scale;
      const ry = cy + pt.y * scale;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();

    // 4. Strategic Bridges (Brown / Gold rectangles across river)
    for (let b of this.bridges) {
      const bx = cx + b.pos.x * scale;
      const by = cy + b.pos.z * scale;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(b.angle);

      // Bridge deck
      ctx.fillStyle = '#ffaa00';
      const bw = b.width * scale * 1.2;
      const bl = b.length * scale;
      ctx.fillRect(-bw / 2, -bl / 2, bw, bl);

      // Rails
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-bw / 2, -bl / 2, 1.5, bl);
      ctx.fillRect(bw / 2 - 1.5, -bl / 2, 1.5, bl);

      ctx.restore();
    }
  }
}
