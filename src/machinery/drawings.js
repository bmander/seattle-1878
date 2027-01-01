import { psi } from "../engines/engines.js";
import { drawing } from "./workshop.js";
// What is painted, printed or engraved on the engines and cars.
const { PI, cos, sin, min } = Math;

const serif = "Georgia, 'Times New Roman', serif";
export function lettering(words, wide, high, { ink = "#d8a742", ground = null, size = 0.74, shade = null, round = false, bow = 0, plain = false, caps = false } = {}) {
  return drawing(wide, high, (c) => {
    if (ground) {
      c.fillStyle = ground;
      if (round) {
        c.beginPath();
        c.arc(wide / 2, high / 2, high / 2 - 1, 0, 2 * PI);
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = high * 0.012;
        c.beginPath();
        c.arc(wide / 2, high / 2, high * 0.46, 0, 2 * PI);
        c.stroke();
      } else c.fillRect(0, 0, wide, high);
    }
    if (bow) {
      // One line in an arch whose ends hang down to the foot of the picture. bow is the
      // height of the letters as a share of that of the picture.
      const tall = high * bow, half = wide * 0.47 - tall * 0.3, drop = high * 0.94 - tall * 1.15, r = (half * half + drop * drop) / (2 * drop), end = Math.asin(half / r);
      c.font = `bold ${tall * 1.35}px ${serif}`;
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.fillStyle = ink;
      const sizes = [...words].map((letter) => c.measureText(letter).width), all = sizes.reduce((p, q) => p + q), squeeze = (2 * end * r) / all;
      let run = 0;
      [...words].forEach((letter, i) => {
        const a = ((run + sizes[i] / 2) / all) * 2 * end - end;
        run += sizes[i];
        c.save();
        c.translate(wide / 2 + r * Math.sin(a), tall * 1.1 + r - r * Math.cos(a));
        c.rotate(a);
        c.scale(squeeze, 1);
        c.fillText(letter, 0, 0);
        c.restore();
      });
      return;
    }
    const rows = words.split("|");
    c.fillStyle = ink;
    c.textAlign = "center";
    c.textBaseline = "middle";
    rows.forEach((row, i) => {
      // plain is a leaning block letter without feet.
      c.font = `${caps ? "small-caps " : ""}${plain ? "italic " : ""}bold ${(high * size) / rows.length}px ${plain ? "Arial, Helvetica, sans-serif" : serif}`;
      const y = (high * (i + 0.54)) / rows.length;
      if (shade) {
        // The painter's shadow, down and to the left.
        c.fillStyle = shade;
        for (let k = high * 0.06; k > 0; k -= 1) c.fillText(row, wide / 2 - k, y + k, wide * 0.9);
        c.fillStyle = ink;
      }
      c.fillText(row, wide / 2, y, wide * (round ? 0.78 : 0.9));
    });
  });
}
// The dial of the steam gauge, in pounds, with a mark where the valve lifts.
const SWEEP = 1.5 * PI, FULL = 200;
// Radians clockwise from upright.
export const needle = (kPa) => (min(FULL, kPa / psi) / FULL - 0.5) * SWEEP;
export const dial = (lifts) => drawing(256, 256, (c) => {
  c.translate(128, 128);
  c.fillStyle = "#efe6cf";
  c.beginPath();
  c.arc(0, 0, 127, 0, 2 * PI);
  c.fill();
  c.strokeStyle = c.fillStyle = "#221d18";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let p = 0; p <= FULL; p += 5) {
    const a = PI * 0.75 + (p / FULL) * SWEEP, big = p % 20 === 0;
    c.lineWidth = big ? 4 : 1.6;
    c.beginPath();
    c.moveTo(cos(a) * 118, sin(a) * 118);
    c.lineTo(cos(a) * (big ? 100 : 108), sin(a) * (big ? 100 : 108));
    c.stroke();
    if (p % 40 === 0) {
      c.font = `bold 23px ${serif}`;
      c.fillText(p, cos(a) * 80, sin(a) * 80);
    }
  }
  const a = PI * 0.75 + (lifts / FULL) * SWEEP;
  c.strokeStyle = "#a3201a";
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, 113, a, PI * 2.25);
  c.stroke();
  c.fillStyle = "#4a4138";
  c.font = `13px ${serif}`;
  c.fillText("STEAM", 0, 36);
  c.fillText("LBS. PER SQ. INCH", 0, 53);
});
export const cover = (title, color) => drawing(192, 264, (c) => {
  c.fillStyle = color;
  c.fillRect(0, 0, 192, 264);
  c.strokeStyle = c.fillStyle = "#e3c37b";
  c.lineWidth = 3;
  c.strokeRect(10, 10, 172, 244);
  c.lineWidth = 1;
  c.strokeRect(15, 15, 162, 234);
  c.textAlign = "center";
  const line = (text, y, size, font = "bold") => {
    c.font = `${font} ${size}px ${serif}`;
    c.fillText(text, 96, y, 150);
  };
  line("RULES", 62, 32);
  line("for the running of", 90, 15, "italic");
  line("LOCOMOTIVE", 117, 20);
  line(title.toUpperCase(), 150, 24);
  line("———", 178, 16);
  line("KEEP THIS BOOK", 206, 13);
  line("IN THE CAB", 223, 13);
});
