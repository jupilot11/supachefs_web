"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    __reveal?: boolean;
  }
}

/** Adds .in to [data-reveal] blocks as they scroll into view, including blocks added by client navigation. */
export function RevealObserver() {
  useEffect(() => {
    const root = document.documentElement;
    window.__reveal = true;
    // The boot script gave up waiting (or never ran): everything is already visible.
    if (!root.classList.contains("js")) return;
    if (
      !("IntersectionObserver" in window) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      root.classList.remove("js");
      return;
    }

    // A list reveals all its items together when it scrolls in (staggered in CSS), so cards in a sideways
    // scrolling row show too; any other block reveals on its own.
    const reveal = (el: Element) => {
      el.classList.add("in");
      if (el.matches("[data-reveal-list]"))
        for (const item of el.children)
          if (item.matches("[data-reveal]")) item.classList.add("in");
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          reveal(e.target);
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -40px 0px" },
    );
    const SELECTOR =
      "[data-reveal-list]:not(.in), [data-reveal]:not(.in):not([data-reveal-list] > *)";
    const watch = (node: Element | Document) => {
      if (node instanceof Element && node.matches(SELECTOR)) io.observe(node);
      node.querySelectorAll(SELECTOR).forEach((el) => io.observe(el));
    };
    watch(document);
    const mo = new MutationObserver((records) => {
      for (const r of records)
        r.addedNodes.forEach((n) => n instanceof Element && watch(n));
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
