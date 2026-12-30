# Handover: adamsnest.ro

Punct de intrare pentru oameni și pentru alte LLM-uri. Citește tot fișierul înainte să schimbi ceva.
Ultima actualizare: 6 decembrie 2026.

## 1. Ce e proiectul

Site-ul trupei **Adam's Nest**, rock alternativ din Iași, la domeniul `adamsnest.ro`. Domeniul **nu e cumpărat încă**; la 6 dec 2026 era liber.

Ideea de bază: un site mobile-first, cu scroll, în care fiecare membru are momentul lui și instrumentul lui se aude când ajungi la el. Site-ul trebuie legat de social media (Spotify, Instagram, YouTube, TikTok) și să arate bine când e distribuit (tag-uri OG).

Proiectul e coordonat de **gion** (clape), cel mai nou membru, de aproximativ un an. Site-ul lui personal, cu experimente muzicale în browser, e https://gion.here.

Pe site apare ca **Gion**, nu Bogdan (cerut de el, 6 dec). Vlad apare ca „Chitară, voce”.

## 2. Trupa: fapte și reguli de text

Numele se scrie **Adam's Nest**, nu „Addams Nest”.

| Membru | Instrument | Cum îl recunoști în poze | Note pentru texte |
|---|---|---|---|
| Andrei Hâncu | tobe | păr creț, tricou în dungi, la tobe | Muzician de profesie, are studio propriu, cel mai tehnic. |
| Răzvan Moroșanu | bas | tricou în dungi, bas albastru | Se ocupă și de înregistrări și masterizare. (Gabriel Belcescu a fost basistul anterior.) |
| Răzvan Rusu | chitară acustică, voce, trompetă | cămașă verde, chitară acustică | Prezintă-l întâi ca chitarist, vocalist și trompetist. Meseria de profesor la medicină vine **după**, sau deloc. |
| Vlad Alui Gheorghe | chitară electrică, voce | ochelari, chitară electrică neagră | E vocea principală în „Viktoria”. Încă nu avem alte detalii despre el. |
| Gion | clape | barbă, tricou alb, Nord roșu | „Geek-ul tehnic” al trupei. Pune link către gion.here. |

Regulă de ton: nimeni nu trebuie să pară „mai puțin” decât ceilalți prin contrast. Nu inventa fapte despre membri (concerte, premii, centuri, citate). Ce nu știm rămâne gol sau neutru.

Lansări: *Plecări* (LP, 2025), *Irezistibil* (LP, 2020), *Adam's Nest* (EP, 2018).

Link-uri: Spotify `16Aaw2KKbNHol99mlEY5Fu`, Bandcamp `adamsnest`, Instagram `adams.nest`, Facebook `adamsnestt` (vezi `src/data/band.json`).

## 3. Ce a plăcut și ce nu

Gustul lui gion, aflat din testare. Ăsta e cel mai important lucru din fișier.

- ✅ **Plăcut:** direcția **matură, editorială, alb-negru** din `/v/viktoria`: poze reale ale trupei, clipuri live reale, piesa reală, tipografie serif mare, grain de film, un singur accent roșu.
- ❌ **Nu a plăcut:** tot ce arată desenat sau „copilăresc”: siluete SVG, ilustrații de cameră, polaroide desenate, drumul de noapte desenat, prima versiune a jocului (duba).
- ❌ **Nu a plăcut:** primul schelet, pentru că doar clapele aveau sunet.
- Concluzia: lucrăm cu **material real** (poze, video, audio) și cu direcție artistică sobră. Fără ilustrații decorative.

## 4. Stack și decizii

- **Astro 7**, site static. Node ≥ 22.23 (pe Mac, Node implicit e 22.16, deci folosește `nvm use 22.23.5`).
- **GSAP ScrollTrigger + Lenis** pentru scroll, **Tone.js** pentru audio. Tone se încarcă abia după un tap: browserele blochează sunetul fără gest al utilizatorului.
- **Fără bază de date și fără autentificare** deocamdată. Supabase intră în discuție doar dacă apar funcții pentru fani sau un admin pentru concerte.
- **Hosting:** recomandat Cloudflare Pages (gratuit, permite uz comercial, preview pe fiecare PR). **Nedecis.** GitHub Pages ar merge și el. Planul gratuit Vercel e doar pentru uz necomercial.
- **Limba:** română întâi; structura e pregătită pentru engleză.
- **Domeniu .ro:** registrar acreditat ROTLD (de ex. Namebox, ~10–13 €/an). Contează prețul de reînnoire, nu cel din primul an.

