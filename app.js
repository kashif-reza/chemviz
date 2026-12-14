/* ChemViz v0.1 — learning only. No testing of anyone.
   Plain JavaScript, no libraries. All chemistry is standard school chemistry. */
'use strict';

/* ---------- helpers ---------- */
function $(id) { return document.getElementById(id); }
function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/* ---------- HSC chapter tags ----------
   Chapter names follow the Bangladesh HSC Chemistry books (NCTB):
   1st paper Ch 2 Qualitative Chemistry, Ch 3 Periodic Properties &
   Chemical Bonding, Ch 4 Chemical Changes; 2nd paper Ch 2 Organic
   Chemistry. "Foundation" = SSC-level basics that build up to HSC. */
function renderTags(id, labels) {
  var box = $(id);
  if (!box) return;
  box.innerHTML = '';
  (labels || []).forEach(function (label) {
    box.appendChild(el('span', 'hsc-tag', label));
    box.appendChild(document.createTextNode(' '));
  });
}

/* ---------- 1. LEARN: atom explorer ---------- */
var ATOMS = {
  H: { name: 'Hydrogen', symbol: 'H', protons: 1, neutrons: 0, electrons: 1,
       note: 'Hydrogen (H): 1 proton, 0 neutrons, 1 electron. The simplest atom.' },
  C: { name: 'Carbon', symbol: 'C', protons: 6, neutrons: 6, electrons: 6,
       note: 'Carbon (C): 6 protons, 6 neutrons, 6 electrons. Carbon is in all living things.' },
  O: { name: 'Oxygen', symbol: 'O', protons: 8, neutrons: 8, electrons: 8,
       note: 'Oxygen (O): 8 protons, 8 neutrons, 8 electrons. We breathe it in.' }
};
var currentAtom = 'H';
var atomAngle = 0;

function drawAtom() {
  var c = $('atomCanvas');
  if (!c) return;
  var ctx = c.getContext('2d');
  var W = c.width, Hh = c.height, cx = W / 2, cy = Hh / 2;
  ctx.clearRect(0, 0, W, Hh);
  var a = ATOMS[currentAtom];
  atomAngle += 0.012;
  // orbit circles
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.stroke();
  if (a.electrons > 2) { ctx.beginPath(); ctx.arc(cx, cy, 102, 0, Math.PI * 2); ctx.stroke(); }
  // nucleus: protons (red) + neutrons (grey) as small circles
  var parts = [];
  for (var i = 0; i < a.protons; i++) parts.push('#ef4444');
  for (var j = 0; j < a.neutrons; j++) parts.push('#94a3b8');
  var n = parts.length || 1;
  for (var k = 0; k < n; k++) {
    var ang = (k / n) * Math.PI * 2;
    var r = n <= 1 ? 0 : 16;
    var x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
    ctx.fillStyle = parts[k];
    ctx.beginPath(); ctx.arc(x, y, n <= 1 ? 22 : 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#14213d'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('nucleus: ' + a.protons + ' protons + ' + a.neutrons + ' neutrons', cx, cy + 132);
  // electrons: shell 1 holds 2, shell 2 holds the rest
  var shell1 = Math.min(2, a.electrons), shell2 = a.electrons - shell1;
  for (var e = 0; e < shell1; e++) {
    var a1 = atomAngle + (e / shell1) * Math.PI * 2;
    drawElectron(ctx, cx + Math.cos(a1) * 62, cy + Math.sin(a1) * 62);
  }
  for (var e2 = 0; e2 < shell2; e2++) {
    var a2 = -atomAngle * 0.8 + (e2 / shell2) * Math.PI * 2;
    drawElectron(ctx, cx + Math.cos(a2) * 102, cy + Math.sin(a2) * 102);
  }
  // labels
  ctx.fillStyle = '#dc2626'; ctx.fillText('● proton (+)', 62, 26);
  ctx.fillStyle = '#64748b'; ctx.fillText('● neutron (0)', 168, 26);
  ctx.fillStyle = '#2563eb'; ctx.fillText('● electron (−)', 288, 26);
}
function drawElectron(ctx, x, y) {
  ctx.fillStyle = '#2563eb';
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
}
document.querySelectorAll('.atom-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.atom-btn').forEach(function (b) {
      b.classList.remove('active'); b.classList.add('secondary');
    });
    btn.classList.add('active'); btn.classList.remove('secondary');
    currentAtom = btn.getAttribute('data-atom');
    $('atomInfo').innerHTML = '<strong>' + ATOMS[currentAtom].note + '</strong>';
  });
});
(function animateAtom() { drawAtom(); requestAnimationFrame(animateAtom); })();

