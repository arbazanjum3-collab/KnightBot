export type State = {
  b: string[];
  w: boolean;
  c: string;
  e: number;
  h: number;
};
export type Move = { a: number; t: number; p?: string };
export const sq = (i: number) => "abcdefgh"[i % 8] + (8 - (i >> 3));
export function position(
  fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
): State {
  const [rows, w, c, e, h] = fen.split(" ");
  return {
    b: [...rows.replaceAll("/", "").replace(/\d/g, (d) => ".".repeat(+d))],
    w: w === "w",
    c: c.replace("-", ""),
    e: e === "-" ? -1 : "abcdefgh".indexOf(e[0]) + 8 * (8 - Number(e[1])),
    h: +h || 0,
  };
}
const white = (x: string) => x < "a" && x !== ".";
const straight = [1, -1, 8, -8],
  diag = [7, -7, 9, -9],
  king = [...straight, ...diag],
  knight = [6, -6, 10, -10, 15, -15, 17, -17];
const ok = (a: number, t: number, span = 1) =>
  t >= 0 && t < 64 && Math.abs((a % 8) - (t % 8)) <= span;
function attacked(b: string[], i: number, w: boolean) {
  for (const d of knight)
    if (ok(i, i + d, 2) && b[i + d] === (w ? "N" : "n")) return true;
  for (const d of king) {
    for (let j = i; ok(j, j + d);) {
      j += d;
      let x = b[j];
      if (x === ".") continue;
      if (white(x) === w) {
        let k = x.toLowerCase(),
          diagonal = Math.abs(d) % 2 === 1 && Math.abs(d) > 1;
        if (
          k === "q" ||
          k === (diagonal ? "b" : "r") ||
          (j === i + d && (k === "k" || (k === "p" && diagonal && d > 0 === w)))
        )
          return true;
      }
      break;
    }
  }
  return false;
}
export const check = (s: State, w = s.w) =>
  attacked(s.b, s.b.indexOf(w ? "K" : "k"), !w);
const rights: Record<number, string> = { 0: "q", 7: "k", 56: "Q", 63: "K" };
export function play(s: State, { a, t, p }: Move): State {
  let b = s.b.slice(),
    x = b[a],
    pawn = x.toLowerCase() === "p",
    c = s.c,
    h = pawn || b[t] !== "." ? 0 : s.h + 1;
  if (pawn && t === s.e) b[t + (s.w ? 8 : -8)] = ".";
  if (x.toLowerCase() === "k") {
    c = c.replace(s.w ? /[KQ]/g : /[kq]/g, "");
    if (Math.abs(a - t) === 2) {
      let r = t > a ? a + 3 : a - 4;
      b[(a + t) / 2] = b[r];
      b[r] = ".";
    }
  }
  for (let i of [a, t]) if (rights[i]) c = c.replace(rights[i], "");
  b[a] = ".";
  b[t] = p ? (s.w ? p.toUpperCase() : p) : x;
  return {
    b,
    w: !s.w,
    c,
    e: pawn && Math.abs(a - t) === 16 ? (a + t) / 2 : -1,
    h,
  };
}
export function moves(s: State) {
  const { b, w } = s,
    out: Move[] = [];
  for (let a = 0; a < 64; a++) {
    if (b[a] === "." || white(b[a]) !== w) continue;
    const k = b[a].toLowerCase();
    function add(t: number) {
      const m = { a, t };
      if (check(play(s, m), w)) return;
      if (k === "p" && (t < 8 || t >= 56))
        for (let p of "qrbn") out.push({ ...m, p });
      else out.push(m);
    }
    if (k === "p") {
      let d = w ? -8 : 8;
      if (b[a + d] === ".") {
        add(a + d);
        if (a >> 3 === (w ? 6 : 1) && b[a + d * 2] === ".") add(a + d * 2);
      }
      for (let t of [a + d + 1, a + d - 1])
        if (ok(a, t) && (t === s.e || (b[t] !== "." && white(b[t]) !== w)))
          add(t);
      continue;
    }
    for (let d of k === "n"
      ? knight
      : k === "r"
        ? straight
        : k === "b"
          ? diag
          : king) {
      for (let j = a; ok(j, j + d, k === "n" ? 2 : 1);) {
        j += d;
        if (b[j] !== "." && white(b[j]) === w) break;
        add(j);
        if (b[j] !== "." || k === "n" || k === "k") break;
      }
    }
    if (k === "k" && a === (w ? 60 : 4) && !check(s))
      for (let d of [1, -1]) {
        let r = d === 1 ? a + 3 : a - 4;
        if (
          s.c.includes(rights[r]) &&
          b[r] === (w ? "R" : "r") &&
          b[a + d] === "." &&
          b[a + 2 * d] === "." &&
          (d === 1 || b[a - 3] === ".") &&
          !check(play(s, { a, t: a + d }), w)
        )
          add(a + d * 2);
      }
  }
  return out;
}
export const key = (s: State) =>
  s.b.join("") +
  s.w +
  s.c +
  ":" +
  (s.e >= 0 &&
  moves(s).some((m) => m.t === s.e && s.b[m.a].toLowerCase() === "p")
    ? s.e
    : -1);
export function draw(s: State, hist: string[]) {
  const xs = s.b
    .map((p, i) => ({ p: p.toLowerCase(), i }))
    .filter((x) => !".k".includes(x.p));
  if (
    (xs.length <= 1 && xs.every((x) => "nb".includes(x.p))) ||
    (xs.every((x) => x.p === "b") &&
      new Set(xs.map(({ i }) => (i + (i >> 3)) % 2)).size === 1)
  )
    return "Insufficient material";
  if (s.h >= 100) return "50-move rule";
  if (hist.filter((x) => x === hist.at(-1)).length >= 3)
    return "Threefold repetition";
  return "";
}
export function san(s: State, m: Move) {
  let { a, t, p } = m,
    x = s.b[a].toUpperCase(),
    cap = s.b[t] !== "." || (x === "P" && t === s.e);
  let others = moves(s).filter(
    (n) => n.a !== a && n.t === t && s.b[n.a] === s.b[a],
  );
  let label =
    x === "P"
      ? cap
        ? sq(a)[0]
        : ""
      : x +
        (others.length === 0
          ? ""
          : others.every((n) => n.a % 8 !== a % 8)
            ? sq(a)[0]
            : others.every((n) => n.a >> 3 !== a >> 3)
              ? sq(a)[1]
              : sq(a));
  let next = play(s, m);
  return (
    (x === "K" && Math.abs(t - a) === 2
      ? t > a
        ? "O-O"
        : "O-O-O"
      : label + (cap ? "x" : "") + sq(t) + (p ? "=" + p.toUpperCase() : "")) +
    (check(next) ? (moves(next).length ? "+" : "#") : "")
  );
}
