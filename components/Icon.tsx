import {
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  BrowserIcon,
  DeviceMobileIcon,
  DatabaseIcon,
  PenNibIcon,
  CloudIcon,
  HeadsetIcon,
  ChartBarIcon,
  BarcodeIcon,
  ListChecksIcon,
  PlugsConnectedIcon,
  InstagramLogoIcon,
  FacebookLogoIcon,
  LinkedinLogoIcon,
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
  browser: BrowserIcon,
  phone: DeviceMobileIcon,
  database: DatabaseIcon,
  pen: PenNibIcon,
  cloud: CloudIcon,
  headset: HeadsetIcon,
  chart: ChartBarIcon,
  barcode: BarcodeIcon,
  tasks: ListChecksIcon,
  plugs: PlugsConnectedIcon,
  instagram: InstagramLogoIcon,
  facebook: FacebookLogoIcon,
  linkedin: LinkedinLogoIcon,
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

export function Icon({ name, size = 24, duotone }: { name: string; size?: number; duotone?: boolean }) {
  const Glyph = Object.hasOwn(icons, name) ? icons[name] : SquaresFourIcon;
  return (
    <Glyph
      className={name === "arrow" ? "icon icon-direction" : "icon"}
      aria-hidden="true"
      focusable="false"
      weight={duotone ? "duotone" : "regular"}
      size={size}
    />
  );
}
