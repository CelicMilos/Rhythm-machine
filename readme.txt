RITAM MASINA - opis JavaScript koda
===================================

Ovaj fajl objasnjava funkcije i logiku iz tri komponente:
sekvencer.js, instrumenti.js i padSekcija.js.


0. KAKO SU FAJLOVI POVEZANI
---------------------------

Fajlovi se ucitavaju na kraju index.html, ovim redom:

    sekvencer.js     -> definise initSekvencer()
    instrumenti.js   -> definise initInstrumenti()
    padSekcija.js    -> definise initPadSekcija(drumKit)
    app.js           -> GLAVNI FAJL, mora biti poslednji

Komponente same nista ne pokrecu, samo definisu svoju init funkciju.
Sve se pokrece na kraju app.js:

    const drumKit = initSekvencer();
    initInstrumenti();
    initPadSekcija(drumKit);

Sve sto komponenta napravi (promenljive, funkcije) zivi unutar njene
init funkcije, pa se imena iz razlicitih fajlova ne sudaraju.

app.js sadrzi stvari koje koriste vise komponenti:

  NOTE_FREQUENCIES   frekvencije 12 nota (C4 do B4, u Hz). Za druge
                     oktave frekvencija se mnozi sa 2^oktava
                     (oktava -1 = pola frekvencije, +1 = duplo).
  getAudioCtx()      vraca jedan zajednicki Web Audio AudioContext.
                     Pravi ga tek pri prvom pozivu, jer browser dozvoljava
                     zvuk tek posle akcije korisnika (klik, taster).
  setupKnob(knob, slider)
                     pretvara div u rotirajuci tockic. Prava vrednost se
                     cuva u skrivenom <input type="range">, a tockic ga
                     samo pomera. Tockic se okrece prevlacenjem misa
                     (gore/desno = vise, 200 piksela = ceo opseg),
                     tockicem misa i strelicama na tastaturi. Posle svake
                     promene salje "input" i "change" dogadjaj sliderima,
                     pa ostatak koda radi kao da je slider pomeren rukom.

