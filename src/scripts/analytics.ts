import type { PostHog } from 'posthog-js/dist/module.slim';
import { CONCERTS } from '../data/concerts';

const key = import.meta.env.PUBLIC_POSTHOG_PROJECT_TOKEN?.trim() || import.meta.env.PUBLIC_POSTHOG_KEY?.trim();
const host = import.meta.env.PUBLIC_POSTHOG_HOST?.trim() || 'https://eu.i.posthog.com';
const enabled = import.meta.env.PROD && Boolean(key);
let client: Promise<PostHog | null> | undefined;
let installed = false;

function allowed(): boolean {
  return enabled && typeof window !== 'undefined'
    && !new URLSearchParams(location.search).has('autopilot')
    && navigator.doNotTrack !== '1' && navigator.doNotTrack !== 'yes'
    && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
}

function getClient(): Promise<PostHog | null> {
  if (!allowed()) return Promise.resolve(null);
  return client ??= import('posthog-js/dist/module.slim').then(({ default: posthog }) => {
    posthog.init(key!, {
      api_host: host,
      ui_host: import.meta.env.PUBLIC_POSTHOG_UI_HOST?.trim(),
      defaults: '2026-08-30',
      cookieless_mode: 'always',
      person_profiles: 'never',
      internal_or_test_user_hostname: null,
      autocapture: false,
      capture_pageview: true,
      capture_pageleave: true,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      capture_performance: false,
      capture_exceptions: false,
      capture_webmcp: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_product_tours: true,
      disable_conversations: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      respect_dnt: true,
    });
    return posthog;
  }).catch(() => null); // Analytics must never interrupt audio, games or navigation.
}

export function track(event: string, properties: Record<string, string | number | boolean> = {}): void {
  if (!allowed()) return;
  void getClient().then((posthog) => {
    posthog?.capture(event, properties);
  }).catch(() => {});
}

/** One installation per document; this site uses normal page navigation. */
export function initAnalytics(): void {
  if (installed || !allowed()) return;
  installed = true;
  void getClient();

  // Delegation also covers links inserted by games. Do not delay navigation.
  const outbound = (event: MouseEvent) => {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const anchor = (event.target instanceof Element ? event.target : null)?.closest('a[href]');
    if (!(anchor instanceof HTMLAnchorElement)) return;
    const url = new URL(anchor.href);
    if (!['https:', 'http:'].includes(url.protocol) || url.origin === location.origin) return;
    track('outbound_link_clicked', {
      destination_host: url.hostname,
      destination_path: url.pathname,
      placement: anchor.closest('[data-analytics-section]')?.getAttribute('data-analytics-section') || 'page',
    });
    const show = CONCERTS.find((concert) => {
      if (!concert.tickets) return false;
      const tickets = new URL(concert.tickets);
      return tickets.origin === url.origin && tickets.pathname === url.pathname;
    });
    if (show) track('ticket_link_followed', { show_id: show.id });
  };
  document.addEventListener('click', outbound);
  document.addEventListener('auxclick', outbound);

  // At most four scroll events per page, including short pages only after scrolling.
  const reached = new Set<number>();
  let scheduled = false;
  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const percent = Math.min(100, Math.round(window.scrollY / max * 100));
      for (const threshold of [25, 50, 75, 100]) {
        if (percent >= threshold && !reached.has(threshold)) {
          reached.add(threshold);
          track('scroll_depth_reached', { percent: threshold });
        }
      }
    });
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        track('section_viewed', { section: entry.target.getAttribute('data-analytics-section')! });
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -20% 0px' });
    document.querySelectorAll('[data-analytics-section]').forEach((section) => observer.observe(section));
  }
}