/* ---------- 2. MOLECULE VIEWER ---------- */
var ATOM_STYLE = {
  H:  { color: '#f1f5f9', text: '#14213d', r: 15, name: 'Hydrogen' },
  O:  { color: '#ef4444', text: '#ffffff', r: 27, name: 'Oxygen' },
  C:  { color: '#334155', text: '#ffffff', r: 25, name: 'Carbon' },
  N:  { color: '#3b82f6', text: '#ffffff', r: 25, name: 'Nitrogen' },
  Na: { color: '#a855f7', text: '#ffffff', r: 29, name: 'Sodium' },
  Cl: { color: '#22c55e', text: '#ffffff', r: 29, name: 'Chlorine' }
};
// coords are in molecule units; bonds are [index, index] pairs
var MOLECULES = {
  H2O: { name: 'Water', formula: 'H₂O', tags: 'foundation hsc1-ch3', tagLabels: ['Foundation', 'HSC 1st · Ch 3 — Bonding & shape'],
    desc: 'Water. 2 hydrogen atoms joined to 1 oxygen atom. The H–O–H angle is about 104.5°, so the molecule is bent, not straight.',
    note: 'Bent shape: the two hydrogen atoms are on the same side of the oxygen atom.',
    atoms: [{ e: 'O', p: [0, 0, 0] }, { e: 'H', p: [0.75, 0.55, 0] }, { e: 'H', p: [-0.75, 0.55, 0] }],
    bonds: [[0, 1], [0, 2]] },
  CO2: { name: 'Carbon dioxide', formula: 'CO₂', tags: 'foundation hsc1-ch3', tagLabels: ['Foundation', 'HSC 1st · Ch 3 — Bonding & shape'],
    desc: 'Carbon dioxide. 1 carbon atom joined to 2 oxygen atoms. We breathe it out, and plants use it to grow.',
    note: 'Straight shape: O–C–O is a straight line.',
    atoms: [{ e: 'C', p: [0, 0, 0] }, { e: 'O', p: [1.15, 0, 0] }, { e: 'O', p: [-1.15, 0, 0] }],
    bonds: [[0, 1], [0, 2]] },
  O2: { name: 'Oxygen gas', formula: 'O₂', tags: 'foundation', tagLabels: ['Foundation (SSC basics)'],
    desc: 'Oxygen gas. 2 oxygen atoms joined together. This is the oxygen we breathe in from the air.',
    note: 'The two oxygen atoms share two pairs of electrons (a double bond).',
    atoms: [{ e: 'O', p: [-0.6, 0, 0] }, { e: 'O', p: [0.6, 0, 0] }],
    bonds: [[0, 1]] },
  H2: { name: 'Hydrogen gas', formula: 'H₂', tags: 'foundation', tagLabels: ['Foundation (SSC basics)'],
    desc: 'Hydrogen gas. 2 hydrogen atoms joined together. It is the lightest gas.',
    note: 'The two hydrogen atoms share one pair of electrons (a single bond).',
    atoms: [{ e: 'H', p: [-0.38, 0, 0] }, { e: 'H', p: [0.38, 0, 0] }],
    bonds: [[0, 1]] },
  NaCl: { name: 'Sodium chloride (table salt)', formula: 'NaCl', tags: 'foundation hsc1-ch3', tagLabels: ['Foundation', 'HSC 1st · Ch 3 — Ionic bonding'],
    desc: 'Sodium chloride. 1 sodium atom and 1 chlorine atom. Sodium gives one electron to chlorine, so they attract each other.',
    note: 'Simple model only: in real salt, Na⁺ and Cl⁻ ions form a large crystal, not single NaCl pairs.',
    atoms: [{ e: 'Na', p: [-0.7, 0, 0] }, { e: 'Cl', p: [0.7, 0, 0] }],
    bonds: [[0, 1]] },
  CH4: { name: 'Methane', formula: 'CH₄', tags: 'foundation hsc1-ch3 hsc2-ch2', tagLabels: ['Foundation', 'HSC 1st · Ch 3 — Shape', 'HSC 2nd · Ch 2 — Organic Chemistry'],
    desc: 'Methane. 1 carbon atom joined to 4 hydrogen atoms. It is the main part of natural gas.',
    note: 'Tetrahedral shape: the 4 hydrogen atoms point to the corners of a pyramid shape.',
    atoms: [{ e: 'C', p: [0, 0, 0] },
      { e: 'H', p: [0.62, 0.62, 0.62] }, { e: 'H', p: [0.62, -0.62, -0.62] },
      { e: 'H', p: [-0.62, 0.62, -0.62] }, { e: 'H', p: [-0.62, -0.62, 0.62] }],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] },
  NH3: { name: 'Ammonia', formula: 'NH₃', tags: 'foundation hsc1-ch3', tagLabels: ['Foundation', 'HSC 1st · Ch 3 — Shape'],
    desc: 'Ammonia. 1 nitrogen atom joined to 3 hydrogen atoms. It is used in fertilisers and cleaning products.',
    note: 'Pyramidal shape: nitrogen is at the top, with 3 hydrogen atoms below it.',
    atoms: [{ e: 'N', p: [0, 0.2, 0] },
      { e: 'H', p: [0.8, -0.5, 0.3] }, { e: 'H', p: [-0.8, -0.5, 0.3] }, { e: 'H', p: [0, -0.5, -0.9] }],
    bonds: [[0, 1], [0, 2], [0, 3]] }
};
var currentMol = 'H2O';
var rotX = -0.25, rotY = 0.6, dragging = false, lastX = 0, lastY = 0;

