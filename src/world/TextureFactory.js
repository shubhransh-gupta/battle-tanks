/**
 * TextureFactory.js - Procedural PBR Canvas Textures for Realistic Surfaces
 */
import * as THREE from 'three';

export class TextureFactory {
  static createAsphaltTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#3a3e45';
    ctx.fillRect(0, 0, 512, 512);

    // Aggregate asphalt grain
    for (let i = 0; i < 14000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 45 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle tire wear tracks
    ctx.fillStyle = 'rgba(15, 16, 18, 0.25)';
    ctx.fillRect(90, 0, 75, 512);
    ctx.fillRect(345, 0, 75, 512);

    // Yellow double center line
    ctx.fillStyle = '#e6a817';
    ctx.fillRect(248, 0, 5, 512);
    ctx.fillRect(259, 0, 5, 512);

    // White dashed edge lines
    ctx.fillStyle = '#d8dde3';
    for (let y = 0; y < 512; y += 64) {
      ctx.fillRect(18, y, 6, 36);
      ctx.fillRect(488, y, 6, 36);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  static createGrassTerrainTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#477835';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = Math.random() * 10 + 2;
      const tones = ['#3f6e2f', '#4e843b', '#5a9444', '#467835', '#628f3f', '#386129'];
      ctx.fillStyle = tones[Math.floor(Math.random() * tones.length)];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine soil & grass blades
    for (let i = 0; i < 3000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() < 0.4 ? 'rgba(65,52,36,0.45)' : 'rgba(90,130,55,0.35)';
      ctx.fillRect(x, y, 2, 4);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  static createSandTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#d6be8a';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 5000; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const v = Math.random() < 0.5 ? '#c4aa74' : '#e4cfa0';
      ctx.fillStyle = v;
      ctx.fillRect(x, y, 2, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  static createBuildingFacadeTexture(accentHex = '#00e5ff') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1b2029';
    ctx.fillRect(0, 0, 256, 512);

    // Concrete horizontal bands
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = '#262d38';
      ctx.fillRect(0, y, 256, 6);

      // Lit & unlit office windows
      for (let x = 14; x < 242; x += 28) {
        const lit = Math.random() < 0.58;
        if (lit) {
          ctx.fillStyle = Math.random() < 0.25 ? accentHex : '#ffe6b0';
        } else {
          ctx.fillStyle = '#0e131a';
        }
        ctx.fillRect(x, y + 10, 18, 16);
      }
    }

    // Neon roof trim
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 256, 8);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  static createBrushedMetalTexture(baseHex = '#2a3038') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    // Brushed streaks & rivets
    for (let i = 0; i < 600; i++) {
      const y = Math.random() * 256;
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y, 256, 1);
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 248, 248);

    // Corner rivets
    ctx.fillStyle = 'rgba(200,210,220,0.35)';
    const pts = [14, 242];
    for (let rx of pts) {
      for (let ry of pts) {
        ctx.beginPath();
        ctx.arc(rx, ry, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  static createCockpitMFDTexture(label = 'FIRE CONTROL', primaryColor = '#00f0ff') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#031118';
    ctx.fillRect(0, 0, 256, 192);

    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, 244, 180);

    // Grid lines
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 32; x < 256; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, 186); ctx.stroke();
    }
    for (let y = 32; y < 192; y += 32) {
      ctx.beginPath(); ctx.moveTo(6, y); ctx.lineTo(250, y); ctx.stroke();
    }

    // Center reticle / radar ring
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(128, 100, 44, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(128, 100, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(74, 100); ctx.lineTo(182, 100); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(128, 46); ctx.lineTo(128, 154); ctx.stroke();

    ctx.fillStyle = primaryColor;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(label, 14, 24);
    ctx.font = '11px monospace';
    ctx.fillStyle = '#55ff99';
    ctx.fillText('APFSDS READY // 120MM', 14, 174);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}
