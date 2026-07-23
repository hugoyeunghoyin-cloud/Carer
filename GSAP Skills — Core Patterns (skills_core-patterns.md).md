# GSAP Core Patterns — AI Skill

> Source: greensock/gsap-skills (https://github.com/greensock/gsap-skills)
> Added skill: Core animation patterns, ScrollTrigger, React integration

---

## 1. Imports and Plugin Registration
> Register plugins **once per app**, at the top level (not inside components).

```js
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
```

**Rules:**
- Always import from `"gsap"` (public npm package — free, no auth token needed).
- Call `gsap.registerPlugin(...)` once globally, never inside render loops or repeated hooks.

---

## 2. Single Tween — Transform Aliases & `autoAlpha`
> Prefer transform aliases (`x`, `y`, `rotation`) over raw CSS. Use `autoAlpha` instead of `opacity` to also handle `visibility`.

```js
gsap.to(".box", {
  x: 100,
  autoAlpha: 1,
  duration: 0.6,
  ease: "power2.inOut"
});
```

**Rules:**
- `x` / `y` → maps to `translateX` / `translateY` (GPU-accelerated).
- `autoAlpha: 1` → sets `opacity: 1` **and** `visibility: visible` atomically.
- Always specify `duration` and `ease` explicitly for predictable results.

---

## 3. Timeline for Sequencing
> Use `gsap.timeline()` instead of chaining `.delay()` on individual tweens. Set shared `defaults` to avoid repetition.

```js
const tl = gsap.timeline({
  defaults: { duration: 0.5, ease: "power2" }
});

tl.to(".a", { x: 100 })
  .to(".b", { y: 50 }, "+=0.2")   // 0.2s after previous ends
  .to(".c", { opacity: 0 }, "-=0.1"); // 0.1s before previous ends
```

**Position parameter cheatsheet:**

| Value | Meaning |
|-------|---------|
| `"+=0.2"` | 0.2s after previous tween ends |
| `"-=0.1"` | 0.1s before previous tween ends |
| `"<"` | Same start time as previous tween |
| `"<0.3"` | 0.3s after previous tween starts |
| `1.5` | Absolute time (1.5s from timeline start) |

---

## 4. ScrollTrigger — Scroll-Driven Animation
> Attach `scrollTrigger` to a timeline or tween. Call `ScrollTrigger.refresh()` after any DOM/layout changes.

```js
const tl2 = gsap.timeline({
  scrollTrigger: {
    trigger: ".section",
    start: "top center",    // [trigger edge] [viewport edge]
    end: "bottom center",
    scrub: true             // links animation progress to scroll position
  }
});

tl2.to(".panel", { x: 100 })
   .to(".panel", { rotation: 5, duration: 0.7 });

// After DOM/layout changes (e.g. images loaded, fonts loaded):
// ScrollTrigger.refresh();
```

**Key `scrollTrigger` options:**

| Option | Description |
|--------|-------------|
| `trigger` | Element that triggers the animation |
| `start` | `"[triggerEdge] [viewportEdge]"` e.g. `"top center"` |
| `end` | Same format as `start` |
| `scrub: true` | Smooth scrub tied to scroll; `scrub: 1` = 1s lag |
| `pin: true` | Pins the trigger element during the animation |
| `markers: true` | Debug mode — shows start/end markers |

> ⚠️ Always call `ScrollTrigger.refresh()` after layout changes (lazy images, dynamic content, font load).

---

## 5. React Integration — `useGSAP` + Scope + Cleanup
> In React, always scope animations to a container ref. Use `useGSAP` (preferred) or `useEffect` with `gsap.context()` for proper cleanup.

### Option A: `useGSAP` (recommended)
```js
import { useGSAP } from "@gsap/react";
import { useRef } from "react";

gsap.registerPlugin(useGSAP);

function MyComponent() {
  const containerRef = useRef(null);

  useGSAP(() => {
    gsap.to(".box", { x: 100 }); // scoped to containerRef
  }, { scope: containerRef });   // ← always pass scope

  return <div ref={containerRef}><div className="box" /></div>;
}
```

### Option B: `useEffect` + `gsap.context()` (fallback)
```js
import { useEffect, useRef } from "react";

function MyComponent() {
  const containerRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".box", { x: 100 });
    }, containerRef); // scope

    return () => ctx.revert(); // cleanup on unmount
  }, []);

  return <div ref={containerRef}><div className="box" /></div>;
}
```

**Rules:**
- ❌ Never use bare CSS selectors (e.g. `gsap.to(".box", ...)`) without a scope — will leak across components.
- ✅ Always pass `scope: containerRef` to `useGSAP` or wrap with `gsap.context(fn, ref)`.
- ✅ Always return cleanup: `ctx.revert()` or rely on `useGSAP`'s auto-cleanup.
- Register `useGSAP` plugin once at app root, same as other plugins.

---

## Summary Cheatsheet

```
gsap.to / from / fromTo   → single tween
gsap.timeline()           → sequence tweens
scrollTrigger: {}         → scroll-driven animation
useGSAP({ scope })        → React safe animation
gsap.context(fn, ref)     → manual React cleanup
ScrollTrigger.refresh()   → after layout changes
autoAlpha                 → opacity + visibility
x / y / rotation          → GPU-friendly transforms
```