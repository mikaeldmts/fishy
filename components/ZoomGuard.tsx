"use client";

import { useEffect } from "react";

/**
 * Bloqueia todo tipo de zoom: pinça, duplo toque, ctrl/⌘ + roda do mouse,
 * ctrl/⌘ + "+" / "-" / "0" e os gestos do Safari (gesturestart/gesturechange).
 */
export default function ZoomGuard() {
  useEffect(() => {
    const blockWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) event.preventDefault();
    };

    const blockKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (["+", "-", "=", "_", "0"].includes(event.key)) event.preventDefault();
    };

    const blockGesture = (event: Event) => event.preventDefault();

    const blockMultiTouch = (event: TouchEvent) => {
      if (event.touches.length > 1) event.preventDefault();
    };

    document.addEventListener("wheel", blockWheel, { passive: false });
    document.addEventListener("keydown", blockKey);
    document.addEventListener("gesturestart", blockGesture as EventListener);
    document.addEventListener("gesturechange", blockGesture as EventListener);
    document.addEventListener("gestureend", blockGesture as EventListener);
    document.addEventListener("touchmove", blockMultiTouch, { passive: false });

    return () => {
      document.removeEventListener("wheel", blockWheel);
      document.removeEventListener("keydown", blockKey);
      document.removeEventListener("gesturestart", blockGesture as EventListener);
      document.removeEventListener("gesturechange", blockGesture as EventListener);
      document.removeEventListener("gestureend", blockGesture as EventListener);
      document.removeEventListener("touchmove", blockMultiTouch);
    };
  }, []);

  return null;
}