## 5. Media și drepturi

- `public/media/band/*.jpg`: pozele trupei trimise de gion, convertite în alb-negru și decupate 4:5 pentru portrete. `street.jpg` e grupul noaptea pe stradă (hero), `wall.jpg` e grupul la zid (final).
- `public/media/viktoria/*.mp4|jpg`: clipuri scurte din înregistrarea **„Viktoria”, live la TVR Iași**, alb-negru, decupate fără logo-urile TVR.
  - ✅ **Acordul TVR Iași pentru folosirea publică există** (confirmat de gion pe 7 dec 2026). Clipurile pot fi publicate pe adamsnest.ro.
- **Stem-uri audio** (`public/audio/viktoria/*.mp3`, **în .gitignore**, nu sunt în repo):
  - Au fost scoase cu Demucs `htdemucs_6s` din audio-ul video-ului TVR. Separarea a rulat pe Mac-ul lui gion, pentru că în cloud descărcarea modelului e blocată.
  - Fișierele: `drums`, `bass`, `guitar`, `vocals`, `piano`, `other`, `mix`.
  - Pe Mac sunt în `/private/var/www/adamsnest.ro-cloud/public/audio/viktoria/`. Materialul de lucru e în `/private/var/www/adamsnest-media/`.
  - Cum sunt atribuite membrilor (`src/scripts/band.ts`, constanta `STEMS`): tobe → Andrei, bas → Răzvan M., chitară → Răzvan R., voce → Vlad, piano+other → gion.
  - **Limită:** Demucs nu poate despărți cele două chitare, așa că pista „chitară” le conține pe amândouă. Clapele ies cu ~9 dB mai încet, așa că sunt ridicate prin `STEM_GAIN_DB`.
  - O izolare curată se poate face doar cu pistele multitrack de la înregistrare; Răzvan M. le are probabil.
  - Fără stem-uri, `band.ts` cade automat pe o buclă sintetizată de test.

## 6. Branch-uri și ce e pe fiecare

| Branch | Ce conține | Stare |
|---|---|---|
| `main` | site-ul curent: Viktoria ca home page + jocul cu concurs (`/v/joc`) | **publicat aici** |
| `scaffold-astro` | primul schelet: hero „puls → notă” (ideea de pe gion.here), clape interactive | depășit |
| **`prototypes`** | **branch-ul principal de lucru.** Toate prototipurile `/v/*` plus pagina `/v/viktoria` | **aici se lucrează** |
| `claude/project-thread-sj0vfp` | jocul `/v/joc` în stilul Viktoria, cu concurs și clip video; include ultimele prototipuri merge-uite | experiment, de testat, nemerge-uit în `prototypes` |
| `prototypes-mac` (local) | alte 4 variante (`/v/1`–`/v/4`) făcute direct pe Mac | **necomise**, există doar pe Mac |

`prototypes` (site + joc) a fost merge-uit în `main` pe 6 dec 2026, cu acordul lui gion. Varianta `/v/5` („Viktoria în cinci piste”) există doar necomisă pe Mac, în `adamsnest.ro-cloud`; nu se știe cine a făcut-o.

## 6b. URL-urile jocurilor (7 dec 2026)

Jocurile au adrese care amintesc de jocul cunoscut, direct în root (decis cu gion: nu sub `/fun/`). Adresele vechi redirecționează (301) spre cele noi. Textele de mai jos mai folosesc uneori adresele vechi.

| Joc | URL nou | Adrese vechi |
|---|---|---|
| Viktoria, în zbor (concurs) | `/flappy-viktoria/` (+ `/cum-participi/`) | `/concurs-bilete-13-decembrie-acaju-iasi/`, `/castiga-bilete/`, `/v/joc/` |
| Mai mult (ritm) | `/piano-tiles-mai-mult/` | `/mai-mult/` |
| Spre scenă (runner) | `/nest-run/` | `/setlist/` |
| Soundcheck | `/mixer-mania/` | `/soundcheck/` |
| Poza perfectă | `/say-cheese/` | `/fotograf/` |
| Păduri | `/paduri-mixtape/` | `/paduri/` |
| Angry Manifest | `/angry-manifest/` | `/angry-viktoria/` |

Folderele din `src/components/` și `public/` au păstrat numele vechi.

## 7. Paginile de prototip

Pe branch-ul `prototypes`, lista e la `/v/`:

