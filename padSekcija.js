//*************     PAD SEKCIJA (3x3, banke A/B/C)     ************

function initPadSekcija(drumKit) {
  const padSounds = {
    kick: drumKit.kickAudio,
    openhat: drumKit.openhatAudio,
    snare: drumKit.snareAudio,
    hihat: drumKit.hihatAudio,
    clap: drumKit.clapAudio,
    crash: drumKit.crashAudio,
    cowbell: drumKit.cowbellAudio,
    tom: document.querySelector(".tom-sound"),
    perc: document.querySelector(".perc-sound"),
  };
  const drumPads = document.querySelectorAll(".drum-pad");
  const padVelocityText = document.querySelector(".pad-velocity-nbr");
  const bankBtns = document.querySelectorAll(".bank-btn");
  const KEYBOARD_VELOCITY = 0.8;

  // Banke padova, redosled je isti kao u mrezi: 7 8 9 / 4 5 6 / 1 2 3.
  // Banka A koristi zvukove izabrane u sekvenceru, B i C koriste fajlove direktno.
  const PAD_BANKS = {
    A: [
      { name: "Crash", sound: "crash", color: "103, 224, 224" },
      { name: "Openhat", sound: "openhat", color: "253, 251, 123" },
      { name: "Cowbell", sound: "cowbell", color: "230, 122, 209" },
      { name: "Hihat", sound: "hihat", color: "238, 123, 123" },
      { name: "Clap", sound: "clap", color: "255, 176, 96" },
      { name: "Perc", sound: "perc", color: "255, 220, 160" },
      { name: "Kick", sound: "kick", color: "170, 229, 147" },
      { name: "Snare", sound: "snare", color: "94, 94, 223" },
      { name: "Tom", sound: "tom", color: "186, 143, 255" },
    ],
    B: [
      { name: "Ride", sound: "./zvukovi/ride-acoustic01.wav", color: "232, 200, 120" },
      { name: "Ride 2", sound: "./zvukovi/ride-acoustic02.wav", color: "232, 200, 120" },
      { name: "Tambo", sound: "./zvukovi/perc-tambo.wav", color: "240, 160, 90" },
      { name: "Shaker", sound: "./zvukovi/shaker-analog.wav", color: "200, 225, 140" },
      { name: "Shuffle", sound: "./zvukovi/shaker-shuffle.wav", color: "200, 225, 140" },
      { name: "Tribal", sound: "./zvukovi/perc-tribal.wav", color: "240, 160, 90" },
      { name: "Tom 808", sound: "./zvukovi/tom-808.wav", color: "205, 140, 110" },
      { name: "Tom Analog", sound: "./zvukovi/tom-analog.wav", color: "205, 140, 110" },
      { name: "Rototom", sound: "./zvukovi/tom-rototom.wav", color: "205, 140, 110" },
    ],
    C: [
      { name: "Laser", sound: "./zvukovi/perc-laser.wav", color: "80, 255, 200" },
      { name: "Chirpy", sound: "./zvukovi/perc-chirpy.wav", color: "255, 90, 200" },
      { name: "Weirdo", sound: "./zvukovi/perc-weirdo.wav", color: "160, 120, 255" },
      { name: "Metal", sound: "./zvukovi/perc-metal.wav", color: "120, 200, 255" },
      { name: "Nasty", sound: "./zvukovi/perc-nasty.wav", color: "255, 90, 90" },
      { name: "Reso Hat", sound: "./zvukovi/hihat-reso.wav", color: "255, 230, 80" },
      { name: "Kick Tron", sound: "./zvukovi/kick-tron.wav", color: "80, 255, 200" },
      { name: "Zapper", sound: "./zvukovi/kick-zapper.wav", color: "255, 90, 200" },
      { name: "Chiptune", sound: "./zvukovi/tom-chiptune.wav", color: "160, 120, 255" },
    ],
  };

  // zvukovi iz banaka B i C se ucitavaju unapred, da prvi udarac ne kasni
  Object.values(PAD_BANKS)
    .flat()
    .forEach(({ sound }) => {
      if (!padSounds[sound]) {
        const audio = new Audio(sound);
        audio.preload = "auto";
        padSounds[sound] = audio;
      }
    });

  function applyBank(bankKey) {
    PAD_BANKS[bankKey].forEach((entry, i) => {
      const pad = drumPads[i];
      pad.dataset.sound = entry.sound;
      pad.style.setProperty("--pad-color", entry.color);
      pad.querySelector(".drum-pad-ime").innerText = entry.name;
    });
    bankBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.bank === bankKey);
    });
  }

  bankBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyBank(btn.dataset.bank));
  });
  applyBank("A");

  function hitPad(pad, velocity) {
    const source = padSounds[pad.dataset.sound];
    // kopija zvuka, da isti pad moze da se udari vise puta zaredom bez prekidanja
    const hit = source.cloneNode();
    hit.volume = Math.min(1, velocity * drumKit.seqVolume);
    hit.play();

    // u Record modu udarac se upisuje i u sekvencer
    drumKit.recordHit(pad.dataset.sound);

    pad.style.setProperty("--hit", velocity.toFixed(2));
    pad.classList.add("hit");
    padVelocityText.innerText = Math.round(velocity * 127);
  }

  // ---- Note Repeat ----
  // Dok se pad drzi, ponavlja se u tempu sekvencera.
  // Jedan korak sekvencera = 1/4 nota, pa je 1/8 dva udarca po koraku, 1/16 cetiri.

  const noteRepeatBtn = document.querySelector(".nr-btn");
  const noteRepeatRateBtns = document.querySelectorAll(".nr-rate");
  let noteRepeatOn = false;
  let repeatsPerStep = 2; // 1/8
  const repeatTimers = new Map(); // pad -> setTimeout id

  function repeatIntervalMs() {
    return ((60 / drumKit.bpm) * 1000) / repeatsPerStep;
  }

  function scheduleRepeat(pad, velocity) {
    const sub = repeatIntervalMs();
    let delay = sub;
    // dok sekvencer svira, ponavljanja se poravnavaju sa njegovim koracima
    if (drumKit.isPlaying && drumKit.lastStepTime !== null) {
      const sinceStep = performance.now() - drumKit.lastStepTime;
      delay = Math.ceil(sinceStep / sub) * sub - sinceStep;
      // tajmeri malo kasne, pa bez ovoga dva udarca mogu da padnu skoro zajedno
      if (delay < sub * 0.5) delay += sub;
    }
    const timer = setTimeout(() => {
      hitPad(pad, velocity);
      // kratak blesak pri svakom ponavljanju
      setTimeout(() => {
        if (repeatTimers.has(pad)) pad.style.setProperty("--hit", (velocity * 0.35).toFixed(2));
      }, 70);
      scheduleRepeat(pad, velocity);
    }, delay);
    repeatTimers.set(pad, timer);
  }

  function stopRepeat(pad) {
    clearTimeout(repeatTimers.get(pad));
    repeatTimers.delete(pad);
  }

  function stopAllRepeats() {
    [...repeatTimers.keys()].forEach(stopRepeat);
  }

  noteRepeatBtn.addEventListener("click", () => {
    noteRepeatOn = !noteRepeatOn;
    noteRepeatBtn.classList.toggle("active", noteRepeatOn);
    if (!noteRepeatOn) stopAllRepeats();
  });

  noteRepeatRateBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      repeatsPerStep = Number(btn.dataset.div);
      noteRepeatRateBtns.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  // ako prozor izgubi fokus dok se drzi taster, keyup nikad ne stigne
  window.addEventListener("blur", () => {
    stopAllRepeats();
    drumPads.forEach(releasePad);
  });

  function pressPad(pad, velocity) {
    hitPad(pad, velocity);
    if (noteRepeatOn && !repeatTimers.has(pad)) scheduleRepeat(pad, velocity);
  }

  function releasePad(pad) {
    stopRepeat(pad);
    pad.classList.remove("hit");
    pad.style.setProperty("--hit", 0);
  }

  // velocity zavisi od toga koliko blizu centra je kliknuto (centar = najjace)
  function velocityFromPointer(pad, e) {
    const rect = pad.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const distance = Math.min(1, Math.hypot(dx, dy) / Math.SQRT2);
    return 1 - distance * 0.7;
  }

  drumPads.forEach((pad) => {
    pad.addEventListener("pointerdown", (e) => {
      pad.setPointerCapture(e.pointerId);
      pressPad(pad, velocityFromPointer(pad, e));
    });
    pad.addEventListener("pointerup", () => releasePad(pad));
    pad.addEventListener("pointercancel", () => releasePad(pad));
  });

  function padForKey(key) {
    return document.querySelector(`.drum-pad[data-key="${key}"]`);
  }

  document.addEventListener("keydown", (e) => {
    if (e.repeat || e.target.matches("input, select")) return;
    const pad = padForKey(e.key);
    if (pad) pressPad(pad, KEYBOARD_VELOCITY);
  });

  document.addEventListener("keyup", (e) => {
    const pad = padForKey(e.key);
    if (pad) releasePad(pad);
  });
}
