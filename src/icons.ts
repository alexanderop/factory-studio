// The controls use a 24-unit grid. Outline, solid and secondary paths share one
// foreground color so focus, selection and disabled states stay consistent.
type Glyph = { line?: string; solid?: string; tint?: string };
const glyphs = {
  Agent: {
    line: "M12 5H5a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h13a3 3 0 0 0 3-3v-6M6 10l3 3-3 3m6 0h4",
    solid: "M18 0c.8 4 2 5.2 6 6-4 .8-5.2 2-6 6-.8-4-2-5.2-6-6 4-.8 5.2-2 6-6Z",
    tint: "M3 8h13l4 4v7H3Z",
  },
  Link: {
    line: "M9.5 14.5l5-5M10 6l2-2a5.65 5.65 0 0 1 8 8l-3 3a5.65 5.65 0 0 1-7.5.45M14 18l-2 2a5.65 5.65 0 0 1-8-8l3-3a5.65 5.65 0 0 1 7.5-.45",
  },
  ArrowUpRight: { line: "M5 19 18.5 5.5M7 5.5h11.5V17" },
  ArrowRight: { line: "M3 12h17m-7-7 7 7-7 7" },
  BookOpen: {
    line: "M12 6C9 4.1 5 4 2.5 4.5v14C6 18 9 18.4 12 20c3-1.6 6-2 9.5-1.5v-14C19 4 15 4.1 12 6v14",
    tint: "M3 5q5-1 9 1v14q-4-2-9-1Z",
  },
  Check: { line: "m4 12 5 5 11-11" },
  Pencil: { line: "M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1 1-6Zm10-10 5 5" },
  ChevronDown: { line: "m5.5 9 6.5 6 6.5-6" },
  ChevronUp: { line: "m5.5 15 6.5-6 6.5 6" },
  CircleAlert: {
    line: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 7v5.5",
    solid: "M13.3 16a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0",
  },
  CircleCheck: {
    line: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0Zm-14.2 0 3.2 3.2 6.5-6.7",
    tint: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  },
  Wand: {
    line: "M3 18.5 14.5 7l3 3L6 21.5zM11 10.5l3 3M5.5 3v5M3 5.5h5M19 14v6m-3-3h6M19.5 2v4m-2-2h4",
    tint: "M3 18.5 11 10.5l3 3-8 8Z",
  },
  Copy: {
    line: "M6 17H5a2.5 2.5 0 0 1-2.5-2.5V5A2.5 2.5 0 0 1 5 2.5h9A2.5 2.5 0 0 1 16.5 5v1M10 7.5h9a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2Z",
    tint: "M8 8h13v13H8Z",
  },
  Download: {
    line: "M12 2.8v12M7 10l5 5 5-5M3 15v3a2.5 2.5 0 0 0 2.5 2.5h13A2.5 2.5 0 0 0 21 18v-3",
  },
  Ellipsis: {
    solid:
      "M6 12a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 1 1 3.6 0m7.8 0a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 1 1 3.6 0m7.8 0a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 1 1 3.6 0",
  },
  FileCode2: {
    line: "M4 13V5q0-2.5 2.5-2.5H14l6 6V13M14 3v5.5h5.5M8 15l-4 3.5L8 22m8-7 4 3.5-4 3.5m-3-7-2 7",
    tint: "M5 3h9v6h6v3H5Z",
  },
  FilePlus2: { line: "M19.5 10V8l-5.5-5.5H6Q4 2.5 4 5v14q0 2 2 2h5M14 3v5.5h5M17 13v9m-4.5-4.5h9" },
  Hand: {
    line: "M8 12V5a1.6 1.6 0 0 1 3.2 0v5.5-7.3a1.6 1.6 0 0 1 3.2 0v7.3V5a1.6 1.6 0 0 1 3.2 0v7-4a1.6 1.6 0 0 1 3.2 0v6.2C20.8 19 18 22 13 22h-.5c-3.7 0-5.3-2-7-5l-3.1-5.2c-1-2.2 1.3-3.7 3-2L8 13Z",
  },
  Maximize: { line: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" },
  Minimize: { line: "M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3" },
  Minus: { line: "M4 12h16" },
  MousePointer2: { solid: "M3 3.5q-.5-2 1.6-1.2L21 10q1.6.9-.3 1.7L14 14l-2.6 7q-.7 1.8-1.6 0Z" },
  Pause: {
    solid:
      "M5 4Q5 3 6 3H9Q10 3 10 4V20Q10 21 9 21H6Q5 21 5 20ZM14 4Q14 3 15 3H18Q19 3 19 4V20Q19 21 18 21H15Q14 21 14 20Z",
  },
  Play: { solid: "M4.6 4.2Q4.6 1.6 7 3L20 10.6Q22.2 12 20 13.4L7 21Q4.6 22.4 4.6 19.8Z" },
  Plus: { line: "M4 12h16M12 4v16" },
  Redo2: { line: "M14.5 3 21 9l-6.5 6M20 9h-9Q3 9 3 17v2" },
  Scan: {
    line: "M2 8V5q0-3 3-3h3m8 0h3q3 0 3 3v3m0 8v3q0 3-3 3h-3M8 22H5q-3 0-3-3v-3M7 8h10v8H7Z",
    tint: "M7 8h10v8H7Z",
  },
  Square: { solid: "M6 4h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2V6q0-2 2-2" },
  StepForward: { solid: "M4 5q0-2 1.8-.9L16 11q1.5 1 0 2L5.8 19.9Q4 21 4 19ZM18.5 4H21v16h-2.5Z" },
  Undo2: { line: "M9.5 3 3 9l6.5 6M4 9h9q8 0 8 8v2" },
  Workflow: {
    line: "M9 6h3q5 0 5 5v3M7 10v4q0 4 4 4h3M3 3h7v7H3Zm11 11h7v7h-7Z",
    tint: "M3 3h7v7H3Zm11 11h7v7h-7Z",
  },
  X: { line: "M5 5l14 14M19 5 5 19" },
  Bot: {
    line: "M8 6.5h8q5 0 5 5V15q0 4-5 4H8q-5 0-5-4v-3.5q0-5 5-5ZM12 3v3M1 12v2m22-2v2",
    solid: "M8 11h2.5v4H8Zm6 0h2.5v4H14ZM10.4 1.5h3.2v2.8h-3.2Z",
    tint: "M4 8h16v10H4Z",
  },
  Flag: {
    line: "M4 22V4c6-5 10 4 17 0v10c-7 4-11-5-17 0",
    tint: "M4 14V4c6-5 10 4 17 0v10c-7 4-11-5-17 0",
  },
  LockKeyhole: {
    line: "M6 10h12q2.5 0 2.5 2.5V19q0 2-2.5 2H6q-2.5 0-2.5-2v-6.5Q3.5 10 6 10Zm1.5-.5V7a4.5 4.5 0 1 1 9 0v2.5M12 14v3",
    tint: "M4 10h16v11H4Z",
  },
  Trash2: { line: "M3 6h18M9 6V3h6v3M5 6l1 13q0 2 2 2h8q2 0 2-2l1-13M10 10v7m4-7v7" },
  ListRestart: { line: "M3 5h17M3 10h6M3 15h4m4-1a5.5 5.5 0 1 1 .5 5.5M11 10v5h5" },
  Layers: {
    line: "M2 7l10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5",
    tint: "M2 7l10-5 10 5-10 5Z",
  },
  Pointer: { line: "M4 3.5 21 11l-7.5 2.5L11 21Z" },
  Code: { line: "m7 6-5.5 6L7 18m10-12 5.5 6-5.5 6M14 3l-4 18" },
  RotateCcw: { line: "M4 4v6h6M4 10a8.6 8.6 0 1 1 .5 6" },
  GitBranch: {
    line: "M5 3v12M8 18c8 0 10-2 10-8M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  },
  Search: { line: "M17.5 10.3a7.3 7.3 0 1 1-14.6 0 7.3 7.3 0 1 1 14.6 0ZM16 16l5.5 5.5" },
  Zap: { line: "M14 2 3.5 14h7L10 22l10.5-12h-7Z", tint: "M14 2 3.5 14h7L10 22l10.5-12h-7Z" },
  Server: { line: "M3 3.5h18v7H3Zm0 10h18v7H3ZM7 7h1m-1 10h1", tint: "M12 4h9v6h-9Zm0 10h9v6h-9Z" },
  Library: {
    line: "m3 5 5-2 2 5-5 2Zm11-1h7v6h-7ZM4 14h6v7H4Zm10 0h7v7h-7Z",
    tint: "M14 4h7v6h-7ZM4 14h6v7H4Z",
  },
  Folder: {
    line: "M2 7q0-3 3-3h4l3 3h7q3 0 3 3v7q0 3-3 3H5q-3 0-3-3Zm0 4h20",
    tint: "M3 11h18v8H3Z",
  },
} satisfies Record<string, Glyph>;

export type Icon = keyof typeof glyphs;
const ns = "http://www.w3.org/2000/svg";
export function svg(icon: Icon) {
  const el = document.createElementNS(ns, "svg");
  el.setAttribute("class", "icon i-" + icon);
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("viewBox", "0 0 24 24");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#" + icon);
  el.append(use);
  return el;
}
export function installIcons() {
  const sheet = document.createElementNS(ns, "svg");
  sheet.style.display = "none";
  const entries: [string, Glyph][] = Object.entries(glyphs);
  for (const [name, art] of entries) {
    const symbol = document.createElementNS(ns, "symbol");
    symbol.id = name;
    symbol.setAttribute("viewBox", "0 0 24 24");
    for (const kind of ["tint", "line", "solid"] as const) {
      const d = art[kind];
      if (!d) continue;
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", d);
      if (kind !== "line") {
        path.setAttribute("fill", "currentColor");
        path.setAttribute("stroke", "none");
      }
      if (kind === "tint") path.setAttribute("opacity", ".18");
      symbol.append(path);
    }
    sheet.append(symbol);
  }
  document.body.append(sheet);
}
