// The illustration sprite is built exclusively from authored geometry. User data
// selects a symbol by key and is never interpolated into the SVG markup.
const materials = {
  blue: ["#c0f5ff", "#56b8ff", "#2963f0", "#17329d"],
  cyan: ["#e1ffff", "#72effa", "#2891d9", "#19509e"],
  purple: ["#f2dcff", "#b49aff", "#7850f7", "#4420a0"],
  pink: ["#ffe1f1", "#ff90c5", "#ee407a", "#a5175c"],
  aqua: ["#e6fff6", "#6ff7d8", "#11bcab", "#116c7d"],
  lime: ["#f0ffd7", "#bbf677", "#4ecb84", "#16857f"],
  gold: ["#fff8c3", "#ffd06d", "#f69027", "#bd4618"],
  red: ["#ffe3bd", "#ff9773", "#fa505e", "#a91f4b"],
  steel: ["#ffffff", "#d6e5ff", "#8fa8d4", "#535c94"],
  ink: ["#607092", "#35426a", "#18213c", "#0b1128"],
  glass: ["#c8edff", "#a3afff", "#845ff6", "#552acf"],
  paper: ["#ffffff", "#f6f7ff", "#d5e0ff", "#91a9e3"],
};
export type Material = keyof typeof materials;
export const paint = (color: string) => (color in materials ? "url(#fs-" + color + ")" : color);
export const gradients = Object.entries(materials)
  .map(
    ([name, stops]) =>
      '<linearGradient id="fs-' +
      name +
      '" x1="0.15" y1="0" x2="0.64" y2="1">' +
      stops
        .map(
          (stop, i) => '<stop offset="' + [0, 0.31, 0.74, 1][i] + '" stop-color="' + stop + '"/>',
        )
        .join("") +
      "</linearGradient>",
  )
  .join("");
export const white = "#fff";
const style = (fill: string, stroke: string, width: number) =>
  `fill="${paint(fill)}" stroke="${paint(stroke)}" stroke-width="${width}"`;
export const path = (d: string, fill: string, stroke = "none", width = 1) =>
  `<path d="${d}" ${style(fill, stroke, width)}/>`;
export const line = (d: string, color = white, width = 3) => path(d, "none", color, width);
export const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke = "none",
  width = 1,
) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${style(fill, stroke, width)}/>`;
export const dot = (cx: number, cy: number, r: number, fill: string, stroke = "none", width = 1) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" ${style(fill, stroke, width)}/>`;
export const group = (transform: string, body: string) => `<g transform="${transform}">${body}</g>`;
export const tilt = (angle: number, body: string) => group("rotate(" + angle + " 32 32)", body);
export const mini = (body: string, x = 30, y = 30, factor = 0.55) =>
  group("translate(" + x + " " + y + ") scale(" + factor + ")", body);
export const shine = (d: string) => line(d, "#ffffffad", 1.6);
export const spark = (x: number, y: number, r: number, color = white) =>
  group(
    `translate(${x} ${y}) scale(${r / 10})`,
    path("M0-10Q1-1 10 0Q1 1 0 10Q-1 1-10 0Q-1-1 0-10", color),
  );
export const tick = (x: number, y: number, color: Material = "aqua") =>
  dot(x, y, 13, color, "#eaffff", 1.3) + line(`M${x - 6} ${y}l4 4 8-9`, white, 3.8);
export const face = (material: Material, body: string) =>
  box(6, 10, 52, 48, 10, "#101426") +
  box(6, 7, 52, 48, 10, material, "#ffffff7a") +
  shine("M10 10Q12 8 17 8H47") +
  body;
export const panel = (material: Material, body: string) =>
  box(4, 11, 56, 46, 8, "#1b213d") +
  box(4, 8, 56, 46, 8, material, "#ffffff9c") +
  box(7, 18, 50, 33, 5, "ink", "#0d1832") +
  dot(12, 13, 1.9, "#253753") +
  dot(18, 13, 1.9, "#253753") +
  dot(24, 13, 1.9, "#253753") +
  path("M8 23Q8 19 13 19H44L22 50H13Q8 50 8 45Z", "#ffffff0d") +
  body;
export const sheet = (color: Material, body: string) =>
  path("M17 6H39L52 19V53Q52 59 46 59H17Q11 59 11 53V12Q11 6 17 6Z", color, "#ffffff9f") +
  path("M38 6V16Q38 21 43 21H52V19Z", "#15174a44") +
  path("M38 6V15Q38 19 42 19H52Z", "#f6f3ff") +
  shine("M12 30V13Q12 7 18 7H36") +
  body;
export const pencil = tilt(
  37,
  box(25, 4, 14, 47, 3, "gold", "#fff4a8") +
    box(25, 4, 14, 9, 3, "pink") +
    box(25, 12, 14, 6, 1, "steel") +
    path("M25 50 32 62 39 50Z", "#fff2d6") +
    path("M29 57 32 62 35 57Z", "#4d3458") +
    line("M29 20V48", "#fff5b4", 2.5),
);
export const magnifier =
  dot(26, 26, 19, "cyan", "#a3f7ff", 1.5) +
  dot(26, 26, 14.4, "ink", "#bbf6ff", 1.4) +
  path("M14 31Q10 10 32 14Z", "#b6efff50") +
  line("M18 22Q20 18 24 18", "#e0faff", 2.5) +
  line("M40 40L55 55", "#213061", 12) +
  line("M40 40L55 55", "blue", 10) +
  shine("M42 39L56 53");
export const crate = (color: Material) =>
  path("M6 17 32 4 58 17V46L32 60 6 46Z", color, "#ffffff9f", 1.4) +
  path("M6 17 32 4 58 17 32 31Z", "#ffffff36") +
  path("M32 31 58 17V46L32 60Z", "#23104d44") +
  shine("M7 17 32 31 57 17M32 31V59");
export const gear = (color: Material) =>
  path(
    "M27 5H37L39 12 45 15 52 13 58 22 52 27V36L58 42 52 51 44 49 39 52 37 59H27L25 52 19 49 12 51 6 42 12 36V27L6 22 12 13 19 15 25 12Z",
    color,
    "#ffffffa6",
    1.2,
  ) +
  dot(32, 32, 14, "ink", "#ffffffa3", 2) +
  dot(32, 32, 7, color);