- **`/` (fost `/v/viktoria`) ★ direcția aleasă, acum pagina principală.** `/v/viktoria` redirecționează spre `/`. Scheletul inițial e la `/v/schelet`. Link-ul de bilete (iabilet, Day Concert 13 dec) e în hero și la Concerte; jocul e legat din final, la `/concurs-bilete-13-decembrie-acaju-iasi` (`/v/joc` redirecționează acolo). Hero cu poza de noapte, apoi un capitol pentru fiecare membru, în ordinea piesei (chitară, bas, tobe, voce, clape): portret, clip live, rândul de bio, meter, butonul „Doar …”. Butonul sare la momentul din piesă în care se aude instrumentul (`highlight` din `data.ts`), iar ceilalți membri sunt coborâți automat. La final: mixer, concerte, discografie, link-uri, player fix jos.
  - Cod: `src/pages/index.astro`, `src/components/viktoria/{data.ts,viktoria.ts,viktoria.css}`.
  - Fonturi: Instrument Serif și JetBrains Mono, prin `@fontsource`.
- `/v/poza`, `/v/drum`, `/v/album`, `/v/camera`: primele 4 prototipuri, desenate. **Respinse ca stil**; au rămas doar ca referință de interacțiune (zoom pe poză + mixer, scroll ca bandă de casetă, flipbook, camera de repetiții).
- **`/merch/`** (redirecționare de la `/magazin/`): tricou, tote bag, magneți, brelocuri și pene de chitară, cu date în `src/data/merch.ts`. Prețurile și disponibilitatea se confirmă prin Instagram. Butonul copiază textul comenzii și deschide conversația cu @adams.nest (`ig.me/m/adams.nest`). Pagina are și link de bilete.
- Player-ul fix e **sus**, pentru că bara flotantă de URL din iOS Safari acoperă partea de jos.
- `/v/schelet` și `/links`: scheletul inițial și pagina de link-in-bio (aceasta din urmă e utilă și în continuare).
- **Joc (`/concurs-bilete-13-decembrie-acaju-iasi`; `/v/joc` și `/castiga-bilete` redirecționează aici):** ideea i-a plăcut lui gion, dar prima variantă (duba care zboară printre boxe) a părut copilărească, așa că jocul a fost refăcut în stilul Viktoria.
  - Joci cu o bandă de film cu 5 cadre care se developează în pozele membrilor. Obstacolele sunt coloane negre și VU-metre.
  - Muzica e mixul complet din `public/audio/viktoria.mp3`; pe măsură ce treci de coloane, un filtru trece-jos se deschide și piesa se aude tot mai clar.
  - Textele despre membri vin din `src/components/viktoria/data.ts`.
  - Cod: `src/components/proto/joc/{game.ts,music.ts,rewards.ts,recorder.ts,contest.ts}`.
  - `?autopilot` în URL face jocul să se joace singur, util la demo și teste. Rundele pe autopilot apar marcate „DEMO” pe ecran și în clip și nu pot câștiga.
  - gion l-a validat ca idee (19:36, 6 dec). Rolul lui: pagină secundară, „virală”.
  - **Concurs (propunere, regulile nu sunt încă aprobate de trupă):** primii 3 care ajung la `winAt` coloane (implicit 30, în `contest.ts`) și postează clipul pe Instagram sau TikTok cu @adams.nest primesc o invitație la Adam's Nest Day (link iabilet în `contest.ts`). La 30 jocul se oprește cu ecranul „Ai câștigat”.
  - **Clip:** `recorder.ts` înregistrează un video vertical 720×1280 cu piesa (canvas `captureStream` + `MediaRecorder` + stream audio din `music.ts`). Pe imagine sunt arse scorul, cardurile membrilor, adamsnest.ro și data. Segmentele se rotesc la 45 s, deci clipul conține toată runda dacă e mai scurtă de 45 s, altfel ultimele 45–90 s. Ordinea formatelor: MP4 H.264 (Chrome, Safari), apoi WebM (Firefox). La final apar butoanele „Distribuie” (Web Share cu fișier, pe telefon) și „Descarcă”.
  - **Limite anti-trișat:** totul rulează în browser, deci cine modifică JS-ul poate falsifica scorul. Dovada reală e clipul: jocul arată continuu de la 00 (dacă runda e sub 45 s), cu data arsă în imagine. Câștigătorii se verifică manual. Un server cu validarea rundei ar fi pasul următor, dacă premiul o cere.

