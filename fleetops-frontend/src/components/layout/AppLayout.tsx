import { useState, useEffect } from "react";
import { Moon, Sun, Monitor, LayoutDashboard, Server, Users, Settings, LogOut, RefreshCw, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Role } from "@/types";

export type Section = "dashboard" | "servers" | "users" | "settings";

interface AppLayoutProps {
  username: string;
  role: Role;
  counts: { online: number; degraded: number; offline: number; updates: number };
  clientCount: number;
  section: Section;
  onSectionChange: (s: Section) => void;
  onSync: () => void;
  onAddClient: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem("theme") as "light" | "dark") || "system";
  });

  const apply = (t: "light" | "dark" | "system") => {
    setTheme(t);
    if (t === "system") {
      localStorage.removeItem("theme");
      const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.classList.toggle("dark", dark);
    } else {
      localStorage.setItem("theme", t);
      document.documentElement.classList.toggle("dark", t === "dark");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          {theme === "dark" ? <Moon className="h-4 w-4" /> : theme === "light" ? <Sun className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => apply("light")}><Sun className="mr-2 h-4 w-4" />Claro</DropdownMenuItem>
        <DropdownMenuItem onClick={() => apply("dark")}><Moon className="mr-2 h-4 w-4" />Oscuro</DropdownMenuItem>
        <DropdownMenuItem onClick={() => apply("system")}><Monitor className="mr-2 h-4 w-4" />Sistema</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const NAV_ITEMS: { key: Section; label: string; icon: React.ElementType; adminOnly?: boolean }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "servers", label: "Servidores", icon: Server },
  { key: "users", label: "Usuarios", icon: Users, adminOnly: true },
  { key: "settings", label: "Configuración", icon: Settings, adminOnly: true },
];

function AppSidebar({ role, section, onSectionChange, username, onLogout }: {
  role: Role; section: Section; onSectionChange: (s: Section) => void;
  username: string; onLogout: () => void;
}) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  const items = NAV_ITEMS.filter(i => !i.adminOnly || role === "admin");

  return (
    <Sidebar collapsible="icon">
      {/* Logo */}
      <SidebarHeader className="border-b border-sidebar-border h-12 px-3">
        <div className="flex items-center justify-between h-full">
          {!collapsed && (
            <span className="text-lg font-semibold text-sidebar-foreground whitespace-nowrap">
              cinexo <span className="text-primary">fleet</span>
            </span>
          )}
          <SidebarTrigger className="h-7 w-7 text-sidebar-foreground hover:text-primary" />
        </div>
      </SidebarHeader>

      {/* Nav */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map(item => (
                <SidebarMenuItem key={item.key}>
                  <SidebarMenuButton
                    isActive={section === item.key}
                    onClick={() => onSectionChange(item.key)}
                    tooltip={item.label}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton className="h-10">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                      {username[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {!collapsed && (
                    <div className="flex flex-col leading-tight">
                      <span className="text-sm font-medium text-sidebar-foreground">{username}</span>
                      <span className="text-[10px] text-sidebar-foreground/50 capitalize">{role}</span>
                    </div>
                  )}
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-48">
                <DropdownMenuLabel>{username}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onLogout} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />Salir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppLayout({
  username, role, counts, clientCount, section,
  onSectionChange, onSync, onAddClient, onLogout, children,
}: AppLayoutProps) {
  const sectionTitles: Record<Section, string> = {
    dashboard: "Dashboard",
    servers: "Servidores",
    users: "Usuarios",
    settings: "Configuración",
  };

  return (
    <SidebarProvider defaultOpen>
      <div className="flex h-screen w-full overflow-hidden bg-background">
        <AppSidebar
          role={role}
          section={section}
          onSectionChange={onSectionChange}
          username={username}
          onLogout={onLogout}
        />

        {/* Main */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Topbar */}
          <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border bg-background px-4">

            <span className="text-sm font-medium">{sectionTitles[section]}</span>

            {/* Status badges */}
            <div className="flex items-center gap-1.5 ml-2">
              <Badge variant="outline" className="text-xs gap-1 h-5">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                {counts.online}
              </Badge>
              {counts.degraded > 0 && (
                <Badge variant="outline" className="text-xs gap-1 h-5">
                  <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
                  {counts.degraded}
                </Badge>
              )}
              {counts.offline > 0 && (
                <Badge variant="outline" className="text-xs gap-1 h-5">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  {counts.offline}
                </Badge>
              )}
              {counts.updates > 0 && (
                <Badge className="text-xs gap-1 h-5 bg-primary hover:bg-primary/90">
                  ↑ {counts.updates}
                </Badge>
              )}
            </div>

            <div className="flex-1" />

            {/* Actions */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onSync}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Sincronizar</TooltipContent>
            </Tooltip>

            <ThemeToggle />

            {role === "admin" && (
              <Button size="sm" onClick={onAddClient} className="h-8 gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Cliente
              </Button>
            )}
          </header>

          {/* Content */}
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
