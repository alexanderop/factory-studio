import {
  box,
  crate,
  dot,
  face,
  gear,
  group,
  line,
  mini,
  panel,
  path,
  sheet,
  shine,
  spark,
  tick,
  tilt,
  white,
  type Material,
} from "./drawing";

const bot =
  dot(32, 8, 5, "gold") +
  line("M32 10v9", "#ffd684", 3) +
  box(2, 27, 60, 15, 5, "purple") +
  box(7, 15, 50, 39, 13, "steel", white) +
  box(11, 21, 42, 26, 10, "ink", "#434973") +
  line("M22 30v7M42 30v7", "#88ffed", 5) +
  line("M29 39q3 3 6 0", "#88ffed", 2.5);
const circuit =
  line("M32 31 13 14M32 31 50 14M32 31 13 49M32 31 50 49", "#a5a9ed", 5) +
  dot(13, 14, 9, "aqua") +
  dot(50, 14, 9, "pink") +
  dot(13, 49, 9, "blue") +
  dot(50, 49, 9, "gold") +
  dot(32, 31, 11, "purple", white, 1.3) +
  dot(32, 31, 4, white);
const blade = path("M33 8Q53 8 55 27L48 25 57 39 63 22 59 25Q56 3 33 3Z", "cyan");
const sync =
  blade +
  tilt(180, blade) +
  dot(32, 32, 14, "aqua", "#afffeb") +
  line("M25 32 30 37 39 27", white, 3);
const key = tilt(
  43,
  dot(32, 19, 16, "gold", "#ffefac", 1.3) +
    box(26, 28, 12, 31, 2, "gold") +
    path("M34 40H45V46H39V51H45V58H34Z", "#ffba41") +
    dot(32, 17, 7, "ink", "#ffdf7b", 2) +
    line("M29 35V55", "#ffefaf", 2),
);
const bug =
  line(
    "M23 20 17 10M41 20 47 10M18 29 7 22M17 37H5M18 46 8 54M46 29 57 22M47 37H59M46 46 56 54",
    "#feb291",
    4,
  ) +
  dot(32, 24, 15, "ink", "#fb8483") +
  box(14, 22, 36, 35, 15, "red", "#ffafa6") +
  line("M32 23V56", "#942047", 2.6) +
  dot(23, 33, 3, "ink") +
  dot(41, 33, 3, "ink") +
  dot(23, 44, 3, "ink") +
  dot(41, 44, 3, "ink");
const serverUnit = (y: number) =>
  group(
    "translate(0 " + y + ")",
    box(6, 0, 52, 15, 4, "steel", "#edf6ff") +
      box(10, 4, 44, 8, 2, "ink") +
      dot(16, 8, 2.4, "#73f8c5") +
      dot(23, 8, 2.4, "#7daaff") +
      line("M36 8H49", "#7b93c1", 2),
  );
const server = serverUnit(6) + serverUnit(24) + serverUnit(42);
const pull =
  line("M15 17V46M49 46V27Q49 15 38 15H31M38 7 30 15 38 23", "#aa94ff", 6) +
  dot(15, 13, 8, "purple", "#e1dcff") +
  dot(15, 50, 8, "purple", "#e1dcff") +
  dot(49, 50, 8, "aqua", "#ccfffb");
const repo = tilt(
  -6,
  box(9, 6, 46, 53, 6, "blue", "#b2e3ff") +
    box(12, 46, 42, 10, 4, "paper") +
    path("M37 48H47V61L42 57 37 61Z", "pink") +
    line("M17 12V40", "#a0dfff", 2) +
    line("M29 20 24 26 29 32M41 20 46 26 41 32", white, 3),
);
const bolt =
  path(
    "M37 3 10 34Q8 37 12 37H28L24 59Q24 62 27 59L55 26Q57 23 53 23H36L40 5Q40 1 37 3Z",
    "gold",
    "#ffe295",
    1.4,
  ) +
  path("M11 35 38 4 28 32Z", "#fff8a0") +
  path("M25 59 36 27 55 25Z", "#ec651832") +
  shine("M14 32 37 5M37 24H52");
