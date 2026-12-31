import { it, expect } from "vitest";
import {
  moves,
  play,
  position,
  sq,
  check,
  draw,
  key,
  san,
  type State,
} from "./chess";
function perft(s: State, d: number): number {
  return d ? moves(s).reduce((v, m) => v + perft(play(s, m), d - 1), 0) : 1;
}
for (let [i, count] of [1, 20, 400, 8902, 197281].entries())
  it("start " + i, () => expect(perft(position(), i)).toBe(count));
it("castling and pins", () =>
  expect(
    perft(
      position(
        "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
      ),
      3,
    ),
  ).toBe(97862));
it("en passant", () =>
  expect(perft(position("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1"), 4)).toBe(
    43238,
  ));
it("promotion", () =>
  expect(
    moves(position("7k/P7/8/8/8/8/8/K7 w - -")).filter((x) => x.p),
  ).toHaveLength(4));
it("mate", () => {
  let s = position();
  for (let name of ["f3", "e5", "g4", "Qh4#"])
    s = play(
      s,
      moves(s).find((m) => san(s, m) === name)!,
    );
  expect(check(s)).toBe(true);
  expect(moves(s)).toHaveLength(0);
});
import { search } from "./search";
it("avoids rook trap", () => {
  let s = position("3r2k1/8/8/3p4/8/8/8/3Q2K1 w - -");
  expect(search(s, [key(s)], 500, undefined, 2).best.t).not.toBe(27);
});
it("finds mate", () => {
  let s = position("7k/8/5KQ1/8/8/8/8/8 w - -");
  expect(san(s, search(s, [key(s)], 500).best)).toContain("#");
});
it("repetition", () => {
  let s = position();
  expect(draw(s, Array(3).fill(key(s)))).toBeTruthy();
});
it("stalemate", () => {
  let s = position("7k/5K2/6Q1/8/8/8/8/8 b - -");
  expect(check(s)).toBe(false);
  expect(moves(s)).toHaveLength(0);
});
