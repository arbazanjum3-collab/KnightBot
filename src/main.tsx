declare const policyData: string;
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";
import {
  Bot,
  UserRound,
  Volume2,
  VolumeX,
  Undo2,
  ArrowDownUp,
  Flag,
  Plus,
  History,
  Cpu,
  ChevronDown,
  Settings2,
  X,
  Shuffle,
  ChartNoAxesColumn,
  ScrollText,
  Check,
} from "lucide-react";
import {
  position,
  moves,
  play,
  key,
  draw,
  check,
  san,
  sq,
  type Move,
} from "./chess";
import {imitate} from "./policy";
import { search } from "./search";
import { Piece } from "./Piece";
import "@fontsource-variable/dm-sans";
import "./style.css";
const levels = [
    "Beginner",
    "Easy",
    "Intermediate",
    "Hard",
    "Expert",
    "Maximum",
  ],
  times = [100, 250, 500, 1000, 3000, 5000];
type Game = {
  line: Move[];
  human: boolean;
  resigned: boolean;
  personal?: boolean;
  level: number;
};
const fresh: Game = { line: [], human: true, resigned: false, level: 2 };
function load() {
  try {
    return JSON.parse(localStorage.knightbot) || fresh;
  } catch {
    return fresh;
  }
}
const useGame = create<Game>(() => load());
useGame.subscribe((g) => {
  try {
    localStorage.knightbot = JSON.stringify(g);
  } catch {}
});
let audio: AudioContext | undefined;
function tick(capture: boolean) {
  if (!audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  osc.type = "triangle";
  osc.frequency.value = capture ? 420 : 650;
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.07);
  gain.gain.setValueAtTime(0.24, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(now + 0.1);
}
function App() {
  const g = useGame(),
    { line, human, resigned, level, personal = false } = g,
    update = useGame.setState;
  const [flip, F] = useState(!human),
    [sel, S] = useState(-1),
    [prom, P] = useState<Move[]>([]),
    [modal, M] = useState(""),
    [side, H] = useState(human ? 0 : 1),
    [sound, V] = useState(true),
    [hints, T] = useState(true),
    [coords, C] = useState(true),
    [engine, E] = useState(false),
    [stats, A] = useState<
      ReturnType<typeof search> & { choices?: string[][] }
    >(),
    [error, B] = useState<string|false>(false);
  const drag = useRef<number | null>(null),
    log = useRef<HTMLDivElement>(null);
  const data = React.useMemo(() => {
    let s = position(),
      hist = [key(s)],
      names: string[] = [],
      lost: string[] = [];
    for (let m of line) {
      names.push(san(s, m));
      if (s.b[m.t] !== ".") lost.push(s.b[m.t]);
      else if (m.t === s.e && s.b[m.a].toLowerCase() === "p")
        lost.push(s.w ? "p" : "P");
      s = play(s, m);
      hist.push(key(s));
    }
    return { s, hist, names, lost, list: moves(s) };
  }, [line]);
  const { s, hist, names, lost, list } = data,
    last = line.at(-1),
    inCheck = check(s),
    tie = draw(s, hist);
  const ending = resigned
    ? "You resigned"
    : !list.length
      ? inCheck
        ? human === s.w
          ? "Checkmate · KnightBot wins"
          : "Checkmate · You win"
        : "Draw · Stalemate"
      : tie
        ? "Draw · " + tie
        : "";
  const thinking = !ending && s.w !== human;
  function commit(m: Move) {
    if (sound) try{tick(s.b[m.t] !== ".");}catch{}
    update({ line: [...line, m] });
    S(-1);
    P([]);
  }
  useEffect(() => {
    if (!thinking || modal || error) return;
    let active=true,worker:Worker|undefined,timer=0
    function finish(r:any){
      if(!active)return
      const m=list.find(x=>x.a===r.best?.a&&x.t===r.best?.t&&x.p===r.best?.p)
      if(!m)throw Error("No legal reply returned")
      A(r);commit(m)
    }
    function local(){
      worker?.terminate()
      clearTimeout(timer)
      timer=window.setTimeout(()=>{
        if(!active)return
        try{
          if(personal){
            const bytes=Uint8Array.from(atob(policyData),c=>c.charCodeAt(0))
            finish(imitate(s,new Float32Array(bytes.buffer)))
          }else finish(search(s,hist,Math.min(400,times[level])))
        }catch(e){B(String(e).slice(0,120))}
      },60)
    }
    if(personal)local()
    else try{
      worker=new Worker(new URL("./worker.ts",import.meta.url),{type:"module"})
      worker.onmessage=({data:r})=>{clearTimeout(timer);try{finish(r)}catch{local()}}
      worker.onerror=e=>{e.preventDefault();local()}
      worker.onmessageerror=local
      timer=window.setTimeout(local,times[level]+2000)
      worker.postMessage({s,history:hist,personal:false,ms:times[level]})
    }catch{local()}
    return ()=>{active=false;clearTimeout(timer);worker?.terminate()}
  }, [line, thinking, level, personal, modal, error, sound]);
  useEffect(() => {
    if (log.current)
      log.current.scrollTop = engine ? 0 : log.current.scrollHeight;
  }, [line, engine]);
  function choose(i: number) {
    if (ending || thinking) return;
    const ms = list.filter((m) => m.a === sel && m.t === i);
    if (ms.length > 1) P(ms);
    else if (ms.length) commit(ms[0]);
    else S(i !== sel && list.some((m) => m.a === i) ? i : -1);
  }
  function reset() {
    const white = side === 2 ? Math.random() < 0.5 : side === 0;
    update({ line: [], resigned: false, human: white });
    F(!white);
    S(-1);
    A(undefined);
    M("");
    B(false);
  }
  function player(top: boolean) {
    const w = top === flip,
      bot = w !== human,
      active = w === s.w && !ending;
    return (
      <div className="player flex items-center gap-3">
        <div className={"avatar " + (bot ? "bot" : "")}>
          {bot ? <Bot /> : <UserRound />}
        </div>
        <div>
          <strong>{bot ? "KnightBot" : "You"}</strong>
          <div className="meta">
            {bot
              ? personal
                ? "Personal CNN"
                : levels[level]
              : w
                ? "White"
                : "Black"}
          </div>
        </div>
        <div className="captured">
          {lost
            .filter((x) => (x === x.toLowerCase()) === w)
            .map((x, i) => (
              <Piece x={x} key={i} />
            ))}
        </div>
        {active && (
          <span className="turn">
            <i />
            {inCheck ? "Check · " : ""}
            {bot ? "Thinking…" : "Your turn"}
          </span>
        )}
      </div>
    );
  }
  const dialog = prom.length ? "Promote pawn" : modal;
  return (
    <div
      onPointerDown={() => {
        if (sound && window.AudioContext) {
          audio ??= new AudioContext();
          void audio.resume();
        }
      }}
    >
      <header>
        <div className="nav flex items-center">
          <div className="logo">
            <Piece x="N" />
          </div>
          KnightBot
          <div className="ml-auto flex gap-2">
            <button
              title={sound ? "Mute" : "Enable sound"}
              onClick={() => V(!sound)}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button title="Board settings" onClick={() => M("Board settings")}>
              <Settings2 />
            </button>
          </div>
        </div>
      </header>
      <main>
        <section>
          {player(true)}
          <div
            className="board"
            onPointerUp={(e) => {
              if (drag.current === null) return;
              let b = e.currentTarget.getBoundingClientRect(),
                j =
                  Math.floor((8 * (e.clientY - b.top)) / b.height) * 8 +
                  Math.floor((8 * (e.clientX - b.left)) / b.width);
              let i = flip ? 63 - j : j;
              if (
                i !== drag.current &&
                e.clientX >= b.left &&
                e.clientX < b.right &&
                e.clientY >= b.top &&
                e.clientY < b.bottom
              )
                choose(i);
              drag.current = null;
            }}
          >
            {Array.from({ length: 64 }, (_, j) => {
              let i = flip ? 63 - j : j,
                x = s.b[i],
                target = list.some((m) => m.a === sel && m.t === i);
              return (
                <button
                  key={i}
                  aria-label={sq(i) + " " + x}
                  className={[
                    "cell",
                    (j + (j >> 3)) % 2 ? "dark" : "",
                    last && (i === last.a || i === last.t) ? "last" : "",
                    sel === i ? "selected" : "",
                    inCheck && x === (s.w ? "K" : "k") ? "danger" : "",
                  ].join(" ")}
                  onPointerDown={(e) => {
                    drag.current = null;
                    if (
                      !thinking &&
                      !ending &&
                      !target &&
                      list.some((m) => m.a === i)
                    ) {
                      drag.current = i;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      if (sel !== i) S(i);
                      else drag.current = -2;
                    }
                  }}
                  onPointerMove={(e) => {
                    if (drag.current === i && e.buttons) {
                      let b = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty(
                        "--move",
                        "translate(" +
                          (e.clientX - b.left - b.width / 2) +
                          "px," +
                          (e.clientY - b.top - b.height / 2) +
                          "px)",
                      );
                      e.currentTarget.style.zIndex = "5";
                    }
                  }}
                  onLostPointerCapture={(e) => {
                    e.currentTarget.removeAttribute("style");
                    drag.current = null;
                  }}
                  onPointerUp={(e) => {
                    if (drag.current === -2) {
                      drag.current = null;
                      S(-1);
                    } else if (drag.current === null) choose(i);
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) choose(i);
                  }}
                >
                  {coords && j % 8 === 0 && <small>{sq(i)[1]}</small>}
                  {coords && j >= 56 && (
                    <small className="file">{sq(i)[0]}</small>
                  )}
                  {x !== "." && <Piece x={x} />}
                  {hints && target && (
                    <span className={x === "." ? "dot" : "ring"} />
                  )}
                </button>
              );
            })}
          </div>
          {player(false)}
          {ending && (
            <div className="result">
              {ending}
              <button onClick={reset}>Play again</button>
            </div>
          )}
          {error && (
            <button onClick={() => B(false)}>{personal?"CNN":"Classic"} · {error} · Retry</button>
          )}
        </section>
        <aside>
          <article className="controls">
            <h1>Play vs Bot</h1>
            <div className="modes sides">
              {["Classic", "Personal CNN"].map((label, i) => (
                <button
                  key={label}
                  aria-pressed={personal === !!i}
                  className={personal === !!i ? "active" : ""}
                  onClick={() => {
                    update({ personal: !!i });
                    A(undefined);
                    B(false);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {personal ? (
              <p className="info">
                Trained on 66,396 of your moves. Open Engine to see the top
                predictions after each reply.
              </p>
            ) : (
              <>
                <label>Difficulty</label>
                <div className="dropdown">
                  <ChartNoAxesColumn />
                  <select
                    aria-label="Difficulty"
                    value={level}
                    onChange={(e) => update({ level: +e.target.value })}
                  >
                    {levels.map((l, i) => (
                      <option key={l} value={i}>
                        {l}
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </div>
              </>
            )}
            <label>Play as</label>
            <div className="sides">
              {["White", "Black", "Random"].map((a, i) => (
                <button
                  key={a}
                  className={side === i ? "active" : ""}
                  onClick={() => H(i)}
                >
                  {i === 2 ? <Shuffle /> : <Piece x={i ? "k" : "K"} />}
                  {a}
                </button>
              ))}
            </div>
            <button
              className="primary"
              onClick={() =>
                line.length && !ending ? M("Start a new game?") : reset()
              }
            >
              <Plus />
              New game
            </button>
          </article>
          <article className="history">
            <div className="tabs">
              <button className={!engine ? "on" : ""} onClick={() => E(false)}>
                <History />
                Moves
              </button>
              <button className={engine ? "on" : ""} onClick={() => E(true)}>
                <Cpu />
                Engine
              </button>
            </div>
            <div className="log" ref={log}>
              {engine ? (
                <div className="stats">
                  {(personal
                    ? (stats?.choices ?? [["Predictions", "Awaiting bot move"]])
                    : [
                        ["Time limit", times[level] + " ms"],
                        ["Last depth", stats?.depth],
                        ["Nodes visited", stats?.nodes.toLocaleString()],
                        ["Search time", stats && stats.time + " ms"],
                        [
                          "White score",
                          stats &&
                            (Math.abs(stats.value) > 99000
                              ? "Mate"
                              : (stats.value / 100).toFixed(2)),
                        ],
                        [
                          "Line",
                          stats?.pv
                            .map((m) => sq(m.a) + sq(m.t) + (m.p || ""))
                            .join(" "),
                        ],
                      ]
                  ).map(([a, b]) => (
                    <div key={a}>
                      {a}
                      <strong>{b ?? "—"}</strong>
                    </div>
                  ))}
                </div>
              ) : names.length ? (
                names.map((m, i) =>
                  i % 2 ? null : (
                    <div className="row" key={i}>
                      <span>{i / 2 + 1}.</span>
                      <b>{m}</b>
                      <b>{names[i + 1]}</b>
                    </div>
                  ),
                )
              ) : (
                <div className="empty">
                  <ScrollText />
                  No moves yet
                </div>
              )}
            </div>
            <div className="actions">
              <button
                disabled={line.length < (human ? 1 : 2) || !!ending}
                onClick={() => {
                  update({ line: line.slice(0, thinking ? -1 : -2) });
                  S(-1);
                  A(undefined);
                  B(false);
                }}
              >
                <Undo2 />
                Undo
              </button>
              <button onClick={() => F(!flip)}>
                <ArrowDownUp />
                Flip
              </button>
              <button
                disabled={!!ending || !line.length}
                onClick={() => M("Resign game?")}
              >
                <Flag />
                Resign
              </button>
            </div>
          </article>
        </aside>
      </main>
      {dialog && (
        <div className="overlay">
          <article role="dialog" aria-label={dialog}>
            <h2>
              {dialog}
              <button
                title="Close"
                onClick={() => {
                  M("");
                  P([]);
                }}
              >
                <X />
              </button>
            </h2>
            {prom.length ? (
              <div className="sides">
                {prom.map((m) => (
                  <button key={m.p} onClick={() => commit(m)}>
                    <Piece x={s.w ? m.p!.toUpperCase() : m.p!} />
                  </button>
                ))}
              </div>
            ) : modal === "Board settings" ? (
              <>
                {[
                  ["Legal move hints", hints, T],
                  ["Board coordinates", coords, C],
                ].map(([name, v, set]) => (
                  <button
                    key={String(name)}
                    className="setting"
                    onClick={() => (set as typeof T)(!v)}
                  >
                    {String(name)}
                    {v ? <Check /> : "Off"}
                  </button>
                ))}
              </>
            ) : (
              <button
                className="primary"
                onClick={() => {
                  if (modal.startsWith("Resign")) {
                    update({ resigned: true });
                    M("");
                  } else reset();
                }}
              >
                {modal.startsWith("Resign") ? "Resign" : "Replace current game"}
              </button>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
