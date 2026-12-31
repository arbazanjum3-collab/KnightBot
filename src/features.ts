import type { State, Move } from "./chess";
// Mirror ranks for Black so our pawns always travel toward row zero.
export const orient = (s: State, i: number) => (s.w ? i : i ^ 56);
export function encode(s: State) {
  const x = new Uint8Array(64 * 18);
  const pieces = s.w ? "PNBRQKpnbrqk" : "pnbrqkPNBRQK";
  const rights = [...(s.w ? "KQkq" : "kqKQ")].map((k) =>
    Number(s.c.includes(k)),
  );
  s.b.forEach((p, i) => {
    const j = orient(s, i) * 18;
    if (p !== ".") x[j + pieces.indexOf(p)] = 1;
    x.set(rights, j + 12);
    x[j + 16] = Number(i === s.e);
    x[j + 17] = Number(s.w);
  });
  return x;
}
export function action(s: State, m: Move) {
  const a = orient(s, m.a),
    t = orient(s, m.t);
  const dest =
    m.p && m.p !== "q"
      ? 64 + 3 * "rbn".indexOf(m.p) + ((t % 8) - (a % 8) + 1)
      : t;
  return a * 73 + dest;
}
