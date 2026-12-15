'use strict';

const STORE_KEY = 'migym.v1';
const DAY_ORDER = ['A', 'B', 'C'];

const svg = (d, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24">${d}</svg>`;
const ICON = {
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  chev: svg('<path d="M9 6l6 6-6 6"/>', 'i chev'),
  prev: svg('<path d="M15 6l-6 6 6 6"/>'),
  next: svg('<path d="M9 6l6 6-6 6"/>'),
  spin: svg('<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'),
  folder: svg('<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>'),
  clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  play: svg('<path d="M7 5l12 7-12 7z"/>'),
  trophy: svg('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4.5a2.5 2.5 0 0 0 2.6 3.5M17 6h2.5a2.5 2.5 0 0 1-2.6 3.5"/>'),
  swap: svg('<path d="M7 7h12l-3-3M17 17H5l3 3"/>'),
};

const $ = (sel) => document.querySelector(sel);

// ---------- Fechas ----------
function pad(n) { return String(n).padStart(2, '0'); }
function todayISO(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function daysBetween(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); }
function mondayOf(iso) { const d = parseISO(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return todayISO(d); }
function fmtDate(iso, opts = { day: 'numeric', month: 'short' }) { return parseISO(iso).toLocaleDateString('es-ES', opts); }
function fmtClock(sec) { return `${Math.floor(sec / 60)}:${pad(sec % 60)}`; }
function fmtRest(sec) { return sec % 60 ? `${fmtClock(sec)} min` : sec >= 60 ? `${sec / 60} min` : `${sec} s`; }
function fmtKg(n) { return Number(n).toLocaleString('es-ES', { maximumFractionDigits: 2 }); }
function num(v) { return Number(String(v).replace(',', '.')) || 0; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());

// ---------- Estado guardado ----------
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* almacenamiento no disponible */ }
  return null;
}
let state = load() || { startDate: todayISO(), sessions: [], draft: null };
state.flex = state.flex || [];
state.medidas = state.medidas || [];
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch (e) { toast('No se ha podido guardar'); }
}

// Estado de la interfaz (no se guarda). open: ejercicio desplegado (null = el que toca).
const ui = { tab: 'hoy', pickedDay: null, open: null, calMonth: null, progEx: null, guia: 'ejercicios', feel: null, rutina: 0, metric: 'peso' };

// ---------- Plan ----------
function weekOf(iso) { return Math.max(1, Math.floor(daysBetween(state.startDate, iso) / 7) + 1); }
function phaseIndex(week) { return week <= 4 ? 0 : week <= 8 ? 1 : 2; }
function currentWeek() { return weekOf(todayISO()); }

function schemeFor(exId, phase, week) {
  const ex = DATA.ejercicios[exId];
  const s = { ...DATA.fases[phase].esquema[ex.cat] };
  // La primera semana, una serie menos en los compuestos para no acabar con agujetas brutales.
  if (week === 1 && ex.cat === 'compuesto') s.series = Math.max(2, s.series - 1);
  return s;
}

const getEx = (id) => DATA.ejercicios[id] || DATA.flex[id];

const repsText = (ex, s) => `${s.series} × ${s.min}-${s.max}${ex.tipo === 'tiempo' ? ' s' : ''}`;
function schemeText(ex, s) {
  let t = `${repsText(ex, s)}${ex.lado ? ' por lado' : ''}`;
  if (s.rir !== '-') t += ` · RIR ${s.rir}`;
  return t;
}
function schemeChips(ex, s) {
  return `<div class="chips">
    <span class="chip solid">${repsText(ex, s)}${ex.lado ? ' /lado' : ''}</span>
    ${s.rir !== '-' ? `<span class="chip">RIR ${s.rir}</span>` : ''}
    <span class="chip soft">${ICON.clock}${fmtRest(s.descanso)}</span>
  </div>`;
}

function sessionsSorted() {
  return [...state.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.finishedAt - a.finishedAt);
}

function nextDay() {
  const last = sessionsSorted()[0];
  return last ? DAY_ORDER[(DAY_ORDER.indexOf(last.day) + 1) % DAY_ORDER.length] : 'A';
}

function lastPerformance(exId) {
  for (const s of sessionsSorted()) {
    const sets = (s.sets[exId] || []).filter((x) => x.done && num(x.reps) > 0);
    if (sets.length) return { date: s.date, sets };
  }
  return null;
}

function describeSets(ex, sets) {
  const reps = sets.map((x) => num(x.reps)).join(', ');
  if (ex.tipo === 'tiempo') return `${reps} s`;
  if (ex.tipo === 'corporal') return `${reps} reps`;
  const kgs = sets.map((x) => num(x.kg));
  if (kgs.every((k) => k === kgs[0])) return `${fmtKg(kgs[0])} kg × ${reps}`;
  return sets.map((x) => `${fmtKg(num(x.kg))}×${num(x.reps)}`).join(', ');
}

// Compara con la última vez y propone qué hacer hoy.
function suggestion(exId, s) {
  const ex = DATA.ejercicios[exId];
  const last = lastPerformance(exId);
  if (!last) {
    if (ex.tipo === 'peso') {
      return { advice: ex.asistida
        ? 'Primera vez: elige una asistencia con la que llegues al rango con buena técnica.'
        : 'Primera vez: empieza ligero y busca un peso con el que llegues al rango con buena técnica.' };
    }
    return { advice: 'Primera vez: céntrate en la técnica.' };
  }
  const reps = last.sets.map((x) => num(x.reps));
  const allTop = reps.length >= s.series && reps.every((r) => r >= s.max);
  const mostlyLow = reps.filter((r) => r < s.min).length > reps.length / 2;
  const text = `Última vez (${fmtDate(last.date)}): ${describeSets(ex, last.sets)}`;

  if (ex.tipo === 'peso') {
    const kgs = last.sets.map((x) => num(x.kg));
    const kg = ex.asistida ? Math.min(...kgs) : Math.max(...kgs);
    if (!kg && !ex.asistida) return { text, advice: 'Apunta el peso para que pueda sugerirte cuándo subir.' };
    const harder = ex.asistida ? Math.max(0, kg - ex.inc) : kg + ex.inc;
    const easier = ex.asistida ? kg + ex.inc : Math.max(0, kg - ex.inc);
    const unit = ex.porMano ? ' kg por mano' : ' kg';
    if (allTop) {
      return { text, up: true, kg: harder,
        advice: ex.asistida ? `¡Toca bajar la asistencia a ${fmtKg(harder)} kg!` : `¡Toca subir a ${fmtKg(harder)}${unit}!` };
    }
    if (mostlyLow) return { text, kg: easier, advice: `Costó llegar al rango: prueba con ${fmtKg(easier)}${unit}.` };
    return { text, kg, advice: `Mantén ${fmtKg(kg)}${unit} e intenta sumar 1 repetición por serie.` };
  }
  if (allTop) {
    const advice = ex.tipo === 'tiempo' ? '¡Aguanta 5 segundos más por serie!'
      : ex.nota ? '¡Pasa a una variante más difícil!' : '¡Suma 2 repeticiones o hazlas más lentas!';
    return { text, up: true, advice };
  }
  return { text, advice: ex.tipo === 'tiempo' ? 'Intenta sumar unos segundos.' : 'Intenta sumar 1 repetición por serie.' };
}

// ---------- Entrenamiento en curso ----------
function freshSets(id, phase, week) {
  const s = schemeFor(id, phase, week);
  const kg = suggestion(id, s).kg;
  return Array.from({ length: s.series }, () => ({ kg: kg === undefined ? '' : String(kg), reps: '', done: false }));
}

function startWorkout(day) {
  const date = todayISO();
  const week = weekOf(date);
  const phase = phaseIndex(week);
  const sets = {};
  for (const id of DATA.dias[day].ejercicios) sets[id] = freshSets(id, phase, week);
  const list = [...DATA.dias[day].ejercicios];
  state.draft = { day, date, week, phase, startedAt: Date.now(), list, orig: [...list], sets, warmup: [], stretch: [], cardio: false, prs: [] };
  ui.open = null;
  save();
  requestWakeLock();
  window.scrollTo(0, 0);
  render();
}

