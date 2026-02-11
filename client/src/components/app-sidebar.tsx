import { useLocation } from "wouter";
import { TrendingUp, Thermometer, Heart, Globe } from "lucide-react";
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
  SidebarFooter,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "./theme-toggle";

const tools = [
  {
    title: "Climate Shift",
    description: "Warming over decades",
    url: "/",
    icon: TrendingUp,
  },
  {
    title: "Heat Island",
    description: "Urban vs. rural",
    url: "/heat-island",
    icon: Thermometer,
  },
  {
    title: "Climate Match",
    description: "Find your ideal city",
    url: "/climate-match",
    icon: Heart,
  },
  {
    title: "Explorer",
    description: "Compare any cities",
    url: "/explorer",
    icon: Globe,
  },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary text-primary-foreground">
            <Thermometer className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold truncate">Climate Tools</h2>
            <p className="text-xs text-muted-foreground truncate">Temperature Intelligence</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {tools.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    isActive={location === item.url}
                    onClick={() => setLocation(item.url)}
                    className="cursor-pointer"
                    data-testid={`nav-${item.url.replace("/", "") || "home"}`}
                  >
                    <item.icon className="w-4 h-4" />
                    <div className="flex flex-col min-w-0">
                      <span className="truncate">{item.title}</span>
                      <span className="text-xs text-muted-foreground truncate">{item.description}</span>
                    </div>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <ThemeToggle />
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Data from{" "}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Open-Meteo API
          </a>
        </p>
        <p className="text-xs text-muted-foreground" data-testid="text-last-updated">
          Last updated: Feb 11, 2026
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
