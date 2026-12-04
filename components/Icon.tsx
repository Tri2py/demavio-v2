import {
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  CalendarDotsIcon,
  ChatCircleTextIcon,
  CheckCircleIcon,
  CodeIcon,
  DevicesIcon,
  FileTextIcon,
  GlobeIcon,
  InfoIcon,
  ListIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparkleIcon,
  SquaresFourIcon,
  StackIcon,
  StorefrontIcon,
  SunIcon,
  UsersIcon,
  WrenchIcon,
} from "@phosphor-icons/react/ssr";

const icons: Record<string, typeof SquaresFourIcon> = {
  search: MagnifyingGlassIcon,
  arrow: ArrowLeftIcon,
  spark: SparkleIcon,
  check: CheckCircleIcon,
  grid: SquaresFourIcon,
  store: StorefrontIcon,
  calendar: CalendarDotsIcon,
  layers: StackIcon,
  users: UsersIcon,
  code: CodeIcon,
  tool: WrenchIcon,
  shield: ShieldCheckIcon,
  chat: ChatCircleTextIcon,
  document: FileTextIcon,
  filter: SlidersHorizontalIcon,
  device: DevicesIcon,
  external: ArrowSquareOutIcon,
  info: InfoIcon,
  menu: ListIcon,
  globe: GlobeIcon,
  moon: MoonIcon,
  sun: SunIcon,
};

export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const Glyph = Object.hasOwn(icons, name) ? icons[name] : SquaresFourIcon;
  return (
    <Glyph
      className={name === "arrow" ? "icon icon-direction" : "icon"}
      aria-hidden="true"
      focusable="false"
      size={size}
    />
  );
}
