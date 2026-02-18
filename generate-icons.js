const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

function drawIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Create gradient
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#667eea');
  gradient.addColorStop(1, '#764ba2');

  // Background circle
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Download arrow
  ctx.strokeStyle = 'white';
  ctx.lineWidth = Math.max(2, size / 16);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Vertical line
  ctx.beginPath();
  ctx.moveTo(size / 2, size * 0.25);
  ctx.lineTo(size / 2, size * 0.7);
  ctx.stroke();

  // Arrow head
  ctx.beginPath();
  ctx.moveTo(size * 0.35, size * 0.55);
  ctx.lineTo(size / 2, size * 0.7);
  ctx.lineTo(size * 0.65, size * 0.55);
  ctx.stroke();

  // Base line
  ctx.beginPath();
  ctx.moveTo(size * 0.3, size * 0.8);
  ctx.lineTo(size * 0.7, size * 0.8);
  ctx.stroke();

  return canvas;
}

// Generate icons
const sizes = [16, 32, 48, 128];
const iconsDir = path.join(__dirname, '../icons');

// Ensure icons directory exists
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

sizes.forEach(size => {
  const canvas = drawIcon(size);
  const buffer = canvas.toBuffer('image/png');
  const filename = path.join(iconsDir, `icon${size}.png`);
  fs.writeFileSync(filename, buffer);
  console.log(`Generated ${filename}`);
});

console.log('All icons generated successfully!');
