import { useId, useState } from "react";

function hash(name: string) {
  let key = 9871;
  for (const ch of name)
    key = Math.imul(key ^ ch.charCodeAt(0), 16777619) >>> 0;
  return key;
}
const hairstyles = [
  "M13 34Q7 16 21 9Q30 3 39 7L42 3L44 9Q55 13 51 35L46 29L44 20Q30 26 19 20L17 30Z",
  "M12 37Q8 19 19 11T43 10Q54 16 52 35L47 28Q33 28 25 15Q20 26 16 33Z",
  "M12 35Q6 29 11 22Q5 13 17 12Q18 2 28 7Q41 0 43 9Q56 9 52 20Q58 29 50 34L45 22L37 19Q29 25 24 20L18 23Z",
  "M13 34Q8 9 32 7Q54 7 51 33L47 30L45 17Q35 13 18 20L17 30Z",
  "M11 33Q7 15 18 9Q27 3 37 6Q46 6 50 15L54 26L49 32L47 25Q43 18 39 17Q28 29 14 26Z",
  "M13 33Q4 14 26 7L33 3L32 8L44 5L42 11Q54 11 51 35L47 31L43 22Q29 25 23 19L16 32Z",
];
const colors = [
  "#202b39",
  "#49312a",
  "#693e2a",
  "#15202b",
  "#99623f",
  "#52433c",
];
const shirts = [
  "#347792",
  "#2e7a70",
  "#bb783b",
  "#526880",
  "#c45d47",
  "#445d74",
  "#397796",
];
const backgrounds = [
  "#9cbecd",
  "#9acca9",
  "#d4b28b",
  "#90afc5",
  "#e9bc95",
  "#80b2bc",
];
const skinColors = ["#e5ad86", "#f8c5a0", "#facba8", "#cf956b", "#e7ad89"];
const team = [
  "Андрей Волков",
  "Илья Соколов",
  "Анна Котова",
  "Вера Фомина",
  "Павел Орлов",
  "Мария Лукина",
  "Роман Фёдоров",
  "Лидия Савина",
  "Илья Миронов",
  "Семён Рогов",
  "Кира Наумова",
  "Максим Громов",
];

export function Portrait({ name, size = 36 }: { name: string; size?: number }) {
  const key = hash(name);
  const clip = useId();
  const [failed, setFailed] = useState(false);
  const index = team.indexOf(name);
  if (!failed && index >= 0) {
    return (
      <span
        aria-hidden="true"
        className="portrait"
        style={{ width: size, height: size }}
      >
        <img
          alt=""
          src={import.meta.env.BASE_URL + "art/team.webp"}
          onError={() => setFailed(true)}
          style={{
            left: -(index % 4) * 100 + "%",
            top: -Math.floor(index / 4) * 100 + "%",
          }}
        />
      </span>
    );
  }
  const first = name.split(" ")[0];
  const long = /^(Анна|Вера|Мария|Лидия|Лена|Аня|Ирина|Кира|Соня)$/.test(first);
  const style = name === "Илья Соколов" ? 5 : (key >>> 6) % hairstyles.length;
  const hair = colors[(key >>> 13) % colors.length],
    skin = skinColors[(key >>> 17) % skinColors.length];
  const shirt = shirts[(key >>> 19) % shirts.length];
  const glasses = name === "Илья Соколов" || (key >>> 23) % 4 === 0;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{
        flex: "none",
        display: "block",
        borderRadius: "50%",
        width: size,
        height: size,
      }}
    >
      <defs>
        <clipPath id={clip}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={"url(#" + clip + ")"}>
        <circle
          cx="32"
          cy="32"
          r="32"
          fill={backgrounds[(key >>> 9) % backgrounds.length]}
        />
        {long && <path d="M8 57V28Q8 6 32 6Q55 6 55 27L57 57Z" fill={hair} />}
        {long && style % 2 === 0 && (
          <circle cx="45" cy="8" r="10" fill={hair} />
        )}
        <path d="M1 65Q3 53 24 50H40Q61 53 63 65" fill={shirt} />
        <path d="M24 42V51L32 60L40 51V42Z" fill={skin} />
        <path d="M24 44V48L34 53L40 48V44Z" fill="#aa634a" opacity=".52" />
        <path
          d="M21 51L32 60L27 64L18 53ZM43 51L32 60L37 64L46 53Z"
          fill="#d8e6e9"
          opacity=".85"
        />
        <path
          d="M15 27Q10 25 11 31Q11 36 16 37M49 27Q54 25 53 31Q53 36 48 37"
          fill={skin}
        />
        <path
          d="M14 23Q14 10 32 10Q50 10 50 23L48 35Q46 43 36 48Q32 50 28 48Q16 43 15 35Z"
          fill={skin}
        />
        <path
          d="M14 25Q19 35 23 40L30 48Q16 43 15 35Z"
          fill="#c47f5b"
          opacity=".34"
        />
        {!long && style === 3 && (
          <path
            d="M15 37Q20 42 25 42Q30 37 38 41Q44 42 48 37Q42 52 32 51Q21 50 15 37"
            fill={hair}
            opacity=".78"
          />
        )}
        <path d={hairstyles[style]} fill={hair} />
        <path
          d="M17 16Q23 9 34 10M38 10Q44 10 47 17"
          stroke="#fcf0dc"
          opacity=".22"
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M20 27Q24 25 28 27M36 27Q40 25 44 27"
          stroke={hair}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="24" cy="31" r="1.8" fill="#283241" />
        <circle cx="40" cy="31" r="1.8" fill="#283241" />
        <path
          d="M32 31L30 36L33 36"
          stroke="#bc7957"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={long ? "M27 40Q32 44 37 40" : "M27 40Q32 42 37 40"}
          stroke="#8c4838"
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        />
        {glasses && (
          <g fill="none" stroke="#283744" strokeWidth="1.7">
            <rect x="17" y="27" width="13" height="9" rx="3" />
            <rect x="34" y="27" width="13" height="9" rx="3" />
            <path d="M30 30H34M14 28L17 30M47 30L50 28" />
          </g>
        )}
        {long && (
          <g fill="#e7bf73">
            <circle cx="14" cy="38" r="1.7" />
            <circle cx="50" cy="38" r="1.7" />
          </g>
        )}
      </g>
    </svg>
  );
}
