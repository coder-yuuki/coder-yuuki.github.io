// Work on the small RGBA crops only. Group nearby shades in OKLab so that
// highlights and shadows on a single object can vote for the same color.
const linear = Array.from({ length: 256 }, (_, i) => {
  const v = i / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});

function shades(pixels) {
  const bins = new Map();
  let total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const w = pixels[i + 3] / 255;
    if (!w) continue;
    const r = linear[pixels[i]], g = linear[pixels[i + 1]], b = linear[pixels[i + 2]];
    const l = Math.cbrt(.41222147*r + .53633254*g + .05144599*b);
    const m = Math.cbrt(.21190350*r + .68069955*g + .10739696*b);
    const s = Math.cbrt(.08830246*r + .28171884*g + .62997870*b);
    const L = .21045426*l + .79361779*m - .00407205*s;
    const A = 1.97799850*l - 2.42859221*m + .45059371*s;
    const B = .02590404*l + .78277177*m - .80867577*s;
    const key = Math.round(L * 18) * 1024 + Math.round(A * 28) * 32 + Math.round(B * 28);
    let bin = bins.get(key);
    if (!bin) {
      bin = { L:0, A:0, B:0, r:0, g:0, b:0, w:0 };
      bins.set(key, bin);
    }
    bin.L += w*L; bin.A += w*A; bin.B += w*B;
    bin.r += w*pixels[i]; bin.g += w*pixels[i+1]; bin.b += w*pixels[i+2];
    bin.w += w;
    total += w;
  }
  if (!total) return [{ rgb:[255,255,255], L:1, A:0, B:0, area:1, chroma:0, score:1 }];
  const groups = [...bins.values()].sort((x, y) => y.w - x.w);
  for (const p of groups) {
    p.L /= p.w; p.A /= p.w; p.B /= p.w;
  }

  // Limit the number of peaks to probe, even on grainy photos. Average only
  // within the local peak, never across two distant colors in the picture.
  return groups.slice(0, 96).map(seed => {
    let L=0, A=0, B=0, r=0, g=0, b=0, w=0;
    for (const p of groups) {
      const d2 = ((p.L-seed.L)/.13)**2 + ((p.A-seed.A)/.08)**2 + ((p.B-seed.B)/.08)**2;
      if (d2 >= 1) continue;
      const k = (1-d2)**2;
      w += p.w*k;
      L += p.L*p.w*k; A += p.A*p.w*k; B += p.B*p.w*k;
      r += p.r*k; g += p.g*k; b += p.b*k;
    }
    L /= w; A /= w; B /= w;
    const area = w/total;
    const chroma = Math.min(1, Math.hypot(A, B)/.15);
    const tone = .65 + .35 * Math.max(0, Math.min(1, L/.24, (1-L)/.11));
    const score = area**.45 * (.35 + .9*Math.sqrt(chroma)) * tone;
    return { rgb:[r/w, g/w, b/w], L, A, B, area, chroma, score };
  }).sort((a, b) => b.score - a.score);
}

function distance(a, b) {
  return Math.sqrt((a.L-b.L)**2 + 2*((a.A-b.A)**2 + (a.B-b.B)**2));
}

// Pick the four stops together. A photo with several strong alternatives can
// yield its first choice to one that's almost entirely that color.
function photoColors(palettes) {
  const options = palettes.map(colors => {
    const chosen = [];
    for (const c of colors) {
      if (chosen.length === 7 || c.score < colors[0].score*.42) break;
      if (chosen.every(x => distance(c, x) > .07)) chosen.push(c);
    }
    return chosen;
  });
  let bestScore = -Infinity, best;
  const current = [];
  function choose(score) {
    if (score <= bestScore) return;
    if (current.length === options.length) {
      best = current.slice();
      bestScore = score;
      return;
    }
    const choices = options[current.length];
    for (const c of choices) {
      let next = score + Math.log(c.score/choices[0].score);
      for (const x of current) next -= .82 * Math.max(0, 1 - distance(c, x)/.22);
      current.push(c);
      choose(next);
      current.pop();
    }
  }
  choose(0);
  return best;
}

function centerColor(palettes, chosen) {
  let best, bestScore = -1;
  for (const colors of palettes) {
    for (const c of colors) {
      const gap = Math.min(...chosen.map(x => distance(x, c)));
      if (gap < .055 || c.area < .008) continue;
      const light = .15 + .85*Math.min(1, c.L/.87)**2;
      const score = c.area**.25 * light * (.52 + Math.sqrt(c.chroma)) * Math.min(1, gap/.21);
      if (score > bestScore) {
        best = c;
        bestScore = score;
      }
    }
  }
  if (best) return best.rgb;
  // With only four flat tones there isn't a fifth peak. Tint one of the
  // selected colors rather than inventing an unrelated hue.
  const source = chosen.reduce((a, b) => b.chroma + b.L*.25 > a.chroma + a.L*.25 ? b : a);
  const target = source.L > .93 ? 170 : 255;
  return source.rgb.map(v => v*.53 + target*.47);
}

const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

/** Four cropped sRGB RGBA arrays in photo order -> four colors plus center. */
export function extractColors(samples) {
  if (samples.length !== 4) throw new RangeError('Four RGBA samples are required.');
  const palettes = samples.map(shades);
  const chosen = photoColors(palettes);
  return [...chosen.map(c => hex(c.rgb)), hex(centerColor(palettes, chosen))];
}
