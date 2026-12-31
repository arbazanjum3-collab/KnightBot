import { encode, action } from "./features";
import { moves, san, type State } from "./chess";

// Keras channels-last, zero-padded cross-correlation. One forward pass per turn.
export function logits(s: State, weights: Float32Array) {
  let x: Float32Array = new Float32Array(encode(s)),
    offset = 0;
  for (const [input, output, k] of [
    [18, 24, 3],
    [24, 24, 3],
    [24, 24, 3],
    [24, 73, 1],
  ]) {
    const y = new Float32Array(64 * output),
      bias = offset + k * k * input * output;
    for (let i = 0; i < 64; i++) {
      const base = i * output;
      y.set(weights.subarray(bias, bias + output), base);
      for (let u = 0; u < k * k; u++) {
        const r = (i >> 3) + Math.floor(u / k) - (k >> 1),
          c = (i % 8) + (u % k) - (k >> 1);
        if (r < 0 || r > 7 || c < 0 || c > 7) continue;
        for (let j = 0; j < input; j++) {
          const v = x[(r * 8 + c) * input + j];
          if (!v) continue;
          let w = offset + (u * input + j) * output;
          for (let f = 0; f < output; f++) y[base + f] += v * weights[w + f];
        }
      }
      if (k === 3)
        for (let f = 0; f < output; f++) y[base + f] = Math.max(0, y[base + f]);
    }
    x = y;
    offset = bias + output;
  }
  if (offset !== weights.length || !x.every(Number.isFinite))
    throw Error("Invalid model");
  return x;
}
export function imitate(s: State, weights: Float32Array) {
  const raw = logits(s, weights);
  const sorted = moves(s)
    .map((m) => ({ m, z: raw[action(s, m)] }))
    .sort((a, b) => b.z - a.z);
  const prob = sorted.map((x) => Math.exp(x.z - sorted[0].z)),
    sum = prob.reduce((a, b) => a + b, 0);
  return {
    best: sorted[0].m,
    choices: sorted
      .slice(0, 5)
      .map(({ m }, i) => [san(s, m), ((100 * prob[i]) / sum).toFixed(1) + "%"]),
  };
}
