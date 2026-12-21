"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  function toggle() {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    localStorage.setItem("warmmap-theme", next);
    setTheme(next);
  }

  return <button type="button" className="theme-toggle" onClick={toggle} aria-label={`Switch to ${theme === "light" ? "night" : "day"} mode`} title={`Switch to ${theme === "light" ? "night" : "day"} mode`}>
    {theme === "light" ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
    <span>{theme === "light" ? "Night" : "Day"}</span>
  </button>;
}
