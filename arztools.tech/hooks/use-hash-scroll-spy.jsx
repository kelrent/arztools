import { useEffect } from "react";

export function useHashScrollSpy(ids = []) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) {
          const id = visible.target.id;
          history.replaceState(null, "", `#${id}`);
        }
      },
      {
        rootMargin: "0px 0px -60% 0px",
        threshold: 0.1
      }
    );

    const elements = ids.map((id) => document.getElementById(id)).filter((el) => el !== null);

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);
}