function project(p) {
  var x = p[0], y = p[1], z = p[2];
  var cy = Math.cos(rotY), sy = Math.sin(rotY);
  var x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y;
  var cx = Math.cos(rotX), sx = Math.sin(rotX);
  var y2 = y1 * cx - z1 * sx, z2 = y1 * sx + z1 * cx;
  return { x: 260 + x1 * 72, y: 160 + y2 * 72, z: z2 };
}
function drawMolecule() {
  var c = $('molCanvas');
  if (!c) return;
  var ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  var m = MOLECULES[currentMol];
  var pts = m.atoms.map(function (a) { return project(a.p); });
  // bonds first
  ctx.strokeStyle = '#94a3b8'; ctx.lineCap = 'round';
  m.bonds.forEach(function (b) {
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(pts[b[0]].x, pts[b[0]].y); ctx.lineTo(pts[b[1]].x, pts[b[1]].y); ctx.stroke();
  });
  // atoms, far to near
  var order = pts.map(function (p, i) { return i; }).sort(function (a, b) { return pts[a].z - pts[b].z; });
  order.forEach(function (i) {
    var s = ATOM_STYLE[m.atoms[i].e];
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = s.text; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(m.atoms[i].e, pts[i].x, pts[i].y);
  });
  ctx.textBaseline = 'alphabetic';
  if (!dragging) rotY += 0.004;
}
function showMolecule(key) {
  currentMol = key;
  var m = MOLECULES[key];
  document.querySelectorAll('#moleculeButtons .btn').forEach(function (b) {
    var on = b.getAttribute('data-mol') === key;
    b.classList.toggle('active', on); b.classList.toggle('secondary', !on);
  });
  $('molName').textContent = m.name + ' — ' + m.formula;
  renderTags('molTags', m.tagLabels);
  $('molDesc').textContent = m.desc;
  $('molNote').textContent = m.note;
  // legend + count table
  var counts = {};
  m.atoms.forEach(function (a) { counts[a.e] = (counts[a.e] || 0) + 1; });
  var legend = $('molLegend'); legend.innerHTML = '';
  Object.keys(counts).forEach(function (sym) {
    var s = ATOM_STYLE[sym];
    var sp = el('span');
    sp.innerHTML = '<span class="dot" style="background:' + s.color + '"></span>' + s.name + ' (' + sym + ') × ' + counts[sym];
    legend.appendChild(sp);
  });
  var tbody = document.querySelector('#molTable tbody'); tbody.innerHTML = '';
  Object.keys(counts).forEach(function (sym) {
    var tr = document.createElement('tr');
    tr.innerHTML = '<td>' + ATOM_STYLE[sym].name + '</td><td>' + sym + '</td><td>' + counts[sym] + '</td>';
    tbody.appendChild(tr);
  });
}
var molBtnBox = $('moleculeButtons');
Object.keys(MOLECULES).forEach(function (key) {
  var b = el('button', 'btn secondary', MOLECULES[key].name + '  ' + MOLECULES[key].formula);
  b.setAttribute('data-mol', key);
  b.setAttribute('data-tags', MOLECULES[key].tags);
  b.addEventListener('click', function () { showMolecule(key); });
  molBtnBox.appendChild(b);
});
var molCanvas = $('molCanvas');
molCanvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; lastY = e.clientY; molCanvas.setPointerCapture(e.pointerId); });
molCanvas.addEventListener('pointermove', function (e) {
  if (!dragging) return;
  rotY += (e.clientX - lastX) * 0.012; rotX += (e.clientY - lastY) * 0.012;
  rotX = Math.max(-1.2, Math.min(1.2, rotX));
  lastX = e.clientX; lastY = e.clientY;
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
  molCanvas.addEventListener(ev, function () { dragging = false; });
});
showMolecule('H2O');
(function animateMol() { drawMolecule(); requestAnimationFrame(animateMol); })();

