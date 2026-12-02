// Bloques — el duelo (S109, C5717). Un motor puro (sin DOM, sin red) con las MISMAS piezas y el mismo generador con semilla que `client.js`
// (la sección «Las piezas» se copia tal cual: el test 11482 comprueba que dan la misma tanda de piezas con la misma semilla) y un bot que juega
// en su propio tablero. Una partida de duelo son dos tableros con la misma semilla: gana quien tenga más puntos cuando los dos se han quedado
// sin jugadas. No hay ranking (no se envía nada a Neblla): lo que se compite es contra el bot o contra la persona de al lado.
//   BloquesDuelo.crear(seed)                → { board, tray, rng, score, lines, over }
//   BloquesDuelo.colocar(j, i, r, c)        → true si la pieza i cabe en (r, c): la pone, borra líneas, suma y repone la bandeja
//   BloquesDuelo.elegir(j, nivel, azar)     → { i, r, c } | null: la jugada del bot (1 fácil al azar · 2 medio voraz · 3 difícil con mirada a la siguiente pieza)
//   BloquesDuelo.resultado(a, b, nombres)   → { winner: 0|1|null, text }
(function (root) {
  'use strict';
  const N = 8;
  // ── Las piezas (idénticas a client.js) ───────────────────────────────────
  const BASE = [
    { cells: [[0, 0]], w: 3 },
    { cells: [[0, 0], [0, 1]], w: 4 },
    { cells: [[0, 0], [0, 1], [0, 2]], w: 4 },
    { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], w: 3 },
    { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], w: 2 },
    { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], w: 4 },
    { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], w: 1.5 },
    { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], w: 2 },
    { cells: [[0, 0], [1, 0], [1, 1]], w: 4 },
    { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], w: 2.5, mirror: true },
    { cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], w: 2 },
    { cells: [[0, 0], [0, 1], [0, 2], [1, 1]], w: 2.5 },
    { cells: [[0, 1], [0, 2], [1, 0], [1, 1]], w: 2, mirror: true },
  ];
  const norm = (cells) => {
    const r0 = Math.min(...cells.map((c) => c[0])), c0 = Math.min(...cells.map((c) => c[1]));
    return cells.map(([r, c]) => [r - r0, c - c0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  const rot = (cells) => norm(cells.map(([r, c]) => [c, -r]));
  const PIECES = [];
  for (const b of BASE) {
    const seen = new Set();
    const forms = [norm(b.cells)];
    if (b.mirror) forms.push(norm(b.cells.map(([r, c]) => [r, -c])));
    for (let f of forms) for (let i = 0; i < 4; i++) {
      const k = JSON.stringify(f);
      if (!seen.has(k)) { seen.add(k); PIECES.push({ cells: f, w: b.w }); }
      f = rot(f);
    }
    // Cada forma pesa lo mismo, gire como gire.
    const n = PIECES.length - seen.size;
    for (let i = n; i < PIECES.length; i++) PIECES[i].w = b.w / seen.size;
  }
  const TOTAL_W = PIECES.reduce((s, p) => s + p.w, 0);
  function rngOf(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function nextPiece(rng) {
    let x = rng() * TOTAL_W;
    for (const p of PIECES) { x -= p.w; if (x <= 0) return { cells: p.cells, color: 1 + Math.floor(rng() * 7) }; }
    return { cells: PIECES[0].cells, color: 1 };
  }
  // ── La partida (la misma regla que client.js) ────────────────────────────
  const fits = (board, piece, r, c) => piece.cells.every(([dr, dc]) => {
    const y = r + dr, x = c + dc;
    return y >= 0 && y < N && x >= 0 && x < N && !board[y][x];
  });
  function fitsAnywhere(board, piece) {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (fits(board, piece, r, c)) return true;
    return false;
  }
  const points = (lines) => 80 * lines + 40 * lines * (lines - 1);
  function crear(seed) {
    const j = { board: Array.from({ length: N }, () => Array(N).fill(0)), rng: rngOf(seed), score: 0, lines: 0, over: false, tray: [] };
    j.tray = [nextPiece(j.rng), nextPiece(j.rng), nextPiece(j.rng)];
    return j;
  }
  function colocar(j, i, r, c) {
    const piece = j.tray[i];
    if (j.over || !piece || !fits(j.board, piece, r, c)) return false;
    for (const [dr, dc] of piece.cells) j.board[r + dr][c + dc] = piece.color;
    j.tray[i] = null;
    let gained = piece.cells.length;
    const rows = [], cols = [];
    for (let y = 0; y < N; y++) if (j.board[y].every(Boolean)) rows.push(y);
    for (let x = 0; x < N; x++) if (j.board.every((row) => row[x])) cols.push(x);
    for (const y of rows) for (let x = 0; x < N; x++) j.board[y][x] = 0;
    for (const x of cols) for (let y = 0; y < N; y++) j.board[y][x] = 0;
    const n = rows.length + cols.length;
    if (n) { gained += points(n); j.lines += n; }
    j.score += gained;
    if (j.tray.every((p) => !p)) j.tray = [nextPiece(j.rng), nextPiece(j.rng), nextPiece(j.rng)];
    if (!j.tray.some((p) => p && fitsAnywhere(j.board, p))) j.over = true;
    return true;
  }
  // ── El bot ───────────────────────────────────────────────────────────────
  // Lo que valdría el tablero tras una jugada: puntos de la jugada, y un castigo por huecos que ya no se pueden llenar y por ocupar mucho.
  function simula(board, piece, r, c) {
    const b = board.map((row) => row.slice());
    for (const [dr, dc] of piece.cells) b[r + dr][c + dc] = 1;
    const rows = [], cols = [];
    for (let y = 0; y < N; y++) if (b[y].every(Boolean)) rows.push(y);
    for (let x = 0; x < N; x++) if (b.every((row) => row[x])) cols.push(x);
    for (const y of rows) for (let x = 0; x < N; x++) b[y][x] = 0;
    for (const x of cols) for (let y = 0; y < N; y++) b[y][x] = 0;
    const n = rows.length + cols.length;
    return { board: b, gained: piece.cells.length + (n ? points(n) : 0), lines: n };
  }
  function suciedad(b) {
    let filled = 0, isolated = 0, edges = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (b[y][x]) { filled++; continue; }
      const nb = [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].filter(([a, c]) => a >= 0 && a < N && c >= 0 && c < N && !b[a][c]).length;
      if (nb === 0) isolated++;
      else if (nb === 1) edges++;
    }
    return filled * 0.15 + isolated * 4 + edges * 0.6;
  }
  function jugadas(j) {
    const out = [];
    j.tray.forEach((p, i) => { if (!p) return; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (fits(j.board, p, r, c)) out.push({ i, r, c }); });
    return out;
  }
  function elegir(j, nivel, azar) {
    const rnd = azar || Math.random;
    const todas = jugadas(j);
    if (!todas.length) return null;
    if (nivel === 1) return todas[Math.floor(rnd() * todas.length)];
    let mejor = null, mejorV = -Infinity;
    for (const m of todas) {
      const s1 = simula(j.board, j.tray[m.i], m.r, m.c);
      let v = s1.gained - suciedad(s1.board);
      if (nivel >= 3) {
        // mirada a la siguiente: lo mejor que se puede hacer con las otras piezas de la bandeja sobre el tablero que queda
        let sig = 0;
        j.tray.forEach((p, k) => {
          if (!p || k === m.i) return;
          let bk = -Infinity;
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (fits(s1.board, p, r, c)) { const s2 = simula(s1.board, p, r, c); bk = Math.max(bk, s2.gained - suciedad(s2.board)); }
          sig = Math.max(sig, bk === -Infinity ? -30 : bk);
        });
        v += 0.5 * sig;
      } else v += rnd() * 2;     // el medio no es perfecto
      if (v > mejorV) { mejorV = v; mejor = m; }
    }
    return mejor;
  }
  function resultado(a, b, nombres) {
    const n = nombres || ['A', 'B'];
    if (a === b) return { winner: null };
    return { winner: a > b ? 0 : 1, name: a > b ? n[0] : n[1] };
  }
  const api = { N, PIECES, rngOf, nextPiece, fits, fitsAnywhere, crear, colocar, elegir, resultado, jugadas };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BloquesDuelo = api;
})(typeof window !== 'undefined' ? window : globalThis);
