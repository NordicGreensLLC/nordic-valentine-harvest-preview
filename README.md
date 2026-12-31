# Nordic Greens — Valentine's 2027 Mouse-Harvest Effect

Standalone drop-in microgreen tray background effect for **Nordic Greens** (`nordicgreensllc.com`).
Features photorealistic **Red Acre Cabbage** microgreen sprites (slim purple stems + real heart-shaped green cotyledon leaves) rooted in a dark 1020 soil tray with a subtle cyan T5 grow-light glow.

## Files
- `harvest.js` — standalone zero-dependency script (~20 KB)
- `assets/*.webp` — 8 alpha-matted photorealistic WebP sprites (~76 KB total), including the scissors cursor
- `index.html` — private dark-purple storefront preview (`noindex`)

## API
```js
NordicHarvest.start({
  heightVh: 70,           // Tray background height in vh (lower ~70% of the viewport)
  density: 1,             // Sprout density multiplier
  regrowSeconds: 7,       // Seconds for new shoots to emerge & unfold
  glow: true,             // Subtle cyan T5 LED grow-light wash
  zIndex: 0,              // CSS z-index (default 0 for background, 30 for overlay)
  placement: 'background',// 'background' | 'overlay'
  assetBase: './assets/', // Base URL/path to the WebP sprites
  cursor: true,           // Desktop scissors cursor; native pointer stays on links and buttons
  mobileAuto: true,       // On touch devices (hover: none), gently self-snip 2–3 shoots every few seconds, with sway, gust and shimmer still running (false = static trays)
  container: null         // Optional container element (defaults to fixed on document.body)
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
        var sample = "{{ 'sprout-a.webp' | asset_url }}";
        var base = sample.slice(0, sample.lastIndexOf('/') + 1);
        NordicHarvest.start({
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