/* ---------- 3. REACTION PLAYER ---------- */
// Each atom: el, start [x,y], mid [x,y], end [x,y]. Canvas is 520 x 320.
var REACTIONS = {
  water: {
    title: 'Hydrogen + Oxygen → Water', tags: 'foundation hsc1-ch4', tagLabels: ['Foundation', 'HSC 1st · Ch 4 — Chemical Changes'],
    equation: '2H₂ + O₂ → 2H₂O',
    steps: [
      'Step 1 — Reactants: 2 hydrogen molecules (H₂) and 1 oxygen molecule (O₂).',
      'Step 2 — Bonds break: the H–H and O–O bonds break. The atoms move apart.',
      'Step 3 — New bonds form: the atoms join in a new way. Now there are 2 water molecules (H₂O).'
    ],
    why: 'Why it happens: hydrogen and oxygen share electrons and make new, stable bonds. Energy is released, and water is formed. No atoms are lost — 4 hydrogen and 2 oxygen atoms are on both sides.',
    counts: [['H', 4, 4], ['O', 2, 2]],
    startBonds: [[0, 1], [2, 3], [4, 5]],
    endBonds: [[4, 0], [4, 1], [5, 2], [5, 3]],
    atoms: [
      { e: 'H', s: [80, 110], m: [70, 60], f: [105, 165] },
      { e: 'H', s: [130, 110], m: [170, 60], f: [175, 165] },
      { e: 'H', s: [80, 220], m: [70, 260], f: [325, 165] },
      { e: 'H', s: [130, 220], m: [170, 260], f: [395, 165] },
      { e: 'O', s: [300, 130], m: [300, 90], f: [140, 120] },
      { e: 'O', s: [360, 130], m: [360, 230], f: [360, 120] }
    ]
  },
  salt: {
    title: 'Sodium + Chlorine → Sodium chloride (table salt)', tags: 'foundation hsc1-ch3', tagLabels: ['Foundation', 'HSC 1st · Ch 3 — Ionic bonding'],
    equation: '2Na + Cl₂ → 2NaCl  (in short form: Na + Cl → NaCl)',
    steps: [
      'Step 1 — Reactants: 2 sodium atoms (Na) and 1 chlorine molecule (Cl₂).',
      'Step 2 — Electrons move: each sodium atom gives one electron to a chlorine atom.',
      'Step 3 — New bonds form: Na⁺ and Cl⁻ attract each other. Now there are 2 units of salt (NaCl).'
    ],
    why: 'Why it happens: sodium gives one electron to chlorine. Sodium becomes Na⁺ and chlorine becomes Cl⁻. Opposite charges attract, so they join as sodium chloride — table salt.',
    counts: [['Na', 2, 2], ['Cl', 2, 2]],
    startBonds: [[2, 3]],
    endBonds: [[0, 2], [1, 3]],
    atoms: [
      { e: 'Na', s: [100, 110], m: [80, 70], f: [120, 150] },
      { e: 'Na', s: [100, 220], m: [80, 250], f: [330, 150] },
      { e: 'Cl', s: [300, 130], m: [300, 90], f: [180, 150] },
      { e: 'Cl', s: [360, 130], m: [360, 230], f: [390, 150] }
    ]
  },
  neutral: {
    title: 'Hydrochloric acid + Sodium hydroxide → Salt + Water', tags: 'foundation hsc1-ch4', tagLabels: ['Foundation', 'HSC 1st · Ch 4 — Acids & bases'],
    equation: 'HCl + NaOH → NaCl + H₂O',
    steps: [
      'Step 1 — Reactants: 1 HCl molecule and 1 NaOH unit.',
      'Step 2 — Bonds break: the atoms move apart and regroup.',
      'Step 3 — New bonds form: H and OH make water (H₂O). Na and Cl make salt (NaCl).'
    ],
    why: 'Why it happens: this is neutralisation. The H from the acid and the OH from the base join and make water. The Na and Cl that are left make salt. The acid and the base cancel each other out.',
    counts: [['H', 2, 2], ['Cl', 1, 1], ['Na', 1, 1], ['O', 1, 1]],
    startBonds: [[0, 1], [2, 3], [3, 4]],
    endBonds: [[2, 1], [3, 0], [3, 4]],
    atoms: [
      { e: 'H', s: [80, 140], m: [70, 70], f: [305, 175] },
      { e: 'Cl', s: [140, 140], m: [170, 70], f: [180, 160] },
      { e: 'Na', s: [320, 110], m: [320, 70], f: [120, 160] },
      { e: 'O', s: [370, 150], m: [370, 230], f: [340, 130] },
      { e: 'H', s: [420, 110], m: [430, 230], f: [375, 175] }
    ]
  }
};
var currentRxn = 'water';
var rxnT = 0; // 0 = reactants, 0.5 = atoms apart, 1 = products
var rxnPlaying = false;

