import {
  createElement,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  Copy,
  Download,
  Ellipsis,
  FileCode2,
  FilePlus2,
  Hand,
  Maximize,
  Minimize,
  Minus,
  MousePointer2,
  Pause,
  Play,
  Plus,
  Redo2,
  Scan,
  Square,
  StepForward,
  Undo2,
  Workflow,
  X,
  Bot,
  Flag,
  LockKeyhole,
  Trash2,
  ArrowRight,
  ListRestart,
  Layers,
  PanelLeft,
  RotateCcw,
  GitBranch,
  Search,
  Zap,
  Server,
} from "lucide";
const icons = {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  Copy,
  Download,
  Ellipsis,
  FileCode2,
  FilePlus2,
  Hand,
  Maximize,
  Minimize,
  Minus,
  MousePointer2,
  Pause,
  Play,
  Plus,
  Redo2,
  Scan,
  Square,
  StepForward,
  Undo2,
  Workflow,
  X,
  Bot,
  Flag,
  LockKeyhole,
  Trash2,
  ArrowRight,
  ListRestart,
  Layers,
  PanelLeft,
  RotateCcw,
  GitBranch,
  Search,
  Zap,
  Server,
};
export type Icon = keyof typeof icons;
export function svg(icon: Icon) {
  const el = createElement(icons[icon]);
  el.setAttribute("class", "icon i-" + icon);
  el.setAttribute("aria-hidden", "true");
  return el;
}
export function installIcons() {
  const sheet = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  sheet.style.display = "none";
  for (const key of Object.keys(icons)) {
    if (isIcon(key)) {
      const symbol = document.createElementNS(sheet.namespaceURI, "symbol");
      symbol.id = key;
      symbol.setAttribute("viewBox", "0 0 24 24");
      symbol.append(...svg(key).children);
      sheet.append(symbol);
    }
  }
  document.body.append(sheet);
}
function isIcon(key: string): key is Icon {
  return Object.hasOwn(icons, key);
}
