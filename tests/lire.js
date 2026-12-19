// Relit un QR comme le ferait un telephone.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const jsQR = require('jsqr');
export const lireImage = (data, width, height) =>
  jsQR(new Uint8ClampedArray(data), width, height)?.data ?? null;