function lerp(a, b, t) { return a + (b - a) * t; }
function posAt(atom, t) {
  if (t < 0.5) { var u = t / 0.5; return [lerp(atom.s[0], atom.m[0], u), lerp(atom.s[1], atom.m[1], u)]; }
  var v = (t - 0.5) / 0.5; return [lerp(atom.m[0], atom.f[0], v), lerp(atom.m[1], atom.f[1], v)];
}
function drawReaction() {
  var c = $('rxnCanvas');
  if (!c) return;
  var ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  var r = REACTIONS[currentRxn];
  var pts = r.atoms.map(function (a) { return posAt(a, rxnT); });
  var bonds = rxnT < 0.35 ? r.startBonds : (rxnT > 0.65 ? r.endBonds : []);
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  bonds.forEach(function (b) {
    ctx.beginPath(); ctx.moveTo(pts[b[0]][0], pts[b[0]][1]); ctx.lineTo(pts[b[1]][0], pts[b[1]][1]); ctx.stroke();
  });
  pts.forEach(function (p, i) {
    var s = ATOM_STYLE[r.atoms[i].e];
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(p[0], p[1], s.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = s.text; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(r.atoms[i].e, p[0], p[1]);
  });
  ctx.textBaseline = 'alphabetic';
}
function showReaction(key) {
  currentRxn = key; rxnT = 0; rxnPlaying = false;
  $('playBtn').disabled = false; $('playBtn').textContent = '▶ Play reaction';
  var r = REACTIONS[key];
  document.querySelectorAll('#reactionButtons .btn').forEach(function (b) {
    var on = b.getAttribute('data-rxn') === key;
    b.classList.toggle('active', on); b.classList.toggle('secondary', !on);
  });
  $('rxnTitle').textContent = r.title;
  renderTags('rxnTags', r.tagLabels);
  $('rxnEquation').innerHTML = '<strong>' + r.equation + '</strong>';
  $('rxnWhy').textContent = r.why;
  var steps = $('rxnSteps'); steps.innerHTML = '';
  r.steps.forEach(function (s, i) {
    steps.appendChild(el('span', 'step-pill' + (i === 0 ? ' on' : ''), 'Step ' + (i + 1)));
  });
  $('rxnStepText').textContent = r.steps[0];
  $('rxnProgress').style.width = '0%';
  var tbody = $('rxnCountBody'); tbody.innerHTML = '';
  r.counts.forEach(function (row) {
    var tr = document.createElement('tr');
    var ok = row[1] === row[2];
    tr.innerHTML = '<td>' + row[0] + '</td><td>' + row[1] + '</td><td>' + row[2] + '</td><td class="' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'Yes — balanced' : 'No') + '</td>';
    tbody.appendChild(tr);
  });
  drawReaction();
}
function updateRxnStep() {
  var r = REACTIONS[currentRxn];
  var idx = rxnT < 0.35 ? 0 : (rxnT < 0.7 ? 1 : 2);
  document.querySelectorAll('#rxnSteps .step-pill').forEach(function (p, i) { p.classList.toggle('on', i === idx); });
  $('rxnStepText').textContent = r.steps[idx];
  $('rxnProgress').style.width = Math.round(rxnT * 100) + '%';
}
var rxnBtnBox = $('reactionButtons');
Object.keys(REACTIONS).forEach(function (key) {
  var b = el('button', 'btn secondary', REACTIONS[key].title);
  b.setAttribute('data-rxn', key);
  b.setAttribute('data-tags', REACTIONS[key].tags);
  b.addEventListener('click', function () { showReaction(key); });
  rxnBtnBox.appendChild(b);
});
$('playBtn').addEventListener('click', function () {
  if (rxnPlaying) return;
  if (rxnT >= 1) { rxnT = 0; }
  rxnPlaying = true; $('playBtn').disabled = true; $('playBtn').textContent = 'Playing…';
  var start = null;
  function tick(ts) {
    if (start === null) start = ts;
    rxnT = Math.min(1, (ts - start) / 6000);
    drawReaction(); updateRxnStep();
    if (rxnT < 1 && rxnPlaying) { requestAnimationFrame(tick); }
    else { rxnPlaying = false; $('playBtn').disabled = false; $('playBtn').textContent = '▶ Play again'; }
  }
  requestAnimationFrame(tick);
});
$('resetBtn').addEventListener('click', function () { showReaction(currentRxn); });
showReaction('water');

