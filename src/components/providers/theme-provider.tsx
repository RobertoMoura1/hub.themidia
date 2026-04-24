import { ReactNode } from "react";
import { useThemeHook, ThemeProviderContext } from "@/hooks/use-theme";

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const themeHook = useThemeHook();

  return (
    <ThemeProviderContext.Provider value={themeHook}>
      {children}
    </ThemeProviderContext.Provider>
  );
}