//*************     INSTRUMENTI (klavijatura)     ************

function initInstrumenti() {
  const WHITE_KEYS = ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";"];
  const BLACK_KEYS = ["w", "e", "t", "y", "u", "o", "p"];

  const keys = document.querySelectorAll(".key");
  const whiteKeys = document.querySelectorAll(".key.white");
  const blackKeys = document.querySelectorAll(".key.black");
  const instrumentSelect = document.getElementById("instrument-select");

  let saxWave = null;

  function getSaxWave() {
    if (!saxWave) {
      const amps = [0, 1, 0.55, 0.65, 0.3, 0.4, 0.2, 0.25, 0.12, 0.15, 0.08, 0.1];
      const real = new Float32Array(amps.length);
      const imag = new Float32Array(amps);
      saxWave = getAudioCtx().createPeriodicWave(real, imag);
    }
    return saxWave;
  }

  keys.forEach((key) => {
    key.addEventListener("click", () => playNote(key));
  });

  document.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const key = e.key;
    const whiteKeyIndex = WHITE_KEYS.indexOf(key);
    const blackKeyIndex = BLACK_KEYS.indexOf(key);

    if (whiteKeyIndex > -1) playNote(whiteKeys[whiteKeyIndex]);
    if (blackKeyIndex > -1) playNote(blackKeys[blackKeyIndex]);
  });

  function playNote(key) {
    key.classList.add("active");
    if (instrumentSelect.value === "piano") {
      const noteAudio = document.getElementById(key.dataset.note);
      applyPianoEffects(noteAudio);
      noteAudio.currentTime = 0;
      noteAudio.play();
      noteAudio.addEventListener("ended", () => {
        key.classList.remove("active");
      });
    } else {
      const octave = parseInt(key.dataset.octave || "0", 10);
      const oscillator = playSynthNote(
        key.dataset.note,
        instrumentSelect.value,
        octave,
      );
      oscillator.addEventListener("ended", () => {
        key.classList.remove("active");
      });
    }
  }

  function playSynthNote(note, waveform, octave = 0) {
    const audioCtx = getAudioCtx();
    const now = audioCtx.currentTime;
    const peakGain = 0.3 * (volumeSlider.value / 100);
    const decaySec = SYNTH_DECAY_SEC * (Number(pianoDecaySlider.value) / 100);
    const totalOctave = octave + Number(pianoOctaveSlider.value);

    const oscillator = audioCtx.createOscillator();
    if (waveform === "saxophone") {
      oscillator.setPeriodicWave(getSaxWave());
    } else {
      oscillator.type = waveform;
    }
    oscillator.frequency.value = NOTE_FREQUENCIES[note] * Math.pow(2, totalOctave);

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = Number(pianoCutoffSlider.value);

    const gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(peakGain, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start(now);
    oscillator.stop(now + decaySec);

    return oscillator;
  }

  const noteAudios = document.querySelectorAll(".lower-section audio");
  const volumeSlider = document.querySelector(".volume-slider");
  const volumeText = document.querySelector(".volume-nbr");
  const DEFAULT_VOLUME = 50;

  volumeSlider.value = DEFAULT_VOLUME;
  volumeText.innerText = DEFAULT_VOLUME;
  noteAudios.forEach((audio) => {
    audio.volume = DEFAULT_VOLUME / 100;
  });

  volumeSlider.addEventListener("input", (e) => {
    noteAudios.forEach((audio) => {
      audio.volume = e.target.value / 100;
    });
    volumeText.innerText = e.target.value;
  });

  setupKnob(document.getElementById("volume-knob"), volumeSlider);

  //*************     KLAVIJATURA EFEKTI (CUTOFF / DECAY / OKTAVA)     ************

  const pianoCutoffSlider = document.querySelector(".piano-cutoff-slider");
  const pianoDecaySlider = document.querySelector(".piano-decay-slider");
  const pianoOctaveSlider = document.querySelector(".piano-octave-slider");
  const pianoOctaveCol = document.querySelector(".piano-octave-col");
  const SYNTH_DECAY_SEC = 0.6;
  // Web Audio ne moze da obradi lokalne snimke kad je stranica otvorena direktno (file://)
  const canProcessPiano = location.protocol !== "file:";
  const pianoChains = {};

  function getPianoChain(noteAudio) {
    const audioCtx = getAudioCtx();
    if (!pianoChains[noteAudio.id]) {
      const source = audioCtx.createMediaElementSource(noteAudio);
      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      const gainNode = audioCtx.createGain();
      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      pianoChains[noteAudio.id] = { filter, gainNode };
    }
    return pianoChains[noteAudio.id];
  }

  function applyPianoEffects(noteAudio) {
    if (!canProcessPiano) return;
    const audioCtx = getAudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const { filter, gainNode } = getPianoChain(noteAudio);
    const now = audioCtx.currentTime;
    const decayPercent = Number(pianoDecaySlider.value);

    // jacinu sada odredjuje gainNode, da se ne bi dva puta stisavalo
    noteAudio.volume = 1;
    filter.frequency.value = Number(pianoCutoffSlider.value);
    gainNode.gain.cancelScheduledValues(now);
    gainNode.gain.setValueAtTime(volumeSlider.value / 100, now);
    // snimak ne moze da traje duze nego sto jeste, pa decay iznad 100% nema efekta
    if (decayPercent < 100 && noteAudio.duration) {
      gainNode.gain.exponentialRampToValueAtTime(
        0.0001,
        now + noteAudio.duration * (decayPercent / 100),
      );
    }
  }

  function updatePianoOctaveKnob() {
    pianoOctaveCol.classList.toggle("disabled", instrumentSelect.value === "piano");
  }

  instrumentSelect.addEventListener("change", updatePianoOctaveKnob);
  updatePianoOctaveKnob();

  setupKnob(document.getElementById("piano-cutoff-knob"), pianoCutoffSlider);
  setupKnob(document.getElementById("piano-decay-knob"), pianoDecaySlider);
  setupKnob(document.getElementById("piano-octave-knob"), pianoOctaveSlider);
}
