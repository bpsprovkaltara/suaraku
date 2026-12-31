import { useEffect, useState } from "react";

/** Bab `[data-step]` yang sedang melewati garis mendatar pada `line` persen tinggi layar; bawaannya tengah layar. */
export function useStep(line = 50) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const chapters = [...document.querySelectorAll("[data-step]")];
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => entry.isIntersecting && setStep(chapters.indexOf(entry.target))), {
      rootMargin: `-${line}% 0px -${100 - line}% 0px`,
    });
    chapters.forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, [line]);
  return step;
}
