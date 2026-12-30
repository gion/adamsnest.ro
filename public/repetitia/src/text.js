// Toate textele din joc, într-un singur loc. Replicile sunt provizorii: Gion și trupa le înlocuiesc cu ce spun pe bune.
export const NAME = { gion: 'Gion', vlad: 'Vlad', andrei: 'Andrei', 'razvan-m': 'Răzvan M.', 'razvan-r': 'Răzvan R.' };
export const SONG = { 'mai-mult': 'Mai mult', viktoria: 'Viktoria' };
export const CHAT = [
  { who: 'vlad', t: 'băieți, facem o repe săpt asta? 🔥' }, { who: 'vlad', t: 'filmăm și ceva' },
  { sys: 'Văzut de toți' }, { sys: '2 zile mai târziu', wait: 900 },
  { me: 'da, hai. când puteți?', tap: 1 },
  { who: 'andrei', t: 'eu pot oricând' },
  { who: 'vlad', t: 'superrr. sâmbătă?' },
  { who: 'andrei', t: 'dar nu în weekend', wait: 500 },
  { who: 'razvan-m', t: 'luni.' },
  { who: 'andrei', t: 'dar nu luni, nu marți, nu joi', wait: 700 },
  { who: 'razvan-r', t: '👍' }, { who: 'razvan-m', t: 'la ce ai dat like?' },
  { who: 'razvan-r', t: 'la „eu pot oricând”', wait: 500 }, { who: 'razvan-r', t: 'n-am citit mai jos' },
  { who: 'vlad', t: 'deci vineri!!' },
  { who: 'andrei', t: 'vineri nu pot că am sală', wait: 900 },
  { who: 'razvan-m', t: 'deci miercuri.', wait: 500 },
  { who: 'andrei', t: 'v-am zis. oricând' },
  { me: 'ok, miercuri. la ce oră?', tap: 1 },
  { who: 'vlad', t: 'am făcut un poll' }, { poll: [['dimineața', 1], ['după-masa', 1], ['seara', 1], ['nu știu', 1]] },
  { who: 'razvan-m', t: 'n-am votat. opțiunile nu-s clare' },
  { who: 'vlad', t: 'lăsați, caut eu un slot' },
  { me: 'ce repetăm?', tap: 1 },
  { who: 'andrei', t: 'v-ați pregătit?' }, { sys: 'Văzut de toți' },
];
export const DAYS = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'];
export const EXCUSE = {
  vlad: ['înregistrez podcastul', 'vorbesc cu un organizator', 'scriu. nu mă întrerupe', 'sunt la Palat'],
  andrei: ['am pe cineva la studio', 'antrenament. nu sar peste', 'pot oricând. dar nu acum'],
  'razvan-m': ['nu pot. atât', 'ascult un vinil. tot', 'am treabă serioasă', 'depinde ce repetăm'],
  'razvan-r': ['am cursuri', 'am antrenament de Qwan Ki Do', 'îmi încălzesc vocea', 'caut capodastrul'],
  gion: ['tu ai meeting', 'tu ai call', 'tu repari ceva ce mergea', 'tu ai deadline'],
};
// ce răspunde Andrei în zilele în care „poate oricând” (0 = luni)
export const ANDREI = { 0: 'am zis: nu luni', 1: 'nici marți', 3: 'joi nu. am scris pe grup', 4: 'vineri am sală', 5: 'nu în weekend', 6: 'nu în weekend. și duminica e weekend' };
export const ALMOST = 'Atât de aproape. Doar ';
export const HINTS = ['Mai jos. Mult mai jos.', 'Oamenii normali dorm la ora aia. Voi nu.'];
export const NEW_FX = 'Stai să-ți arăt un efect nou la pedală.'; // he shows it right after
export const TAPS = {
  vlad: ['Am un vers. Nu știu încă la ce piesă.', 'Vorbesc cu cineva pentru un concert. Ziceți că suntem liberi.', NEW_FX, 'La început eu eram la tobe, știai?'],
  andrei: ['Eu sunt gata de douăzeci de minute.', 'Am fost la sală, am venit, am montat. Voi?', 'Gion, ții minte când cântam când eram mici? Nici atunci nu știai piesa.', 'Pot să pun un 7/8 aici? …Bine, nu.'],
  'razvan-m': ['Ce repetăm întâi?', 'Eu eram chitarist. Cineva trebuia să țină basul.', 'N-am pedale. Efectele le faceți voi.', 'Gion, un ton de synth ai? Nu pian. Synth.'],
  'razvan-r': ['Mi-mi-mi, mo-mo-mo… gata, sunt cald.', 'Unde mi-e capodastrul? Fără el nu există acordul ăsta.', 'Las corzile libere să sune. Asta e toată șmecheria.', 'Rămânem noi doi după, când ies ei la țigară?', 'Am adus și trompeta. Pentru orice eventualitate.'],
};
export const TODO = { capo: 'Găsește capodastrul lui Răzvan R.', amp: 'Pornește amplificatorul de bas', photo: 'Fă-i lui Vlad o poză cu trupa' };
export const DO = {
  capoAsk: ['razvan-r', 'Gion, n-ai văzut capodastrul? Era aici. Undeva.'], capoGot: 'L-ai găsit. Du-i-l lui Răzvan R.', capoGive: ['razvan-r', 'Ăsta e! Fără el cântam în alt cântec.'],
  ampAsk: ['razvan-m', 'Nu se aude basul. Poți să te uiți la amplificator? E în spatele meu.'], ampOn: ['razvan-m', 'Acum da. Vezi ce simplu e fără pedale?'],
  photoAsk: ['vlad', 'Ia telefonul și fă-ne o poză. Toți patru în cadru!'], photoFew: ['vlad', 'Nu suntem toți. Du-te mai în spate, în colț.'], photoOk: ['vlad', 'Asta merge pe Insta. Mersi!'],
  horn: [['razvan-r', 'Ușor. E și ea obosită.'], ['razvan-r', 'Poate ar trebui să cânți cu Sukar Nation.'], ['razvan-r', 'Buzele mai strânse. Și fără scuipat.'], ['razvan-m', 'Vă rog. Nu.']], crash: [['andrei', 'Mâinile acasă.'], ['andrei', 'Ăla e scump. Încă o dată, dar pe doi și patru.'], ['razvan-m', 'S-a auzit și la parter.']],
  orange: [['vlad', 'Nu umbla la ăla. E pus fix cum trebuie.']], start: ['andrei', 'Hai, Gion, la clape. Se face joi.'], all: ['andrei', 'Uau. Ești mai util decât la refren.'],
};
export const L = {
  idle: [['andrei', 'Gata? Sau vă mai acordați până mâine?'], ['razvan-m', 'V-ați pregătit?']],
  firstBook: ['razvan-r', 'Gion, ești cu noi? Uită-te în agendă.'],
  good4: ['razvan-r', 'Merge. Exact așa.'],
  boredA: ['andrei', 'Corect. Dar mi-a adormit piciorul.'],
  unlock: ['andrei', 'Pune și tu un 7, un 9, ceva.'],
  wrong: [['razvan-m', 'Alt acord.'], ['vlad', 'Interesant… dar nu.'], ['andrei', 'Pagina greșită?'], ['razvan-r', 'E pe foaie, Gion.']],
  miss: [['vlad', 'Gion, mai ești?'], ['andrei', 'Clapele sunt opționale azi?'], ['razvan-m', 'S-a oprit clapa.']],
  sweet: [['razvan-r', 'Uuu, frumos ăsta.'], ['andrei', 'Așa da!'], ['vlad', 'Asta sună a film.']],
  hot: [['razvan-m', 'Ce-a fost asta?'], ['razvan-m', 'Pe disc nu e așa.'], ['vlad', 'Hai că pe asta n-o pot cânta.']],
  plain: [['razvan-m', 'Perfect. Nu mai atinge nimic.'], ['andrei', 'Zzz.']],
  halt: [['razvan-m', 'Stop. Stop. Stop.'], ['razvan-m', 'Suntem trupă de jazz acum?'], ['andrei', 'Mie mi-a plăcut.'], ['razvan-r', 'Și mie. Dar nu spune.'], ['andrei', 'De la capăt. Trei, patru.']],
  live: ['vlad', 'Hai să facem un live pe TikTok! Acum!'], liveYes: ['vlad', 'Suntem live! Zâmbiți!'], liveYesM: ['razvan-m', 'Eu nu apar.'], liveNo: ['vlad', 'Bine… dar pierdem momentul.'],
  synth: [['razvan-m', 'Gion. Iar pian?'], ['razvan-m', 'Un synth nu are clapa aia?']],
  syn: [['razvan-m', 'Mulțumesc. Era așa greu?'], ['andrei', 'S-a emoționat.']],
  ep: [['razvan-m', 'Întreb și data viitoare.']],
  before: [['vlad', 'Bun. Și acum finalul.'], ['razvan-m', 'La fel ca pe disc.'], ['andrei', 'Sau… Gion, tu ce zici?']],
  reggae: [['andrei', 'Reggae? Hai!'], ['razvan-m', 'Nu. Nu. …Bine, dar o dată.']],
  ska: [['razvan-r', 'Ska! Iau trompeta!'], ['razvan-m', 'Știam eu că ajungem aici.']],
  B: [['razvan-m', 'În sfârșit. Un om serios.'], ['andrei', '…ok.']],
  inGenre: [['vlad', 'Asta trebuia filmată!'], ['razvan-r', 'De ce n-am scos-o așa?'], ['razvan-m', 'Să nu ne audă cineva.']],
  inB: [['razvan-m', 'Auzi? Ca pe vinil.'], ['andrei', 'Pot să visez la un fill?'], ['vlad', 'E frumos și așa.']],
};
export const FANS = ['🔥🔥🔥', 'cine e la clape??', 'cântați Viktoria', 'salut din Bacău', 'ce acord e ăla', 'basistul e supărat?', 'mai tare clapele', 'când veniți la Cluj', 'tobaru doarme 😂', '❤️❤️', 'e ora 23, dormiți', 'sună a vinil'];
export const END = {
  vinil: ['Ca pe vinil', 'Ai cântat exact ce scria în agendă. Răzvan M. e mândru. Nu o să spună.'],
  gust: ['Cu gust', 'Un 9 aici, un 11 acolo. Nimeni nu poate dovedi nimic.'],
  jazz: ['Jazzist nedeclarat', 'Piesa avea patru acorduri. Le-ai dus la nouăsprezece.'],
  jam: ['S-a făcut jam', 'Nu era plănuit. Niciodată nu e.'],
  rusty: ['Cel mai nou în cuib', 'Agenda există cu un motiv. Miercurea viitoare, tot la 23:00.'],
};
export const NOTES = ['aaa, aici nu era Em, era G7(9+)', 'verificat: era Em. sau nu?', 'de cerut lui Andrei structura. iar.', 'Nordul e împrumutat!! de dat înapoi (cândva)', 'Rhodes-ul rămâne acasă. nu-l mai car', 'Răzvan M. vrea synth. (a treia oară)'];
export const VERDICT = {
  andrei: { hi: 'În sfârșit m-am trezit.', mid: 'Merge. Data viitoare mai complicat.', lo: 'Am numărat plăcile din tavan.' },
  'razvan-m': { hi: 'Se poate trage pe disc.', mid: 'Accept. Cu rezerve.', lo: 'Sunt afară. Nu mă căutați.' },
  vlad: { hi: 'Am trei clipuri din asta!', mid: 'Punem bucata bună pe Insta.', lo: 'Tăiem din montaj.' },
  'razvan-r': { hi: 'Mai stăm noi doi un pic?', mid: 'A fost cald.', lo: 'Hai s-o luăm încet, pe acorduri.' },
};

