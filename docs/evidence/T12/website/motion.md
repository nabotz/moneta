# Moneta landing page motion QA

- [Nine-second Chrome scroll recording](motion-preview.mp4)
- [Desktop Explore chapter](motion-desktop-explore.jpg)
- [Mobile Jar chapter](motion-mobile-jar.jpg)

## Design references

The Pudding keeps its visual in view while the reader advances through text. Moneta uses the pattern for a three-step product walkthrough on wider screens and offers direct chapter buttons on small or short screens. [Sticky walkthrough example](https://pudding.cool/process/scrollytelling-sticky/) and [responsive patterns](https://pudding.cool/process/responsive-scrollytelling/)

The hero uses a CSS view timeline for the photo, phone and framing marks. The preview transitions use only opacity and transforms. System Reduced Motion disables the scroll effects and screen transition. [WebKit animation guide](https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/), [web.dev performance guide](https://web.dev/articles/animations-guide) and [W3C motion guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

## Browser checks

```text
Desktop: scrolling moves the hero photo and phone at different rates.
Desktop landing and Explore chapter: 0 axe violations, fits viewport
Desktop: sticky stage, forward and reverse chapter changes, keyboard shortcut and exit verified.
Desktop with reduced motion: 0 axe violations, fits viewport
Reduced motion: no hero animation, no crossfade, manual selection works.
Mobile landing and Jar chapter: 0 axe violations, fits viewport
Mobile: tap switches the preview and chapter description without moving the page.
No JavaScript: chapter copy, starter product image and legal links are visible. No page errors.
```

Chrome was tested at 1440 × 940, 1024 × 590 and 390 × 844. The code is CSS and browser JavaScript and adds zero project dependencies.

The design pre-flight checked one product-focused motion sequence, one accent, solid surfaces and sentence-case copy. Chapter targets are at least 44 px tall and have visible keyboard focus. The viewport screenshots were also reviewed visually.