Zasto obicni <script> tagovi, a ne import/export: ES moduli ne rade kad
se index.html otvori direktno iz foldera (file://), bez servera.


1. sekvencer.js - STEP SEKVENCER (bubnjevi + bas traka)
-------------------------------------------------------

initSekvencer() pravi sekvencer i vraca objekat drumKit, koji koristi
i pad sekcija.

1.1 Klasa Drumkit

Sekvencer ima 7 traka bubnjeva (kick, openhat, snare, hihat, clap,
crash, cowbell) i bas traku. Svaka traka ima 8 koraka (padova).
Svaki pad ima klasu b0 ... b7 koja kaze na kom je koraku.
Ukljucen pad ima klasu "active".

Svaki bubanj ima svoj <audio> element u index.html. Polje audioByTrack
povezuje broj trake (data-track na mute dugmetu) sa tim elementom.

  activePad()      klik na pad: ukljucuje/iskljucuje ga ("active").

  repeat()         jedan korak sekvencera:
                     - korak = index % 8 (posle 7 opet ide 0)
                     - uzima sve elemente sa klasom b<korak>, iz svih traka
                     - svakom pokrece animaciju playTrack (pad "skoci")
                     - ako je pad aktivan, pusta zvuk te trake od pocetka
                       (currentTime = 0); za bas poziva playBassStep()
                     - povecava index

  start()          PLAY/STOP. Ako ne svira, pokrece setInterval koji
                   poziva repeat(). Razmak izmedju koraka je
                   (60 / bpm) * 1000 ms, dakle jedan korak = jedan otkucaj.
                   Ako vec svira, zaustavlja interval.

  updateBtn()      menja tekst dugmeta PLAY <-> STOP.

  changeSound(e)   kad se promeni select na traci, menja src odgovarajuceg
                   <audio> elementa (prepoznaje traku po imenu selecta).

  mute(e)          mute dugme: jacina trake postaje 0, ili se vraca na
                   trenutnu jacinu sekvencera.

  setSeqVolume(v)  postavlja jacinu sekvencera (0 do 1) svim trakama
                   koje nisu mute-ovane.

  changeTempo(e)   dok se tempo slajder pomera: menja bpm i ispisuje broj.
  updateTempo()    kad se slajder pusti: restartuje interval sa novim
                   tempom (setInterval ne moze da promeni razmak u hodu).

  reset()          zaustavlja sve, vraca tempo na 150, index na 0,
                   gasi sve padove (i akcente na basu) i zaustavlja zvukove.
                   Gasi i REC.

Record mod (snimanje sa padova u sekvencer):

  toggleRecording()  dugme REC. Ukljucuje/iskljucuje snimanje. Ako
                     sekvencer ne svira, REC ga sam pokrece.
                     STOP i RESET uvek gase REC.

  recordHit(track)   poziva je pad sekcija pri svakom udarcu. Ako je REC
                     ukljucen i sekvencer svira, ukljucuje pad na traci
                     track ("kick", "snare"...) u NAJBLIZEM koraku:
                       - lastStepTime pamti kad je odsviran poslednji korak
                       - ako je od tada proslo manje od pola koraka,
                         udarac ide u taj (upravo odsviran) korak
                       - inace ide u sledeci korak
                     Snimaju se samo trake iz RECORDABLE_TRACKS (7 traka
                     bubnjeva). Tom, Perc i banke B i C nemaju traku u
                     sekvenceru, pa se samo cuju, ne snimaju se.

  skipOnce           kad udarac ode u SLEDECI korak, taj zvuk se vec cuo
                     sa pada. Zato pad dobija data-skip-once, i repeat()
                     ga taj jedan put preskoci, da se ne bi cuo dvaput.

Posle klase se kace dogadjaji na padove, PLAY, RESET, selecte, mute
dugmad i tempo slajder. Volume tockic sekvencera (0-100, pocetno 50)
deli vrednost sa 100 i zove setSeqVolume().

1.2 Bas traka

Bas nema snimke, zvuk se pravi u kodu (Web Audio sintisajzer).
Stanje basa je u promenljivama: bassWaveform (oblik talasa iz selecta),
bassMuted, bassCutoff, bassDecayMs i bassOctave (iz tockica).

  Dupli klik na bas pad    ukljucuje akcenat (klasa "accent"), pad postaje
                           ruzicast i svira jace i svetlije.
  showBassTooltip(pad)     pri prvom prelasku misem preko bas pada,
                           3 sekunde prikazuje "Double click for higher
                           tone". Prikazuje se samo jednom.

  playBassNote(note, accent)
      Lanac zvuka:  oscilator -> lowpass filter -> gain -> zvucnici
        - frekvencija = NOTE_FREQUENCIES[nota] * 2^oktava
          (oktava je od -4 do 0, pocetno -2, sto daje C2 ~ 65 Hz)
        - filter propusta samo frekvencije ispod Cutoff vrednosti
        - gain: za 10 ms raste do vrha, pa za Decay ms pada skoro na nulu
        - akcenat: jacina x1.4, cutoff x1.6 (najvise 8000 Hz)
        - jacina prati Volume tockic sekvencera

  playBassStep(padEl)
      Poziva je repeat(). Iz data-note ("C2") uklanja broj i dobija
      notu ("C"), pa zove playBassNote. Broj u natpisu se ne koristi,
      stvarnu oktavu odredjuje Oktava tockic.


2. instrumenti.js - KLAVIJATURA
-------------------------------

initInstrumenti() pravi klavijaturu: 10 belih i 7 crnih dirki
(C do E u sledecoj oktavi).

2.1 Sviranje

Tastatura racunara:
    bele dirke:  a s d f g h j k l ;
    crne dirke:  w e t y u o p
Dirke se sviraju i klikom misa.

Izbor instrumenta (select):
    Piano      -> snimci iz foldera notes (12 fajlova, jedna oktava)
    Synth      -> sine talas
    Chiptune   -> square talas
    Lead       -> sawtooth talas
    Pad        -> triangle talas
    Saxophone  -> poseban talas napravljen od harmonika

  playNote(key)
      Oznaci dirku kao pritisnutu, pa:
        - za Piano pusta <audio> snimak te note (id = ime note)
        - za ostale zove playSynthNote()
      Kad zvuk zavrsi, dirka se vraca u normalno stanje.
      Napomena: za Piano dirke u gornjoj oktavi sviraju iste snimke kao
      donje, jer postoji samo jedna oktava snimaka.

  playSynthNote(note, waveform, octave)
      Isti princip kao bas:  oscilator -> lowpass filter -> gain
        - oktava = oktava dirke (0 ili 1) + Oktava tockic (-2 do +2)
        - jacina = 0.3 * Volume
        - trajanje = 0.6 s * Decay% / 100
        - 20 ms raste, pa postepeno utihne

  getSaxWave()
      Pravi PeriodicWave: zvuk sastavljen od osnovnog tona i harmonika
      razlicite jacine (niz amps), sto daje boju slicnu saksofonu.
      Pravi se jednom i cuva u saxWave.

2.2 Volume, Cutoff, Decay, Oktava

  Volume tockic    menja jacinu svih piano snimaka (i synth zvuka).
  Oktava tockic    radi samo za synth zvukove. Kad je izabran Piano,
                   tockic je zatamnjen (updatePianoOctaveKnob).

  Cutoff i Decay za Piano snimke:
    getPianoChain(noteAudio)
        Svaki <audio> snimak se jednom provuce kroz Web Audio:
        snimak -> lowpass filter -> gain -> zvucnici.
        Lanci se cuvaju u pianoChains, jer browser dozvoljava da se
        jedan <audio> element poveze sa Web Audio samo jednom.
    applyPianoEffects(noteAudio)
        Pre svakog sviranja postavlja Cutoff na filter i jacinu na gain.
        Ako je Decay ispod 100%, zvuk se utisa pre kraja snimka.
        Decay iznad 100% nema efekta, snimak ne moze da traje duze.

  VAZNO: kad je stranica otvorena direktno iz foldera (file://), browser
  ne dozvoljava Web Audio obradu lokalnih snimaka (canProcessPiano = false).
  Tada Piano svira bez Cutoff/Decay efekata. Sa Live Server-om rade.


3. padSekcija.js - PAD KONTROLER (3x3, banke A/B/C)
---------------------------------------------------

initPadSekcija(drumKit) pravi 9 padova za sviranje uzivo, kao na
MIDI pad kontroleru.

3.1 Zvukovi i banke

  padSounds    mapa: ime zvuka -> <audio> element.
               Kljucevi kick, snare, hihat... pokazuju na iste <audio>
               elemente kao trake sekvencera, pa banka A uvek svira zvuk
               koji je izabran u sekvenceru. tom i perc imaju svoje
               <audio> elemente.

  PAD_BANKS    tri banke po 9 padova. Svaki pad ima:
                 name   - natpis na padu
                 sound  - kljuc iz padSounds (banka A) ili putanja do
                          fajla (banke B i C)
                 color  - boja pada kao "R, G, B"
               Redosled padova u nizu je isti kao u mrezi:
                 7 8 9
                 4 5 6
                 1 2 3

               A = Drums (zvukovi iz sekvencera + Tom, Perc)
               B = Perc  (ride, shakeri, tambo, tribal, tomovi)
               C = FX    (laser, chirpy, weirdo, metal, nasty...)

  Na pocetku se za svaki fajl iz banaka B i C pravi new Audio(...)
  i dodaje u padSounds, da se zvuk ucita unapred i prvi udarac ne kasni.

  applyBank(bankKey)
      Za svaki od 9 padova upisuje data-sound, boju (--pad-color) i
      natpis iz izabrane banke, i oznacava aktivno dugme A/B/C.
      Na pocetku se poziva applyBank("A").

3.2 Sviranje

  hitPad(pad, velocity)
      - pravi kopiju zvuka (cloneNode), da isti pad moze da se udari
        vise puta zaredom bez prekidanja prethodnog udarca
      - jacina = velocity * jacina sekvencera
      - pad zasvetli (CSS promenljiva --hit = velocity) i malo se
        smanji (klasa "hit")
      - ispisuje velocity kao MIDI vrednost (0-127)
      - zove drumKit.recordHit(), pa se u Record modu udarac upisuje
        u sekvencer (vidi sekvencer.js, Record mod)

  releasePad(pad)    gasi svetlo pada kad se pusti mis ili taster.

  velocityFromPointer(pad, e)
      Velocity zavisi od toga koliko je klik blizu centra pada:
        centar = 1.0 (najjace), ugao = 0.3 (najslabije)
      Racuna se rastojanje od centra (0 do 1) i:
        velocity = 1 - rastojanje * 0.7

  Mis i touch:  pointerdown svira pad, pointerup/pointercancel ga gasi.
                setPointerCapture obezbedjuje da se pad ugasi i ako se
                mis pusti van njega. Pointer dogadjaji rade i za prst
                na touch ekranu, i za vise prstiju odjednom.

  Tastatura:    tasteri 1-9 (gornji red ili numericka tastatura) sviraju
                pad sa istim data-key. Velocity je fiksna 0.8 (= 102).
                Tasteri se ignorisu dok je fokus u input ili select polju.

  pressPad(pad, velocity)
      Pritisak na pad (mis, prst ili taster): zove hitPad, i ako je
      Note Repeat ukljucen, pokrece ponavljanje.
  releasePad(pad)
      Pustanje pada: zaustavlja ponavljanje i gasi svetlo.

  Napomena: mute dugmad sekvencera ne utisavaju padove, padovi su za
  sviranje uzivo.

3.3 Note Repeat

Dok je Note Repeat ukljucen, pad koji drzis se ponavlja u tempu
sekvencera. Jedan korak sekvencera je 1/4 nota, pa:
    1/4   = 1 udarac po koraku
    1/8   = 2 udarca po koraku (pocetno)
    1/16  = 4 udarca po koraku

  repeatIntervalMs()   razmak izmedju ponavljanja:
                       (60 / bpm) * 1000 / repeatsPerStep

  scheduleRepeat(pad, velocity)
      Zakazuje sledece ponavljanje (setTimeout), a ono zakazuje sledece,
      sve dok se pad ne pusti. Svi udarci imaju istu velocity kao prvi.
      Dok sekvencer svira, ponavljanja se poravnavaju sa njegovim
      koracima (preko drumKit.lastStepTime), pa se slazu sa ritmom.
      Ako bi sledece ponavljanje palo za manje od pola razmaka, pomera
      se za ceo razmak, da dva udarca ne padnu skoro zajedno.

  repeatTimers        mapa pad -> tajmer, da se zna koji pad se ponavlja
                      i da se ponavljanje moze zaustaviti.
  stopRepeat(pad), stopAllRepeats()
                      zaustavljaju ponavljanje. Sve se zaustavlja i kad se
                      Note Repeat iskljuci, i kad prozor izgubi fokus
                      (tada keyup nikad ne stigne, pa bi pad svirao zauvek).

  Uz REC, svako ponavljanje se upisuje u sekvencer, pa drzanjem
  hihat pada brzo popunis celu traku.


4. KAKO DODATI NESTO NOVO
-------------------------

Nova banka padova (npr. D):
  1. U index.html dodaj dugme:
       <button class="bank-btn" data-bank="D" title="...">D</button>
  2. U padSekcija.js u PAD_BANKS dodaj D: [ ...9 padova... ]
     sa putanjama do fajlova iz foldera zvukovi.

Zamena zvuka na padu:
  U PAD_BANKS promeni "sound" (i po zelji "name" i "color").

Nova opcija u selectu trake:
  U index.html dodaj <option value="./zvukovi/ime.wav">Ime</option>
  u select te trake. Kod nije potrebno menjati.
