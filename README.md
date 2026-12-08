# adamsnest.ro

> Context complet, decizii și stare: [HANDOVER.md](HANDOVER.md).

Site-ul interactiv al trupei Adam's Nest (Iași). Mobile first, scroll-driven: fiecare membru are o secțiune în care instrumentul lui reacționează (și cântă) când dai scroll.

## Rulare

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # site static în dist/
```

Node 22.23+.

## Analytics (PostHog)

Integrarea folosește SDK-ul oficial `posthog-js`, pe toate paginile care folosesc
`Base.astro`. Pornește doar la build de producție și doar dacă există
`PUBLIC_POSTHOG_PROJECT_TOKEN`; dezvoltarea locală, demonstrațiile cu `?autopilot`
și build-urile fără cheie nu trimit date. `PUBLIC_POSTHOG_KEY` este acceptat ca
alias pentru compatibilitate cu prima versiune a integrării.

### Activare

1. Folosește proiectul PostHog US 797078 și **activează cookieless
   tracking în setările proiectului**. Fără această setare, PostHog ignoră
   evenimentele trimise în modul cookieless.
2. În GitHub → Settings → Secrets and variables → Actions → Variables, adaugă
   `PUBLIC_POSTHOG_PROJECT_TOKEN` (cheia publică `phc_…`),
   `PUBLIC_POSTHOG_HOST=https://t.adamsnest.ro` și
   `PUBLIC_POSTHOG_UI_HOST=https://us.posthog.com`. Proxy-ul managed existent
   trimite datele către proiectul US. Nu folosi o cheie personală API.
3. După merge, workflow-ul include valorile în build. Dacă le schimbi ulterior,
   rulează din nou workflow-ul de deploy: site-ul este static.

Pentru verificare locală, copiază `.env.example` în `.env`, completează cheia și
rulează `npm run build`, apoi `npm run preview`. Verifică `$pageview` și un click
de bilete în PostHog → Activity. Pentru verificări fără a trimite trafic real,
folosește un proiect separat. `npm run dev` nu trimite evenimente.

### Ce măsurăm

| Eveniment | Date / moment |
|---|---|
| `$pageview`, `$pageleave` | Vizite și plecări; surse și campanii UTM prin SDK |
| `outbound_link_clicked` | Domeniu, cale și secțiune: bilete, Spotify, Bandcamp, social; fără query/hash din linkul destinație |
| `ticket_link_followed` | `show_id` din `src/data/concerts.ts`, pe toate paginile cu link de bilete către concert |
| `scroll_depth_reached` | 25 / 50 / 75 / 100%, o singură dată pe prag și pagină |
| `section_viewed` | Secțiunile home page-ului, o singură dată pe secțiune și pagină |
| `music_playback_changed` | Redare/pauză în playerul Viktoria |
| `instrument_solo_changed`, `instrument_mute_changed` | Membru și stare |
| `mixer_level_changed` | Membru și nivel, la finalul ajustării sliderului |
| `merch_order_started` | `product_id`, `has_size`, `has_variant`; intenție de comandă, nu vânzare confirmată |
| `rhythm_game_started`, `rhythm_game_completed` | Început/final Mai mult; acuratețe, procent cu toată trupa, scor și combo maxim |
| `photo_game_started`, `photo_game_completed` | Început/final Poza perfectă; album complet, cadre perfecte/folosite și durată |
| `soundcheck_game_started`, `soundcheck_game_completed` | Început/final Soundcheck și scor procentual |

Cookieless este activ permanent: SDK-ul nu salvează identificatori în cookies,
localStorage sau sessionStorage. Nu identificăm utilizatori și nu creăm profiluri.
Respectăm Do Not Track și Global Privacy Control. Autocapture, session replay,
heatmaps, sondaje, feature flags și capturarea erorilor sunt oprite. Vizitele și
clickurile nu confirmă ascultarea în Spotify sau cumpărarea pe iabilet.

Proxy-ul schimbă doar ruta cererilor către PostHog. Nu activează session replay:
acesta rămâne oprit în cod, inclusiv dacă este pornit din setările proiectului.

În planul fără card, datele se opresc la limita gratuită. Păstrează dezactivate
funcțiile suplimentare dacă nu ai nevoie de ele și verifică usage în PostHog.

### AI și MCP

Datele pot fi analizate în PostHog AI sau prin
[MCP-ul oficial PostHog](https://posthog.com/docs/model-context-protocol).
Conectarea se face separat, cu autentificare în contul PostHog; cheile personale
nu intră în codul site-ului. Exemplu de întrebare: „Compară ultimele două săptămâni
și fă un grafic cu sursele care aduc clickuri către bilete și Spotify.” Unele
instrumente MCP folosesc creditele PostHog AI.

Evenimentele de merch, bilete și jocuri păstrează numele și proprietățile din
integrarea wizard, ca să alimenteze dashboardul existent
[Analytics basics (wizard)](https://us.posthog.com/project/797078/dashboard/2468258).
Nu instala și snippetul wizard peste această integrare: inițializarea este unică.

## Stack

- **Astro**: site static, rapid, fără framework greu pe client.
- **GSAP ScrollTrigger + Lenis**: pin, progres de scroll, scroll lin.
- **Tone.js**: sinteză și sample-uri. Se încarcă abia după ce vizitatorul pornește sunetul.

## Structură

- `src/data/band.json`: membri, link-uri sociale. Editezi aici, fără cod.
- `src/components/Hero.astro`: „un puls, destul de rapid, devine o notă” (din gion.here). Scroll-ul accelerează pulsul de la 0,5 Hz la 110 Hz (La).
- `src/components/Keys.astro`: secțiunea de clape. Scroll-ul cântă o progresie de acorduri; sunetul trece de la pian la synth și apoi la orgă; viteza scroll-ului deschide filtrul. Clapele se pot atinge.
- `src/components/Member.astro`: secțiuni placeholder pentru ceilalți membri (corzi și tobe care reacționează vizual la viteza scroll-ului).
- `src/pages/links.astro`: pagina de link-in-bio pentru Instagram și TikTok.
- `src/scripts/audio.ts`: pornirea sunetului pe mobil (tap obligatoriu, switch-ul de silent pe iOS).

## Audio pe mobil

- Sunetul pornește doar după un tap („Intră în cuib 🔊” sau butonul fix din colț).
- Pe iOS 16.4+ setăm `navigator.audioSession.type = 'playback'`, ca sunetul să se audă și cu switch-ul de silent activ.
- Cu `prefers-reduced-motion` nu facem pin; clapele rămân interactive.

## Următorii pași

- Stem-uri reale: masterul WAV al unei piese de pe *Plecări*, separat cu Demucs, câte un stem per membru, sincronizat pe tempo.
- Sunete pentru chitare, bas și tobe.
- Imagine `public/og.png` (1200×630) pentru preview-urile de share.
- Secțiuni pentru concerte și discografie.
- Hosting (recomandat Cloudflare Pages) și domeniul adamsnest.ro.
