import L from 'leaflet';

// Offline "sample map": drawn in the browser, so it needs no tile server, key or internet.
// Streets, blocks, parks and a river come from the world position (not the tile), so panning and zooming stay seamless.
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const C = { land: '#eef3fa', block: '#f8fafd', road: '#ffffff', edge: '#d9e3f1', park: '#e1f5cd', water: '#cfe2ff', label: '#8fa3bf' };

export function createSampleLayer() {
  const Sample = L.GridLayer.extend({
    createTile(coords) {
      const size = this.getTileSize(); const tile = document.createElement('canvas'); tile.width = size.x; tile.height = size.y;
      const g = tile.getContext('2d'); const ox = coords.x * size.x, oy = coords.y * size.y; const z = coords.z;
      const cell = 160; // blocks keep a fixed on-screen size
      g.fillStyle = C.land; g.fillRect(0, 0, size.x, size.y);
      const x0 = Math.floor(ox / cell), x1 = Math.floor((ox + size.x) / cell), y0 = Math.floor(oy / cell), y1 = Math.floor((oy + size.y) / cell);
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
        const r = hash(cx, cy, z > 14 ? 1 : 2); const px = cx * cell - ox, py = cy * cell - oy; const pad = 7;
        g.fillStyle = r < 0.13 ? C.park : C.block; g.beginPath(); g.roundRect(px + pad, py + pad, cell - pad * 2, cell - pad * 2, 10); g.fill();
        if (r >= 0.13 && r < 0.6) { g.fillStyle = C.land; const w = cell * (0.22 + hash(cx, cy, 5) * 0.2); g.fillRect(px + pad + 8, py + pad + 8, w, 5); g.fillRect(px + pad + 8, py + pad + 22, w * 0.6, 5); }
      }
      // roads: every cell edge is a street; every 4th is a wide avenue
      g.lineCap = 'butt';
      for (let cx = x0; cx <= x1 + 1; cx++) { const major = cx % 4 === 0; g.strokeStyle = C.edge; g.lineWidth = major ? 16 : 10; g.beginPath(); g.moveTo(cx * cell - ox, 0); g.lineTo(cx * cell - ox, size.y); g.stroke(); g.strokeStyle = C.road; g.lineWidth = major ? 13 : 7; g.stroke(); }
      for (let cy = y0; cy <= y1 + 1; cy++) { const major = cy % 4 === 0; g.strokeStyle = C.edge; g.lineWidth = major ? 16 : 10; g.beginPath(); g.moveTo(0, cy * cell - oy); g.lineTo(size.x, cy * cell - oy); g.stroke(); g.strokeStyle = C.road; g.lineWidth = major ? 13 : 7; g.stroke(); }
      // river: a soft curve through the world
      g.strokeStyle = C.water; g.lineWidth = 46; g.lineCap = 'round'; g.beginPath();
      for (let x = -20; x <= size.x + 20; x += 20) { const wx = ox + x; const wy = 1900 + Math.sin(wx / 520) * 190 + Math.sin(wx / 190) * 40; const y = wy - oy; x === -20 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
      return tile;
    },
  });
  return new Sample({ tileSize: 256, maxZoom: 19, minZoom: 10, attribution: 'Sample map' });
}