- **Joc ritmic „Mai mult” (`/mai-mult/`)**: cinci benzi, câte una pe membru, în ordinea de pe scenă (gion, Vlad, Andrei, Răzvan R., Răzvan M.). Atingi banda când nota trece linia (tastatură D F G J K); dacă ratezi, pista membrului tace până îi prinzi nota următoare. Fundalul e clipul live de la TVR Iași, alb-negru, fără logo-uri (`public/media/mai-mult/`). Stem-urile Demucs sunt comise în `public/audio/mai-mult/`: drums→Andrei, bass→Răzvan M., vocals→Răzvan R., guitar (ambele chitări)→Vlad, piano+other→gion. Pe Mac, sursa și separarea sunt în `adamsnest-media/mai-mult/`. Notele (`src/components/mai-mult/chart.json`) se generează cu `tools/mai-mult-chart.py`. Cu `?autopilot` jocul merge singur.
- **Joc „Poza perfectă” (`/fotograf/`)**: jucătorul e Andrei Popa („The Phope”, Instagram @the_phope, fotograf de turneu al lui Smiley), fotograful trupei; intro-ul și finalul au link spre Instagram-ul lui. Fundalul intro-ului e poza lui de la Electric Castle (`public/media/fotograf/phope.jpg`, prima din postarea instagram.com/p/DbIi0y9jgNO, cerută de gion). Rolă de 10 cadre, 5 poze perfecte pentru album: 2 portrete alese la întâmplare, apoi trei poze de grup (zid, stradă, platoul TVR, `public/media/band/tvr.jpg` = selfie-ul lui Gion din platou, alb-negru). Membrii „clipesc”, „se scarpină”, „se uită în altă parte”, „vorbesc”, „strănută”: ramă roșie de autofocus + o copie fantomă a feței (motion blur), fără desene. Cadrul e perfect doar dacă toate ramele sunt albe. Fețele sunt cercuri în `src/components/fotograf/scenes.ts`. La final: albumul și „Salvează albumul” (JPEG 1080×1180 cu share pe telefon). Muzica: `viktoria.mp3` încet, înfundată (low-pass) cât timp cineva nu e gata și clară când toți sunt gata. Imaginea albumului se generează la final, ca share-ul pe iPhone să pornească direct din tap (altfel iOS cade pe Files); din share sheet, „Salvează imaginea” o pune în Poze. `?autopilot` = demo.
- **„Păduri” (`/paduri/`)**: piesa ca bandă de casetă. Poziția de scroll e poziția în piesă, viteza de scroll e viteza de redare: încetinești, încetinește (tonul coboară, ca o bandă); te oprești, se oprește; dai înapoi, merge pe dos. Aproape de viteza normală, banda se „agață” exact la 1×, ca să sune corect.
  - Cod: `src/components/paduri/{lyrics.ts,tape.ts,scenes.ts,paduri.ts,paduri.css}`, AudioWorklet în `public/paduri/tape-worklet.js`.
  - Versurile sunt sincronizate pe frazele vocii, scoase cu Demucs `htdemucs_6s` pe Mac (`adamsnest-media/paduri/`). Ordinea: strofele 1–5 (12.9–77.5 s), instrumental (77.5–108 s), strofa 5 din nou (108–132 s). Piesa are 2:20.
  - Scene abstracte, alb-negru: spumă (toamnă), curbe de nivel cu granița roșie care dispare (pace), chiciură și „vara” ca lumină albă, harpa cu corzi care se rup și ploaie, noapte. În instrumental e mini-jocul: atingi ecranul și arunci bulgări, apoi, când se termină zăpada, pietre care crapă geamul; fiecare atingere împinge și banda.
  - Audio-ul `public/audio/paduri/paduri.mp3` e comis forțat (gion a aprobat pe 7 dec că piesa poate fi publică).
  - AudioWorklet merge doar în context securizat (https sau localhost). Pe preview-ul din LAN (`http://192.168…`) pagina cade automat pe `AudioBufferSourceNode` cu o copie inversată a piesei pentru mersul înapoi (`sourceEngine` în `tape.ts`).

### Final de joc comun (`EndCta`)

Toate jocurile au același final, cerut de gion pe 6 dec: un CTA mare pentru concert, „Joacă din nou” și „← Înapoi acasă”.