/* ---------- 4. PERIODIC TABLE (first 20) ---------- */
var ELEMENTS = [
  { n: 1, s: 'H', name: 'Hydrogen', g: 1, p: 1, cat: 'nonmetal', use: 'Fuel, and in water (H₂O). The lightest element.' },
  { n: 2, s: 'He', name: 'Helium', g: 18, p: 1, cat: 'noble', use: 'Fills balloons. It does not burn.' },
  { n: 3, s: 'Li', name: 'Lithium', g: 1, p: 2, cat: 'metal', use: 'Phone and laptop batteries.' },
  { n: 4, s: 'Be', name: 'Beryllium', g: 2, p: 2, cat: 'metal', use: 'Very light metal, used in special alloys.' },
  { n: 5, s: 'B', name: 'Boron', g: 13, p: 2, cat: 'metalloid', use: 'Glass, and some cleaning products.' },
  { n: 6, s: 'C', name: 'Carbon', g: 14, p: 2, cat: 'nonmetal', use: 'In all living things. Also in diamonds and pencils (graphite).' },
  { n: 7, s: 'N', name: 'Nitrogen', g: 15, p: 2, cat: 'nonmetal', use: 'Most of the air is nitrogen (about 78%). Used in fertilisers.' },
  { n: 8, s: 'O', name: 'Oxygen', g: 16, p: 2, cat: 'nonmetal', use: 'We breathe it in. It is in water (H₂O).' },
  { n: 9, s: 'F', name: 'Fluorine', g: 17, p: 2, cat: 'nonmetal', use: 'In toothpaste (as fluoride) to protect teeth.' },
  { n: 10, s: 'Ne', name: 'Neon', g: 18, p: 2, cat: 'noble', use: 'Bright lights and signs.' },
  { n: 11, s: 'Na', name: 'Sodium', g: 1, p: 3, cat: 'metal', use: 'In table salt (NaCl).' },
  { n: 12, s: 'Mg', name: 'Magnesium', g: 2, p: 3, cat: 'metal', use: 'In green leaves (chlorophyll) and light metals.' },
  { n: 13, s: 'Al', name: 'Aluminium', g: 13, p: 3, cat: 'metal', use: 'Drink cans, foil, and aeroplanes.' },
  { n: 14, s: 'Si', name: 'Silicon', g: 14, p: 3, cat: 'metalloid', use: 'In sand, glass, and computer chips.' },
  { n: 15, s: 'P', name: 'Phosphorus', g: 15, p: 3, cat: 'nonmetal', use: 'In matches, fertilisers, and our bones.' },
  { n: 16, s: 'S', name: 'Sulfur', g: 16, p: 3, cat: 'nonmetal', use: 'In fertilisers and some medicines.' },
  { n: 17, s: 'Cl', name: 'Chlorine', g: 17, p: 3, cat: 'nonmetal', use: 'In table salt (NaCl) and in cleaning water.' },
  { n: 18, s: 'Ar', name: 'Argon', g: 18, p: 3, cat: 'noble', use: 'In light bulbs. It does not react easily.' },
  { n: 19, s: 'K', name: 'Potassium', g: 1, p: 4, cat: 'metal', use: 'In bananas and fertilisers. Our body needs it.' },
  { n: 20, s: 'Ca', name: 'Calcium', g: 2, p: 4, cat: 'metal', use: 'In our bones and teeth, and in milk.' }
];
var ptable = $('ptable');
ELEMENTS.forEach(function (e) {
  var b = el('button', 'el ' + e.cat);
  b.style.gridColumn = e.g; b.style.gridRow = e.p;
  b.innerHTML = '<span class="num">' + e.n + '</span><span class="sym">' + e.s + '</span><span class="name">' + e.name + '</span>';
  b.addEventListener('click', function () {
    document.querySelectorAll('.el').forEach(function (x) { x.classList.remove('selected'); });
    b.classList.add('selected');
    $('element-info').innerHTML =
      '<h3>' + e.name + ' (' + e.s + ')</h3>' +
      '<p>Atomic number: <strong>' + e.n + '</strong> — that means <strong>' + e.n + ' protons</strong> in the nucleus.</p>' +
      '<p>In a neutral atom, it also has <strong>' + e.n + ' electrons</strong>.</p>' +
      '<p>Simple use: ' + e.use + '</p>';
  });
  ptable.appendChild(b);
});