const exDone = (exId) => state.draft.sets[exId].every((x) => x.done);
// Ejercicios del entreno en curso (pueden haberse cambiado por alternativas).
const dayList = (d) => d.list || DATA.dias[d.day].ejercicios;
const currentEx = () => dayList(state.draft).find((id) => !exDone(id));

// Opciones para sustituir un ejercicio: el original del plan y sus alternativas, sin repetir los que ya están en el entreno.
function swapOptions(id) {
  const d = state.draft;
  const orig = (d.orig || dayList(d))[dayList(d).indexOf(id)];
  return [orig, ...(DATA.ejercicios[orig].alts || [])].filter((x) => x !== id && !dayList(d).includes(x));
}

function showSwap(id) {
  const d = state.draft;
  const opts = swapOptions(id);
  openModal('Cambiar ejercicio', `
    <p class="muted" style="margin:0 6px 10px">En lugar de <b>${DATA.ejercicios[id].nombre}</b>. Las series se guardan con el ejercicio que hagas.</p>
    <div class="card"><div class="steps">${opts.map((o, n) => `<div class="step">
      <span class="num">${n + 1}</span>
      <button type="button" class="step-main" data-action="swap" data-from="${id}" data-to="${o}">
        <h3>${DATA.ejercicios[o].nombre}</h3><p>${schemeText(DATA.ejercicios[o], schemeFor(o, d.phase, d.week))}</p>
        <span class="chip solid" style="margin-top:6px">Usar este</span>
      </button>
      <button type="button" class="thumb" data-action="swap" data-from="${id}" data-to="${o}" style="border:0;padding:0">${exerciseFigure(o)}</button>
    </div>`).join('')}</div></div>`);
}

function swapExercise(from, to) {
  const d = state.draft;
  if (d.sets[from].some((x) => x.done) && !confirm('Ya has marcado series de este ejercicio. ¿Cambiarlo igualmente? Se perderán.')) return;
  if (!d.list) { d.list = [...dayList(d)]; d.orig = [...d.list]; }
  d.list[d.list.indexOf(from)] = to;
  delete d.sets[from];
  d.sets[to] = freshSets(to, d.phase, d.week);
  ui.open = to;
  save();
  closeModal();
  render();
}

// ---------- Récords ----------
// Puntuación de una serie: [valor principal, repeticiones]. Mayor es mejor (en asistidas, menos asistencia).
function setScore(ex, set) {
  if (ex.tipo === 'peso') return [ex.asistida ? -num(set.kg) : num(set.kg), num(set.reps)];
  return [num(set.reps), 0];
}
const better = (a, b) => !b || a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
const validSet = (ex, set) => set.done && num(set.reps) > 0 && (ex.tipo !== 'peso' || ex.asistida || num(set.kg) > 0);

function bestOf(exId, sets) {
  const ex = DATA.ejercicios[exId];
  let best = null;
  for (const set of sets) {
    if (validSet(ex, set) && better(setScore(ex, set), best && setScore(ex, best))) best = set;
  }
  return best;
}

function recordOf(exId) {
  let rec = null;
  for (const s of [...state.sessions].sort((a, b) => a.date.localeCompare(b.date))) {
    const b = bestOf(exId, s.sets[exId] || []);
    if (b && (!rec || better(setScore(DATA.ejercicios[exId], b), setScore(DATA.ejercicios[exId], rec.set)))) rec = { set: b, date: s.date };
  }
  return rec;
}

function describeBest(ex, set) {
  if (ex.tipo === 'tiempo') return `${num(set.reps)} s`;
  if (ex.tipo === 'corporal') return `${num(set.reps)} reps`;
  return `${ex.asistida ? 'asist. ' : ''}${fmtKg(num(set.kg))} kg × ${num(set.reps)}`;
}

// Récords que supera el entreno en curso respecto al historial (solo si ya había marca previa).
function draftRecords(d) {
  return dayList(d).flatMap((id) => {
    const prev = recordOf(id);
    const now = bestOf(id, d.sets[id] || []);
    const ex = DATA.ejercicios[id];
    return prev && now && better(setScore(ex, now), setScore(ex, prev.set)) ? [{ id, set: now }] : [];
  });
}

function checkRecord(exId, set) {
  const d = state.draft;
  const ex = DATA.ejercicios[exId];
  d.prs = d.prs || [];
  const prev = recordOf(exId);
  if (d.prs.includes(exId) || !prev || !validSet(ex, set) || !better(setScore(ex, set), setScore(ex, prev.set))) return;
  d.prs.push(exId);
  save();
  toast(`¡Nuevo récord! ${ex.nombre}: ${describeBest(ex, set)}`);
}

function toggleSet(exId, i) {
  const d = state.draft;
  const set = d.sets[exId][i];
  const s = schemeFor(exId, d.phase, d.week);
  set.done = !set.done;
  if (set.done && !set.reps) set.reps = String(s.max);
  save();
  if (set.done) {
    startTimer(s.descanso);
    checkRecord(exId, set);
  }

  // Al completar un ejercicio, se despliega el siguiente.
  if (exDone(exId)) {
    ui.open = null;
    render();
    return;
  }
  const row = document.querySelector(`.set-row[data-ex="${exId}"][data-i="${i}"]`);
  row.classList.toggle('done', set.done);
  row.querySelector('.box').classList.toggle('on', set.done);
  row.querySelector('[data-field="reps"]').value = set.reps;
}

function finishModal() {
  const d = state.draft;
  const all = Object.values(d.sets).flat();
  const done = all.filter((x) => x.done).length;
  const prs = draftRecords(d);
  ui.feel = null;
  openModal('¿Qué tal ha ido?', `
    <p class="muted" style="margin:0 6px">Series hechas: ${done} de ${all.length}${d.cardio ? ' · cardio hecho' : ''}</p>
    ${prs.length ? `<div class="card" style="margin-top:10px"><h3>${ICON.trophy} Récords de hoy</h3>
      ${prs.map((r) => `<p>${DATA.ejercicios[r.id].nombre}: <b>${describeBest(DATA.ejercicios[r.id], r.set)}</b></p>`).join('')}</div>` : ''}
    <div class="feel">
      <button type="button" data-action="feel" data-v="facil">Fácil</button>
      <button type="button" data-action="feel" data-v="bien">Bien</button>
      <button type="button" data-action="feel" data-v="duro">Duro</button>
    </div>
    ${done ? '' : '<p class="muted" style="margin:6px">No has marcado ninguna serie. Puedes guardarlo igualmente.</p>'}
    <button type="button" class="btn" data-action="save-session">Guardar entrenamiento</button>
    <button type="button" class="btn ghost" data-action="close-modal">Seguir entrenando</button>
  `);
}

function saveSession() {
  const d = state.draft;
  const sets = {};
  for (const [id, list] of Object.entries(d.sets)) {
    const doneSets = list.filter((x) => x.done);
    if (doneSets.length) sets[id] = doneSets;
  }
  const prs = draftRecords(d).map((r) => r.id);
  state.sessions.push({
    id: Date.now().toString(36),
    date: d.date, day: d.day, week: d.week, phase: d.phase,
    sets, cardio: d.cardio, feel: ui.feel, prs,
    minutes: Math.round((Date.now() - d.startedAt) / 60000),
    finishedAt: Date.now(),
  });
  state.draft = null;
  ui.pickedDay = null;
  save();
  stopTimer();
  releaseWakeLock();
  closeModal();
  window.scrollTo(0, 0);
  render();
  const streak = weekStreak();
  toast(prs.length ? `¡Guardado con ${prs.length} récord${prs.length > 1 ? 's' : ''}!`
    : streak > 1 ? `¡Guardado! Racha de ${streak} semanas` : '¡Entrenamiento guardado!');
}

// ---------- Temporizador de descanso ----------
const timer = { end: 0, total: 0, id: null, hide: null };
const RING = 94.25;
let audioCtx = null;

function unlockAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { /* sin audio */ }
}

function beep() {
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  [0, 0.22, 0.44].forEach((delay, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = i === 2 ? 1320 : 880;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    gain.gain.setValueAtTime(0.0001, t + delay);
    gain.gain.exponentialRampToValueAtTime(0.35, t + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.18);
    osc.start(t + delay);
    osc.stop(t + delay + 0.2);
  });
}

