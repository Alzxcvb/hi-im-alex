import { ImageResponse } from '@vercel/og';

export const config = { runtime: 'edge' };

// 1200x630 share card for the live case study and Q&A (added 2026-12-08).
// Same method as card.js: @vercel/og (satori) from plain object element trees.
// The date and time here must match index.html:
// Wednesday, December 9, 2026 at 4:00 PM Pacific, 7:00 PM Eastern.

const BG = '#0b0d10';
const ELEV = '#12161b';
const INK = '#f5f6f7';
const DIM = '#a8b0b8';
const LINE = '#1f262e';
const ACCENT = '#ff7a1a';

function el(type, style, children) {
  return { type, props: { style, children } };
}

export default async function handler() {
  const tree = el('div', {
    width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
    backgroundColor: BG, color: INK, padding: '54px 64px',
    fontFamily: 'sans-serif',
  }, [
    el('div', {
      display: 'flex', fontSize: 26, letterSpacing: 3, color: ACCENT, fontWeight: 700,
    }, 'FREE LIVE CASE STUDY AND Q&A'),
    el('div', {
      display: 'flex', fontSize: 60, fontWeight: 800, lineHeight: 1.12, marginTop: 22,
      letterSpacing: -1.5,
    }, 'How I saved 30 hours per project with automation and AI tools'),
    el('div', {
      display: 'flex', fontSize: 44, fontWeight: 800, color: ACCENT, marginTop: 20,
    }, '180 hours a year per employee'),
    el('div', {
      display: 'flex', fontSize: 28, color: DIM, marginTop: 14,
    }, 'A case study from my old construction organization'),
    el('div', {
      display: 'flex', marginTop: 'auto', alignItems: 'center', justifyContent: 'space-between',
      backgroundColor: ELEV, border: `1px solid ${LINE}`, borderLeft: `6px solid ${ACCENT}`,
      borderRadius: 14, padding: '22px 28px',
    }, [
      el('div', { display: 'flex', flexDirection: 'column' }, [
        el('div', { display: 'flex', fontSize: 32, fontWeight: 700 }, 'Wednesday, December 9, 2026'),
        el('div', { display: 'flex', fontSize: 28, color: DIM, marginTop: 6 }, '4:00 PM Pacific · 7:00 PM Eastern'),
      ]),
      el('div', { display: 'flex', fontSize: 30, color: ACCENT, fontWeight: 700 }, 'hiimalex.ai'),
    ]),
  ]);

  return new ImageResponse(tree, {
    width: 1200,
    height: 630,
    headers: { 'Cache-Control': 'public, max-age=3600' },
  });
}