/* ---------- Andrei, la tobe ---------- */
export const WHO = { gion: ['Gion', 'clape, cel mai nou în trupă'], andrei: ['Andrei', 'tobe, sala e a lui'], vlad: ['Vlad', 'chitară, pedale, telefon'], 'razvan-r': ['Răzvan R.', 'voce, acustică, capodastru'], 'razvan-m': ['Răzvan M.', 'bas, vine mereu pregătit'] };
export const INTRO = { gion: 'O seară la sală. Ești Gion, la clape. Ești cel mai nou și nu știi piesa.', andrei: 'O seară la sală. Ești Andrei, la tobe. Tu poți oricând, ceilalți nu înțeleg.', vlad: 'O seară la sală. Ești Vlad, la chitară. Ai un vers, un concert în discuție și telefonul nu mai știi unde.', 'razvan-r': 'O seară la sală. Ești Răzvan R., la voce și acustică. Mai întâi trebuie să te încălzești.', 'razvan-m': 'O seară la sală. Ești Răzvan M., la bas. Știi cum e pe disc. Ești singurul.' };
export const CHAT_ANDREI = [
  { who: 'vlad', t: 'băieți, facem o repe săpt asta? 🔥' }, { who: 'vlad', t: 'filmăm și ceva' },
  { sys: 'Văzut de toți' }, { sys: '2 zile mai târziu', wait: 900 },
  { who: 'gion', t: 'da, hai. când puteți?' },
  { me: 'eu pot oricând', tap: 1 },
  { who: 'vlad', t: 'superrr. sâmbătă?' },
  { me: 'dar nu în weekend', tap: 1 },
  { who: 'razvan-m', t: 'luni.' },
  { me: 'dar nu luni, nu marți, nu joi', tap: 1 },
  { who: 'razvan-r', t: '👍' }, { who: 'razvan-m', t: 'la ce ai dat like?' },
  { who: 'razvan-r', t: 'la „eu pot oricând”', wait: 500 }, { who: 'razvan-r', t: 'n-am citit mai jos' },
  { who: 'vlad', t: 'deci vineri!!' },
  { me: 'vineri nu pot că am sală', tap: 1 },
  { who: 'razvan-m', t: 'deci miercuri.', wait: 700 },
  { me: 'v-am zis. oricând', tap: 1 },
  { who: 'gion', t: 'ok, miercuri. la ce oră?' },
  { who: 'vlad', t: 'am făcut un poll' }, { poll: [['dimineața', 1], ['după-masa', 1], ['seara', 1], ['nu știu', 1]] },
  { who: 'razvan-m', t: 'n-am votat. opțiunile nu-s clare' },
  { who: 'vlad', t: 'Andrei, sala e a ta. cauți tu un slot?' },
  { me: 'orice slot. eu pot oricând', tap: 1 },
];
export const EXCUSE_GION = ['am meeting', 'am call', 'repar ceva ce mergea', 'am deadline'];
export const TAPS_GION = ['Caut piesa în agendă. E aici undeva.', 'Pe disc e Em. Eu aș pune un G7 cu nonă. Dar nu zic nimic.', 'Rhodes-ul a rămas acasă. Spatele meu îți mulțumește.', 'Nordul e împrumutat. Dacă întreabă cineva, e al meu.'];
export const TODO_ANDREI = { knock: 'Bate în patru lucruri din sală', key: 'Găsește cheia și acordează premierul', photo: 'Fă-i lui Vlad o poză cu trupa' };
export const DO_ANDREI = {
  keyGot: 'Cheia de tobe! Du-te la premier.', keyDone: ['razvan-m', 'Suna la fel și înainte.'],
  photoAsk: ['vlad', 'Andrei, ia telefonul și fă-ne o poză. Toți patru în cadru!'], photoFew: DO.photoFew, photoOk: DO.photoOk,
  knock: { sofa: ['gion', 'Canapeaua sună mai bine decât premierul.'], nord: ['gion', 'Nu în Nord! E împrumutat!'], bass: ['razvan-m', 'Ăla e amplificatorul meu.'], horn: ['razvan-r', 'Ușor, e trompeta pe el!'], orange: ['vlad', 'Mi-ai mutat butoanele.'], mic: ['razvan-r', 'Se aude în microfon, să știi.'] },
  knockDone: ['razvan-m', 'Bine, am înțeles. Știi să bați.'],
  start: ['gion', 'Andrei, la tobe! Se face joi.'], all: ['gion', 'Gata, suntem acordați. Aproape.'],
};
export const DL = {
  idle: [['razvan-r', 'Stai puțin, mă acordez.'], ['razvan-m', 'V-ați pregătit?'], ['vlad', 'Și eu mă acordez. Mai bate și tu în ceva.']],
  warm: ['razvan-m', 'Bun, sunt toate acolo. Hai.'], unlock: ['gion', 'Bagă și un fill, te rog.'],
  wrong: [['razvan-m', 'Unde-i unu?'], ['vlad', 'M-am pierdut. Sau tu.'], ['razvan-r', 'Eu cântam pe doi.'], ['gion', 'E poliritmie? Îmi place. Dar nu e bine.']],
  miss: [['vlad', 'Andrei, mai ești?'], ['razvan-m', 'Se aude doar basul. În sfârșit.'], ['gion', 'Ce liniște e fără tobe.']],
  sweet: [['gion', 'Așa da!'], ['vlad', 'Asta o punem pe Insta!'], ['razvan-r', 'Uuu. Mai fă-l o dată.']],
  hot: [['razvan-m', 'Câte tobe ai?'], ['vlad', 'Mai cânt și eu ceva sau…?'], ['gion', 'Eu l-am numărat. Aproape a ieșit.']],
  rude: [['razvan-m', 'Nu acum.'], ['razvan-r', 'Aici cântam eu.'], ['razvan-m', 'Pe disc nu e nimic aici.'], ['vlad', 'Era versul, Andrei.']],
  plain: [['razvan-m', 'Perfect. Ca un ceas.'], ['gion', 'Un fill mic? Din milă?']], one: [['razvan-r', 'Pe unu nu se bate la reggae!'], ['gion', 'Unu e liber. Lasă-l liber.']],
  halt: [['razvan-m', 'Stop. Stop. Stop.'], ['razvan-m', 'E solo de tobe acum?'], ['gion', 'Mie mi-a plăcut.'], ['vlad', 'Eu am început ca toboșar. Nu băteam atâta.'], ['razvan-r', 'De la capăt. Fill doar la final.']],
  live: L.live, liveYes: L.liveYes, liveYesM: L.liveYesM, liveNo: L.liveNo,
  loud: [['razvan-m', 'Andrei, nu-mi aud basul.'], ['razvan-m', 'Poți mai încet?']],
  prosop: [['razvan-m', 'Acum da. Aud și ce cânt.'], ['gion', 'Sună a disc din șaptezeci. Îmi place.']], tare: [['razvan-m', 'Atunci dau eu mai tare.'], ['razvan-r', 'Și așa a început totul.']],
  reggae: [['gion', 'Reggae? Hai!'], ['razvan-m', 'Nu. Nu. …Bine, dar o dată.']], ska: L.ska, B: [['razvan-m', 'În sfârșit. Un om serios.'], ['gion', '…ok.']],
  inGenre: L.inGenre, inB: [['razvan-m', 'Auzi? Ca pe vinil.'], ['gion', 'Pot să visez la un 9?']],
};
export const FANS_ANDREI = ['🔥🔥🔥', 'cine e la tobe??', 'cântați Viktoria', 'salut din Bacău', 'vecinii ce zic?', 'basistul e supărat?', 'mai tare tobele', 'când veniți la Cluj', 'clăparul caută ceva în agendă 😂', '❤️❤️', 'e ora 23, dormiți'];
export const END_ANDREI = {
  metronom: ['Metronom', 'Niciun fill. Răzvan M. te-a îmbrățișat din priviri.'], gust: ['Cu gust', 'Un fill la final de frază, unde era loc. Așa se ține o trupă.'],
  solo: ['Solo de tobe', 'Ceilalți patru au fost un acompaniament plăcut.'], jam: ['S-a făcut jam', 'Nu era plănuit. Niciodată nu e.'], rusty: ['Unde-i unu?', 'Încă se caută. Miercurea viitoare, tot la 23:00.'],
};
export const NOTES_ANDREI = ['cine a pierdut cheia de tobe?', 'data viitoare eu pot oricând', 'prosopul de pe premier e al cui?', 'dacă mai stați, stingeți voi lumina'];
VERDICT.gion = { hi: 'În sfârșit s-a întâmplat ceva.', mid: 'Merge. Data viitoare pe șapte optimi.', lo: 'Mi-am notat tot. N-am înțeles nimic.' };


