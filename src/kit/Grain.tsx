import styles from './Grain.module.css';

let tile: string | null = null;

/**
 * Paper grain, drawn once on a canvas: dark flecks plus light "missed ink" flecks, as a risograph
 * leaves them. A plain tiled image with no blend mode, so it costs nothing over moving content.
 */
function grainTile(): string {
  if (tile !== null) return tile;
  const n = 320;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  if (!g) return (tile = '');
  const img = g.createImageData(n, n);
  for (let i = 0; i < img.data.length; i += 4) {
    const r = Math.random();
    const light = r > 0.5;
    const v = light ? 255 : 20;
    img.data[i] = v;
    img.data[i + 1] = light ? 246 : 14;
    img.data[i + 2] = light ? 228 : 10;
    const k = Math.random();
    img.data[i + 3] = light ? k ** 5 * 74 : k ** 3 * 46;
  }
  g.putImageData(img, 0, 0);
  // A few larger dropouts, where the drum missed the paper.
  for (let i = 0; i < 46; i++) {
    g.fillStyle = i % 3 ? 'rgba(255,246,228,.26)' : 'rgba(20,14,10,.2)';
    g.beginPath();
    g.arc(Math.random() * n, Math.random() * n, 0.5 + Math.random() * 1.1, 0, 7);
    g.fill();
  }
  return (tile = c.toDataURL());
}

/** Paper-grain overlay. Put it last inside any positioned element; it never takes pointer events. */
export function Grain({ opacity = 1 }: { opacity?: number }) {
  return <div aria-hidden className={styles.grain} style={{ backgroundImage: `url(${grainTile()})`, opacity }} />;
}
