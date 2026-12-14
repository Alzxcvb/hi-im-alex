import { ImageResponse } from '@vercel/og';

export const config = { runtime: 'edge' };

// 1200x630 share card for the homepage.
// Added 2026-12-08 for the Dec 9 live case study. Since 2026-12-13 it shows the
// free 15 minute call, because the session is over. The file keeps its old name
// so no new function is added under /api.
// Same method as card.js: @vercel/og (satori) from plain object element trees.
// The words here must match index.html: free, 15 minutes, one on one, by video.

const PAPER = '#fafbfd';
const INK = '#0b1b3f';
const INK2 = '#46526b';
const BLUE = '#1558e0';
const ON_INK = '#c9d6f2';

function el(type, style, children) {
  return { type, props: { style, children } };
}

export default async function handler() {
  const tree = el('div', {
    width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
    backgroundColor: PAPER, color: INK, padding: '54px 64px',
    fontFamily: 'sans-serif',
  }, [
    el('div', {
      display: 'flex', fontSize: 28, letterSpacing: 3, color: BLUE, fontWeight: 700,
    }, 'FREE 15 MINUTE CALL'),
    el('div', {
      display: 'flex', fontSize: 78, fontWeight: 800, lineHeight: 1.08, marginTop: 22,
      letterSpacing: -1.5,
    }, 'Where can AI save you time at work?'),
    el('div', {
      display: 'flex', fontSize: 34, color: INK2, marginTop: 24, lineHeight: 1.3,
    }, 'Tell me how your work goes. I will tell you where I would use AI and which tools I would start with.'),
    el('div', {
      display: 'flex', marginTop: 'auto', alignItems: 'center', justifyContent: 'space-between',
      backgroundColor: INK, borderLeft: `8px solid ${BLUE}`,
      borderRadius: 10, padding: '22px 28px',
    }, [
      el('div', { display: 'flex', flexDirection: 'column' }, [
        el('div', { display: 'flex', fontSize: 32, fontWeight: 700, color: '#ffffff' }, 'Alex Coffman, PE, PMP'),
        el('div', { display: 'flex', fontSize: 26, color: ON_INK, marginTop: 6 }, 'One on one with an engineer, by video'),
      ]),
      el('div', { display: 'flex', fontSize: 30, color: '#ffffff', fontWeight: 700 }, 'hiimalex.ai'),
    ]),
  ]);

  return new ImageResponse(tree, {
    width: 1200,
    height: 630,
    headers: { 'Cache-Control': 'public, max-age=3600' },
  });
}
