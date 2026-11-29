"use client";

import { useSyncExternalStore } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { defaultPalette, palettes, paletteStorageKey } from "@/lib/color-palette";

const options = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

// The saved theme is only known in the browser; false during the server render
const subscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

function subscribeToPalette(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributeFilter: ["data-palette"] });
  return () => observer.disconnect();
}

function getPalette() {
  return document.documentElement.dataset.palette ?? defaultPalette;
}

function selectPalette(palette: (typeof palettes)[number]["id"]) {
  document.documentElement.dataset.palette = palette;
  try {
    localStorage.setItem(paletteStorageKey, palette);
  } catch {
    // The palette still applies when the browser blocks local storage.
  }
}

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const isClient = useIsClient();
  const palette = useSyncExternalStore(subscribeToPalette, getPalette, () => defaultPalette);

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <p id="display-mode-label" className="text-sm font-medium">Display mode</p>
        <ToggleGroup
          type="single"
          variant="outline"
          size="lg"
          value={isClient ? theme : ""}
          onValueChange={(value) => value && setTheme(value)}
          aria-labelledby="display-mode-label"
          className="grid w-full max-w-80 grid-cols-3"
        >
          {options.map(({ value, label, icon: Icon }) => (
            <ToggleGroupItem key={value} value={value} className="min-h-11 min-w-0 px-1">
              <Icon aria-hidden /> {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Color palette</legend>
        <div className="grid grid-cols-2 gap-2">
          {palettes.map(({ id, label }) => (
            <label key={id} className="relative cursor-pointer">
              <input
                className="peer sr-only"
                type="radio"
                name="color-palette"
                value={id}
                checked={palette === id}
                onChange={() => selectPalette(id)}
              />
              <span className="grid min-h-13 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1.5 gap-y-1 rounded-lg border px-2.5 py-2 hover:bg-accent peer-checked:border-primary peer-checked:bg-primary/8 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-card">
                <span className="palette-swatch h-4 w-8 rounded-full border" data-swatch={id} aria-hidden />
                {palette === id && <Check className="size-4 text-primary" aria-hidden />}
                <span className="col-span-2 text-sm leading-tight">{label}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
