import { useId, useState } from "react";
import { MapPin, ZoomIn, ZoomOut, Monitor, ArrowUpRight } from "lucide-react";
import { officeStaff } from "../engine/desks";
import type { Day } from "../engine/types";
import { Portrait } from "./Portrait";
import "./office.css";

type Point = [number, number, number];
const project = ([x, z, h]: Point) => [
  339 + 0.9 * x - 0.7 * z,
  72 + 0.285 * x + 0.43 * z - h,
];
function poly(...points: Point[]) {
  return points.map((p) => project(p).join(",")).join(" ");
}
function Tile({
  x,
  z,
  w,
  d,
  h = 0,
  fill,
  stroke = "none",
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  h?: number;
  fill: string;
  stroke?: string;
}) {
  return (
    <polygon
      points={poly([x, z, h], [x + w, z, h], [x + w, z + d, h], [x, z + d, h])}
      fill={fill}
      stroke={stroke}
      strokeWidth=".8"
    />
  );
}
function Block({
  x,
  z,
  w,
  d,
  h,
  y = 0,
  top,
  front,
  side,
  edge = "none",
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  y?: number;
  top: string;
  front: string;
  side: string;
  edge?: string;
}) {
  return (
    <g strokeLinejoin="round" strokeWidth=".65" stroke={edge}>
      <polygon
        points={poly(
          [x, z + d, y],
          [x + w, z + d, y],
          [x + w, z + d, y + h],
          [x, z + d, y + h],
        )}
        fill={front}
      />
      <polygon
        points={poly(
          [x + w, z, y],
          [x + w, z + d, y],
          [x + w, z + d, y + h],
          [x + w, z, y + h],
        )}
        fill={side}
      />
      <Tile x={x} z={z} w={w} d={d} h={y + h} fill={top} stroke={edge} />
    </g>
  );
}
const steel = { top: "#7392a1", front: "#405869", side: "#2e4352" };
const casework = { top: "#415d71", front: "#213747", side: "#162c3c" };
const timber = { top: "#9b8170", front: "#726154", side: "#514638" };
function Plant({ x, z }: { x: number; z: number }) {
  const [a, b] = project([x, z, 0]);
  return (
    <g transform={`translate(${a} ${b})`}>
      <ellipse cx="5" cy="0" rx="18" ry="7" fill="#051723" opacity=".3" />
      <path d="M-11 -15L-8 -2Q0 3 8 -2L11 -15Z" fill="#829eac" />
      <ellipse cy="-15" rx="11" ry="4" fill="#254647" />
      {[-52, -27, -7, 16, 43, 59].map((r, i) => (
        <path
          key={i}
          d="M0 -16Q-11 -26 0 -43Q11 -25 0 -16"
          transform={`rotate(${r},0,-16)`}
          fill={["#4a937a", "#66be95", "#47826e", "#79cba5"][i % 4]}
        />
      ))}
    </g>
  );
}
function Chair({
  x,
  z,
  bright = false,
}: {
  x: number;
  z: number;
  bright?: boolean;
}) {
  const [a, b] = project([x, z, 0]);
  return (
    <g transform={`translate(${a} ${b})`}>
      <ellipse cx="1" cy="2" rx="20" ry="8" fill="#071624" opacity=".42" />
      <path
        d="M-12 0L12 -4M-6 -5L8 4M0 -2V-12"
        fill="none"
        stroke="#1b3041"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M-14 -14Q-9 -18 15 -14V-9Q6 -4 -14 -9Z" fill="#203545" />
      <ellipse cy="-14" rx="14" ry="6" fill={bright ? "#7facb8" : "#43637b"} />
      <path
        d="M-13 -21Q-13 -27 -8 -27L11 -24Q16 -23 14 -16L13 -12L-11 -15Z"
        fill={bright ? "#428b9b" : "#294858"}
        stroke="#638697"
        strokeWidth="1.5"
      />
    </g>
  );
}
function Wall({
  x,
  z,
  w,
  d,
  h = 48,
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  h?: number;
}) {
  return (
    <Block
      {...{ x, z, w, d, h }}
      top="var(--wall-cap)"
      front="var(--wall)"
      side="var(--wall-dark)"
      edge="var(--line-map)"
    />
  );
}
function Sign({ x, z, label }: { x: number; z: number; label: string }) {
  const [a, b] = project([x, z, 30]);
  return (
    <g transform={`translate(${a} ${b})`}>
      <rect
        width={label.length * 8.6 + 22}
        height="25"
        rx="7"
        x={-label.length * 4.3 - 11}
        y="-12.5"
        fill="var(--sign)"
        stroke="var(--line-map)"
      />
      <text
        textAnchor="middle"
        y="5"
        fontSize="14"
        fontWeight="600"
        fill="var(--sign-text)"
      >
        {label}
      </text>
    </g>
  );
}
function Meeting() {
  return (
    <>
      <Tile x={8} z={9} w={224} d={177} fill="var(--room)" />
      <Wall x={0} z={0} w={235} d={7} />
      <Wall x={0} z={8} w={7} d={184} />
      <Block x={65} z={10} w={109} d={3} h={32} y={9} {...casework} />
      <polygon
        points={poly([72, 14, 13], [168, 14, 13], [168, 14, 37], [72, 14, 37])}
        fill="#33607c"
      />
      <path
        d="M0 0H44M0 6H67M0 12H38"
        transform={`translate(${project([83, 16, 33]).join(" ")}) skewY(17.5)`}
        stroke="#90d5f1"
        strokeWidth="2"
      />
      {[66, 115, 164].map((x) => (
        <Chair x={x} z={45} key={x} />
      ))}
      <Block x={42} z={64} w={150} d={70} h={20} {...timber} />
      <Block
        x={42}
        z={64}
        w={150}
        d={70}
        y={20}
        h={3}
        top="#c4a58c"
        front="#997964"
        side="#715a4b"
      />
      <Tile x={87} z={94} w={59} d={12} h={24} fill="#546068" />
      {[63, 112, 161].map((x) => (
        <Tile key={x} x={x} z={117} w={18} d={12} h={24} fill="#e1e7e1" />
      ))}
      {[66, 115, 164].map((x) => (
        <Chair x={x} z={153} key={x} bright />
      ))}
      <Plant x={211} z={32} />
      <Wall x={0} z={188} w={146} d={7} h={14} />
      <Wall x={206} z={188} w={30} d={7} h={14} />
      <Sign x={112} z={0} label="Переговорная" />
    </>
  );
}
function Server({ count }: { count: number }) {
  return (
    <>
      <Tile x={8} z={202} w={225} d={241} fill="var(--server)" />
      <Wall x={0} z={196} w={7} d={253} h={38} />
      <Wall x={0} z={196} w={234} d={6} h={38} />
      <Tile x={20} z={302} w={193} d={99} fill="var(--server-mat)" />
      {Array.from({ length: count }, (_, i) => {
        const x = 24 + i * 66,
          z = 229;
        return (
          <g key={i}>
            <Block
              x={x}
              z={z}
              w={47}
              d={56}
              h={73}
              {...casework}
              edge="#638597"
            />
            <Tile x={x + 6} z={z + 7} w={34} d={41} h={74} fill="#253b4c" />
            {Array.from({ length: 8 }, (_, j) => (
              <g
                key={j}
                transform={`translate(${project([x + 3, z + 57, 65 - j * 8]).join(" ")}) skewY(17.5)`}
              >
                <rect width="37" height="6" rx="1" fill="#0f222f" />
                <rect x="4" y="2" width="18" height="2" fill="#475f70" />
                <circle
                  cx="30"
                  cy="3"
                  r="1.7"
                  fill={j === 4 && i === 1 ? "#ffbd73" : "#77dfb5"}
                />
                <circle cx="34" cy="3" r=".9" fill="#5ed2f3" />
              </g>
            ))}
          </g>
        );
      })}
      <Block x={32} z={353} w={79} d={49} h={22} {...steel} />
      <Block x={40} z={361} w={63} d={34} h={5} y={22} {...casework} />
      {[0, 1, 2, 3].map((i) => (
        <Tile
          key={i}
          x={44 + i * 14}
          z={365}
          w={9}
          d={18}
          h={28}
          fill="#5ba1bd"
        />
      ))}
      <Block x={167} z={371} w={41} d={47} h={29} {...casework} />
      <Block x={170} z={375} w={36} d={38} h={6} y={29} {...steel} />
      <Sign x={75} z={216} label="Серверная" />
    </>
  );
}
function Divider({ x, z, d }: { x: number; z: number; d: number }) {
  return (
    <>
      <Wall x={x} z={z} w={7} d={d} h={11} />
      <polygon
        points={poly(
          [x + 7, z, 11],
          [x + 7, z + d, 11],
          [x + 7, z + d, 35],
          [x + 7, z, 35],
        )}
        fill="#87b8c5"
        opacity=".22"
        stroke="#88aaba"
      />
      {[0, d / 2, d].map((n) => (
        <Block key={n} x={x} z={z + n} w={7} d={3} h={37} {...steel} />
      ))}
    </>
  );
}
function Furniture({ day, office }: { day: number; office: number }) {
  return (
    <>
      <Block
        x={0}
        z={0}
        w={700}
        d={450}
        h={17}
        y={-18}
        top="var(--floor)"
        front="var(--foundation)"
        side="var(--foundation-dark)"
        edge="var(--line-map)"
      />
      <Tile x={0} z={0} w={700} d={450} fill="var(--floor)" />
      <Tile x={246} z={10} w={445} d={320} fill="var(--work-zone)" />
      <Tile x={246} z={16} w={446} d={147} fill="var(--creative)" />
      <Tile x={246} z={189} w={446} d={141} fill="var(--sales)" />
      <Tile x={247} z={338} w={444} d={103} fill="var(--break-zone)" />
      {Array.from({ length: 14 }, (_, i) => (
        <Tile
          key={i}
          x={i * 50}
          z={0}
          w={0.8}
          d={450}
          h={0.6}
          fill="var(--grid)"
        />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <Tile
          key={i}
          x={0}
          z={i * 50}
          w={700}
          d={0.8}
          h={0.6}
          fill="var(--grid)"
        />
      ))}
      <Wall x={237} z={0} w={463} d={8} />
      {Array.from({ length: 8 }, (_, i) => {
        const x = 247 + i * 56;
        return (
          <g key={i}>
            <polygon
              points={poly(
                [x, 9, 10],
                [x + 49, 9, 10],
                [x + 49, 9, 42],
                [x, 9, 42],
              )}
              fill="var(--glass-map)"
              stroke="var(--line-map)"
            />
            <polygon
              points={poly(
                [x + 5, 10, 12],
                [x + 13, 10, 12],
                [x + 28, 10, 41],
                [x + 21, 10, 41],
              )}
              fill="#b9e8ef"
              opacity=".24"
            />
          </g>
        );
      })}
      <Wall x={693} z={8} w={7} d={442} h={24} />
      <Divider x={234} z={0} d={115} />
      <Divider x={234} z={197} d={104} />
      <Divider x={234} z={375} d={74} />
      <Meeting />
      <Server count={day >= 61 ? 3 : 2} />
      <Plant x={675} z={31} />
      <Plant x={262} z={316} />
      <Sign x={357} z={0} label={office === 1 ? "Редакция" : "Поддержка"} />
      <Sign x={565} z={0} label={office === 1 ? "Продажи" : "Логистика"} />
    </>
  );
}
function BreakRoom() {
  return (
    <>
      <Block
        x={311}
        z={374}
        w={107}
        d={42}
        h={15}
        top="#467f7f"
        front="#346463"
        side="#235054"
      />
      <Block
        x={311}
        z={370}
        w={107}
        d={10}
        h={37}
        top="#639e9d"
        front="#366f70"
        side="#285759"
      />
      <Block
        x={311}
        z={380}
        w={9}
        d={37}
        h={22}
        top="#5c9696"
        front="#346463"
        side="#235054"
      />
      <Block
        x={409}
        z={380}
        w={9}
        d={37}
        h={22}
        top="#5c9696"
        front="#346463"
        side="#235054"
      />
      <Block x={464} z={383} w={68} d={34} h={16} {...timber} />
      <Tile x={473} z={388} w={21} d={17} h={17} fill="#dfebe9" />
      <Tile x={479} z={390} w={21} d={17} h={18} fill="#aabdbd" />
      <Block x={594} z={380} w={74} d={53} h={27} {...casework} />
      <Block x={609} z={388} w={46} d={36} h={24} y={27} {...steel} />
      <Block x={612} z={389} w={38} d={30} h={5} y={51} {...casework} />
      <Tile x={618} z={393} w={21} d={17} h={57} fill="#d2e1e5" />
      <Plant x={280} z={421} />
      <Plant x={555} z={400} />
      <Wall x={0} z={443} w={150} d={7} h={11} />
      <Wall x={212} z={443} w={488} d={7} h={11} />
    </>
  );
}
type Station = { name: string; task?: Day["tasks"][number] };
function Desk({
  x,
  z,
  n,
  staff,
  active,
  open,
}: {
  x: number;
  z: number;
  n: number;
  staff: Station;
  active: boolean;
  open: () => void;
}) {
  const [a, b] = project([x, z, 0]);
  const [px, py] = project([x + 4, z + 37, 32]);
  const c = active ? "#6ee7ff" : n % 2 ? "#82b2c2" : "#a8b8c0";
  return (
    <g
      className={"map-desk" + (active ? " is-active" : "")}
      role="button"
      aria-label={"Рабочее место " + (n + 1)}
      tabIndex={0}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      }}
    >
      <title>{staff.name + " · ПК-" + String(n + 1).padStart(2, "0")}</title>
      <polygon
        points={poly(
          [x - 55, z - 45, 1],
          [x + 50, z - 45, 1],
          [x + 50, z + 54, 1],
          [x - 55, z + 54, 1],
        )}
        fill={active ? "#39c8e9" : "transparent"}
        fillOpacity=".22"
        stroke={active ? "#65ddff" : "transparent"}
        strokeWidth="2"
        className="map-outline"
      />
      <Tile x={x - 43} z={z - 32} w={87} d={55} h={1.5} fill="#10223280" />
      {[-37, 33].map((offset) => (
        <Block
          key={offset}
          x={x + offset}
          z={z - 24}
          w={5}
          d={43}
          h={18}
          {...casework}
        />
      ))}
      <Block
        x={x - 42}
        z={z - 28}
        w={84}
        d={49}
        h={4}
        y={18}
        top={c}
        front={active ? "#2c8fa9" : "#506f80"}
        side="#445766"
        edge="#314856"
      />
      <Block x={x - 27} z={z - 21} w={47} d={10} h={2} y={22} {...casework} />
      <Block x={x - 10} z={z - 17} w={10} d={5} h={10} y={24} {...steel} />
      <Block
        x={x - 30}
        z={z - 19}
        w={52}
        d={5}
        h={29}
        y={29}
        {...casework}
        edge="#64859e"
      />
      <polygon
        points={poly(
          [x - 27, z - 13, 32],
          [x + 19, z - 13, 32],
          [x + 19, z - 13, 55],
          [x - 27, z - 13, 55],
        )}
        fill={active ? "#106c92" : "#265875"}
      />
      <g
        transform={`translate(${project([x - 22, z - 12, 50]).join(" ")}) skewY(17.5)`}
      >
        <path
          d="M0 0H30M0 5H14M0 10H23"
          stroke={active ? "#8aeaff" : "#87b6c8"}
          strokeWidth="2"
        />
        <rect
          x="26"
          y="7"
          width="7"
          height="7"
          fill={staff.task ? "#ffc873" : "#8acbb4"}
        />
      </g>
      <Tile x={x - 24} z={z + 2} w={34} d={12} h={23} fill="#203846" />
      <Tile x={x + 18} z={z + 3} w={9} d={9} h={23} fill="#394e60" />
      <Block
        x={x + 28}
        z={z - 19}
        w={9}
        d={10}
        y={22}
        h={8}
        top={n % 2 ? "#d1a569" : "#e6e9eb"}
        front="#5e7180"
        side="#465766"
      />
      <Chair x={x + 5} z={z + 40} bright={active} />
      <g transform={`translate(${px} ${py})`}>
        <circle
          r={active ? 20 : 16}
          fill={active ? "#a2edfc" : "#193849"}
          stroke={active ? "#a6efff" : "#66879c"}
          strokeWidth="1"
        />
        <g transform={active ? "translate(-18 -18)" : "translate(-14 -14)"}>
          <Portrait size={active ? 36 : 28} name={staff.name} />
        </g>
      </g>
      <g transform={`translate(${a + 41} ${b + 1})`}>
        <rect
          x="-15"
          y="-10"
          width="30"
          height="20"
          rx="6"
          fill={active ? "#68dbf7" : "var(--sign)"}
          stroke={active ? "#d6f8ff" : "var(--line-map)"}
        />
        <text
          x="0"
          y="5"
          textAnchor="middle"
          fontSize="14"
          fontWeight="700"
          fill={active ? "#0e3346" : "var(--sign-text)"}
        >
          {String(n + 1).padStart(2, "0")}
        </text>
      </g>
    </g>
  );
}
type Props = {
  day: number;
  office: number;
  person: string;
  open: (n: number) => void;
  data?: Day;
  activeDesk?: number;
};
export function Office({ day, office, person, open, data, activeDesk }: Props) {
  const [zoom, setZoom] = useState(false);
  const id = useId();
  const names = officeStaff(day, office, person, data);
  const selected =
    activeDesk === undefined
      ? names.findIndex((t) => t.name === person)
      : activeDesk - (office - 1) * 8;
  const chosen = names[selected];
  const cols = names.length / 2;
  const coords = [0, 1].flatMap((row) =>
    Array.from({ length: cols }, (_, i) => ({
      x: cols === 3 ? 318 + i * 144 : 302 + i * 111,
      z: row ? 264 : 109,
    })),
  );
  const pos = coords[selected];
  const [cx, cy] = pos ? project([pos.x, pos.z, 13]) : [490, 248];
  const view = zoom
    ? `${Math.max(0, Math.min(cx - 265, 452))} ${Math.max(0, Math.min(cy - 152, 205))} 530 308`
    : "0 0 992 513";
  return (
    <section className="office-stage" aria-label="Карта офиса">
      <div className="office-head">
        <span>
          <MapPin size={17} /> {office === 1 ? "Вектор" : "Север"} · Офис{" "}
          {office}
        </span>
        <button
          className="icon"
          aria-label={zoom ? "Показать весь офис" : "Приблизить карту"}
          title={zoom ? "Показать весь офис" : "Приблизить карту"}
          onClick={() => setZoom(!zoom)}
        >
          {zoom ? <ZoomOut /> : <ZoomIn />}
        </button>
      </div>
      <svg
        viewBox={view}
        className="office-plan"
        aria-label="Карта офиса"
        role="group"
        aria-labelledby={id}
      >
        <title id={id}>Карта офиса {office === 1 ? "Вектор" : "Север"}</title>
        <Furniture day={day} office={office} />
        {coords.map(({ x, z }, i) => (
          <Desk
            key={i}
            x={x}
            z={z}
            n={i}
            staff={names[i]}
            active={i === selected}
            open={() => open(i)}
          />
        ))}
        <BreakRoom />
      </svg>
      <div className="office-bottom">
        {chosen ? (
          <button
            className="office-current"
            aria-label={"Перейти к компьютеру · " + chosen.name}
            onClick={() => open(selected)}
          >
            <Portrait name={chosen.name} size={36} />
            <span>
              <b>{chosen.name}</b>
              <small>
                ПК-{String(selected + 1).padStart(2, "0")}
                {chosen.task ? " · " + chosen.task.role : ""}
              </small>
            </span>
            <ArrowUpRight size={17} />
          </button>
        ) : (
          <span>Выбери рабочее место</span>
        )}
        <div className="office-shortcuts">
          {names.map((entry, i) => (
            <button
              key={i}
              title={entry.name}
              aria-pressed={i === selected}
              aria-label={
                "Открыть ПК-" +
                String(i + 1).padStart(2, "0") +
                " · " +
                entry.name
              }
              onClick={() => open(i)}
            >
              <Monitor />
              {String(i + 1).padStart(2, "0")}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
