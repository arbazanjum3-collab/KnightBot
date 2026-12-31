import fs from "node:fs";
import { moves, position, play, sq } from "../src/chess.ts";
import { action, encode } from "../src/features.ts";
const [file, user, out = "samples.bin"] = process.argv.slice(2);
const games = fs
  .readFileSync(file, "utf8")
  .split(/(?=^\[Event )/m)
  .filter((x) => x.trim())
  .map((raw) => {
    const tags = Object.fromEntries(
      [...raw.matchAll(/^\[(\w+) "(.*)"\]/gm)].map((m) => m.slice(1)),
    );
    return { tags, raw, date: tags.UTCDate + " " + tags.UTCTime };
  })
  .sort((a, b) => a.date.localeCompare(b.date));
const fd = fs.openSync(out, "w"),
  seen = new Set();
let count = 0,
  examples = 0,
  skipped = 0,
  errors = 0;
function parse(s, l, tok) {
  tok = tok.replace(/[+#?!]+$/, "");
  if (tok.startsWith("O-"))
    return l.find(
      (m) =>
        s.b[m.a].toUpperCase() === "K" &&
        m.t - m.a === (tok === "O-O" ? 2 : -2),
    );
  const r = tok.match(
    /^([KQRBN]?)([a-h]?)([1-8]?)x?([a-h][1-8])(?:=([QRBN]))?$/,
  );
  if (!r) return;
  let possible = l.filter(
    (m) =>
      s.b[m.a].toUpperCase() === (r[1] || "P") &&
      sq(m.a).includes(r[2]) &&
      sq(m.a).includes(r[3]) &&
      sq(m.t) === r[4] &&
      m.p === r[5]?.toLowerCase(),
  );
  if (possible.length === 1) return possible[0];
}
for (const { raw, tags: g } of games) {
  if (
    g.FEN ||
    g.Variant ||
    seen.has(g.Link) ||
    ![g.White, g.Black].some((p) => p?.toLowerCase() === user.toLowerCase())
  ) {
    skipped++;
    continue;
  }
  seen.add(g.Link);
  let s = position(),
    rows = [],
    bad = false,
    ply = 0;
  for (let tok of raw
    .replace(/^\[.*$/gm, "")
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\d+\.+/g, " ")
    .trim()
    .split(/\s+/)) {
    if (["1-0", "0-1", "1/2-1/2", "*", ""].includes(tok)) break;
    const l = moves(s),
      m = parse(s, l, tok);
    if (!m) {
      if (errors++ < 4) console.warn(g.Link, tok);
      bad = true;
      break;
    }
    if ((s.w ? g.White : g.Black).toLowerCase() === user.toLowerCase()) {
      const ids = l.map((n) => action(s, n));
      rows.push(
        Buffer.from(
          new Uint16Array([
            count,
            ply,
            ids.indexOf(action(s, m)),
            ids.length,
            ...ids,
          ]).buffer,
        ),
        Buffer.from(encode(s)),
      );
    }
    s = play(s, m);
    ply++;
  }
  if (!bad && rows.length) {
    fs.writeSync(fd, Buffer.concat(rows));
    count++;
    examples += rows.length / 2;
  } else if (!bad) skipped++;
}
fs.closeSync(fd);
console.log({ games: games.length, count, examples, skipped, errors });
