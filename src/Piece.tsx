const shapes: Record<string, string> = {
  p: "M16 40Q16 33 21 28C10 19 17 8 25 8C33 8 40 19 29 28Q34 33 34 40Z",
  r: "M13 40L16 20L11 16V7H17V12H22V7H28V12H33V7H39V16L34 20L37 40ZM16 20H34",
  b: "M13 39Q14 34 20 30C10 22 18 16 25 9C32 16 40 22 30 30Q36 34 37 39ZM19 30H31M30 15L24 22",
  n: "M10 40Q11 34 18 30Q26 26 25 20L14 26Q9 29 6 23L15 12L14 5L21 9L26 5V9Q42 13 40 40ZM27 12Q36 17 35 32",
  k: "M14 39Q17 34 13 29C0 15 14 9 23 19L25 13L27 19C36 9 50 15 37 29Q33 34 36 39ZM25 14V4M20 8H30M14 31H36M23 19L25 30L27 19",
  q: "M14 39L6 15L18 25L15 10L23 23L25 7L28 23L35 10L32 25L44 15L36 39ZM13 32Q25 28 37 32",
};
export function Piece({ x }: { x: string }) {
  let k = x.toLowerCase(),
    dark = x === k;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 50 50"
      fill={dark ? "#282337" : "#fffcf3"}
      stroke="#151326"
      strokeWidth="2.1"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={shapes[k]} />
      {k === "q" &&
        [
          [6, 15],
          [15, 10],
          [25, 7],
          [35, 10],
          [44, 15],
        ].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="2.5" />)}
      {k === "b" && <circle cx="25" cy="8" r="3" />}
      {k === "n" && (
        <circle
          cx="18"
          cy="15"
          r="1.35"
          stroke="none"
          fill={dark ? "white" : "black"}
        />
      )}
      <path d="M11 44Q10 40 15 37H35Q40 40 39 44Z" />
      {dark && (
        <path
          d={
            "M15 38H35 " +
            (
              {
                k: "M16 31H34M23 20L25 29L27 20",
                r: "M17 20H33",
                b: "M30 16L24 22M20 30H30",
                n: "M27 13Q36 19 35 32",
                q: "M14 32Q25 28 36 32",
                p: "M21 14Q17 19 21 23",
              } as Record<string, string>
            )[k]
          }
          fill="none"
          stroke="#afa6c5"
          strokeWidth="1.45"
        />
      )}
    </svg>
  );
}
