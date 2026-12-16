"use client";
import { ProMark } from "@/components/ui/pro-mark";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { NewBadge } from "@/components/ui/new-badge";
import { ProBadge } from "@/components/ui/pro-badge";
import { SectionIcon } from "@/components/docs/section-icons";
import { ThemeButton, ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/cn";
import { pro } from "@/lib/site";
import { PromoBar } from "@/components/announce/promo-bar";
import type { Promo } from "@/lib/promo";

type NavLink = { label: string; href: string; badge?: string };
type MenuItem = NavLink & { desc: string; icon: Parameters<typeof SectionIcon>[0]["kind"]; /** The icon's colour, when it isn't the text's. */ tone?: string; /** How many it holds, on the right of the row. */ count?: number };
type MenuGroup = { label: string; items: MenuItem[] };
type Menu = {
  label: string; href: string; items: MenuItem[];
  /** Headed columns, side by side in the panel and stacked on the phone sheet; `items` is all of them. */
  groups?: MenuGroup[];
  /** Paths that light the menu up besides its items' own. */ also?: string[];
};

/**
 * The bar is split by what you came to do, the same as Pro's. Explore is one menu in two columns: the
 * Library, what you take and install (free pieces, and Pro's screens, patterns, flows and templates),
 * beside Create, the tools you use in the browser, where new features land. Resources is how to learn
 * it and who backs it. Pro stays a direct link. At most six items a column (Library, with Games last).
 */
const library: MenuItem[] = [
  { label: "Components", href: "/components", desc: "Single-file SwiftUI pieces with live previews", icon: "components" },
  { label: "Screens", href: pro.screens, desc: "Finished screens in one design system", icon: "screens", badge: "Pro" },
  { label: "Patterns", href: "/patterns", desc: "Whole sections of a screen, ready to drop in", icon: "blocks", badge: "Pro" },
  { label: "Flows", href: pro.flows, desc: "Whole journeys, from first run to settings", icon: "flows", badge: "Pro" },
  { label: "Templates", href: pro.templates, desc: "Complete apps as Xcode projects", icon: "templates", badge: "Pro" },
  // Games are sold on Pro: the row opens pro.swiftpieces.com/games, where each game is a click away. New while the games are fresh.
  { label: "Games", href: pro.games, desc: "Complete iOS games, ready to reskin and ship", icon: "games", badge: "New" },
];
const create: MenuItem[] = [
  { label: "Screenshot Studio", href: "/create/screenshots", desc: "App Store screenshots in every size", icon: "screens", badge: "New" },
  { label: "App Icon Studio", href: "/create/app-icons", desc: "A Liquid Glass app icon, ready for Xcode", icon: "iconstudio", badge: "New" },
  { label: "Apps", href: "/apps", desc: "Remix real app screens in the Playground", icon: "playground", badge: "Beta" },
  { label: "Styles", href: "/styles", desc: "Make one theme for every screen and app", icon: "style" },
  // Saivion's own store: a one-off logo for the app you build here. Opens tinypersonas.com.
  { label: "App icons", href: "https://tinypersonas.com", desc: "A one-off logo for your app, by TinyPersonas", icon: "appicon" },
];

const menus: Menu[] = [
  { label: "Explore", href: "/components", also: ["/playground"], items: [...library, ...create], groups: [{ label: "Library", items: library }, { label: "Create", items: create }] },
  {
    label: "Resources",
    href: "/docs/introduction",
    also: ["/docs"],
    items: [
      { label: "Docs", href: "/docs/introduction", desc: "Install, the CLI and every piece's API", icon: "docs" },
      { label: "Choosing a Library", href: "/docs/choosing", desc: "Copy-paste, license, Liquid Glass, and Pro", icon: "compare" },
      { label: "Guides", href: "/docs/guides", desc: "SwiftUI techniques, step by step", icon: "guides" },
      { label: "MCP and Agents", href: "/docs/mcp", desc: "Let your coding agent add pieces", icon: "mcp" },
      { label: "Changelog", href: "/docs/changelog", desc: "Every new piece and fix", icon: "changelog" },
      { label: "Sponsors", href: "/sponsors", desc: "The people who keep it free", icon: "sponsors", tone: "text-accent" },
    ],
  },
];

/** Create is its own page (every tool on one screen); Pro stays a direct link. */
const links: NavLink[] = [{ label: "Create", href: "/create", badge: "New" }, { label: "Pro", href: "/pro" }];

/** A menu item's badge: Pro items wear the Pro tag (the Playground's, beside a Pro app), the rest New or Beta. */
function Badge({ label }: { label?: string }) {
  if (!label) return null;
  return label === "Pro" ? <ProBadge size="sm" /> : <NewBadge>{label}</NewBadge>;
}

/** One row of a menu panel: its icon tile, label with any badge, and line. */
function MenuRow({ item: l, active, onPick }: { item: MenuItem; active: boolean; onPick: () => void }) {
  return (
    <Link href={l.href} onClick={onPick} className={cn("group/item flex items-center gap-3 rounded-[16px] p-2.5 transition-colors hover:bg-surface", active && "bg-surface")}>
      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-surface text-muted transition-colors group-hover/item:bg-surface-2 group-hover/item:text-foreground"><SectionIcon kind={l.icon} tone={l.tone} on={active} /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center justify-between gap-3 text-[14px] font-medium text-foreground">
          <span className="flex items-center gap-2">{l.label}<Badge label={l.badge} /></span>
          {l.count != null ? <span className="text-[12px] font-normal tabular-nums text-subtle">{l.count}</span> : null}
        </span>
        <span className="mt-0.5 text-[12.5px] text-muted">{l.desc}</span>
      </span>
    </Link>
  );
}

/**
 * `star` and `starMobile` arrive already rendered from the server layout, inside their own
 * Suspense boundaries. The bar used to take a `stars: number`, which meant the layout had to
 * await a GitHub API call before it could render any navigation at all.
 */
/**
 * `docked` is the docs variant: a solid full-width bar with a hairline under it that never condenses
 * into the floating pill, because the docs sidebar sits directly beneath it.
 */
/**
 * `fresh` is how many pieces carry the New badge right now (every piece added in the last 30 days, 0 when none
 * is). The layouts read it on the server, so the registry never reaches this client chunk.
 */
/** Pages that open with the Pro bar. */
const PROMO_PATHS = new Set(["/", "/pro"]);

export function Navbar({ star, starMobile, docked = false, fresh = 0, promo }: { star?: ReactNode; starMobile?: ReactNode; docked?: boolean; fresh?: number; promo?: Promo | null }) {
  const pathname = usePathname();
  // The Pro bar opens only the home page and /pro. Elsewhere the page's own content comes first in the HTML, and
  // each page ends on its own Pro section (docs/seo/CHANGELOG-2026-11.md, A4).
  const showPromo = Boolean(promo) && !docked && PROMO_PATHS.has(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // The menu just picked from, so it closes under the pointer; cleared the next time one is hovered or focused.
  const [held, setHeld] = useState<string | null>(null);
  const { setOpenSearch } = useSearchContext();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : !href.startsWith("http") && pathname.startsWith(href));
  // Components carries a New badge while a wave of pieces is fresh (the docs sidebar shows the count).
  const withFresh = (l: MenuItem) => (l.href === "/components" && fresh > 0 ? { ...l, badge: "New" } : l);
  const sections = menus.map((m) => ({ ...m, items: m.items.map(withFresh), groups: m.groups?.map((g) => ({ ...g, items: g.items.map(withFresh) })) }));
  /** One plain link in the desktop pill group. */
  const navLink = (l: (typeof links)[number]) => (
    <li key={l.href}>
      <Link href={l.href} className={cn("relative flex h-[34px] items-center gap-2 rounded-full px-3.5 text-[14px] transition-colors duration-200", isActive(l.href) ? "bg-surface-2 text-foreground" : "text-muted hover:bg-surface-2 hover:text-foreground")}>
        {l.label}
        <Badge label={l.badge} />
      </Link>
    </li>
  );
  const menuActive = (m: Menu) => m.items.some((l) => isActive(l.href)) || (m.also ?? []).some((p) => pathname.startsWith(p));
  const pick = (label: string) => {
    setHeld(label);
    const el = document.activeElement;
    if (el instanceof HTMLElement) el.blur();
  };
  // Scrolled, the whole bar condenses into one floating liquid-glass pill. The mobile sheet keeps
  // the full bar, so it opens flush under it.
  const condensed = !docked && scrolled && !open;

  return (
    <>
    {/* Fixed, with a constant-height spacer below. When the header was sticky its shrink on
        scroll changed the page layout; scroll anchoring then moved the page back under the
        threshold and the bar grew again, so it oscillated on its own near the top. */}
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-500 ease-[var(--ease-out)]", open ? "bg-background" : "bg-transparent")}>
      {/* The announcement bar rides above the bar and tucks away once it condenses or the menu opens. */}
      {showPromo && promo && <PromoBar promo={promo} hidden={scrolled || open} />}
      <Shell docked={docked}>
        <nav
          data-condensed={condensed}
          className={cn(
            "nav-glass group/nav relative mx-auto flex items-center justify-between transition-[max-width,height,margin,padding,border-radius,background-color,border-color,box-shadow] duration-500 ease-[var(--ease-out)]",
            condensed ? "mt-3 h-14 max-w-full rounded-full pr-2 pl-5" : docked ? DOCKED : "h-[var(--nav-h)] max-w-full rounded-none px-0",
          )}
          aria-label="Primary"
        >
          <Logo ripple className="flex shrink-0 items-center" />
            {/* The links sit in one pill group on the tray colour; scrolled, the capsule around the bar takes over and the group's own fill goes. */}
            <ul className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-0.5 rounded-[18px] border border-line bg-surface p-1 transition-colors duration-500 group-data-[condensed=true]/nav:border-transparent group-data-[condensed=true]/nav:bg-transparent lg:flex">
              {sections.map((m, mi) => {
                const active = menuActive(m);
                const isHeld = held === m.label;
                return [
                  // Create sits between the first menu (Explore) and Resources.
                  mi === 1 ? links.filter((l) => l.label === "Create").map(navLink) : null,
                  <li key={m.label} className="group relative" onMouseEnter={() => setHeld(null)} onFocus={() => setHeld(null)}>
                    <Link href={m.href} aria-haspopup="true" className={cn("relative flex h-[34px] items-center gap-1 rounded-full px-3.5 text-[14px] transition-colors duration-200", active ? "bg-surface-2 text-foreground" : "text-muted hover:bg-surface-2 hover:text-foreground group-focus-within:bg-surface-2 group-focus-within:text-foreground")}>
                      {m.label}
                      <svg aria-hidden viewBox="0 0 16 16" className={cn("size-3.5 transition-transform duration-300", !isHeld && "group-hover:rotate-180 group-focus-within:rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4.5 6.5l3.5 3.5 3.5-3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </Link>
                    <div className={cn("absolute top-full pt-2 transition-all duration-300 ease-[var(--ease-out)]", m.groups ? "left-0" : "left-1/2 -translate-x-1/2", isHeld ? "pointer-events-none invisible translate-y-1 opacity-0" : "invisible translate-y-1 opacity-0 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100")}>
                      {/* A grouped menu sets its groups side by side, each under its name, as Pro's does. */}
                      {m.groups ? (
                        <div className="flex w-max gap-1.5 rounded-[22px] border border-[var(--line-strong)] bg-surface-3 p-1.5 shadow-[var(--shadow-float)]">
                          {m.groups.map((g, gi) => (
                            <div key={g.label} className={cn("relative flex w-[340px] flex-col", gi > 0 && "pl-1.5 before:absolute before:top-12 before:bottom-12 before:left-0 before:w-px before:bg-line")}>
                              <p className="px-2.5 pt-2 pb-1 text-[12px] font-medium text-subtle">{g.label}</p>
                              {g.items.map((l) => <MenuRow key={l.href} item={l} active={isActive(l.href)} onPick={() => pick(m.label)} />)}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="w-[372px] rounded-[22px] border border-[var(--line-strong)] bg-surface-3 p-1.5 shadow-[var(--shadow-float)]">
                          {m.items.map((l) => <MenuRow key={l.href} item={l} active={isActive(l.href)} onPick={() => pick(m.label)} />)}
                        </div>
                      )}
                    </div>
                  </li>
                ];
              })}
              {links.filter((l) => l.label !== "Create").map(navLink)}
          </ul>

          <div className="flex items-center gap-2">
            {/* Search and theme are round icon buttons on the full and the condensed bar alike; ⌘K
                also opens search. */}
            <button
              type="button"
              onClick={() => setOpenSearch(true)}
              className={cn(NAV_ICON, "hidden md:flex")}
              aria-label="Search"
              title="Search (⌘K)"
            >
              <svg aria-hidden viewBox="0 0 16 16" className="ai ai-search size-4 overflow-visible" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" strokeLinecap="round" /></svg>
            </button>
            <ThemeButton className={cn(NAV_ICON, "hidden md:flex")} />
            {/* Between lg and xl the bar is too narrow for the star beside the centred links. */}
            <span className="hidden xl:contents">{star}</span>
            <Button href={pro.buy} size="sm" variant="pro" className="hidden h-[34px] gap-1.5 pl-3 sm:inline-flex"><ProMark className="size-4" />Get Pro</Button>
            <button type="button" onClick={() => setOpen((v) => !v)} className="flex size-[38px] items-center justify-center rounded-full border border-line text-muted transition-colors hover:text-foreground lg:hidden" aria-expanded={open} aria-label="Menu">
              {/* Three bars that fold into a cross and back (.ai-menu in app/globals.css), drawn from the button's centre. */}
              <svg aria-hidden viewBox="0 0 16 16" className="ai ai-menu size-4 overflow-visible" data-open={open || undefined} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M2 4h12" /><path d="M2 8h12" /><path d="M2 12h12" />
              </svg>
            </button>
          </div>
        </nav>
      </Shell>
    </header>
    <div aria-hidden className={cn("shrink-0", showPromo ? "h-[calc(var(--nav-h)+var(--promo-h))]" : "h-[var(--nav-h)]")} />

      {/* Mobile sheet: sibling of the header, never a descendant of a backdrop-filter element. Closed, it
          is also invisible (after its fade), so a phone stops painting a full-screen layer and the
          turning Pro mark inside it under every page. */}
      <div className={cn("fixed inset-x-0 top-14 bottom-0 z-40 bg-background transition-[opacity,visibility] duration-300 lg:hidden", open ? "visible opacity-100" : "pointer-events-none invisible opacity-0")} aria-hidden={!open} inert={!open}>
        <Container className="flex h-full flex-col gap-8 overflow-y-auto overscroll-contain py-6">
          {/* The phone sheet has no hover, so each menu is a headed group of its items. */}
          <div className="flex flex-col gap-6">
            {sections.flatMap((m) => m.groups ?? [{ label: m.label, items: m.items }]).map((m, gi) => (
              <div key={m.label}>
                <p className="mb-1 text-[13px] font-medium text-subtle">{m.label}</p>
                <ul className="flex flex-col">
                  {m.items.map((l, i) => (
                    <li key={l.href} className="hair-b">
                      <Link href={l.href} className={cn("flex items-center justify-between py-3 text-[15px] transition-transform duration-500", open ? "translate-y-0" : "translate-y-3")} style={{ transitionDelay: `${(gi * 3 + i) * 30}ms` }}>
                        <span className="flex items-center gap-2">{l.label}<Badge label={l.badge} /></span>
                        {isActive(l.href) ? <span className="size-2 rounded-full bg-accent" /> : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <ul className="flex flex-col">
              {links.map((l) => (
                <li key={l.href} className="hair-b">
                  <Link href={l.href} className="flex items-center justify-between py-3 text-[15px]">
                    <span className="flex items-center gap-2">{l.label}<Badge label={l.badge} /></span>
                    {isActive(l.href) ? <span className="size-2 rounded-full bg-accent" /> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-auto flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 text-[13px] font-medium text-muted">Theme<ThemeToggle /></div>
            {starMobile}
            <Button href={pro.buy} size="lg" variant="pro"><ProMark className="size-[18px]" />Get Pro</Button>
            <Button href="/components" variant="secondary" size="lg">Browse free pieces</Button>
          </div>
        </Container>
      </div>
    </>
  );
}

/**
 * The docked bar is a panel like the docs sidebar under it: the same 12px inset from the page, the
 * same 4px radius and the landing bar's scrolled glass (.docs-glass), with the page scrolling beneath. It keeps the total height of the
 * normal bar (12px margin + the rest), so the sidebar still starts 12px below it, and its contents
 * sit 12px + 1px + 12px in, exactly where the sidebar's filter and rows start, so nothing moves.
 */
/** The bar's square icon buttons (search, theme), matched to the GitHub star beside them. */
const NAV_ICON = "size-[38px] items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-surface hover:text-foreground";

const DOCKED = "mt-3 h-[calc(var(--nav-h)-12px)] max-w-full rounded-[22px] docs-glass px-2 md:px-3";

/**
 * The page container, or for the docked bar the full window width, like the docs grid below it
 * (docs layout sets --fd-layout-width to 100vw), so the bar spans the sidebar, page and right column.
 */
function Shell({ docked, children }: { docked: boolean; children: ReactNode }) {
  return docked ? <div className="w-full px-2 md:px-3">{children}</div> : <Container>{children}</Container>;
}