const moduleChip = (color: Material) =>
  line("M5 19H59M5 32H59M5 45H59M19 5V59M32 5V59M45 5V59", "#b1c7d8", 4) +
  box(10, 10, 44, 44, 8, color, "#eaffff") +
  box(16, 16, 32, 32, 4, "ink");
const outline = path("M5 25H19V12L36 22V12L51 21V5H58V56H5Z", "purple", "#dad6ff", 1.4);
const factory =
  outline +
  path("M5 25 24 15V31L41 21V56H5Z", "blue", "#a8caff") +
  line("M12 37H17M27 37H32M12 46H17M27 46H32", "#c8fdff", 4) +
  box(46, 34, 8, 22, 1, "ink");
const tiles = (color: Material) => path("M32 5 59 19 32 33 5 19Z", color, "#ffffffbc", 1.2);
const stack =
  group("translate(0 26)", tiles("blue")) +
  group("translate(0 13)", tiles("purple")) +
  tiles("glass") +
  shine("M14 19 32 10 49 19");
const checkpoint =
  dot(31, 31, 26, "purple", "#d1c5ff") +
  dot(31, 31, 20, "ink", "#eadbff") +
  path("M19 44 26 26 45 18 37 37Z", "red", "#ffada7") +
  path("M19 44 26 26 37 37Z", "paper") +
  dot(31, 31, 3, "ink");
const scale =
  path("M29 11H35L37 52H27Z", "gold") +
  box(15, 51, 34, 6, 3, "gold") +
  line("M7 17H57", "#ffda78", 4) +
  dot(32, 13, 7, "gold", "#ffed9d") +
  line("M3 38 13 17 23 38M41 38 51 17 61 38", "#fce2a4", 2.5) +
  path("M2 37H24A11 10 0 0 1 2 37M40 37H62A11 10 0 0 1 40 37", "gold", "#fff4b1");
const poteto = tilt(
  29,
  path("M11 27Q10 10 27 5Q43 1 49 17C54 29 65 44 47 55C30 66 8 59 11 27Z", "gold", "#ffe3a2", 1.6) +
    dot(25, 20, 3, "#db7c21") +
    dot(41, 30, 2.8, "#d27925") +
    dot(23, 44, 2, "#b86419") +
    dot(35, 51, 3, "#bc6013") +
    line("M16 28Q15 16 24 12", "#fff39f", 3),
);
const star = path(
  "M32 5 40 22 59 24 45 37 49 56 32 47 15 56 19 37 5 24 24 22Z",
  "gold",
  "#fff8bb",
  1.6,
);
const wave = path("M6 35H16L22 23 29 44 36 19 43 35H58", "none", "#a8ffed", 4);
const flow =
  line("M13 18V32Q13 37 19 37H32V45M51 18V32Q51 37 45 37H32", "#abceff", 4) +
  box(4, 4, 19, 19, 5, "aqua", "#c2fffb") +
  box(41, 4, 19, 19, 5, "blue", "#cdedff") +
  box(21, 40, 22, 20, 5, "purple", "#eadaff");
const qr = face(
  "paper",
  box(13, 14, 15, 15, 2, "ink") +
    box(36, 14, 15, 15, 2, "ink") +
    box(13, 34, 15, 15, 2, "ink") +
    box(17, 18, 7, 7, 1, white) +
    box(40, 18, 7, 7, 1, white) +
    box(17, 38, 7, 7, 1, white) +
    path("M36 34H42V41H50V49H45V44H36ZM46 33H51V38H46ZM34 46H39V51H34Z", "ink"),
);
const ruler = tilt(
  39,
  box(21, 3, 22, 58, 4, "gold", "#fff0ab") +
    line("M22 11H33M22 18H28M22 25H33M22 32H28M22 39H33M22 46H28", "#874414", 2.5) +
    dot(32, 53, 3.2, "ink"),
);
const gauge =
  dot(32, 32, 26, "steel", "#edfbff") +
  dot(32, 32, 22, "ink") +
  line("M16 34A16 16 0 0 1 44 22", "#54ead2", 4) +
  line("M47 27 48 34", "#ff9674", 4) +
  path("M30 30 47 19 34 35Z", "#ffb14f") +
  dot(32, 33, 4, white) +
  line("M27 46H37", "#b2d8ff", 3);
