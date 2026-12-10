import { describe, it, expect } from 'vitest';
import { pickActiveSectionId } from './useActiveSection';

describe('useActiveSection helper', () => {
  it('selects hero when at top of homepage', () => {
    expect(pickActiveSectionId(new Set(['hero']))).toBe('hero');
  });

  it('prefers nested how-it-works over parent about-us when both intersect, and reverts on scroll up', () => {
    expect(pickActiveSectionId(new Set(['about-us', 'how-it-works']))).toBe(
      'how-it-works'
    );
    expect(pickActiveSectionId(new Set(['about-us']))).toBe('about-us');
  });

  it('prefers courier-companies when visible and falls back cleanly when empty', () => {
    expect(
      pickActiveSectionId(new Set(['services', 'courier-companies']))
    ).toBe('courier-companies');
    expect(pickActiveSectionId(new Set(), 'hero')).toBe('hero');
    expect(pickActiveSectionId(new Set())).toBeNull();
  });
});
