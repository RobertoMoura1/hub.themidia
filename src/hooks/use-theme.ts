import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

type ThemeProviderContextType = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

const ThemeProviderContext = createContext<ThemeProviderContextType | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeProviderContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

export { ThemeProviderContext };

export function useThemeHook() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("theme") as Theme) || "light";
    }
    return "light";
  });

  useEffect(() => {
    const body = document.body;
    const html = document.documentElement;
    
    // Remove old theme classes
    body.classList.remove("theme-light", "theme-dark", "theme-onyx", "no-lines");
    html.classList.remove("light", "dark");
    
    // Add new theme classes
    if (theme === "light") {
      body.classList.add("theme-light");
      html.classList.remove("dark");
    } else {
      body.classList.add("theme-dark");
      html.classList.add("dark");
    }
    
    // Keep no-lines class
    body.classList.add("no-lines");
    
    localStorage.setItem("theme", theme);
    console.log("Theme changed to:", theme, "Body classes:", body.className, "HTML classes:", html.className);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === "dark" ? "light" : "dark");
  };

  return {
    theme,
    setTheme,
    toggleTheme,
  };
}