- Componenta: `src/components/end-cta/EndCta.astro`. O pui în panoul de final al jocului: `<EndCta />`.
- „Joacă din nou” e un `<button data-again>`, deci handler-ul de restart al jocului îl prinde singur. Dacă jocul repornește prin reîncărcare, folosește `<EndCta againHref={u('/pagina/')} />`.
- Fraza mare se schimbă de fiecare dată când apare finalul, prin rotație în `localStorage`, comună tuturor jocurilor. Frazele și datele concertului sunt în `src/components/end-cta/lines.ts` (`CTA_LINES`, `CONCERT`).
- E folosită în `/concurs-bilete-13-decembrie-acaju-iasi`, `/angry-manifest`, `/mai-mult` și `/fotograf`.

### Istoric (`/istoric/`)

- Toate concertele trecute pe care le-am găsit pe net (iabilet, Acaju, Zile și Nopți, presă, interviul Prognotes din 2019) sunt în `PAST_CONCERTS` din `src/data/concerts.ts`, cu `precision` (zi / lună / an), `kind`, `with` și `sources`. Concertele noi se adaugă tot în `CONCERTS`; când trec, apar singure în istoric.
- Pagina e o stivă de cotoare de bilet, an cu an, cu repere (EP, albume) din `src/data/history.ts`. Un mixer lipicios arată anul și instrumentele trupei din anul acela. Dacă pornești „Viktoria”, se aud doar stem-urile acelea: în 2017 chitările și vocea, din martie 2019 basul și tobele, iar din dec 2025 clapele. `ERAS` are date **estimate**, așteaptă confirmarea lui Gion.
- Pe 9 dec 2026 am citit toate cele 351 de postări de pe Instagram-ul trupei. Lista are acum 68 de apariții, iar sursa celor mai multe este „Instagram”.
- Un concert cu `duo: true` (de exemplu turneul Pepiniera din 2021) se aude doar cu chitările și vocea, oricare ar fi anul.
- Harta (`src/components/istoric/Map.astro`) arată conturul României și al Moldovei (Natural Earth, domeniu public, în `map-outline.ts`). Are câte un punct pentru fiecare oraș, iar mărimea punctului crește cu numărul de concerte. Traseul trupei se desenează până la concertul pe care îl citești. Coordonatele vin din `CITY_GEO` din `concerts.ts`; un loc anume le poate suprascrie cu `venue.geo`. Orașele din afara hărții, cum e München, apar lipite de marginea din stânga.
- Trupa validează lista pe https://verificare.adamsnest.ro (`workers/verificare`, Cloudflare Worker + KV). Corecturile se citesc cu GET `/api/reviews`. Datele paginii sunt copiate în `workers/verificare/src/index.html` (`const DATA`), așa că trebuie regenerate când se schimbă `concerts.ts`.

### SEO și AI (concerte)

- Concertele au o singură sursă: `src/data/concerts.ts`. De acolo se generează `/concerte/` (text simplu + FAQ), `/en/`, JSON-LD (`MusicGroup` + `MusicEvent`, în `Base.astro`), `llms.txt`, descrierea home page-ului și lista „Concerte” de pe home. **Concert nou = un obiect nou în `CONCERTS`.**
- `sitemap.xml`, `robots.txt` (permite explicit GPTBot, ClaudeBot, PerplexityBot etc.) și `llms.txt` sunt endpoint-uri în `src/pages/`. Lista de pagini vine din `src/scripts/pages.ts` (glob pe `src/pages`, fără redirect-uri și fără `/v/`). `/v/*` are `noindex`.
- Datele „următorul concert” se calculează la build. Workflow-ul de deploy rulează și zilnic (cron 03:17 UTC), ca un concert trecut să dispară singur.
- `robots.txt` e la rădăcina adamsnest.ro, deci boții îl citesc. Sitemap-ul (`https://adamsnest.ro/sitemap.xml`) se poate trimite manual în Google Search Console și Bing Webmaster Tools.

## 8. Publicare (GitHub Pages)

- Workflow-ul `.github/workflows/deploy.yml` construiește și publică la fiecare push pe `main`.
- Site-ul e la **https://adamsnest.ro** (domeniu cumpărat de gion pe 7 dec 2026, DNS pe Cloudflare). `public/CNAME` = `adamsnest.ro`; workflow-ul pune `SITE_URL: https://adamsnest.ro`, fără `BASE_PATH`. Adresele vechi de pe gion.github.io/adamsnest.ro redirecționează singure spre domeniu.
- Toate căile interne trec prin `u()` din `src/scripts/url.ts`, ca site-ul să meargă și sub un prefix (`BASE_PATH`), dacă e nevoie.
- DNS în Cloudflare, toate pe **DNS only** (norul gri), altfel GitHub nu poate emite certificatul HTTPS: 4 × A `@` → 185.199.108.153, .109.153, .110.153, .111.153; 4 × AAAA `@` → 2606:50c0:8000::153, 8001::153, 8002::153, 8003::153; CNAME `www` → `gion.github.io`. În Settings → Pages: Custom domain `adamsnest.ro`, apoi Enforce HTTPS.
- Stem-urile nu sunt în repo, așa că pe Pages pagina Viktoria cântă mixul complet (`public/audio/viktoria.mp3`) pe toate canalele. Butoanele „Doar …” nu izolează instrumentele până nu se publică stem-urile; asta cere acordul lui gion.
- Repo-ul e **public**, deci și pozele, clipurile TVR și mp3-ul sunt publice.

