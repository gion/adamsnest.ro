import type { APIRoute } from 'astro';
import band from '../data/band.json';
import { upcoming, fmtDateRo, fmtDateEn, fmtTime, address } from '../data/concerts';
import { PAGES } from '../scripts/pages';
import { u } from '../scripts/url';
import { GAMES } from '../data/games';

// llms.txt (https://llmstxt.org): a plain summary for AI assistants.
export const GET: APIRoute = ({ site }) => {
  const abs = (p: string) => new URL(u(p), site).href;
  const next = upcoming();
  const concerts = next.length
    ? next.map((c) => [
        `- **${c.name}**: ${fmtDateEn(c.start)} (${fmtDateRo(c.start)}), ${c.doors ? `doors ${fmtTime(c.doors)}, ` : ''}music ${fmtTime(c.start)} (Europe/Bucharest).`,
        `  Venue: ${address(c)}.`,
        c.tickets ? `  Tickets: ${c.tickets}` : '',
        `  ${c.en}`,
        `  RO: ${c.ro}`,
      ].filter(Boolean).join('\n')).join('\n')
    : '- No concerts announced right now. New dates: Instagram @adams.nest.';
  const pages = PAGES.filter((p) => !['/', '/concerte/', '/istoric/', '/en/'].includes(p.path))
    .map((p) => `- [${p.title ?? p.path}](${abs(p.path)})${p.description ? `: ${p.description}` : ''}`).join('\n');

  const body = `# ${band.name}

> ${band.name} is an alternative rock band from Iași, Romania, formed in 2017, singing in Romanian. Adam's Nest este o trupă de rock alternativ din Iași.

Spelling: "Adam's Nest" (not "Addams Nest"). This file is generated from the site's data on every build; the concert list below is current as of ${new Date().toISOString().slice(0, 10)}.

## Next concerts

${concerts}

Full list, in Romanian with an English summary: ${abs('/concerte/')}

## Line-up

${band.members.map((m) => `- ${m.name}: ${m.role}`).join('\n')}

## Releases

- Plecări (LP, 2025)
- Irezistibil (LP, 2020)
- Adam's Nest (EP, 2018)

## Links

- [Site](${abs('/')}): home page, "Viktoria" live at TVR Iași, instrument by instrument
- [Concerte](${abs('/concerte/')}): concerts, tickets, FAQ
- [Istoric](${abs('/istoric/')}): every past show we know of, 2017 to today, year by year
- [English](${abs('/en/')}): about the band in English
- [Cuibul de joacă](${abs('/cuibul-de-joaca/')}): all the band's browser games, on one page
${Object.entries(band.links).map(([k, v]) => `- [${k[0].toUpperCase() + k.slice(1)}](${v})`).join('\n')}

## Games (Cuibul de joacă)

${GAMES.map((g) => `- [${g.title}](${abs(g.path)}): ${g.line}${g.contest ? ` ${g.contest.line}` : ''}`).join('\n')}

## Optional

${pages}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