const message = (color: Material) =>
  path(
    "M14 8H50Q60 8 60 19V37Q60 48 50 48H32L17 59V48H14Q4 48 4 37V19Q4 8 14 8Z",
    color,
    "#ffffff9a",
    1.6,
  ) + shine("M8 13Q10 10 16 10H50");
const snow =
  crate("cyan") +
  line("M15 31V46M10 33 20 44M10 41 20 36M39 31 51 40M39 40 51 31M45 27V45", white, 2);
const book =
  path("M4 13Q17 5 32 14Q47 5 60 13V53Q45 46 32 56Q19 46 4 53Z", "purple", "#deceff") +
  path("M7 11Q18 5 32 13Q46 5 57 11V48Q44 43 32 51Q20 43 7 48Z", "paper") +
  line("M32 14V50", "#8593c2", 2) +
  line("M13 19H24M13 26H24M13 33H24M39 19H51M39 26H51M39 33H51", "#778dc3", 2.6) +
  path("M40 10H48V28L44 24 40 28Z", "pink");
export const systemArt = {
  bot,
  circuit,
  sync,
  key,
  bug,
  server,
  pull,
  repo,
  bolt,
  factory,
  stack,
  checkpoint,
  scale,
  poteto,
  star,
  flow,
  qr,
  ruler,
  gauge,
  snow,
  book,
  automation: gear("steel") + mini(bolt, 21, 16, 0.72),
  chip: moduleChip("aqua") + mini(star, 16, 16, 0.5),
  yaml: sheet("purple", line("M21 23 31 34 42 23M31 34V46", white, 5)),
  linter: sheet("blue", line("M20 22H37M20 30H39M20 38H31", white, 3)) + tick(46, 46),
  wand:
    tilt(43, box(27, 8, 10, 51, 4, "purple", "#e4d7ff") + box(27, 8, 10, 15, 3, "paper")) +
    spark(49, 10, 11, "#ffec92") +
    spark(24, 11, 7, "#ff97e0") +
    spark(52, 34, 7, "#90fff0"),
  enterprise:
    box(5, 21, 22, 36, 3, "cyan") +
    box(22, 5, 26, 52, 3, "purple", "#eedfff") +
    box(42, 27, 17, 30, 2, "blue") +
    line(
      "M11 28H16M11 36H16M11 44H16M29 14H40M29 22H40M29 30H40M29 38H40M48 34H53M48 42H53",
      white,
      3,
    ) +
    box(30, 46, 8, 11, 1, "ink"),
  pulse: panel("aqua", group("translate(6 6) scale(.8)", wave)),
  chat:
    message("purple") + dot(19, 28, 3.4, white) + dot(32, 28, 3.4, white) + dot(45, 28, 3.4, white),
  ticket: tilt(
    -12,
    path("M5 12H59V24A8 8 0 0 0 59 40V52H5V40A8 8 0 0 0 5 24Z", "blue", "#b5f6ff") +
      line("M39 16V20M39 26V30M39 36V40M39 46V49", white, 2.5) +
      mini(star, 12, 18, 0.45),
  ),
  signal:
    dot(32, 32, 26, "purple", "#ecdcff") +
    path(
      "M14 33 33 14H44L14 44ZM19 48 48 19 51 25 25 51ZM32 52 52 32A20 20 0 0 1 32 52Z",
      "#e1dbff",
    ),
  puzzle:
    path(
      "M8 11H23C18-1 44-1 39 11H53V26C40 20 40 45 53 39V54H38C43 40 18 40 23 54H8V39C-3 44-3 21 8 26Z",
      "aqua",
      "#bbfffb",
      1.4,
    ) + shine("M11 14H23M11 17V23"),
  gift:
    box(10, 25, 44, 32, 3, "pink", "#ffc8d5") +
    box(6, 19, 52, 13, 3, "red", "#ffdbd3") +
    path("M27 19H37V57H27Z", "gold") +
    line("M32 18C7 20 12-6 32 18C52-6 57 20 32 18", "#ffdb71", 5),
  module:
    crate("purple") + line("M15 31 23 36M15 39 23 44", "#ddd3ff", 3) + dot(45, 37, 4, "#a3fff7"),
};
