import { useState, type ReactNode } from "react";
import {
  Headphones,
  Network,
  TriangleAlert,
  Volume2,
  VolumeX,
} from "lucide-react";
import { pcLabel } from "../engine/comparePC";
import type { Station } from "../engine/computer";
import { Portrait } from "./Portrait";

const backgrounds = [
  "design",
  "flowers",
  "workstation",
  "sunset",
  "accounts",
  "network",
  "delivery",
  "studio",
  "travel",
  "accounts",
  "studio",
  "flowers",
  "design",
  "delivery",
  "network",
  "workstation",
];

export function Workspace({
  desk,
  name,
  pc,
  silent = false,
  children,
}: {
  desk: number;
  name: string;
  pc: Station;
  silent?: boolean;
  children: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const art = backgrounds[desk] ?? "workstation";
  const source = import.meta.env.BASE_URL + "art/" + art + ".webp";
  return (
    <div className="scene" data-art={art} data-failed={failed}>
      {!failed && (
        <img
          className="deskBackdrop"
          src={source}
          alt=""
          onError={() => setFailed(true)}
        />
      )}
      <div className="stationName">
        <Portrait name={name} size={32} />
        {pcLabel(desk)} · {name}
      </div>
      <div className="monitorArt">
        <div className="screenArt">
          <div className="deskbar">
            <span>{desk >= 8 ? "Север" : "Вектор"}</span>
            <span>
              <span
                title={
                  pc.devices.network
                    ? "Сетевой адаптер включён"
                    : "Сетевой адаптер отключён"
                }
              >
                {pc.devices.network ? <Network /> : <TriangleAlert />}
              </span>
              {pc.devices.headphones && (
                <Headphones aria-label="Наушники подключены" />
              )}
              {silent ? (
                <VolumeX aria-label="Звук выключен" />
              ) : (
                <Volume2 aria-label="Звук включён" />
              )}
            </span>
          </div>
          <div className="shortcuts">{children}</div>
        </div>
      </div>
    </div>
  );
}
