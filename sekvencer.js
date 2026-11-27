//*************     SEKVENCER (bubnjevi + bas traka)     ************

function initSekvencer() {
  // trake bubnjeva u koje pad sekcija moze da snima (Record mod)
  const RECORDABLE_TRACKS = ["kick", "openhat", "snare", "hihat", "clap", "crash", "cowbell"];

  class Drumkit {
    constructor() {
      this.pads = document.querySelectorAll(".pad");
      this.currenKick = "./zvukovi/kick-classic.wav";
      this.currenSnare = "./zvukovi/snare-electro.wav";
      this.currenHihat = "./zvukovi/hihat-electro.wav";
      this.currenOpenhat = "./zvukovi/openhat-808.wav";
      this.kickAudio = document.querySelector(".kick-sound");
      this.snareAudio = document.querySelector(".snare-sound");
      this.hihatAudio = document.querySelector(".hihat-sound");
      this.openhatAudio = document.querySelector(".openhat-sound");
      this.clapAudio = document.querySelector(".clap-sound");
      this.crashAudio = document.querySelector(".crash-sound");
      this.cowbellAudio = document.querySelector(".cowbell-sound");
      this.playBtn = document.querySelector(".play");
      this.index = 0;
      this.bpm = 150;
      this.defaultBpm = 150;
      this.isplaying = null;
      this.selects = document.querySelectorAll("select");
      this.muteBtns = document.querySelectorAll(".mute");
      this.tempoSlider = document.querySelector(".tempo-slider");
      this.resetBtn = document.querySelector(".reset");
      this.recBtn = document.querySelector(".rec");
      this.isRecording = false;
      this.lastStepTime = null; // kada je odsviran poslednji korak (za Record)
      this.seqVolume = 1;
      this.audioByTrack = {
        0: this.kickAudio,
        1: this.openhatAudio,
        2: this.snareAudio,
        3: this.hihatAudio,
        4: this.clapAudio,
        5: this.crashAudio,
        6: this.cowbellAudio,
      };
    }
    activePad() {
      this.classList.toggle("active");
    }

    repeat() {
      let step = this.index % 8;
      this.lastStepTime = performance.now();
      const activeBars = document.querySelectorAll(`.b${step}`);
      //ponavljanje padova
      activeBars.forEach((bar) => {
        bar.style.animation = `playTrack 0.2s alternate ease-in-out 2`;
        // korak je upravo snimljen malo pre vremena i vec se cuo sa pada,
        // pa se ovaj put preskace da ne bi zvucao dva puta
        if (bar.dataset.skipOnce) {
          delete bar.dataset.skipOnce;
          return;
        }
        //dodavanje zvuka
        if (bar.classList.contains("active")) {
          if (bar.classList.contains("kick-pad")) {
            this.kickAudio.currentTime = 0;
            this.kickAudio.play();
          }
          if (bar.classList.contains("openhat-pad")) {
            this.openhatAudio.currentTime = 0;
            this.openhatAudio.play();
          }
          if (bar.classList.contains("snare-pad")) {
            this.snareAudio.currentTime = 0;
            this.snareAudio.play();
          }
          if (bar.classList.contains("hihat-pad")) {
            this.hihatAudio.currentTime = 0;
            this.hihatAudio.play();
          }
          if (bar.classList.contains("clap-pad")) {
            this.clapAudio.currentTime = 0;
            this.clapAudio.play();
          }
          if (bar.classList.contains("crash-pad")) {
            this.crashAudio.currentTime = 0;
            this.crashAudio.play();
          }
          if (bar.classList.contains("cowbell-pad")) {
            this.cowbellAudio.currentTime = 0;
            this.cowbellAudio.play();
          }
          if (bar.classList.contains("bass-pad")) {
            playBassStep(bar);
          }
        }
      });
      this.index++;
    }
    start() {
      const interval = (60 / this.bpm) * 1000;
      if (!this.isPlaying) {
        this.isPlaying = setInterval(() => {
          this.repeat();
        }, interval);
      } else {
        clearInterval(this.isPlaying);
        this.isPlaying = null;
        this.lastStepTime = null;
        this.setRecording(false);
      }
    }
    setRecording(on) {
      this.isRecording = on;
      this.recBtn.classList.toggle("active", on);
    }
    toggleRecording() {
      if (this.isRecording) {
        this.setRecording(false);
        return;
      }
      this.setRecording(true);
      // snimanje ima smisla samo dok sekvencer svira, pa ga REC sam pokrece
      if (!this.isPlaying) {
        this.updateBtn();
        this.start();
      }
    }
    // Upisuje udarac sa pada u najblizi korak sekvencera (kvantizacija).
    // track je ime trake: "kick", "snare"... Zvukovi bez trake se ne snimaju.
    recordHit(track) {
      if (!this.isRecording || !this.isPlaying) return;
      if (!RECORDABLE_TRACKS.includes(track)) return;

      const interval = (60 / this.bpm) * 1000;
      const nextStep = this.index % 8;
      const sinceLastStep =
        this.lastStepTime === null ? Infinity : performance.now() - this.lastStepTime;

      let step = nextStep;
      let early = true;
      if (sinceLastStep < interval / 2) {
        // udarac je blize koraku koji je upravo odsviran
        step = (nextStep + 7) % 8;
        early = false;
      }

      const pad = document.querySelector(`.${track}-pad.b${step}`);
      pad.classList.add("active");
      if (early) pad.dataset.skipOnce = "1";
    }
    updateBtn() {
      if (!this.isPlaying) {
        this.playBtn.innerText = "STOP";
        this.playBtn.classList.add("active");
      } else {
        this.playBtn.innerText = "PLAY";
        this.playBtn.classList.remove("active");
      }
    }
    changeSound(e) {
      const selectionName = e.target.name;
      const selectionValue = e.target.value;
      switch (selectionName) {
        case "kick-select":
          this.kickAudio.src = selectionValue;
          break;
        case "openhat-select":
          this.openhatAudio.src = selectionValue;
          break;
        case "snare-select":
          this.snareAudio.src = selectionValue;
          break;
        case "hihat-select":
          this.hihatAudio.src = selectionValue;
          break;
        case "clap-select":
          this.clapAudio.src = selectionValue;
          break;
        case "crash-select":
          this.crashAudio.src = selectionValue;
          break;
        case "cowbell-select":
          this.cowbellAudio.src = selectionValue;
          break;
      }
    }
    mute(e) {
      const muteIndex = e.target.getAttribute("data-track");
      e.target.classList.toggle("active");
      const audio = this.audioByTrack[muteIndex];
      audio.volume = e.target.classList.contains("active") ? 0 : this.seqVolume;
    }
    setSeqVolume(volume) {
      this.seqVolume = volume;
      this.muteBtns.forEach((btn) => {
        if (!btn.classList.contains("active")) {
          const track = btn.getAttribute("data-track");
          this.audioByTrack[track].volume = volume;
        }
      });
    }
    changeTempo(e) {
      const tempoText = document.querySelector(".tempo-nbr");
      this.bpm = e.target.value;
      tempoText.innerText = e.target.value;
    }
    updateTempo() {
      clearInterval(this.isPlaying);
      this.isPlaying = null;
      const playBtn = document.querySelector(".play");
      if (this.playBtn.classList.contains("active")) {
        this.start();
      }
    }
    reset() {
      // 1. Zaustavi loop
      clearInterval(this.isPlaying);
      this.isPlaying = null;
      this.lastStepTime = null;
      this.setRecording(false);

      //Reset tempo

      this.bpm = this.defaultBpm;
      this.tempoSlider.value = this.defaultBpm;
      document.querySelector(".tempo-nbr").innerText = this.defaultBpm;

      // 2. Reset indeks
      this.index = 0;

      // 3. Ukloni sve active padove i animacije
      this.pads.forEach((pad) => {
        pad.classList.remove("active", "accent");
        delete pad.dataset.skipOnce;
        pad.style.animation = "none";
      });

      // 4. Vrati PLAY dugme u stanje početka
      this.playBtn.classList.remove("active");
      this.playBtn.innerText = "PLAY";

      // 5. Zaustavi sve zvuke
      this.kickAudio.pause();
      this.kickAudio.currentTime = 0;
      this.openhatAudio.pause();
      this.openhatAudio.currentTime = 0;
      this.snareAudio.pause();
      this.snareAudio.currentTime = 0;
      this.hihatAudio.pause();
      this.hihatAudio.currentTime = 0;
      this.clapAudio.pause();
      this.clapAudio.currentTime = 0;
      this.crashAudio.pause();
      this.crashAudio.currentTime = 0;
      this.cowbellAudio.pause();
      this.cowbellAudio.currentTime = 0;
    }
  }
  const drumKit = new Drumkit();
  drumKit.tempoSlider.value = drumKit.defaultBpm;
  document.querySelector(".tempo-nbr").innerText = drumKit.defaultBpm;
  drumKit.pads.forEach((pad) => {
    pad.addEventListener("click", drumKit.activePad);
    pad.addEventListener("animationend", function () {
      this.style.animation = "";
    });
  });
  drumKit.playBtn.addEventListener("click", () => {
    drumKit.updateBtn();
    drumKit.start();
  });

  drumKit.selects.forEach((select) => {
    select.addEventListener("change", function (e) {
      drumKit.changeSound(e);
    });
  });
  drumKit.muteBtns.forEach((btn) => {
    btn.addEventListener("click", function (e) {
      drumKit.mute(e);
    });
  });

  drumKit.tempoSlider.addEventListener("input", function (e) {
    drumKit.changeTempo(e);
  });

  drumKit.tempoSlider.addEventListener("change", function (e) {
    drumKit.updateTempo(e);
  });

  drumKit.resetBtn.addEventListener("click", () => {
    drumKit.reset();
  });

  drumKit.recBtn.addEventListener("click", () => {
    drumKit.toggleRecording();
  });

  const sekvencerVolumeSlider = document.querySelector(".sekvencer-volume-slider");
  const sekvencerVolumeText = document.querySelector(".sekvencer-volume-nbr");
  const DEFAULT_SEQ_VOLUME = 50;

  sekvencerVolumeSlider.value = DEFAULT_SEQ_VOLUME;
  sekvencerVolumeText.innerText = DEFAULT_SEQ_VOLUME;
  drumKit.setSeqVolume(DEFAULT_SEQ_VOLUME / 100);

  sekvencerVolumeSlider.addEventListener("input", (e) => {
    drumKit.setSeqVolume(e.target.value / 100);
    sekvencerVolumeText.innerText = e.target.value;
  });

  setupKnob(document.getElementById("sekvencer-volume-knob"), sekvencerVolumeSlider);

  //*************     BAS SEKVENCER     ************

  const bassSelect = document.getElementById("bass-select");
  const bassMuteBtn = document.querySelector(".bass-mute");
  const bassCutoffSlider = document.querySelector(".bass-cutoff-slider");
  const bassDecaySlider = document.querySelector(".bass-decay-slider");
  const bassOctaveSlider = document.querySelector(".bass-octave-slider");

  let bassWaveform = bassSelect.value;
  let bassMuted = false;
  let bassCutoff = Number(bassCutoffSlider.value);
  let bassDecayMs = Number(bassDecaySlider.value);
  let bassOctave = Number(bassOctaveSlider.value);

  bassSelect.addEventListener("change", (e) => {
    bassWaveform = e.target.value;
  });

  const bassTooltip = document.querySelector(".bass-tooltip");
  const BASS_TOOLTIP_DURATION = 3000;
  let bassTooltipShown = false;

  function showBassTooltip(pad) {
    if (bassTooltipShown) return;
    bassTooltipShown = true;
    const rect = pad.getBoundingClientRect();
    bassTooltip.style.left = `${rect.left + rect.width / 2}px`;
    bassTooltip.style.top = `${rect.top}px`;
    bassTooltip.classList.add("visible");
    setTimeout(() => {
      bassTooltip.classList.remove("visible");
    }, BASS_TOOLTIP_DURATION);
  }

  document.querySelectorAll(".bass-pad").forEach((pad) => {
    pad.addEventListener("dblclick", () => {
      pad.classList.toggle("accent");
      pad.classList.add("active");
    });
    pad.addEventListener("mouseenter", () => showBassTooltip(pad));
  });

  bassMuteBtn.addEventListener("click", () => {
    bassMuted = !bassMuted;
    bassMuteBtn.classList.toggle("active", bassMuted);
  });

  bassCutoffSlider.addEventListener("input", (e) => {
    bassCutoff = Number(e.target.value);
  });
  bassDecaySlider.addEventListener("input", (e) => {
    bassDecayMs = Number(e.target.value);
  });
  bassOctaveSlider.addEventListener("input", (e) => {
    bassOctave = Number(e.target.value);
  });

  function playBassNote(note, accent = false) {
    const audioCtx = getAudioCtx();
    const now = audioCtx.currentTime;
    const decaySec = bassDecayMs / 1000;
    const peakGain = 0.5 * drumKit.seqVolume * (accent ? 1.4 : 1);
    const cutoffFreq = Math.min(8000, bassCutoff * (accent ? 1.6 : 1));

    const oscillator = audioCtx.createOscillator();
    oscillator.type = bassWaveform;
    oscillator.frequency.value = NOTE_FREQUENCIES[note] * Math.pow(2, bassOctave);

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoffFreq;

    const gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(peakGain, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start(now);
    oscillator.stop(now + decaySec + 0.05);
  }

  function playBassStep(padEl) {
    if (bassMuted) return;
    const noteLabel = padEl.dataset.note;
    if (!noteLabel) return;
    const note = noteLabel.replace(/\d+$/, "");
    if (!NOTE_FREQUENCIES[note]) return;
    playBassNote(note, padEl.classList.contains("accent"));
  }

  setupKnob(document.getElementById("bass-cutoff-knob"), bassCutoffSlider);
  setupKnob(document.getElementById("bass-decay-knob"), bassDecaySlider);
  setupKnob(document.getElementById("bass-octave-knob"), bassOctaveSlider);

  return drumKit;
}
