import { moves, check, play, draw, key, type State, type Move } from "./chess";
const price: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
  ".": 0,
};
export function evaluate(s: State) {
  let total = 0;
  s.b.forEach((x, i) => {
    if (x === ".") return;
    const k = x.toLowerCase(),
      w = k !== x,
      f = i % 8,
      r = w ? 7 - (i >> 3) : i >> 3,
      center = 7 - Math.abs(f - 3.5) - Math.abs(r - 3.5);
    let bonus =
      k === "p"
        ? r * 6 + center * 4
        : k === "n"
          ? center * 9
          : k === "b"
            ? center * 6
            : k === "k"
              ? r === 0 && [2, 6].includes(f)
                ? 32
                : -center * 5
              : center * 2;
    total += (w ? 1 : -1) * (price[k] + bonus);
  });
  return total;
}
export function search(
  s: State,
  history: string[],
  ms: number,
  score = evaluate,
  max = 12,
) {
  const start = performance.now(),
    timeout = Symbol(),
    hist = history.slice();
  let nodes = 0,
    best = moves(s)[0],
    depth = 0,
    value = score(s),
    pv: Move[] = [best];
  function visit(
    pos: State,
    d: number,
    alpha: number,
    beta: number,
    path: Move[],
    ply: number,
  ): number {
    if ((++nodes & 63) === 0 && performance.now() - start >= ms) throw timeout;
    const list = moves(pos),
      checked = check(pos);
    if (!list.length) return checked ? -100000 + ply : 0;
    if (draw(pos, hist)) return 0;
    const stat = score(pos) * (pos.w ? 1 : -1);
    if (d <= -3) return stat;
    let high = -Infinity;
    if (d <= 0 && !checked) {
      high = stat;
      if (stat >= beta) return stat;
      alpha = Math.max(alpha, stat);
    }
    function rank(m: Move) {
      return !ply && m.a === best.a && m.t === best.t
        ? 99999
        : (m.p ? 900 : 0) +
            10 * price[pos.b[m.t].toLowerCase()] -
            price[pos.b[m.a].toLowerCase()];
    }
    list.sort((a, b) => rank(b) - rank(a));
    for (const m of list) {
      if (d <= 0 && !checked && !m.p && pos.b[m.t] === "." && m.t !== pos.e)
        continue;
      let next = play(pos, m),
        line: Move[] = [];
      hist.push(key(next));
      const v = -visit(next, d - 1, -beta, -alpha, line, ply + 1);
      hist.pop();
      if (v > high) {
        high = v;
        path.splice(0, path.length, m, ...line);
      }
      alpha = Math.max(alpha, v);
      if (alpha >= beta) break;
    }
    return high;
  }
  for (let d = 1; d <= max; d++) {
    let line: Move[] = [];
    try {
      let v = visit(s, d, -Infinity, Infinity, line, 0);
      if (!line.length) break;
      value = v * (s.w ? 1 : -1);
      best = line[0];
      pv = line;
      depth = d;
      if (Math.abs(v) > 99000) break;
    } catch (e) {
      if (e !== timeout) throw e;
      break;
    }
  }
  return {
    best,
    depth,
    value,
    pv,
    nodes,
    time: Math.round(performance.now() - start),
  };
}
