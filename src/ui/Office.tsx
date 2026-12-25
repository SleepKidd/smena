import {
  useId,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from "react";
import {
  MapPin,
  ZoomIn,
  ZoomOut,
  Monitor,
  ArrowUpRight,
  Printer,
  Server as RackIcon,
} from "lucide-react";
import { deskFor, officeStaff } from "../engine/desks";
import type { State } from "../engine/sim";
import type { Day } from "../engine/types";
import { Portrait } from "./Portrait";
import { ComputerGallery, OfficePhoto } from "./OfficePhoto";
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
    <g className="room-label" transform={`translate(${a} ${b})`}>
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
function Server({ count, online }: { count: number; online: boolean }) {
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
                  className="rack-led"
                  style={{ animationDelay: -j * 0.19 + "s" }}
                  fill={online ? "#77dfb5" : "#e4944c"}
                />
                <circle
                  cx="34"
                  cy="3"
                  r=".9"
                  fill={online ? "#5ed2f3" : "#869580"}
                />
                {j === 1 && (
                  <path
                    d="M4 3H21"
                    stroke="#93afbf"
                    strokeWidth="2"
                    strokeDasharray="1 1"
                  />
                )}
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
      <g
        transform={`translate(${project([64, 369, 29]).join(" ")}) skewY(17.5)`}
      >
        <path
          d="M-11 0H24"
          stroke="#81ecbb"
          strokeWidth="2"
          strokeDasharray="2 2"
        />
        <path
          d="M-10 4Q-4 27 8 15Q29 -2 32 10"
          fill="none"
          stroke="#efb178"
          strokeWidth="2"
        />
        <path
          d="M-5 4Q12 17 10 5Q15 -4 23 9"
          fill="none"
          stroke="#79c8ef"
          strokeWidth="1.7"
        />
      </g>
      <Block x={166} z={360} w={42} d={27} h={8} y={35} {...casework} />
      <Tile x={171} z={365} w={33} d={18} h={44} fill="#607489" />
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
function AccessPoint({ x, z }: { x: number; z: number }) {
  const [a, b] = project([x, z, 40]);
  return (
    <g transform={`translate(${a} ${b})`}>
      <ellipse cx="0" cy="4" rx="14" ry="5" fill="#8299a8" />
      <ellipse rx="14" ry="6" fill="#e1eff4" />
      <ellipse rx="8" ry="3" fill="#bad7e2" />
      <path
        d="M-6 0H5"
        stroke="#13b384"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </g>
  );
}
function Equipment({
  name,
  open,
  children,
}: {
  name: string;
  open?: () => void;
  children: ReactNode;
}) {
  return (
    <g
      className={open ? "map-equipment" : undefined}
      aria-label={open ? name : undefined}
      role={open ? "button" : undefined}
      tabIndex={open ? 0 : undefined}
      onClick={open}
      onKeyDown={(e) => {
        if (open && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          open();
        }
      }}
    >
      <title>{name}</title>
      {children}
    </g>
  );
}
function Furniture({
  day,
  office,
  onServer,
  online,
  uid,
}: {
  day: number;
  office: number;
  onServer?: () => void;
  online: boolean;
  uid: string;
}) {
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
      {Array.from({ length: 25 }, (_, i) => (
        <Tile
          key={i}
          x={247}
          z={11 + i * 17}
          w={444}
          d={0.75}
          h={0.5}
          fill="#caa47621"
        />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <Tile
          key={i}
          x={255 + i * 34}
          z={11}
          w={1}
          d={430}
          h={0.5}
          fill="#453e3632"
        />
      ))}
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
      <defs>
        <linearGradient id={uid + "-light"} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stopColor="#d0edfa" stopOpacity=".24" />
          <stop offset="1" stopColor="#fff4c4" stopOpacity=".02" />
        </linearGradient>
        <linearGradient id={uid + "-window"} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stopColor="#73bad4" />
          <stop offset=".75" stopColor="#c1dbe0" />
          <stop offset="1" stopColor="#86acba" />
        </linearGradient>
      </defs>
      {Array.from({ length: 8 }, (_, i) => {
        const x = 247 + i * 56;
        return (
          <g key={i}>
            <polygon
              points={poly(
                [x, 10, 1],
                [x + 49, 10, 1],
                [x + 90, 235, 1],
                [x + 41, 235, 1],
              )}
              fill={"url(#" + uid + "-light)"}
            />
            <polygon
              points={poly(
                [x, 9, 10],
                [x + 49, 9, 10],
                [x + 49, 9, 42],
                [x, 9, 42],
              )}
              fill={"url(#" + uid + "-window)"}
              stroke="#547687"
            />
            <polygon
              points={poly(
                [x + 3, 10, 11],
                [x + 24, 10, 11],
                [x + 24, 10, 25 + (i % 3) * 3],
                [x + 3, 10, 25 + (i % 3) * 3],
              )}
              fill="#6495ad"
              opacity=".8"
            />
            <polygon
              points={poly(
                [x + 27, 10, 11],
                [x + 49, 10, 11],
                [x + 49, 10, 16 + (i % 2) * 4],
                [x + 27, 10, 16 + (i % 2) * 4],
              )}
              fill="#507b90"
              opacity=".65"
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
      <g className="glass">
        <polygon
          points={poly(
            [233, 116, 8],
            [233, 190, 8],
            [233, 190, 48],
            [233, 116, 48],
          )}
          fill="#b9e8ec"
          opacity=".14"
        />
        <path
          d={
            "M" +
            project([233, 116, 2]).join(" ") +
            "L" +
            project([233, 116, 48]).join(" ") +
            "L" +
            project([233, 190, 48]).join(" ") +
            "L" +
            project([233, 190, 2]).join(" ")
          }
          fill="none"
          stroke="#90b5bc"
          strokeWidth="2"
        />
        <path
          d={
            "M" +
            project([233, 168, 18]).join(" ") +
            "L" +
            project([233, 168, 29]).join(" ")
          }
          stroke="#badddf"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <polygon
          points={poly(
            [233, 118, 8],
            [233, 135, 8],
            [233, 163, 48],
            [233, 154, 48],
          )}
          fill="#f3faff"
          opacity=".13"
        />
      </g>
      <g className="pendants">
        {[67, 154].map((x) => (
          <g key={x}>
            <path
              d={"M" + project([x, 99, 68]).join(" ") + "V21"}
              stroke="#878b8d"
              strokeWidth="1.5"
              opacity=".55"
            />
            <g transform={`translate(${project([x, 99, 66]).join(" ")})`}>
              <ellipse rx="23" ry="15" cy="12" fill="#ffffa6" opacity=".09" />
              <ellipse rx="20" ry="5" fill="#a48459" />
              <ellipse rx="17" ry="3" cy="3" fill="#ffe59a" />
            </g>
          </g>
        ))}
      </g>
      <Equipment name="Серверная" open={onServer}>
        <polygon
          className="gear-outline"
          points={poly(
            [12, 210, 0],
            [221, 210, 0],
            [221, 352, 0],
            [12, 352, 0],
          )}
        />
        <Server count={day >= 61 ? 3 : 2} online={online} />
      </Equipment>
      {day >= 31 && <AccessPoint x={240} z={167} />}
      {day >= 16 && (
        <>
          <Block x={257} z={335} w={424} d={5} h={8} {...steel} />
          <Divider x={451} z={342} d={93} />
        </>
      )}
      {day >= 46 && (
        <>
          <Block x={251} z={155} w={174} d={8} h={18} {...steel} />
          <Block x={507} z={155} w={180} d={8} h={18} {...steel} />
        </>
      )}
      {day >= 106 && (
        <>
          <Block x={681} z={334} w={12} d={15} h={37} {...casework} />
          <Tile x={682} z={335} w={8} d={12} h={38} fill="#90dbb7" />
        </>
      )}
      {office === 2 && (
        <>
          <Tile x={275} z={39} w={409} d={260} h={1.6} fill="#b9a78422" />
          <Plant x={271} z={45} />
          <Plant x={639} z={166} />
        </>
      )}
      <Plant x={675} z={31} />
      <Plant x={262} z={316} />
      <Sign x={357} z={0} label={office === 1 ? "Редакция" : "Поддержка"} />
      <Sign x={565} z={0} label={office === 1 ? "Продажи" : "Логистика"} />
    </>
  );
}
function BreakRoom({
  onPrinter,
  printed,
  printing,
  office,
}: {
  onPrinter?: () => void;
  printed: number;
  printing: boolean;
  office: number;
}) {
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
      <Equipment name="Принтер" open={onPrinter}>
        <polygon
          className="gear-outline"
          points={poly(
            [585, 355, 1],
            [680, 355, 1],
            [680, 435, 1],
            [585, 435, 1],
          )}
        />
        <Block x={594} z={380} w={74} d={53} h={23} {...casework} />
        <Block
          x={606}
          z={383}
          w={50}
          d={42}
          h={18}
          y={23}
          top="#d4e5e9"
          front="#a1b9c6"
          side="#708c9f"
          edge="#596f7d"
        />
        <Block x={609} z={385} w={43} d={33} h={8} y={41} {...casework} />
        <Block
          x={607}
          z={383}
          w={47}
          d={40}
          h={4}
          y={49}
          top="#e1edf0"
          front="#9fb4be"
          side="#7792a5"
        />
        <Tile x={612} z={387} w={36} d={30} h={54} fill="#a2b1c2" />
        <Tile x={616} z={389} w={30} d={23} h={55} fill="#e4ecf1" />
        <Block x={618} z={421} w={27} d={5} h={4} y={41} {...steel} />
        <g
          transform={`translate(${project([610, 426, 35]).join(" ")}) skewY(17.5)`}
        >
          <rect width="37" height="6" rx="2" fill="#273c4d" />
          <ellipse
            cx="39"
            cy="-12"
            rx="2"
            ry="1.7"
            fill={printing ? "#87ebbc" : "#ffbd6d"}
          />
        </g>
        {printed > 0 && (
          <g className="printed-page" key={printed}>
            <Tile x={613} z={427} w={36} d={20} h={33} fill="#eff3f2" />
            {[0, 1, 2].map((n) => (
              <Tile
                key={n}
                x={616}
                z={430 + n * 5}
                w={24 - n * 4}
                d={1.2}
                h={34}
                fill="#8ca1af"
              />
            ))}
          </g>
        )}
      </Equipment>
      <Block x={461} z={381} w={78} d={37} h={19} {...casework} />
      <Block x={460} z={381} w={82} d={40} h={4} y={19} {...timber} />
      <Block x={482} z={381} w={29} d={5} h={19} y={23} {...casework} />
      <Tile x={475} z={395} w={32} d={15} h={24} fill="#274254" />
      <Block x={463} z={411} w={75} d={10} h={17} y={21} {...steel} />
      <g
        transform={`translate(${project([465, 423, 34]).join(" ")}) skewY(17.5)`}
      >
        <path d="M1 0H66" stroke="#83e9fc" strokeWidth="2" />
        <text
          y="12"
          x="30"
          fontSize="10"
          textAnchor="middle"
          fill="#eff9ff"
          fontWeight="600"
        >
          {office === 1 ? "IT · Вектор" : "IT · Север"}
        </text>
      </g>
      <Plant x={280} z={421} />
      <Plant x={560} z={400} />
      <Tile x={336} z={385} w={26} d={22} h={17} fill="#d2a16b" />
      <Tile x={373} z={385} w={21} d={18} h={17} fill="#7eaabd" />
      <Wall x={0} z={443} w={150} d={7} h={11} />
      <Wall x={212} z={443} w={488} d={7} h={11} />
    </>
  );
}
type Station = { name: string; task?: Day["tasks"][number] };
function Colleague({ name, n }: { name: string; n: number }) {
  const long = /^(Анна|Вера|Лидия|Лена|Кира|Соня|Аня|Мария|Ирина)/.test(name);
  const color = [
    "#c68154",
    "#4b909c",
    "#385675",
    "#7c9067",
    "#b36455",
    "#6686a4",
    "#b49756",
    "#405870",
  ][n];
  const hair = [
    "#613f29",
    "#7a5141",
    "#1e3143",
    "#442e29",
    "#573e33",
    "#203643",
    "#48372a",
    "#7f5435",
  ][n];
  return (
    <g>
      <path
        d="M-11 -7L-24 -6L-27 4L-20 7L-12 1M9 -7L18 -13L12 -21L7 -17L11 -11"
        fill={color}
      />
      <path
        d="M-25 -5Q-31 -6 -37 -13L-40 -9Q-36 -2 -24 3M14 -15L8 -24L1 -24L0 -20L9 -11Z"
        fill="#e1aa82"
      />
      <path
        d="M-14 3Q-14 -14 -5 -16L8 -14Q18 -8 12 6L5 12L-9 10Z"
        fill={color}
      />
      <path
        d="M-13 0Q-7 -7 0 -7L9 -3L13 6L7 12L-8 9Z"
        fill="#061a2b"
        opacity=".2"
      />
      <path d="M-5 -14L-5 -9L3 -8L7 -17" fill="#d68c61" />
      <path
        d="M-15 -25Q-14 -37 1 -37Q12 -35 11 -23L6 -16Q2 -9 -6 -11L-12 -17L-17 -20Z"
        fill="#e1ac84"
      />
      <path
        d="M-15 -24Q-17 -35 -6 -39Q0 -41 7 -39Q17 -34 11 -20L7 -14L0 -14L-3 -21L-10 -25Z"
        fill={hair}
      />
      <path
        d="M-14 -30Q-3 -42 8 -34Q0 -31 -4 -28Z"
        fill="#e1bc89"
        opacity=".24"
      />
      {long && (
        <>
          <path d="M2 -32Q17 -33 15 -20L12 -8L2 -3L-2 -17Z" fill={hair} />
          <path
            d="M2 -29Q11 -26 12 -23L9 -15"
            fill="none"
            stroke="#e5b484"
            strokeWidth="1"
            opacity=".42"
          />
        </>
      )}
      <ellipse cx="-5" cy="-21" rx="3" ry="4" fill="#d39167" />
      {(n === 2 || n === 5) && (
        <>
          <path
            d="M-9 -21Q-7 -45 11 -33"
            fill="none"
            stroke="#183444"
            strokeWidth="3"
          />
          <rect
            x="-10"
            y="-25"
            width="7"
            height="10"
            rx="3"
            fill="#273d54"
            stroke="#7eaac1"
          />
          <path
            d="M-8 -17L-19 -14"
            stroke="#203648"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}
      <path d="M-10 9Q-5 12 9 10L10 15L-11 16Z" fill="#1e3c4e" />
    </g>
  );
}
function Desk({
  x,
  z,
  n,
  staff,
  active,
  open,
  status,
  online,
}: {
  x: number;
  z: number;
  n: number;
  staff: Station;
  active: boolean;
  open?: () => void;
  status?: "waiting" | "verified";
  online: boolean;
}) {
  const [a, b] = project([x, z, 0]);
  const [px, py] = project([x + 5, z + 37, 23]);
  const c = n % 3 === 0 ? "#c9ac89" : n % 2 ? "#86a2ad" : "#a8b8c0";
  return (
    <g
      className={"map-desk" + (active ? " is-active" : "")}
      role={open ? "button" : undefined}
      aria-label={open ? "Рабочее место " + (n + 1) : undefined}
      tabIndex={open ? 0 : undefined}
      onClick={open}
      onKeyDown={(event) => {
        if (open && (event.key === "Enter" || event.key === " ")) {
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
      <polygon
        points={poly(
          [x - 43, z - 25, 1],
          [x + 45, z - 25, 1],
          [x + 60, z + 40, 1],
          [x - 21, z + 40, 1],
        )}
        fill="#031621"
        opacity=".22"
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
      {n % 3 !== 1 && (
        <>
          <Block
            x={x - 27}
            z={z - 21}
            w={47}
            d={10}
            h={2}
            y={22}
            {...casework}
          />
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
            className="office-screen"
            style={{ animationDelay: -n * 1.14 + "s" }}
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
              fill={online ? "#8acbb4" : "#e6aa77"}
            />
          </g>
        </>
      )}
      {n % 3 === 1 && (
        <>
          <Block x={x - 30} z={z - 10} w={42} d={21} h={2} y={22} {...steel} />
          <Block
            x={x - 30}
            z={z - 12}
            w={42}
            d={2}
            h={23}
            y={24}
            {...casework}
          />
          <g
            className="office-screen"
            style={{ animationDelay: -n * 1.14 + "s" }}
            transform={`translate(${project([x - 28, z - 9, 43]).join(" ")}) skewY(17.5)`}
          >
            <rect width="34" height="16" fill="#306682" />
            <path d="M4 4H26M4 8H14M4 12H21" stroke="#bce6f8" strokeWidth="2" />
          </g>
          <Tile x={x - 25} z={z - 7} w={31} d={11} h={25} fill="#253842" />
          <Block
            x={x + 20}
            z={z - 10}
            w={16}
            d={15}
            h={4}
            y={22}
            {...casework}
          />
        </>
      )}
      {n % 3 !== 1 && (
        <>
          <Tile x={x - 24} z={z + 2} w={34} d={12} h={23} fill="#203846" />
          {[0, 1, 2].map((j) => (
            <Tile
              key={j}
              x={x - 21}
              z={z + 4 + j * 3}
              w={28}
              d={1}
              h={24}
              fill="#98aebb"
            />
          ))}
        </>
      )}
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
      {n === 0 && (
        <Block x={x - 40} z={z - 19} w={9} d={20} h={22} y={22} {...casework} />
      )}
      <g transform={`translate(${project([x + 27, z - 10, 32]).join(" ")})`}>
        <ellipse cx="0" cy="-2" rx="4" ry="1.9" fill="#943f24" />
        <path
          d="M4 -2Q10 1 4 5"
          fill="none"
          stroke="#d7e2e4"
          strokeWidth="1.6"
        />
      </g>
      {n % 2 === 0 && (
        <g transform={`translate(${project([x - 36, z + 7, 22]).join(" ")})`}>
          <path
            d="M0 0L-3 -21L7 -34"
            stroke="#334853"
            fill="none"
            strokeWidth="2.25"
          />
          <path d="M3 -34L11 -33L15 -26L1 -27Z" fill="#4a6478" />
          <ellipse cx="8" cy="-26" rx="7" ry="3" fill="#ffdd91" />
          <ellipse
            cx="7"
            cy="-14"
            rx="11"
            ry="9"
            fill="#ffdd91"
            opacity=".13"
          />
        </g>
      )}
      <Chair x={x + 5} z={z + 40} bright={active} />
      <g transform={`translate(${px} ${py})`}>
        <Colleague n={n} name={staff.name} />
        {status && (
          <g className={status === "waiting" ? "request-pulse" : undefined}>
            <path
              d="M-12 -55H10Q14 -55 14 -51V-39Q14 -35 10 -35H2L-5 -30L-4 -35H-12Q-16 -35 -16 -39V-51Q-16 -55 -12 -55"
              fill={status === "waiting" ? "#ffd180" : "#92e8bd"}
              stroke="#1b3746"
              strokeWidth="1.3"
            />
            <path
              d={
                status === "waiting"
                  ? "M-10 -49H8M-10 -44H3"
                  : "M-8 -45L-3 -40L7 -50"
              }
              stroke="#1a3444"
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>
      {open && (
        <g className="seat-id" transform={`translate(${a + 41} ${b + 1})`}>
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
      )}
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
  onPrinter?: () => void;
  onServer?: () => void;
  state?: State;
  preview?: boolean;
};
export function Office({
  day,
  office,
  person,
  open,
  data,
  activeDesk,
  onPrinter,
  onServer,
  state,
  preview = false,
}: Props) {
  const posRef = useRef<{
    x: number;
    y: number;
    ox: number;
    oy: number;
    drag: boolean;
  } | null>(null);
  const [offset, setOffset] = useState<[number, number]>([0, 0]);
  const suppressClick = useRef(false);
  const [zoom, setZoom] = useState(false);
  const [mode, setMode] = useState<"photo" | "plan" | "gallery">("photo");
  const photoAvailable = office === 1 && day < 16;
  const photo = !preview && photoAvailable && mode === "photo";
  const gallery = !preview && mode === "gallery";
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
  const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max));
  const viewX = clamp(cx - 265 + offset[0], 462),
    viewY = clamp(cy - 152 + offset[1], 205);
  const view = zoom ? `${viewX} ${viewY} 530 308` : "0 0 992 513";
  function panStart(e: PointerEvent<SVGSVGElement>) {
    suppressClick.current = false;
    if (!zoom || e.button !== 0) return;
    posRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: viewX,
      oy: viewY,
      drag: false,
    };
  }
  function panMove(e: PointerEvent<SVGSVGElement>) {
    const origin = posRef.current;
    if (!origin || !zoom || !e.buttons) return;
    const dx = e.clientX - origin.x,
      dy = e.clientY - origin.y;
    if (!origin.drag && Math.hypot(dx, dy) < 6) return;
    if (!origin.drag) e.currentTarget.setPointerCapture(e.pointerId);
    origin.drag = true;
    suppressClick.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = Math.max(530 / rect.width, 308 / rect.height);
    setOffset([
      clamp(origin.ox - dx * scale, 462) - (cx - 265),
      clamp(origin.oy - dy * scale, 205) - (cy - 152),
    ]);
  }
  const base = (office - 1) * 8;
  const printed =
    state?.printing?.sheets ??
    names.reduce(
      (sum, _, i) => sum + (state?.pc[base + i]?.printCount ?? 0),
      0,
    );
  const printing =
    state?.pc[base + Math.max(selected, 0)]?.processes.print ?? true;
  const queue = state?.printing?.queue.length;
  const status = (slot: number) => {
    if (!data || !state || preview) return;
    const requests = data.tasks.flatMap((_, i) =>
      deskFor(data, i) === slot ? [state.tasks[i]] : [],
    );
    return !requests.length
      ? undefined
      : requests.every((r) => r.verified)
        ? ("verified" as const)
        : ("waiting" as const);
  };
  return (
    <section
      className={"office-stage" + (preview ? " is-preview" : "")}
      aria-label="Карта офиса"
    >
      {!preview && (
        <div className="office-head">
          <span>
            <MapPin size={17} /> {office === 1 ? "Вектор" : "Север"} · Офис{" "}
            {office}
          </span>
          <div className="office-views">
            <button
              onClick={() => {
                setMode(gallery ? "photo" : "gallery");
                setZoom(false);
              }}
            >
              {gallery ? "К карте" : "Все компьютеры"}
            </button>
            {photoAvailable && !gallery && (
              <button
                onClick={() => {
                  setMode(photo ? "plan" : "photo");
                  setZoom(false);
                }}
              >
                {photo ? "Схема" : "Фото офиса"}
              </button>
            )}
            {!gallery && (
              <button
                className="icon"
                aria-label={zoom ? "Показать весь офис" : "Приблизить карту"}
                title={zoom ? "Показать весь офис" : "Приблизить карту"}
                onClick={() => {
                  setMode("plan");
                  setZoom(!zoom);
                  setOffset([0, 0]);
                }}
              >
                {zoom ? <ZoomOut /> : <ZoomIn />}
              </button>
            )}
          </div>
        </div>
      )}
      {photo ? (
        <OfficePhoto
          names={names}
          selected={selected}
          open={open}
          status={status}
          fallback={() => setMode("plan")}
        />
      ) : gallery ? (
        <ComputerGallery
          names={names}
          selected={selected}
          open={open}
          status={(i) => status(base + i)}
          extra={(i) => {
            const { x, z } = coords[i],
              [px, py] = project([x, z, 0]);
            return (
              <svg
                viewBox={`${px - 100} ${py - 96} 200 113`}
                aria-hidden="true"
              >
                <Desk
                  x={x}
                  z={z}
                  n={i}
                  staff={names[i]}
                  active={false}
                  online={state?.pc[base + i]?.devices.network ?? true}
                />
              </svg>
            );
          }}
        />
      ) : (
        <svg
          viewBox={view}
          onPointerDown={panStart}
          onPointerMove={panMove}
          onPointerCancel={() => (posRef.current = null)}
          onPointerUp={() => (posRef.current = null)}
          onClickCapture={(e) => {
            if (suppressClick.current && e.detail > 0) {
              e.stopPropagation();
              suppressClick.current = false;
            }
          }}
          className={"office-plan" + (zoom ? " is-zoomed" : "")}
          aria-label="Карта офиса"
          role="group"
          aria-labelledby={id}
        >
          <title id={id}>Карта офиса {office === 1 ? "Вектор" : "Север"}</title>
          <Furniture
            day={day}
            office={office}
            uid={id}
            onServer={preview ? undefined : onServer}
            online={
              state?.site !== false &&
              !(
                day === 61 &&
                state?.tasks[0].seen &&
                state.tasks[0].value !== "Запустить службу"
              )
            }
          />
          {coords.map(({ x, z }, i) => (
            <Desk
              key={i}
              x={x}
              z={z}
              n={i}
              staff={names[i]}
              active={!preview && i === selected}
              open={preview ? undefined : () => open(i)}
              status={status(base + i)}
              online={state?.pc[base + i]?.devices.network ?? true}
            />
          ))}
          <BreakRoom
            onPrinter={preview ? undefined : onPrinter}
            printed={printed}
            printing={printing}
            office={office}
          />
        </svg>
      )}
      {!preview && (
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
          {!gallery && (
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
          )}
          {(onPrinter || onServer) && (
            <div className="office-controls">
              {onPrinter && (
                <button aria-label="Открыть принтер" onClick={onPrinter}>
                  <Printer size={16} />
                  Принтер
                  {queue !== undefined
                    ? " · В очереди: " + queue
                    : printed
                      ? " · Листов: " + printed
                      : ""}
                </button>
              )}
              {onServer && (
                <button aria-label="Перейти в серверную" onClick={onServer}>
                  <RackIcon size={16} />
                  Серверная
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
