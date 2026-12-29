import { useCallback, useSyncExternalStore } from "react";

export const useMedia = (query: string) =>
  useSyncExternalStore(
    useCallback(
      (notify: () => void) => {
        const media = window.matchMedia(query);
        media.addEventListener("change", notify);
        return () => media.removeEventListener("change", notify);
      },
      [query],
    ),
    () => window.matchMedia(query).matches,
  );