function startTimer(sec) {
  unlockAudio();
  clearTimeout(timer.hide);
  timer.total = sec;
  timer.end = Date.now() + sec * 1000;
  $('#timer').hidden = false;
  $('#timer').classList.remove('finished');
  $('.timer-label').textContent = 'Descanso';
  document.body.classList.add('timer-on');
  clearInterval(timer.id);
  timer.id = setInterval(tick, 250);
  tick();
}

function tick() {
  const left = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
  $('#timer-time').textContent = fmtClock(left);
  $('#timer-ring').style.strokeDashoffset = String(RING * (1 - (timer.total ? left / timer.total : 0)));
  if (left > 0) return;
  clearInterval(timer.id);
  timer.id = null;
  $('#timer').classList.add('finished');
  $('.timer-label').textContent = '¡Siguiente serie!';
  beep();
  timer.hide = setTimeout(stopTimer, 5000);
}

function addTime() {
  if (!timer.id) { startTimer(15); return; }
  timer.end += 15000;
  timer.total += 15;
  tick();
}

function stopTimer() {
  clearInterval(timer.id);
  clearTimeout(timer.hide);
  timer.id = null;
  $('#timer').hidden = true;
  document.body.classList.remove('timer-on');
}

// Mantener la pantalla encendida mientras se entrena (si el navegador lo permite).
let wakeLock = null;
async function requestWakeLock() {
  try { if ('wakeLock' in navigator && state.draft) wakeLock = await navigator.wakeLock.request('screen'); }
  catch (e) { /* no disponible */ }
}
function releaseWakeLock() {
  try { if (wakeLock) wakeLock.release(); } catch (e) { /* ya liberado */ }
  wakeLock = null;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.draft) requestWakeLock();
});

// ---------- Progreso ----------
function weekCounts() {
  const counts = {};
  for (const s of state.sessions) {
    const k = mondayOf(s.date);
    counts[k] = (counts[k] || 0) + 1;
  }
  return counts;
}

// Semanas seguidas cumpliendo los días objetivo. La semana actual cuenta solo si ya está cumplida.
function weekStreak() {
  const counts = weekCounts();
  const target = DATA.diasSemana;
  const d = parseISO(mondayOf(todayISO()));
  let streak = (counts[todayISO(d)] || 0) >= target ? 1 : 0;
  for (;;) {
    d.setDate(d.getDate() - 7);
    if ((counts[todayISO(d)] || 0) >= target) streak++;
    else break;
  }
  return streak;
}

function exerciseHistory(exId) {
  const ex = DATA.ejercicios[exId];
  return [...state.sessions]
    .sort((a, b) => a.date.localeCompare(b.date) || a.finishedAt - b.finishedAt)
    .filter((s) => s.sets[exId])
    .map((s) => {
      const sets = s.sets[exId];
      let value;
      if (ex.tipo === 'peso') {
        const kgs = sets.map((x) => num(x.kg));
        value = ex.asistida ? Math.min(...kgs) : Math.max(...kgs);
      } else {
        value = Math.max(...sets.map((x) => num(x.reps)));
      }
      return { date: s.date, value, sets };
    });
}