/* ---------- Vlad, la chitară ---------- */
export const CHAT_VLAD = [
  { me: 'băieți, facem o repe săpt asta? 🔥', tap: 1 }, { me: 'filmăm și ceva', tap: 1 },
  { sys: 'Văzut de toți' }, { sys: 'O oră mai târziu', wait: 900 }, { sys: '2 zile mai târziu', wait: 900 },
  { who: 'gion', t: 'da, hai. când puteți?' },
  { who: 'andrei', t: 'eu pot oricând' },
  { me: 'superrr. sâmbătă?', tap: 1 },
  { who: 'andrei', t: 'dar nu în weekend', wait: 500 },
  { who: 'razvan-m', t: 'luni.' },
  { who: 'andrei', t: 'dar nu luni, nu marți, nu joi', wait: 700 },
  { who: 'razvan-r', t: '👍' }, { who: 'razvan-m', t: 'la ce ai dat like?' },
  { who: 'razvan-r', t: 'la „eu pot oricând”', wait: 500 }, { who: 'razvan-r', t: 'n-am citit mai jos' },
  { me: 'deci vineri!!', tap: 1 },
  { who: 'andrei', t: 'vineri nu pot că am sală', wait: 900 },
  { who: 'razvan-m', t: 'deci miercuri.', wait: 500 },
  { who: 'andrei', t: 'v-am zis. oricând' },
  { who: 'gion', t: 'ok, miercuri. la ce oră?' },
  { me: 'fac un poll', tap: 1 }, { poll: [['dimineața', 1], ['după-masa', 1], ['seara', 1], ['nu știu', 1]] },
  { who: 'razvan-m', t: 'n-am votat. opțiunile nu-s clare' },
  { who: 'andrei', t: 'Vlad, cauți tu un slot? eu pot oricând' }, { me: 'caut. voi v-ați pregătit?', tap: 1 }, { sys: 'Văzut de toți' },
];
export const TODO_VLAD = { verse: 'Adună patru versuri, câte unul de la fiecare', tel: 'Găsește-ți telefonul (sună pe undeva)', gig: 'Răspunde-i organizatorului' };
export const VERSE = {
  andrei: 'Tobele stau. Eu niciodată.', 'razvan-m': 'Basul se simte. Nu se explică.', 'razvan-r': 'Las corzile deschise, poate intră cineva.', gion: 'Aici era alt acord. Sau alt eu.',
};
export const DO_VLAD = { verseDone: ['razvan-r', 'Asta nu e o poezie. E un proces-verbal.'], telGot: 'E telefonul tău. Ai un mesaj.', telDone: ['razvan-m', 'În sfârșit. Suna în si bemol.'], gigDone: ['gion', 'Deci avem concert sau nu avem?'], start: ['andrei', 'Vlad, pune mâna pe chitară. Se face joi.'], all: ['razvan-r', 'Gata, Vlad. Hai la chitară.'] };
// conversația cu organizatorul: o = organizatorul, me = Vlad, pick = alegi tu
export const GIG = [
  { o: 'salut! aveți o dată liberă luna viitoare?' }, { pick: ['normal! suntem mereu liberi', 'stai să întreb trupa'] },
  { o: 'super. sâmbătă?' }, { me: 'sâmbătă nu poate toboșarul' }, { o: 'vineri?' }, { me: 'vineri are sală' },
  { o: 'și atunci când puteți?' }, { pick: ['miercuri, la 23:00', 'oricând, în afară de weekend'] },
  { o: 'noi facem concerte doar în weekend' }, { me: 'perfect, deci vorbim' }, { o: '👍' }, { me: 'la ce ai dat like?' },
];
export const VL = {
  idle: [['andrei', 'Eu sunt gata. De ieri.'], ['razvan-m', 'V-ați pregătit?'], ['gion', 'Vlad, cumva îți sună telefonul?']],
  warm: ['razvan-m', 'Merge. Acum fără pedale, dacă se poate.'], unlock: ['gion', 'Bagă și un solo mic la final.'],
  wrong: [['andrei', 'Eu sunt pe unu. Tu pe unde ești?'], ['razvan-m', 'Pe disc e altfel.'], ['razvan-r', 'Aproape. Dar pe altă coardă.'], ['gion', 'Asta era din altă piesă. Îmi place.']],
  miss: [['andrei', 'Vlad, mai ești?'], ['razvan-m', 'S-a oprit chitara.'], ['gion', 'Iar scrie un vers.']],
  film: [['razvan-m', 'Vlad. Chitara.'], ['andrei', 'Filmezi sau cânți?'], ['razvan-r', 'Țin eu și chitara ta, nicio problemă.']],
  sweet: [['gion', 'Așa da!'], ['andrei', 'Asta era frumoasă.'], ['razvan-r', 'Uuu. Ține minte ce-ai făcut.']],
  hot: [['razvan-m', 'S-a terminat?'], ['andrei', 'Eu mai am și alte planuri azi.'], ['gion', 'Câte note erau acolo? Le vreau.']],
  rude: [['razvan-r', 'Aici cântam eu.'], ['razvan-m', 'Nu acum.'], ['razvan-r', 'Era versul, Vlad.']],
  plain: [['razvan-m', 'Perfect. Exact atât.'], ['andrei', 'Un solo? Ceva? Mă plictisesc.']],
  halt: [['razvan-m', 'Stop. Stop. Stop.'], ['razvan-r', 'E solo de chitară peste vocea mea?'], ['andrei', 'Eu l-aș fi lăsat să termine.'], ['razvan-m', 'Nu termina niciodată.'], ['gion', 'De la capăt. Solo doar la final.']],
  onCam: { andrei: ['andrei', 'Stai, din profil ies mai bine.'], 'razvan-m': ['razvan-m', 'Eu nu apar.'], 'razvan-r': ['razvan-r', 'Se vede trompeta?'], gion: ['gion', 'Nu filma agenda!'] },
  pedals: [['razvan-m', 'Vlad, câte pedale ai acolo?'], ['razvan-m', 'Și câte se aud?']],
  toate: [['gion', 'Sună ca într-o catedrală. Lasă așa.'], ['razvan-m', 'Sună ca în baie.']], curat: [['razvan-m', 'Vezi? Se poate.'], ['andrei', 'L-ai făcut fericit. N-o să se vadă.']],
  reggae: L.reggae, ska: L.ska, B: L.B,
  inGenre: [['gion', 'De asta am venit!'], ['razvan-r', 'De ce n-am scos-o așa?'], ['razvan-m', 'Să nu ne audă cineva.']], inB: [['razvan-m', 'Auzi? Ca pe vinil.'], ['andrei', 'Pot să visez la un fill?']],
};
export const FILMING = { andrei: 'Andrei, în lumina lui', 'razvan-m': 'Răzvan M. (nu apare)', 'razvan-r': 'Răzvan R. și acustica', gion: 'Gion, la clape' };
export const FANS_VLAD = ['🔥🔥🔥', 'cine cântă la chitară??', 'cântați Viktoria', 'salut din Bacău', 'de ce nu apare basistul', 'arată pedalele', 'toboșarul are program la sală?', 'când veniți la Cluj', 'ține telefonul drept', '❤️❤️', 'e ora 23, dormiți'];
export const END_VLAD = {
  poet: ['Poet cu chitară', 'Patru versuri, patru corzi. Restul a fost tăcere, din păcate scurtă.'], influencer: ['În direct', 'Oamenii au văzut tot. Trupa a auzit cam jumătate.'], solist: ['Solo prelungit', 'Ceilalți au rămas pe refren și te-au așteptat.'],
  jam: ['S-a făcut jam', 'Nu era plănuit. Niciodată nu e.'], vinil: ['Ca pe vinil', 'Fiecare coardă la locul ei. Răzvan M. a zis „da”. O dată.'], rusty: ['Încă se acordează', 'Mai trebuie. Miercurea viitoare, tot la 23:00.'],
};
export const NOTES_VLAD = ['am un vers, vi-l zic mâine', 'cine are un clip în care Andrei nu face mușchi?', 'deci vineri nu, sâmbătă nu. am înțeles', 'postez mâine. sau poimâine'];

