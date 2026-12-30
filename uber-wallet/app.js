'use strict';
/* Uber Wallet: inicio, viajes, gastos, cobros, historial, agenda, auto y ajustes */
const VERSION = '3';
const KEY = 'uberwallet-v1';

/* ---------- ayudas ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const miles = n => Math.round(Math.abs(n)).toLocaleString('es-AR', {useGrouping: 'always'});
const plata = n => (n < 0 ? '−$' : '$') + miles(n);
const conSigno = n => (n < 0 ? '−$' : '+$') + miles(n);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const aTexto = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const aFecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const hoy = () => aTexto(new Date());
const hora = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const sumDias = (s, n) => { const d = aFecha(s); d.setDate(d.getDate() + n); return aTexto(d); };
const lunesDe = s => { const d = aFecha(s); return sumDias(s, -((d.getDay() + 6) % 7)); };
const numero = v => Number(String(v || '').replace(/\D/g, '')) || 0;
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

const APPS = {
  uber: {n: 'Uber', c: '#f5f5f5', t: '#121417', l: 'U'},
  didi: {n: 'DiDi', c: '#ff7a1e', t: '#121417', l: 'D'},
  cabify: {n: 'Cabify', c: '#7440d6', t: '#ffffff', l: 'C'},
  particular: {n: 'Particular', c: '#4682c8', t: '#ffffff', l: 'P'}
};
const PAGAN = ['uber', 'didi', 'cabify'];
const CATS = {
  nafta: {n: 'Combustible', c: '#e6a028', l: 'N'},
  gnc: {n: 'GNC', c: '#3ca0aa', l: 'G'},
  lavado: {n: 'Lavado', c: '#4682c8', l: 'L'},
  taller: {n: 'Taller', c: '#8a8a92', l: 'T'},
  comida: {n: 'Comida', c: '#d65a3c', l: 'C'},
  peaje: {n: 'Peaje', c: '#96703c', l: 'P'},
  seguro: {n: 'Seguro', c: '#7440d6', l: 'S'},
  otro: {n: 'Otro', c: '#a0a0a8', l: '•'},
  fijo: {n: 'Pago fijo', c: '#ffb020', l: '$'},
  deuda: {n: 'Deuda', c: '#d65a3c', l: 'D'}
};
const CATS_ELEGIR = Object.keys(CATS).filter(k => k !== 'fijo' && k !== 'deuda');
const LUGAR = {mano: 'En efectivo', cuenta: 'En la cuenta'};

/* ---------- datos ---------- */
function inicial() {
  return {v: 3, nombre: '', listo: false, apps: {uber: {on: true, dia: null}, didi: {on: true, dia: null}, cabify: {on: false, dia: null}}, movs: [], agenda: [], auto: autoInicial(), meta: metaInicial(), deudas: [], tareas: [], jornadas: [], clientes: [], letra: 'normal', dispositivo: '', push: false, sincro: null, respaldo: ''};
}
let bloqueado = false;
function cargar() {
  let t = null;
  try { t = localStorage.getItem(KEY); } catch (e) { bloqueado = true; }
  if (!t) return inicial();
  try {
    const d = JSON.parse(t), base = inicial();
    if (!d || !Array.isArray(d.movs)) return base;
    PAGAN.forEach(a => { d.apps = d.apps || {}; d.apps[a] = Object.assign({}, base.apps[a], d.apps[a]); });
    if (!Array.isArray(d.agenda)) d.agenda = [];
    if (!(d.v >= 2)) { PAGAN.forEach(x => { d.apps[x].dia = null; }); d.v = 2; }   // antes venía miércoles sin que nadie lo eligiera
    arreglarAuto(d); arreglarMeta(d); arreglarDeudas(d); arreglarExtras(d); d.v = 3;
    return Object.assign(base, d);
  } catch (e) { return inicial(); }
}
let D = cargar();
function guardar() {
  try { localStorage.setItem(KEY, JSON.stringify(D)); bloqueado = false; } catch (e) { bloqueado = true; }
}
const appsOn = () => PAGAN.filter(a => D.apps[a].on);
const ordenar = () => D.movs.sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h));

/* cuánto hay en mano, en la cuenta y cuánto debe cada app */
function aplicar(s, m) {
  const k = m.monto || 0;
  if (m.t === 'viaje') {
    if (m.app === 'particular') s[m.pago === 'transferencia' ? 'cuenta' : 'mano'] += m.gan;
    else if (m.pago === 'tarjeta') s.debe[m.app] += m.gan;
    else { const r = m.mano || m.gan; s.mano += r; s.debe[m.app] -= r - m.gan; }
  } else if (m.t === 'gasto') s[m.de] -= k;
  else if (m.t === 'cobro') { s.debe[m.app] -= k; s.cuenta += k; }
  else if (m.t === 'pase') { s[m.de] -= k; s[m.a] += k; }
  else if (m.t === 'ajuste') { if (m.dest === 'mano' || m.dest === 'cuenta') s[m.dest] += k; else s.debe[m.dest] += k; }
  return s;
}
function saldos(sin) {
  const s = {mano: 0, cuenta: 0, debe: {uber: 0, didi: 0, cabify: 0}};
  D.movs.forEach(m => { if (m.id !== sin) aplicar(s, m); });
  return s;
}
function semana(lunes) {
  const fin = sumDias(lunes, 6), r = {gan: 0, gas: 0, viajes: 0};
  D.movs.forEach(m => {
    if (m.f < lunes || m.f > fin) return;
    if (m.t === 'viaje') { r.gan += m.gan; r.viajes++; }
    if (m.t === 'gasto') r.gas += m.monto;
  });
  return r;
}

/* ---------- estado de pantalla ---------- */
const IR = (/[?&]ir=(agenda|auto|mant|deudas)/.exec(location.search) || [])[1];
const ui = {tab: IR === 'mant' ? 'auto' : IR || 'inicio', autoSeg: IR === 'mant' ? 'mant' : 'fijos', sem: lunesDe(hoy()), mes: hoy().slice(0, 7), filtro: 'todo', dia: hoy()};
let H = null;            // hoja abierta
let borrado = null;      // para deshacer

/* ---------- piezas ---------- */
const ic = (l, c, t, ch) => `<span class="ic${ch ? ' ch' : ''}" style="background:${c};color:${t || '#fff'}">${esc(l)}</span>`;
const icApp = (a, ch) => ic(APPS[a].l, APPS[a].c, APPS[a].t, ch);
const icCat = c => ic(CATS[c].l, CATS[c].c, '#fff');
const ICONOS = {
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  deudas: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  auto: '<path d="M5 17h14M5 17v2M19 17v2M4 13l2-6h12l2 6v4H4z"/><circle cx="7.5" cy="14.5" r=".8"/><circle cx="16.5" cy="14.5" r=".8"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
};
const NOMBRES = {inicio: 'Inicio', agenda: 'Agenda', deudas: 'Deudas', historial: 'Historial', auto: 'Auto', ajustes: 'Ajustes'};
function pintarNav() {
  $('#nav').innerHTML = Object.keys(ICONOS).map(k => `<button data-a="tab" data-v="${k}" class="${ui.tab === k || (k === 'inicio' && ui.tab === 'historial') ? 'sel' : ''}" aria-label="${NOMBRES[k]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONOS[k]}</svg>${NOMBRES[k]}</button>`).join('');
}
function rango(lunes) {
  const a = aFecha(lunes), b = aFecha(sumDias(lunes, 6));
  return a.getMonth() === b.getMonth() ? `${a.getDate()} al ${b.getDate()} de ${MES3[b.getMonth()]}` : `${a.getDate()} de ${MES3[a.getMonth()]} al ${b.getDate()} de ${MES3[b.getMonth()]}`;
}
function cuandoPaga(a) {
  const d = D.apps[a].dia, h = aFecha(hoy()).getDay();
  if (d == null) return 'Por cobrar';
  if (d === h) return 'Te paga hoy';
  if ((h + 1) % 7 === d) return 'Te paga mañana';
  return `Te paga el ${DIAS[d]}`;
}

/* cómo se ve un movimiento en una lista */
function filaMov(m) {
  let icono, tit, sub, num, cl = 'gris';
  const extra = [m.h];
  if (m.t === 'viaje') {
    icono = icApp(m.app); tit = m.app === 'particular' ? 'Viaje particular' : `Viaje ${APPS[m.app].n}`;
    sub = m.app === 'particular' ? (m.pago === 'transferencia' ? 'Transferencia' : 'Efectivo') : (m.pago === 'tarjeta' ? 'Tarjeta' : (m.mano && m.mano !== m.gan ? `Efectivo, te dio ${plata(m.mano)}` : 'Efectivo'));
    num = conSigno(m.gan); cl = 'amb';
  } else if (m.t === 'gasto') {
    icono = icCat(CATS[m.cat] ? m.cat : 'otro'); tit = m.cat === 'fijo' || m.cat === 'deuda' ? (m.nota || CATS[m.cat].n) : (CATS[m.cat] || CATS.otro).n; sub = m.de === 'cuenta' ? 'De la cuenta' : 'En efectivo'; num = conSigno(-m.monto); cl = 'rojo';
    if (m.fijo) extra.push('Pago del ' + fechaCorta(m.fijo.sem));
    if (m.deuda) extra.push(m.deuda.k ? 'Cuota ' + m.deuda.k : 'Abono');
  } else if (m.t === 'cobro') {
    icono = icApp(m.app); tit = `Te pagó ${APPS[m.app].n}`; sub = 'Entró a tu cuenta'; num = plata(m.monto);
  } else if (m.t === 'pase') {
    icono = ic('⇄', '#3a3e46', '#f0f0ec'); tit = m.a === 'cuenta' ? 'Depositaste en la cuenta' : 'Retiraste de la cuenta'; sub = m.a === 'cuenta' ? 'Del efectivo a la cuenta' : 'De la cuenta al efectivo'; num = plata(m.monto);
  } else {
    icono = ic('±', '#3a3e46', '#f0f0ec'); tit = 'Corrección de saldo'; sub = m.dest === 'mano' || m.dest === 'cuenta' ? LUGAR[m.dest] : `Lo que debe ${APPS[m.dest].n}`; num = conSigno(m.monto);
  }
  if (m.nota && !(m.t === 'gasto' && (m.cat === 'fijo' || m.cat === 'deuda'))) extra.push(m.nota);
  return `<button class="fila" data-a="editar" data-v="${m.id}">${icono}<span class="txt"><span><b>${esc(tit)}</b></span><span class="m">${esc(sub)} · ${esc(extra.join(' · '))}</span></span><span class="num ${cl}">${num}</span></button>`;
}

/* ---------- pantallas ---------- */
function vInicio() {
  const s = saldos(), deb = appsOn().reduce((t, a) => t + s.debe[a], 0);
  return `
    <div class="r"><span class="m">${D.nombre ? 'Hola, ' + esc(D.nombre) : 'Hola'}</span><span class="m">${cap(DIAS[aFecha(hoy()).getDay()])} ${aFecha(hoy()).getDate()}</span></div>
    ${pushEstado() === 'activo' ? '' : cajaAvisos()}
    ${tarjetaMeta()}
    ${panelHoy()}
    <div class="tit"><h3>TU DINERO</h3><button class="link" data-a="tab" data-v="historial">Movimientos ›</button></div>
    <div class="dos">
      <button class="caja plata mano" data-a="pase" data-v="mano"><span class="m">En efectivo</span><b class="${s.mano < 0 ? 'rojo' : ''}">${plata(s.mano)}</b></button>
      <button class="caja plata" data-a="pase" data-v="cuenta"><span class="m">En la cuenta</span><b class="${s.cuenta < 0 ? 'rojo' : ''}">${plata(s.cuenta)}</b></button>
    </div>
    ${appsOn().length ? `<button class="caja deben-f" data-a="deben"><span class="m">${deb < 0 ? 'Le debes a las apps' : 'Te deben las apps'}</span><b class="${deb < 0 ? 'rojo' : ''}">${plata(Math.abs(deb))}</b><span class="gris">›</span></button>` : ''}
    ${D.movs.length < 3 ? '<p class="m nota">Toca <b class="amb">Viaje</b> cuando termines uno, o <b class="rojo">Gasto</b> cuando pagues algo.</p>' : ''}`;
}

function vHistorial() {
  const [a, m] = ui.mes.split('-').map(Number), esteMes = ui.mes === hoy().slice(0, 7);
  const filtros = {todo: 'Todo', viaje: 'Viajes', gasto: 'Gastos', cobro: 'Cobros'};
  const lista = D.movs.filter(x => x.f.slice(0, 7) === ui.mes && (ui.filtro === 'todo' || x.t === ui.filtro || (ui.filtro === 'cobro' && (x.t === 'pase' || x.t === 'ajuste'))));
  let gan = 0, gas = 0;
  D.movs.forEach(x => { if (x.f.slice(0, 7) !== ui.mes) return; if (x.t === 'viaje') gan += x.gan; if (x.t === 'gasto') gas += x.monto; });
  const dias = {};
  lista.slice().reverse().forEach(x => { (dias[x.f] = dias[x.f] || []).push(x); });
  const bloques = Object.keys(dias).map(f => { const d = aFecha(f); return `<div class="dia">${cap(DIAS[d.getDay()])} ${d.getDate()}</div><div class="caja lista">${dias[f].map(filaMov).join('')}</div>`; }).join('');
  return `
    <button class="link volver" data-a="tab" data-v="inicio">‹ Inicio</button>
    <h1>Movimientos</h1>
    <div class="semnav"><button data-a="mes" data-v="-1" aria-label="Mes anterior">‹</button><h2>${cap(MESES[m - 1])} ${a}</h2><button data-a="mes" data-v="1" aria-label="Mes siguiente" ${esteMes ? 'disabled' : ''}>›</button></div>
    <div class="dos"><div class="caja"><span class="m">Ganaste</span><b class="amb" style="display:block;font-size:19px">${plata(gan)}</b></div><div class="caja"><span class="m">Gastaste</span><b class="rojo" style="display:block;font-size:19px">${plata(gas)}</b></div></div>
    <div class="chips">${Object.keys(filtros).map(k => `<button class="chip ${ui.filtro === k ? 'sel' : ''}" data-a="filtro" data-v="${k}">${filtros[k]}</button>`).join('')}</div>
    ${bloques || '<div class="caja vacio">No hay nada anotado aquí.</div>'}`;
}

function vAjustes() {
  const apps = PAGAN.map(a => `<div class="opc">${icApp(a, 1)}<span class="txt"><span>${APPS[a].n}</span>${D.apps[a].on ? `<span class="m">Te paga los <select data-c="dia" data-v="${a}" aria-label="Día que te paga ${APPS[a].n}"><option value="" ${D.apps[a].dia == null ? 'selected' : ''}>sin elegir</option>${DIAS.map((d, i) => `<option value="${i}" ${D.apps[a].dia === i ? 'selected' : ''}>${d}</option>`).join('')}</select></span>` : '<span class="m">No la usas</span>'}</span><button class="tog ${D.apps[a].on ? 'on' : ''}" data-a="app" data-v="${a}" role="switch" aria-checked="${D.apps[a].on}" aria-label="Uso ${APPS[a].n}"></button></div>`).join('');
  return `
    <h1>Ajustes</h1>
    <h3>TU NOMBRE</h3>
    <div class="campo"><input data-c="nombre" value="${esc(D.nombre)}" maxlength="20" placeholder="Tu nombre" aria-label="Tu nombre"></div>
    <h3>APPS QUE USÁS</h3>
    <div class="caja lista">${apps}</div>
    <h3>TU DINERO</h3>
    <div class="caja lista">
      <button class="opc" data-a="corregir"><span class="txt"><span>Corregir saldos</span><span class="m">Si lo que tienes en efectivo, en la cuenta o lo que te debe una app no coincide</span></span><span class="gris">›</span></button>
    </div>
    <h3>PANTALLA</h3>
    <div class="caja lista"><button class="opc" data-a="letra"><span class="txt"><span>Letra grande</span><span class="m">Agranda letras y botones para verlos mejor con sol</span></span><span class="tog ${D.letra === 'grande' ? 'on' : ''}" role="switch" aria-checked="${D.letra === 'grande'}"></span></button></div>
    <h3>AVISOS</h3>
    <div class="caja lista"><button class="opc" data-a="avisos"><span class="txt"><span>Avisos al celular</span><span class="m">${{activo: 'Activados: te recuerdo viajes, pagos, cuotas, tareas y vencimientos', apagado: 'Apagados', iphone: 'En iPhone, primero agrega la app a la pantalla de inicio', bloqueado: 'Bloqueados en la configuración del celular', 'sin-soporte': 'Este navegador no permite avisos'}[pushEstado()]}</span></span><span class="tog ${pushEstado() === 'activo' ? 'on' : ''}" role="switch" aria-checked="${pushEstado() === 'activo'}"></span></button></div>
    <h3>COPIA DE TUS DATOS</h3>
    <div class="caja lista">
      <button class="opc" data-a="bajar"><span class="txt"><span>Guardar una copia</span><span class="m">${D.respaldo ? 'La última fue el ' + esc(D.respaldo) : 'Todavía no has guardado ninguna'}</span></span><span class="gris">›</span></button>
      <button class="opc" data-a="subir"><span class="txt"><span>Recuperar desde una copia</span><span class="m">Reemplaza lo que hay ahora</span></span><span class="gris">›</span></button>
    </div>
    <input type="file" id="archivo" accept=".json,application/json" hidden>
    ${bloqueado ? '<p class="m rojo nota">Este celular no está dejando guardar los datos. Si cierras la app, se pueden perder.</p>' : ''}
    <button class="btn borrar" data-a="borrartodo">Borrar todo y empezar de nuevo</button>
    <p class="m nota">Uber Wallet · versión ${VERSION}</p>`;
}


