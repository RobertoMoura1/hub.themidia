import { NavLink } from "react-router-dom";
import {
  BarChart3,
  MessageCircle,
  Settings,
  Home,
  ShoppingCart,
  LogOut
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useClientSettings } from "@/hooks/use-client-settings";
import { useIsMobile } from "@/hooks/use-mobile";
import { useUserRoles } from "@/hooks/use-user-roles";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { ThemeSwitcher } from "./theme-switcher";

export function AppSidebar() {
  const { state, setOpenMobile } = useSidebar();
  const { signOut } = useAuth();
  const isMobile = useIsMobile();
  const { isAdmin, isClient, loading: rolesLoading } = useUserRoles();
  const { settings, loading: settingsLoading } = useClientSettings();

  const canShowInbox =
    isAdmin ||
    (!rolesLoading &&
      isClient &&
      !settingsLoading &&
      settings.inbox_ativo !== false);

  const navigationItems = [
    { title: "Dashboard", url: "/dashboard", icon: Home },
    ...(canShowInbox ? [{ title: "Inbox", url: "/inbox", icon: MessageCircle }] : []),
    { title: "Acompanhamento de Vendas", url: "/acompanhamento-vendas", icon: ShoppingCart },
    { title: "Configurações", url: "/the-midia-marketing", icon: Settings },
  ];

  const handleNavClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center justify-between">
          {state !== "collapsed" && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-background" />
              </div>
              <span className="font-bold text-foreground">The Mídia Hub</span>
            </div>
          )}
          <SidebarTrigger className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-sidebar-accent transition-colors" />
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className={`${state === "collapsed" ? "sr-only" : ""} text-muted-foreground px-4 text-sm font-medium`}>
            Navegação
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild className="w-full">
                    <NavLink
                      to={item.url}
                      onClick={handleNavClick}
                     className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ${
                          isActive
                            ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        }`
                      }
                    >
                      <item.icon className="w-5 h-5 flex-shrink-0" />
                      {state !== "collapsed" && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        
        {/* Theme Switcher & Logout */}
        <div className="mt-auto p-4 border-t border-sidebar-border space-y-3">
          <div className="flex items-center justify-center">
            <ThemeSwitcher />
            {state !== "collapsed" && <span className="ml-2 text-sm text-muted-foreground">Tema</span>}
          </div>
          
          <button
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            {state !== "collapsed" && <span className="text-sm">Sair</span>}
          </button>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}
