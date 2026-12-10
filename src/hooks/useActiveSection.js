import { useEffect, useRef, useState } from 'react';

/**
 * Priority order from most-specific / lower-in-page to broader / higher-in-page.
 * Because #how-it-works sits inside #about-us, placing 'how-it-works' ahead of
 * 'about-us' ensures the nested section wins when both intersect the active band,
 * and reverts cleanly to 'about-us' when scrolling back up.
 */
export const SECTION_PRIORITY = [
  'courier-companies',
  'services',
  'how-it-works',
  'about-us',
  'hero',
];

export function pickActiveSectionId(intersectingIds, fallbackId = null) {
  for (const id of SECTION_PRIORITY) {
    if (intersectingIds.has(id)) {
      return id;
    }
  }
  return fallbackId;
}

/**
 * Tracks the currently visible page section using IntersectionObserver with a
 * fixed-navbar top offset so active nav highlights update smoothly when scrolling
 * both downward and upward.
 */
export function useActiveSection({ pathname, hash, navHeightOffset = 88 }) {
  const [activeSectionId, setActiveSectionId] = useState(() => {
    if (pathname === '/') {
      return hash ? hash.replace('#', '') : 'hero';
    }
    if (pathname === '/about') {
      return 'about-us';
    }
    return null;
  });

  const intersectingRef = useRef(new Set());
  const lockUntilRef = useRef(0);
  const unlockTimerRef = useRef(null);

  const lockToSection = (sectionId, durationMs = 750) => {
    lockUntilRef.current = Date.now() + durationMs;
    setActiveSectionId(sectionId);
    if (unlockTimerRef.current) {
      clearTimeout(unlockTimerRef.current);
    }
    unlockTimerRef.current = setTimeout(() => {
      lockUntilRef.current = 0;
      const fallback = pathname === '/' ? 'hero' : pathname === '/about' ? 'about-us' : null;
      const next = pickActiveSectionId(intersectingRef.current, null);
      if (next) {
        setActiveSectionId(next);
      } else if (window.scrollY < 48 && fallback) {
        setActiveSectionId(fallback);
      }
    }, durationMs + 50);
  };

  useEffect(() => {
    intersectingRef.current = new Set();

    const defaultId =
      pathname === '/'
        ? hash
          ? hash.replace('#', '') === 'courier-partners'
            ? 'courier-companies'
            : hash.replace('#', '')
          : 'hero'
        : pathname === '/about'
          ? 'about-us'
          : null;

    setActiveSectionId(defaultId);

    const targets = SECTION_PRIORITY.map((id) => document.getElementById(id)).filter(Boolean);
    if (targets.length === 0 || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const syncFromObserved = () => {
      if (Date.now() < lockUntilRef.current) return;

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 24;
      if (atBottom && pathname === '/' && document.getElementById('courier-companies')) {
        setActiveSectionId('courier-companies');
        return;
      }

      if (window.scrollY < 40) {
        if (pathname === '/') {
          setActiveSectionId('hero');
          return;
        }
        if (pathname === '/about') {
          setActiveSectionId('about-us');
          return;
        }
      }

      const next = pickActiveSectionId(intersectingRef.current, null);
      if (next !== null) {
        setActiveSectionId(next);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            intersectingRef.current.add(entry.target.id);
          } else {
            intersectingRef.current.delete(entry.target.id);
          }
        }
        syncFromObserved();
      },
      {
        root: null,
        rootMargin: `-${navHeightOffset}px 0px -50% 0px`,
        threshold: 0,
      }
    );

    for (const el of targets) {
      observer.observe(el);
    }

    const onScrollEnd = () => {
      lockUntilRef.current = 0;
      syncFromObserved();
    };
    const onUserScrollIntent = () => {
      if (lockUntilRef.current > Date.now()) {
        lockUntilRef.current = 0;
        syncFromObserved();
      }
    };
    window.addEventListener('scrollend', onScrollEnd, { passive: true });
    window.addEventListener('wheel', onUserScrollIntent, { passive: true });
    window.addEventListener('touchstart', onUserScrollIntent, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scrollend', onScrollEnd);
      window.removeEventListener('wheel', onUserScrollIntent);
      window.removeEventListener('touchstart', onUserScrollIntent);
      if (unlockTimerRef.current) {
        clearTimeout(unlockTimerRef.current);
      }
    };
  }, [pathname, hash, navHeightOffset]);

  return { activeSectionId, lockToSection };
}
