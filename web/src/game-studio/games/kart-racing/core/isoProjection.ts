export const ISO_X = 0.8660254037844386;
export const ISO_Y = 0.5;

export interface Screen2 {
  sx: number;
  sy: number;
}

export function worldToScreen(x: number, y: number, z = 0): Screen2 {
  return { sx: (x - y) * ISO_X, sy: (x + y) * ISO_Y - z };
}

export function screenToWorld(sx: number, sy: number): { x: number; y: number } {
  const a = sx / ISO_X;
  const b = sy / ISO_Y;
  return { x: (a + b) / 2, y: (b - a) / 2 };
}
