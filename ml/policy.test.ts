import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { key, play, position, moves } from "../src/chess";
import { action, encode } from "../src/features";
import { imitate, logits } from "../src/policy";
const raw = readFileSync("public/policy.bin");
const model = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
it("matches all Keras starting-position logits", () => {
  const expected = JSON.parse(readFileSync("ml/reference.json", "utf8"));
  const actual = logits(position(), model);
  expect(actual.length).toBe(expected.length);
  expect(
    Math.max(...actual.map((v, i) => Math.abs(v - expected[i]))),
  ).toBeLessThan(0.001);
});
it("distinguishes all promotions for both colors", () => {
  for (const fen of ["7k/P7/8/8/8/8/8/K7 w - -", "7k/8/8/8/8/8/p7/7K b - -"]) {
    const s = position(fen),
      list = moves(s);
    expect(new Set(list.map((m) => action(s, m))).size).toBe(list.length);
    expect(list.filter((m) => m.p)).toHaveLength(4);
  }
});
it("returns legal replies in self play", () => {
  let s = position();
  for (let i = 0; i < 32 && moves(s).length; i++) {
    const result = imitate(s, model);
    if (i < 2) console.log(result.choices);
    expect(moves(s)).toContainEqual(result.best);
    s = play(s, result.best);
  }
});
