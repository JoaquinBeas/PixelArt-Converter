/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PixelateSettings {
  pixelSize: number; // 1 to 64
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  paletteMode: 'original' | '8bit' | '16bit' | 'gameboy' | 'pico8' | 'cga' | 'monochrome';
  ditherStrength: number; // 0 to 100
  filterMode?: 'none' | 'cyberpunk' | 'vintage' | 'sunset' | 'emerald' | 'golden' | 'noir' | 'lavender';
  filterIntensity?: number; // 0 to 100
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

// Retro Palettes
const PALETTE_GAMEBOY: RGB[] = [
  { r: 15, g: 56, b: 15 },     // #0f380f (Dark green)
  { r: 48, g: 98, b: 48 },     // #306230 (Medium dark green)
  { r: 139, g: 172, b: 15 },   // #8bac0f (Medium light green)
  { r: 155, g: 188, b: 15 }    // #9bbc0f (Light green)
];

const PALETTE_PICO8: RGB[] = [
  { r: 0, g: 0, b: 0 },         // Black
  { r: 29, g: 43, b: 83 },      // Dark blue
  { r: 126, g: 37, b: 83 },     // Dark purple
  { r: 0, g: 135, b: 81 },      // Dark green
  { r: 171, g: 82, b: 54 },     // Brown
  { r: 95, g: 87, b: 79 },      // Dark gray
  { r: 194, g: 195, b: 199 },   // Light gray
  { r: 255, g: 241, b: 232 },   // White/skin
  { r: 255, g: 0, b: 77 },      // Red
  { r: 255, g: 163, b: 0 },     // Orange
  { r: 255, g: 236, b: 39 },    // Yellow
  { r: 0, g: 228, b: 54 },      // Green
  { r: 41, g: 173, b: 255 },    // Blue
  { r: 131, g: 118, b: 156 },   // Lavender
  { r: 255, g: 119, b: 168 },   // Pink
  { r: 255, g: 204, b: 170 }    // Peach
];

const PALETTE_CGA: RGB[] = [
  { r: 0, g: 0, b: 0 },         // Black
  { r: 85, g: 255, b: 255 },    // Cyan
  { r: 255, g: 85, b: 255 },    // Magenta
  { r: 255, g: 255, b: 255 }    // White
];

const PALETTE_MONOCHROME: RGB[] = [
  { r: 0, g: 0, b: 0 },
  { r: 255, g: 255, b: 255 }
];

// Bayer 4x4 matrix for ordered dithering
const BAYER_4X4 = [
  [ 0,  8,  2, 10],
  [12,  4, 14,  6],
  [ 3, 11,  1,  9],
  [15,  7, 13,  5]
];

// Find the closest color in a custom palette
function getClosestColor(r: number, g: number, b: number, palette: RGB[]): RGB {
  let minDistance = Infinity;
  let closest = palette[0];

  for (let i = 0; i < palette.length; i++) {
    const color = palette[i];
    // Euclidean distance in RGB space
    const d = (r - color.r) ** 2 + (g - color.g) ** 2 + (b - color.b) ** 2;
    if (d < minDistance) {
      minDistance = d;
      closest = color;
    }
  }

  return closest;
}

// Convert a single color to 8-bit color space (3-3-2 bit RGB)
function quantize8Bit(r: number, g: number, b: number): RGB {
  // R: 3 bits (8 levels: 0, 36, 72, 109, 145, 182, 218, 255)
  // G: 3 bits (8 levels)
  // B: 2 bits (4 levels: 0, 85, 170, 255)
  const quantizedR = Math.round(r / 36) * 36;
  const quantizedG = Math.round(g / 36) * 36;
  const quantizedB = Math.round(b / 85) * 85;

  return {
    r: Math.min(255, Math.max(0, quantizedR)),
    g: Math.min(255, Math.max(0, quantizedG)),
    b: Math.min(255, Math.max(0, quantizedB))
  };
}

// Convert a single color to 16-bit color space (5-6-5 bit RGB)
function quantize16Bit(r: number, g: number, b: number): RGB {
  // R: 5 bits (32 levels)
  // G: 6 bits (64 levels)
  // B: 5 bits (32 levels)
  const quantizedR = Math.round(r / 8) * 8;
  const quantizedG = Math.round(g / 4) * 4;
  const quantizedB = Math.round(b / 8) * 8;

  return {
    r: Math.min(255, Math.max(0, quantizedR)),
    g: Math.min(255, Math.max(0, quantizedG)),
    b: Math.min(255, Math.max(0, quantizedB))
  };
}

/**
 * Pixelates an image and applies brightness, contrast, saturation, palette limiting, and dithering.
 * Returns a data URL of the final pixel art image.
 */
export function processImageToPixelArt(
  imgElement: HTMLImageElement,
  settings: PixelateSettings
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const origW = imgElement.naturalWidth;
      const origH = imgElement.naturalHeight;

      if (!origW || !origH) {
        reject(new Error("La imagen no tiene dimensiones válidas."));
        return;
      }

      // 1. Determine pixelated dimensions
      const pixelSize = settings.pixelSize;
      const smallW = Math.max(1, Math.floor(origW / pixelSize));
      const smallH = Math.max(1, Math.floor(origH / pixelSize));

      // 2. Create offscreen canvas for processing
      const canvas = document.createElement("canvas");
      canvas.width = smallW;
      canvas.height = smallH;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        reject(new Error("No se pudo obtener el contexto 2D del lienzo."));
        return;
      }

      // Draw original image scaled down to the small canvas
      ctx.drawImage(imgElement, 0, 0, smallW, smallH);

      // 3. Extract pixel data for adjustment and color limiting
      const imgData = ctx.getImageData(0, 0, smallW, smallH);
      const data = imgData.data;

      const brightnessVal = settings.brightness; // -100 to 100
      const contrastVal = settings.contrast; // -100 to 100
      const saturationVal = settings.saturation; // -100 to 100
      const ditherStrength = settings.ditherStrength / 100; // 0 to 1

      // Pre-calculate contrast factor
      const contrastFactor = (259 * (contrastVal + 255)) / (255 * (259 - contrastVal));
      const satFactor = (saturationVal + 100) / 100;

      for (let y = 0; y < smallH; y++) {
        for (let x = 0; x < smallW; x++) {
          const i = (y * smallW + x) * 4;
          let r = data[i];
          let g = data[i + 1];
          let b = data[i + 2];
          const a = data[i + 3];

          if (a === 0) continue; // Skip transparent pixels

          // --- Adjustments ---

          // A. Brightness (additive offset)
          if (brightnessVal !== 0) {
            r += brightnessVal;
            g += brightnessVal;
            b += brightnessVal;
          }

          // B. Contrast
          if (contrastVal !== 0) {
            r = contrastFactor * (r - 128) + 128;
            g = contrastFactor * (g - 128) + 128;
            b = contrastFactor * (b - 128) + 128;
          }

          // C. Saturation
          if (saturationVal !== 0) {
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            r = luma + satFactor * (r - luma);
            g = luma + satFactor * (g - luma);
            b = luma + satFactor * (b - luma);
          }

          // D. Filter Presets (Instagram / WhatsApp style)
          if (settings.filterMode && settings.filterMode !== 'none') {
            const origR = r;
            const origG = g;
            const origB = b;

            switch (settings.filterMode) {
              case 'cyberpunk':
                // Boost magenta/cyan: increase red and blue, shift green slightly down
                r = r * 1.25 + 15;
                b = b * 1.35 + 25;
                g = g * 0.85 - 10;
                break;
              case 'vintage': {
                // Sepia/warm tint
                const tr = 0.393 * r + 0.769 * g + 0.189 * b;
                const tg = 0.349 * r + 0.686 * g + 0.168 * b;
                const tb = 0.272 * r + 0.534 * g + 0.131 * b;
                r = tr * 0.85 + r * 0.15;
                g = tg * 0.85 + g * 0.15;
                b = tb * 0.85 + b * 0.15;
                break;
              }
              case 'sunset':
                // High red/gold, lower blue
                r = r * 1.3 + 20;
                g = g * 1.05 + 10;
                b = b * 0.65 - 15;
                break;
              case 'emerald':
                // Deep mystical emerald forest greens
                r = r * 0.75 - 10;
                g = g * 1.25 + 15;
                b = b * 0.9 + 5;
                break;
              case 'golden':
                // Golden hour: warm yellow-orange tint
                r = r * 1.2 + 15;
                g = g * 1.1 + 10;
                b = b * 0.75 - 15;
                break;
              case 'noir': {
                // High-contrast dramatic monochrome
                const gray = 0.299 * r + 0.587 * g + 0.114 * b;
                r = gray > 128 ? gray * 1.25 : gray * 0.75;
                g = r;
                b = r;
                break;
              }
              case 'lavender': {
                // Deep retro lavender / dreamy violet
                r = r * 1.15 + 20;
                g = g * 0.8 - 5;
                b = b * 1.35 + 25;
                break;
              }
            }

            // Apply filter intensity interpolation
            const intensity = settings.filterIntensity !== undefined ? settings.filterIntensity / 100 : 1.0;
            r = origR + (r - origR) * intensity;
            g = origG + (g - origG) * intensity;
            b = origB + (b - origB) * intensity;
          }

          // Bound RGB channels to [0, 255]
          r = Math.min(255, Math.max(0, r));
          g = Math.min(255, Math.max(0, g));
          b = Math.min(255, Math.max(0, b));

          // --- Dithering & Palette Mapping ---

          // Calculate Bayer threshold offset for the current coordinate
          const bayerValue = BAYER_4X4[y % 4][x % 4]; // 0 to 15
          const bayerNormalized = (bayerValue / 16) - 0.5; // -0.5 to 0.4375
          const ditherOffset = bayerNormalized * ditherStrength * 255;

          // Add dither noise before mapping (only if palette is limited and dither is active)
          let targetR = r;
          let targetG = g;
          let targetB = b;

          if (settings.paletteMode !== 'original' && ditherStrength > 0) {
            targetR = Math.min(255, Math.max(0, r + ditherOffset));
            targetG = Math.min(255, Math.max(0, g + ditherOffset));
            targetB = Math.min(255, Math.max(0, b + ditherOffset));
          }

          // Map color based on selected palette mode
          let mappedColor: RGB = { r: targetR, g: targetG, b: targetB };

          switch (settings.paletteMode) {
            case 'gameboy':
              mappedColor = getClosestColor(targetR, targetG, targetB, PALETTE_GAMEBOY);
              break;
            case 'pico8':
              mappedColor = getClosestColor(targetR, targetG, targetB, PALETTE_PICO8);
              break;
            case 'cga':
              mappedColor = getClosestColor(targetR, targetG, targetB, PALETTE_CGA);
              break;
            case 'monochrome':
              mappedColor = getClosestColor(targetR, targetG, targetB, PALETTE_MONOCHROME);
              break;
            case '8bit':
              mappedColor = quantize8Bit(targetR, targetG, targetB);
              break;
            case '16bit':
              mappedColor = quantize16Bit(targetR, targetG, targetB);
              break;
            case 'original':
            default:
              mappedColor = {
                r: Math.min(255, Math.max(0, targetR)),
                g: Math.min(255, Math.max(0, targetG)),
                b: Math.min(255, Math.max(0, targetB))
              };
              break;
          }

          data[i] = mappedColor.r;
          data[i + 1] = mappedColor.g;
          data[i + 2] = mappedColor.b;
        }
      }

      // Write processed pixels back to small canvas
      ctx.putImageData(imgData, 0, 0);

      // 4. Upscale back to original size with crisp nearest-neighbor scaling
      const outputCanvas = document.createElement("canvas");
      outputCanvas.width = origW;
      outputCanvas.height = origH;
      const outCtx = outputCanvas.getContext("2d");

      if (!outCtx) {
        reject(new Error("No se pudo obtener el contexto 2D del lienzo de salida."));
        return;
      }

      // Disable anti-aliasing for crisp pixel edges
      outCtx.imageSmoothingEnabled = false;
      (outCtx as any).mozImageSmoothingEnabled = false;
      (outCtx as any).webkitImageSmoothingEnabled = false;
      (outCtx as any).msImageSmoothingEnabled = false;

      outCtx.drawImage(canvas, 0, 0, smallW, smallH, 0, 0, origW, origH);

      // 5. Convert to data URL
      const dataUrl = outputCanvas.toDataURL("image/png");
      resolve(dataUrl);
    } catch (err) {
      reject(err);
    }
  });
}
