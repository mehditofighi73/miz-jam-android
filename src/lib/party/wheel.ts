export function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}

export function pointerIndex(rotation: number, count: number) {
  const seg = 360 / count;
  return Math.floor(mod(-rotation + seg / 2, 360) / seg + 1e-8) % count;
}

export function spinDestination(current: number, index: number, count: number, turns: number) {
  const seg = 360 / count;
  const targetMod = mod(-index * seg, 360);
  const currentMod = mod(current, 360);
  let delta = mod(targetMod - currentMod, 360);
  if (delta < 12) delta += 360;
  return current + turns * 360 + delta;
}

export function wedgePath(startDeg: number, endDeg: number, r = 46) {
  const cx = 50;
  const cy = 50;
  const point = (deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };
  const [x1, y1] = point(startDeg);
  const [x2, y2] = point(endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}
