import React, { useEffect } from "react";
import Hamster from "@/components/animations/Hamster.jsx";

/**
 * SplashScreen Component
 * Displays the hamster running animation perfectly centered on the screen, preserving exact dimensions.
 */
const SplashScreen = ({ onFinish }) => {
  useEffect(() => {
    // If already seen in this tab session, skip immediately
    if (typeof window !== "undefined" && sessionStorage.getItem("subsync_splash_seen")) {
      onFinish?.();
      return;
    }

    const timer = setTimeout(() => {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("subsync_splash_seen", "true");
      }
      onFinish?.();
    }, 1000);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-50 dark:bg-slate-950 pointer-events-auto">
      <Hamster />
    </div>
  );
};

export default SplashScreen;