const COMUN = (me) => CHAT.slice(4, -3).map((m) => { const x = m.me ? { who: 'gion', t: m.me } : m; return x.who == me ? { me: x.t, tap: 1 } : x; });

/* ---------- Răzvan R., la voce și acustică ---------- */
export const CHAT_RR = [...CHAT.slice(0, 4), ...COMUN('razvan-r'), { who: 'gion', t: 'ce repetăm?' }, { who: 'andrei', t: 'v-ați pregătit?' }, { me: 'eu da. aduc și trompeta', tap: 1 }];
export const TODO_RR = { warm: 'Încălzește-ți vocea la microfon', capo: 'Găsește capodastrul și alege tasta', jam: 'Cântă ceva cu Gion cât ies ceilalți la țigară' };
export const DO_RR = {
  warm: [['andrei', 'S-a stricat ceva la boxe?'], ['vlad', 'Mai sus! Se cutremură paharele.']], warmDone: ['gion', 'E în alt ton decât piesa, dar e frumos.'],
  capoGot: 'Capodastrul! Pe ce tastă îl pui?', capo4: ['gion', 'Deci cânți La minor, dar nu e La minor. Super.'], capo2: ['gion', 'Stai. Tot ce am scris în agendă e acum greșit?'],
  jamAsk: ['gion', 'Hai repede, cât sunt ăștia afară. Pune un nouă, nu ne vede nimeni.'], jamDone: ['andrei', 'Am auzit prin ușă. De ce cu noi nu cântați așa?'], start: ['andrei', 'Răzvane, ești cald de o oră. Hai la chitară.'], all: ['vlad', 'Cald, acordat, cu capodastru. Hai!'],
};
export const RL = {
  idle: [['andrei', 'Eu sunt gata. Voi?'], ['vlad', 'Răzvane, mai ții nota aia mult?'], ['gion', 'Ce capodastru ai azi? Ca să știu ce să tai din agendă.']],
  warm: ['vlad', 'Sună bine. Și ești și încălzit.'], unlock: ['vlad', 'Ține notele până la capăt!'],
  wrong: [['andrei', 'Mâna dreaptă e în altă piesă.'], ['gion', 'Era jos sau era sus?'], ['razvan-m', 'Mai rar. Și la timp.']], miss: [['andrei', 'Răzvane, mai ești?'], ['vlad', 'S-a oprit acustica.']],
  mute: [['vlad', 'Răzvane, vocea!'], ['gion', 'Aici cântai. Pe agenda mea scrie.'], ['razvan-m', 'Lipsește vocea. Pe disc e.']], sweet: [['gion', 'Asta m-a prins.'], ['vlad', 'Uite, de-asta suntem trupă.'], ['andrei', 'Era să uit să bat.']],
  row: [['andrei', 'Era prea încet!'], ['razvan-m', 'Era prea repede.'], ['vlad', 'Era bine, dar n-am filmat!'], ['gion', 'Era în altă tonalitate. Sau eu eram.']],
  salut: [['andrei', '…Bine. Scuze.'], ['razvan-m', 'Respect.'], ['gion', 'Poți să faci asta la fiecare repetiție?']], voce: [['andrei', 'Uau. Asta a fost un Si?'], ['vlad', 'Pune-o în piesă!']],
  reggae: [['gion', 'Reggae? Hai!'], ['razvan-m', 'Nu. Nu. …Bine, dar o dată.']], ska: [['andrei', 'În sfârșit, trompeta!'], ['vlad', 'Și cine cântă? …Bine, vine de pe bandă.']], B: [['razvan-m', 'În sfârșit. Un om serios.'], ['gion', '…ok.']],
  inGenre: [['vlad', 'Asta trebuia filmată!'], ['gion', 'De asta am venit!']], inB: [['razvan-m', 'Auzi? Ca pe vinil.'], ['gion', 'Vocea asta merită un nouă. Dar mă abțin.']],
};
export const END_RR = {
  cald: ['Voce caldă', 'Ai ținut notele până la capăt. Paharele au rezistat.'], calm: ['Centura care contează', 'Un salut și s-a făcut liniște. Apoi muzică.'], trompeta: ['Trompeta a ieșit din cutie', 'Nu mai intră înapoi. Vecinii au aflat primii.'],
  jam: ['S-a făcut jam', 'Nu era plănuit. Niciodată nu e.'], soapta: ['Mai mult în gând', 'Vocea era încălzită. A rămas încălzită.'], rusty: ['Unde-i capodastrul?', 'Data viitoare îl legăm cu sfoară. Miercuri, tot la 23:00.'],
};
export const NOTES_RR = ['cine mi-a mutat capodastrul?', 'mi-mi-mi, mo-mo-mo. atât. noapte bună', 'trompeta a rămas la sală. să doarmă și ea', '👍'];

