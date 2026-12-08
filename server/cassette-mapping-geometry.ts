import type { ImagePoint, ImageQuad } from "../shared/cassette-mapping";

export function polygonArea(points: ImageQuad): number {
  return Math.abs(points.reduce((sum, a, i) => {
    const b = points[(i + 1) % 4];
    return sum + a.x * b.y - b.x * a.y;
  }, 0)) / 2;
}

export function validQuad(points: ImageQuad): boolean {
  if (polygonArea(points) < 0.00005) return false;
  const turns = points.map((a, i) => {
    const b = points[(i + 1) % 4], c = points[(i + 2) % 4];
    return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
  });
  return turns.every(t => t > 0.000001) || turns.every(t => t < -0.000001);
}

// Four correspondences produce eight projective equations. Pivoting rejects
// singular geometry instead of silently treating a skewed strip as a rectangle.
export function homography(from: ImageQuad, to: ImageQuad): number[] {
  if (!validQuad(from) || !validQuad(to)) throw new Error("Degenerate geometry");
  const matrix: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = from[i], { x: u, y: v } = to[i];
    matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let column = 0; column < 8; column++) {
    let pivot = column;
    for (let row = column + 1; row < 8; row++) if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivot][column])) pivot = row;
    if (Math.abs(matrix[pivot][column]) < 1e-10) throw new Error("Singular geometry");
    [matrix[column], matrix[pivot]] = [matrix[pivot], matrix[column]];
    const scale = matrix[column][column];
    for (let c = column; c <= 8; c++) matrix[column][c] /= scale;
    for (let row = 0; row < 8; row++) if (row !== column) {
      const factor = matrix[row][column];
      for (let c = column; c <= 8; c++) matrix[row][c] -= factor * matrix[column][c];
    }
  }
  return [...matrix.map(row => row[8]), 1];
}

export function project(h: number[], p: ImagePoint): ImagePoint {
  const denominator = h[6] * p.x + h[7] * p.y + h[8];
  if (Math.abs(denominator) < 1e-10) throw new Error("Unbounded projection");
  const x = (h[0] * p.x + h[1] * p.y + h[2]) / denominator;
  const y = (h[3] * p.x + h[4] * p.y + h[5]) / denominator;
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("Nonfinite projection");
  return { x, y };
}

export const UNIT_QUAD: ImageQuad = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
export const centroid = (q: ImageQuad): ImagePoint => ({ x: q.reduce((s, p) => s + p.x, 0) / 4, y: q.reduce((s, p) => s + p.y, 0) / 4 });
export const insideUnit = (p: ImagePoint, tolerance = 0.005) => p.x >= -tolerance && p.y >= -tolerance && p.x <= 1 + tolerance && p.y <= 1 + tolerance;
export function bounds(q: ImageQuad) {
  const x = Math.min(...q.map(p => p.x)), y = Math.min(...q.map(p => p.y));
  return { x, y, width: Math.max(...q.map(p => p.x)) - x, height: Math.max(...q.map(p => p.y)) - y };
}
