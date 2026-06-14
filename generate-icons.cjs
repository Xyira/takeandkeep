const sharp = require('sharp');
const path = require('path');

const LOGO = path.join(__dirname, 'src', 'assets', 'logo.png');
const RES = path.join(__dirname, 'android', 'app', 'src', 'main', 'res');

// Legacy ic_launcher sizes (square icons)
const LAUNCHER_SIZES = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
};

// Adaptive icon foreground sizes (108dp with padding)
const FOREGROUND_SIZES = {
  'mipmap-mdpi': 108,
  'mipmap-hdpi': 162,
  'mipmap-xhdpi': 216,
  'mipmap-xxhdpi': 324,
  'mipmap-xxxhdpi': 432,
};

async function generate() {
  console.log('Generating Android icons from logo.png...\n');

  // 1. Legacy ic_launcher + ic_launcher_round (same image, Android handles rounding)
  for (const [dir, size] of Object.entries(LAUNCHER_SIZES)) {
    const outDir = path.join(RES, dir);

    await sharp(LOGO)
      .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .png()
      .toFile(path.join(outDir, 'ic_launcher.png'));

    await sharp(LOGO)
      .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .png()
      .toFile(path.join(outDir, 'ic_launcher_round.png'));

    console.log(`✓ ${dir}: ic_launcher + ic_launcher_round (${size}x${size})`);
  }

  // 2. Adaptive foreground (logo centered with padding on white bg)
  for (const [dir, size] of Object.entries(FOREGROUND_SIZES)) {
    const outDir = path.join(RES, dir);
    const logoSize = Math.round(size * 0.66); // Logo fills ~66% of the canvas

    await sharp(LOGO)
      .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .extend({
        top: Math.round((size - logoSize) / 2),
        bottom: Math.round((size - logoSize) / 2),
        left: Math.round((size - logoSize) / 2),
        right: Math.round((size - logoSize) / 2),
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .png()
      .toFile(path.join(outDir, 'ic_launcher_foreground.png'));

    console.log(`✓ ${dir}: ic_launcher_foreground (${size}x${size})`);
  }

  console.log('\n✅ All icons generated!');
}

generate().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