## 9. Cum rulezi

```sh
npm install
npm run dev -- --host   # http://localhost:4321
```

Pe Mac-ul lui gion rulează de obicei trei servere:

| Port | Folder | Ce servește |
|---|---|---|
| 4321 | `/private/var/www/adamsnest.ro` | variantele Mac `/v/1`–`4` |
| 4322 | `/private/var/www/adamsnest.ro-cloud` | worktree pe `prototypes`, cu stem-urile |
| 4323 | `/private/var/www/adamsnest-joc` | jocul |

Pe telefon se deschid prin IP-ul de LAN, de ex. `192.168.68.60:4322/v/viktoria/`.

Verificare: `npx astro check` și `npx astro build`.

## 10. Ce urmează

1. Lustruirea home page-ului (Viktoria) după feedback.
2. Jocul (`/v/joc`) ca pagină secundară, cu concurs: primii 3 care ating X puncte primesc invitație la concert, ca dovadă au un video cu ultimele secunde de joc, pe care îl postează pe Instagram sau TikTok. Se lucrează pe branch-ul jocului.
2. **V5, „personalități”:** gion vrea să fie intervievat pe parcurs despre fiecare membru. Lipsesc detalii despre Vlad, plus confirmări pentru ceilalți. Folosește doar ce confirmă el.
3. ~~Acordul TVR Iași~~: obținut pe 7 dec 2026.
4. Stem-uri curate de la înregistrare (prin Răzvan M.).
5. Decizia de hosting, cumpărarea domeniului și conectarea DNS-ului. Toate cer acordul lui gion.
6. Embed-uri pentru Spotify, YouTube (`lite-youtube-embed`), Instagram și TikTok; secțiune de concerte cu date reale.

## 11. Reguli pentru agenți

- Nu cumpăra nimic, nu publica nimic și nu face merge în `main` fără acordul explicit al lui gion.
- Nu urca stem-uri sau audio derivat în repo fără să întrebi (sunt în `.gitignore` intenționat).
- Răspunsurile către gion sunt în română, scurte și fără umplutură.

### Colind „Ninge ușor” (18 dec 2026)

- Homepage, între hero și Viktoria: secțiunea `src/components/colind/ColindHome.astro`. Ninge tot mai tare cu scroll-ul, la final apare urarea trupei. Hero-ul are butonul „Colindul «Ninge ușor»” primul. Colindul și Viktoria se opresc unul pe altul.
- Apare doar 1 dec – 7 ian (`season.ts`, `inSeason()` la build; cron-ul zilnic o scoate singur).
- `/colind/`: felicitare cu link personal (`?pt=Ana&de=Gion&m=mesaj`), nimic salvat pe server. Destinatarul apasă „Deschide felicitarea” (gest necesar pentru sunet), apoi ninge, cântă piesa, apar rândurile.
- Audio: `public/audio/colind/ninge-usor.mp3` (comis forțat), tăiat de la 0:24.6, unde încep versurile (cerut de gion). YouTube: https://www.youtube.com/watch?v=fkfxf4tguAY

## Jocul „Repetiția” (prototip, `/repetitia/`)

- Publicat pe 30 dec 2026, la cererea lui gion. Singurul link spre el e în lista de prototipuri `/v/`; are `noindex` și nu e în sitemap.
- `public/repetitia/` e o copie. Sursa e repo-ul git separat, local, din folderul `repetitia/` de pe Mac-ul lui gion (branch `repetitia`): modificările se fac acolo, apoi se copiază aici doar fișierele de care are nevoie jocul. Fără build: module ES și Three.js din `vendor/`.
- Nu se copiază `tools/`, pozele și înregistrările brute sau mostrele de voce.
- Vocile din `voci/` sunt generate cu un model cu licență necomercială (CC-BY-NC). De refăcut înainte de orice variantă comercială. Replicile sunt provizorii.
