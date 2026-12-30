// Eine-Welt-Kirche: Laterne mit flacher Glaskuppel und darüber der offene Glockenturm aus vier schrägen Rundhölzern.
// Wird von ausflug.js eingebunden; Lage und Höhe stehen in data/ausflug.json, der Bau darunter in data/landmarks.json.
export function kirchenDinge({ holz, glatt, farbe }) {
  const ZINK = farbe('#aeb4b6', 'falz'), BLECH = glatt('#a7adaf'), GLAS = glatt('#6f8892'), SPROSSE = glatt('#d5d9da'), PFOSTEN = holz('#8f8779'), BRONZE = glatt('#7a6540'), STAHL = glatt('#6e7476');
  return {
    /** b, t = Laterne quer und längs, ab und kasten = Unter- und Oberkante der Laterne, spitze = Höhe des Turms über dem Boden. */
    glockenturm(b, d) {
      const B = d.b / 2, T = d.t / 2, h = d.kasten, H = d.spitze - h, y = (k) => h + H * k;
      b.kasten(-B, B, d.ab, h, -T, T, ZINK); b.kasten(-B - 0.08, B + 0.08, h, h + 0.1, -T - 0.08, T + 0.08, BLECH);
      // Kuppel aus Glasfeldern mit hellen Sprossen
      const R = d.kuppel / 2, n = 12, ringe = [[1, 0.1], [0.97, 0.3], [0.78, 0.62], [0.45, 0.82], [0, 0.9]], p = (i, [r, y0], o = 0) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * (R * r + o), h + y0 + o, Math.sin(a) * (R * r + o)]; };
      for (let i = 0; i < n; i++) for (let k = 0; k < ringe.length - 1; k++) { const s = k === ringe.length - 2, Q = [p(i, ringe[k]), p(i + 1, ringe[k]), p(i + 1, ringe[k + 1]), p(i, ringe[k + 1])]; b.feld(s ? Q.slice(0, 3) : Q, k ? GLAS : BLECH, 0.6, 0.4); if (k) { b.stab(p(i, ringe[k], 0.01), p(i, ringe[k + 1], 0.01), 0.05, SPROSSE); b.stab(p(i, ringe[k], 0.01), p(i + 1, ringe[k], 0.01), 0.04, SPROSSE); } }
      // Vier Rundhölzer laufen von den Ecken zur Spitze zusammen
      const ecke = ([s, t], k) => [s * (B - 0.15) * (1 - k * 0.97), y(k), t * (T - 0.15) * (1 - k * 0.97)], E = [[-1, -1], [1, -1], [1, 1], [-1, 1]], oben = 0.86;
      for (const e of E) b.stab(ecke(e, 0), ecke(e, oben), 0.3, PFOSTEN, 0.2, 8);
      for (const k of [0.13, 0.37, 0.62]) E.forEach((e, i) => b.stab(ecke(e, k), ecke(E[(i + 1) % 4], k), 0.16, PFOSTEN));
      for (const [u, o] of [[0.13, 0.37], [0.37, 0.62]]) E.forEach((e, i) => { const f = E[(i + 1) % 4]; b.stab(ecke(e, u), ecke(f, o), 0.03, STAHL); b.stab(ecke(f, u), ecke(e, o), 0.03, STAHL); });
      // Bühne, Glocke am Querbalken, Blechspitze
      const m = ecke([1, 1], 0.37); b.kasten(-m[0], m[0], m[1] - 0.04, m[1] + 0.05, -m[2], m[2], holz('#857d70'));
      const g = y(0.62), G = [[0.46, 0], [0.38, 0.14], [0.29, 0.42], [0.25, 0.66], [0.1, 0.78]]; b.stab([-ecke([1, 1], 0.62)[0], g, 0], [ecke([1, 1], 0.62)[0], g, 0], 0.14, PFOSTEN); b.rund(0, 0, g - 0.22, g, 0.04, 0.04, STAHL, 6);
      for (let i = 1; i < G.length; i++) b.rund(0, 0, g - 1 + G[i - 1][1], g - 1 + G[i][1], G[i - 1][0], G[i][0], BRONZE, 14);
      const s = ecke([1, 1], oben - 0.02); b.zelt(s[0] * 2 + 0.36, s[2] * 2 + 0.36, s[1], d.spitze, ZINK);
    },
  };
}
