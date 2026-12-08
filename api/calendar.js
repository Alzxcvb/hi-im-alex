// Calendar file for the live case study and Q&A (added 2026-12-08).
// Served from a function, not a static file, so the line ends are the CRLF pairs
// the calendar format asks for and the content type is always text/calendar.
//
// The instant: Wednesday, December 9, 2026 at 4:00 PM Pacific Standard Time
// = 7:00 PM Eastern Standard Time = 2026-12-10T00:00:00Z. It must match START in
// index.html and registered/index.html. The hold is 60 minutes.
const LINES = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//Hi Im Alex LLC//Live case study//EN',
  'CALSCALE:GREGORIAN',
  'METHOD:PUBLISH',
  'BEGIN:VEVENT',
  'UID:live-case-study-20261209@hiimalex.ai',
  'DTSTAMP:20261208T220000Z',
  'DTSTART:20261210T000000Z',
  'DTEND:20261210T010000Z',
  'SUMMARY:Live case study and Q&A with Alex Coffman',
  'DESCRIPTION:How I saved 30 hours per project with automation and AI tools.',
  ' \\nThe link to join comes by email from hiimalexllc@gmail.com before the',
  '  start.\\nhttps://www.hiimalex.ai/',
  'LOCATION:Online',
  'URL:https://www.hiimalex.ai/',
  'BEGIN:VALARM',
  'ACTION:DISPLAY',
  'DESCRIPTION:Live case study and Q&A starts in 15 minutes',
  'TRIGGER:-PT15M',
  'END:VALARM',
  'END:VEVENT',
  'END:VCALENDAR',
];

export default function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).send('Method not allowed');
    return;
  }
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="live-case-study.ics"');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(LINES.join('\r\n') + '\r\n');
}
