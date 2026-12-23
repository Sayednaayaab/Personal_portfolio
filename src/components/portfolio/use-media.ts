import { useSyncExternalStore } from 'react';

/** True while the media query matches */
export const useMedia = (query: string) =>
  useSyncExternalStore(
    (tell) => {
      const m = matchMedia(query);
      m.addEventListener('change', tell);
      return () => m.removeEventListener('change', tell);
    },
    () => matchMedia(query).matches
  );
