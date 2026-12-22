// Side-profile drawings of every aircraft in one flat, consistent style ("oblique profile": side view,
// with the wings and tailplane drawn as seen from slightly to the side so their real shape shows).
// The wing, tail and engine layout comes from the same shape table the site's 3D models use (../model.js).
//   node profiles.js            -> writes ../thumbs/<id>.svg for every aircraft
//   node profiles.js 0 12 40    -> only these ids
// Local units: fuselage length 1, x from tail (0) to nose (1), y down, centre line y = 0.
'use strict';
const fs = require('fs'), path = require('path');
global.window = global; require('../data.js');
const A = window.RAW;
const SH = (() => { const t = fs.readFileSync(path.join(__dirname, '..', 'model.js'), 'utf8'); const m = t.match(/const SH = (\{[\s\S]*?\n\});/); return Function('return ' + m[1])() })();
const W = 360, H = 220, K = .14; // K: how much of the span shows (oblique factor)
const D = Math.PI / 180;

/* ---------- colour helpers ---------- */
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => toHex(hx(a).map((v, i) => v + (hx(b)[i] - v) * t));
const lt = (c, t) => mix(c, '#ffffff', t), dk = (c, t) => mix(c, '#0f1b33', t);
const f = n => +(+n).toFixed(4);
const P = pts => 'M' + pts.map(p => f(p[0]) + ',' + f(p[1])).join(' L') + ' Z';

/* ---------- paint schemes (generic, no airline or air-force markings) ---------- */
const MAKER = { Boeing: '#1E4FA0', Airbus: '#0B6FB0', Embraer: '#0E7A55', Bombardier: '#C2410C', ATR: '#1B75BB', 'De Havilland': '#D97706',
  COMAC: '#C62828', Sukhoi: '#1E5AA8', Irkut: '#1E5AA8', Tupolev: '#B91C1C', Gulfstream: '#8A6D3B', Cessna: '#1F3A93', Learjet: '#374151',
  Pilatus: '#C8102E', Douglas: '#B45309', McDonnell: '#B91C1C', Lockheed: '#9F1239', Boom: '#1D4ED8', JetZero: '#0891B2', Aerospatiale: '#1E3A8A', BAC: '#1E3A8A' };
const MIL = { USA: '#9AA4AE', Russia: '#A9BACA', USSR: '#A9BACA', China: '#8E989F', India: '#A2ACB5', France: '#A0A8AF', UK: '#8F99A1', Sweden: '#9AA3AB',
  Turkey: '#9AA4AE', Japan: '#86A0B8', 'South Korea': '#9AA4AE', Pakistan: '#9AA3AB', Israel: '#B9A98C', Germany: '#8F99A1' };
const civil = a => /Airliner|Regional|Business|General/.test(a.cat);
const first = s => (s || '').split(/[ /-]/)[0];
function scheme(a) {
  const s = { body: '#F7F8FA', belly: '#DCE1E7', accent: MAKER[a.maker] || MAKER[first(a.maker)] || '#1E4FA0', glass: '#1B3550', eng: '#C9CFD7', stripe: true, fin: null };
  if (civil(a)) return s;
  const base = MIL[a.country] || MIL[first(a.country)] || '#9AA4AE';
  Object.assign(s, { body: base, belly: lt(base, .3), accent: dk(base, .2), eng: dk(base, .1), stripe: false, glass: '#2A3F52' });
  if (/Bomber/.test(a.cat)) Object.assign(s, { body: '#727A83', belly: '#8A929B', accent: '#5E666F', eng: '#666E77' });
  if (/Transport|Tanker|AEW/.test(a.cat)) Object.assign(s, { body: '#A6AFB8', belly: '#BCC4CC', accent: '#8F98A1', eng: '#959DA6' });
  if (/Trainer/.test(a.cat)) Object.assign(s, { body: '#F5F6F8', belly: '#E3E7EC', accent: '#C8102E', eng: '#BCC3CB', stripe: true, fin: '#C8102E' });
  if (/Drone/.test(a.cat)) Object.assign(s, { body: '#CBD1D7', belly: '#DCE1E6', accent: '#9AA3AC', eng: '#B3BAC2' });
  if (/Experimental/.test(a.cat)) Object.assign(s, { body: '#F5F6F8', belly: '#DFE4EA', accent: '#1D4ED8', stripe: true, fin: '#1D4ED8' });
  return s;
}