function vBienvenida() {
  const b = H && H.tipo === 'bienvenida' ? H : (H = {tipo: 'bienvenida', nombre: D.nombre, apps: appsOn(), mano: '', cuenta: '', debe: {}});
  return `
    <div class="hero" style="padding-top:20px">${ic('U', '#ffb020', '#121417')}<h1 style="margin-top:10px">Bienvenido a Uber Wallet</h1><span class="m">Anota tus viajes y gastos, y sabe siempre cuánto dinero tienes y cuánto te deben las apps.</span></div>
    <div><label class="l" for="bn">¿Cómo te llamas?</label><div class="campo"><input id="bn" data-c="b-nombre" value="${esc(b.nombre)}" maxlength="20" placeholder="Tu nombre"></div></div>
    <div><span class="l">¿Con qué apps trabajas?</span><div class="chips">${PAGAN.map(a => `<button class="chip app ${b.apps.includes(a) ? 'sel' : ''}" style="--c:${APPS[a].c};--t:${APPS[a].t}" data-a="b-app" data-v="${a}">${APPS[a].n}</button>`).join('')}</div></div>
    <h3>¿CUÁNTO DINERO TIENES HOY?</h3>
    <div class="dos">
      <div><label class="l" for="bm">En efectivo</label>${campoPlata('b-mano', b.mano, 'bm')}</div>
      <div><label class="l" for="bc">En la cuenta</label>${campoPlata('b-cuenta', b.cuenta, 'bc')}</div>
    </div>
    ${b.apps.length ? `<h3>¿CUÁNTO TE DEBE CADA APP HOY?</h3><span class="m" style="margin-top:-6px">Lo que todavía no te han pagado. Si no lo sabes, déjalo vacío.</span>
    <div class="dos">${b.apps.map(a => `<div><label class="l" for="bd${a}">${APPS[a].n}</label>${campoPlata('b-debe', b.debe[a] || '', 'bd' + a, a)}</div>`).join('')}</div>` : ''}
    <button class="btn" data-a="empezar">Empezar</button>
    <p class="m nota">Después puedes cambiar todo esto en Ajustes.</p>`;
}

function pintar() {
  aplicarLetra();
  const main = $('#vista');
  if (!D.listo) {
    main.innerHTML = vBienvenida(); main.classList.add('sinacc');
    $('#nav').hidden = true; $('#acc').hidden = true; return;
  }
  $('#nav').hidden = false;
  const v = {inicio: vInicio, historial: vHistorial, ajustes: vAjustes, agenda: vAgenda, auto: vAuto, deudas: vDeudas}[ui.tab];
  main.innerHTML = v();
  const conAcc = ui.tab === 'inicio' || ui.tab === 'historial';
  main.classList.toggle('sinacc', !conAcc);
  $('#acc').hidden = !conAcc;
  $('#acc').innerHTML = conAcc ? '<button class="gasto" data-a="gasto"><i>−</i>Gasto</button><button class="viaje" data-a="viaje"><i>+</i>Viaje</button>' : '';
  pintarNav();
}

/* ---------- hojas ---------- */
function campoPlata(c, v, id, extra, clase) {
  return `<div class="campo${clase ? ' ' + clase : ''}"><span class="pre">$</span><input ${id ? `id="${id}"` : ''} data-c="${c}" ${extra ? `data-v="${extra}"` : ''} value="${v ? miles(numero(v)) : ''}" inputmode="numeric" autocomplete="off" placeholder="0"></div>`;
}
const cab = t => `<div class="cab"><h1>${t}</h1><button class="x" data-a="cerrar" aria-label="Cerrar">✕</button></div>`;
const fechaHora = () => `<div class="dos"><div><label class="l" for="hf">Día</label><div class="campo"><input id="hf" type="date" data-c="f" value="${H.f}" max="${hoy()}"></div></div><div><label class="l" for="hh">Hora</label><div class="campo"><input id="hh" type="time" data-c="h" value="${H.h}"></div></div></div>`;
const campoNota = () => `<div><label class="l" for="hn">Nota (opcional)</label><div class="campo"><input id="hn" data-c="nota" value="${esc(H.nota)}" maxlength="60" placeholder="${H.tipo === 'gasto' ? 'Ej: YPF de Av. Rivadavia' : 'Ej: aeropuerto'}"></div></div>`;
const errorDe = k => H.err === k ? `<p class="err">${H.errTxt}</p>` : '';

function abrir(estado) {
  H = Object.assign({f: hoy(), h: hora(), nota: ''}, estado);
  $('#hoja').hidden = false; pintarHoja();
}
function cerrar() { H = null; $('#hoja').hidden = true; $('#hoja').innerHTML = ''; }
function pintarHoja() {
  const p = $('#hoja .panel'), y = p ? p.scrollTop : 0;
  const f = {cierre: hCierre, deuda: hDeuda, tarea: hTarea, deben: hDeben, meta: hMeta, fijos: hFijos, km: hKm, mant: hMant, venc: hVenc, agregar: hAgregarAuto, agendar: hAgendar, viaje: hViaje, gasto: hGasto, cobro: hCobro, pase: hPase, ajuste: hAjuste, corregir: hCorregir, borrartodo: hBorrarTodo, subir: hSubir}[H.tipo];
  $('#hoja').innerHTML = `<div class="panel" role="dialog" aria-modal="true">${f()}</div>`;
  $('#hoja .panel').scrollTop = y;
}

