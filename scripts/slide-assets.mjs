import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as icons from "lucide-react";
import knowledge from "../data/knowledge.json" with { type: "json" };

export function slideImages(dir = "data/slides") {
  const sources = Object.create(null);
  const slides = new Set(knowledge.docs.filter(d => d.k !== "glossary").map(d => d.id));
  if (!existsSync(dir)) return sources;
  for (const name of readdirSync(dir)) {
    if (name === "README.md") continue;
    const [, id, ext] = /^([a-z0-9_-]+)\.(webp|jpg|jpeg|png)$/i.exec(name) || [];
    if (!slides.has(id) || sources[id]) throw Error("Unmatched or duplicate slide: " + name);
    const bytes = readFileSync(dir + "/" + name);
    const format = { jpg: "jpeg" }[ext] || ext;
    const valid = {
      jpeg: bytes[0] === 255 && bytes[1] === 216,
      png: bytes.toString("hex", 0, 8) === "89504e470d0a1a0a",
      webp: bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
    };
    if (!valid[format]) throw Error("Invalid image: " + name);
    sources[id] = "data:image/" + format + ";base64," + bytes.toString("base64");
  }
  return sources;
}

export function symbols() {
  const names = [
    "Smartphone", "Server", "ShieldCheck", "Fuel", "CreditCard", "BatteryCharging",
    "Radio", "ScanLine", "Clock", "Car", "Calendar", "Search", "FileText", "Wifi",
    "Monitor", "Network", "Settings", "BookOpen", "Ticket", "ChartColumn", "Cpu",
    "TriangleAlert", "Receipt", "ListChecks", "Cable", "Database", "Plug", "Gauge",
  ];
  return Object.fromEntries(names.map(name => [
    name, renderToStaticMarkup(createElement(icons[name], {
      size: 74, strokeWidth: 1.5, color: "#164bc2",
    })),
  ]));
}
