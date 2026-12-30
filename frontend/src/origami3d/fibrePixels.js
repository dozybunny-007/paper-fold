export function fibrePixels(size = 1024) {
  const c = typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size); g.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * size, y = rnd() * size, a = rnd() * 6.283, l = 14 + rnd() * 60, b = (rnd() - .5) * 1.6, w = .7 + rnd() * 1.9, up = rnd() < .56; g.strokeStyle = up ? `rgba(255,255,255,${.05 + rnd() * .13})` : `rgba(0,0,0,${.05 + rnd() * .11})`; g.lineWidth = w;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { const X = x + ox, Y = y + oy; if (X < -80 || Y < -80 || X > size + 80 || Y > size + 80) continue; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * l * .5, Y + Math.sin(a) * l * .5, X + Math.cos(a + b) * l, Y + Math.sin(a + b) * l); g.stroke(); }
  }
  const px = g.getImageData(0, 0, size, size).data, n = size * size, H = new Float32Array(n), M = size - 1; for (let i = 0; i < n; i++) H[i] = px[i * 4] / 255 - .5;
  const blur = (A, r) => { const t = new Float32Array(n), o = new Float32Array(n), w = 1 / (2 * r + 1); for (let y = 0; y < size; y++) { let q = 0; for (let k = -r; k <= r; k++) q += A[y * size + (k & M)]; for (let x = 0; x < size; x++) { t[y * size + x] = q * w; q += A[y * size + ((x + r + 1) & M)] - A[y * size + ((x - r) & M)]; } } for (let x = 0; x < size; x++) { let q = 0; for (let k = -r; k <= r; k++) q += t[(k & M) * size + x]; for (let y = 0; y < size; y++) { o[y * size + x] = q * w; q += t[((y + r + 1) & M) * size + x] - t[((y - r) & M) * size + x]; } } return o; };
  const noise = Float32Array.from({ length: n }, () => rnd() - .5), fine = blur(noise, 1), pulp = blur(blur(noise, 9), 9), cloud = blur(blur(noise, 40), 40), out = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) H[i] = H[i] * 1.0 + fine[i] * .5 + pulp[i] * 7 + cloud[i] * 22;
  const K = blur(H, 1); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x, dx = K[y * size + ((x + 1) & M)] - K[y * size + ((x - 1) & M)], dy = K[((y + 1) & M) * size + x] - K[((y - 1) & M) * size + x], q = v => Math.max(0, Math.min(255, Math.round(127.5 + v * 127.5))); out[i * 4] = q(dx * 2); out[i * 4 + 1] = q(dy * 2); out[i * 4 + 2] = q(K[i] * 1.6); out[i * 4 + 3] = q(cloud[i] * 40); }
  return out;
}
