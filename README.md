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
`PUBLIC_POSTHOG_KEY`; dezvoltarea locală și build-urile fără cheie nu trimit date.

### Activare

1. Creează un proiect PostHog (recomandat regiunea EU) și **activează cookieless
   tracking în setările proiectului**. Fără această setare, PostHog ignoră
   evenimentele trimise în modul cookieless.
2. În GitHub → Settings → Secrets and variables → Actions → Variables, adaugă
   `PUBLIC_POSTHOG_KEY` (cheia publică `phc_…`) și, opțional,
   `PUBLIC_POSTHOG_HOST` (`https://eu.i.posthog.com` implicit;
   `https://us.i.posthog.com` pentru proiecte US). Nu folosi o cheie personală API.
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
| `scroll_depth_reached` | 25 / 50 / 75 / 100%, o singură dată pe prag și pagină |
| `section_viewed` | Secțiunile home page-ului, o singură dată pe secțiune și pagină |
| `music_playback_changed` | Redare/pauză în playerul Viktoria |
| `instrument_solo_changed`, `instrument_mute_changed` | Membru și stare |
| `mixer_level_changed` | Membru și nivel, la finalul ajustării sliderului |
| `merch_order_clicked` | Produsul pentru care s-a apăsat „Comandă”; nu confirmă o vânzare |

Cookieless este activ permanent: SDK-ul nu salvează identificatori în cookies,
localStorage sau sessionStorage. Nu identificăm utilizatori și nu creăm profiluri.
Respectăm Do Not Track și Global Privacy Control. Autocapture, session replay,
heatmaps, sondaje, feature flags și capturarea erorilor sunt oprite. Vizitele și
clickurile nu confirmă ascultarea în Spotify sau cumpărarea pe iabilet.

În planul fără card, datele se opresc la limita gratuită. Păstrează dezactivate
funcțiile suplimentare dacă nu ai nevoie de ele și verifică usage în PostHog.

### AI și MCP

Datele pot fi analizate în PostHog AI sau prin
[MCP-ul oficial PostHog](https://posthog.com/docs/model-context-protocol).
Conectarea se face separat, cu autentificare în contul PostHog; cheile personale
nu intră în codul site-ului. Exemplu de întrebare: „Compară ultimele două săptămâni
și fă un grafic cu sursele care aduc clickuri către bilete și Spotify.” Unele
instrumente MCP folosesc creditele PostHog AI.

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
