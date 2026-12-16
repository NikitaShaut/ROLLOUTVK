import * as THREE from "three";

export function createPlatformTexture(kind = "normal", baseHex = "#22c55e", accentHex = "#15803d") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);

  ctx.strokeStyle = "rgba(0, 0, 0, 0.18)";
  ctx.lineWidth = 2;
  for (let i = 64; i < 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  if (kind === "boost") {
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    for (let y = 40; y <= 216; y += 64) {
      ctx.beginPath();
      ctx.moveTo(128, y - 22);
      ctx.lineTo(176, y + 18);
      ctx.lineTo(80, y + 18);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === "ice") {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, 40);
    ctx.lineTo(110, 130);
    ctx.moveTo(150, 30);
    ctx.lineTo(230, 110);
    ctx.stroke();
  } else if (kind === "crumble") {
    ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, 30);
    ctx.lineTo(128, 128);
    ctx.lineTo(220, 80);
    ctx.moveTo(128, 128);
    ctx.lineTo(170, 230);
    ctx.stroke();
  } else if (kind === "finish") {
    const sq = 32;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(255,255,255,0.28)" : "rgba(0,0,0,0.22)";
        ctx.fillRect(c * sq, r * sq, sq, sq);
      }
    }
  } else {
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.arc(128, 128, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBallTexture(colorHex = "#0ea5e9", stripeHex = "#ffffff") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = stripeHex;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(0, 22, 256, 12);
  ctx.fillRect(0, 94, 256, 12);
  ctx.globalAlpha = 0.16;
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 8, 128);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