/* ---------- Răzvan M., la bas ---------- */
export const CHAT_RM = [...CHAT.slice(0, 4), ...COMUN('razvan-m'), { who: 'gion', t: 'ce repetăm?' }, { me: 'ce am zis data trecută. v-ați pregătit?', tap: 1 }, { sys: 'Văzut de toți' }];
export const TODO_RM = { fx: 'Cere câte un efect de la fiecare (tu n-ai pedale)', disc: 'Găsește discul, să le arăți cum e', amp: 'Pornește-ți amplificatorul' };
export const FX = {
  vlad: 'Îți dau un delay. Dar îl vreau înapoi, înapoi, înapoi.', gion: 'Îți fac eu wah din gură. Ua, ua. Gata.', andrei: 'Reverb? Du-te să cânți în duș.', 'razvan-r': 'Distorsiune am doar când sunt răcit.',
};
export const DO_RM = { fxDone: ['andrei', 'Deci rămâi fără efecte. Ca pe disc.'], discDone: ['gion', 'Asta e piesa noastră? Sună mai bine ca noi.'], ampDone: ['vlad', 'Se simte în podea. Îmi place.'], start: ['andrei', 'Răzvane, la bas. Se face joi.'], all: ['razvan-r', 'Gata, Răzvane. O cântăm cum zici tu.'] };
export const BL = {
  idle: [['andrei', 'Gata? Sau vă mai acordați până mâine?'], ['vlad', 'Azi mă gândeam să schimbăm puțin finalul.'], ['gion', 'Și eu. Și începutul.']],
  warm: ['andrei', 'Trei note. Exact cât trebuie.'], unlock: ['gion', 'O cântăm ca pe disc. Promit. Aproape.'],
  wrong: [['andrei', 'Tu? Pe lângă? Notez data.'], ['gion', 'A greșit Răzvan! Mă simt mai bine.'], ['vlad', 'Pe disc nu era așa.']], miss: [['vlad', 'S-a oprit podeaua.'], ['razvan-r', 'Răzvane, mai ești?']],
  fancy: [['andrei', 'A băgat o floare! Ați auzit?'], ['vlad', 'Asta era pe disc?'], ['gion', 'Tu ai voie și noi nu?']],
  lock: [['razvan-r', 'Stai. Asta sună ca pe disc.'], ['andrei', 'Nu respirați.']],
  caught: { andrei: ['andrei', 'Era un fill mic! Avea doar opt tobe.'], gion: ['gion', 'Era un treisprezece. Pe disc se subînțelege.'], vlad: ['vlad', 'Era dintr-o altă trupă. Dar una bună.'], 'razvan-r': ['razvan-r', 'Trompeta era deja în mână. Nu eu am început.'] },
  notMe: { andrei: ['andrei', 'De data asta chiar nu eu!'], gion: ['gion', 'Eu? Eu căutam pagina.'], vlad: ['vlad', 'Eu nici nu cântam, scriam.'], 'razvan-r': ['razvan-r', 'Eu eram cu capodastrul.'] },
  missed: { andrei: ['andrei', 'N-a zis nimic. Mai bag una?'], gion: ['gion', 'A trecut. Nu s-a prins.'], vlad: ['vlad', 'A mers! Îl păstrăm.'], 'razvan-r': ['razvan-r', 'Uuu, a rămas trompeta.'] },
  nobody: [['andrei', 'N-a făcut nimeni nimic! Încă.'], ['gion', 'Asta chiar era ca pe disc.']], again: [['andrei', 'De la capăt. Trei, patru.'], ['razvan-r', 'Bine. Ca pe disc.'], ['vlad', 'Hai, că acum o știm.']],
  piano: [['gion', 'Răzvane, știu ce vrei să zici.'], ['gion', 'Zi-o. Hai.']], synth: [['gion', 'Bine. Synth. Dar plâng un pic.'], ['andrei', 'Uite-l, zâmbește. Cred.']], pian: [['gion', 'Serios? Mersi. Îți scriu un bas frumos.'], ['vlad', 'Momentul ăsta trebuia filmat.']],
  B: [['razvan-r', 'Evident.'], ['andrei', 'Pot să visez la un fill?']], reggae: [['gion', 'A zis da?! Repede, până nu se răzgândește!'], ['andrei', 'Reggae! Cu el!']], ska: [['razvan-r', 'Ska! Iau trompeta!'], ['andrei', 'Ține-te bine.']],
  inGenre: [['gion', 'Dă din cap! L-am văzut!'], ['andrei', 'Basul ăsta nu e pe niciun disc.']],
};
export const END_RM = {
  vinil: ['Ca pe vinil', 'S-a așezat tot. Ai zâmbit. Nu are nimeni dovezi.'], ureche: ['Urechea trupei', 'Nimic nu trece de tine. Nici măcar o tobă mică.'], floare: ['A băgat o floare', 'Trei note în plus. Ceilalți vor povesti nepoților.'],
  jam: ['A fost și reggae', 'O dată. Și încă o dată. Rămâne între noi.'], blando: ['Azi ai fost blând', 'Au trecut toate pe lângă tine. Sau te-ai făcut că nu auzi.'], rusty: ['Discul e de vină', 'Se mai zgârie. Miercurea viitoare, tot la 23:00.'],
};
export const NOTES_RM = ['a fost bine.', 'ascultați discul până miercuri. atât', 'cine a cântat trompeta la măsura unșpe?', 'n-am pedale și nici nu-mi trebuie'];

