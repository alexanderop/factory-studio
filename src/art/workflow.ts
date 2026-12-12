import {
  box,
  crate,
  dot,
  face,
  group,
  line,
  magnifier,
  mini,
  panel,
  path,
  pencil,
  sheet,
  shine,
  spark,
  tick,
  tilt,
  white,
} from "./drawing";

const note =
  box(14, 7, 35, 39, 4, "paper", white) + line("M21 15H36M21 21H42M21 27H33", "#4971c9", 3);
const inbox =
  path("M4 35 11 17Q12 14 16 14H48Q52 14 53 17L60 35V50H4Z", "blue", "#98ddff") +
  path("M8 36 15 18H49L56 36V47H8Z", "#132f88") +
  tilt(-12, box(11, 10, 35, 33, 4, "cyan", "#c0edff")) +
  tilt(8, note) +
  path(
    "M4 33H19Q22 33 23 37Q24 41 28 41H36Q40 41 41 37Q42 33 45 33H60V51Q60 57 54 57H10Q4 57 4 51Z",
    "blue",
    "#74bbff",
    1.4,
  ) +
  shine("M5 34H19Q21 34 22 37Q23 42 28 42H36Q41 42 42 37Q43 34 45 34H59") +
  line("M10 53H54", "#173cbd", 2) +
  dot(52, 43, 2, "#b6faff");

const plan =
  tilt(
    -8,
    box(9, 8, 41, 49, 6, "purple", "#dac9ff") +
      box(13, 12, 33, 41, 2, "#38239b66", "#decaff80") +
      line("M17 18H33V24H41V36H28V43H18ZM18 30H27V20M29 36V29H40", "#f2ecff", 2) +
      line("M19 48H30", "#ddcaff", 2.2) +
      line("M10 9H50", "#f0e2ff", 2),
  ) + mini(pencil, 18, 18, 0.73);

const terminal = tilt(
  -4,
  panel(
    "aqua",
    line("M21 27 13 34 21 41M43 27 51 34 43 41", "#94ffe2", 4) +
      line("M36 24 28 44", "#5ef1d4", 3.7) +
      shine("M10 10H51"),
  ),
);
const shield =
  path("M32 4Q43 11 56 12V27Q56 47 32 60Q8 47 8 27V12Q21 11 32 4Z", "gold", "#ffe394", 1.5) +
  path("M32 10Q42 16 51 16V28Q51 44 32 54Q13 44 13 28V16Q22 16 32 10Z", "#b94c14", "#fff2bf", 1.3) +
  path("M32 12Q42 17 49 17V28Q49 43 32 52Q15 43 15 28V17Q22 17 32 12Z", "gold") +
  path("M32 12Q22 17 15 17V28Q15 43 32 52Z", "#fff8b42b") +
  line("M22 32 29 39 43 25", "#be5c22", 5) +
  line("M22 30 29 37 43 23", "#fffee9", 5);
const rocket =
  tilt(
    41,
    path("M26 27Q10 35 13 54L26 45M38 27Q54 35 51 54L38 45", "pink", "#ffc0de") +
      path("M24 49Q32 74 40 49Z", "gold") +
      path("M28 49 32 59 36 49Z", white) +
      path("M23 45Q14 19 32 1Q50 19 41 45Z", "paper", "#fff6fc", 1.5) +
      path("M32 1Q50 19 41 45H34Q41 24 32 1", "#cc80b567") +
      path("M23 15Q26 7 32 1Q38 7 41 15Q32 13 23 15Z", "pink") +
      dot(32, 25, 7, "pink", white, 1.5) +
      dot(32, 25, 5.1, "ink") +
      dot(30, 23, 1.8, "#eaffff") +
      box(22, 42, 20, 6, 2, "pink") +
      path("M32 34Q38 40 32 54Q26 40 32 34", "pink", "#ffbbe0"),
  ) +
  spark(10, 18, 6, "#ffc5ed") +
  spark(48, 50, 4, "#fff4d2");

const handoff =
  tilt(
    -6,
    path("M4 19Q4 14 10 14H54Q60 14 60 19V47Q60 53 54 53H10Q4 53 4 47Z", "cyan", "#c4f6ff") +
      path("M4 47 24 30H40L60 47V49Q60 53 54 53H10Q4 53 4 49Z", "blue") +
      path("M6 16 28 35Q32 38 36 35L58 16Q57 14 54 14H10Q8 14 6 16", "paper", "#faffff"),
  ) +
  dot(48, 46, 13, "aqua", "#9cfaff") +
  line("M41 46H55M49 40 55 46 49 52", white, 3.5);
const dossier =
  path("M5 48V15Q5 10 10 10H23L30 17H52Q58 17 58 23V48Z", "gold", "#ffe79c") +
  tilt(-5, box(12, 19, 40, 28, 4, "paper") + line("M18 25H40", "#82a2ec", 3)) +
  path("M5 30Q4 27 9 27H55Q60 27 59 32L56 50Q55 55 50 55H14Q9 55 8 50Z", "gold", "#ffdf89") +
  shine("M8 29H56") +
  line("M16 45H30", "#fff1b6", 3);
const bars = line("M20 20H32M20 28H43M20 36H39M20 44H32", "#f8f6ff", 3);
const tools =
  path("M23 20V12Q23 8 28 8H36Q41 8 41 12V20", "none", "#a8c6ee", 5) +
  box(5, 16, 54, 39, 7, "red", "#ffe6cd") +
  line("M6 31H58", "#9f2942", 3) +
  shine("M7 29H57") +
  box(14, 27, 8, 11, 2, "steel") +
  box(42, 27, 8, 11, 2, "steel") +
  line("M22 46H42", "#ffcdaf", 3);
