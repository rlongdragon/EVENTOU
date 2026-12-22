/**
 * 海大基隆主校區的範圍，給「我的位置」判斷使用者是否在校園內。
 * 取 3D 校園模型全部建物中心點的凸包（經模型的經緯度對位換算），四捨五入到 1e-5 度；
 * 判斷時再往外放寬 CAMPUS_MARGIN_M，涵蓋校門、北寧路與建物外緣。
 */
export const CAMPUS_BOUNDARY: ReadonlyArray<readonly [lat: number, lng: number]> = [
  [25.15145, 121.77169],
  [25.14953, 121.77217],
  [25.14868, 121.7739],
  [25.14828, 121.77557],
  [25.14852, 121.77894],
  [25.14993, 121.78322],
  [25.15083, 121.78221],
  [25.15107, 121.78189],
  [25.15172, 121.78095],
  [25.15203, 121.77566],
];

/** 凸包外再放寬的距離（公尺） */
export const CAMPUS_MARGIN_M = 60;

const EARTH_R = 6378137;
const LAT0 = 25.15;
const COS0 = Math.cos((LAT0 * Math.PI) / 180);

/** 經緯度 → 以 LAT0 為準的局部平面公尺（東, 北）；校園範圍內誤差可忽略 */
function toMeters(lat: number, lng: number): [number, number] {
  return [((lng * Math.PI) / 180) * EARTH_R * COS0, ((lat * Math.PI) / 180) * EARTH_R];
}

const POLY = CAMPUS_BOUNDARY.map(([lat, lng]) => toMeters(lat, lng));

function distToSegment(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** 座標是否在校園範圍內（凸包內，或離凸包邊緣不到 CAMPUS_MARGIN_M） */
export function isInCampus(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  const p = toMeters(lat, lng);
  let inside = false;
  let minDist = Infinity;
  for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) {
    const a = POLY[i];
    const b = POLY[j];
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
    minDist = Math.min(minDist, distToSegment(p, a, b));
  }
  return inside || minDist <= CAMPUS_MARGIN_M;
}
