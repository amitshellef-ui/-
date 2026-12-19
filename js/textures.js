import * as THREE from 'three';

function createCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d'), size };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// טקסטורת קורות עץ (לבתים, מזח וגדרות)
export function createWoodTextures(baseHex = '#6e472b', darkHex = '#3e2715', repeat = 2) {
  const { canvas, ctx, size } = createCanvas(256);
  const bump = createCanvas(256);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, size, size);

  const plankHeight = size / 6;
  for (let i = 0; i < 6; i++) {
    const y = i * plankHeight;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, size, plankHeight);

    for (let j = 0; j < 28; j++) {
      const ly = y + Math.random() * plankHeight;
      ctx.fillStyle = darkHex;
      ctx.globalAlpha = Math.random() * 0.18;
      ctx.fillRect(0, ly, size, 1 + Math.random() * 2);

      bump.ctx.fillStyle = Math.random() > 0.5 ? '#a0a0a0' : '#555555';
      bump.ctx.globalAlpha = 0.25;
      bump.ctx.fillRect(0, ly, size, 1.5);
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1f1209';
    ctx.fillRect(0, y, size, 3);
    bump.ctx.globalAlpha = 1;
    bump.ctx.fillStyle = '#000000';
    bump.ctx.fillRect(0, y, size, 4);
  }

  return {
    map: finalizeTexture(canvas, repeat, repeat, true),
    bumpMap: finalizeTexture(bump.canvas, repeat, repeat, false)
  };
}

// טקסטורת בטון עם סדקים וגרגירים (לבונקר)
export function createConcreteTextures(repeat = 3) {
  const { canvas, ctx, size } = createCanvas(256);
  const bump = createCanvas(256);

  ctx.fillStyle = '#6c706b';
  ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + Math.random() * 4;
    const shade = Math.random() > 0.5 ? '#888c85' : '#4a4e49';
    ctx.fillStyle = shade;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(x, y, w, w);

    bump.ctx.fillStyle = Math.random() > 0.5 ? '#b0b0b0' : '#404040';
    bump.ctx.globalAlpha = 0.25;
    bump.ctx.fillRect(x, y, w, w);
  }

  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#30332f';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size / 2);
  ctx.strokeRect(0, size / 2, size, size / 2);

  return {
    map: finalizeTexture(canvas, repeat, repeat, true),
    bumpMap: finalizeTexture(bump.canvas, repeat, repeat, false)
  };
}

// טקסטורת אבן / רעפים
export function createStoneTextures(baseHex = '#78716c', repeat = 2) {
  const { canvas, ctx, size } = createCanvas(256);
  const bump = createCanvas(256);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#333333';
  bump.ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cw / 2;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const tone = 80 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${tone + 12}, ${tone + 6}, ${tone})`;
      ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);

      bump.ctx.fillStyle = `rgb(${150 + Math.random() * 80}, ${150 + Math.random() * 80}, ${150 + Math.random() * 80})`;
      bump.ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
    }
  }

  return {
    map: finalizeTexture(canvas, repeat, repeat, true),
    bumpMap: finalizeTexture(bump.canvas, repeat, repeat, false)
  };
}

// טקסטורת בליטה לקרקע
export function createGroundDetailBump(repeat = 28) {
  const { canvas, ctx, size } = createCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4500; i++) {
    const v = 60 + Math.floor(Math.random() * 140);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  return finalizeTexture(canvas, repeat, repeat, false);
}