/* ---------- per-aircraft touches ---------- */
const OV = {
  'Boeing 747-400': { hump: .3 }, 'Boeing 747-8': { hump: .34 }, 'Airbus A380-800': { deck2: 1, hr: 1.45 }, 'Boeing 707': { hr: .85 },
  'B-1B Lancer': { canopy: 0, nose: 'point', eng: 'belly', win: 0, hr: 1.1 }, 'Tu-160 Blackjack': { canopy: 0, nose: 'point', eng: 'belly', win: 0, hr: 1.1 },
  'Tu-22M3 Backfire': { canopy: 0, nose: 'point', eng: 'int', win: 0, hr: 1.1 }, 'GlobalEye': { beam: 1 },
  'Boeing 777-300ER': { hr: .85 }, 'Boeing 777-9 (777X)': { hr: .82 }, 'Boeing 757-200': { hr: .82 }, 'Airbus A321XLR': { hr: .82 }, 
  'Boeing 787-9 Dreamliner': { hr: .9 }, 'Airbus A350-1000': { hr: .9 },
  'McDonnell Douglas MD-11': { tailEng: 1, eng: 'wing', tail: 'conv', eng3: 0 }, 'KC-46 Pegasus': { boom: 1, win: 0 }, 'E-7 Wedgetail': { dome: 0, beam: 1 },
  'Airbus Beluga XL': { beluga: 1, win: 0, body: '#F5F6F8', belly: '#DCE1E7', eng: '#C9CFD7', fin: '#0B6FB0' }, 'Lockheed Constellation': { tail: 'triple', curve: 1 }, 'Douglas DC-3': { nose: 'round' },
  'B-17 Flying Fortress': { glassNose: 1 }, 'Tu-95 Bear': { contra: 1, glassNose: 1 }, 'KJ-500': { disk: 1 }, 'Il-76': { glassNose: 1 }, 'H-6K': { glassNose: 1, win: 0 },
  'A-50 Mainstay': { glassNose: 1, wy: .85, tail: 'T', r: .07, nose: 'round' }, 'Cessna 172 Skyhawk': { strut: 1 },
  'SR-71 Blackbird': { body: '#22262B', belly: '#2B3035', accent: '#1A1D21', eng: '#2A2E33', glass: '#41576b' },
  'U-2 Dragon Lady': { nose: 'point', hr: .7, body: '#2B3036', belly: '#353B42', accent: '#22272C', eng: '#30363C', glass: '#4a6378' },
  'F-117 Nighthawk': { body: '#3A3F45', belly: '#41474E', accent: '#30353A', eng: '#3A3F45' }, 'B-2 Spirit': { body: '#4A5058', belly: '#4A5058' }, 'B-21 Raider': { body: '#5A616A' },
  'F-22 Raptor': { body: '#8F979E' }, 'Su-57 Felon': { body: '#A3B6C6' }, 'J-20 Mighty Dragon': { body: '#7F8991' }, 'F-15EX Eagle II': { body: '#8C979F' }, 'F-14 Tomcat': { body: '#AAB3BB' },
  'F-4 Phantom II': { body: '#8D9A86' }, 'A-10C Thunderbolt II': { body: '#7F8A86' }, 'Su-25 Frogfoot': { body: '#8D9A80', belly: '#A9B4C2' },
  'P-51 Mustang': { body: '#C9CED3', belly: '#D9DDE1', accent: '#1E4FA0', glass: '#2b4a66' }, 'Spitfire': { body: '#7C8160', belly: '#BCC0B5', accent: '#5F5A44' },
  'Bf 109': { body: '#8E978C', belly: '#B5C1C9', accent: '#6E776C' }, 'A6M Zero': { body: '#CCCBB6', belly: '#DAD9C8', accent: '#2A2A2A' }, 'Me 262': { body: '#8E978C', belly: '#B5C1C9' },
  'F-86 Sabre': { body: '#C9CED3', intake: 1 }, 'MiG-15': { body: '#C4CAD0', intake: 1 }, 'F-104 Starfighter': { body: '#C4CAD0' }, 'MiG-21 Fishbed': { body: '#C4CAD0', intake: 1 }, 'Kfir C2': { body: '#B9A98C', belly: '#C9D3DA' },
  'Mirage III': { body: '#B9AA8A', belly: '#C9D3DA' }, 'Tu-160 Blackjack': { body: '#EEF0F2', belly: '#DDE1E5', accent: '#B9C0C8', eng: '#C3C9CF' },
  'AH-64E Apache': { body: '#6C7462', attack: 1 }, 'Mi-24 Hind': { body: '#7E8A73', belly: '#A9B4C2', attack: 1 }, 'Ka-52 Alligator': { body: '#4F5A55', attack: 1, coax: 1 }, 'UH-60 Black Hawk': { body: '#4B5348' },
  'Concorde': { accent: '#1E3A8A' }, 'Tupolev Tu-144': { canard: 1 }, 'X-59 QueSST': { body: '#F5F6F8' }, 'Bayraktar TB2': { ventral: 1 }, 'RQ-4 Global Hawk': { gh: 1, eng: 'rearTop', hr: 1.2 }, 'MQ-9 Reaper': { ventral: 1 },
  'Harrier GR.3': { harrier: 1 }, 'AV-8B Harrier II': { harrier: 1 }, 'Avro Vulcan': { body: '#B8C0C8' }, 'Pilatus PC-12': { tail: 'T', wy: -.6 }
};

