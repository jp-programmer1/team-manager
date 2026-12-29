import { useCallback, useState } from "react";

type Theme = "light" | "dark";
const KEY = "team-manager:theme";

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next === "dark" ? "#11140f" : "#ffffff");
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage no disponible */
    }
    setTheme(next);
  }, [theme]);

  return { theme, toggleTheme };
};
