# Nordic Greens — Valentine's 2027 Mouse-Harvest Effect

Standalone drop-in microgreen tray background effect for **Nordic Greens** (`nordicgreensllc.com`).
Version 7 is one photoreal heart-shaped black seedling tray of Red Acre Cabbage, with its natural purple stems and green heart-shaped leaves, viewed from about 40 degrees above and lying in the lower background in perspective. It is centered horizontally along the bottom. Its width is close to the full viewport, unless the height requires a smaller uniform scale so the whole heart remains visible with a small margin. Soft pink hearts drift slowly behind the tray. The tray and the hearts both stay behind the page content. The same images are used on desktop and phones. Sweeping the mouse reveals a matching cut-stubble photo of the same tray; the cut fades and the greens grow back.

## Files
- `harvest.js` — standalone zero-dependency script
- `assets/tray-full.webp`, `assets/tray-cut.webp` — the full tray and the harvested tray
- `assets/heart-rose.webp`, `assets/heart-pink.webp` — glossy pink hearts that float behind the tray, each with a random opacity between 0.25 and 0.65
- `assets/scissors.webp` — scissors cursor
- `index.html` — private dark-purple storefront preview (`noindex`)

## API
```js
NordicHarvest.start({
  fit: 'width',           // Default. Full heart centered at the bottom, scaled uniformly to fit the viewport.
                          // 'screen' stretches the tray over the viewport; 'lower' uses the smaller lower tray
  heightVh: 70,           // Only used when fit is 'lower'
  density: 1,             // Accepted for compatibility; the single tray ignores it
  opacity: 0.92,          // Tray opacity, so page content stays easy to read
  trayScale: 1,           // Tray size multiplier for 'screen' (minimum 1) and 'lower'; ignored by 'width'
  regrowSeconds: 7,       // Seconds for new shoots to emerge & unfold
  glow: true,             // Subtle cyan T5 LED grow-light wash
  zIndex: 0,              // CSS z-index (default 0 for background, 30 for overlay)
  placement: 'background',// 'background' | 'overlay'
  assetBase: './assets/', // Base URL/path to the WebP sprites
  cursor: true,           // Desktop scissors cursor; native pointer stays on links and buttons
  mobileAuto: true,       // On touch devices (hover: none), gently self-snip 2–3 shoots every few seconds, with sway, gust and shimmer still running (false = static trays)
  container: null,        // Optional container element (defaults to fixed on document.body)
  hearts: true,           // Gentle pink hearts floating behind the tray (false turns them off)
  heartColor: null,       // Optional CSS color; shifts the pink hearts toward that hue. Leave null for the natural pink
  heartHue: 0             // Optional extra hue rotation in degrees, applied on top of heartColor
});

NordicHarvest.stop();
```

## Shopify Theme Install (Unpublished Theme Copy)
1. Upload `harvest.js` and all files in `assets/*.webp` to your unpublished theme's `assets/` folder in Shopify.
2. In `layout/theme.liquid`, just before `</body>`, add (gated to the Valentine's campaign dates or a theme setting):

```liquid
{%- comment -%} Nordic Greens Valentine's 2027 Mouse-Harvest Background {%- endcomment -%}
{% assign now_s = 'now' | date: '%s' | plus: 0 %}
{% assign start_s = '2027-02-01 00:00:00' | date: '%s' | plus: 0 %}
{% assign end_s = '2027-02-13 00:00:00' | date: '%s' | plus: 0 %}
{% if now_s >= start_s and now_s <= end_s %}
  <script src="{{ 'harvest.js' | asset_url }}" defer></script>
  <script>
    window.addEventListener('DOMContentLoaded', function () {
      if (window.NordicHarvest) {
        var sample = "{{ 'tray-full.webp' | asset_url }}";
        var base = sample.slice(0, sample.lastIndexOf('/') + 1);
        NordicHarvest.start({
          fit: 'width',
          heightVh: 70,
          density: 1,
          regrowSeconds: 7,
          glow: true,
          placement: 'background',
          zIndex: 1,
          assetBase: base,
          mobileAuto: true
        });
      }
    });
  </script>
{% endif %}
```

3. The canvas uses `pointer-events: none` and passive `pointermove` listeners on `window`, so it never blocks clicks, scrolling, cart drawers, or checkout.
4. Respects `prefers-reduced-motion: reduce` (renders a crisp static frame with no animation loop) and pauses automatically when the browser tab is hidden.