/* ---------- 5. FIND BY HSC CHAPTER (filter) ---------- */
var FILTER_LABELS = {
  all: 'Showing everything. Chapter names follow the NCTB HSC Chemistry books (1st and 2nd paper).',
  foundation: 'Showing Foundation (SSC basics) — start here if chemistry is new for you. Tap All to see everything again.',
  'hsc1-ch2': 'Showing HSC 1st Paper · Ch 2 — Qualitative Chemistry (atoms first). Tap All to see everything again.',
  'hsc1-ch3': 'Showing HSC 1st Paper · Ch 3 — Periodic Properties & Chemical Bonding. Tap All to see everything again.',
  'hsc1-ch4': 'Showing HSC 1st Paper · Ch 4 — Chemical Changes. Tap All to see everything again.',
  'hsc2-ch2': 'Showing HSC 2nd Paper · Ch 2 — Organic Chemistry. Tap All to see everything again.'
};
function matchesFilter(tags, filter) {
  return filter === 'all' || (' ' + (tags || '') + ' ').indexOf(' ' + filter + ' ') !== -1;
}
function applyFilter(filter) {
  if (!FILTER_LABELS[filter]) filter = 'all';
  document.querySelectorAll('.filter-btn').forEach(function (b) {
    var on = b.getAttribute('data-filter') === filter;
    b.classList.toggle('active', on);
    b.classList.toggle('secondary', !on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  // tagged lessons, cards and the periodic-table section
  document.querySelectorAll('.tagged').forEach(function (node) {
    node.classList.toggle('is-hidden', !matchesFilter(node.getAttribute('data-tags'), filter));
  });
  // molecule buttons: hide non-matching, keep a visible molecule selected
  var firstMol = null, molVisible = false;
  document.querySelectorAll('#moleculeButtons .btn').forEach(function (b) {
    var show = matchesFilter(b.getAttribute('data-tags'), filter);
    b.classList.toggle('is-hidden', !show);
    if (show && !firstMol) firstMol = b.getAttribute('data-mol');
    if (show && b.getAttribute('data-mol') === currentMol) molVisible = true;
  });
  if (firstMol && !molVisible) showMolecule(firstMol);
  // reaction buttons: same idea
  var firstRxn = null, rxnVisible = false;
  document.querySelectorAll('#reactionButtons .btn').forEach(function (b) {
    var show = matchesFilter(b.getAttribute('data-tags'), filter);
    b.classList.toggle('is-hidden', !show);
    if (show && !firstRxn) firstRxn = b.getAttribute('data-rxn');
    if (show && b.getAttribute('data-rxn') === currentRxn) rxnVisible = true;
  });
  if (firstRxn && !rxnVisible) showReaction(firstRxn);
  // whole sections: hide when nothing inside matches
  $('why').classList.toggle('is-hidden', filter !== 'all');
  var learnVisible = false;
  document.querySelectorAll('#learn > .tagged').forEach(function (node) {
    if (!node.classList.contains('is-hidden')) learnVisible = true;
  });
  $('learn').classList.toggle('is-hidden', !learnVisible);
  $('viewer').classList.toggle('is-hidden', !firstMol);
  $('reactions').classList.toggle('is-hidden', !firstRxn);
  $('filterStatus').textContent = FILTER_LABELS[filter];
  try {
    var url = filter === 'all' ? location.pathname : location.pathname + '?chapter=' + filter;
    history.replaceState(null, '', url);
  } catch (e) { /* file:// or old browser: filter still works */ }
}
document.querySelectorAll('.filter-btn').forEach(function (b) {
  b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter')); });
});
(function initFilter() {
  var m = /[?&]chapter=([a-z0-9-]+)/.exec(location.search);
  if (m && FILTER_LABELS[m[1]] && m[1] !== 'all') applyFilter(m[1]);
})();
