export const palettes = [
  { id: "lavender", label: "Kalupi lavender" },
  { id: "mono", label: "Monochrome" },
  { id: "fern", label: "Fern & cream" },
  { id: "ink", label: "Ink & mist" },
  { id: "plum", label: "Plum & lilac" },
  { id: "clay", label: "Clay & oat" },
] as const;

export const defaultPalette = palettes[0].id;
export const paletteStorageKey = "kalupi-palette";

// Apply the saved palette before paint and keep other open tabs in sync.
export const paletteScript = `(() => {
  const key = ${JSON.stringify(paletteStorageKey)};
  const valid = ${JSON.stringify(palettes.map(({ id }) => id))};
  function apply(value) {
    document.documentElement.dataset.palette = valid.includes(value) ? value : ${JSON.stringify(defaultPalette)};
  }
  try { apply(localStorage.getItem(key)); } catch { apply(null); }
  window.addEventListener("storage", event => {
    if (event.storageArea === localStorage && (event.key === key || event.key === null)) {
      apply(event.newValue);
    }
  });
})()`;