/* ---------- intrarea în joc, pas cu pas ---------- */
export const WAY = {
  pick: 'Glisează. Atinge omul care ești azi.', pickWide: 'Alege omul care ești azi.', day: 'duminică', memo: [['Mementouri', 'Propune o repetiție. Au trecut două săptămâni.', '']], open: 'Trage mesajul în sus', type: 'Apasă pe orice tastă',
  block: 'Ia repetiția și plimb-o prin calendar.', blockTap: 'Ține degetul pe ea și trage-o peste o oră.', when: 'miercuri, 22:41', road: 'Pe drum', drop: 'Ce repetați azi? Pune discul pe platan.', listen: 'Mai asculți o dată, să nu zică Răzvan M. ceva.', listenM: 'Așa trebuie să sune. Exact așa.', skip: 'Atinge ecranul și ai ajuns.',
  seek: 'miercuri, ', hours: [['10:00', ['razvan-r', 'gion']], ['17:00', ['andrei', 'razvan-m']], ['21:00', ['razvan-m', 'razvan-r']]], late: '23:00', yes: 'pot', no: 'nu pot', swipe: 'Trage la dreapta dacă poți, la stânga dacă nu.', only: 'e singura oră la care pot toți', done: [['andrei', 'v-am zis. oricând'], ['vlad', 'superrr. 23:00 🔥']],
  push: 'Împinge ușa', sign: 'Se repetă', knock: ['Nu te aude nimeni. Împinge.', 'Tot nu. Împinge ușa.', 'Bine, hai.'],
};