/* ---------- build the spec for one aircraft ---------- */
function spec(a) {
  const ov = OV[a.name] || {}, shape = {};
  for (const k in ov) if (!/^#/.test(String(ov[k]))) shape[k] = ov[k];   // colours stay out of the shape settings
  const c = Object.assign({}, SH[a.shape] || SH.al, shape);
  c.hump = ov.hump || 0;                                          // model.js uses hump as on/off; here it is a length
  c.straight = (c.sw || 0) < 5 && (a.span || 0) / a.len > 1.5;     // long straight wings show more span
  const L = a.len, s = Math.min(.9, (a.span || L) / 2 / L);
  const prop1 = c.eng === 'nose' || (c.eng === 'auto' && a.eng <= 1);
  c.kind = c.heli ? 'heli' : c.tilt ? 'tilt' : c.fw ? 'top' : c.bi ? 'wright' : prop1 ? 'prop' : c.canopy ? 'fighter' : 'jet';
  if (a.name === 'Me 262') { c.kind = 'fighter'; c.eng = 'wing' }
  c.s = Math.min(s, .62);
  c.r = (c.r || .05) * (c.flat ? (.75 + c.flat) / 1.75 : 1) * (c.kind === 'fighter' ? 1.15 : 1) * (c.hr || 1);
  c.wyy = -(c.wy || 0) * c.r;                                  // wing height (screen y): low wing > 0
  c.xle = 1 - (c.wx || .5) + (c.rc || .2) / 2;                   // wing root leading edge
  c.n = Math.max(1, a.eng || 1);
  c.nose = ov.nose || (c.kind === 'fighter' ? (a.shape === 'a10' || a.shape === 'glider' ? 'round' : 'point') : c.kind === 'prop' ? 'prop'
    : a.shape === 'concorde' ? 'droop' : /tr|tp4/.test(a.shape) ? 'round' : 'airliner');
  c.win = c.win != null ? c.win : (a.pax > 0 && c.kind === 'jet' && civil(a)) ? 1 : 0;
  c.drone = /Drone/.test(a.cat); c.cabin = c.kind === 'prop' && civil(a);
  return c;
}

/* ---------- shapes ---------- */
function fuselagePath(c) {
  const r = c.r;
  if (c.nose === 'point') {
    const ch = c.stealth ? .78 : .7;
    return `M0,${f(-r * .62)} L.12,${f(-r * .82)} L${ch},${f(-r)} C${f(ch + .14)},${f(-r * .9)} .965,${f(-r * .25)} 1,${f(r * .06)} C.955,${f(r * .36)} ${f(ch + .08)},${f(r * .74)} ${f(ch - .06)},${f(r * .8)} L.1,${f(r * .66)} L0,${f(r * .4)} Z`;
  }
  if (c.nose === 'prop')
    return `M0,${f(-r * .2)} C.25,${f(-r * .45)} .55,${f(-r * .98)} .75,${f(-r)} L.93,${f(-r * .82)} C.975,${f(-r * .7)} .98,${f(r * .55)} .93,${f(r * .74)} L.7,${f(r)} C.5,${f(r * .95)} .2,${f(r * .22)} 0,${f(r * .04)} Z`;
  if (c.nose === 'droop')
    return `M0,${f(-r * .7)} C.08,${f(-r * .92)} .15,${f(-r)} .25,${f(-r)} L.86,${f(-r)} C.93,${f(-r * .96)} .985,${f(-r * .3)} 1,${f(r * .3)} C.98,${f(r * .55)} .93,${f(r * .9)} .85,${f(r)} L.2,${f(r * .92)} C.08,${f(r * .86)} .02,${f(r * .2)} 0,${f(-r * .1)} Z`;
  if (c.nose === 'round') { // transports: blunt nose, upswept tail with a loading ramp
    return `M0,${f(-r * .78)} C.06,${f(-r * .92)} .14,${f(-r)} .25,${f(-r)} L.88,${f(-r)} C.95,${f(-r * .95)} .995,${f(-r * .35)} .995,${f(r * .15)} C.99,${f(r * .7)} .95,${f(r)} .88,${f(r)} L.36,${f(r)} C.24,${f(r)} .12,${f(-r * .2)} 0,${f(-r * .55)} Z`;
  }
  const curve = c.curve ? r * .25 : 0;
  return `M0,${f(-r * .78)} C.08,${f(-r * .92)} .16,${f(-r - curve)} .28,${f(-r - curve)} L.885,${f(-r)} C.955,${f(-r * .97)} .995,${f(-r * .48)} 1,${f(r * .08)} C.995,${f(r * .62)} .96,${f(r)} .9,${f(r)} L.36,${f(r + curve * .4)} C.22,${f(r)} .1,${f(-r * .15)} 0,${f(-r * .5)} Z`;
}
// planform of a lifting surface: root LE x, root chord, taper, sweep (deg), half span; dir +1 near side (down), -1 far side (up)
function surf(xle, rc, tc, sw, hs, y0, dir, k = K, minX = -9) {
  const dx = Math.max(0, Math.min(Math.tan(sw * D) * hs, xle - rc * tc - minX)), y1 = y0 + dir * hs * k;
  return P([[xle, y0], [xle - dx, y1], [xle - dx - rc * tc, y1], [xle - rc, y0]]);
}
function finPath(x0, base, h, top, sweep, y0) { return P([[x0 + base, y0], [x0 + base - sweep, y0 - h], [x0 + base - sweep - top, y0 - h], [x0, y0 + .002]]) }

/* ---------- oblique side profile ---------- */
function side(a, c, s) {
  const r = c.r, hs = c.s, rc = c.rc || .2, tc = c.tc != null ? c.tc : .3, sw = c.sw || 0;
  const st = (k = .45) => `stroke="${dk(s.body, k)}" stroke-opacity=".38" stroke-width="1" vector-effect="non-scaling-stroke"`;
  const far = [], body = [], near = [];
  const finC = s.fin || (s.stripe ? s.accent : dk(s.body, .04));
  // ---- tail geometry (from model.js: tail starts ~0.2 from the tail end)
  const propNose = c.nose === 'prop', kW = c.straight ? .25 : c.wy > 0 ? K * .35 : K;
  const fh = propNose ? 1.3 * r + .06 : (c.tallFin ? 2.2 : 1.6) * r + .08, tailX = .2, stabHS = hs * (c.tail === 'twin' || c.tail === 'cant' ? .45 : .35);
  const finY = propNose ? -r * .3 : -r * .72, finSw = Math.min(Math.tan(40 * D) * fh * .9, .105), finTopLE = .17 - finSw;
  const stabY = c.tail === 'T' ? finY - fh : propNose ? -r * .05 : (c.kind === 'fighter' ? r * .05 : -r * .1);
  const stabX = c.tail === 'T' ? finTopLE + .02 : propNose ? tailX + .02 : tailX - .01, stabSw = c.tail === 'T' || propNose ? 18 : 32, MINX = .004;
  const stab = dir => surf(stabX, .1, .45, stabSw, c.tail === 'T' ? stabHS * .8 : stabHS, stabY, dir, K, MINX);
  const hasStab = !c.noStab && c.tail !== 'V' && c.tail !== 'fin' && c.tail !== 'none' && c.tail !== 'nac';
  // far-side surfaces
  if (hasStab) far.push(`<path d="${stab(-1)}" fill="${dk(s.body, .22)}" ${st()}/>`);
  if (!(c.wy > 0)) far.push(`<path d="${surf(c.xle, rc, tc, sw, hs, c.wyy, -1, kW)}" fill="${dk(s.body, .2)}" ${st()}/>`);
  if (c.canard) far.push(`<path d="${surf(.8, .1, .4, 40, hs * .35, -r * .3, -1)}" fill="${dk(s.body, .2)}" ${st()}/>`);
  if (c.tail === 'twin' || c.tail === 'cant' || c.tail === 'nac' || c.tail === 'twinH')
    far.push(`<path d="${finPath(c.tail === 'nac' ? .2 : tailX - .18 + .045, c.tail === 'nac' ? .1 : .14, fh * .82, .045, Math.min(Math.tan(40 * D) * fh * .82, .135), -r * .6 - (c.tail === 'twinH' ? hs * .35 * K : .016))}" fill="${dk(finC, .18)}" ${st()}/>`);
  if (c.tail === 'V') far.push(`<path d="${finPath(.02, .1, hs * .25 * .75, .04, .06, -r * .4)}" fill="${dk(finC, .2)}" ${st()}/>`);
  // engines: positions along the span
  const engs = { far: [], near: [] };
  const pod = (arr, cx, cy, Lp, R, col) => arr.push(`<rect x="${f(cx - Lp / 2)}" y="${f(cy - R)}" width="${f(Lp)}" height="${f(2 * R)}" rx="${f(R * .95)}" fill="url(#eng)" ${st(.5)}/>` +
    `<ellipse cx="${f(cx + Lp / 2 - R * .28)}" cy="${f(cy)}" rx="${f(R * .3)}" ry="${f(R * .86)}" fill="${dk(col, .6)}"/><rect x="${f(cx - Lp / 2)}" y="${f(cy - R * .55)}" width="${f(Lp * .14)}" height="${f(R * 1.1)}" rx="${f(R * .4)}" fill="${dk(col, .35)}" opacity=".55"/>`);
  const prop = (arr, cx, cy, R, contra) => arr.push(`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(R * .09)}" ry="${f(R)}" fill="#1f2937" opacity=".13"/>` +
    `<path d="M${f(cx)},${f(cy - R * .96)} L${f(cx)},${f(cy + R * .96)}" stroke="#1f2937" stroke-opacity=".5" stroke-width="1.4" vector-effect="non-scaling-stroke"/>` +
    (contra ? `<ellipse cx="${f(cx - R * .14)}" cy="${f(cy)}" rx="${f(R * .07)}" ry="${f(R * .9)}" fill="#1f2937" opacity=".1"/>` : ''));
  const atSpan = (fr, dir) => { const z = fr * hs; return [c.xle - Math.tan(sw * D) * z, c.wyy + dir * z * kW] };
  const n = c.n;
  if (c.eng === 'wing' || c.eng === 'box' || (c.eng === 'auto' && n > 1)) {
    const fr = n <= 3 ? [.35] : n === 4 ? [.33, .62] : [.3, .52, .74, .9];
    const R = c.eng === 'box' ? r * .5 : Math.max(r * (n >= 4 ? .38 : .5), .018) * (c.kind === 'fighter' ? .8 : 1), Lp = c.eng === 'box' ? .22 : (n >= 4 ? .1 : .13);
    [-1, 1].forEach(dir => fr.forEach(q => {
      if (dir < 0) return; const [x, y] = atSpan(q, dir), arr = engs.near;
      const cx = x - rc * (1 - q * (1 - tc)) * .15 + Lp * .25, cy = y + R * (c.wy > 0 ? 1.15 : 1.05);
      if (n > 4) { pod(arr, cx, cy, Lp, R * .72, s.eng); pod(arr, cx - .008, cy + R * .55, Lp, R * .72, s.eng) } else pod(arr, cx, cy, Lp, R, s.eng);
    }));
  }
  if (c.eng === 'prop') {
    const fr = n === 4 ? [.3, .6] : [.33], R = r * .34, pr = Math.min(hs * .16, r * 1.8) * 1.0;
    fr.slice().reverse().forEach(q => { const dir = 1;
      const [x0, y] = atSpan(q, dir), x = x0 - (q - fr[0]) * .3, arr = engs.near, cy = c.wy > 0 ? c.wyy + R * .6 : y + R * .3;
      arr.push(`<rect x="${f(x - .1)}" y="${f(cy - R)}" width=".13" height="${f(2 * R)}" rx="${f(R * .8)}" fill="url(#eng)" ${st(.5)}/><path d="M${f(x + .03)},${f(cy - R * .6)} q.02,${f(R * .6)} 0,${f(R * 1.2)} z" fill="${dk(s.eng, .3)}"/>`);
      prop(arr, x + .045, cy, pr, c.contra);
    });
  }
  if (c.eng === 'rear' || c.eng === 'rearTop') {
    const R = r * .5, top = c.eng === 'rearTop', y = top ? -r * .95 : -r * .3, cx = c.gh ? .32 : .26;
    pod(engs.far, cx - .004, y - .006 - (top ? R * .3 : 0), .13, R * .95, s.eng); pod(engs.near, cx, y + (top ? 0 : .012), .13, R, s.eng);
    if (c.eng3) body.push(`<rect x=".09" y="${f(-r * 1.4)}" width=".11" height="${f(r * .75)}" rx="${f(r * .35)}" fill="url(#eng)" ${st(.5)}/>`);
  }
  if (c.tailEng) body.push(`<rect x=".06" y="${f(-r * 1.5)}" width=".14" height="${f(r * .7)}" rx="${f(r * .33)}" fill="url(#eng)" ${st(.5)}/>`);
  if (c.eng === 'belly') { pod(engs.near, .36, r * .9, .2, r * .42, s.eng); pod(engs.near, .33, r * 1.05, .2, r * .42, s.eng) }
  if (c.eng === 'pusher') prop(near, -.004, 0, r * 1.3);
  if (c.eng === 'top') pod(engs.near, .26, -r * 1.15, .2, r * .55, s.eng);
  if (c.eng === 'nac') { // SR-71 engine nacelles part way along the wing
    [-1, 1].forEach(dir => { const [x, y] = atSpan(.45, dir); pod(dir < 0 ? engs.far : engs.near, x - .2, y, .6, r * .62, s.body) });
  }
  // ---- fuselage
  const fus = fuselagePath(c);
  body.unshift(`<path d="${fus}" fill="url(#body)" ${st()}/>`);
  body.push(`<g clip-path="url(#fus)"><rect x="-1" y="${f(r * .32)}" width="3" height="1" fill="${s.belly}"/>` +
    (s.stripe && c.kind !== 'fighter' && c.kind !== 'prop' ? `<rect x="-1" y="${f(r * .1)}" width="3" height="${f(r * .09)}" fill="${s.accent}"/>` : '') +
    `<rect x="-1" y="${f(-r)}" width="3" height="${f(r * .28)}" fill="#fff" opacity=".18"/></g>`);
  if (c.hump > 0 && c.hump < 1) body.push(`<path d="M${f(.97 - c.hump)},${f(-r * .98)} C${f(.99 - c.hump * .55)},${f(-r * 1.6)} .9,${f(-r * 1.62)} .955,${f(-r * .9)} Z" fill="url(#body)" ${st()}/>`);
  if (c.beluga) body.push(`<path d="M.22,${f(-r * .95)} C.32,${f(-r * 2.9)} .8,${f(-r * 2.9)} .9,${f(-r * 1.05)} Z" fill="url(#body)" ${st()}/>`);
  // fin
  const finTag = (x0, base, h, top, swp, y0, col) => `<path d="${finPath(x0, base, h, top, swp, y0)}" fill="${col}" ${st()}/>`;
  if (c.tail === 'triple') {
    const tipX = Math.max(MINX, stabX - Math.min(Math.tan(stabSw * D) * stabHS, stabX - .045 - MINX) - .06);
    body.push(finTag(.02, .09, fh * .55, .05, .02, -r * .4, finC));
    far.push(finTag(tipX, .08, fh * .5, .05, .01, stabY - stabHS * K + fh * .12, dk(finC, .18)));
    near.push(`__STAB__`, finTag(tipX, .08, fh * .5, .05, .01, stabY + stabHS * K + fh * .12, finC));
  }
  else if (c.tail === 'V') body.push(finTag(.02, .11, hs * .25 * .9, .045, .07, -r * .45, finC));
  else if (c.tail === 'fin' || c.tail === 'none') body.push(finTag(.03, .2, fh * 1.05, .05, Math.min(Math.tan(55 * D) * fh, .17), -r * .7, finC));
  else if (c.tail === 'nac') body.push(finTag(.18, .1, fh * .8, .045, .06, -r * .55, finC));
  else body.push(finTag(c.tail === 'twinH' ? .0 : tailX - .18, c.tail === 'twin' || c.tail === 'cant' ? .14 : .15, c.tail === 'twin' || c.tail === 'cant' ? fh * .85 : fh, .06, finSw, finY, finC));
  if (c.ventral) near.push(finTag(.02, .09, -hs * .2, .04, .04, r * .3, finC));
  if (c.tail === 'T') near.push(`<path d="${stab(1)}" fill="${dk(s.body, .06)}" ${st()}/>`);
  // cockpit / canopy / windows
  if (c.kind === 'fighter' || c.kind === 'prop') {
    const cx = c.kind === 'prop' ? .63 : (a.shape === 'xjet' ? .55 : .76), cl = a.crew > 1 ? .19 : .13, top = c.stealth ? -r * 1.18 : -r * 1.36;
    if (c.cabin) body.push(`<path d="M.8,${f(-r * .9)} L.86,${f(-r * .86)} L.9,${f(-r * .3)} L.8,${f(-r * .3)} Z" fill="url(#glass)"/>` +
      [.56, .66].map(x => `<rect x="${x}" y="${f(-r * .72)}" width=".08" height="${f(r * .42)}" rx=".012" fill="url(#glass)" opacity=".9"/>`).join(''));
    else body.push(`<path d="M${f(cx - cl * .55)},${f(-r * .84)} C${f(cx - cl * .32)},${f(top)} ${f(cx + cl * .12)},${f(top)} ${f(cx + cl * .52)},${f(-r * .76)} Z" fill="url(#glass)" ${st(.6)}/>`);
    if (c.harrier) body.push(`<path d="M.62,${f(-r * .7)} C.7,${f(-r * .75)} .72,${f(r * .5)} .62,${f(r * .55)} Z" fill="${dk(s.body, .55)}" opacity=".75"/>`);
    if (c.kind === 'fighter' && !c.stealth && !c.intake && !c.harrier && a.shape !== 'glider' && a.shape !== 'a10' && a.shape !== 'sr')
      body.push(`<path d="M.58,${f(-r * .1)} L.66,${f(-r * .16)} L.66,${f(r * .42)} L.58,${f(r * .42)} Z" fill="${dk(s.body, .5)}" opacity=".5"/>`);
    if (c.intake) body.push(`<ellipse cx=".997" cy="${f(r * .04)}" rx=".006" ry="${f(r * .32)}" fill="${dk(s.body, .6)}"/>`);
    if (c.kind === 'fighter') body.push(`<path d="M0,${f(-r * .58)} L.035,${f(-r * .62)} L.035,${f(r * .48)} L0,${f(r * .4)} Z" fill="${dk(s.body, .55)}" opacity=".65"/>`);
    if (c.kind === 'prop') { body.push(`<path d="M.965,${f(-r * .42)} C.996,${f(-r * .3)} 1.012,${f(r * .1)} .965,${f(r * .42)} Z" fill="${s.accent}" ${st()}/>`); prop(near, .99, 0, r * 1.45) }
    if (c.strut) near.push(`<path d="M.58,${f(-r * .9)} L.56,${f(r * .5)}" stroke="${dk(s.body, .4)}" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`);
  } else {
    if (c.glassNose) body.push(`<path d="M.95,${f(-r * .7)} C.985,${f(-r * .45)} 1,${f(r * .05)} .99,${f(r * .25)} L.955,${f(r * .12)} Z" fill="url(#glass)" opacity=".8"/>`);
    if (!c.drone) body.push(`<path d="M.925,${f(-r * .64)} L.957,${f(-r * .64)} L.972,${f(-r * .32)} L.93,${f(-r * .35)} Z" fill="url(#glass)"/>`);
    if (c.win) {
      const biz = /bz/.test(a.shape), y = -r * .3, x0 = biz ? .5 : .28, x1 = biz ? .86 : .885, step = biz ? .05 : Math.min(.045, Math.max(.0145, (x1 - x0) / Math.max(8, (a.pax || 0) / 5))), w = biz ? .02 : .0072, hg = biz ? r * .3 : r * .22;
      let wins = '';
      for (let x = x0; x < x1; x += step) wins += `<rect x="${f(x)}" y="${f(y - hg / 2)}" width="${f(w)}" height="${f(hg)}" rx="${f(Math.min(w, hg) / 2)}"/>`;
      if (c.deck2) for (let x = .33; x < .87; x += step) wins += `<rect x="${f(x)}" y="${f(-r * .68 - hg / 2)}" width="${f(w)}" height="${f(hg)}" rx="${f(w / 2)}"/>`;
      if (c.hump) for (let x = .99 - c.hump; x < .9; x += step) wins += `<rect x="${f(x)}" y="${f(-r * 1.18)}" width="${f(w)}" height="${f(hg * .9)}" rx="${f(w / 2)}"/>`;
      body.push(`<g fill="${s.glass}" opacity=".78">${wins}</g><rect x=".855" y="${f(-r * .52)}" width=".013" height="${f(r * .74)}" rx=".004" fill="none" stroke="${dk(s.body, .4)}" stroke-opacity=".45" stroke-width=".8" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (c.dome) body.push(`<rect x=".33" y="${f(-r * 1.9)}" width=".03" height="${f(r * .95)}" fill="${dk(s.body, .1)}"/><ellipse cx=".345" cy="${f(-r * 2.05)}" rx=".13" ry="${f(r * .32)}" fill="${dk(s.body, .5)}" ${st()}/><rect x=".22" y="${f(-r * 2.12)}" width=".25" height="${f(r * .1)}" fill="#fff" opacity=".3"/>`);
  if (c.disk) body.push(`<rect x=".42" y="${f(-r * 1.6)}" width=".035" height="${f(r * .65)}" fill="${dk(s.body, .1)}"/><ellipse cx=".44" cy="${f(-r * 1.72)}" rx=".13" ry="${f(r * .22)}" fill="${dk(s.body, .25)}" ${st()}/>`);
  if (c.beam) body.push(`<rect x=".38" y="${f(-r * 1.55)}" width=".04" height="${f(r * .6)}" fill="${dk(s.body, .1)}"/><rect x=".28" y="${f(-r * 1.95)}" width=".26" height="${f(r * .42)}" rx="${f(r * .1)}" fill="${dk(s.body, .15)}" ${st()}/>`);
  if (c.boom) near.push(`<path d="M.1,${f(r * .55)} L.0,${f(r * 1.7)}" stroke="${dk(s.body, .3)}" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`);
  // near-side surfaces
  const stabNear = `<path d="${stab(1)}" fill="${dk(s.body, .06)}" ${st()}/>`;
  if (c.tail === 'triple') near[near.indexOf('__STAB__')] = stabNear; else if (hasStab && c.tail !== 'T') near.push(stabNear);
  if (c.canard) near.push(`<path d="${surf(.8, .1, .4, 40, hs * .35, -r * .3, 1)}" fill="${dk(s.body, .05)}" ${st()}/>`);
  const nearWing = `<path d="${surf(c.xle, rc, tc, sw, hs, c.wyy, 1, kW)}" fill="url(#wing)" ${st()}/>`;
  const out = far.join('') + engs.far.join('') + body.join('') + (c.wy > 0 ? engs.near.join('') + nearWing : nearWing + engs.near.join('')) + near.join('');
  const tipY = c.wyy + hs * kW, topY = Math.min(-r * 1.4, finY - fh, c.wyy - hs * kW, c.tail === 'T' ? stabY - stabHS * K : 0, c.dome ? -r * 2.4 : 0, c.beluga ? -r * 2.5 : 0);
  return { svg: out, fus, top: topY - .01, bot: Math.max(r * 1.1, tipY + .02, c.boom ? r * 1.8 : 0, c.ventral ? r * .3 + hs * .2 : 0, c.eng === 'belly' ? r * 1.5 : 0) };
}

/* ---------- helicopters, tiltrotor, top views, Wright Flyer ---------- */
function heli(a, c, s) {
  const st = `stroke="${dk(s.body, .5)}" stroke-opacity=".38" stroke-width="1" vector-effect="non-scaling-stroke"`, r = .12;
  const body = c.attack
    ? `M.25,${f(-r * .3)} C.42,${f(-r * .85)} .68,${f(-r)} .8,${f(-r * .9)} C.95,${f(-r * .7)} 1,${f(-r * .1)} .97,${f(r * .3)} C.9,${f(r * .8)} .62,${f(r)} .45,${f(r * .82)} L.25,${f(r * .25)} Z`
    : `M.3,${f(-r * .5)} C.45,${f(-r)} .75,${f(-r * 1.05)} .85,${f(-r * .9)} C.97,${f(-r * .7)} 1,${f(-r * .1)} .98,${f(r * .35)} C.95,${f(r * .9)} .7,${f(r)} .5,${f(r)} C.4,${f(r)} .32,${f(r * .6)} .3,${f(r * .2)} Z`;
  const boom = `M0,${f(-r * .55)} L.34,${f(-r * .55)} L.36,${f(r * .1)} L0,${f(-r * .25)} Z`;
  const glass = c.attack ? `<path d="M.62,${f(-r * .95)} C.74,${f(-r * 1.25)} .88,${f(-r * 1.1)} .93,${f(-r * .55)} L.66,${f(-r * .55)} Z" fill="url(#glass)"/>`
    : `<path d="M.84,${f(-r * .85)} C.95,${f(-r * .62)} .99,${f(-r * .15)} .975,${f(r * .12)} L.86,${f(r * .05)} Z" fill="url(#glass)"/><rect x=".6" y="${f(-r * .5)}" width=".1" height="${f(r * .55)}" rx=".01" fill="url(#glass)" opacity=".75"/>`;
  const rotor = (y, o = 1) => `<rect x="-.04" y="${f(y - .007)}" width="1.1" height=".014" rx=".007" fill="#1f2937" opacity="${.5 * o}"/><ellipse cx=".51" cy="${f(y)}" rx=".57" ry=".028" fill="#1f2937" opacity="${.07 * o}"/>`;
  const svg = `<path d="${boom}" fill="url(#body)" ${st}/><path d="M.0,${f(-r * .45)} L.05,${f(-r * 1.7)} L.11,${f(-r * 1.7)} L.13,${f(-r * .45)} Z" fill="${dk(s.body, .08)}" ${st}/>` +
    (c.coax ? `<path d="M.0,${f(-r * .55)} L.1,${f(-r * .55)}" stroke="${dk(s.body, .3)}" stroke-width="2" vector-effect="non-scaling-stroke"/>` : `<circle cx=".055" cy="${f(-r * 1.15)}" r=".075" fill="#1f2937" opacity=".09"/><path d="M.055,${f(-r * 1.15 - .075)} L.055,${f(-r * 1.15 + .075)}" stroke="#1f2937" stroke-opacity=".5" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`) +
    `<path d="M.48,${f(r)} L.46,${f(r * 1.35)} M.85,${f(r * .9)} L.86,${f(r * 1.3)}" stroke="${dk(s.body, .5)}" stroke-width="1.4" vector-effect="non-scaling-stroke"/><circle cx=".46" cy="${f(r * 1.42)}" r=".022" fill="#2b2f35"/><circle cx=".86" cy="${f(r * 1.37)}" r=".02" fill="#2b2f35"/>` +
    `<path d="${body}" fill="url(#body)" ${st}/><g clip-path="url(#fus)"><rect x="-1" y="${f(r * .45)}" width="3" height="1" fill="${s.belly}"/><rect x="-1" y="${f(-r)}" width="3" height="${f(r * .3)}" fill="#fff" opacity=".18"/></g>${glass}` +
    (c.attack ? `<path d="M.42,${f(r * .2)} L.64,${f(r * .12)} L.62,${f(r * .32)} L.43,${f(r * .36)} Z" fill="${dk(s.body, .2)}" ${st}/>` : '') +
    `<rect x=".5" y="${f(-r * 1.55)}" width=".03" height="${f(r * .7)}" fill="${dk(s.body, .3)}"/><path d="M.42,${f(-r * .95)} C.45,${f(-r * 1.35)} .62,${f(-r * 1.35)} .66,${f(-r * .95)} Z" fill="url(#eng)" ${st}/>` +
    rotor(-r * 1.6) + (c.coax ? rotor(-r * 2, .8) : '');
  return { svg, fus: body, top: -r * 2.2, bot: r * 1.55 };
}
function tilt(a, c, s) {
  const st = `stroke="${dk(s.body, .5)}" stroke-opacity=".38" stroke-width="1" vector-effect="non-scaling-stroke"`, r = .075;
  const body = `M0,${f(-r * .6)} L.15,${f(-r * .85)} L.8,${f(-r)} C.92,${f(-r * .95)} .99,${f(-r * .4)} 1,${f(r * .1)} C.97,${f(r * .6)} .9,${f(r)} .82,${f(r)} L.25,${f(r)} C.12,${f(r * .6)} .05,${f(r * .1)} 0,${f(-r * .3)} Z`;
  const nac = (x, y, o) => `<rect x="${f(x - .045)}" y="${f(y - .2)}" width=".09" height=".22" rx=".04" fill="url(#eng)" ${st} opacity="${o}"/><rect x="${f(x - .33)}" y="${f(y - .215)}" width=".66" height=".014" rx=".007" fill="#1f2937" opacity="${.5 * o}"/><ellipse cx="${f(x)}" cy="${f(y - .208)}" rx=".33" ry=".03" fill="#1f2937" opacity="${.07 * o}"/>`;
  const svg = nac(.56, -r * .95 - .1, .7) + `<path d="${surf(.62, .12, 1, 6, .7, -r * .95, -1)}" fill="${dk(s.body, .2)}" ${st}/>` +
    `<path d="M.0,${f(-r * .7)} L.04,${f(-r * 2.6)} L.1,${f(-r * 2.6)} L.13,${f(-r * .75)} Z" fill="${dk(s.body, .08)}" ${st}/>` +
    `<path d="${body}" fill="url(#body)" ${st}/><g clip-path="url(#fus)"><rect x="-1" y="${f(r * .35)}" width="3" height="1" fill="${s.belly}"/></g>` +
    `<path d="M.88,${f(-r * .85)} C.96,${f(-r * .6)} .99,${f(-r * .2)} .985,0 L.9,0 Z" fill="url(#glass)"/>` +
    `<path d="${surf(.62, .12, 1, 6, .7, -r * .95, 1)}" fill="url(#wing)" ${st}/>` + nac(.56, -r * .95 + .7 * K, 1);
  return { svg, fus: body, top: -r * .95 - .1 - .25, bot: -r * .95 + .7 * K + .03 };
}
function top(a, c, s) { // flying wings: seen from above
  const st = `stroke="${dk(s.body, .5)}" stroke-opacity=".38" stroke-width="1" vector-effect="non-scaling-stroke"`;
  const sp = (a.span || a.len * 2) / a.len / 2, le = Math.min(.82, Math.max(.5, Math.tan(33 * D) * sp)); // true span
  let body, extra = '';
  if (a.name === 'Avro Vulcan') {
    body = `M1,0 C.97,-.035 .9,-.05 .78,-.06 L.3,${f(-sp)} L.12,${f(-sp * .92)} L.18,-.09 L0,-.04 L0,.04 L.18,.09 L.12,${f(sp * .92)} L.3,${f(sp)} L.78,.06 C.9,.05 .97,.035 1,0 Z`;
  } else if (c.bwb) {
    body = `M1,0 C.98,-.12 .85,-.2 .62,-.24 L.28,${f(-sp)} L.2,${f(-sp)} L.22,-.2 L0,-.12 L0,.12 L.22,.2 L.2,${f(sp)} L.28,${f(sp)} L.62,.24 C.85,.2 .98,.12 1,0 Z`;
    extra = `<path d="M.08,-.07 L.0,-.19 L.06,-.19 L.16,-.07 Z M.08,.07 L0,.19 L.06,.19 L.16,.07 Z" fill="${s.accent}"/>`;
  } else {
    body = `M1,0 L${1 - le},${f(-sp)} L${.92 - le},${f(-sp)} L.45,${f(-sp * .5)} L.55,${f(-sp * .25)} L.38,0 L.55,${f(sp * .25)} L.45,${f(sp * .5)} L${.92 - le},${f(sp)} L${1 - le},${f(sp)} Z`;
  }
  const svg = `<path d="${body}" fill="url(#bodyT)" ${st}/>` + extra +
    `<path d="M1,0 L.7,-.04 L.42,0 L.7,.04 Z" fill="#fff" opacity=".12"/>` +
    `<path d="M.93,-.025 C.9,-.04 .84,-.04 .82,-.02 L.82,.02 C.84,.04 .9,.04 .93,.025 Z" fill="url(#glass)"/>` +
    (c.bwb ? '' : `<path d="M.64,-.1 L.52,-.125 L.52,-.075 Z M.64,.1 L.52,.125 L.52,.075 Z" fill="${dk(s.body, .4)}" opacity=".6"/>`);
  // turned so the nose points up and the wings run across the picture: x on screen = wingspan, y = length
  return { svg: `<g transform="matrix(0,-1,1,0,0,0)">${svg}</g>`, fus: 'M0,0 L1,0 L1,.001 Z', top: -1, bot: 0, xmin: -sp, xmax: sp, topView: 1 };
}
function wright() {
  const wood = `stroke="#6B4F2A" stroke-width="1.2"`, ve = ` vector-effect="non-scaling-stroke"`, cl = `fill="#EADFC8" stroke="#8A6A3B" stroke-width="1" vector-effect="non-scaling-stroke"`;
  const svg = `<g ${wood} fill="none">` + [.2, .38, .56, .74].map(x => `<path d="M${x},-.16 L${x},.03"${ve}/>`).join('') + `<path d="M.5,-.06 L.92,-.05 M.5,0 L.92,-.0 M0,-.08 L.17,-.08 M0,-.02 L.17,-.02"${ve}/></g>` +
    `<path d="M.15,-.175 L.8,-.175 L.84,-.15 L.13,-.15 Z" ${cl}/><path d="M.15,.02 L.8,.02 L.84,.045 L.13,.045 Z" ${cl}/>` +
    `<rect x=".9" y="-.075" width=".11" height=".018" rx=".006" ${cl}/><rect x=".9" y="-.02" width=".11" height=".018" rx=".006" ${cl}/>` +
    `<rect x="-.02" y="-.125" width=".05" height=".125" rx=".006" ${cl}/>` +
    `<ellipse cx=".19" cy="-.065" rx=".012" ry=".075" fill="#1f2937" opacity=".22"/><path d="M.19,-.135 L.19,.005" stroke="#1f2937" stroke-opacity=".45" stroke-width="1.3" vector-effect="non-scaling-stroke"/>` +
    `<rect x=".46" y="-.1" width=".07" height=".04" rx=".008" fill="#5B6470"/><circle cx=".56" cy="-.12" r=".016" fill="#C49A6C"/>`;
  return { svg, fus: 'M0,0 L1,0 L1,.001 Z', top: -.19, bot: .06 };
}

/* ---------- assemble ---------- */
const GEO = [];
function draw(a) {
  const c = spec(a), ov = OV[a.name] || {};
  const s = Object.assign(scheme(a), ['body', 'belly', 'accent', 'eng', 'glass', 'fin'].reduce((o, k) => (/^#/.test(ov[k] || '') && (o[k] = ov[k]), o), {}));
  if (ov.body && !ov.belly) s.belly = lt(ov.body, .28);
  const plan = a.status === 'P'; // planes not built yet are drawn as blueprints: pale lines on blue paper
  if (plan) Object.assign(s, { body: '#D6E6FA', belly: '#B9D2F2', accent: '#7FA9DE', eng: '#C3D8F2', glass: '#3E6FB0', fin: null, stripe: false });
  const g = c.kind === 'heli' ? heli(a, c, s) : c.kind === 'tilt' ? tilt(a, c, s) : c.kind === 'top' ? top(a, c, s) : c.kind === 'wright' ? wright(a, c, s) : side(a, c, s);
  const xmin = g.xmin != null ? g.xmin : 0, xmax = g.xmax != null ? g.xmax : 1, wid = xmax - xmin;
  const boxW = 322, boxH = g.topView ? 170 : 156, hgt = g.bot - g.top, sc = Math.min(boxW / (wid * 1.04), boxH / hgt);
  const ox = (W - wid * sc) / 2 - xmin * sc, oy = 100 - (g.top + g.bot) / 2 * sc;
  GEO[a.id] = [f(ox), f(oy), f(sc), f(g.top), f(g.bot), g.topView ? 1 : 0, f(xmin), f(xmax)]; // where the drawing sits: used by the compare line-up
  const shadowY = Math.min(208, oy + g.bot * sc + 14);
  const defs = `<defs>
<linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lt(s.body, .6)}"/><stop offset=".42" stop-color="${s.body}"/><stop offset="1" stop-color="${dk(s.body, .16)}"/></linearGradient>
<linearGradient id="bodyT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt(s.body, .3)}"/><stop offset="1" stop-color="${dk(s.body, .2)}"/></linearGradient>
<linearGradient id="wing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lt(s.body, .25)}"/><stop offset="1" stop-color="${dk(s.body, .1)}"/></linearGradient>
<linearGradient id="eng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lt(s.eng, .5)}"/><stop offset=".5" stop-color="${s.eng}"/><stop offset="1" stop-color="${dk(s.eng, .28)}"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt(s.glass, .55)}"/><stop offset=".55" stop-color="${s.glass}"/><stop offset="1" stop-color="${dk(s.glass, .3)}"/></linearGradient>
<radialGradient id="sh"><stop offset="0" stop-color="#0F1B33" stop-opacity=".15"/><stop offset="1" stop-color="#0F1B33" stop-opacity="0"/></radialGradient>
<clipPath id="fus"><path d="${g.fus}"/></clipPath></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><title>${a.name.replace(/[<&>]/g, '')}</title>${defs}` +
    (plan ? `<defs><pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="1"/></pattern></defs><rect width="${W}" height="${H}" fill="#1E4F91"/><rect width="${W}" height="${H}" fill="url(#grid)"/>` +
      `<text x="14" y="${H - 12}" font-family="Arial,Helvetica,sans-serif" font-size="11" font-weight="700" letter-spacing="1.5" fill="#fff" fill-opacity=".7">PLANS · NOT BUILT YET</text>` : '') +
    `<ellipse cx="${W / 2}" cy="${f(shadowY)}" rx="${g.topView ? 120 : 138}" ry="8" fill="url(#sh)"${plan ? ' opacity=".6"' : ''}/>` +
    `<g transform="translate(${f(ox)},${f(oy)}) scale(${f(sc)})" stroke-linejoin="round">${g.svg}</g></svg>`;
}
module.exports = { draw, GEO };
if (require.main === module) {
  const ids = process.argv.slice(2).map(Number), out = path.join(__dirname, '..', 'thumbs');
  A.forEach((a, i) => { const svg = draw(a); if (!ids.length || ids.includes(i)) fs.writeFileSync(path.join(out, i + '.svg'), svg) });
  // [x offset, y offset, pixels per fuselage length, top, bottom, seen from above, left, right (in fuselage lengths)] for each drawing
  fs.writeFileSync(path.join(out, 'geo.js'), '// Made by fg-source/profiles.js. Where each drawing sits in its 360x220 picture.\nwindow.PGEO=' + JSON.stringify(GEO) + ';\n');
  console.log('wrote', ids.length || A.length);
}
