import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTexturePack {
  asphaltHighway: THREE.CanvasTexture;
  asphaltRural: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  groundDesert: THREE.CanvasTexture;
  farmPatch: THREE.CanvasTexture;
  buildingFacades: THREE.CanvasTexture[];
  speedBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const created: THREE.Texture[] = [];

  // 1. Highway Asphalt (lanes + shoulders + worn tire tracks)
  const [hwC, hwCtx] = makeCanvas(512, 512);
  hwCtx.fillStyle = '#33363b';
  hwCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const v = 38 + Math.floor(Math.random() * 28);
    hwCtx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    hwCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Subtle worn tire lanes
  hwCtx.fillStyle = 'rgba(20, 22, 26, 0.25)';
  hwCtx.fillRect(88, 0, 74, 512);
  hwCtx.fillRect(350, 0, 74, 512);
  // White shoulder lines
  hwCtx.fillStyle = '#e5e7eb';
  hwCtx.fillRect(22, 0, 12, 512);
  hwCtx.fillRect(478, 0, 12, 512);
  // Amber Egyptian center dashed line
  hwCtx.fillStyle = '#f59e0b';
  for (let y = 12; y < 512; y += 108) {
    hwCtx.fillRect(249, y, 14, 64);
  }
  const asphaltHighway = configureTexture(hwC, 1, 1, true, maxAnisotropy);
  created.push(asphaltHighway);

  // 2. Rural road (slightly dusty worn asphalt)
  const [ruC, ruCtx] = makeCanvas(512, 512);
  ruCtx.fillStyle = '#4a4741';
  ruCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const r = 64 + Math.floor(Math.random() * 34);
    ruCtx.fillStyle = `rgba(${r + 8},${r + 2},${r - 6},0.55)`;
    ruCtx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
  }
  // Sandy dusty edges
  const gradL = ruCtx.createLinearGradient(0, 0, 75, 0);
  gradL.addColorStop(0, 'rgba(182, 152, 108, 0.72)');
  gradL.addColorStop(1, 'rgba(182, 152, 108, 0)');
  ruCtx.fillStyle = gradL;
  ruCtx.fillRect(0, 0, 75, 512);
  const gradR = ruCtx.createLinearGradient(437, 0, 512, 0);
  gradR.addColorStop(0, 'rgba(182, 152, 108, 0)');
  gradR.addColorStop(1, 'rgba(182, 152, 108, 0.72)');
  ruCtx.fillStyle = gradR;
  ruCtx.fillRect(437, 0, 75, 512);
  ruCtx.fillStyle = 'rgba(235, 228, 210, 0.65)';
  for (let y = 20; y < 512; y += 128) {
    ruCtx.fillRect(252, y, 8, 48);
  }
  const asphaltRural = configureTexture(ruC, 1, 1, true, maxAnisotropy);
  created.push(asphaltRural);

  // 3. Asphalt micro-bump map
  const [abC, abCtx] = makeCanvas(256, 256);
  abCtx.fillStyle = '#808080';
  abCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const v = 90 + Math.floor(Math.random() * 85);
    abCtx.fillStyle = `rgb(${v},${v},${v})`;
    abCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = configureTexture(abC, 2, 2, false, maxAnisotropy);
  created.push(asphaltBump);

  // 4. Ismailia Desert & Warm Sand Ground
  const [gdC, gdCtx] = makeCanvas(512, 512);
  gdCtx.fillStyle = '#c8aa7a';
  gdCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const d = Math.floor((Math.random() - 0.5) * 28);
    gdCtx.fillStyle = `rgb(${200 + d},${170 + d},${122 + Math.floor(d * 0.8)})`;
    gdCtx.fillRect(Math.random() * 512, Math.random() * 512, 4, 2);
  }
  // Subtle wind ripples
  gdCtx.strokeStyle = 'rgba(155, 125, 82, 0.18)';
  gdCtx.lineWidth = 2;
  for (let y = 12; y < 512; y += 28) {
    gdCtx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      gdCtx.lineTo(x, y + Math.sin((x + y) * 0.04) * 5);
    }
    gdCtx.stroke();
  }
  const groundDesert = configureTexture(gdC, 42, 42, true, maxAnisotropy);
  created.push(groundDesert);

  // 5. Nile / Ismailia green agricultural farmland texture
  const [fmC, fmCtx] = makeCanvas(256, 256);
  fmCtx.fillStyle = '#4e6f35';
  fmCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 10) {
    fmCtx.fillStyle = y % 20 === 0 ? 'rgba(62, 92, 40, 0.55)' : 'rgba(98, 130, 58, 0.45)';
    fmCtx.fillRect(0, y, 256, 5);
  }
  for (let i = 0; i < 2000; i++) {
    fmCtx.fillStyle = Math.random() > 0.5 ? 'rgba(125, 148, 70, 0.25)' : 'rgba(42, 64, 28, 0.28)';
    fmCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const farmPatch = configureTexture(fmC, 2, 2, true, maxAnisotropy);
  created.push(farmPatch);

  // 6. Authentic Egyptian building facades with Arabic shopfronts
  const facadePalettes = [
    { wall: '#dfd0b4', trim: '#b49c74', shutter: '#2d5a4f', shopBg: '#1e3a8a', shopText: 'بقالة الأمل' },
    { wall: '#d6a481', trim: '#a97455', shutter: '#3b4a5e', shopBg: '#991b1b', shopText: 'كافيه النيل' },
    { wall: '#e4dfd3', trim: '#b9b2a1', shutter: '#4f3a2a', shopBg: '#065f46', shopText: 'صيدلية الشفاء' },
    { wall: '#d8c29d', trim: '#a28c66', shutter: '#1e3a5f', shopBg: '#92400e', shopText: 'ميكانيكي الفتح' },
  ];
  const buildingFacades = facadePalettes.map((pal) => {
    const [bc, ctx] = makeCanvas(256, 512);
    ctx.fillStyle = pal.wall;
    ctx.fillRect(0, 0, 256, 512);

    // Subtle plaster texture
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(90,70,45,0.07)';
      ctx.fillRect(Math.random() * 256, Math.random() * 512, 3, 3);
    }
    // Horizontal floor bands
    ctx.fillStyle = pal.trim;
    for (let y = 96; y < 410; y += 92) {
      ctx.fillRect(0, y, 256, 8);
    }
    // Windows + Egyptian wooden shutters (شيش)
    for (let row = 0; row < 4; row++) {
      const wy = 24 + row * 92;
      for (let col = 0; col < 3; col++) {
        const wx = 22 + col * 80;
        ctx.fillStyle = '#24303c';
        ctx.fillRect(wx, wy, 48, 56);
        // Shutters
        ctx.fillStyle = pal.shutter;
        ctx.fillRect(wx - 6, wy, 10, 56);
        ctx.fillRect(wx + 44, wy, 10, 56);
        // Warm subtle curtain/reflection
        ctx.fillStyle = 'rgba(255, 224, 165, 0.25)';
        ctx.fillRect(wx + 4, wy + 4, 16, 46);
        // Balcony rail line
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx - 10, wy + 48, 68, 4);
      }
    }
    // Ground-floor Arabic shopfront
    ctx.fillStyle = '#27272a';
    ctx.fillRect(0, 412, 256, 100);
    // Shop roller shutter / doorway
    ctx.fillStyle = '#52525b';
    ctx.fillRect(16, 444, 110, 68);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(142, 444, 96, 68);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.fillRect(150, 452, 80, 40);
    // Arabic Signboard
    ctx.fillStyle = pal.shopBg;
    ctx.fillRect(10, 406, 236, 34);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 408, 232, 30);
    ctx.fillStyle = '#fffbeb';
    ctx.font = 'bold 20px "Cairo", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pal.shopText, 128, 424);

    const tex = configureTexture(bc, 1, 1, true, maxAnisotropy);
    created.push(tex);
    return tex;
  });

  // 7. Egyptian black-and-yellow striped speed bump
  const [sbC, sbCtx] = makeCanvas(256, 64);
  sbCtx.fillStyle = '#18181b';
  sbCtx.fillRect(0, 0, 256, 64);
  sbCtx.fillStyle = '#eab308';
  for (let x = -32; x < 288; x += 48) {
    sbCtx.beginPath();
    sbCtx.moveTo(x, 0);
    sbCtx.lineTo(x + 24, 0);
    sbCtx.lineTo(x + 42, 64);
    sbCtx.lineTo(x + 18, 64);
    sbCtx.closePath();
    sbCtx.fill();
  }
  const speedBump = configureTexture(sbC, 2, 1, true, maxAnisotropy);
  created.push(speedBump);

  // 8. Soft radial contact shadow
  const [csC, csCtx] = makeCanvas(128, 128);
  const g = csCtx.createRadialGradient(64, 64, 14, 64, 64, 60);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  g.addColorStop(0.65, 'rgba(0, 0, 0, 0.28)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csCtx.fillStyle = g;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csC);
  contactShadow.needsUpdate = true;
  created.push(contactShadow);

  // 9. Suez Canal shimmering water texture
  const [wtC, wtCtx] = makeCanvas(256, 256);
  wtCtx.fillStyle = '#135e73';
  wtCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    wtCtx.fillStyle = Math.random() > 0.45 ? 'rgba(92, 185, 206, 0.22)' : 'rgba(10, 56, 72, 0.28)';
    wtCtx.fillRect(Math.random() * 256, Math.random() * 256, 18 + Math.random() * 24, 3);
  }
  const water = configureTexture(wtC, 8, 22, true, maxAnisotropy);
  created.push(water);

  return {
    asphaltHighway,
    asphaltRural,
    asphaltBump,
    groundDesert,
    farmPatch,
    buildingFacades,
    speedBump,
    contactShadow,
    water,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}

/** Create crisp Arabic Egyptian highway sign texture */
export function createArabicSignTexture(title: string, sub?: string, bg = '#0f5c3e', border = '#f8fafc'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 168);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px "Cairo", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, sub ? 76 : 98);

  if (sub) {
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 30px "Cairo", Arial, sans-serif';
    ctx.fillText(sub, 256, 134);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
