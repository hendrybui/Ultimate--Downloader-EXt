const fs = require('fs');
const path = require('path');

// Minimal PNG file header and data for a simple colored square
// This creates a valid PNG file with a solid color
function createMinimalPNG(size, r, g, b) {
  // PNG signature
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  
  // IHDR chunk
  const ihdr = createIHDR(size, size, 8, 2); // 8-bit RGB
  
  // IDAT chunk with solid color data
  const idat = createIDAT(size, size, r, g, b);
  
  // IEND chunk
  const iend = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82]);
  
  return Buffer.concat([signature, ihdr, idat, iend]);
}

function createIHDR(width, height, bitDepth, colorType) {
  const data = Buffer.alloc(13);
  data.writeUInt32BE(width, 0);
  data.writeUInt32BE(height, 4);
  data.writeUInt8(bitDepth, 8);
  data.writeUInt8(colorType, 9);
  data.writeUInt8(0, 10); // compression
  data.writeUInt8(0, 11); // filter
  data.writeUInt8(0, 12); // interlace
  
  return createChunk('IHDR', data);
}

function createIDAT(width, height, r, g, b) {
  // Create scanlines with filter byte (0 = none)
  const scanline = Buffer.alloc(1 + width * 3);
  scanline[0] = 0; // filter type
  
  for (let i = 0; i < width; i++) {
    scanline[1 + i * 3] = r;
    scanline[1 + i * 3 + 1] = g;
    scanline[1 + i * 3 + 2] = b;
  }
  
  const imageData = Buffer.alloc(height * scanline.length);
  for (let i = 0; i < height; i++) {
    scanline.copy(imageData, i * scanline.length);
  }
  
  // Simple deflate (no compression for simplicity)
  // In a real implementation, you'd use zlib
  const compressed = zlibDeflate(imageData);
  
  return createChunk('IDAT', compressed);
}

function zlibDeflate(data) {
  // Simple zlib wrapper with no compression
  // This is a minimal implementation
  const adler = adler32(data);
  
  const zlibHeader = Buffer.from([0x78, 0x01]); // deflate, no compression
  const deflateBlock = Buffer.concat([
    Buffer.from([0x01]), // final block, no compression
    Buffer.from([0x00, 0x00, 0xff, 0xff]), // LEN and NLEN
    data,
    Buffer.from([0x00, 0x00, 0xff, 0xff]) // padding
  ]);
  
  const adlerBuffer = Buffer.alloc(4);
  adlerBuffer.writeUInt32BE(adler, 0);
  
  return Buffer.concat([zlibHeader, deflateBlock, adlerBuffer]);
}

function adler32(data) {
  let s1 = 1;
  let s2 = 0;
  
  for (let i = 0; i < data.length; i++) {
    s1 = (s1 + data[i]) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  
  return ((s2 << 16) | s1) >>> 0; // Ensure unsigned 32-bit
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  
  const typeBuffer = Buffer.from(type, 'ascii');
  
  const crc = crc32(Buffer.concat([typeBuffer, data]));
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc, 0);
  
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function crc32(data) {
  let crc = 0xFFFFFFFF;
  
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let j = 0; j < 8; j++) {
      if (crc & 1) {
        crc = (crc >>> 1) ^ 0xEDB88320;
      } else {
        crc >>>= 1;
      }
    }
  }
  
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Generate icons with gradient-like colors
const sizes = [16, 32, 48, 128];
const iconsDir = path.join(__dirname, '../icons');

// Ensure icons directory exists
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

sizes.forEach(size => {
  // Create a gradient-like effect by using different colors for different sizes
  const r = Math.floor(102 + (size / 128) * 50);
  const g = Math.floor(126 + (size / 128) * 50);
  const b = Math.floor(234 - (size / 128) * 50);
  
  const png = createMinimalPNG(size, r, g, b);
  const filename = path.join(iconsDir, `icon${size}.png`);
  fs.writeFileSync(filename, png);
  console.log(`Generated ${filename}`);
});

console.log('All placeholder icons generated successfully!');
console.log('Note: These are minimal placeholder icons. For production, use the generate-icons.html file in a browser to create better icons.');
