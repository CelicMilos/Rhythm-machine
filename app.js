//*************     GLAVNI FAJL     ************
// Zajednicke stvari koje koriste sve komponente, i pokretanje komponenti.
// Komponente su u: sekvencer.js, instrumenti.js, padSekcija.js

const NOTE_FREQUENCIES = {
  C: 261.63,
  Db: 277.18,
  D: 293.66,
  Eb: 311.13,
  E: 329.63,
  F: 349.23,
  Gb: 369.99,
  G: 392.0,
  Ab: 415.3,
  A: 440.0,
  Bb: 466.16,
  B: 493.88,
};

// jedan zajednicki AudioContext za ceo program, pravi se tek kad zatreba
let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

//*************     ROTIRAJUCI TOCKIC (KNOB)     ************

const KNOB_MIN_ANGLE = -135;
const KNOB_MAX_ANGLE = 135;
const KNOB_DRAG_PIXELS_FOR_FULL_RANGE = 200;

function setupKnob(knob, slider) {
  const min = Number(slider.min);
  const max = Number(slider.max);
  const range = max - min;
  const valuePerPixel = range / KNOB_DRAG_PIXELS_FOR_FULL_RANGE;
  const step = Math.max(1, Math.round(range / 50));

  function valueToAngle(value) {
    return KNOB_MIN_ANGLE + ((value - min) / range) * (KNOB_MAX_ANGLE - KNOB_MIN_ANGLE);
  }

  function setKnobValue(value) {
    value = Math.min(max, Math.max(min, Math.round(value)));
    if (Number(slider.value) === value) return;
    slider.value = value;
    knob.style.transform = `rotate(${valueToAngle(value)}deg)`;
    knob.setAttribute("aria-valuenow", value);
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    slider.dispatchEvent(new Event("change", { bubbles: true }));
  }

  knob.style.transform = `rotate(${valueToAngle(slider.value)}deg)`;
  knob.setAttribute("aria-valuenow", slider.value);

  let knobDragging = false;
  let knobStartX = 0;
  let knobStartY = 0;
  let knobStartValue = 0;

  knob.addEventListener("pointerdown", (e) => {
    knobDragging = true;
    knobStartX = e.clientX;
    knobStartY = e.clientY;
    knobStartValue = Number(slider.value);
    knob.setPointerCapture(e.pointerId);
  });

  knob.addEventListener("pointermove", (e) => {
    if (!knobDragging) return;
    const deltaValue = (knobStartY - e.clientY + (e.clientX - knobStartX)) * valuePerPixel;
    setKnobValue(knobStartValue + deltaValue);
  });

  knob.addEventListener("pointerup", () => {
    knobDragging = false;
  });
  knob.addEventListener("pointercancel", () => {
    knobDragging = false;
  });

  knob.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const direction = e.deltaY > 0 ? -1 : 1;
      setKnobValue(Number(slider.value) + direction * step);
    },
    { passive: false },
  );

  knob.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      e.preventDefault();
      setKnobValue(Number(slider.value) + step);
    } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      e.preventDefault();
      setKnobValue(Number(slider.value) - step);
    }
  });
}

//*************     POKRETANJE     ************

const drumKit = initSekvencer();
initInstrumenti();
initPadSekcija(drumKit);
