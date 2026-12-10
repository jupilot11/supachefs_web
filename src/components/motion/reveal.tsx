import type { CSSProperties, HTMLAttributes } from "react";

// Fade and rise once as it scrolls into view, in CSS (globals.css, "Scroll reveal") plus a small observer
// (reveal-observer.tsx). The server HTML is always visible: content starts hidden only after the <head>
// script has marked the page as running JavaScript, and a safety timeout shows everything if the observer
// never starts. No JS, blocked JS and reduced motion all get the content at once.

/**
 * Runs in <head> before the body is parsed: marks the page as running JavaScript (only then do
 * [data-reveal] blocks start hidden), and shows everything after 1.5 s if RevealObserver has not
 * started by then (a slow or blocked bundle). Keep it tiny and dependency-free.
 */
export const REVEAL_BOOT = `(function(d){d.classList.add("js");setTimeout(function(){if(!window.__reveal)d.classList.remove("js")},1500)})(document.documentElement)`;

type Props = HTMLAttributes<HTMLElement>;

/** One block that fades in. `delay` in seconds, for a second block beside the first. */
export function Reveal({
  delay = 0,
  style,
  ...props
}: Props & { delay?: number }) {
  return (
    <div
      data-reveal=""
      style={
        delay
          ? ({ ...style, "--reveal-delay": `${delay}s` } as CSSProperties)
          : style
      }
      {...props}
    />
  );
}

/** Staggered list: wrap items in <RevealItem>; the first few enter one after another. */
export function RevealList({
  as: Tag = "div",
  ...props
}: Props & { as?: "div" | "ul" | "ol" }) {
  return <Tag data-reveal-list="" {...props} />;
}

export function RevealItem({
  as: Tag = "div",
  ...props
}: Props & { as?: "div" | "li" }) {
  return <Tag data-reveal="" {...props} />;
}
