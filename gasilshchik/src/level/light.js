// Одна формула света и для запекания, и для игры (кристалл видимости, стража)
export function falloff(I, r, d) { if (d >= r) return 0; const q = d / r, w = 1 - q * q * q * q; return I / (1 + d * d * .95) * w * w; }
export const LM_SCALE = 4;
