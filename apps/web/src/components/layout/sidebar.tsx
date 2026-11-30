"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/src/lib/supabase/client";
import { HEADER_HEIGHT } from "@/src/components/layout/page-header";
import { INTEGRATIONS } from "@/src/lib/integrations";
import {
  Home,
  Inbox,
  CalendarDays,
  CheckSquare,
  Bot,
  Plug,
  Settings,
  Orbit,
  LogOut,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";

type NavItem = { name: string; href: string; icon: LucideIcon; color: string };

// Each section gets its own tile colour, so you can find it at a glance.
const mainNavigation: NavItem[] = [
  { name: "Today", href: "/dashboard", icon: Home, color: "bg-amber-300" },
  { name: "Inbox", href: "/dashboard/inbox", icon: Inbox, color: "bg-sky-300" },
  { name: "Calendar", href: "/dashboard/calendar", icon: CalendarDays, color: "bg-rose-300" },
  { name: "Tasks", href: "/dashboard/tasks", icon: CheckSquare, color: "bg-lime-300" },
  { name: "AI Assistant", href: "/dashboard/assistant", icon: Bot, color: "bg-violet-300" },
];

// Apps that have their own page, taken from the shared integrations list.
// A new app with an `href` there shows up here automatically.
const appNavigation: NavItem[] = INTEGRATIONS.filter((app) => app.href).map((app) => ({
  name: app.name === "Microsoft Outlook" ? "Outlook" : app.name, // shorter in the sidebar
  href: app.href!,
  icon: app.icon,
  color: app.color,
}));

const bottomNavigation: NavItem[] = [
  { name: "Integrations", href: "/dashboard/integrations", icon: Plug, color: "bg-teal-300" },
  { name: "Settings", href: "/dashboard/settings", icon: Settings, color: "bg-orange-300" },
];

type SidebarUser = { name: string; email: string };

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SidebarUser | null>(null);

  // Load the logged-in user, and keep it updated: when the name is changed on the
  // Settings page, Supabase fires a "USER_UPDATED" event and the sidebar re-renders.
  useEffect(() => {
    const supabase = createClient();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user.email ?? "";
      // Use full_name if one is set (Settings page), otherwise the part of the email before "@".
      const name = session?.user.user_metadata?.full_name || email.split("@")[0];
      setUser({ name, email });
    });
    // Stop listening when the sidebar disappears, so listeners don't pile up.
    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    // sticky top-0: stays pinned to the top of the window while the page content scrolls.
    // shrink-0: never squeezed narrower by wide page content.
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r-2 border-ink bg-paper">
      {/* Same height as PageHeader, so the two bottom borders form one straight line. */}
      <div className={`flex ${HEADER_HEIGHT} shrink-0 items-center gap-3 border-b-2 border-ink px-5`}>
        <div className="icon-tile h-9 w-9 bg-accent">
          <Orbit size={20} strokeWidth={2.5} />
        </div>
        <span className="heading-display text-2xl">Orbit</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <p className="eyebrow mb-2 px-2">Workspace</p>
        <div className="space-y-1">
          {mainNavigation.map((item) => (
            <NavLink key={item.href} item={item} active={pathname === item.href} />
          ))}
        </div>

        <p className="eyebrow mb-2 mt-6 px-2">Apps</p>
        <div className="space-y-1">
          {appNavigation.map((item) => (
            <NavLink key={item.href} item={item} active={pathname === item.href} />
          ))}
        </div>

        <p className="eyebrow mb-2 mt-6 px-2">Account</p>
        <div className="space-y-1">
          {bottomNavigation.map((item) => (
            <NavLink key={item.href} item={item} active={pathname === item.href} />
          ))}
        </div>
      </nav>

      <div className="border-t-2 border-ink p-3">
        <div className="flex items-center gap-3 rounded-lg border-2 border-ink bg-white p-2.5 shadow-[3px_3px_0_0_var(--color-ink)]">
          <div className="icon-tile h-9 w-9 rounded-full bg-violet-300 text-sm font-bold uppercase">
            {user?.name.charAt(0) ?? ""}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{user ? user.name : "Loading…"}</p>
            <p className="truncate text-xs text-gray-600">{user?.email}</p>
          </div>

          <button
            onClick={handleLogout}
            title="Log out"
            className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 hover:text-ink"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={`group flex items-center gap-3 rounded-md px-2 py-1.5 text-sm font-semibold transition ${
        active ? "bg-ink text-white" : "text-ink hover:bg-gray-100"
      }`}
    >
      <span className={`icon-tile h-7 w-7 ${item.color}`}>
        <Icon size={15} strokeWidth={2.25} />
      </span>
      <span className="flex-1">{item.name}</span>
      <ChevronRight
        size={15}
        className={active ? "opacity-100" : "opacity-0 transition group-hover:opacity-60"}
      />
    </Link>
  );
}