const gate =
  path("M18 33V21a14 14 0 0 1 28 0v12", "none", "steel", 8) +
  box(9, 25, 46, 33, 7, "gold", "#fff6bf") +
  dot(32, 39, 5, "ink") +
  line("M32 39V48", "#36274b", 4) +
  shine("M14 27H50");
const phone =
  tilt(
    9,
    box(14, 4, 36, 56, 8, "steel", "#e8eaff") +
      box(17, 7, 30, 50, 6, "ink") +
      box(26, 9, 12, 3, 1.5, "#0a0c23") +
      path("M35 17 22 35H31L29 46 42 28H33Z", "aqua", "#c9fff6") +
      line("M27 52H37", white, 2),
  ) + spark(52, 13, 6, "#8effec");
const testTube =
  tilt(
    13,
    path("M24 7H40V26L55 49Q59 57 50 57H14Q5 57 9 49L24 26Z", "#6684d088", "#d6edff", 2.5) +
      path("M21 35Q26 31 33 35L42 36 52 50Q54 54 49 54H15Q10 54 12 50Z", "aqua") +
      box(19, 5, 26, 6, 3, "steel") +
      dot(26, 46, 3, "#c4fff2") +
      dot(35, 40, 2, "#efffff") +
      line("M25 29 18 40", white, 2.5),
  ) +
  dot(51, 17, 4, "aqua") +
  dot(55, 7, 2, "lime");
const correct =
  tilt(
    42,
    path(
      "M24 5Q11 12 17 25L25 32V53A7 7 0 0 0 39 53V32L47 25Q53 12 40 5V18L32 22 24 18Z",
      "steel",
      "#eefaff",
    ) +
      dot(32, 52, 3.7, "ink") +
      shine("M28 32V45"),
  ) + spark(13, 17, 9, "#ffdf84");
const target =
  dot(29, 35, 24, "red", "#ffddd6") +
  dot(29, 35, 18, "paper") +
  dot(29, 35, 12, "red") +
  dot(29, 35, 6, "paper") +
  line("M29 35 53 11", "#1a406f", 4) +
  path("M42 22 43 12 55 2 54 10 62 10 51 22Z", "cyan", "#a6ebff");
const receipt = sheet("paper", line("M19 19H29M19 28H42M19 36H42M19 44H31", "#6781bb", 3));
const layers =
  group("translate(0 11)", tilt(-4, box(11, 6, 41, 38, 5, "purple", "#dfcfff"))) +
  tilt(6, sheet("purple", bars));
export const workflowArt = {
  clapperboard:
    box(6, 23, 52, 36, 6, "purple", "#dac9ff", 1.3) +
    box(6, 21, 52, 10, 2, "ink", "#e1dcff") +
    path("M11 22h8l6 8h-8ZM27 22h8l6 8h-8ZM43 22h8l6 8h-8Z", "paper") +
    group(
      "rotate(-16 6 22)",
      box(6, 12, 52, 10, 2, "ink", "#e1dcff") +
        path("M17 13h8l-6 8h-8ZM33 13h8l-6 8h-8ZM49 13h8l-6 8h-8Z", "paper"),
    ) +
    path("M26 37Q26 35 28 36L42 44Q44 45 42 46L28 54Q26 55 26 53Z", "paper") +
    spark(52, 42, 7, "#ffdc84"),
  inbox,
  plan,
  terminal,
  shield,
  rocket,
  handoff,
  dossier,
  tools,
  gate,
  phone,
  testTube,
  correct,
  target,
  layers,
  research: tilt(-10, mini(receipt, -1, 2, 0.81)) + mini(magnifier, 13, 12, 0.84),
  extract:
    tilt(-9, receipt) +
    dot(47, 45, 13, "blue", "#c0e8ff") +
    line("M47 38V52M41 46 47 52 53 46", white, 3.5),
  draft: tilt(-8, sheet("cyan", bars)) + mini(pencil, 18, 19, 0.74),
  write: tilt(-10, line("M7 48Q26 41 14 55L39 52", "#ccabff", 3)) + pencil,
  prepare: dossier + tick(47, 46),
  check:
    dot(32, 32, 26, "lime", "#e6ffc7", 1.5) +
    dot(32, 32, 20, "aqua", "#eaffdf", 1.5) +
    line("M20 32 29 41 45 24", white, 5.5),
  inventory:
    box(10, 8, 44, 50, 6, "gold", "#fff4b7") +
    box(14, 12, 36, 41, 3, "paper") +
    box(22, 5, 20, 11, 3, "steel") +
    line("M20 25l2 2 4-5M20 35l2 2 4-5M20 45l2 2 4-5", "#18a894", 2.5) +
    line("M32 25H44M32 35H42M32 45H39", "#6a7fa6", 3),
  deploy:
    crate("gold") +
    path("M18 10 45 24V37L50 34V21L24 8Z", "#fff3bb") +
    line("M12 39 22 44", "#ffe9b2", 3),
  screen: panel("purple", path("M23 25V44L32 38L37 45L41 42L36 35L44 33Z", "paper")),
  assess: magnifier + spark(26, 26, 10, "#ffcc6c"),
  report: face(
    "blue",
    line("M17 41V32M31 41V23M45 41V17", white, 7) + line("M15 48H49", "#a2dfff", 2),
  ),
};
