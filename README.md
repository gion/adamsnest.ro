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
