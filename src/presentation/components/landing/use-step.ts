import { useEffect, useState } from "react";

/** Bab `[data-step]` yang sedang berada di tengah layar. */
export function useStep() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const chapters = [...document.querySelectorAll("[data-step]")];
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => entry.isIntersecting && setStep(chapters.indexOf(entry.target))), {
      rootMargin: "-50% 0px -50% 0px",
    });
    chapters.forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, []);
  return step;
}
