// Umrechnung zwischen Länge/Breite und Szenenkoordinaten (UTM 32, x nach Osten, z nach Süden).
const [CX, CY] = [552700, 5885800];
const a = 6378137, f = 1 / 298.257222101, k0 = 0.9996, n = f / (2 - f), R = Math.PI / 180, e = Math.sqrt(f * (2 - f));
const A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64);
const AL = [n / 2 - 2 / 3 * n * n + 5 / 16 * n ** 3, 13 / 48 * n * n - 3 / 5 * n ** 3, 61 / 240 * n ** 3];

export function ort(lon, lat) {
  const p = lat * R, l = (lon - 9) * R;
  const t = Math.sinh(Math.atanh(Math.sin(p)) - e * Math.atanh(e * Math.sin(p)));
  const x = Math.atan2(t, Math.cos(l)), y = Math.atanh(Math.sin(l) / Math.sqrt(1 + t * t));
  let X = x, Y = y;
  AL.forEach((c, i) => { const j = 2 * (i + 1); X += c * Math.sin(j * x) * Math.cosh(j * y); Y += c * Math.cos(j * x) * Math.sinh(j * y); });
  return [500000 + k0 * A * Y - CX, CY - k0 * A * X];
}

/** Umkehrung durch Annäherung; nach vier Schritten genauer als 1 mm. */
export function grad(x, z) {
  let lon = 9.79, lat = 53.118;
  for (let i = 0; i < 4; i++) {
    const [u, w] = ort(lon, lat);
    lon += (x - u) / (111320 * Math.cos(lat * R)); lat -= (z - w) / 111250;
  }
  return [lon, lat];
}