function chartSVG(points) {
  const W = 320, H = 150, L = 34, R = 10, T = 12, B = 22;
  const vals = points.map((p) => p.value);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 1; max += 1; }
  const x = (i) => L + (points.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (points.length - 1));
  const y = (v) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución">
    <line class="grid" x1="${L}" x2="${W - R}" y1="${y(max)}" y2="${y(max)}"/>
    <line class="grid" x1="${L}" x2="${W - R}" y1="${y(min)}" y2="${y(min)}"/>
    <text x="0" y="${y(max) + 4}">${fmtKg(max)}</text>
    <text x="0" y="${y(min) + 4}">${fmtKg(min)}</text>
    <path class="line" d="${path}"/>
    ${points.map((p, i) => `<circle class="dot" cx="${x(i)}" cy="${y(p.value)}" r="4"/>`).join('')}
    <text x="${points.length === 1 ? x(0) : L}" y="${H - 4}" text-anchor="${points.length === 1 ? 'middle' : 'start'}">${fmtDate(points[0].date)}</text>
    ${points.length > 1 ? `<text x="${W - R}" y="${H - 4}" text-anchor="end">${fmtDate(points[points.length - 1].date)}</text>` : ''}
  </svg>`;
}

// ---------- Piezas de vista ----------
const progress = (done, total, text = 'completados') => `<span class="progress">${ICON.spin}<b>${done}/${total}</b> ${text}</span>`;
const label = (text, extra = '') => `<div class="label">${ICON.folder}<span class="grow">${text}</span>${extra}</div>`;

// Paso numerado con miniatura del ejercicio que abre su ficha.
function exStep(id, n, sub) {
  const name = getEx(id).nombre;
  return `<div class="step">
    <span class="num">${n}</span>
    <button type="button" class="step-main" data-action="ex-info" data-id="${id}"><h3>${name}</h3><p>${sub}</p></button>
    <button type="button" class="thumb" data-action="ex-info" data-id="${id}" aria-label="Ver ${name}" style="border:0;padding:0">${exerciseFigure(id)}</button>
  </div>`;
}

const textStep = (n, title, sub) => `<div class="step"><span class="num">${n}</span>
  <div class="step-main"><h3>${title}</h3><p>${sub}</p></div><span></span></div>`;

function weekStrip() {
  const today = todayISO();
  const monday = parseISO(mondayOf(today));
  const trained = new Set([...state.sessions, ...state.flex].map((s) => s.date));
  let html = '<div class="week-strip">';
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    const iso = todayISO(d);
    const dow = cap(d.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''));
    html += `<div class="${iso === today ? 'today' : ''} ${trained.has(iso) ? 'did' : ''}"><small>${dow}</small><b>${d.getDate()}</b></div>`;
  }
  return `${html}</div>`;
}

// ---------- Vistas ----------
function viewHoy() {
  if (state.draft) return viewWorkout();

  const week = currentWeek();
  const phase = phaseIndex(week);
  const day = ui.pickedDay || nextDay();
  const plan = DATA.dias[day];
  const thisWeek = weekCounts()[mondayOf(todayISO())] || 0;

  let html = weekStrip();
  html += label('Entreno de hoy',
    `<span class="chips">${DAY_ORDER.map((d) => `<button type="button" class="chip ${d === day ? 'on' : 'soft'}" data-action="pick-day" data-day="${d}">${d}</button>`).join('')}</span>`);

  html += `<div class="card">
    <div class="eyebrow">Semana ${week} · Fase ${DATA.fases[phase].nombre}</div>
    <h2 class="title">Día ${day} · ${plan.nombre}</h2>
    <div class="chips" style="margin-bottom:12px">
      <span class="chip solid">~60 min</span>
      <span class="chip">${plan.ejercicios.length} ejercicios</span>
      ${progress(thisWeek, DATA.diasSemana, 'esta semana')}
    </div>
    <div class="steps">
      ${plan.ejercicios.map((id, n) => exStep(id, n + 1, schemeText(DATA.ejercicios[id], schemeFor(id, phase, week)))).join('')}
      ${textStep(plan.ejercicios.length + 1, plan.cardio.nombre, plan.cardio.detalle[phase])}
    </div>
    <button type="button" class="btn" data-action="start" data-day="${day}">Empezar entrenamiento</button>
  </div>`;

  if (!state.sessions.length) {
    html += `<p class="muted" style="padding:4px 8px 0">Toca cualquier ejercicio para ver cómo se hace y qué músculos trabaja.</p>`;
  }
  return html;
}

function checkRow(action, i, done, title, sub) {
  return `<button type="button" class="list-row ${done ? 'done' : ''}" data-action="${action}" data-i="${i}">
    <span class="box ${done ? 'on' : ''}">${ICON.check}</span>
    <span class="grow"><b>${title}</b><br><span class="muted">${sub}</span></span>
  </button>`;
}

function exPanel(id) {
  const d = state.draft;
  const ex = DATA.ejercicios[id];
  const s = schemeFor(id, d.phase, d.week);
  const sug = suggestion(id, s);
  const list = d.sets[id];
  const hasKg = ex.tipo === 'peso';
  const kgHead = ex.asistida ? 'asist. kg' : ex.porMano ? 'kg/mano' : 'kg';
  const repHead = ex.tipo === 'tiempo' ? 'seg' : ex.lado ? 'reps/lado' : 'reps';
  return `<div class="ex-panel">
    <div class="hint ${sug.up ? 'up' : ''}">${sug.text ? `${sug.text}<br>` : ''}<b>${sug.advice}</b></div>
    ${ex.nota ? `<p class="muted" style="margin-top:8px">${ex.nota}</p>` : ''}
    <div class="sets">
      <div class="set-row set-head ${hasKg ? '' : 'no-kg'}"><span class="n">#</span>${hasKg ? `<span>${kgHead}</span>` : ''}<span>${repHead}</span><span></span></div>
      ${list.map((set, i) => `<div class="set-row ${hasKg ? '' : 'no-kg'} ${set.done ? 'done' : ''}" data-ex="${id}" data-i="${i}">
        <span class="n">${i + 1}</span>
        ${hasKg ? `<input type="text" inputmode="decimal" data-field="kg" value="${esc(set.kg)}" placeholder="kg" aria-label="Peso serie ${i + 1}">` : ''}
        <input type="text" inputmode="numeric" data-field="reps" value="${esc(set.reps)}" placeholder="${s.min}-${s.max}" aria-label="Repeticiones serie ${i + 1}">
        <button type="button" class="box ${set.done ? 'on' : ''}" data-action="toggle-set" aria-label="Marcar serie ${i + 1}">${ICON.check}</button>
      </div>`).join('')}
    </div>
    <div class="panel-actions">
      <button type="button" class="btn-small" data-action="add-set" data-id="${id}">+ Serie</button>
      ${list.length > 1 ? `<button type="button" class="btn-small" data-action="remove-set" data-id="${id}">− Serie</button>` : ''}
      <button type="button" class="btn-small" data-action="ex-info" data-id="${id}">Cómo se hace</button>
      ${swapOptions(id).length ? `<button type="button" class="btn-small" data-action="swap-menu" data-id="${id}">Cambiar</button>` : ''}
    </div>
  </div>`;
}

function viewWorkout() {
  const d = state.draft;
  const plan = DATA.dias[d.day];
  const current = currentEx();
  const open = ui.open === null ? current : ui.open;
  const list = dayList(d);
  const doneCount = list.filter(exDone).length;
  const started = new Date(d.startedAt);

  let html = `<div class="card">
    <div class="eyebrow">Día ${d.day} · Semana ${d.week} · Fase ${DATA.fases[d.phase].nombre}</div>
    <h2 class="title">${plan.nombre}</h2>
    <div class="chips">
      <span class="chip solid">${ICON.play}${d.date === todayISO() ? '' : `${fmtDate(d.date)} `}${pad(started.getHours())}:${pad(started.getMinutes())}</span>
      ${progress(doneCount, list.length)}
    </div>
  </div>`;

  html += `<div class="timeline">`;

  html += `<div class="tl-block"><span class="tl-label">Calentamiento · 8 min</span>
    <div class="card"><details ${d.warmup.length === DATA.calentamiento.length ? '' : 'open'}>
      <summary><span class="grow">${progress(d.warmup.length, DATA.calentamiento.length, 'hechos')}</span>${ICON.chev}</summary>
      ${DATA.calentamiento.map((w, i) => checkRow('toggle-warm', i, d.warmup.includes(i), `${w.nombre} · ${w.dosis}`, w.como)).join('')}
    </details></div></div>`;

  html += `<div class="tl-block"><span class="tl-label">Ejercicios</span><div class="card"><div class="steps">`;
  list.forEach((id, n) => {
    const ex = DATA.ejercicios[id];
    const swapped = d.orig && d.orig[n] !== id;
    const s = schemeFor(id, d.phase, d.week);
    const done = exDone(id);
    const isCur = id === current;
    html += `<div class="step ${done ? 'done' : ''} ${isCur ? 'current' : ''}" id="ex-${id}">
      <span><span class="num">${n + 1}</span>${isCur ? '<span class="now">En curso</span>' : ''}</span>
      <button type="button" class="step-main" data-action="toggle-open" data-id="${id}">
        <h3>${ex.nombre}</h3>${swapped ? `<p>en lugar de ${DATA.ejercicios[d.orig[n]].nombre}</p>` : ''}${id === open ? schemeChips(ex, s) : `<p>${schemeText(ex, s)}</p>`}
      </button>
      <span class="side"><span class="box ${done ? 'on' : ''}">${ICON.check}</span>${done ? `${d.sets[id].length} series` : ''}</span>
      ${id === open ? exPanel(id) : ''}
    </div>`;
  });
  html += `</div></div></div>`;

  html += `<div class="tl-block"><span class="tl-label">Cardio</span>
    <div class="card">${checkRow('toggle-cardio', 0, d.cardio, plan.cardio.nombre, plan.cardio.detalle[d.phase])}
    <p class="muted" style="margin-top:6px">${plan.cardio.como}</p></div></div>`;

  html += `<div class="tl-block"><span class="tl-label">Estiramientos · sin rebotes</span>
    <div class="card"><details open>
      <summary><span class="grow">${progress(d.stretch.length, DATA.estiramientos.length, 'hechos')}</span>${ICON.chev}</summary>
      ${DATA.estiramientos.map((e, i) => checkRow('toggle-stretch', i, d.stretch.includes(i), `${e.nombre} · ${e.dosis}`, e.como)).join('')}
    </details></div></div>`;

  html += `</div>
    <button type="button" class="btn" data-action="finish">Terminar entrenamiento</button>
    <button type="button" class="btn text" data-action="discard">Descartar</button>`;
  return html;
}

function viewPlan() {
  const week = currentWeek();
  const phase = phaseIndex(week);

  let html = label('Fases', `<span class="muted">semana ${week}</span>`);
  html += `<div class="card"><div class="steps">${DATA.fases.map((f, i) => `<div class="step ${i === phase ? 'current' : i < phase ? 'done' : ''}">
      <span><span class="num">${i + 1}</span>${i === phase ? '<span class="now">Ahora</span>' : ''}</span>
      <div class="step-main"><h3>${f.nombre}</h3><p>${f.resumen}</p></div>
      <span class="side">sem. ${f.semanas[0]}-${f.semanas[1]}</span>
    </div>`).join('')}</div>
    ${week > 12 ? '<p class="muted" style="margin-top:8px">Ciclo de 12 semanas completado: sigue con la fase 3 tras una semana de descarga, o renueva el plan.</p>' : ''}
  </div>`;

  const sc = DATA.fases[phase].esquema;
  const names = { compuesto: 'Principales', accesorio: 'Accesorios', core: 'Core', tiempo: 'Agarre (seg)' };
  html += `<div class="card"><h3>Series de esta fase</h3><table>
    <tr><th>Tipo</th><th>Series × reps</th><th>RIR</th><th>Descanso</th></tr>
    ${Object.entries(sc).map(([k, v]) => `<tr><td>${names[k]}</td><td>${v.series} × ${v.min}-${v.max}</td><td>${v.rir}</td><td>${fmtRest(v.descanso)}</td></tr>`).join('')}
  </table></div>`;

  html += label('Días');
  html += `<div class="grid2">${DAY_ORDER.map((k) => {
    const dd = DATA.dias[k];
    return `<button type="button" class="tile" data-action="day-info" data-day="${k}">
      <div class="art">${exerciseFigure(dd.ejercicios[0])}</div>
      <div><span class="muted">Día ${k}</span><h3>${dd.nombre}</h3></div>
      <span class="progress">${ICON.spin}<b>${dd.ejercicios.length}</b> ejercicios</span>
    </button>`;
  }).join('')}</div>`;

  html += label('Semana tipo');
  html += `<div class="card"><div class="week-plan">${DATA.semanaTipo.map(([d, a]) => `<span>${d}</span><span>${a}</span>`).join('')}</div>
    <p class="muted" style="margin-top:10px">Deja al menos un día entre sesiones y uno de descanso total.</p></div>`;
  return html;
}

function viewProgreso() {
  const total = state.sessions.length;
  const thisWeek = weekCounts()[mondayOf(todayISO())] || 0;
  let html = `<div class="stats">
    <div class="stat"><b>${total}</b><span>entrenamientos</span></div>
    <div class="stat"><b>${thisWeek}/${DATA.diasSemana}</b><span>esta semana</span></div>
    <div class="stat"><b>${weekStreak()}</b><span>semanas seguidas</span></div>
    <div class="stat"><b>${currentWeek()}</b><span>semana del plan</span></div>
  </div>`;

  // Calendario
  const today = todayISO();
  const m = ui.calMonth || new Date(parseISO(today).getFullYear(), parseISO(today).getMonth(), 1);
  ui.calMonth = m;
  const trained = {};
  for (const s of state.sessions) (trained[s.date] = trained[s.date] || []).push(s.day);
  const flexDays = new Set(state.flex.map((f) => f.date));
  const daysIn = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const offset = (new Date(m.getFullYear(), m.getMonth(), 1).getDay() + 6) % 7;
  let cells = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => `<div class="dow">${x}</div>`).join('');
  cells += '<div></div>'.repeat(offset);
  for (let day = 1; day <= daysIn; day++) {
    const iso = todayISO(new Date(m.getFullYear(), m.getMonth(), day));
    const t = trained[iso];
    const marks = (t || []).join('') + (flexDays.has(iso) ? 'F' : '');
    cells += `<div class="d ${t ? 'trained' : ''} ${flexDays.has(iso) ? 'flex' : ''} ${iso === today ? 'today' : ''}">${day}${marks ? `<small>${marks}</small>` : ''}</div>`;
  }
  html += `<div class="card">
    <div class="cal-head">
      <button type="button" class="icon-btn" data-action="cal-prev" aria-label="Mes anterior">${ICON.prev}</button>
      <h3>${cap(m.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}</h3>
      <button type="button" class="icon-btn" data-action="cal-next" aria-label="Mes siguiente">${ICON.next}</button>
    </div>
    <div class="cal">${cells}</div>
    <p class="muted" style="margin-top:8px">A, B, C: días de gym · F: flexibilidad</p>
  </div>`;

  html += viewMedidas();
  html += viewRecords();

  // Evolución por ejercicio
  const withHistory = Object.keys(DATA.ejercicios).filter((id) => state.sessions.some((s) => s.sets[id]));
  html += label('Evolución');
  html += `<div class="card">`;
  if (!withHistory.length) {
    html += `<p class="empty">Cuando registres entrenamientos verás aquí cómo progresas en cada ejercicio.</p>`;
  } else {
    if (!withHistory.includes(ui.progEx)) ui.progEx = withHistory[0];
    const ex = DATA.ejercicios[ui.progEx];
    const hist = exerciseHistory(ui.progEx);
    const what = ex.tipo === 'peso' ? (ex.asistida ? 'Asistencia en kg (menos es mejor)' : 'Peso máximo (kg)')
      : ex.tipo === 'tiempo' ? 'Mejor tiempo (s)' : 'Máximo de repeticiones';
    html += `<select id="prog-ex">${withHistory.map((id) => `<option value="${id}" ${id === ui.progEx ? 'selected' : ''}>${DATA.ejercicios[id].nombre}</option>`).join('')}</select>
      <p class="muted" style="margin-top:10px">${what}</p>
      ${chartSVG(hist)}
      <table><tr><th>Fecha</th><th>Series</th></tr>
      ${hist.slice(-6).reverse().map((h) => `<tr><td>${fmtDate(h.date)}</td><td>${esc(describeSets(ex, h.sets))}</td></tr>`).join('')}
      </table>`;
  }
  html += `</div>`;

  // Historial
  html += label('Historial', total ? `<span class="muted">${total}</span>` : '');
  if (!total) {
    html += `<div class="card empty">Aún no hay entrenamientos. ¡El primero es el más importante!</div>`;
  } else {
    const feelTxt = { facil: 'Fácil', bien: 'Bien', duro: 'Duro' };
    html += `<div class="card">${sessionsSorted().map((s) => {
      const n = Object.values(s.sets).flat().length;
      const prs = (s.prs || []).length;
      const extra = [`${n} series`, s.cardio ? 'cardio' : '', s.minutes ? `${s.minutes} min` : '', feelTxt[s.feel] || '',
        prs ? `${prs} récord${prs > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
      return `<button type="button" class="list-row" data-action="session-open" data-id="${esc(s.id)}">
        <span class="grow"><span class="muted">${cap(fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</span><br>
        <b>Día ${esc(s.day)} · ${DATA.dias[s.day]?.nombre ?? ''}</b><br><span class="muted">${extra}</span></span>${ICON.chev}
      </button>`;
    }).join('')}</div>`;
  }
  return html;
}

// ---------- Medidas corporales ----------
// Se guardan solo en este dispositivo, como el resto de datos.
const METRICS = [
  ['peso', 'Peso', 'kg'], ['grasa', 'Grasa', '%'], ['musculo', 'Músculo', 'kg'],
  ['cintura', 'Cintura', 'cm'], ['cadera', 'Cadera', 'cm'], ['muslo', 'Muslo', 'cm'], ['brazo', 'Brazo', 'cm'],
];
const medidasSorted = () => [...state.medidas].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

function viewMedidas() {
  const all = medidasSorted();
  let html = label('Medidas', `<button type="button" class="btn-small" data-action="add-measure">+ Añadir</button>`);
  if (!all.length) {
    return `${html}<div class="card empty">Apunta tu peso, % de grasa o perímetros (por ejemplo, los del estudio del gimnasio) para ver cómo evolucionan.<br><br><span class="small">Solo se guardan en este dispositivo.</span></div>`;
  }
  const used = METRICS.filter(([k]) => all.some((m) => m[k] !== undefined));
  if (!used.some(([k]) => k === ui.metric)) ui.metric = used[0][0];
  const [key, name, unit] = METRICS.find(([k]) => k === ui.metric);
  const points = all.filter((m) => m[key] !== undefined).map((m) => ({ date: m.date, value: m[key] }));
  const last = points[points.length - 1];
  const diff = last.value - points[0].value;

  html += `<div class="card">
    <div class="chips" style="margin-bottom:12px">${used.map(([k, n]) => `<button type="button" class="chip ${k === key ? 'on' : 'soft'}" data-action="pick-metric" data-v="${k}">${n}</button>`).join('')}</div>
    <div class="stat" style="box-shadow:none;padding:0"><b>${fmtKg(last.value)} <span style="font-size:20px">${unit}</span></b>
      <span>${name} · ${fmtDate(last.date)}${points.length > 1 ? ` · ${diff > 0 ? '+' : diff < 0 ? '−' : ''}${fmtKg(Math.abs(Math.round(diff * 10) / 10))} ${unit} desde ${fmtDate(points[0].date)}` : ''}</span></div>
    ${chartSVG(points)}
    <details style="margin-top:10px"><summary><span class="grow muted">Todas las mediciones (${all.length})</span>${ICON.chev}</summary>
      ${all.slice().reverse().map((m) => `<button type="button" class="list-row" data-action="measure-delete" data-id="${esc(m.id)}">
        <span class="grow"><b>${fmtDate(m.date, { day: 'numeric', month: 'short', year: 'numeric' })}</b><br>
        <span class="muted">${METRICS.filter(([k]) => m[k] !== undefined).map(([k, n, u]) => `${n} ${fmtKg(m[k])} ${u}`).join(' · ')}</span></span>
        <span class="muted small">Borrar</span>
      </button>`).join('')}
    </details>
    <p class="muted" style="margin-top:8px">Solo se guardan en este dispositivo.</p>
  </div>`;
  return html;
}

function showMeasureForm() {
  openModal('Nueva medición', `
    <div class="card">
      <label class="muted" for="m-date">Fecha</label>
      <input type="date" id="m-date" value="${todayISO()}" style="margin:6px 0 14px">
      <div class="measure-grid">
        ${METRICS.map(([k, n, u]) => `<label><span class="muted">${n} (${u})</span>
          <input type="text" inputmode="decimal" id="m-${k}" placeholder="—"></label>`).join('')}
      </div>
      <p class="muted" style="margin-top:10px">Rellena solo lo que tengas. Mide siempre en las mismas condiciones (por ejemplo, por la mañana en ayunas).</p>
      <p id="m-error" class="small" style="color:var(--dot);margin-top:6px" hidden>Rellena al menos un valor.</p>
    </div>
    <button type="button" class="btn" data-action="save-measure">Guardar</button>
  `);
}

function saveMeasure() {
  const entry = { id: Date.now().toString(36), date: $('#m-date').value || todayISO() };
  for (const [k] of METRICS) {
    const raw = $(`#m-${k}`).value.trim();
    if (raw && num(raw) > 0) entry[k] = num(raw);
  }
  if (Object.keys(entry).length === 2) { $('#m-error').hidden = false; return; }
  state.medidas.push(entry);
  save();
  closeModal();
  render();
  toast('Medición guardada');
}

function viewRecords() {
  const recs = Object.keys(DATA.ejercicios)
    .map((id) => ({ id, rec: recordOf(id) }))
    .filter((r) => r.rec)
    .sort((a, b) => b.rec.date.localeCompare(a.rec.date));
  let html = label('Récords', recs.length ? `<span class="muted">${recs.length}</span>` : '');
  if (!recs.length) return `${html}<div class="card empty">Tus mejores marcas aparecerán aquí. Cuando superes una durante el entreno, te avisaré.</div>`;
  const recent = todayISO(new Date(Date.now() - 7 * 86400000));
  html += `<div class="card">${recs.map(({ id, rec }) => `<button type="button" class="list-row" data-action="ex-info" data-id="${id}">
      <span class="grow"><b>${DATA.ejercicios[id].nombre}</b><br><span class="muted">${fmtDate(rec.date)}</span></span>
      ${rec.date >= recent && state.sessions.some((x) => x.date === rec.date && (x.prs || []).includes(id)) ? '<span class="chip solid">Nuevo</span>' : ''}
      <span style="white-space:nowrap">${describeBest(DATA.ejercicios[id], rec.set)}</span>
    </button>`).join('')}</div>`;
  return html;
}

function viewGuia() {
  const tabs = [['ejercicios', 'Ejercicios'], ['peso', 'Peso'], ['glosario', 'Glosario'], ['consejos', 'Consejos']];
  let html = `<div class="segmented">${tabs.map(([k, l]) => `<button type="button" class="${ui.guia === k ? 'on' : ''}" data-action="guia-tab" data-v="${k}">${l}</button>`).join('')}</div>`;

  if (ui.guia === 'ejercicios') {
    const groups = {};
    for (const [id, ex] of Object.entries(DATA.ejercicios)) (groups[ex.grupo] = groups[ex.grupo] || []).push(id);
    for (const [g, ids] of Object.entries(groups)) {
      html += label(g, `<span class="muted">${ids.length}</span>`);
      html += `<div class="grid2">${ids.map((id) => {
        const ex = DATA.ejercicios[id];
        return `<button type="button" class="tile" data-action="ex-info" data-id="${id}">
          <div class="art">${exerciseFigure(id)}</div>
          <h3>${ex.nombre}</h3>
          <span class="muted" style="font-size:13px">${ex.prim.map((m) => DATA.musculos[m]).join(', ')}</span>
        </button>`;
      }).join('')}</div>`;
    }
    for (const [title, list] of [['Calentamiento', DATA.calentamiento], ['Estiramientos', DATA.estiramientos]]) {
      html += label(title);
      html += `<div class="card">${list.map((w) => `<div class="list-row"><span class="grow"><b>${w.nombre}</b> <span class="muted">· ${w.dosis}</span><br><span class="muted">${w.como}</span></span></div>`).join('')}</div>`;
    }
  } else if (ui.guia === 'peso') {
    const P = DATA.elegirPeso;
    html += label('Cómo elegir el peso');
    html += `<div class="card"><p style="color:var(--ink);font-size:15px">${P.intro}</p>
      <div class="steps" style="margin-top:8px">${P.pasos.map((t, i) => `<div class="step"><span class="num">${i + 1}</span><div class="step-main"><p style="color:var(--ink);font-size:15px">${t}</p></div><span></span></div>`).join('')}</div></div>`;
    html += label('Al terminar la serie, ¿cuántas más podrías?');
    html += `<div class="card">${P.tabla.map(([q, v, a]) => `<div class="list-row"><span class="grow"><b>${q}</b> <span class="muted">· ${v}</span><br><span class="muted">${a}</span></span></div>`).join('')}</div>`;
  } else if (ui.guia === 'glosario') {
    html += `<div class="card">${DATA.glosario.map(([t, d]) => `<div class="list-row"><span class="grow"><b>${t}</b><br><span class="muted">${d}</span></span></div>`).join('')}</div>`;
  } else {
    html += `<div class="card"><div class="steps">${DATA.consejos.map((c, i) => `<div class="step"><span class="num">${i + 1}</span><div class="step-main"><p style="color:var(--ink);font-size:15px">${c}</p></div><span></span></div>`).join('')}</div></div>`;
  }
  return html;
}

// ---------- Flexibilidad ----------
// Pasos de una rutina: [id, series, segundos, porLado]. Cada estiramiento va precedido de 5 s para colocarse.
const PREP = 5;
function routineSteps(r) {
  const steps = [];
  for (const [id, series, secs, porLado] of r.pasos) {
    for (let n = 1; n <= series; n++) {
      for (const lado of porLado ? ['lado derecho', 'lado izquierdo'] : ['']) {
        steps.push({ id, secs, label: [`Serie ${n} de ${series}`, lado].filter(Boolean).join(' · ') });
      }
    }
  }
  return steps;
}
const routineMinutes = (r) => Math.round(routineSteps(r).reduce((t, st) => t + st.secs + PREP, 0) / 60);
const flexDose = ([, series, secs, porLado]) => `${series} × ${secs} s${porLado ? ' por lado' : ''}`;

function viewFlex() {
  const r = DATA.rutinasFlex[ui.rutina];
  const month = todayISO().slice(0, 7);
  const thisMonth = state.flex.filter((f) => f.date.startsWith(month)).length;

  let html = label('Rutinas',
    `<span class="chips">${DATA.rutinasFlex.map((x, i) => `<button type="button" class="chip ${i === ui.rutina ? 'on' : 'soft'}" data-action="pick-rutina" data-v="${i}">${i + 1}</button>`).join('')}</span>`);

  html += `<div class="card">
    <div class="eyebrow">${r.foco}</div>
    <h2 class="title">${r.nombre}</h2>
    <div class="chips" style="margin-bottom:12px">
      <span class="chip solid">~${routineMinutes(r)} min</span>
      <span class="chip">${r.pasos.length} ejercicios</span>
      ${progress(thisMonth, 8, 'este mes')}
    </div>
    <div class="steps">${r.pasos.map((p, n) => exStep(p[0], n + 1, `${flexDose(p)} · ${DATA.flex[p[0]].reps ? 'en repeticiones' : DATA.flex[p[0]].tipo}`)).join('')}</div>
    <button type="button" class="btn" data-action="start-flex">Empezar rutina guiada</button>
  </div>`;

  html += `<div class="card"><details>
    <summary><span class="grow"><h3>Cómo estirar bien</h3></span>${ICON.chev}</summary>
    <div class="steps">${DATA.pautasFlex.map((t, i) => `<div class="step"><span class="num">${i + 1}</span><div class="step-main"><p style="color:var(--ink);font-size:15px">${t}</p></div><span></span></div>`).join('')}</div>
  </details></div>`;

  html += label('Todos los estiramientos', `<span class="muted">${Object.keys(DATA.flex).length}</span>`);
  html += `<div class="grid2">${Object.entries(DATA.flex).map(([id, ex]) => `<button type="button" class="tile" data-action="ex-info" data-id="${id}">
      <div class="art">${exerciseFigure(id)}</div>
      <h3>${ex.nombre}</h3>
      <span class="muted" style="font-size:13px">${ex.tipo} · ${ex.estira.map((m) => DATA.musculos[m]).join(', ')}</span>
    </button>`).join('')}</div>`;
  return html;
}

// Reproductor guiado: cuenta atrás por paso, pitido al terminar y avance automático.
const player = { steps: [], i: 0, phase: 'prep', end: 0, left: 0, paused: false, id: null, rutina: 0 };

function startFlex() {
  unlockAudio();
  Object.assign(player, { steps: routineSteps(DATA.rutinasFlex[ui.rutina]), rutina: ui.rutina, i: 0, paused: false });
  requestWakeLock();
  goStep(0);
  clearInterval(player.id);
  player.id = setInterval(playerTick, 250);
}

function goStep(i) {
  player.i = Math.max(0, Math.min(i, player.steps.length - 1));
  player.phase = 'prep';
  player.left = PREP;
  player.end = Date.now() + PREP * 1000;
  renderPlayer();
}

function renderPlayer() {
  const st = player.steps[player.i];
  const ex = DATA.flex[st.id];
  const prep = player.phase === 'prep';
  const r = DATA.rutinasFlex[player.rutina];
  openModal(r.nombre, `
    <div class="${prep ? 'prep' : ''}">
      <div class="card" style="padding:10px"><div class="fig-card">${exerciseFigure(st.id, { ghost: true })}</div></div>
      <div class="card" style="text-align:center">
        <div class="eyebrow">Paso ${player.i + 1} de ${player.steps.length}</div>
        <h2 class="title" style="margin-bottom:2px">${ex.nombre}</h2>
        <p class="muted">${st.label}</p>
        <div class="player-time" id="player-time">${fmtClock(Math.ceil(player.left))}</div>
        <p class="muted" id="player-phase">${prep ? 'Colócate…' : player.paused ? 'En pausa' : ex.reps ? 'Repeticiones lentas y controladas' : 'Mantén y respira'}</p>
        <div class="player-bar"><div style="width:${(player.i / player.steps.length) * 100}%"></div></div>
        <div class="player-ctrl">
          <button type="button" class="btn ghost" data-action="flex-prev" ${player.i ? '' : 'disabled'}>Atrás</button>
          <button type="button" class="btn" data-action="flex-pause">${player.paused ? 'Seguir' : 'Pausa'}</button>
          <button type="button" class="btn ghost" data-action="flex-next">${player.i === player.steps.length - 1 ? 'Fin' : 'Saltar'}</button>
        </div>
      </div>
      <div class="card"><h3>Cómo se hace</h3><ol>${ex.pasos.map((p) => `<li>${p}</li>`).join('')}</ol>
        ${ex.cuidado ? `<p class="muted" style="margin-top:8px">${ex.cuidado}</p>` : ''}</div>
    </div>`);
  animateFigure($('#modal-body .fig'));
}

function playerTick() {
  if (player.paused) return;
  player.left = Math.max(0, (player.end - Date.now()) / 1000);
  const el = $('#player-time');
  if (el) el.textContent = fmtClock(Math.ceil(player.left));
  if (player.left > 0) return;
  if (player.phase === 'prep') {
    player.phase = 'hold';
    player.left = player.steps[player.i].secs;
    player.end = Date.now() + player.left * 1000;
    renderPlayer();
    return;
  }
  beep();
  if (player.i < player.steps.length - 1) goStep(player.i + 1);
  else finishFlex();
}

function togglePause() {
  player.paused = !player.paused;
  if (!player.paused) player.end = Date.now() + player.left * 1000;
  renderPlayer();
}

function stopPlayer() {
  clearInterval(player.id);
  player.id = null;
  if (!state.draft) releaseWakeLock();
}

function finishFlex() {
  stopPlayer();
  state.flex.push({ date: todayISO(), rutina: DATA.rutinasFlex[player.rutina].nombre, finishedAt: Date.now() });
  save();
  closeModal();
  render();
  toast('¡Rutina completada!');
}

const VIEWS = {
  hoy: { title: 'Hoy', render: viewHoy },
  plan: { title: 'Plan', render: viewPlan },
  flex: { title: 'Flexi', render: viewFlex },
  progreso: { title: 'Progreso', render: viewProgreso },
  guia: { title: 'Guía', render: viewGuia },
};

function render() {
  const v = VIEWS[ui.tab];
  const y = window.scrollY;
  $('#title').textContent = v.title;
  $('#subtitle').textContent = cap(parseISO(todayISO()).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''));
  $('#view').innerHTML = v.render();
  document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
  window.scrollTo(0, y);
}

// ---------- Modal y avisos ----------
function openModal(title, body) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = body;
  const m = $('#modal');
  if (!m.open) m.showModal();
  m.scrollTop = 0;
}
function closeModal() { if ($('#modal').open) $('#modal').close(); }

function showExercise(id) {
  const ex = getEx(id);
  const isFlex = !!DATA.flex[id];
  const yt = `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.yt)}`;
  const chipList = (ids, cls) => ids.map((m) => `<span class="chip ${cls}">${DATA.musculos[m]}</span>`).join('');
  const muscles = isFlex
    ? `<h3>${ex.estira.length ? (ex.fortalece.length ? 'Qué estira y qué fortalece' : 'Qué estira') : 'Qué fortalece'}</h3>
      ${bodyMap(ex.estira, [], ex.fortalece)}
      <div class="legend">${ex.estira.length ? '<span><i></i>Estira</span>' : ''}${ex.fortalece.length ? '<span><i class="alt"></i>Fortalece</span>' : ''}</div>
      ${ex.estira.length ? `<p class="muted" style="margin-bottom:6px">Estira</p><div class="chips">${chipList(ex.estira, 'solid')}</div>` : ''}
      ${ex.fortalece.length ? `<p class="muted" style="margin:10px 0 6px">Fortalece</p><div class="chips">${chipList(ex.fortalece, '')}</div>` : ''}`
    : `<h3>Qué fortalece</h3>
      ${bodyMap(ex.prim, ex.sec)}
      <div class="legend"><span><i></i>Principal</span>${ex.sec.length ? '<span><i class="sec"></i>Secundario</span>' : ''}</div>
      <div class="chips">${chipList(ex.prim, 'solid')}${chipList(ex.sec, '')}</div>`;
  const stepsList = ex.pasos.map((p, i) => `<div class="step"><span class="num">${i + 1}</span><div class="step-main"><p style="color:var(--ink);font-size:15px">${p}</p></div><span></span></div>`).join('');
  openModal(ex.nombre, `
    <div class="card" style="padding:10px">
      <div class="fig-card">${exerciseFigure(id, { ghost: true })}</div>
      <p class="fig-caption">Posición inicial ↔ final</p>
    </div>
    ${isFlex ? `<div class="chips" style="margin:0 6px 10px"><span class="chip solid">${ex.tipo}</span><span class="chip soft">${ex.grupo}</span></div>` : ''}
    <div class="card">${muscles}</div>
    <div class="card"><h3>${isFlex ? 'A qué ayuda' : 'Para qué sirve'}</h3><p>${ex.para}</p></div>
    <div class="card"><h3>Cómo se hace</h3><div class="steps">${stepsList}</div></div>
    <div class="card"><h3>Errores comunes</h3><ul>${ex.errores.map((p) => `<li>${p}</li>`).join('')}</ul></div>
    ${ex.cuidado ? `<div class="card" style="background:var(--accent-soft);box-shadow:none"><h3>Con cuidado</h3><p>${ex.cuidado}</p></div>` : ''}
    ${ex.nota ? `<div class="card"><h3>Nota</h3><p>${ex.nota}</p></div>` : ''}
    <div class="card"><h3>${isFlex ? 'Versión más fácil' : 'Alternativa'}</h3><p>${isFlex ? ex.facil : ex.alternativa}</p>
      <a class="btn ghost" style="margin-top:12px;text-decoration:none" href="${yt}" target="_blank" rel="noopener">Ver vídeos en YouTube</a>
    </div>
  `);
  animateFigure($('#modal-body .fig'));
}

function showDay(k) {
  const dd = DATA.dias[k];
  const week = currentWeek();
  const phase = phaseIndex(week);
  openModal(`Día ${k} · ${dd.nombre}`, `
    <p class="muted" style="margin:0 6px 10px">${dd.foco}</p>
    <div class="card"><div class="steps">
      ${dd.ejercicios.map((id, n) => exStep(id, n + 1, schemeText(DATA.ejercicios[id], schemeFor(id, phase, week)))).join('')}
      ${textStep(dd.ejercicios.length + 1, dd.cardio.nombre, dd.cardio.detalle[phase])}
    </div></div>
  `);
}

function showSession(sid) {
  const s = state.sessions.find((x) => x.id === sid);
  if (!s) return;
  const rows = Object.entries(s.sets).map(([id, sets]) => {
    const ex = DATA.ejercicios[id];
    return ex ? `<tr><td>${ex.nombre}</td><td>${esc(describeSets(ex, sets))}</td></tr>` : '';
  }).join('');
  openModal(`Día ${s.day} · ${fmtDate(s.date, { day: 'numeric', month: 'long' })}`, `
    <div class="card">
      <p class="muted">Semana ${s.week} · Fase ${DATA.fases[s.phase]?.nombre ?? ''}${s.minutes ? ` · ${s.minutes} min` : ''}${s.cardio ? ' · cardio hecho' : ''}</p>
      ${rows ? `<table><tr><th>Ejercicio</th><th>Series</th></tr>${rows}</table>` : '<p class="empty">Sin series registradas.</p>'}
    </div>
    <button type="button" class="btn text" data-action="session-delete" data-id="${esc(s.id)}">Borrar este entrenamiento</button>
  `);
}

function showSettings() {
  openModal('Ajustes', `
    <div class="card">
      <h3>Inicio del plan</h3>
      <p class="muted" style="margin-bottom:10px">Marca en qué semana y fase estás.</p>
      <input type="date" id="start-date" value="${esc(state.startDate)}">
    </div>
    <div class="card">
      <h3>Copia de seguridad</h3>
      <p class="muted">Los datos se guardan solo en este dispositivo. Exporta una copia de vez en cuando.</p>
      <button type="button" class="btn" data-action="export">Exportar copia</button>
      <button type="button" class="btn ghost" data-action="import">Importar copia</button>
      <input type="file" id="import-file" accept="application/json,.json" hidden>
    </div>
    <button type="button" class="btn text" data-action="reset">Borrar todos los datos</button>
  `);
}

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

// ---------- Copias de seguridad ----------
async function exportData() {
  const name = `mi-gym-${todayISO()}.json`;
  const json = JSON.stringify({ app: 'migym', version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2);
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Copia de Mi Gym' }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function importData(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.sessions) || typeof data.startDate !== 'string') throw new Error('formato');
    if (!confirm(`La copia tiene ${data.sessions.length} entrenamientos. ¿Reemplazar los datos actuales?`)) return;
    state = { startDate: data.startDate, sessions: data.sessions, draft: data.draft || null, flex: data.flex || [], medidas: data.medidas || [] };
    save();
    closeModal();
    render();
    toast('Copia importada');
  } catch (e) {
    toast('Ese archivo no es una copia válida');
  }
}

// ---------- Eventos ----------
document.addEventListener('click', (e) => {
  if (e.target === $('#modal')) { closeModal(); return; }
  const el = e.target.closest('[data-action], [data-tab]');
  if (!el) return;

  if (el.dataset.tab) {
    ui.tab = el.dataset.tab;
    render();
    window.scrollTo(0, 0);
    return;
  }

  const d = state.draft;
  const { id, i, day, v } = el.dataset;
  switch (el.dataset.action) {
    case 'pick-day': ui.pickedDay = day; render(); break;
    case 'start': startWorkout(day); break;
    case 'ex-info': showExercise(id); break;
    case 'day-info': showDay(day); break;
    case 'settings': showSettings(); break;
    case 'swap-menu': showSwap(id); break;
    case 'swap': swapExercise(el.dataset.from, el.dataset.to); break;
    case 'pick-metric': ui.metric = v; render(); break;
    case 'add-measure': showMeasureForm(); break;
    case 'save-measure': saveMeasure(); break;
    case 'measure-delete':
      if (confirm('¿Borrar esta medición?')) {
        state.medidas = state.medidas.filter((m) => m.id !== id);
        save(); render();
      }
      break;
    case 'pick-rutina': ui.rutina = Number(v); render(); break;
    case 'start-flex': startFlex(); break;
    case 'flex-prev': goStep(player.i - 1); break;
    case 'flex-next':
      if (player.i < player.steps.length - 1) goStep(player.i + 1);
      else finishFlex();
      break;
    case 'flex-pause': togglePause(); break;
    case 'toggle-open': {
      const isOpen = (ui.open === null ? currentEx() : ui.open) === id;
      ui.open = isOpen ? '' : id;
      render();
      break;
    }
    case 'toggle-set': {
      const row = el.closest('.set-row');
      toggleSet(row.dataset.ex, Number(row.dataset.i));
      break;
    }
    case 'add-set': {
      const list = d.sets[id];
      const prev = list[list.length - 1];
      list.push({ kg: prev ? prev.kg : '', reps: '', done: false });
      ui.open = id;
      save(); render();
      break;
    }
    case 'remove-set': d.sets[id].pop(); ui.open = id; save(); render(); break;
    case 'toggle-warm':
    case 'toggle-stretch': {
      const key = el.dataset.action === 'toggle-warm' ? 'warmup' : 'stretch';
      const n = Number(i);
      d[key] = d[key].includes(n) ? d[key].filter((x) => x !== n) : [...d[key], n];
      save(); render();
      break;
    }
    case 'toggle-cardio': d.cardio = !d.cardio; save(); render(); break;
    case 'finish': finishModal(); break;
    case 'feel':
      ui.feel = v;
      document.querySelectorAll('.feel button').forEach((b) => b.classList.toggle('on', b === el));
      break;
    case 'save-session': saveSession(); break;
    case 'discard':
      if (confirm('¿Descartar este entrenamiento? Se perderán las series apuntadas.')) {
        state.draft = null; save(); stopTimer(); releaseWakeLock(); render();
      }
      break;
    case 'close-modal': closeModal(); break;
    case 'timer-add': addTime(); break;
    case 'timer-stop': stopTimer(); break;
    case 'cal-prev':
    case 'cal-next': {
      const m = ui.calMonth;
      ui.calMonth = new Date(m.getFullYear(), m.getMonth() + (el.dataset.action === 'cal-next' ? 1 : -1), 1);
      render();
      break;
    }
    case 'session-open': showSession(id); break;
    case 'session-delete':
      if (confirm('¿Borrar este entrenamiento del historial?')) {
        state.sessions = state.sessions.filter((s) => s.id !== id);
        save(); closeModal(); render();
      }
      break;
    case 'guia-tab': ui.guia = v; render(); break;
    case 'export': exportData(); break;
    case 'import': $('#import-file').click(); break;
    case 'reset':
      if (confirm('¿Borrar todo el historial y empezar de cero? No se puede deshacer.')) {
        state = { startDate: todayISO(), sessions: [], draft: null, flex: [], medidas: [] };
        save(); stopTimer(); closeModal(); render(); toast('Datos borrados');
      }
      break;
  }
});

document.addEventListener('input', (e) => {
  const field = e.target.dataset.field;
  if (!field || !state.draft) return;
  const row = e.target.closest('.set-row');
  state.draft.sets[row.dataset.ex][Number(row.dataset.i)][field] = e.target.value.trim();
  save();
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'prog-ex') { ui.progEx = e.target.value; render(); }
  if (e.target.id === 'start-date' && e.target.value) { state.startDate = e.target.value; save(); render(); }
  if (e.target.id === 'import-file' && e.target.files[0]) importData(e.target.files[0]);
});

// Seleccionar el contenido al tocar un campo, para sobrescribir rápido.
document.addEventListener('focusin', (e) => { if (e.target.dataset.field) e.target.select(); });

$('#modal').addEventListener('close', () => { if (player.id) stopPlayer(); });

// ---------- Arranque ----------
if (!load()) save();
render();
if (state.draft) requestWakeLock();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
