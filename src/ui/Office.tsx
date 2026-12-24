import { useState } from "react";
import { Maximize2, Minimize2, MapPin } from "lucide-react";
const palette = [
  "#63d4ff",
  "#f4bd6d",
  "#7ad9a9",
  "#7eacff",
  "#ff9377",
  "#a1bccc",
];
function Desk({
  x,
  y,
  n,
  active,
  open,
}: {
  x: number;
  y: number;
  n: number;
  active: boolean;
  open: () => void;
}) {
  return (
    <g
      transform={"translate(" + x + " " + y + ")"}
      onClick={open}
      role="button"
      aria-label={"Рабочее место " + (n + 1)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") open();
      }}
      className="desk"
    >
      <ellipse cx="0" cy="12" rx="45" ry="17" fill="#060d17" opacity=".55" />
      <path d="M-38 0v15l5 3V3M37 0v15l-5 3V3M3 16v16l-5-3V13" fill="#4a6374" />
      <path d="M-40 -4 0 15 40 -4 40 2 0 21 -40 2Z" fill="#3a5469" />
      <path
        d="M-40 -4 0 -23 40 -4 0 15Z"
        fill={active ? "#8ccbe2" : "#648498"}
        stroke={active ? "#63ddff" : "#8ba5b5"}
      />
      <path d="m-20 -9 6 -4 17 7 -6 4Z" fill="#213442" />
      <path
        d="M-21 -12v-19L4 -19V0Z"
        fill="#15222f"
        stroke="#90abbf"
        strokeWidth="1.5"
      />
      <path d="M-18 -14v-13L1 -18v13Z" fill={active ? "#54d4ff" : "#41687f"} />
      <path d="M0 5l15 -7 8 4 -15 7Z" fill="#d0e3ef" />
      <ellipse cx="19" cy="16" rx="13" ry="7" fill="#24394d" />
      <path d="M8 16v-10q11 1 22 -6v10q-8 9 -22 6" fill="#2c4557" />
      <circle cx="18" cy="2" r="7" fill={palette[n % 6]} />
      {active && (
        <>
          <ellipse
            cy="2"
            rx="55"
            ry="32"
            fill="none"
            stroke="#5bddff"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
          <path d="M0 -37l-6 -9h12z" fill="#69e1ff" />
        </>
      )}
    </g>
  );
}
export function Office({
  day,
  person,
  open,
  office,
}: {
  day: number;
  person: string;
  open: (n: number) => void;
  office: number;
}) {
  const [large, setLarge] = useState(false);
  const desks = [
    [249, 133],
    [333, 175],
    [165, 175],
    [249, 217],
    [417, 217],
    [333, 259],
    [501, 259],
    [417, 301],
  ];
  return (
    <section className={"map " + (large ? "large" : "")}>
      <div className="maptop">
        <span>
          <MapPin size={16} />
          Офис {office} · {office === 1 ? "Вектор" : "Север"}
        </span>
        <button
          className="icon"
          title={large ? "Свернуть карту" : "Развернуть карту"}
          onClick={() => setLarge(!large)}
        >
          {large ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      <svg viewBox="0 -22 660 402" aria-label="Карта офиса">
        <defs>
          <linearGradient id="floor" x2="0" y2="1">
            <stop stopColor="#284353" />
            <stop offset="1" stopColor="#172734" />
          </linearGradient>
          <pattern
            id="grid"
            width="32"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 8L16 0 32 8 16 16Z"
              stroke="#7898af"
              strokeOpacity=".14"
              fill="none"
            />
          </pattern>
        </defs>
        <path
          d="M32 183 309 44 626 203 626 220 351 358 32 199Z"
          fill="#14202c"
          stroke="#547386"
        />
        <path d="M32 183 309 44 626 203 351 341Z" fill="url(#floor)" />
        <path
          d="M32 183 309 44 626 203 351 341Z"
          fill="url(#grid)"
          stroke="#648296"
        />
        <path d="M32 183V129L309 -10V44Z" fill="#365568" />
        <path d="M309 44V-10L626 149V203Z" fill="#253f52" />
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d="M0 0V-39L39 -58V-19Z"
            fill="#294455"
            stroke="#7ea1b8"
            transform={
              "translate(" + (40 + 45 * i) + " " + (174 - 22.5 * i) + ")"
            }
          />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <path
            key={i}
            d="M0 0V-39L38 -20V19Z"
            fill="#203545"
            stroke="#557789"
            transform={
              "translate(" + (316 + 44 * i) + " " + (41 + 22 * i) + ")"
            }
          />
        ))}
        <g transform="translate(137 130)">
          <path
            d="M-74 26L0 -11 64 21 -10 58Z"
            fill="#274353"
            stroke="#6c8c9f"
          />
          <path d="M-49 14L-8 -7 43 18 2 40Z" fill="#52788f" stroke="#8faebf" />
          {[-30, 0, 30].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={-1 + x / 2} rx="10" ry="5" fill="#132734" />
              <ellipse
                cx={x - 12}
                cy={35 + x / 2}
                rx="10"
                ry="5"
                fill="#132734"
              />
            </g>
          ))}
        </g>
        {[0, 1, 2].map((n) => (
          <g
            key={n}
            transform={
              "translate(" + (404 + 32 * n) + " " + (94 + n * 16) + ")"
            }
          >
            <path d="M-19 0v-52l26 13V13Z" fill="#142532" stroke="#5f8093" />
            <path d="M7 13v-52l20 -10V3Z" fill="#203543" />
            <path d="M-19 -52L1 -62 27 -49 7 -39Z" fill="#506d81" />
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d="M-14 -43l15 7"
                transform={"translate(0 " + i * 8 + ")"}
                stroke={i === 2 ? "#60dec0" : "#577388"}
                strokeWidth="3"
              />
            ))}
          </g>
        ))}
        {desks.slice(0, day > 15 ? 8 : 6).map(([x, y], n) => (
          <Desk
            key={n}
            x={x}
            y={y}
            n={n}
            active={n === 0}
            open={() => open(n)}
          />
        ))}
        <g fill="#e1f3fc" fontSize="13" textAnchor="middle">
          <text x="109" y="106">
            Переговорная
          </text>
          <text x="456" y="57">
            Серверная
          </text>
        </g>
        <g transform="translate(245 68)">
          <rect
            x="-78"
            y="-13"
            width="156"
            height="28"
            rx="7"
            fill="#13374a"
            stroke="#5ab5d9"
          />
          <text
            fill="#bdeeff"
            fontSize="14"
            fontWeight="600"
            textAnchor="middle"
            y="5"
          >
            {person}
          </text>
        </g>
      </svg>
    </section>
  );
}
