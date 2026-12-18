import { createElement, Fragment, type ReactNode } from 'react';
import { vi } from 'vitest';

// NumberFlow is a custom element built on the Web Animations API, which jsdom lacks.
// Render the formatted number as plain text instead; the components are what's under test.
vi.mock('@number-flow/react', () => {
  const NumberFlow = ({ value, prefix = '', suffix = '', format, locales }: { value: number; prefix?: string; suffix?: string; format?: Intl.NumberFormatOptions; locales?: string }) =>
    createElement('span', null, `${prefix}${new Intl.NumberFormat(locales, format).format(value)}${suffix}`);
  const passthrough = ({ children }: { children?: ReactNode }) => createElement(Fragment, null, children);
  return { default: NumberFlow, NumberFlowGroup: passthrough, continuous: () => {}, useCanAnimate: () => false };
});

// jsdom lacks a few browser APIs that the components touch.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

// Canvas: jsdom returns null and logs "not implemented"; null is what the components handle.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