/* viaje */
function nuevoViaje(m) {
  if (m) return abrir({tipo: 'viaje', id: m.id, app: m.app, pago: m.pago, gan: m.gan, mano: m.mano || '', f: m.f, h: m.h, nota: m.nota || '', ag: m.ag});
  const ultimo = D.movs.slice().reverse().find(x => x.t === 'viaje');
  const app = ultimo && (ultimo.app === 'particular' || D.apps[ultimo.app].on) ? ultimo.app : (appsOn()[0] || 'particular');
  abrir({tipo: 'viaje', app, pago: app === 'particular' ? 'efectivo' : 'tarjeta', gan: '', mano: ''});
}
function resumenViaje() {
  const g = numero(H.gan), s = saldos(H.id), a = H.app;
  if (!g) return '<div class="resumen"><span class="m">Escribe cuánto te queda a ti y aquí verás cómo queda tu dinero.</span></div>';
  const l = (t, v, c) => `<div class="r"><span>${t}</span><b class="${c || ''}">${v}</b></div>`;
  let h = '';
  if (a === 'particular') {
    const d = H.pago === 'transferencia' ? 'cuenta' : 'mano';
    h = l(d === 'cuenta' ? 'Entra a tu cuenta' : 'Te queda en efectivo', conSigno(g), 'amb') + l(d === 'cuenta' ? 'En la cuenta tendrás' : 'En efectivo tendrás', plata(s[d] + g));
  } else if (H.pago === 'tarjeta') {
    h = l(`${APPS[a].n} te va a pagar`, conSigno(g), 'amb') + l(`${APPS[a].n} te debe en total`, plata(s.debe[a] + g));
  } else {
    const r = numero(H.mano) || g, dif = r - g, nuevo = s.debe[a] - dif;
    h = l('Te queda en efectivo', conSigno(r), 'amb');
    if (dif > 0) h += l(`${APPS[a].n} se cobra su parte`, conSigno(-dif), 'rojo');
    if (dif < 0) h += l(`${APPS[a].n} te completa`, conSigno(-dif), 'amb');
    h += l(nuevo < 0 ? `Le debes a ${APPS[a].n}` : `${APPS[a].n} te debe en total`, plata(Math.abs(nuevo)), nuevo < 0 ? 'rojo' : '');
  }
  return `<div class="resumen"><span class="l" style="margin:0">Así queda tu dinero</span>${h}</div>`;
}
function recientes() {
  const vistos = [];
  D.movs.slice().reverse().forEach(m => { if (m.t === 'viaje' && m.app === H.app && m.id !== H.id && !vistos.includes(m.gan) && vistos.length < 4) vistos.push(m.gan); });
  return vistos.length ? `<div class="chips">${vistos.map(v => `<button class="mini" data-a="reciente" data-v="${v}">${plata(v)}</button>`).join('')}</div>` : '';
}
function hViaje() {
  const part = H.app === 'particular', lista = appsOn().concat(H.app !== 'particular' && !appsOn().includes(H.app) ? [H.app] : [], ['particular']);
  const pagos = part ? [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia']] : [['tarjeta', 'Tarjeta'], ['efectivo', 'Efectivo']];
  return `${cab(H.id ? 'Editar viaje' : 'Nuevo viaje')}
    <div><span class="l">¿De qué app?</span><div class="chips">${lista.map(a => `<button class="chip app ${H.app === a ? 'sel' : ''}" style="--c:${APPS[a].c};--t:${APPS[a].t}" data-a="h-app" data-v="${a}">${APPS[a].n}</button>`).join('')}</div></div>
    <div><span class="l">¿Cómo pagó el pasajero?</span><div class="seg">${pagos.map(p => `<button class="${H.pago === p[0] ? 'sel' : ''}" data-a="h-pago" data-v="${p[0]}">${p[1]}</button>`).join('')}</div></div>
    <div><label class="l" for="hg">${part ? '¿Cuánto cobraste?' : '¿Cuánto te queda a ti?'}</label>${campoPlata('gan', H.gan, 'hg', '', 'grande amb')}${errorDe('gan')}<div id="recientes" style="margin-top:8px">${recientes()}</div></div>
    ${!part && H.pago === 'efectivo' ? `<div><label class="l" for="hm">¿Cuánto te dio el pasajero en efectivo? <span class="gris">Si es lo mismo, déjalo vacío</span></label>${campoPlata('mano', H.mano, 'hm')}</div>` : ''}
    <div id="resumen">${resumenViaje()}</div>
    ${fechaHora()}${campoNota()}
    <button class="btn" data-a="guardar">${H.id ? 'Guardar cambios' : 'Guardar viaje'}</button>
    ${H.id ? '<button class="btn borrar" data-a="borrar">Borrar este viaje</button>' : ''}`;
}

/* gasto */
function nuevoGasto(m) {
  if (m) return abrir({tipo: 'gasto', id: m.id, monto: m.monto, cat: m.cat, de: m.de, f: m.f, h: m.h, nota: m.nota || '', fijo: m.fijo, deuda: m.deuda, mant: m.mant || null, km: m.km || '', antes: m.antes});
  const s = saldos();
  abrir({tipo: 'gasto', monto: '', cat: 'nafta', de: s.mano > 0 || s.cuenta <= 0 ? 'mano' : 'cuenta'});
}
function quedan() {
  const s = saldos(H.id), q = s[H.de] - numero(H.monto);
  return `Te ${q < 0 ? 'faltarían' : 'quedan'} <b class="${q < 0 ? 'rojo' : ''}">${plata(Math.abs(q))}</b> ${H.de === 'mano' ? 'en efectivo' : 'en la cuenta'}`;
}
function hTaller() {
  if (H.cat !== 'taller' || !A().mant.length) return '';
  return `<div><span class="l">¿Qué le hiciste?</span><div class="chips">${A().mant.map(x => `<button class="chip ${H.mant === x.id ? 'sel' : ''}" data-a="h-mant" data-v="${x.id}">${esc(x.n)}</button>`).join('')}<button class="chip ${!H.mant ? 'sel' : ''}" data-a="h-mant" data-v="">Otra cosa</button></div></div>
    ${H.mant ? `<div><label class="l" for="hk">¿Con cuántos km?</label>${campoNum('km', H.km, 'hk', 'km')}${errorDe('km')}</div>` : ''}`;
}
function hGasto() {
  const fx = H.fijo && A().fijos.find(x => x.id === H.fijo.id);
  const dx = H.deuda && D.deudas.find(x => x.id === H.deuda.id), abono = H.deuda && !H.deuda.k;
  if (H.fijo || H.deuda) return `${cab(H.id ? (abono ? 'Editar abono' : 'Editar pago') : abono ? 'Abonar' : 'Pagar')}
    <div class="resumen"><div class="r"><span>${esc(H.nota || (fx && fx.n) || (dx && dx.n) || 'Pago')}</span><b>${H.fijo ? 'Del ' + fechaCorta(H.fijo.sem) : abono ? (dx ? 'Le debes ' + plata(estadoDeuda(dx).debe + (H.id ? numero(H.monto) : 0)) : 'Abono') : 'Cuota ' + H.deuda.k + (dx ? ' de ' + dx.total : '')}</b></div></div>
    <div><label class="l" for="hg">${abono ? '¿Cuánto abonaste?' : '¿Cuánto pagaste?'}</label>${campoPlata('monto', H.monto, 'hg', '', 'grande rojo')}${errorDe('monto')}</div>
    <div><span class="l">¿De dónde salió el dinero?</span><div class="seg"><button class="${H.de === 'mano' ? 'sel' : ''}" data-a="h-de" data-v="mano">En efectivo</button><button class="${H.de === 'cuenta' ? 'sel' : ''}" data-a="h-de" data-v="cuenta">De la cuenta</button></div><p class="m" id="quedan" style="margin-top:8px">${quedan()}</p></div>
    ${fechaHora()}
    <button class="btn rojo" data-a="guardar">${H.id ? 'Guardar cambios' : abono ? 'Abonar' : 'Pagar'}</button>
    ${H.id ? '<button class="btn borrar" data-a="borrar">Borrar este pago</button>' : ''}`;
  return `${cab(H.id ? 'Editar gasto' : 'Nuevo gasto')}
    <div><label class="l" for="hg">¿Cuánto gastaste?</label>${campoPlata('monto', H.monto, 'hg', '', 'grande rojo')}${errorDe('monto')}</div>
    <div><span class="l">¿En qué?</span><div class="cats">${CATS_ELEGIR.map(k => `<button class="${H.cat === k ? 'sel' : ''}" style="--c:${CATS[k].c}" data-a="h-cat" data-v="${k}"><span class="ic">${CATS[k].l}</span>${CATS[k].n}</button>`).join('')}</div></div>
    ${hTaller()}
    <div><span class="l">¿De dónde salió el dinero?</span><div class="seg"><button class="${H.de === 'mano' ? 'sel' : ''}" data-a="h-de" data-v="mano">En efectivo</button><button class="${H.de === 'cuenta' ? 'sel' : ''}" data-a="h-de" data-v="cuenta">De la cuenta</button></div><p class="m" id="quedan" style="margin-top:8px">${quedan()}</p></div>
    ${fechaHora()}${campoNota()}
    <button class="btn rojo" data-a="guardar">${H.id ? 'Guardar cambios' : 'Guardar gasto'}</button>
    ${H.id ? '<button class="btn borrar" data-a="borrar">Borrar este gasto</button>' : ''}`;
}

/* me pagó */
function nuevoCobro(a, m) {
  if (m) return abrir({tipo: 'cobro', id: m.id, app: m.app, monto: m.monto, f: m.f, h: m.h, nota: m.nota || ''});
  const s = saldos();
  abrir({tipo: 'cobro', app: a, monto: Math.max(0, s.debe[a]) || ''});
}
function hCobro() {
  const s = saldos(H.id), lista = PAGAN.filter(a => D.apps[a].on || a === H.app), queda = s.debe[H.app] - numero(H.monto);
  return `${cab(H.id ? 'Editar cobro' : 'Te pagó la app')}
    <div><span class="l">¿Quién te pagó?</span><div class="chips">${lista.map(a => `<button class="chip app ${H.app === a ? 'sel' : ''}" style="--c:${APPS[a].c};--t:${APPS[a].t}" data-a="h-app" data-v="${a}">${APPS[a].n}</button>`).join('')}</div></div>
    <div><label class="l" for="hg">¿Cuánto te depositó?</label>${campoPlata('monto', H.monto, 'hg', '', 'grande amb')}${errorDe('monto')}<p class="m" id="quedan" style="margin-top:8px">Te debía ${plata(s.debe[H.app])}. ${queda === 0 ? 'Queda en cero.' : queda > 0 ? `Te va a seguir debiendo ${plata(queda)}.` : `Te pagó ${plata(-queda)} de más.`}</p></div>
    <div class="resumen"><div class="r"><span>Entra a tu cuenta</span><b class="amb">${conSigno(numero(H.monto))}</b></div></div>
    ${fechaHora()}
    <button class="btn" data-a="guardar">${H.id ? 'Guardar cambios' : 'Guardar'}</button>
    ${H.id ? '<button class="btn borrar" data-a="borrar">Borrar este cobro</button>' : ''}`;
}

/* mover plata */
function nuevoPase(desde, m) {
  if (m) return abrir({tipo: 'pase', id: m.id, de: m.de, monto: m.monto, f: m.f, h: m.h, nota: m.nota || ''});
  abrir({tipo: 'pase', de: desde || 'mano', monto: ''});
}
function hPase() {
  const s = saldos(H.id), k = numero(H.monto), a = H.de === 'mano' ? 'cuenta' : 'mano';
  return `${cab(H.id ? 'Editar movimiento' : 'Mover dinero')}
    <div class="dos"><div class="caja plata mano"><span class="m">En efectivo</span><b>${plata(s.mano)}</b></div><div class="caja plata"><span class="m">En la cuenta</span><b>${plata(s.cuenta)}</b></div></div>
    <div><span class="l">¿Qué hiciste?</span><div class="seg"><button class="${H.de === 'mano' ? 'sel' : ''}" data-a="h-de" data-v="mano">Deposité</button><button class="${H.de === 'cuenta' ? 'sel' : ''}" data-a="h-de" data-v="cuenta">Retiré efectivo</button></div></div>
    <div><label class="l" for="hg">¿Cuánto?</label>${campoPlata('monto', H.monto, 'hg', '', 'grande')}${errorDe('monto')}</div>
    <div class="resumen" id="resumen"><div class="r"><span>En efectivo tendrás</span><b>${plata(s.mano + (a === 'mano' ? k : -k))}</b></div><div class="r"><span>En la cuenta tendrás</span><b>${plata(s.cuenta + (a === 'cuenta' ? k : -k))}</b></div></div>
    ${fechaHora()}
    <button class="btn" data-a="guardar">${H.id ? 'Guardar cambios' : 'Guardar'}</button>
    ${H.id ? '<button class="btn borrar" data-a="borrar">Borrar este movimiento</button>' : ''}`;
}

/* corrección suelta (solo se puede borrar) */
function hAjuste() {
  const m = D.movs.find(x => x.id === H.id);
  return `${cab('Corrección de saldo')}
    <div class="resumen"><div class="r"><span>${m.dest === 'mano' || m.dest === 'cuenta' ? LUGAR[m.dest] : 'Lo que debe ' + APPS[m.dest].n}</span><b>${conSigno(m.monto)}</b></div><div class="r"><span>Día</span><b>${aFecha(m.f).getDate()} de ${MESES[aFecha(m.f).getMonth()]}</b></div></div>
    <p class="m">Para cambiar un saldo, usa Ajustes, Corregir saldos.</p>
    <button class="btn borrar" data-a="borrar">Borrar esta corrección</button>`;
}

/* corregir saldos */
function abrirCorregir() {
  const s = saldos(), debe = {}, signo = {};
  PAGAN.forEach(a => { debe[a] = Math.abs(s.debe[a]) || ''; signo[a] = s.debe[a] < 0 ? -1 : 1; });
  abrir({tipo: 'corregir', mano: Math.max(0, s.mano) || '', cuenta: Math.max(0, s.cuenta) || '', debe, signo});
}
function hCorregir() {
  return `${cab('Corregir saldos')}
    <p class="m">Escribe lo que tienes de verdad hoy. La app anota la diferencia como una corrección.</p>
    <div class="dos"><div><label class="l" for="cm">En efectivo</label>${campoPlata('c-mano', H.mano, 'cm')}</div><div><label class="l" for="cc">En la cuenta</label>${campoPlata('c-cuenta', H.cuenta, 'cc')}</div></div>
    ${appsOn().map(a => `<div><label class="l" for="cd${a}">${APPS[a].n}</label><div class="seg" style="margin-bottom:8px"><button class="${H.signo[a] > 0 ? 'sel' : ''}" data-a="c-signo" data-v="${a}:1">Me debe</button><button class="${H.signo[a] < 0 ? 'sel' : ''}" data-a="c-signo" data-v="${a}:-1">Le debo</button></div>${campoPlata('c-debe', H.debe[a], 'cd' + a, a)}</div>`).join('')}
    <button class="btn" data-a="guardar">Guardar</button>`;
}

function hBorrarTodo() {
  return `${cab('Borrar todo')}
    <p>Se borran todos tus viajes, gastos y saldos de este celular. No se puede deshacer.</p>
    <p class="m">Si quieres, antes guarda una copia desde Ajustes.</p>
    <button class="btn rojo" data-a="guardar">Sí, borrar todo</button>
    <button class="btn sec" data-a="cerrar">No, dejarlo como está</button>`;
}
function hSubir() {
  return `${cab('Recuperar una copia')}
    <p>La copia tiene <b>${H.datos.movs.length}</b> movimientos${H.datos.respaldo ? `, guardada el ${esc(H.datos.respaldo)}` : ''}. Lo que hay ahora en la app se reemplaza.</p>
    <button class="btn" data-a="guardar">Recuperar</button>
    <button class="btn sec" data-a="cerrar">Cancelar</button>`;
}

/* guardar lo que está en la hoja */
function fallo(k, t) { H.err = k; H.errTxt = t; pintarHoja(); const i = $(`#hoja [data-c="${k}"]`); if (i) i.focus(); }
function poner(m) {
  if (H.id) { const i = D.movs.findIndex(x => x.id === H.id); D.movs[i] = Object.assign({id: H.id}, m); }
  else D.movs.push(Object.assign({id: uid()}, m));
  ordenar();
}
function guardarHoja() {
  const t = H.tipo, base = {f: H.f || hoy(), h: H.h || '00:00', nota: (H.nota || '').trim()};
  if (t === 'viaje') {
    const g = numero(H.gan); if (!g) return fallo('gan', 'Escribe cuánto te queda a ti.');
    const m = Object.assign({t, app: H.app, pago: H.pago, gan: g}, base);
    if (H.app !== 'particular' && H.pago === 'efectivo' && numero(H.mano)) m.mano = numero(H.mano);
    if (H.ag) { m.ag = H.ag; marcarHecho(H.ag, true); }
    const antes = ganadoEl(hoy()).g;
    poner(m); fin(chequearMeta(antes) ? '¡Llegaste a tu meta de hoy!' : H.id ? 'Viaje cambiado' : H.ag ? 'Viaje guardado y marcado como hecho' : 'Viaje guardado');
  } else if (t === 'agendar') {
    return guardarAgendado();
  } else if (t === 'fijos') {
    return guardarFijos();
  } else if (t === 'meta') {
    return guardarMeta();
  } else if (t === 'deuda') {
    return guardarDeuda();
  } else if (t === 'tarea') {
    return guardarTarea();
  } else if (t === 'km') {
    const k = numero(H.km); if (!k) return fallo('km', 'Escribe los km que marca el auto.');
    A().km = k; A().kmF = hoy(); ui.autoSeg = 'mant'; fin('Kilometraje anotado');
  } else if (t === 'mant') {
    return guardarMant();
  } else if (t === 'venc') {
    return guardarVenc();
  } else if (t === 'gasto') {
    const k = numero(H.monto); if (!k) return fallo('monto', H.fijo || H.deuda ? 'Escribe cuánto pagaste.' : 'Escribe cuánto gastaste.');
    const m = Object.assign({t, monto: k, cat: H.cat, de: H.de}, base);
    if (H.fijo) m.fijo = H.fijo;
    if (H.deuda) m.deuda = H.deuda;
    if (H.cat === 'taller' && H.mant && A().mant.some(x => x.id === H.mant)) {
      const km = numero(H.km); if (!km) return fallo('km', 'Escribe el kilometraje del auto.');
      const x = A().mant.find(z => z.id === H.mant);
      m.mant = H.mant; m.km = km; m.antes = H.id && H.antes !== undefined ? H.antes : x.ult;
      x.ult = km; if (km > A().km) { A().km = km; A().kmF = m.f; }
    }
    poner(m); fin(H.deuda && !H.id ? (H.deuda.k ? 'Cuota pagada' : 'Abono anotado') : H.fijo ? (H.id ? 'Pago cambiado' : 'Pago anotado') : H.id ? 'Gasto cambiado' : m.mant ? 'Gasto guardado y kilometraje anotado' : 'Gasto guardado');
  } else if (t === 'cobro') {
    const k = numero(H.monto); if (!k) return fallo('monto', 'Escribe cuánto te depositó.');
    poner(Object.assign({t, app: H.app, monto: k}, base)); fin('Anotado');
  } else if (t === 'pase') {
    const k = numero(H.monto); if (!k) return fallo('monto', 'Escribe cuánto.');
    poner(Object.assign({t, de: H.de, a: H.de === 'mano' ? 'cuenta' : 'mano', monto: k}, base)); fin('Anotado');
  } else if (t === 'corregir') {
    const s = saldos(), f = hoy(), h = hora(); let n = 0;
    const ajuste = (dest, dif) => { if (dif) { D.movs.push({id: uid(), t: 'ajuste', dest, monto: dif, f, h, nota: ''}); n++; } };
    ajuste('mano', numero(H.mano) - s.mano); ajuste('cuenta', numero(H.cuenta) - s.cuenta);
    appsOn().forEach(a => ajuste(a, numero(H.debe[a]) * H.signo[a] - s.debe[a]));
    ordenar(); fin(n ? 'Saldos corregidos' : 'No había nada que cambiar');
  } else if (t === 'borrartodo') {
    const v = D; D = inicial(); D.nombre = v.nombre; D.dispositivo = v.dispositivo; D.push = v.push; D.auto = Object.assign(v.auto, {desde: hoy()}); D.meta = v.meta; D.letra = v.letra; D.clientes = v.clientes; ui.tab = 'inicio'; fin('Listo, empiezas de cero'); sincronizar(true);
  } else if (t === 'subir') {
    const v = D; D = H.datos; D.listo = true; D.dispositivo = v.dispositivo; D.push = v.push; D.sincro = null; fin('Copia recuperada'); sincronizar(true);
  }
}
function fin(txt) { guardar(); cerrar(); pintar(); aviso(txt); pedirSincro(); }
function borrarMov() {
  const i = D.movs.findIndex(x => x.id === H.id); if (i < 0) return cerrar();
  borrado = D.movs.splice(i, 1)[0]; if (borrado.ag) marcarHecho(borrado.ag, false); mantDeGasto(borrado, false); guardar(); cerrar(); pintar(); pedirSincro();
  aviso('Borrado', 'Deshacer', () => { if (borrado) { D.movs.push(borrado); if (borrado.ag) marcarHecho(borrado.ag, true); mantDeGasto(borrado, true); ordenar(); borrado = null; guardar(); pintar(); pedirSincro(); aviso('Recuperado'); } });
}

/* si se borra el gasto de taller, vuelve el kilometraje del cambio anterior */
function mantDeGasto(m, si) {
  const x = m && m.mant && A().mant.find(z => z.id === m.mant); if (!x) return;
  if (si) x.ult = m.km; else if (x.ult === m.km) x.ult = m.antes == null ? null : m.antes;
}

/* ---------- avisos ---------- */
let tAviso = null;
function aviso(txt, boton, accion) {
  const a = $('#aviso'); clearTimeout(tAviso);
  a.innerHTML = `<span>${esc(txt)}</span>${boton ? `<button data-a="aviso">${esc(boton)}</button>` : ''}`;
  a.onclick = e => { if (e.target.closest('[data-a="aviso"]') && accion) { a.hidden = true; accion(); } };
  a.hidden = false; tAviso = setTimeout(() => { a.hidden = true; }, boton ? 6000 : 2600);
}

/* ---------- copia de datos ---------- */
function bajarCopia() {
  D.respaldo = `${aFecha(hoy()).getDate()} de ${MESES[aFecha(hoy()).getMonth()]}`;
  try {
    const b = new Blob([JSON.stringify(D, null, 1)], {type: 'application/json'}), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = `uber-wallet-${hoy()}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    guardar(); pintar(); aviso('Copia guardada en Descargas');
  } catch (e) { aviso('No se pudo guardar la copia'); }
}
function leerCopia(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.movs) || !d.apps) throw 0;
      const base = inicial(); PAGAN.forEach(a => { d.apps[a] = Object.assign({}, base.apps[a], d.apps[a]); }); if (!Array.isArray(d.agenda)) d.agenda = []; arreglarAuto(d); arreglarMeta(d); arreglarDeudas(d); arreglarExtras(d);
      abrir({tipo: 'subir', datos: Object.assign(base, d)});
    } catch (e) { aviso('Ese archivo no es una copia de Uber Wallet'); }
  };
  r.readAsText(file);
}

/* ---------- agenda ---------- */
const AVISAR = [[0, 'Sin aviso'], [15, '15 min'], [30, '30 min'], [60, '1 hora'], [1440, '1 día']];
const REPETIR = [['no', 'No'], ['semana', 'Cada semana'], ['lv', 'Lun a vie']];
const textoAviso = n => n === 1440 ? 'Te aviso 1 día antes' : n === 60 ? 'Te aviso 1 hora antes' : n ? `Te aviso ${n} min antes` : 'Sin aviso';
function ocurre(a, f) {
  if ((a.saltar || []).includes(f)) return false;
  if (a.rep === 'no') return a.f === f;
  if (f < a.f) return false;
  const d = aFecha(f).getDay();
  return a.rep === 'semana' ? d === aFecha(a.f).getDay() : d >= 1 && d <= 5;
}
const delDia = f => D.agenda.filter(a => ocurre(a, f)).sort((x, y) => x.h.localeCompare(y.h)).map(a => ({a, f, hecho: (a.hechos || []).includes(f)}));
function etiquetaDia(f) {
  const d = aFecha(f), n = `${DIAS[d.getDay()]} ${d.getDate()}`;
  if (f === hoy()) return `Hoy · ${n}`;
  if (f === sumDias(hoy(), 1)) return `Mañana · ${n}`;
  return cap(n);
}
function repTexto(a) { return a.rep === 'semana' ? `Se repite cada ${DIAS[aFecha(a.f).getDay()]}` : a.rep === 'lv' ? 'Se repite de lunes a viernes' : ''; }
/* Waze: navega a una dirección (Waze no hace paradas intermedias, por eso son dos botones: buscarlo y llevarlo) */
const waze = dir => dir ? 'https://waze.com/ul?navigate=yes&q=' + encodeURIComponent(dir) : '';
function ruta(a) { return [a.desde, a.hasta].filter(Boolean).join(' → '); }

function tarjetaAgenda({a, f, hecho}) {
  const sub = repTexto(a) || (a.precio ? 'Precio acordado' : '');
  return `<div class="ag ${a.rep !== 'no' ? 'rep' : ''} ${hecho ? 'hecho' : ''}">
    <button class="ag-top" data-a="ag-editar" data-v="${a.id}" data-f="${f}"><span class="ag-h">${esc(a.h)}</span><span class="txt"><b>${esc(a.cliente || 'Viaje agendado')}</b>${ruta(a) ? `<span class="m">${esc(ruta(a))}</span>` : ''}</span></button>
    <div class="r ag-med"><span class="m">${esc(sub)}</span>${a.precio ? `<b class="amb">${plata(a.precio)}</b>` : ''}</div>
    ${hecho ? '<span class="ok">✓ Ya lo hiciste</span>' : `<span class="aviso-t">${a.aviso ? '<i>!</i>' : ''}${textoAviso(a.aviso)}</span>
    <div class="ag-bot">${a.desde || a.hasta ? `<a class="mini-b ir" href="${esc(waze(a.desde || a.hasta))}" target="_blank" rel="noopener">Iniciar viaje</a>` : ''}${a.desde && a.hasta ? `<a class="mini-b ir2" href="${esc(waze(a.hasta))}" target="_blank" rel="noopener">Ir al destino</a>` : ''}${a.tel ? `<a class="mini-b" href="tel:${esc(a.tel.replace(/[^\d+]/g, ''))}">Llamar</a>` : ''}<button class="mini-b si" data-a="ag-hecho" data-v="${a.id}" data-f="${f}">Ya lo hice</button></div>`}
  </div>`;
}

function cajaAvisos() {
  const e = pushEstado();
  if (e === 'activo') return D.sincro && D.sincro.error ? '<div class="caja aviso-c"><b>Avisos al celular</b><span class="m">No se pudieron actualizar los avisos. Se vuelve a intentar cuando tengas internet.</span></div>' : '';
  const txt = {
    apagado: 'Actívalos para que te recuerde todo al celular: viajes, pagos, cuotas, tareas y vencimientos, aunque la app esté cerrada.',
    iphone: 'En iPhone, primero agrega la app a la pantalla de inicio (Compartir, Agregar a inicio) y ábrela desde el ícono.',
    bloqueado: 'Este celular tiene bloqueados los avisos de la app. Puedes permitirlos en la configuración del celular.',
    'sin-soporte': 'Este navegador no permite avisos. Abre la app desde el ícono en tu celular.'
  }[e];
  return `<div class="caja aviso-c"><div class="r"><b>Avisos al celular</b>${e === 'apagado' ? '<button class="pill" data-a="activar">Activar</button>' : ''}</div><span class="m">${txt}</span></div>`;
}

function vAgenda() {
  const lunes = lunesDe(ui.dia), m = aFecha(ui.dia);
  const tira = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const f = sumDias(lunes, i), d = aFecha(f), hay = delDia(f).some(x => !x.hecho);
    return `<button class="dd ${f === ui.dia ? 'sel' : ''} ${f === hoy() ? 'hoy' : ''}" data-a="ag-dia" data-v="${f}"><span>${'DLMMJVS'[d.getDay()]}</span><b>${d.getDate()}</b><i class="${hay ? 'on' : ''}"></i></button>`;
  }).join('');
  let bloques = '';
  for (let i = 0; i < 7; i++) {
    const f = sumDias(ui.dia, i), l = delDia(f);
    if (l.length) bloques += `<div class="dia">${etiquetaDia(f)}</div>${l.map(tarjetaAgenda).join('')}`;
  }
  return `
    <div class="tit"><h1>Agenda</h1><button class="pill" data-a="agendar">+ Viaje</button></div>
    ${cajaAvisos()}
    <div class="semnav"><button data-a="ag-sem" data-v="-1" aria-label="Semana anterior">‹</button><h2>${cap(MESES[m.getMonth()])} ${m.getFullYear()}</h2>${ui.dia !== hoy() ? '<button class="link" data-a="ag-dia" data-v="' + hoy() + '">Hoy</button>' : ''}<button data-a="ag-sem" data-v="1" aria-label="Semana siguiente">›</button></div>
    <div class="tira">${tira}</div>
    ${bloques || `<div class="caja vacio">No tienes viajes agendados ${ui.dia === hoy() ? 'esta semana' : 'en estos días'}.<br>Toca <b class="amb">+ Viaje</b> para agendar uno.</div>`}
    ${bloques ? '<p class="m nota">"Ya lo hice" carga el viaje con el precio acordado.</p>' : ''}`;
}

/* agendar o editar un viaje de la agenda */
function nuevoAgendado(a, f) {
  if (a) return abrir({tipo: 'agendar', id: a.id, cliente: a.cliente, tel: a.tel, desde: a.desde, hasta: a.hasta, f: a.f, h: a.h, precio: a.precio || '', aviso: a.aviso, rep: a.rep, app: a.app, fOcu: f});
  const ult = D.agenda[D.agenda.length - 1];
  abrir({tipo: 'agendar', cliente: '', tel: '', desde: '', hasta: '', f: ui.dia < hoy() ? hoy() : ui.dia, h: '', precio: '', aviso: ult ? ult.aviso : 30, rep: 'no', app: 'particular'});
}
function previaAviso() {
  if (!H.aviso) return '<span class="m">Sin aviso para este viaje.</span>';
  if (!H.h || !H.f) return '<span class="m">Elige el día y la hora para ver cuándo te llega el aviso.</span>';
  const ini = new Date(aFecha(H.f).getTime()); const [hh, mm] = H.h.split(':').map(Number); ini.setHours(hh, mm, 0, 0);
  const c = new Date(ini.getTime() - H.aviso * 60000), cuando = aTexto(c) === H.f ? `a las ${pad(c.getHours())}:${pad(c.getMinutes())}` : `el ${DIAS[c.getDay()]} ${c.getDate()} a las ${pad(c.getHours())}:${pad(c.getMinutes())}`;
  const t = textoNotif({cliente: H.cliente, h: H.h, hasta: H.hasta, aviso: H.aviso});
  return `<span class="m">${pushEstado() === 'activo' ? 'Te llegará un aviso al celular' : 'Si activas los avisos, te llegará uno'} ${cuando}:</span><b>${esc(t.titulo)}</b>`;
}
function hAgendar() {
  return `${cab(H.id ? 'Editar viaje agendado' : 'Agendar viaje')}
    ${chipsClientes()}
    <div class="dos"><div><label class="l" for="ac">Cliente</label><div class="campo"><input id="ac" data-c="cliente" value="${esc(H.cliente)}" maxlength="30" placeholder="Ej: Marta"></div></div>
    <div><label class="l" for="at">Teléfono (opcional)</label><div class="campo"><input id="at" data-c="tel" value="${esc(H.tel)}" maxlength="20" inputmode="tel" placeholder="Ej: 11 2345 6789"></div></div></div>
    <div><label class="l" for="ad">Dónde lo buscas</label><div class="campo"><input id="ad" data-c="desde" value="${esc(H.desde)}" maxlength="80" autocomplete="street-address" placeholder="Dirección, ej: Av. Corrientes 1234, CABA"></div></div>
    <div><label class="l" for="ah">A dónde va</label><div class="campo"><input id="ah" data-c="hasta" value="${esc(H.hasta)}" maxlength="80" placeholder="Dirección, ej: Hospital Italiano, CABA"></div><p class="m" style="margin-top:6px">"Iniciar viaje" abre Waze para ir a buscarlo, e "Ir al destino" lo lleva a donde va.</p></div>
    <div class="dos"><div><label class="l" for="hf">${H.rep === 'no' ? 'Día' : 'Desde el día'}</label><div class="campo"><input id="hf" type="date" data-c="f" value="${H.f}"></div></div>
    <div><label class="l" for="hh">Hora</label><div class="campo"><input id="hh" type="time" data-c="h" value="${H.h}"></div>${errorDe('h')}</div></div>
    <div><label class="l" for="ap">Precio acordado (opcional)</label>${campoPlata('precio', H.precio, 'ap', '', 'amb')}</div>
    <div><span class="l">Avisarme</span><div class="chips">${AVISAR.map(([n, t]) => `<button class="chip ${H.aviso === n ? 'sel' : ''}" data-a="h-aviso" data-v="${n}">${t}</button>`).join('')}</div></div>
    <div><span class="l">Repetir</span><div class="chips">${REPETIR.map(([k, t]) => `<button class="chip ${H.rep === k ? 'sel' : ''}" data-a="h-rep" data-v="${k}">${t}</button>`).join('')}</div></div>
    <div class="resumen" id="previa">${previaAviso()}</div>
    <button class="btn" data-a="guardar">${H.id ? 'Guardar cambios' : 'Guardar en la agenda'}</button>
    ${H.id ? (H.rep !== 'no' && H.fOcu ? `<button class="btn sec" data-a="a-saltar">Quitar solo el ${DIAS[aFecha(H.fOcu).getDay()]} ${aFecha(H.fOcu).getDate()}</button><button class="btn borrar" data-a="a-borrar">Borrar todas las repeticiones</button>` : '<button class="btn borrar" data-a="a-borrar">Borrar de la agenda</button>') : ''}`;
}
function guardarAgendado() {
  if (!H.h) return fallo('h', 'Elige la hora.');
  const a = {cliente: (H.cliente || '').trim(), tel: (H.tel || '').trim(), desde: (H.desde || '').trim(), hasta: (H.hasta || '').trim(), f: H.f || hoy(), h: H.h, precio: numero(H.precio), aviso: H.aviso, rep: H.rep, app: 'particular'};
  recordarCliente(a);
  if (H.id) { const v = D.agenda.find(x => x.id === H.id); Object.assign(v, a); }
  else D.agenda.push(Object.assign({id: uid(), hechos: [], saltar: []}, a));
  ui.dia = a.rep === 'no' ? a.f : (ui.dia < a.f ? a.f : ui.dia);
  if (ui.tab !== 'agenda') ui.tab = 'agenda';
  fin(H.id ? 'Viaje agendado cambiado' : 'Viaje agendado'); pedirSincro();
}
let agBorrado = null;
function borrarAgendado(soloUno) {
  const i = D.agenda.findIndex(x => x.id === H.id); if (i < 0) return cerrar();
  const a = D.agenda[i];
  if (soloUno) { agBorrado = {id: a.id, saltar: H.fOcu}; a.saltar = (a.saltar || []).concat(H.fOcu); }
  else agBorrado = {i, a: D.agenda.splice(i, 1)[0]};
  guardar(); cerrar(); pintar(); pedirSincro();
  aviso(soloUno ? 'Quitado ese día' : 'Borrado de la agenda', 'Deshacer', () => {
    if (!agBorrado) return;
    if (agBorrado.saltar) { const v = D.agenda.find(x => x.id === agBorrado.id); if (v) v.saltar = v.saltar.filter(x => x !== agBorrado.saltar); }
    else D.agenda.splice(agBorrado.i, 0, agBorrado.a);
    agBorrado = null; guardar(); pintar(); pedirSincro(); aviso('Recuperado');
  });
}
/* "Ya lo hice": abre el viaje ya completo */
function yaLoHice(id, f) {
  const a = D.agenda.find(x => x.id === id); if (!a) return;
  const nota = (a.cliente || 'Viaje agendado').slice(0, 60);
  abrir({tipo: 'viaje', app: 'particular', pago: 'efectivo', gan: a.precio || '', mano: '', f: f > hoy() ? hoy() : f, h: a.h, nota, ag: {id, f}});
}
function marcarHecho(ag, si) {
  const a = ag && D.agenda.find(x => x.id === ag.id); if (!a) return;
  a.hechos = (a.hechos || []).filter(x => x !== ag.f); if (si) a.hechos.push(ag.f);
  pedirSincro();
}

/* ---------- auto: pagos fijos, mantenimiento y vencimientos ---------- */
function autoInicial() {
  return {
    dia: 3, desde: hoy(),
    fijos: [{id: 'alquiler', n: 'Alquiler del auto', monto: 310000, lim: 28}, {id: 'gas', n: 'Cuota del gas', monto: 50000, lim: 16}],
    km: 0, kmF: '',
    mant: [{id: 'aceite', n: 'Cambio de aceite', cada: 10000, ult: null}, {id: 'service', n: 'Service completo', cada: 20000, ult: null}],
    venc: []
  };
}
function arreglarAuto(d) {
  const b = autoInicial();
  if (!d.auto || typeof d.auto !== 'object') d.auto = b;
  ['fijos', 'mant', 'venc'].forEach(k => { if (!Array.isArray(d.auto[k])) d.auto[k] = b[k]; });
  if (!(d.auto.dia >= 0 && d.auto.dia <= 6)) d.auto.dia = 3;
  if (!d.auto.desde) d.auto.desde = b.desde;
  d.auto.km = Number(d.auto.km) || 0;
  return d;
}
const A = () => D.auto;
const diaPago = () => A().dia;
const proximoDia = (f, dia) => { const d = aFecha(f).getDay(); return sumDias(f, (dia - d + 7) % 7); };
const fechaCorta = f => { const d = aFecha(f); return `${DIAS[d.getDay()]} ${d.getDate()}`; };
const fechaLarga = f => { const d = aFecha(f), y = d.getFullYear() !== aFecha(hoy()).getFullYear() ? ' ' + d.getFullYear() : ''; return `${DIAS[d.getDay()]} ${d.getDate()} ${MES3[d.getMonth()]}${y}`; };
const diasHasta = f => Math.round((aFecha(f) - aFecha(hoy())) / 86400000);

/* pagos fijos de cada semana: se marcan pagados con los gastos que tienen fijo:{id, sem} */
function pagosDe(sem) {
  const r = {};
  D.movs.forEach(m => { if (m.t === 'gasto' && m.fijo && m.fijo.sem === sem) r[m.fijo.id] = m; });
  return r;
}
function faltaDe(sem) {
  const p = pagosDe(sem);
  return A().fijos.reduce((t, x) => t + (p[x.id] ? 0 : x.monto), 0);
}
const totalFijos = () => A().fijos.reduce((t, x) => t + x.monto, 0);
const primerPago = () => proximoDia(A().desde, diaPago());
/* el pago que toca: el más viejo sin pagar, o el de esta semana, o el siguiente */
function proximoPago() {
  if (!A().fijos.length || !totalFijos()) return null;
  const esta = proximoDia(hoy(), diaPago());
  let s = primerPago();
  while (s < esta && !faltaDe(s)) s = sumDias(s, 7);
  if (s < esta) return s;
  s = esta;
  for (let i = 0; i < 60 && !faltaDe(s); i++) s = sumDias(s, 7);
  return s;
}
function cuandoPago(sem) {
  const n = diasHasta(sem);
  if (n < 0) return 'Atrasado · ' + fechaCorta(sem);
  if (n === 0) return 'Hoy · ' + fechaCorta(sem);
  if (n === 1) return 'Mañana · ' + fechaCorta(sem);
  return cap(fechaCorta(sem));
}
const tienes = () => { const s = saldos(); return Math.max(0, s.mano) + Math.max(0, s.cuenta); };

/* mantenimiento por kilómetros */
function estadoKm(x) {
  const km = A().km;
  if (!km || x.ult == null || !x.cada) return null;
  const falta = x.ult + x.cada - km, p = Math.min(1, Math.max(0, (km - x.ult) / x.cada));
  return {falta, p, cerca: falta <= Math.max(500, x.cada * 0.15), pasado: falta < 0};
}
const textoKm = e => e.pasado ? `Te pasaste ${miles(-e.falta)} km` : e.falta === 0 ? 'Te toca ahora' : `Faltan ${miles(e.falta)} km`;

/* vencimientos por fecha */
function textoFalta(n) {
  if (n < -1) return `Venció hace ${-n} días`;
  if (n === -1) return 'Venció ayer';
  if (n === 0) return 'Vence hoy';
  if (n === 1) return 'Mañana';
  if (n <= 45) return `En ${n} días`;
  if (n < 365) { const m = Math.round(n / 30.4); return m <= 1 ? 'En 1 mes' : `En ${m} meses`; }
  const a = Math.round(n / 365); return a <= 1 ? 'En 1 año' : `En ${a} años`;
}
const colorVenc = n => n <= 7 ? 'rojo' : n <= 30 ? 'amb' : 'gris';
const vencOrden = () => A().venc.slice().sort((a, b) => a.f.localeCompare(b.f));
function siguienteFecha(f, rep) {
  const d = aFecha(f), dia = d.getDate();
  if (rep === 'mes') d.setMonth(d.getMonth() + 1, 1); else if (rep === 'anio') d.setFullYear(d.getFullYear() + 1, d.getMonth(), 1); else return f;
  const ult = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(dia, ult));
  return aTexto(d);
}

/* avisos del auto para los próximos 30 días (los manda el servidor aunque la app esté cerrada) */
function avisosAuto(t0) {
  const r = [], fin = t0 + 31 * 86400000, a = A();
  const en = (f, hh) => { const d = aFecha(f); d.setHours(hh, 0, 0, 0); return d.getTime(); };
  const poner = (id, c, titulo, cuerpo) => { if (c > t0 && c <= fin) r.push({id, cuando: new Date(c).toISOString(), titulo, cuerpo}); };
  // pagos fijos: la noche anterior a las 21 y el mismo día a las 9
  if (a.fijos.length && totalFijos()) {
    let s = proximoDia(aTexto(new Date(t0)), a.dia);
    if (s < primerPago()) s = primerPago();
    for (let i = 0; i < 6; i++, s = sumDias(s, 7)) {
      const p = pagosDe(s), pend = a.fijos.filter(x => !p[x.id]), falta = pend.reduce((t, x) => t + x.monto, 0);
      if (!falta) continue;
      const cuerpo = pend.map(x => `${x.n} ${plata(x.monto)}`).join(' · ').slice(0, 200);
      poner(`fijo|${s}|n`, en(sumDias(s, -1), 21), `Mañana pagas ${plata(falta)}`, cuerpo);
      poner(`fijo|${s}|d`, en(s, 9), `Hoy pagas ${plata(falta)}`, cuerpo);
    }
  }
  // vencimientos: 7 días antes y 1 día antes, a las 9
  a.venc.forEach(v => {
    const cuerpo = (`Vence el ${fechaLarga(v.f)}` + (v.nota ? ' · ' + v.nota : '')).slice(0, 200);
    poner(`venc|${v.id}|${v.f}|7`, en(sumDias(v.f, -7), 9), `${v.n}: vence en 7 días`.slice(0, 120), cuerpo);
    poner(`venc|${v.id}|${v.f}|1`, en(sumDias(v.f, -1), 9), `${v.n}: vence mañana`.slice(0, 120), cuerpo);
    poner(`venc|${v.id}|${v.f}|0`, en(v.f, 9), `${v.n}: vence hoy`.slice(0, 120), cuerpo);
  });
  return r;
}

/* alertas en Inicio */
function alertasInicio() {
  const h = [], sem = proximoPago();
  if (sem && diasHasta(sem) <= 1) {
    const falta = faltaDe(sem), n = diasHasta(sem), t = tienes();
    const tit = n < 0 ? `Quedó pendiente el pago del ${fechaCorta(sem)}: ${plata(falta)}` : `${n === 0 ? 'Hoy' : 'Mañana'} pagas ${plata(falta)} de tus pagos fijos`;
    h.push(`<button class="alerta" data-a="ir-auto" data-v="fijos"><i>!</i><span class="txt"><b>${tit}</b><span>${t >= falta ? 'Te alcanza con lo que tienes' : 'Te faltan ' + plata(falta - t)}</span></span><span class="gris">›</span></button>`);
  }
  vencOrden().forEach(v => {
    const n = diasHasta(v.f); if (n > 7 || h.length >= 3) return;
    h.push(`<button class="alerta ${n <= 1 ? '' : 'am'}" data-a="ir-auto" data-v="mant"><i>!</i><span class="txt"><b>${esc(v.n)} ${n < 0 ? 'venció el ' + fechaCorta(v.f) : n === 0 ? 'vence hoy' : 'vence el ' + fechaCorta(v.f)}</b></span><span class="gris">›</span></button>`);
  });
  A().mant.forEach(x => {
    const e = estadoKm(x); if (!e || h.length >= 3 || !(e.pasado || e.falta <= 500)) return;
    h.push(`<button class="alerta ${e.pasado ? '' : 'am'}" data-a="ir-auto" data-v="mant"><i>!</i><span class="txt"><b>${esc(x.n)}: ${textoKm(e).toLowerCase()}</b></span><span class="gris">›</span></button>`);
  });
  return h.join('');
}

function vAuto() {
  const seg = ui.autoSeg === 'mant' ? 'mant' : 'fijos';
  return `
    <div class="tit"><h1>Mi auto</h1>${seg === 'fijos' ? '<button class="pill" data-a="fijos-editar">Editar</button>' : '<button class="pill" data-a="auto-agregar">+ Agregar</button>'}</div>
    <div class="seg"><button class="${seg === 'fijos' ? 'sel' : ''}" data-a="auto-seg" data-v="fijos">Pagos fijos</button><button class="${seg === 'mant' ? 'sel' : ''}" data-a="auto-seg" data-v="mant">Mantenimiento</button></div>
    ${seg === 'fijos' ? vFijos() : vMant()}`;
}

function vFijos() {
  const a = A(), sem = proximoPago();
  if (!sem) return '<div class="caja vacio">No tienes pagos fijos anotados.<br>Toca <b class="amb">Editar</b> para agregarlos.</div>';
  const falta = faltaDe(sem), t = tienes(), p = Math.min(1, falta ? t / falta : 1), n = diasHasta(sem), pagos = pagosDe(sem);
  const filas = a.fijos.map(x => `<div class="fila"><span class="txt"><span><b>${esc(x.n)}</b></span><span class="m">${x.lim ? 'Fecha límite del mes: el ' + x.lim : 'Cada ' + DIAS[a.dia]}</span></span><span class="num">${plata(x.monto)}</span>${pagos[x.id] ? '<span class="pagado">✓ Pagado</span>' : `<button class="mp" data-a="fijo-pagar" data-v="${x.id}" data-f="${sem}">Pagar</button>`}</div>`).join('');
  const m = aFecha(hoy()), ini = primerPago();
  let lista = '';
  for (let s = proximoDia(aTexto(new Date(m.getFullYear(), m.getMonth(), 1)), a.dia); aFecha(s).getMonth() === m.getMonth(); s = sumDias(s, 7)) {
    const f = faltaDe(s), d = diasHasta(s), antes = s < ini;
    let est = '', cl = '', marca = 'vac';
    if (antes) { est = ''; marca = 'vac'; }
    else if (!f) { est = 'Pagado'; cl = 'amb'; marca = 'si'; }
    else if (f < totalFijos()) { est = d < 0 ? 'Falta ' + plata(f) : 'Pagaste una parte'; cl = d <= 1 ? 'rojo' : 'amb'; marca = d <= 1 ? 'ya' : 'vac'; }
    else if (d < 0) { est = 'Atrasado'; cl = 'rojo'; marca = 'ya'; }
    else if (d === 0) { est = 'Hoy'; cl = 'rojo'; marca = 'ya'; }
    else if (d === 1) { est = 'Mañana'; cl = 'rojo'; marca = 'ya'; }
    lista += `<div class="fila semp ${antes ? 'antes' : ''}"><span class="marca ${marca}"></span><span class="txt"><span>${cap(fechaCorta(s))}</span></span><span class="num gris">${plata(totalFijos())}</span><span class="est ${cl}">${est}</span></div>`;
  }
  const antes = DIAS[(a.dia + 6) % 7];
  return `
    <div class="caja hero-c">
      <span class="m">${cuandoPago(sem)}</span>
      <span class="enorme">${plata(falta)}</span>
      <span class="m">Tienes ${plata(t)} entre efectivo y cuenta</span>
      <div class="barra"><i style="width:${Math.round(p * 100)}%"></i></div>
      <div class="r">${t >= falta ? '<b class="amb">Ya te alcanza</b>' : `<b class="rojo">Te faltan ${plata(falta - t)}</b>`}<b class="amb">${Math.round(p * 100)}%</b></div>
    </div>
    <h3>CADA ${DIAS[a.dia].toUpperCase()}</h3>
    <div class="caja lista">${filas}</div>
    <h3>${MESES[m.getMonth()].toUpperCase()}</h3>
    <div class="caja lista">${lista}</div>
    <div class="resumen"><span>${pushEstado() === 'activo' ? 'Te aviso' : 'Si activas los avisos, te aviso'} el ${antes} a las 21 y el ${DIAS[a.dia]} a las 9.</span></div>
    ${pushEstado() === 'activo' ? '' : cajaAvisos()}
    <p class="m nota">Pagar lo descuenta de tu dinero y queda en Gastos.</p>`;
}

function vMant() {
  const a = A();
  const km = a.mant.map(x => {
    const e = estadoKm(x);
    const der = e ? `<b class="${e.pasado ? 'rojo' : e.cerca ? 'amb' : 'azul'}">${textoKm(e)}</b>` : '<span class="m">Toca para completar</span>';
    const sub = `Cada ${miles(x.cada)} km` + (x.ult != null ? ` · el último fue a los ${miles(x.ult)} km` : '');
    return `<button class="caja km-c" data-a="mant-editar" data-v="${x.id}"><div class="r"><b>${esc(x.n)}</b>${der}</div>${e ? `<div class="barra ${e.pasado ? 'ro' : e.cerca ? '' : 'az'}"><i style="width:${Math.round(e.p * 100)}%"></i></div>` : ''}<span class="m">${sub}</span></button>`;
  }).join('');
  const venc = vencOrden().map(v => {
    const n = diasHasta(v.f);
    return `<button class="fila" data-a="venc-editar" data-v="${v.id}"><span class="punto ${colorVenc(n)}"></span><span class="txt"><span><b>${esc(v.n)}</b></span><span class="m">${esc([v.nota, 'Vence el ' + fechaLarga(v.f)].filter(Boolean).join(' · '))}</span></span><span class="num ${colorVenc(n)}">${textoFalta(n)}</span></button>`;
  }).join('');
  return `
    <div class="caja r"><div><span class="m">Kilometraje</span><b class="km-n">${a.km ? miles(a.km) + ' km' : 'Sin anotar'}</b>${a.kmF ? `<span class="m">Anotado el ${fechaCorta(a.kmF)}</span>` : ''}</div><button class="mini-b" data-a="km-editar">Actualizar</button></div>
    ${!a.km ? '<p class="m">Anota el kilometraje y te digo cuánto falta para cada cambio.</p>' : ''}
    <h3>POR KILÓMETROS</h3>
    ${km || '<div class="caja vacio">No tienes nada por kilómetros.</div>'}
    <h3>POR FECHA</h3>
    ${venc ? `<div class="caja lista">${venc}</div>` : '<div class="caja vacio">Agrega el seguro, la patente o la licencia<br>y te aviso antes de que venzan.</div>'}
    <div class="resumen"><span>${pushEstado() === 'activo' ? 'Te aviso' : 'Si activas los avisos, te aviso'} 7 días y 1 día antes de cada fecha.</span></div>
    ${pushEstado() === 'activo' ? '' : cajaAvisos()}
    <p class="m nota">Al cargar un gasto de Taller, te pregunta si fue el cambio de aceite o el service.</p>`;
}

/* hojas del auto */
const campoNum = (c, v, id, suf, extra) => `<div class="campo"><input ${id ? `id="${id}"` : ''} data-c="${c}" ${extra ? `data-v="${extra}"` : ''} value="${v ? miles(numero(v)) : ''}" inputmode="numeric" autocomplete="off" placeholder="0">${suf ? `<span class="pre">${suf}</span>` : ''}</div>`;

function pagarFijo(id, sem) {
  const x = A().fijos.find(z => z.id === id); if (!x) return;
  const s = saldos();
  abrir({tipo: 'gasto', monto: x.monto, cat: 'fijo', de: s.cuenta >= x.monto || s.mano <= 0 ? 'cuenta' : 'mano', fijo: {id, sem}, nota: x.n});
}

function abrirFijos() { abrir({tipo: 'fijos', dia: A().dia, lista: A().fijos.map(x => Object.assign({}, x))}); }
function hFijos() {
  return `${cab('Pagos fijos')}
    <div><span class="l">¿Qué día pagas?</span><div class="dias7">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button class="${H.dia === i ? 'sel' : ''}" data-a="f-dia" data-v="${i}" aria-label="${DIAS[i]}">${'DLMMJVS'[i]}</button>`).join('')}</div></div>
    ${H.lista.map((x, i) => `<div class="caja col fijo-ed">
      <div class="r"><b>Pago ${i + 1}</b><button class="link rojo" data-a="f-quitar" data-v="${i}">Quitar</button></div>
      <div><label class="l" for="fn${i}">Nombre</label><div class="campo"><input id="fn${i}" data-c="fl-n" data-v="${i}" value="${esc(x.n)}" maxlength="30" placeholder="Ej: Alquiler del auto"></div>${H.err === 'n' + i ? `<p class="err">${H.errTxt}</p>` : ''}</div>
      <div class="dos"><div><label class="l" for="fm${i}">Monto</label>${campoPlata('fl-monto', x.monto, 'fm' + i, i)}${H.err === 'm' + i ? `<p class="err">${H.errTxt}</p>` : ''}</div>
      <div><label class="l" for="fd${i}">Fecha límite del mes</label>${campoNum('fl-lim', x.lim, 'fd' + i, '', i)}</div></div>
    </div>`).join('')}
    <button class="btn sec" data-a="f-agregar">+ Agregar otro pago</button>
    <div class="resumen" id="previa">${previaFijos()}</div>
    <button class="btn" data-a="guardar">Guardar</button>`;
}
function previaFijos() {
  const t = H.lista.reduce((s, x) => s + numero(x.monto), 0);
  return `<div class="r"><span>Cada ${DIAS[H.dia]} pagas</span><b class="amb">${plata(t)}</b></div>`;
}
function guardarFijos() {
  for (let i = 0; i < H.lista.length; i++) {
    const x = H.lista[i];
    if (!String(x.n || '').trim()) return fallo('n' + i, 'Escribe el nombre del pago.');
    if (!numero(x.monto)) return fallo('m' + i, 'Escribe el monto.');
  }
  const a = A(), cambioDia = a.dia !== H.dia;
  a.fijos = H.lista.map(x => ({id: x.id || uid(), n: String(x.n).trim(), monto: numero(x.monto), lim: Math.min(31, numero(x.lim)) || null}));
  if (cambioDia) { a.dia = H.dia; a.desde = hoy(); }
  fin('Pagos fijos guardados');
}

function abrirKm() { abrir({tipo: 'km', km: A().km || ''}); }
function hKm() {
  return `${cab('Kilometraje')}
    <div><label class="l" for="kk">¿Cuántos km marca el auto hoy?</label><div class="campo grande"><input id="kk" data-c="km" value="${H.km ? miles(numero(H.km)) : ''}" inputmode="numeric" autocomplete="off" placeholder="0"><span class="pre">km</span></div>${errorDe('km')}</div>
    <button class="btn" data-a="guardar">Guardar</button>`;
}

function abrirMant(x) {
  abrir({tipo: 'mant', id: x ? x.id : null, n: x ? x.n : '', cada: x ? x.cada : '', ult: x && x.ult != null ? x.ult : ''});
}
function previaMant() {
  const cada = numero(H.cada), ult = H.ult === '' ? null : numero(H.ult), km = A().km;
  if (!cada || ult == null || H.ult === '') return '<span class="m">Con el kilometraje del último cambio te digo cuándo te toca el próximo.</span>';
  const e = estadoKm({cada, ult});
  return `<div class="r"><span>Te toca a los</span><b>${miles(ult + cada)} km</b></div>${e ? `<div class="r"><span>Con ${miles(km)} km hoy</span><b class="${e.pasado ? 'rojo' : 'amb'}">${textoKm(e)}</b></div>` : ''}`;
}
function hMant() {
  const sug = ['Cambio de aceite', 'Service completo', 'Cubiertas', 'Correa de distribución', 'Frenos'];
  return `${cab(H.id ? 'Editar' : 'Por kilómetros')}
    <div><label class="l" for="mn">¿Qué es?</label><div class="campo"><input id="mn" data-c="n" value="${esc(H.n)}" maxlength="30" placeholder="Ej: Cambio de aceite"></div>${errorDe('n')}
    ${H.id ? '' : `<div class="chips" style="margin-top:8px">${sug.map(s => `<button class="mini" data-a="m-nom" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}</div>
    <div class="dos"><div><label class="l" for="mc">Cada cuántos km</label>${campoNum('cada', H.cada, 'mc', 'km')}${errorDe('cada')}</div>
    <div><label class="l" for="mu">El último fue a los</label>${campoNum('ult', H.ult, 'mu', 'km')}</div></div>
    ${A().km ? `<button class="mini" data-a="m-hoy">Lo hice hoy, a los ${miles(A().km)} km</button>` : ''}
    <div class="resumen" id="previa">${previaMant()}</div>
    <button class="btn" data-a="guardar">${H.id ? 'Guardar cambios' : 'Guardar'}</button>
    ${H.id ? '<button class="btn borrar" data-a="m-borrar">Borrar</button>' : ''}`;
}
function guardarMant() {
  const n = String(H.n || '').trim(), cada = numero(H.cada);
  if (!n) return fallo('n', 'Escribe qué es.');
  if (!cada) return fallo('cada', 'Escribe cada cuántos km.');
  const v = {n, cada, ult: H.ult === '' || H.ult == null ? null : numero(H.ult)};
  if (H.id) Object.assign(A().mant.find(x => x.id === H.id), v); else A().mant.push(Object.assign({id: uid()}, v));
  ui.autoSeg = 'mant'; fin(H.id ? 'Cambios guardados' : 'Agregado');
}

function abrirVenc(v) {
  abrir({tipo: 'venc', id: v ? v.id : null, n: v ? v.n : '', f: v ? v.f : '', rep: v ? v.rep : 'anio', nota: v ? v.nota || '' : ''});
}
const REP_V = [['no', 'Una vez'], ['mes', 'Cada mes'], ['anio', 'Cada año']];
function hVenc() {
  const sug = ['Seguro', 'Patente', 'VTV', 'Licencia de conducir'];
  return `${cab(H.id ? 'Editar vencimiento' : 'Por fecha')}
    <div><label class="l" for="vn">¿Qué vence?</label><div class="campo"><input id="vn" data-c="n" value="${esc(H.n)}" maxlength="30" placeholder="Ej: Seguro"></div>${errorDe('n')}
    ${H.id ? '' : `<div class="chips" style="margin-top:8px">${sug.map(s => `<button class="mini" data-a="v-nom" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}</div>
    <div><label class="l" for="hf">¿Cuándo vence?</label><div class="campo"><input id="hf" type="date" data-c="f" value="${H.f}"></div>${errorDe('f')}</div>
    <div><span class="l">¿Se repite?</span><div class="chips">${REP_V.map(([k, t]) => `<button class="chip ${H.rep === k ? 'sel' : ''}" data-a="v-rep" data-v="${k}">${t}</button>`).join('')}</div></div>
    <div><label class="l" for="vo">Nota (opcional)</label><div class="campo"><input id="vo" data-c="nota" value="${esc(H.nota)}" maxlength="40" placeholder="Ej: Cuota 6"></div></div>
    <button class="btn" data-a="guardar">${H.id ? 'Guardar cambios' : 'Guardar'}</button>
    ${H.id && H.rep !== 'no' ? `<button class="btn sec" data-a="v-listo">Ya lo pagué: pasar al ${fechaLarga(siguienteFecha(A().venc.find(x => x.id === H.id).f, H.rep))}</button>` : ''}
    ${H.id ? '<button class="btn borrar" data-a="v-borrar">Borrar</button>' : ''}`;
}
function guardarVenc() {
  const n = String(H.n || '').trim();
  if (!n) return fallo('n', 'Escribe qué vence.');
  if (!H.f) return fallo('f', 'Elige la fecha.');
  const v = {n, f: H.f, rep: H.rep, nota: String(H.nota || '').trim()};
  if (H.id) Object.assign(A().venc.find(x => x.id === H.id), v); else A().venc.push(Object.assign({id: uid()}, v));
  ui.autoSeg = 'mant'; fin(H.id ? 'Cambios guardados' : 'Vencimiento guardado');
}
function vencListo() {
  const v = A().venc.find(x => x.id === H.id); if (!v) return cerrar();
  const antes = v.f; v.f = siguienteFecha(v.f, v.rep);
  guardar(); cerrar(); pintar(); pedirSincro();
  aviso(`Listo, el próximo es el ${fechaLarga(v.f)}`, 'Deshacer', () => { v.f = antes; guardar(); pintar(); pedirSincro(); aviso('Recuperado'); });
}
let autoBorrado = null;
function borrarDeAuto(lista, nombre) {
  const l = A()[lista], i = l.findIndex(x => x.id === H.id); if (i < 0) return cerrar();
  autoBorrado = {lista, i, x: l.splice(i, 1)[0]};
  guardar(); cerrar(); pintar(); pedirSincro();
  aviso(`${nombre} borrado`, 'Deshacer', () => { if (!autoBorrado) return; A()[autoBorrado.lista].splice(autoBorrado.i, 0, autoBorrado.x); autoBorrado = null; guardar(); pintar(); pedirSincro(); aviso('Recuperado'); });
}

function hAgregarAuto() {
  return `${cab('Agregar')}
    <button class="caja opc" data-a="ag-km"><span class="ic" style="background:#3a3222;color:#ffb020">km</span><span class="txt"><span><b>Por kilómetros</b></span><span class="m">Cambio de aceite, service, cubiertas</span></span><span class="gris">›</span></button>
    <button class="caja opc" data-a="ag-fecha"><span class="ic" style="background:#3d2426;color:#f0483c">!</span><span class="txt"><span><b>Por fecha</b></span><span class="m">Seguro, patente, VTV, licencia</span></span><span class="gris">›</span></button>`;
}

/* ---------- meta del día ---------- */
function metaInicial() { return {dias: [1, 2, 3, 4, 5, 6], paraTi: 25000, avisos: {llego: true, noche: true, domingo: true}}; }
function arreglarMeta(d) {
  const b = metaInicial();
  if (!d.meta || typeof d.meta !== 'object') d.meta = b;
  if (!Array.isArray(d.meta.dias)) d.meta.dias = b.dias;
  if (typeof d.meta.paraTi !== 'number') d.meta.paraTi = b.paraTi;
  d.meta.avisos = Object.assign({}, b.avisos, d.meta.avisos);
  return d;
}
/* promedio de gastos por semana (sin los pagos fijos) en las últimas 4 semanas completas que tienen datos */
function gastoSemanal() {
  const esta = lunesDe(hoy()), primero = D.movs.length ? lunesDe(D.movs[0].f) : esta;
  let sem = 0, total = 0;
  for (let i = 1; i <= 4; i++) {
    const l = sumDias(esta, -7 * i); if (l < primero) break;
    const fin = sumDias(l, 6);
    D.movs.forEach(m => { if (m.t === 'gasto' && m.cat !== 'fijo' && m.f >= l && m.f <= fin) total += m.monto; });
    sem++;
  }
  if (!sem) {   // todavía no hay una semana completa: usa lo de esta semana
    D.movs.forEach(m => { if (m.t === 'gasto' && m.cat !== 'fijo' && m.f >= esta) total += m.monto; });
    return {total, semanas: 0};
  }
  return {total: Math.round(total / sem), semanas: sem};
}
const redondear = n => Math.ceil(n / 100) * 100;
function calcularMeta(dias, paraTi) {
  const n = dias.length || 1, fijos = redondear(totalFijos() / n), g = gastoSemanal(), gastos = redondear(g.total / n), cuotas = cuotasParaMeta(dias);
  const diaria = fijos + gastos + cuotas.diaria + (paraTi || 0);
  return {n, fijos, gastos, g, cuotas, paraTi: paraTi || 0, diaria, semana: diaria * dias.length, limpio: (paraTi || 0) * dias.length};
}
const metaHoy = () => calcularMeta(D.meta.dias, D.meta.paraTi);
const trabajaEl = f => D.meta.dias.includes(aFecha(f).getDay());
function ganadoEl(f) {
  let g = 0, n = 0;
  D.movs.forEach(m => { if (m.t === 'viaje' && m.f === f) { g += m.gan; n++; } });
  return {g, n};
}
/* lo que suele dejar un viaje: el promedio de hoy, o de los últimos 20 */
function porViaje() {
  const h = ganadoEl(hoy());
  if (h.n) return h.g / h.n;
  const v = D.movs.filter(m => m.t === 'viaje').slice(-20);
  return v.length ? v.reduce((t, m) => t + m.gan, 0) / v.length : 0;
}

function tarjetaMeta() {
  const m = metaHoy(), f = hoy(), h = ganadoEl(f);
  if (!m.diaria) return '';
  if (!trabajaEl(f)) return `<div class="caja meta-c libre"><button class="meta-top" data-a="meta"><div class="r"><span class="m">Meta de hoy</span></div><b>Hoy es tu día libre</b>${h.g ? `<span class="m">Igual ganaste ${plata(h.g)}</span>` : ''}</button>${lineaJornada()}</div>`;
  const p = Math.min(1, h.g / m.diaria), falta = m.diaria - h.g;
  return `<div class="caja meta-c"><button class="meta-top" data-a="meta">
    <div class="r"><span class="m">Meta de hoy</span>${falta <= 0 ? '<b class="amb">¡Llegaste!</b>' : ''}</div>
    <div class="meta-n"><span class="enorme ${falta <= 0 ? 'amb' : ''}">${plata(h.g)}</span><span class="m">de ${plata(m.diaria)}</span></div>
    <div class="barra"><i style="width:${Math.round(p * 100)}%"></i></div>
  </button>${lineaJornada()}</div>`;
}

function abrirMeta() { abrir({tipo: 'meta', dias: D.meta.dias.slice(), paraTi: D.meta.paraTi, avisos: Object.assign({}, D.meta.avisos)}); }
function cuerpoMeta() {
  const m = calcularMeta(H.dias, numero(H.paraTi));
  const sg = m.g.semanas ? `Promedio de tus últimas ${m.g.semanas === 1 ? 'semana' : m.g.semanas + ' semanas'}` : m.g.total ? 'Lo que llevas esta semana' : 'Se calcula cuando cargues gastos';
  return `<div class="caja lista">
      <div class="fila"><span class="txt"><span><b>Pagos fijos</b></span><span class="m">${plata(totalFijos())} por semana ÷ ${m.n} ${m.n === 1 ? 'día' : 'días'}</span></span><span class="num">${plata(m.fijos)}</span></div>
      <div class="fila"><span class="txt"><span><b>Combustible y gastos</b></span><span class="m">${sg}</span></span><span class="num">${plata(m.gastos)}</span></div>
      ${m.cuotas.total ? `<div class="fila"><span class="txt"><span><b>Cuotas de deudas</b></span><span class="m">${plata(m.cuotas.total)} en 30 días ÷ ${m.cuotas.dias} días</span></span><span class="num">${plata(m.cuotas.diaria)}</span></div>` : ''}
      <div class="fila"><span class="txt"><span><b>Para ti</b></span><span class="m">Lo que quieres ganar limpio</span></span>${campoPlata('paraTi', H.paraTi, 'mp', '', 'amb chico')}</div>
      <div class="fila"><span class="txt"><span><b>Meta de cada día</b></span></span><span class="num amb grande-n">${plata(m.diaria)}</span></div>
    </div>
    <div class="resumen"><span class="l" style="margin:0">Así queda</span>
      <div class="r"><span>Meta de la semana</span><b class="amb">${plata(m.semana)}</b></div>
      <div class="r"><span>Te queda limpio por semana</span><b class="amb">${plata(m.limpio)}</b></div>
    </div>`;
}
function hMeta() {
  const tog = (k, t, s) => `<button class="opc" data-a="meta-aviso" data-v="${k}"><span class="txt"><span>${t}</span>${s ? `<span class="m">${s}</span>` : ''}</span><span class="tog ${H.avisos[k] ? 'on' : ''}" role="switch" aria-checked="${!!H.avisos[k]}"></span></button>`;
  return `${cab('Mi meta')}
    <div><span class="l">¿Qué días trabajas?</span><div class="dias7">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button class="${H.dias.includes(i) ? 'sel' : ''}" data-a="meta-dia" data-v="${i}" aria-label="${DIAS[i]}">${'DLMMJVS'[i]}</button>`).join('')}</div>${errorDe('dias')}</div>
    <span class="l" style="margin-bottom:-6px">Tu meta por día se arma así</span>
    <div id="previa" class="col">${cuerpoMeta()}</div>
    <p class="m">Solo cambias "Para ti". Lo demás lo calcula la app.</p>
    <span class="l" style="margin-bottom:-6px">Avisarme</span>
    <div class="caja lista">
      ${tog('llego', 'Cuando llego a la meta')}
      ${tog('noche', 'A las 20 h si me falta mucho', 'Si todavía no llegas a la mitad')}
      ${tog('domingo', 'El domingo, cómo me fue en la semana')}
    </div>
    ${pushEstado() === 'activo' ? '' : '<p class="m">Los avisos de las 20 h y del domingo llegan al celular cuando actives los avisos en Ajustes.</p>'}
    <button class="btn" data-a="guardar">Guardar meta</button>`;
}
function guardarMeta() {
  if (!H.dias.length) return fallo('dias', 'Elige al menos un día.');
  D.meta = {dias: H.dias.slice().sort(), paraTi: numero(H.paraTi), avisos: H.avisos};
  fin('Meta guardada');
}

/* avisos de la meta: a las 20 h de cada día de trabajo si va por menos de la mitad, y el domingo a las 20 */
function avisosMeta(t0) {
  const r = [], m = metaHoy(), f0 = aTexto(new Date(t0));
  if (!m.diaria) return r;
  for (let i = 0; i < 31; i++) {
    const f = sumDias(f0, i), d = aFecha(f), c = new Date(d.getTime()); c.setHours(20, 0, 0, 0);
    if (c.getTime() <= t0) continue;
    if (D.meta.avisos.noche && trabajaEl(f)) {
      const g = ganadoEl(f).g;
      if (g < m.diaria / 2) r.push({id: `meta|${f}|n`, cuando: c.toISOString(), titulo: `Te faltan ${plata(m.diaria - g)} para tu meta de hoy`, cuerpo: `Tu meta es ${plata(m.diaria)}${g ? ` y llevas ${plata(g)}` : ''}.`});
    }
    if (D.meta.avisos.domingo && d.getDay() === 0) r.push({id: `meta|${f}|s`, cuando: c.toISOString(), titulo: 'Así te fue esta semana', cuerpo: 'Abre Uber Wallet para ver lo que ganaste y lo que gastaste.'});
  }
  return r;
}
/* al guardar un viaje: ¿llegó a la meta con este? */
function chequearMeta(antes) {
  const m = metaHoy();
  if (!D.meta.avisos.llego || !m.diaria || !trabajaEl(hoy())) return false;
  return antes < m.diaria && ganadoEl(hoy()).g >= m.diaria;
}

/* ---------- deudas y cuotas ---------- */
/* una deuda en cuotas: cuota, total de cuotas, ini (cuántas ya estaban pagadas al anotarla), dia (día del mes, o día de la semana),
   rep 'mes' o 'semana', base {num, f}: la cuota número num vence el día f. Los pagos son gastos con deuda:{id}.
   una deuda "cuando pueda": monto (lo que debía al anotarla); los abonos son gastos con deuda:{id}. */
function arreglarDeudas(d) {
  if (!Array.isArray(d.deudas)) d.deudas = [];
  if (!Array.isArray(d.tareas)) d.tareas = [];
  return d;
}
const pagosDeuda = id => D.movs.filter(m => m.t === 'gasto' && m.deuda && m.deuda.id === id);
const finDeMes = (a, m) => new Date(a, m + 1, 0).getDate();
function fechaCuota(x, k) {
  const n = k - x.base.num, b = aFecha(x.base.f);
  if (x.rep === 'semana') return sumDias(x.base.f, 7 * n);
  const d = new Date(b.getFullYear(), b.getMonth() + n, 1);
  d.setDate(Math.min(x.dia, finDeMes(d.getFullYear(), d.getMonth())));
  return aTexto(d);
}
function primeraFecha(rep, dia, desde) {
  if (rep === 'semana') return proximoDia(desde, dia);
  const h = aFecha(desde);
  for (let i = 0; i < 2; i++) {
    const d = new Date(h.getFullYear(), h.getMonth() + i, 1); d.setDate(Math.min(dia, finDeMes(d.getFullYear(), d.getMonth())));
    if (aTexto(d) >= desde) return aTexto(d);
  }
  return desde;
}
function estadoDeuda(x) {
  const pagos = pagosDeuda(x.id), abonado = pagos.reduce((t, m) => t + m.monto, 0);
  if (x.modo === 'libre') {
    const debe = Math.max(0, x.monto - abonado);
    return {libre: true, abonado, debe, p: x.monto ? Math.min(1, abonado / x.monto) : 0, fin: debe <= 0};
  }
  const hechas = Math.min(x.total, x.ini + pagos.length), prox = hechas + 1, fin = hechas >= x.total;
  return {hechas, prox, fin, debe: Math.max(0, x.total - hechas) * x.cuota, p: x.total ? hechas / x.total : 0, vence: fin ? null : fechaCuota(x, prox)};
}
function cuotasHasta(x, hasta) {   // cuotas pendientes que vencen hasta esa fecha (incluye las atrasadas)
  const e = estadoDeuda(x), r = [];
  if (e.libre || e.fin) return r;
  for (let k = e.prox; k <= x.total && r.length < 60; k++) { const f = fechaCuota(x, k); if (f > hasta) break; r.push({k, f}); }
  return r;
}
const deudasAbiertas = () => D.deudas.filter(x => !estadoDeuda(x).fin);
function textoVence(f) {
  const n = diasHasta(f);
  if (n < -1) return `venció el ${fechaCorta(f)}`;
  if (n === -1) return 'venció ayer';
  if (n === 0) return 'vence hoy';
  if (n === 1) return 'vence mañana';
  if (n <= 6) return `vence el ${fechaCorta(f)}`;
  const d = aFecha(f); return `vence el ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

function vDeudas() {
  const abiertas = D.deudas.map(x => ({x, e: estadoDeuda(x)})).filter(o => !o.e.fin);
  const listas = D.deudas.map(x => ({x, e: estadoDeuda(x)})).filter(o => o.e.fin);
  const total = abiertas.reduce((t, o) => t + o.e.debe, 0), en30 = sumDias(hoy(), 30);
  const mes = D.deudas.reduce((t, x) => t + cuotasHasta(x, en30).length * x.cuota, 0);
  abiertas.sort((a, b) => (a.e.vence || '9999').localeCompare(b.e.vence || '9999'));
  const tarjeta = ({x, e}) => {
    const sub = e.libre ? (e.abonado ? `Sin cuotas · ya abonaste ${plata(e.abonado)}` : 'Sin cuotas, pagas cuando puedes') : `Cuota ${e.prox} de ${x.total} · ${textoVence(e.vence)}`;
    const urgente = !e.libre && diasHasta(e.vence) <= 1;
    return `<div class="caja deuda-c">
      <button class="deuda-top" data-a="deuda-editar" data-v="${x.id}"><div class="r"><b>${esc(x.n)}</b>${e.libre ? '' : `<b>${plata(x.cuota)}</b>`}</div><span class="m ${urgente ? 'rojo' : ''}">${sub}</span></button>
      <div class="barra"><i style="width:${Math.round(e.p * 100)}%"></i></div>
      <div class="r"><span class="m">${e.libre ? 'Le debes ' + plata(e.debe) : 'Te quedan ' + plata(e.debe)}</span><button class="mini-b si" data-a="deuda-pagar" data-v="${x.id}">${e.libre ? 'Abonar' : 'Pagar'}</button></div>
    </div>`;
  };
  return `
    <div class="tit"><h1>Deudas</h1><button class="pill" data-a="deuda-nueva">+ Agregar</button></div>
    ${D.deudas.length ? `<div class="caja r deuda-tot"><div><span class="m">Debes en total</span><b>${plata(total)}</b></div><div style="text-align:right"><span class="m">En 30 días pagas</span><b class="amb">${plata(mes)}</b></div></div>` : ''}
    ${abiertas.length ? `<h3>PRÓXIMAS CUOTAS</h3>${abiertas.map(tarjeta).join('')}` : `<div class="caja vacio">${D.deudas.length ? '¡No debes nada! Todas tus deudas están pagadas.' : 'Anota tus deudas y cuotas, y te aviso antes de que venzan.<br>Toca <b class="amb">+ Agregar</b> para empezar.'}</div>`}
    ${D.deudas.length ? `<div class="resumen"><span>Pagar lo descuenta de tu dinero, como un gasto. ${pushEstado() === 'activo' ? 'Te aviso' : 'Si activas los avisos, te aviso'} 3 días y 1 día antes de cada cuota.</span></div>` : ''}
    ${listas.length ? `<h3>TERMINADAS</h3><div class="caja lista">${listas.map(({x}) => `<button class="fila" data-a="deuda-editar" data-v="${x.id}"><span class="txt"><span><b>${esc(x.n)}</b></span><span class="m">Pagada completa</span></span><span class="num amb">✓</span></button>`).join('')}</div>` : ''}
    ${pushEstado() === 'activo' || !D.deudas.length ? '' : cajaAvisos()}`;
}

function abrirDeuda(x) {
  if (!x) return abrir({tipo: 'deuda', id: null, n: '', modo: 'cuotas', cuota: '', total: '', pagadas: '', dia: '', diaS: aFecha(hoy()).getDay(), rep: 'mes', monto: ''});
  const e = estadoDeuda(x);
  abrir({tipo: 'deuda', id: x.id, n: x.n, modo: x.modo, cuota: x.cuota || '', total: x.total || '', pagadas: e.libre ? '' : String(e.hechas), dia: x.rep === 'mes' ? x.dia : '', diaS: x.rep === 'semana' ? x.dia : aFecha(hoy()).getDay(), rep: x.rep || 'mes', monto: x.monto || ''});
}
function previaDeuda() {
  if (H.modo === 'libre') { const m = numero(H.monto); return m ? `<div class="r"><span>Le debes</span><b class="amb">${plata(m)}</b></div><span class="m">Cada vez que le pagues algo, toca Abonar.</span>` : '<span class="m">Escribe cuánto debes y vas abonando cuando puedas.</span>'; }
  const c = numero(H.cuota), t = numero(H.total), p = Math.min(numero(H.pagadas), t);
  if (!c || !t) return '<span class="m">Con el monto y la cantidad de cuotas te digo cuánto te queda.</span>';
  const quedan = t - p;
  return `<div class="r"><span>Total de la deuda</span><b>${plata(c * t)}</b></div><div class="r"><span>${quedan ? `Te ${quedan === 1 ? 'queda 1 cuota' : 'quedan ' + quedan + ' cuotas'}` : 'Ya está pagada'}</span><b class="amb">${plata(c * quedan)}</b></div>`;
}
function hDeuda() {
  const cuotas = H.modo !== 'libre';
  return `${cab(H.id ? 'Editar deuda' : 'Nueva deuda')}
    <div><label class="l" for="dn">¿Qué es o a quién le debes?</label><div class="campo"><input id="dn" data-c="n" value="${esc(H.n)}" maxlength="30" placeholder="Ej: Celular en cuotas"></div>${errorDe('n')}</div>
    <div><span class="l">¿Cómo la pagas?</span><div class="seg"><button class="${cuotas ? 'sel' : ''}" data-a="d-modo" data-v="cuotas">En cuotas</button><button class="${cuotas ? '' : 'sel'}" data-a="d-modo" data-v="libre">Cuando pueda</button></div></div>
    ${cuotas ? `
    <div class="dos"><div><label class="l" for="dc">Cada cuota</label>${campoPlata('cuota', H.cuota, 'dc', '', 'amb')}${errorDe('cuota')}</div>
    <div><label class="l" for="dt">¿Cuántas cuotas?</label>${campoNum('total', H.total, 'dt')}${errorDe('total')}</div></div>
    <div><span class="l">¿Cada cuánto?</span><div class="chips"><button class="chip ${H.rep === 'mes' ? 'sel' : ''}" data-a="d-rep" data-v="mes">Cada mes</button><button class="chip ${H.rep === 'semana' ? 'sel' : ''}" data-a="d-rep" data-v="semana">Cada semana</button></div></div>
    <div class="dos"><div><label class="l" for="dp">¿Cuántas ya pagaste?</label>${campoNum('pagadas', H.pagadas, 'dp')}</div>
    ${H.rep === 'mes' ? `<div><label class="l" for="dd">Vence el día</label>${campoNum('dia', H.dia, 'dd')}${errorDe('dia')}</div>` : '<div></div>'}</div>
    ${H.rep === 'semana' ? `<div><span class="l">¿Qué día vence?</span><div class="dias7">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button class="${H.diaS === i ? 'sel' : ''}" data-a="d-dias" data-v="${i}" aria-label="${DIAS[i]}">${'DLMMJVS'[i]}</button>`).join('')}</div></div>` : ''}`
    : `<div><label class="l" for="dm">¿Cuánto debes?</label>${campoPlata('monto', H.monto, 'dm', '', 'amb')}${errorDe('monto')}</div>`}
    <div class="resumen" id="previa">${previaDeuda()}</div>
    <button class="btn" data-a="guardar">${H.id ? 'Guardar cambios' : 'Guardar deuda'}</button>
    ${H.id ? '<button class="btn borrar" data-a="d-borrar">Borrar esta deuda</button>' : ''}`;
}
function guardarDeuda() {
  const n = String(H.n || '').trim();
  if (!n) return fallo('n', 'Escribe qué es o a quién le debes.');
  const viejo = H.id && D.deudas.find(x => x.id === H.id);
  let v;
  if (H.modo === 'libre') {
    const m = numero(H.monto); if (!m) return fallo('monto', 'Escribe cuánto debes.');
    v = {n, modo: 'libre', monto: m};
  } else {
    const cuota = numero(H.cuota), total = numero(H.total);
    if (!cuota) return fallo('cuota', 'Escribe el monto de cada cuota.');
    if (!total) return fallo('total', 'Escribe cuántas cuotas son.');
    const dia = H.rep === 'semana' ? H.diaS : numero(H.dia);
    if (H.rep === 'mes' && !(dia >= 1 && dia <= 31)) return fallo('dia', 'Escribe un día del 1 al 31.');
    const ya = viejo ? pagosDeuda(viejo.id).length : 0, pagadas = Math.min(numero(H.pagadas), total);
    v = {n, modo: 'cuotas', cuota, total, dia, rep: H.rep, ini: Math.max(0, pagadas - ya)};
    const prox = Math.min(total, Math.max(0, pagadas - ya) + ya) + 1;
    const mismaFecha = viejo && viejo.modo === 'cuotas' && viejo.rep === v.rep && viejo.dia === v.dia && viejo.base;
    v.base = mismaFecha ? viejo.base : {num: prox, f: primeraFecha(v.rep, dia, hoy())};
  }
  if (viejo) { Object.keys(viejo).forEach(k => { if (k !== 'id') delete viejo[k]; }); Object.assign(viejo, v); }
  else D.deudas.push(Object.assign({id: uid()}, v));
  ui.tab = 'deudas'; fin(viejo ? 'Deuda cambiada' : 'Deuda guardada');
}
function pagarDeuda(id) {
  const x = D.deudas.find(z => z.id === id); if (!x) return;
  const e = estadoDeuda(x), s = saldos(), k = e.libre ? 0 : x.cuota;
  abrir({tipo: 'gasto', monto: k || '', cat: 'deuda', de: s.cuenta >= (k || 1) || s.mano <= 0 ? 'cuenta' : 'mano', deuda: {id, k: e.libre ? null : e.prox}, nota: x.n});
}

let deudaBorrada = null;
function borrarDeuda() {
  const i = D.deudas.findIndex(z => z.id === H.id); if (i < 0) return cerrar();
  deudaBorrada = {i, x: D.deudas.splice(i, 1)[0]}; guardar(); cerrar(); pintar(); pedirSincro();
  aviso('Deuda borrada', 'Deshacer', () => { if (!deudaBorrada) return; D.deudas.splice(deudaBorrada.i, 0, deudaBorrada.x); deudaBorrada = null; guardar(); pintar(); pedirSincro(); aviso('Recuperada'); });
}

/* ---------- tareas ---------- */
const AVISAR_T = [[0, 'Sin aviso'], [-1, 'A la hora'], [15, '15 min antes'], [60, '1 hora antes']];
function abrirTarea(t) {
  abrir(t ? {tipo: 'tarea', id: t.id, txt: t.t, f: t.f, h: t.h || '', aviso: t.aviso || 0} : {tipo: 'tarea', id: null, txt: '', f: hoy(), h: '', aviso: -1});
}
function hTarea() {
  return `${cab(H.id ? 'Editar tarea' : 'Nueva tarea')}
    <div><label class="l" for="tt">¿Qué tienes que hacer?</label><div class="campo"><input id="tt" data-c="txt" value="${esc(H.txt)}" maxlength="60" placeholder="Ej: Llevar el auto al lavadero"></div>${errorDe('txt')}</div>
    <div class="dos"><div><label class="l" for="hf">Día</label><div class="campo"><input id="hf" type="date" data-c="f" value="${H.f}"></div></div>
    <div><label class="l" for="hh">Hora (opcional)</label><div class="campo"><input id="hh" type="time" data-c="h" value="${H.h}"></div></div></div>
    ${H.h ? `<div><span class="l">Avisarme</span><div class="chips">${AVISAR_T.map(([n, t]) => `<button class="chip ${H.aviso === n ? 'sel' : ''}" data-a="t-aviso" data-v="${n}">${t}</button>`).join('')}</div></div>` : '<p class="m">Sin hora, te aviso al celular a las 9 de la mañana de ese día.</p>'}
    <button class="btn" data-a="guardar">${H.id ? 'Guardar cambios' : 'Guardar tarea'}</button>
    ${H.id ? '<button class="btn borrar" data-a="t-borrar">Borrar esta tarea</button>' : ''}`;
}
function guardarTarea() {
  const t = String(H.txt || '').trim(); if (!t) return fallo('txt', 'Escribe qué tienes que hacer.');
  const v = {t, f: H.f || hoy(), h: H.h || '', aviso: H.h ? H.aviso : 0};
  const x = H.id && D.tareas.find(z => z.id === H.id);
  if (x) Object.assign(x, v); else D.tareas.push(Object.assign({id: uid(), hecho: false}, v));
  fin(x ? 'Tarea cambiada' : 'Tarea guardada');
}
function tildarTarea(id) {
  const x = D.tareas.find(z => z.id === id); if (!x) return;
  x.hecho = !x.hecho; x.hechoF = x.hecho ? hoy() : null;
  guardar(); pintar(); pedirSincro();
  if (x.hecho) aviso('Tarea hecha', 'Deshacer', () => { x.hecho = false; x.hechoF = null; guardar(); pintar(); pedirSincro(); });
}
let tareaBorrada = null;
function borrarTarea() {
  const i = D.tareas.findIndex(z => z.id === H.id); if (i < 0) return cerrar();
  tareaBorrada = {i, x: D.tareas.splice(i, 1)[0]}; guardar(); cerrar(); pintar(); pedirSincro();
  aviso('Tarea borrada', 'Deshacer', () => { if (!tareaBorrada) return; D.tareas.splice(tareaBorrada.i, 0, tareaBorrada.x); tareaBorrada = null; guardar(); pintar(); pedirSincro(); aviso('Recuperada'); });
}

/* ---------- panel Hoy ---------- */
function itemsHoy() {
  const f = hoy(), man = sumDias(f, 1), r = [];
  const vence = n => n < 0 ? 'atrasado' : n === 0 ? 'vence hoy' : 'vence mañana';
  // pagos fijos
  const sem = proximoPago();
  if (sem && diasHasta(sem) <= 1) {
    const p = pagosDe(sem), pend = A().fijos.filter(x => !p[x.id]);
    r.push({g: 0, cl: 'ro', a: 'ir-auto', v: 'fijos', tit: pend.length === 1 ? `Pagar ${pend[0].n.toLowerCase()}` : 'Pagar tus pagos fijos', sub: `${plata(faltaDe(sem))} · ${vence(diasHasta(sem))}`});
  }
  // cuotas de deudas
  D.deudas.forEach(x => {
    const c = cuotasHasta(x, man); if (!c.length) return;
    r.push({g: 0, cl: 'ro', a: 'deuda-pagar', v: x.id, tit: x.n, sub: `${c.length > 1 ? c.length + ' cuotas, ' : ''}${plata(x.cuota * c.length)} · ${textoVence(c[0].f)}`});
  });
  // vencimientos del auto y mantenimiento
  vencOrden().forEach(v => { const n = diasHasta(v.f); if (n <= 7) r.push({g: 1, cl: n <= 1 ? 'ro' : 'am', marca: '!', a: 'ir-auto', v: 'mant', tit: `${v.n} ${n < 0 ? 'venció el ' + fechaCorta(v.f) : n === 0 ? 'vence hoy' : n === 1 ? 'vence mañana' : 'vence el ' + fechaCorta(v.f)}`, sub: 'Auto'}); });
  A().mant.forEach(x => { const e = estadoKm(x); if (e && (e.pasado || e.falta <= 500)) r.push({g: 1, cl: e.pasado ? 'ro' : 'am', marca: '!', a: 'ir-auto', v: 'mant', tit: x.n, sub: textoKm(e)}); });
  // viajes agendados
  delDia(f).forEach(({a, hecho}) => r.push({g: 2, h: a.h, cl: 'am', hecho, a: hecho ? 'tab' : 'ag-hecho', v: hecho ? 'agenda' : a.id, f, tit: a.cliente ? `Viaje con ${a.cliente}` : 'Viaje agendado', sub: ruta(a) || (a.precio ? plata(a.precio) : 'Agenda'), abrir: 'agenda'}));
  // tareas de hoy y las que quedaron pendientes
  D.tareas.forEach(t => {
    const ver = t.hecho ? (t.f === f || t.hechoF === f) : t.f <= f;
    if (!ver) return;
    r.push({g: t.h ? 2 : 3, h: t.h, cl: t.f < f && !t.hecho ? 'ro' : 'am', hecho: t.hecho, a: 'tarea-tildar', v: t.id, tid: t.id, tit: t.t, sub: t.f < f && !t.hecho ? `Quedó del ${fechaCorta(t.f)}` : 'Tarea'});
  });
  return r.sort((x, y) => (x.hecho ? 1 : 0) - (y.hecho ? 1 : 0) || x.g - y.g || (x.h || '99').localeCompare(y.h || '99'));
}
function panelHoy() {
  const l = itemsHoy();
  const fila = i => {
    const marca = i.marca ? `<span class="hoy-m ${i.cl}">!</span>` : `<button class="hoy-c ${i.cl} ${i.hecho ? 'si' : ''}" data-a="${i.a}" data-v="${i.v}" ${i.f ? `data-f="${i.f}"` : ''} aria-label="${i.hecho ? 'Hecho' : 'Marcar'}"></button>`;
    const abre = i.tid ? `data-a="tarea-editar" data-v="${i.tid}"` : i.abrir ? `data-a="tab" data-v="${i.abrir}"` : `data-a="${i.a}" data-v="${i.v}"`;
    return `<div class="hoy-f ${i.hecho ? 'hecho' : ''}">${marca}<button class="txt" ${abre}><span>${i.h ? `<b class="amb">${esc(i.h)}</b> ` : ''}<b>${esc(i.tit)}</b></span><span class="m">${esc(i.sub)}</span></button></div>`;
  };
  return `<div class="tit"><h3>HOY</h3><button class="pill" data-a="tarea-nueva">+ Tarea</button></div>
    ${l.length ? `<div class="caja lista hoy">${l.map(fila).join('')}</div>` : '<div class="caja vacio">Nada pendiente para hoy.<br>Toca <b class="amb">+ Tarea</b> para anotar algo.</div>'}`;
}
function hDeben() {
  const s = saldos();
  return `${cab('Lo que te deben las apps')}
    <div class="caja lista">${appsOn().map(a => { const v = s.debe[a]; return `<div class="fila">${icApp(a)}<span class="txt"><span><b>${APPS[a].n}</b></span><span class="m">${v < 0 ? 'Le debes por viajes en efectivo' : cuandoPaga(a)}</span></span><span class="num ${v < 0 ? 'rojo' : ''}">${plata(v)}</span>${v > 0 ? `<button class="mp" data-a="cobro" data-v="${a}">Me pagó</button>` : ''}</div>`; }).join('') || '<div class="vacio">No tienes apps activas.</div>'}</div>`;
}

/* avisos de deudas y tareas para los próximos 30 días */
function avisosDeudas(t0) {
  const r = [], fin = t0 + 31 * 86400000, f0 = aTexto(new Date(t0)), hasta = sumDias(f0, 34);
  const en = (f, hh, mm) => { const d = aFecha(f); d.setHours(hh, mm || 0, 0, 0); return d.getTime(); };
  const poner = (id, c, titulo, cuerpo) => { if (c > t0 && c <= fin) r.push({id, cuando: new Date(c).toISOString(), titulo: titulo.slice(0, 120), cuerpo: cuerpo.slice(0, 200)}); };
  D.deudas.forEach(x => cuotasHasta(x, hasta).forEach(({k, f}) => {
    const cuerpo = `Cuota ${k} de ${x.total} · vence el ${fechaLarga(f)}`;
    poner(`deuda|${x.id}|${k}|3`, en(sumDias(f, -3), 9), `${x.n}: ${plata(x.cuota)} vence en 3 días`, cuerpo);
    poner(`deuda|${x.id}|${k}|1`, en(sumDias(f, -1), 9), `${x.n}: ${plata(x.cuota)} vence mañana`, cuerpo);
    poner(`deuda|${x.id}|${k}|0`, en(f, 9), `${x.n}: hoy vence la cuota de ${plata(x.cuota)}`, cuerpo);
  }));
  D.tareas.forEach(t => {
    if (t.hecho) return;
    if (!t.h) return poner(`tarea|${t.id}|${t.f}`, en(t.f, 9), `Hoy tienes que: ${t.t}`, 'Tarea de hoy. Tócala en Inicio cuando la hagas.');
    if (!t.aviso) return;
    const [hh, mm] = t.h.split(':').map(Number), antes = t.aviso > 0 ? t.aviso : 0;
    poner(`tarea|${t.id}|${t.f}${t.h}`, en(t.f, hh, mm) - antes * 60000, antes ? `En ${antes === 60 ? '1 hora' : antes + ' min'}: ${t.t}` : t.t, `Tarea de hoy a las ${t.h}`);
  });
  return r;
}

/* ---------- más avisos: cobros de las apps y mantenimiento ---------- */
function avisosVarios(t0) {
  const r = [], fin = t0 + 31 * 86400000, f0 = aTexto(new Date(t0)), s = saldos();
  const en = (f, hh) => { const d = aFecha(f); d.setHours(hh, 0, 0, 0); return d.getTime(); };
  const poner = (id, c, titulo, cuerpo) => { if (c > t0 && c <= fin) r.push({id, cuando: new Date(c).toISOString(), titulo: titulo.slice(0, 120), cuerpo: cuerpo.slice(0, 200)}); };
  // el día que paga cada app, a las 18, si le debe
  appsOn().forEach(a => {
    const dia = D.apps[a].dia, debe = s.debe[a]; if (dia == null || debe <= 0) return;
    for (let i = 0; i < 31; i++) { const f = sumDias(f0, i); if (aFecha(f).getDay() === dia) poner(`cobro|${a}|${f}`, en(f, 18), `¿Ya te pagó ${APPS[a].n}?`, `Te debe ${plata(debe)}. Si ya te depositó, toca Me pagó.`); }
  });
  // mantenimiento: si falta poco o ya se pasó, al día siguiente a las 9
  A().mant.forEach(x => { const e = estadoKm(x); if (e && (e.pasado || e.falta <= 500)) poner(`mant|${x.id}|${x.ult}`, en(sumDias(f0, 1), 9), `${x.n}: ${textoKm(e).toLowerCase()}`, 'Revisa Mantenimiento en la pestaña Auto.'); });
  // los lunes a las 9, si hace más de una semana que no anota el kilometraje
  if (A().mant.some(x => x.ult != null)) {
    for (let i = 0; i < 31; i++) {
      const f = sumDias(f0, i); if (aFecha(f).getDay() !== 1) continue;
      if (!A().kmF || diasEntre(A().kmF, f) > 7) poner(`km|${f}`, en(f, 9), 'Anota el kilometraje del auto', 'Así te aviso a tiempo del cambio de aceite y el service.');
    }
  }
  return r;
}
const diasEntre = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 86400000);

/* ---------- jornada y cierre del día ---------- */
function arreglarExtras(d) {
  if (!Array.isArray(d.jornadas)) d.jornadas = [];
  if (!Array.isArray(d.clientes)) d.clientes = [];
  if (d.letra !== 'grande') d.letra = 'normal';
  return d;
}
const jornadaActiva = () => D.jornadas.find(j => !j.fin) || null;
const fechaDeIso = iso => aTexto(new Date(iso));
const horaDeIso = iso => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function minutosEl(f, ahora) {   // minutos trabajados en jornadas que empezaron ese día
  const t = ahora || Date.now();
  return D.jornadas.filter(j => fechaDeIso(j.ini) === f).reduce((s, j) => s + Math.max(0, ((j.fin ? new Date(j.fin).getTime() : t) - new Date(j.ini).getTime()) / 60000), 0);
}
const textoHoras = m => { const h = Math.floor(m / 60), r = Math.round(m % 60); return h ? `${h} h${r ? ' ' + r + ' min' : ''}` : `${r} min`; };
function porHora(f, ahora) { const m = minutosEl(f, ahora); return m >= 1 ? Math.round(ganadoEl(f).g / (m / 60)) : 0; }
function lineaJornada() {
  const j = jornadaActiva(), f = hoy();
  if (j) {
    const fj = fechaDeIso(j.ini), m = minutosEl(fj), ph = porHora(fj);
    return `<div class="jornada"><div class="r"><span class="m"><i class="vivo"></i>En jornada desde las ${horaDeIso(j.ini)}</span><button class="mini-b" data-a="jornada-fin">Terminar</button></div>
      <div class="jornada-n"><b>${textoHoras(m)}</b>${ph ? `<b class="amb">${plata(ph)} por hora</b>` : '<span class="m">El valor por hora aparece con tu primer viaje</span>'}</div></div>`;
  }
  const m = minutosEl(f);
  return `<div class="jornada"><div class="r">${m ? `<span class="m">Hoy trabajaste ${textoHoras(m)}${porHora(f) ? ' · ' + plata(porHora(f)) + ' por hora' : ''}</span>` : '<span class="m">¿Empiezas a trabajar?</span>'}<button class="mini-b si" data-a="jornada-ini">${m ? 'Seguir' : 'Empezar jornada'}</button></div></div>`;
}
function empezarJornada() {
  if (jornadaActiva()) return;
  D.jornadas.push({id: uid(), ini: new Date().toISOString(), fin: null});
  if (D.jornadas.length > 400) D.jornadas = D.jornadas.slice(-400);
  guardar(); pintar(); pedirSincro(); aviso('Jornada empezada. ¡Buen día!');
}
function terminarJornada() {
  const j = jornadaActiva(); if (!j) return;
  j.fin = new Date().toISOString(); guardar(); pintar(); pedirSincro();
  abrir({tipo: 'cierre', f: fechaDeIso(j.ini)});
}
function hCierre() {
  const f = H.f, gan = ganadoEl(f), m = metaHoy(), min = minutosEl(f), ph = porHora(f);
  let gas = 0; D.movs.forEach(x => { if (x.t === 'gasto' && x.f === f && x.cat !== 'fijo' && x.cat !== 'deuda') gas += x.monto; });
  const limpio = gan.g - gas, d = aFecha(f), meta = trabajaEl(f) && m.diaria;
  const fila = (a, b, c) => `<div class="fila"><span class="txt"><span class="gris">${a}</span></span><span class="num ${c || ''}">${b}</span></div>`;
  return `${cab('Así te fue hoy')}
    <span class="m" style="margin-top:-10px">${cap(DIAS[d.getDay()])} ${d.getDate()} de ${MESES[d.getMonth()]}</span>
    <div class="resumen"><span class="m">Te quedó limpio</span><span class="enorme ${limpio < 0 ? 'rojo' : 'amb'}">${plata(limpio)}</span></div>
    <div class="caja lista">${fila('Ganaste', plata(gan.g))}${fila('Gastaste', gas ? conSigno(-gas) : '$0', gas ? 'rojo' : '')}${fila('Viajes', gan.n)}${fila('Horas', min ? textoHoras(min) : '—')}${fila('Por hora', ph ? plata(ph) : '—', 'amb')}</div>
    ${meta ? (gan.g >= m.diaria ? `<div class="caja r"><span class="hoy-c si" style="background:var(--amb);border-color:var(--amb)"></span><b style="flex:1">Llegaste a tu meta de ${plata(m.diaria)}</b></div>` : `<div class="caja"><span class="m">Te faltaron ${plata(m.diaria - gan.g)} para tu meta de ${plata(m.diaria)}.</span></div>`) : ''}
    <p class="m">Los pagos fijos y las cuotas no se cuentan aquí, porque ya están en tu meta.</p>
    <button class="btn" data-a="cerrar">Listo</button>`;
}

/* ---------- clientes frecuentes ---------- */
function recordarCliente(a) {
  const n = (a.cliente || '').trim(); if (!n) return;
  const k = n.toLowerCase(), i = D.clientes.findIndex(c => c.n.toLowerCase() === k);
  const c = {n, tel: a.tel, desde: a.desde, hasta: a.hasta, precio: a.precio || 0};
  if (i >= 0) D.clientes.splice(i, 1);
  D.clientes.unshift(c);
  if (D.clientes.length > 20) D.clientes.length = 20;
}
function chipsClientes() {
  if (H.id || !D.clientes.length) return '';
  return `<div><span class="l">Clientes frecuentes</span><div class="chips">${D.clientes.slice(0, 8).map((c, i) => `<button class="chip ${H.cliente && H.cliente.toLowerCase() === c.n.toLowerCase() ? 'sel' : ''}" data-a="a-cliente" data-v="${i}">${esc(c.n)}</button>`).join('')}</div></div>`;
}

/* ---------- avisos de la jornada ---------- */
function avisosJornada(t0) {
  const j = jornadaActiva(); if (!j) return [];
  const f = fechaDeIso(j.ini), c = aFecha(f); c.setHours(22, 0, 0, 0);
  if (c.getTime() <= t0) return [];
  return [{id: `jornada|${j.id}`, cuando: c.toISOString(), titulo: '¿Terminaste tu jornada?', cuerpo: 'Abre Uber Wallet y toca Terminar para ver cómo te fue hoy.'}];
}

/* ---------- cuotas de deudas en la meta ---------- */
function cuotasParaMeta(dias) {
  const en30 = sumDias(hoy(), 30);
  const total = D.deudas.reduce((t, x) => t + cuotasHasta(x, en30).length * x.cuota, 0);
  let n = 0; for (let i = 0; i < 30; i++) if (dias.includes(aFecha(sumDias(hoy(), i)).getDay())) n++;
  return {total, dias: n || 1, diaria: total ? redondear(total / (n || 1)) : 0};
}
const aplicarLetra = () => document.body.classList.toggle('grande', D.letra === 'grande');

/* ---------- avisos al celular (como en Russ Trainer) ---------- */
const FN = 'https://yarqttoduryzhinnxgio.supabase.co/functions/v1/uber-wallet';
const esIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent || '');
const instalada = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
function pushEstado() {
  const hay = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!hay) return esIphone() && !instalada() ? 'iphone' : 'sin-soporte';
  if (Notification.permission === 'denied') return 'bloqueado';
  return D.push && Notification.permission === 'granted' ? 'activo' : 'apagado';
}
function textoNotif(a, f) {
  const quien = a.cliente ? `viaje con ${a.cliente}` : 'viaje agendado';
  const cuando = a.aviso === 1440 ? 'Mañana' : a.aviso === 60 ? 'En 1 hora' : `En ${a.aviso} min`;
  const cuerpo = [a.h, ruta(a), a.precio ? plata(a.precio) : ''].filter(Boolean).join(' · ');
  return {titulo: `${cuando}: ${quien} a las ${a.h}`, cuerpo};
}
/* los avisos de los próximos 30 días */
function listaAvisos(ahora) {
  const t0 = ahora || Date.now(), r = [], f0 = aTexto(new Date(t0));
  for (let i = 0; i < 31; i++) {
    const f = sumDias(f0, i);
    delDia(f).forEach(({a, hecho}) => {
      if (hecho || !a.aviso || !a.h) return;
      const ini = aFecha(f); const [hh, mm] = a.h.split(':').map(Number); ini.setHours(hh, mm, 0, 0);
      const c = ini.getTime() - a.aviso * 60000;
      if (c <= t0) return;
      const t = textoNotif(a, f);
      r.push({id: `${a.id}|${f}`, cuando: new Date(c).toISOString(), titulo: t.titulo, cuerpo: t.cuerpo});
    });
  }
  return r.concat(avisosAuto(t0), avisosMeta(t0), avisosDeudas(t0), avisosJornada(t0), avisosVarios(t0)).sort((x, y) => x.cuando.localeCompare(y.cuando)).slice(0, 300);
}
const b64aBytes = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...b].map(c => c.charCodeAt(0))); };
async function llamar(cuerpo) {
  const r = await fetch(FN, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(cuerpo)});
  if (!r.ok) throw new Error('fn ' + r.status);
  return r.json();
}
function idDispositivo() {
  if (!/^[a-f0-9]{32}$/.test(D.dispositivo || '')) { const b = new Uint8Array(16); crypto.getRandomValues(b); D.dispositivo = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); guardar(); }
  return D.dispositivo;
}
let activando = false;
async function activarAvisos() {
  if (activando) return; activando = true;
  try {
    const p = await Notification.requestPermission();
    if (p !== 'granted') { pintar(); return aviso(p === 'denied' ? 'Los avisos quedaron bloqueados en este celular' : 'No se activaron los avisos'); }
    aviso('Activando avisos…');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) { const {vapidPublic} = await llamar({modo: 'clave'}); sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64aBytes(vapidPublic)}); }
    D.push = true; guardar();
    await sincronizar(true, 'probar');
    pintar(); aviso(D.sincro && !D.sincro.error ? 'Avisos activados. Te llegó uno de prueba.' : 'No se pudieron activar. Revisa tu conexión e intenta de nuevo.');
  } catch (e) { pintar(); aviso('No se pudieron activar los avisos. Revisa tu conexión e intenta de nuevo.'); }
  finally { activando = false; }
}
async function desactivarAvisos() {
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {}
  D.push = false; D.sincro = null; guardar(); pintar(); aviso('Avisos apagados');
  try { await llamar({modo: 'borrar', id: idDispositivo()}); } catch (e) {}
}
const huellaDe = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length; };
let tSincro = null;
function pedirSincro() { clearTimeout(tSincro); tSincro = setTimeout(() => sincronizar(false), 700); }
async function sincronizar(forzar, modo) {
  if (pushEstado() !== 'activo') return;
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (!sub) { D.push = false; guardar(); pintar(); return; }
    const avisos = listaAvisos(), huella = huellaDe(sub.endpoint + JSON.stringify(avisos));
    const viejo = D.sincro && !D.sincro.error && D.sincro.huella === huella && Date.now() - D.sincro.t < 6 * 3600000;
    if (viejo && !forzar) return;
    await llamar({modo: modo || 'guardar', id: idDispositivo(), sub: sub.toJSON(), avisos});
    const antes = D.sincro && D.sincro.error;
    D.sincro = {huella, t: Date.now()}; guardar(); if (antes && ui.tab === 'agenda' && $('#hoja').hidden) pintar();
  } catch (e) {
    const antes = D.sincro && D.sincro.error;
    D.sincro = {error: true, t: Date.now()}; guardar(); if (!antes && ui.tab === 'agenda' && $('#hoja').hidden) pintar();
  }
}

/* ---------- toques ---------- */
const acciones = {
  tab: v => { ui.tab = v; if (v === 'historial') ui.mes = hoy().slice(0, 7); pintar(); $('#vista').scrollTop = 0; },
  sem: v => { const n = sumDias(ui.sem, 7 * Number(v)); if (n <= lunesDe(hoy())) { ui.sem = n; pintar(); } },
  mes: v => { const [a, m] = ui.mes.split('-').map(Number), d = new Date(a, m - 1 + Number(v), 1), n = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; if (n <= hoy().slice(0, 7)) { ui.mes = n; pintar(); } },
  filtro: v => { ui.filtro = v; pintar(); },
  viaje: () => nuevoViaje(),
  gasto: () => nuevoGasto(),
  cobro: v => nuevoCobro(v),
  pase: v => nuevoPase(v),
  editar: v => {
    const m = D.movs.find(x => x.id === v); if (!m) return;
    if (m.t === 'viaje') nuevoViaje(m); else if (m.t === 'gasto') nuevoGasto(m); else if (m.t === 'cobro') nuevoCobro(null, m); else if (m.t === 'pase') nuevoPase(null, m); else abrir({tipo: 'ajuste', id: m.id});
  },
  app: v => { D.apps[v].on = !D.apps[v].on; guardar(); pintar(); },
  agendar: () => nuevoAgendado(),
  'ag-dia': v => { ui.dia = v; pintar(); },
  'ag-sem': v => { ui.dia = sumDias(ui.dia, 7 * Number(v)); pintar(); },
  'ag-editar': (v, b) => { const a = D.agenda.find(x => x.id === v); if (a) nuevoAgendado(a, b.dataset.f); },
  'ag-hecho': (v, b) => yaLoHice(v, b.dataset.f),
  meta: abrirMeta,
  'jornada-ini': empezarJornada,
  'jornada-fin': terminarJornada,
  letra: () => { D.letra = D.letra === 'grande' ? 'normal' : 'grande'; guardar(); aplicarLetra(); pintar(); },
  deben: () => abrir({tipo: 'deben'}),
  'deuda-nueva': () => abrirDeuda(null),
  'deuda-editar': v => { const x = D.deudas.find(z => z.id === v); if (x) abrirDeuda(x); },
  'deuda-pagar': v => pagarDeuda(v),
  'tarea-nueva': () => abrirTarea(null),
  'tarea-editar': v => { const x = D.tareas.find(z => z.id === v); if (x) abrirTarea(x); },
  'tarea-tildar': v => tildarTarea(v),
  'auto-seg': v => { ui.autoSeg = v; pintar(); },
  'ir-auto': v => { ui.tab = 'auto'; ui.autoSeg = v; pintar(); $('#vista').scrollTop = 0; },
  'fijo-pagar': (v, b) => pagarFijo(v, b.dataset.f),
  'fijos-editar': abrirFijos,
  'km-editar': abrirKm,
  'mant-editar': v => { const x = A().mant.find(z => z.id === v); if (x) abrirMant(x); },
  'venc-editar': v => { const x = A().venc.find(z => z.id === v); if (x) abrirVenc(x); },
  'auto-agregar': () => abrir({tipo: 'agregar'}),
  activar: activarAvisos,
  avisos: () => { if (pushEstado() === 'activo') desactivarAvisos(); else if (pushEstado() === 'apagado') activarAvisos(); else { ui.tab = 'agenda'; pintar(); } },
  corregir: abrirCorregir,
  bajar: bajarCopia,
  subir: () => { const i = $('#archivo'); if (i) { i.value = ''; i.click(); } },
  borrartodo: () => abrir({tipo: 'borrartodo'}),
  'b-app': v => { const l = H.apps; H.apps = l.includes(v) ? l.filter(x => x !== v) : PAGAN.filter(a => a === v || l.includes(a)); pintar(); },
  empezar: () => {
    const b = H; D.nombre = (b.nombre || '').trim(); PAGAN.forEach(a => { D.apps[a].on = b.apps.includes(a); });
    const f = hoy(), h = '00:00';
    [['mano', numero(b.mano)], ['cuenta', numero(b.cuenta)]].concat(b.apps.map(a => [a, numero(b.debe[a])])).forEach(([dest, k]) => { if (k) D.movs.push({id: uid(), t: 'ajuste', dest, monto: k, f, h, nota: ''}); });
    D.listo = true; H = null; guardar(); pintar(); aviso('¡Listo! Ya puedes anotar tu primer viaje');
  },
  actualizar: () => { if (!swNuevo) return; acepto = true; swNuevo.postMessage('actualizar'); },
  despues: () => { $('#nueva').hidden = true; }
};
const enHoja = {
  cerrar,
  guardar: guardarHoja,
  borrar: borrarMov,
  'h-app': v => { const antes = H.app === 'particular'; H.app = v; if (H.tipo === 'viaje' && antes !== (v === 'particular')) H.pago = v === 'particular' ? 'efectivo' : 'tarjeta'; if (H.tipo === 'cobro' && !H.id) H.monto = Math.max(0, saldos().debe[v]) || ''; pintarHoja(); },
  'h-pago': v => { H.pago = v; pintarHoja(); },
  'h-cat': v => { H.cat = v; pintarHoja(); },
  'h-de': v => { H.de = v; pintarHoja(); },
  'c-signo': v => { const [a, s] = v.split(':'); H.signo[a] = Number(s); pintarHoja(); },
  reciente: v => { H.gan = Number(v); H.err = null; pintarHoja(); },
  'h-aviso': v => { H.aviso = Number(v); pintarHoja(); },
  'h-rep': v => { H.rep = v; pintarHoja(); },
  'h-mant': v => { H.mant = v || null; if (v && !H.km) H.km = A().km || ''; H.err = null; pintarHoja(); },
  cobro: v => nuevoCobro(v),
  'a-cliente': v => { const c = D.clientes[Number(v)]; if (!c) return; Object.assign(H, {cliente: c.n, tel: c.tel || '', desde: c.desde || '', hasta: c.hasta || '', precio: c.precio || ''}); pintarHoja(); },
  'd-modo': v => { H.modo = v; H.err = null; pintarHoja(); },
  'd-rep': v => { H.rep = v; H.err = null; pintarHoja(); },
  'd-dias': v => { H.diaS = Number(v); pintarHoja(); },
  'd-borrar': borrarDeuda,
  't-aviso': v => { H.aviso = Number(v); pintarHoja(); },
  't-borrar': borrarTarea,
  'meta-dia': v => { const n = Number(v); H.dias = H.dias.includes(n) ? H.dias.filter(x => x !== n) : H.dias.concat(n); H.err = null; pintarHoja(); },
  'meta-aviso': v => { H.avisos[v] = !H.avisos[v]; pintarHoja(); },
  'f-dia': v => { H.dia = Number(v); pintarHoja(); },
  'f-quitar': v => { H.lista.splice(Number(v), 1); H.err = null; pintarHoja(); },
  'f-agregar': () => { H.lista.push({n: '', monto: '', lim: ''}); pintarHoja(); const i = $(`#fn${H.lista.length - 1}`); if (i) i.focus(); },
  'm-nom': v => { H.n = v; if (!H.cada) H.cada = /aceite/i.test(v) ? 10000 : /service/i.test(v) ? 20000 : /cubierta/i.test(v) ? 40000 : /correa/i.test(v) ? 60000 : ''; H.err = null; pintarHoja(); },
  'm-hoy': () => { H.ult = A().km; pintarHoja(); },
  'm-borrar': () => borrarDeAuto('mant', 'Mantenimiento'),
  'v-nom': v => { H.n = v; H.err = null; pintarHoja(); },
  'v-rep': v => { H.rep = v; pintarHoja(); },
  'v-listo': vencListo,
  'v-borrar': () => borrarDeAuto('venc', 'Vencimiento'),
  'ag-km': () => abrirMant(null),
  'ag-fecha': () => abrirVenc(null),
  'a-borrar': () => borrarAgendado(false),
  'a-saltar': () => borrarAgendado(true)
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, v = b.dataset.v;
  if (a === 'aviso') return;
  if (!$('#hoja').hidden) { if (enHoja[a]) enHoja[a](v, b); return; }
  if (acciones[a]) acciones[a](v, b);
});
$('#hoja').addEventListener('click', e => { if (e.target.id === 'hoja') cerrar(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#hoja').hidden) cerrar(); });

/* lo que se escribe */
document.addEventListener('input', e => {
  const i = e.target, c = i.dataset && i.dataset.c; if (!c) return;
  const esPlata = i.getAttribute('inputmode') === 'numeric';
  if (esPlata) { const n = numero(i.value); i.value = n ? miles(n) : ''; }
  const val = esPlata ? numero(i.value) || '' : i.value;
  if (c === 'nombre') { D.nombre = val.trim(); guardar(); return; }
  if (c.startsWith('b-')) { if (c === 'b-debe') H.debe[i.dataset.v] = val; else H[c.slice(2)] = val; return; }
  if (!H) return;
  if (c === 'c-debe') { H.debe[i.dataset.v] = val; return; }
  if (c.startsWith('c-')) { H[c.slice(2)] = val; return; }
  if (c.startsWith('fl-')) { H.lista[Number(i.dataset.v)][c.slice(3)] = val; if ($('#previa')) $('#previa').innerHTML = previaFijos(); return; }
  H[c] = val;
  if (H.err === c) { H.err = null; const er = i.closest('div').parentNode.querySelector('.err'); if (er) er.remove(); }
  if (H.tipo === 'viaje') { $('#resumen').innerHTML = resumenViaje(); }
  if (H.tipo === 'agendar' && $('#previa')) $('#previa').innerHTML = previaAviso();
  if (H.tipo === 'mant' && $('#previa')) $('#previa').innerHTML = previaMant();
  if (H.tipo === 'deuda' && $('#previa')) $('#previa').innerHTML = previaDeuda();
  if (H.tipo === 'tarea' && c === 'h' && !!val !== !!H.hPrev) { H.hPrev = val; pintarHoja(); }
  if (H.tipo === 'meta' && c === 'paraTi') { const pos = i.value.length; $('#previa').innerHTML = cuerpoMeta(); const n = $('#hoja [data-c="paraTi"]'); n.focus(); n.setSelectionRange(pos, pos); }
  if (H.tipo === 'gasto' && $('#quedan')) $('#quedan').innerHTML = quedan();
  if ((H.tipo === 'cobro' || H.tipo === 'pase') && esPlata) {
    const el = document.activeElement === i, pos = i.value.length; pintarHoja();
    if (el) { const n = $('#hoja [data-c="monto"]'); n.focus(); n.setSelectionRange(pos, pos); }
  }
});
document.addEventListener('change', e => {
  const i = e.target;
  if (i.dataset && i.dataset.c === 'dia') { D.apps[i.dataset.v].dia = i.value === '' ? null : Number(i.value); guardar(); return; }
  if (i.id === 'archivo' && i.files && i.files[0]) leerCopia(i.files[0]);
});

/* si cambia la semana con la app abierta, avanzar sola */
let semActual = lunesDe(hoy());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const s = lunesDe(hoy()); if (s !== semActual) { if (ui.sem === semActual) ui.sem = s; semActual = s; }
  if ($('#hoja').hidden) pintar();
  sincronizar(false);
});
setInterval(() => { if (!document.hidden && $('#hoja').hidden && ui.tab === 'inicio' && D.listo && jornadaActiva()) pintar(); }, 60000);
['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault(), {passive: false}));

pintar();
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

/* ---------- nuevas versiones ---------- */
let swNuevo = null, acepto = false;
function ofrecer(sw) { swNuevo = sw; $('#nueva').hidden = false; }
try {
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(reg => {
      const revisar = () => { if (reg.waiting && navigator.serviceWorker.controller) ofrecer(reg.waiting); };
      revisar();
      const seguir = sw => sw && sw.addEventListener('statechange', () => { if (sw.state === 'installed') revisar(); });
      seguir(reg.installing);
      reg.addEventListener('updatefound', () => seguir(reg.installing));
      const buscar = () => reg.update().catch(() => {});
      buscar();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { revisar(); buscar(); } });
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (acepto) location.reload(); });
    if (D.push) sincronizar(false);
  }
} catch (e) {}
