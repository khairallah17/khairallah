/**
 * Marching squares over a sampled grid (grid[row][col], row 0 at the top).
 * Returns flat line segments [x1, y1, x2, y2, ...] in grid-pixel units (cell = px per cell)
 * where the field crosses `level`.
 */
export function contourSegments(grid: number[][], level: number, cell: number, cellY = cell) {
  const segs: number[] = [];
  const rows = grid.length - 1;
  const cols = grid[0].length - 1;
  const lerp = (a: number, b: number) => (level - a) / (b - a);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const tl = grid[j][i], tr = grid[j][i + 1], br = grid[j + 1][i + 1], bl = grid[j + 1][i];
      const code = (tl > level ? 8 : 0) | (tr > level ? 4 : 0) | (br > level ? 2 : 0) | (bl > level ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const x = i * cell, y = j * cellY;
      const top = [x + lerp(tl, tr) * cell, y];
      const right = [x + cell, y + lerp(tr, br) * cellY];
      const bottom = [x + lerp(bl, br) * cell, y + cellY];
      const left = [x, y + lerp(tl, bl) * cellY];
      const add = (p: number[], q: number[]) => segs.push(p[0], p[1], q[0], q[1]);
      switch (code) {
        case 1: case 14: add(left, bottom); break;
        case 2: case 13: add(bottom, right); break;
        case 3: case 12: add(left, right); break;
        case 4: case 11: add(top, right); break;
        case 6: case 9: add(top, bottom); break;
        case 7: case 8: add(left, top); break;
        case 5: add(left, top); add(bottom, right); break;
        case 10: add(top, right); add(left, bottom); break;
      }
    }
  }
  return segs;
}

