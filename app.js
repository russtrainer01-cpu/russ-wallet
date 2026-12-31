'use strict';
// copia de prueba: datos de ejemplo guardados aparte, sin tocar la app de siempre
const PRUEBA = false;
const KEY = PRUEBA ? 'russwallet-prueba' : 'russwallet-v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plata = n => (n < 0 ? '−' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('es-AR', {useGrouping: 'always'});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const mesDe = f => f.slice(0, 7);
const moverMes = (m, n) => { const [y, mm] = m.split('-').map(Number); const d = new Date(y, mm - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const nombreMes = m => `${MESES[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
const fechaCorta = f => `${+f.slice(8)} ${MESES[+f.slice(5, 7) - 1].slice(0, 3).toLowerCase()}`;
const suma = (a, f = x => x.monto) => a.reduce((t, x) => t + f(x), 0);

function inicial() {
  const c = (id, tipo, nombre, emo, color) => ({id, tipo, nombre, emo, color, limite: 0});
  return {
    version: 1,
    monederos: [
      {id: 'personal', nombre: 'Personal', img: 'corazon', inicial: 0}
    ],
    categorias: [
      c('alquiler','gasto','Alquiler','🏠','#a99bff'), c('comida','gasto','Comida','🛒','#ff85b0'),
      c('servicios','gasto','Servicios','💡','#ffd075'), c('transporte','gasto','Transporte','🚌','#6fe3c0'),
      c('hogar','gasto','Hogar','🧺','#7cc4ff'), c('salud','gasto','Salud','💊','#ff9f7a'),
      c('gustos','gasto','Gustos','✨','#e58cff'),
      c('sueldo','ingreso','Sueldo','💼','#8ff0cf'), c('extras','ingreso','Horas extras','⏰','#a99bff'),
      c('negocio','ingreso','Emprendimiento','🚀','#ff85b0'), c('otros','ingreso','Otros','🪙','#ffd075'),
      {...AGUINALDO}
    ],
    conAguinaldo: true,
    nombre: '', tarjetas: [], compras: [], semanales: [], creditos: [], movimientos: [], metas: [], fijos: [], deudas: [], respaldo: ''
  };
}

// datos de ejemplo para la copia de prueba, con fechas alrededor de hoy
function demo() {
  const d = inicial(), m = mesDe(hoy()), ant = moverMes(m, -1), hd = +hoy().slice(8);
  const dm = k => `${m}-${pad(Math.max(1, Math.min(k, hd)))}`, da = k => `${ant}-${pad(k)}`;
  d.nombre = 'Russ';
  d.monederos = [{id: 'personal', nombre: 'Personal', img: 'corazon', inicial: 185000}, {id: 'rt', nombre: 'Russ Trainer', img: 'mancuerna', inicial: 60000}];
  d.categorias.push({id: 'equipo', tipo: 'gasto', nombre: 'Equipamiento', emo: '🏋️', color: '#a99bff', limite: 0});
  d.categorias.find(c => c.id === 'comida').limite = 120000;
  d.tarjetas = [{id: 'naranja', nombre: 'Naranja', color: '#ff8a3d'}, {id: 'uala', nombre: 'Ualá', color: '#b98cff'}];
  let n = 0;
  const mv = (tipo, monto, mon, cat, fecha, nota = '', extra = {}) => { const x = {id: uid() + (n++), creado: Date.now() + n, tipo, monto, mon, cat, nota, fecha, ...extra}; d.movimientos.push(x); return x.id; };
  // mes anterior
  mv('ingreso', 650000, 'personal', 'sueldo', da(1)); mv('ingreso', 210000, 'rt', 'negocio', da(4), 'Clases');
  mv('gasto', 210000, 'personal', 'alquiler', da(2)); mv('gasto', 92000, 'personal', 'comida', da(14)); mv('gasto', 29500, 'personal', 'servicios', da(7));
  mv('gasto', 16000, 'personal', 'transporte', da(12)); mv('gasto', 31000, 'personal', 'gustos', da(20), 'Cine y cena');
  // este mes
  mv('ingreso', 650000, 'personal', 'sueldo', dm(1)); mv('ingreso', 239500, 'rt', 'negocio', dm(5), 'Clases de diciembre');
  const alq = mv('gasto', 210000, 'personal', 'alquiler', dm(2));
  const luz = mv('gasto', 15400, 'personal', 'servicios', dm(6), 'Luz');
  mv('gasto', 38500, 'personal', 'comida', dm(12), 'Súper'); mv('gasto', 22300, 'personal', 'comida', dm(9)); mv('gasto', 41800, 'personal', 'comida', dm(4), 'Compra del mes');
  mv('gasto', 12000, 'personal', 'transporte', dm(10)); mv('gasto', 18900, 'personal', 'salud', dm(8), 'Farmacia');
  mv('gasto', 24500, 'personal', 'gustos', dm(11), 'Cena'); mv('gasto', 9800, 'personal', 'hogar', dm(7));
  mv('gasto', 45000, 'rt', 'equipo', dm(3), 'Bandas elásticas');
  mv('transfer', 20000, 'personal', '', dm(6), '', {destino: 'rt'});
  mv('ahorro', 122000, 'personal', '_ahorro', dm(10), '', {cotiz: 1220, usd: 100});
  // pagos fijos
  d.fijos = [
    {id: 'f1', pagos: {[m]: alq}, nombre: 'Alquiler', monto: 210000, dia: 2, mon: 'personal', cat: 'alquiler'},
    {id: 'f2', pagos: {[m]: luz}, nombre: 'Luz', monto: 15000, dia: 6, mon: 'personal', cat: 'servicios'},
    {id: 'f3', pagos: {}, nombre: 'Internet', monto: 18000, dia: Math.max(1, Math.min(10, hd - 1)), mon: 'personal', cat: 'servicios'},
    {id: 'f4', pagos: {}, nombre: 'Celular', monto: 12500, dia: 18, mon: 'personal', cat: 'servicios'},
    {id: 'f5', pagos: {}, nombre: 'Prepaga', monto: 42000, dia: 25, mon: 'personal', cat: 'salud'}
  ];
  // tarjetas: compras en cuotas, propias y prestadas
  const prox = moverMes(m, 1);
  d.compras = [
    {id: 'c1', creado: 1, pagos: {}, cobros: {}, tarjeta: 'naranja', desc: 'Zapatillas', total: 96000, cuotas: 6, desde: 2, primer: m, persona: '', cat: 'gustos', fecha: da(15)},
    {id: 'c2', creado: 2, pagos: {}, cobros: {}, tarjeta: 'naranja', desc: 'Heladera', total: 540000, cuotas: 12, desde: 3, primer: m, persona: '', cat: 'hogar', fecha: da(3)},
    {id: 'c3', creado: 3, pagos: {}, cobros: {}, tarjeta: 'naranja', desc: 'Celular de Lu', total: 180000, cuotas: 6, desde: 2, primer: m, persona: 'Lu', cat: 'gustos', fecha: da(10)},
    {id: 'c4', creado: 4, pagos: {}, cobros: {}, tarjeta: 'uala', desc: 'Curso online', total: 60000, cuotas: 3, desde: 1, primer: m, persona: '', cat: 'gustos', fecha: da(25)},
    {id: 'c5', creado: 5, pagos: {}, cobros: {}, tarjeta: 'uala', desc: 'Pasajes', total: 240000, cuotas: 6, desde: 1, primer: prox, persona: '', cat: 'gustos', fecha: dm(5)},
    {id: 'c6', creado: 6, pagos: {}, cobros: {}, tarjeta: 'naranja', desc: 'Netflix', total: 15.99, cuotas: 1, desde: 1, primer: m, persona: '', cat: 'servicios', fecha: da(5), moneda: 'USD', repite: true, hasta: ''},
    {id: 'c7', creado: 7, pagos: {}, cobros: {}, tarjeta: 'naranja', desc: 'Spotify', total: 11.99, cuotas: 1, desde: 1, primer: m, persona: '', cat: 'servicios', fecha: da(8), moneda: 'USD', repite: true, hasta: ''}
  ];
  d.tarjetas[0].fechas = {[m]: `${m}-${pad(Math.min(28, hd + 2))}`}; d.tarjetas[0].dia = Math.min(28, hd + 2);
  d.tarjetas[1].dia = 20;
  // deudas
  d.deudas = [
    {id: 'd1', tipo: 'medeben', pagos: [], nombre: 'Caro', monto: 35000, fecha: `${m}-20`},
    {id: 'd2', tipo: 'medeben', pagos: [], nombre: 'Alumna Sofi', monto: 18000, fecha: ''},
    {id: 'd3', tipo: 'debo', pagos: [], nombre: 'Mamá', monto: 50000, fecha: ''}
  ];
  // metas
  d.metas = [
    {id: 'm1', nombre: 'Viaje a Brasil', objetivo: 900000, fecha: `${+m.slice(0, 4) + 1}-07-01`, aportes: [{monto: 270000, mon: 'personal', fecha: da(5)}]},
    {id: 'm2', nombre: 'Fondo de emergencia', objetivo: 500000, fecha: '', aportes: [{monto: 160000, mon: 'personal', fecha: da(1)}, {monto: 40000, mon: 'rt', fecha: dm(5)}]}
  ];
  d.dolares = {inicial: 350, meta: 1500, fecha: `${+m.slice(0, 4) + 1}-06-30`, deben: [{id: 'u1', persona: 'Caro', usd: 50, fecha: da(20), pagos: []}], sumas: []};
  // pago semanal compartido
  const lunes = new Date(); lunes.setDate(lunes.getDate() + ((8 - lunes.getDay()) % 7));
  d.semanales = [{id: 's1', pagos: {}, cobros: {}, nombre: 'Limpieza', monto: 20000, desde: `${lunes.getFullYear()}-${pad(lunes.getMonth() + 1)}-${pad(lunes.getDate())}`, persona: 'Juli', parte: 10000, cat: 'hogar'}];
  return d;
}

const valido = d => d && d.version === 1 && ['monederos','categorias','movimientos','metas','fijos','deudas'].every(k => Array.isArray(d[k])) && d.monederos.length > 0;

// quien ya usaba la app antes de las tarjetas conserva todo y recibe las suyas
const AGUINALDO = {id: 'aguinaldo', tipo: 'ingreso', nombre: 'Aguinaldo', emo: '🎁', color: '#7cc4ff', limite: 0, meses: [7, 12]};
// avisos al celular: hora y qué tipos van (el de anotar gastos viene apagado)
const AVISOS_INI = {hora: '10:00', tarjetas: true, fijos: true, deben: true, semanales: true, gastos: false};
// algunas categorías solo se ofrecen en ciertos meses
const enTemporada = (c, fecha) => !c.meses || c.meses.includes(+fecha.slice(5, 7));

function completar(d) {
  if (!d.conAguinaldo) {
    const ya = d.categorias.find(c => c.tipo === 'ingreso' && c.nombre.trim().toLowerCase() === 'aguinaldo');
    if (ya) ya.meses = [...AGUINALDO.meses]; else d.categorias.push({...AGUINALDO});
    d.conAguinaldo = true;
  }
  if (d.nombre === undefined) d.nombre = 'Russ';
  if (!Array.isArray(d.tarjetas)) d.tarjetas = [['naranja','Naranja','#ff8a3d'],['credicoop','Credicoop','#4aa3ff'],['uala','Ualá','#b98cff'],['cencosud','Cencosud','#6fe3c0']].map(([id, nombre, color]) => ({id, nombre, color}));
  if (!Array.isArray(d.compras)) d.compras = [];
  if (!Array.isArray(d.semanales)) d.semanales = [];
  if (!Array.isArray(d.creditos)) d.creditos = [];
  d.avisos = {...AVISOS_INI, ...(d.avisos || {})};
  // guía de uso: qué temas ya vio
  d.guia = {vistos: [], ...(d.guia || {})};
  // apartado de dinero que se administra: solo para quien ya tenía el monedero de su emprendimiento original
  if (d.auto === undefined && d.monederos.some(w => w.id === 'trainer')) d.auto = {persona: '', semanal: 0, cuota: 0, gas: 0, movs: []};
  if (d.dolares && !d.dolares.sumas) d.dolares.sumas = [];
  const prestados = new Set(d.compras.filter(c => c.persona).flatMap(c => [...Object.entries(c.pagos).filter(([k]) => !(c.sinCobro || {})[k]).map(([, id]) => id), ...Object.values(c.cobros)]));
  d.movimientos.forEach(x => { if (prestados.has(x.id)) x.ajeno = true; });
  // en los pagos semanales compartidos el dinero de la otra persona sí sale y entra del monedero
  const compartidos = new Set(d.semanales.flatMap(w => [...Object.values(w.pagos).flat(), ...Object.values(w.cobros)]));
  d.movimientos.forEach(x => { if (x.ajeno && compartidos.has(x.id)) x.caja = true; });
  return d;
}

let bloqueado = false, primeraVez = false, soloMemoria = false;
function cargar() {
  let t = null;
  try { t = localStorage.getItem(KEY); } catch (e) { if (PRUEBA) { soloMemoria = true; return completar(demo()); } bloqueado = true; }
  if (!t) { if (PRUEBA) return completar(demo()); primeraVez = !bloqueado; return inicial(); }
  try { const d = JSON.parse(t); if (valido(d)) return completar(d); } catch (e) {}
  bloqueado = true; // no pisar datos que no se pudieron leer
  return inicial();
}
let D = cargar();
let ui = {tab: 'inicio', mes: mesDe(hoy()), mon: '', tipo: 'gasto', mesT: ''};

function guardar(sinAvisos) {
  if (soloMemoria) return;
  if (bloqueado) { aviso('No se pudo guardar en este navegador'); return; }
  try { localStorage.setItem(KEY, JSON.stringify(D)); }
  catch (e) { aviso('No se pudo guardar. Revisa el espacio del celular'); }
  if (!sinAvisos) { olvidarDeshacer(); pedirSincro(); }
}
let tAviso;
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => a.hidden = true, 3200); }

const AHORRO = {nombre: 'Ahorro', emo: '🐷', color: '#5ee6a8'};
const cat = id => id === '_ahorro' ? AHORRO : D.categorias.find(c => c.id === id) || {nombre: 'Sin categoría', emo: '•', color: '#b9a9cf'};
const mon = id => D.monederos.find(m => m.id === id) || {nombre: '—'};
// cada monedero es en pesos o en dólares; los totales nunca mezclan monedas
const esUsd = id => mon(id).moneda === 'USD';
const enPesos = () => D.monederos.filter(w => w.moneda !== 'USD');
const enMoneda = (n, id) => esUsd(id) ? dolar(n) : plata(n);
const vista = n => enMoneda(n, ui.mon);
// en una transferencia entre monedas, lo que llega es distinto de lo que sale
const llega = x => x.recibe ?? x.monto;
function saldo(id) {
  return centavos(D.movimientos.filter(x => !x.ajeno || x.caja).reduce((t, x) => {
    if (x.tipo === 'ingreso' && x.mon === id) return t + x.monto;
    if ((x.tipo === 'gasto' || x.tipo === 'ahorro') && x.mon === id) return t - x.monto;
    if (x.tipo === 'transfer') { if (x.mon === id) t -= x.monto; if (x.destino === id) t += llega(x); }
    return t;
  }, mon(id).inicial || 0));
}
const ahorrado = g => suma(g.aportes);
const apartado = id => suma(D.metas.flatMap(g => g.aportes).filter(a => a.mon === id));
const delMes = (m, f = ui.mon, conAjenos = false) => D.movimientos.filter(x => (conAjenos || !x.ajeno) && mesDe(x.fecha) === m && (f ? x.mon === f || x.destino === f : conAjenos || !esUsd(x.mon)));
// dinero de otras personas: lo que te transfirieron menos lo que ya pagaste por ellas
const deOtros = () => D.movimientos.filter(x => x.ajeno).reduce((t, x) => t + (x.tipo === 'ingreso' ? x.monto : -x.monto), 0);
const totalTipo = (lista, tipo, f = ui.mon) => suma(lista.filter(x => x.tipo === tipo && (!f || x.mon === f)));
function porCategoria(lista, tipo) {
  const t = {};
  // en "En qué se va" el ahorro aparece como una porción propia, sin contar como gasto
  lista.filter(x => (x.tipo === tipo || (tipo === 'gasto' && x.tipo === 'ahorro')) && (!ui.mon || x.mon === ui.mon)).forEach(x => t[x.cat] = (t[x.cat] || 0) + x.monto);
  return Object.entries(t).sort((a, b) => b[1] - a[1]);
}
// porcentajes enteros que siempre suman 100
function porcentajes(vals) {
  const total = suma(vals, v => v); if (!total) return vals.map(() => 0);
  const ex = vals.map(v => v * 100 / total), base = ex.map(Math.floor);
  let resto = 100 - suma(base, v => v);
  ex.map((v, i) => [v - base[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (resto-- > 0) base[i]++; });
  return base;
}
const pagoDe = (f, m) => D.movimientos.find(x => x.id === f.pagos[m]);
// pago fijo que ella quitó solo de ese mes
const saltado = (f, m) => !!(f.saltos || {})[m] && !pagoDe(f, m);
function mesesHasta(fecha) {
  const a = new Date(), [y, m] = fecha.split('-').map(Number);
  return Math.max(1, (y - a.getFullYear()) * 12 + (m - 1 - a.getMonth()));
}

/* ---------- iconos de línea ---------- */
const ICON = {
  casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  carrito: '<path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  rayo: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  bus: '<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14"/><path d="M8 18v2M16 18v2"/><circle cx="8.5" cy="14.5" r=".8"/><circle cx="15.5" cy="14.5" r=".8"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  foco: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>',
  brillo: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 1.6 1.6.7-1.6.7L19 21l-.7-1.6-1.6-.7 1.6-.7z"/>',
  pesa: '<path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11"/>',
  tarjeta: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
  lista: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r=".9"/><circle cx="4" cy="12" r=".9"/><circle cx="4" cy="18" r=".9"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  meta: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
  calendario: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  flecha_arriba: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  flecha_abajo: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  izq: '<path d="M15 5l-7 7 7 7"/>',
  der: '<path d="M9 5l7 7-7 7"/>',
  abajo: '<path d="M5 9l7 7 7-7"/>',
  mas_puntos: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  cartera: '<path d="M4 7h14a2 2 0 012 2v9a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><path d="M4 7l11-3v3"/><circle cx="16" cy="13.5" r="1.2"/>',
  cerdito: '<path d="M5 12a7 6 0 0114 0c0 2-1 3.5-2.5 4.5V19h-3v-1.5h-3V19h-3v-2.5C6 15.5 5 14 5 12z"/><path d="M19 11h2v3h-1.5"/><circle cx="15" cy="11" r=".8"/>',
  corazon: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  pin: '<path d="M9 3h6l-1 6 3 3H7l3-3z"/><path d="M12 12v9"/>',
  pastilla: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
  avion: '<path d="M3 13l18-7-5 14-3-6z"/><path d="M13 14l8-8"/>',
  llave: '<path d="M14.5 4a5 5 0 00-4.6 7L4 16.9V20h3.1l5.9-5.9a5 5 0 006.5-6.5l-3 3-2.6-.5-.5-2.6 3-3A5 5 0 0014.5 4z"/>',
  reloj: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 1.5M5 5l2.5-1.8M19 5l-2.5-1.8"/>',
  pasar: '<path d="M4 9h15l-4-4M20 15H5l4 4"/>',
  regalo: '<rect x="4.5" y="10" width="15" height="10" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13"/><path d="M12 7c-1.2-2.8-5-3.2-5-.8M12 7c1.2-2.8 5-3.2 5-.8"/>',
  maletin: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5h6v2M3 12.5h18"/>',
  cubiertos: '<path d="M7 3v18M4.5 3v5a2.5 2.5 0 005 0V3M17 3c-2.2 2-2.2 7 0 8.5V21"/>',
  auto: '<path d="M4 15.5v-3.5l2-5h12l2 5v3.5a1 1 0 01-1 1H5a1 1 0 01-1-1z"/><path d="M4 12h16M7.5 16.5v2M16.5 16.5v2"/>',
  ropa: '<path d="M9 4L4 7l2 4 2-1v10h8V10l2 1 2-4-5-3a3 3 0 01-6 0z"/>',
  libro: '<path d="M5 5.5A2.5 2.5 0 017.5 3H19v15H7.5A2.5 2.5 0 005 20.5z"/><path d="M5 20.5v-15M9 7.5h6"/>',
  telefono: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  wifi: '<path d="M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.8 16a5 5 0 016.4 0"/><circle cx="12" cy="19" r=".9"/>',
  moneda: '<circle cx="12" cy="12" r="8.5"/><path d="M14.6 9.4c-.5-.9-1.5-1.4-2.6-1.4-1.4 0-2.5.8-2.5 1.9s1.1 1.6 2.5 2 2.5.9 2.5 2.1-1.1 2-2.5 2c-1.1 0-2.1-.5-2.6-1.4M12 6.5V8M12 16v1.5"/>',
  billete: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>',
  cesta: '<path d="M3 10h18l-2 10H5z"/><path d="M8 10l4-6 4 6M9.5 14v3M14.5 14v3"/>',
  llama: '<path d="M12 21a6 6 0 006-6c0-4.2-3.2-6.2-4-10-2 1.8-3 4-3 6.2-1-.9-1.5-2-1.6-3.2C7.5 10 6 12.5 6 15a6 6 0 006 6z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  basura: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  persona: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0114 0"/>',
  banco: '<path d="M3 9l9-5 9 5M5 9.5v8M19 9.5v8M9.7 9.5v8M14.3 9.5v8M3 20h18"/>',
  lapiz: '<path d="M4 20l1.2-4.2L16 5l3 3L8.2 18.8z"/><path d="M14 7l3 3"/>',
  descarga: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  subir: '<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
  etiqueta: '<path d="M3 12V4h8l9.5 9.5-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  luna: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
  campana: '<path d="M6 16v-5a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
  mascota: '<circle cx="12" cy="15.5" r="3.5"/><circle cx="6" cy="10" r="1.8"/><circle cx="18" cy="10" r="1.8"/><circle cx="9.3" cy="5.8" r="1.8"/><circle cx="14.7" cy="5.8" r="1.8"/>',
  musica: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  juego: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="17.5" cy="13.5" r=".9"/>'
};
const EMOJI_ICON = {'🏠':'casa','🏡':'casa','🏘':'casa','🛒':'carrito','🛍':'carrito','💡':'rayo','⚡':'rayo','🔌':'rayo','🚌':'bus','🚇':'bus','🚆':'bus','🚗':'auto','🚕':'auto','🚙':'auto','🏍':'auto','⛽':'llama','🔥':'llama','🧺':'cesta','🧹':'cesta','🧼':'cesta','💊':'pastilla','🏥':'corazon','🩺':'corazon','🦷':'corazon','❤':'corazon','💖':'corazon','💕':'corazon','💗':'corazon','✨':'brillo','💅':'brillo','💄':'brillo','⭐':'brillo','🌟':'brillo','🎉':'brillo','💼':'maletin','⏰':'reloj','⏱':'reloj','🚀':'flecha_arriba','📈':'flecha_arriba','🪙':'moneda','💰':'moneda','💲':'moneda','💵':'billete','💸':'billete','💶':'billete','🎁':'regalo','🎀':'regalo','🐷':'cerdito','💳':'tarjeta','✈':'avion','🏖':'avion','🧳':'avion','🔧':'llave','🛠':'llave','🔨':'llave','🏋':'pesa','💪':'pesa','🤸':'pesa','🧘':'pesa','🍔':'cubiertos','🍕':'cubiertos','🍽':'cubiertos','☕':'cubiertos','🍷':'cubiertos','🍺':'cubiertos','🍣':'cubiertos','🥗':'cubiertos','🍎':'cubiertos','👕':'ropa','👗':'ropa','👟':'ropa','👠':'ropa','📚':'libro','🎓':'libro','📖':'libro','✏':'libro','📱':'telefono','📞':'telefono','💻':'telefono','📶':'wifi','🌐':'wifi','📺':'wifi','📌':'pin','📍':'pin','⇄':'pasar','•':'mas_puntos','🏦':'banco','👤':'persona','🤝':'persona','👶':'persona','🧾':'lista','📅':'calendario','📆':'calendario','🐶':'mascota','🐱':'mascota','🐾':'mascota','🎵':'musica','🎶':'musica','🎮':'juego','🎬':'juego','🎟':'juego'};
const sinVS = s => String(s || '').replace(/[️‍]|\uD83C[\uDFFB-\uDFFF]/g, '');
const ico = (n, w = 22) => `<svg class="ico" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ICON.mas_puntos}</svg>`;
const icoDe = c => c.ico || EMOJI_ICON[sinVS(c.emo)] || EMOJI_ICON[[...sinVS(c.emo)][0]] || '';
// los colores pastel de cada categoría, más intensos para que se lean sobre blanco
function fuerte(hex) {
  let h = String(hex || '').trim().replace('#', '');
  if (h.length === 3) h = [...h].map(x => x + x).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return '#948d92';
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let hu = 0, s = 0, l = (mx + mn) / 2;
  if (d) { s = d / (1 - Math.abs(2 * l - 1)); hu = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hu *= 60; if (hu < 0) hu += 360; }
  if (s < .08) return '#7d7479';
  l = Math.min(l, .46); s = Math.min(.75, Math.max(.45, s));
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((hu / 60) % 2 - 1)), m = l - c / 2;
  const [r1, g1, b1] = hu < 60 ? [c, x, 0] : hu < 120 ? [x, c, 0] : hu < 180 ? [0, c, x] : hu < 240 ? [0, x, c] : hu < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r1, g1, b1].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}
const icono = (c, w = 20) => icoDe(c) ? ico(icoDe(c), w) : `<i class="em">${esc(c.emo)}</i>`;
const tinte = col => `color:${col};background:${col}1a`;
const avatar = n => `<span class="avatar">${esc((String(n || '?').trim()[0] || '?').toUpperCase())}</span>`;

/* ---------- vistas ---------- */
const IMAGENES = {corazon: 'corazon.png', mancuerna: 'mancuerna.png', cerdito: 'cerdito.png', billetera: 'icono-180.png', cartera: 'cartera.png', maletin: 'maletin.png', moneda: 'moneda.png'};
// color de cada monedero en el inicio: el primero fucsia, el segundo verde
const COLMON = ['#d81b72', '#1f9d63', '#2f8fc0', '#c08a14'];
const imagen = w => 'img/' + (IMAGENES[w.img] || 'corazon.png');
const barraMes = (accion = 'mes', titulo = nombreMes(ui.mes)) => `<div class="mesnav"><button data-a="${accion}" data-v="-1" aria-label="Mes anterior">${ico('izq', 20)}</button><h2>${titulo}</h2><button data-a="${accion}" data-v="1" aria-label="Mes siguiente">${ico('der', 20)}</button></div>`;
const barra = (p, color) => `<div class="barra"><i style="width:${Math.min(100, Math.max(0, p))}%;background:${color}"></i></div>`;
const emo = c => `<span class="emo" style="${tinte(fuerte(c.color))}">${icono(c, 19)}</span>`;
// el ? de cada pantalla abre la guía en el tema de esa pantalla
const AYUDA = {'Historial': 'historial', 'Tarjetas': 'tarjetas', 'Mis metas': 'metas', 'Pagos': 'pagos', 'Ajustes': ''};
const ayuda = k => `<button class="ayuda" data-a="guiaayuda" data-v="${k}" aria-label="Cómo se usa">?</button>`;
const titulo = (t, boton = '') => `<div class="tit"><h1>${t}</h1>${t in AYUDA ? `<span class="titd">${ayuda(AYUDA[t])}${boton}</span>` : boton}</div>`;
const pildora = (accion, texto, v = '') => `<button class="pill" data-a="${accion}"${v ? ` data-v="${esc(v)}"` : ''}>${ico('mas', 15)}${texto}</button>`;
const flecha = () => `<span class="chev">${ico('der', 17)}</span>`;

function datosCat() {
  const cats = porCategoria(delMes(ui.mes), ui.tipo);
  return {cats, pct: porcentajes(cats.map(c => c[1]))};
}
const limiteDe = (c, v) => { const l = ui.tipo === 'gasto' && !ui.mon ? c.limite : 0; return {l, uso: l ? v * 100 / l : 0}; };

// torta fina con el icono y el porcentaje de cada categoría alrededor
function torta(cats, pct) {
  const W = 360, H = 290, cx = 180, cy = 145, R = 60, SW = 17, total = suma(cats, c => c[1]);
  if (!total) return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sin datos"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#efe9ec" stroke-width="${SW}"/></svg>`;
  let a0 = -Math.PI / 2;
  const P = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)].map(n => n.toFixed(1));
  const segs = [], labs = [];
  cats.forEach(([id, v], i) => {
    const c = cat(id), col = fuerte(c.color), ang = v / total * 2 * Math.PI, a1 = a0 + ang;
    if (cats.length === 1) segs.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${col}" stroke-width="${SW}"/>`);
    else {
      const gap = Math.min(.035, ang / 3), [x0, y0] = P(a0 + gap / 2, R), [x1, y1] = P(a1 - gap / 2, R);
      segs.push(`<path d="M${x0} ${y0}A${R} ${R} 0 ${ang - gap > Math.PI ? 1 : 0} 1 ${x1} ${y1}" fill="none" stroke="${col}" stroke-width="${SW}"/>`);
    }
    if (pct[i] >= 3 && labs.length < 9) labs.push({c, col, mid: a0 + ang / 2, p: pct[i]});
    a0 = a1;
  });
  // separar las etiquetas para que no se pisen
  const sep = Math.min(.62, 2 * Math.PI / Math.max(1, labs.length));
  labs.forEach(l => l.a = l.mid);
  for (let vuelta = 0; vuelta < 40; vuelta++) {
    let movio = false;
    for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) {
      let d = labs[j].a - labs[i].a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      if (Math.abs(d) < sep) { const e = (sep - Math.abs(d)) / 2 * (d < 0 ? -1 : 1); labs[i].a -= e; labs[j].a += e; movio = true; }
    }
    if (!movio) break;
  }
  const RX = 122, RY = 100;
  const marcas = labs.map(({c, col, mid, a, p}) => {
    const lx = cx + RX * Math.cos(a), ly = cy + RY * Math.sin(a), [sx, sy] = P(mid, R + SW / 2 + 3);
    const dx = lx - sx, dy = ly - sy, dist = Math.hypot(dx, dy), ex = lx - dx / dist * 16, ey = ly - dy / dist * 16;
    const n = icoDe(c), dentro = n ? `<g transform="translate(${(lx - 9.5).toFixed(1)} ${(ly - 9.5).toFixed(1)}) scale(.79)" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</g>` : `<text x="${lx.toFixed(1)}" y="${(ly + 5).toFixed(1)}" text-anchor="middle" font-size="14">${esc(c.emo)}</text>`;
    const vert = Math.abs(Math.cos(a)) < .35;
    const tx = vert ? lx : lx + Math.cos(a) * 21, ty = vert ? ly + Math.sin(a) * 27 + 4.5 : ly + 4.5, anc = vert ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
    return `<path d="M${sx} ${sy}L${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#ddd3d8" stroke-width="1" fill="none"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="15.5" fill="${col}1f"/>${dentro}<text class="pc" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anc}">${p}%</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico por categoría">${segs.join('')}${marcas}</svg>`;
}

function vInicio() {
  const lista = delMes(ui.mes), ent = totalTipo(lista, 'ingreso'), sal = totalTipo(lista, 'gasto'), aho = totalTipo(lista, 'ahorro');
  // al filtrar un monedero, las transferencias también cuentan para lo que queda
  const tr = ui.mon ? suma(lista.filter(x => x.tipo === 'transfer'), x => x.destino === ui.mon ? llega(x) : -x.monto) : 0;
  // partes de otros que ya salieron de tu bolsillo, o que te devolvieron
  const caja = suma(D.movimientos.filter(x => x.caja && mesDe(x.fecha) === ui.mes && (ui.mon ? x.mon === ui.mon : !esUsd(x.mon))), x => x.tipo === 'ingreso' ? x.monto : -x.monto);
  const {cats, pct} = datosCat();
  const queda = ent - sal - aho + tr + caja, entra = ent + Math.max(0, tr) + Math.max(0, caja);
  const p = entra > 0 ? Math.max(0, Math.min(100, queda * 100 / entra)) : 0;
  const gasto = ui.tipo === 'gasto', total = gasto ? sal + aho : ent;
  const alertas = cats.filter(([id, v]) => limiteDe(cat(id), v).uso >= 80).length;
  const extras = [aho ? `Ahorro ${vista(aho)}` : '', tr ? `Pasaste ${tr > 0 ? '+' : ''}${vista(tr)}` : '', caja ? `De otros ${caja > 0 ? '+' : ''}${vista(caja)}` : ''].filter(Boolean);
  const ultimos = ordenados(delMes(ui.mes, ui.mon, true)).slice(0, 3);
  return `<div class="cabeza">${barraMes()}<span class="titd">${burbuja()}${ayuda('gastos')}</span></div>
  ${bloqueado ? '<div class="g caja alerta">No se pueden leer o guardar tus datos. No anotes nada todavía y restaura una copia desde Ajustes.</div>' : ''}
  <section class="queda"><div class="m">${ui.mon ? esc(mon(ui.mon).nombre) + ' · ' : ''}Te queda</div><div class="enorme">${vista(queda)}</div>
    <div class="barrita"><i style="width:${p}%"></i></div>
    <div class="monl">${D.monederos.map((w, i) => `<button class="mon${ui.mon === w.id ? ' sel' : ''}" style="--c:${COLMON[i % COLMON.length]}" data-a="filtro" data-v="${esc(w.id)}"><span class="ic"><img src="${imagen(w)}" alt=""></span><span class="tx"><span>${esc(w.nombre)}</span><b>${enMoneda(saldo(w.id), w.id)}</b></span></button>`).join('')}</div>
    ${extras.length ? `<div class="m extras">${extras.join(' · ')}</div>` : ''}</section>
  ${ui.mes === mesDe(hoy()) ? tarjetaAhora() : ''}
  <div class="torta" data-a="resumen" role="button" aria-label="Ver detalle por categoría">${torta(cats, pct)}
    <button class="centro" data-a="tipo" data-v="${gasto ? 'ingreso' : 'gasto'}" aria-label="Cambiar entre gastos e ingresos"><span class="m">${gasto ? (aho ? 'Salió' : 'Gastaste') : 'Entró'}</span><b>${vista(total)}</b><span class="m otro">${gasto ? 'Entró ' + vista(ent) : 'Gastaste ' + vista(sal + aho)}</span></button></div>
  ${alertas ? '<button class="limites" data-a="resumen">Revisa tus límites</button>' : ''}
  ${ultimos.length ? `<section class="ultimos"><div class="r"><h2>Últimos movimientos</h2><button class="vertodo" data-a="tab" data-v="movs">Ver todo</button></div><div class="col">${ultimos.map(x => filaMov(x)).join('')}</div></section>` : ''}`;
}

// todo lo que está por pagar, cobrar o guardar, en una sola lista
function pendientesInicio() {
  const l = [], prox = moverMes(mesDe(hoy()), 1);
  const pend = [...D.fijos.filter(f => !pagoDe(f, mesDe(hoy())) && !saltado(f, mesDe(hoy()))), ...semPendientes()];
  if (pend.length) l.push({e: 'pin', t: `${pend.length} por pagar`, s: 'Pagos fijos y semanales', n: plata(suma(pend)), k: 'tab', v: 'pagos'});
  const actual = sumaPD(delResumen(mesDe(hoy()), pagada).filter(q => !pagada(q))), sig = sumaPD(todasCuotas().filter(q => q.mes === prox && !pagada(q)));
  if (hayPD(actual) || hayPD(sig)) l.push({e: 'tarjeta', t: 'Tarjetas', s: hayPD(actual) ? 'Resumen de este mes' : 'Resumen del próximo mes', n: textoPD(hayPD(actual) ? actual : sig), k: 'vertarjetas', v: hayPD(actual) ? mesDe(hoy()) : prox});
  if (deOtros()) l.push({e: 'persona', t: deOtros() > 0 ? 'Ya te dieron' : 'Te tienen que devolver', s: deOtros() > 0 ? 'Te lo transfirieron, aún no lo pagaste' : 'Pagaste por ellos, aún no te transfieren', n: plata(Math.abs(deOtros())), k: 'verotros', v: ''});
  if (D.auto) l.push({e: 'auto', t: 'Auto', s: D.auto.persona ? 'Guardado para pagar' + (autoSemana() ? '' : ' · sin transferencia esta semana') : 'Toca para empezar', n: D.auto.persona ? plata(autoSaldo()) : '', k: 'auto', v: ''});
  return l;
}

/* ---------- Mi día: lo que toca hoy, en tarjetas por momento ---------- */
const HORA_CIERRE = '21:00';
const momento = hhmm => { const h = parseInt(hhmm, 10); return h < 12 ? ['☀️', 'MAÑANA'] : h < 19 ? ['🌤️', 'TARDE'] : ['🌙', 'NOCHE']; };
const sinTilde = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const OBJETOS = [[/\b(luz|electricidad|edenor|edesur|epec)\b/, '💡'], [/\b(gas|garrafa)\b/, '🔥'], [/\bagua\b/, '💧'], [/\b(internet|wifi|fibra|cable)\b/, '🌐'], [/\b(celular|telefono|claro|movistar|personal)\b/, '📱'],
  [/\b(alquiler|renta|casa|depto|departamento)\b/, '🏠'], [/\bexpensas\b/, '🏢'], [/\bseguro\b/, '🛡️'], [/\b(gimnasio|gym)\b/, '🏋️‍♀️'], [/\b(auto|patente|nafta|cochera)\b/, '🚗'], [/\b(limpieza)\b/, '🧹'],
  [/\b(prepaga|obra social|salud|osde)\b/, '🩺'], [/\b(colegio|escuela|jardin|curso|clases?)\b/, '🎒'], [/\b(netflix|disney|hbo|max)\b/, '🎬'], [/\bspotify\b/, '🎵'], [/\b(monotributo|impuestos?|afip|arca|abl)\b/, '🧾']];
const objeto = (nombre, si) => (OBJETOS.find(([r]) => r.test(sinTilde(nombre))) || [0, si])[1];
const fechaFijo = (f, m) => `${m}-${pad(Math.min(f.dia, +finDeMes(m).slice(8)))}`;

/* cada grupo es una tarjeta; cada cosa dice qué abre su círculo (a|v) y si ya está hecha */
function gruposDia() {
  const h = hoy(), m = mesDe(h), grupos = [], vto = f => f < h ? `Venció el ${fechaCorta(f)}` : '';
  const poner = (e, n, hora, items) => { if (items.length) grupos.push({e, n, hora, items}); };
  const hora = (D.avisos || AVISOS_INI).hora, [me, mn] = momento(hora);
  poner(me, mn, hora, D.fijos.map(f => {
    const p = pagoDe(f, m), fecha = fechaFijo(f, m);
    if (p ? p.fecha !== h : fecha > h || saltado(f, m)) return null;
    return {ob: objeto(f.nombre, '📌'), t: f.nombre + (p || fecha < h ? '' : ' vence hoy'), s: plata(p ? p.monto : f.monto), chip: p ? 'Pagado' : vto(fecha) || 'Pago fijo', col: p ? 'v' : fecha < h ? 'r' : 'f', hecho: !!p, fecha, v: `fijo|${f.id}`, del: `fijo|${f.id}|${m}`};
  }).filter(Boolean).sort((a, b) => a.hecho - b.hecho || a.fecha.localeCompare(b.fecha)));
  const cuotas = todasCuotas(), tarj = [];
  D.tarjetas.forEach(t => {
    [m, moverMes(m, 1)].forEach(mm => {
      const f = vencDe(t, mm), debe = f && diasHasta(f) <= DIAS_AVISO ? sumaPD(delResumen(mm, pagada).filter(q => q.c.tarjeta === t.id && !pagada(q))) : {p: 0, u: 0};
      if (hayPD(debe)) tarj.push({ob: '🛍️', t: `${t.nombre} ${f < h ? 'venció' : 'vence'} ${cuando(diasHasta(f))}`, s: textoPD(debe), chip: 'Tarjeta', col: f < h ? 'r' : 'l', fecha: f, v: `tarj|${t.id}|${mm}`, del: `resumen|${t.id}|${mm}`});
    });
    const hechas = cuotas.filter(q => q.c.tarjeta === t.id && (pagada(q) || {}).fecha === h);
    if (hechas.length) tarj.push({ob: '🛍️', t: t.nombre, s: textoPD(sumaPD(hechas)), chip: 'Pagado', col: 'v', hecho: true, fecha: '9', v: `vertarj|${hechas[0].mes}`});
  });
  poner('💳', 'TARJETAS', '', tarj.sort((a, b) => a.fecha.localeCompare(b.fecha)));
  poner('🗓️', 'SEMANAL', '', D.semanales.flatMap(w => fechasSem(w, sumarDias(h, 1)).map(f => {
    const pago = (w.pagos[f] || []).map(movPor).find(Boolean);
    if (pago && pago.fecha !== h) return null;
    return {ob: objeto(w.nombre, '🗓️'), t: `${w.nombre}${pago || f < h ? '' : ' es ' + cuando(diasHasta(f))}`, s: plata(w.monto), chip: pago ? 'Pagado' : vto(f) || 'Pago semanal', col: pago ? 'v' : f < h ? 'r' : 'a', hecho: !!pago, v: `sempagar|${w.id}|${f}`, del: `sem|${w.id}|${f}`};
  })).filter(Boolean));
  poner('🤝', 'TE DEBEN', '', porVencer().map(x => ({ob: '💸', t: x.quien, s: `${x.usd ? dolar(x.monto) : plata(x.monto)} · ${x.detalle}`, chip: `${x.fecha < h ? 'Venció' : 'Vence'} ${cuando(diasHasta(x.fecha))}`, col: x.fecha < h ? 'r' : 'v', v: `${x.accion}|${x.v}`, del: DEL[x.accion] ? `${DEL[x.accion]}|${x.v}` : ''})));
  const n = D.movimientos.filter(x => x.fecha === h && x.tipo === 'gasto').length, ya = D.cierre === h;
  poner('🌙', 'CIERRE DEL DÍA', HORA_CIERRE, [{ob: '📝', t: ya ? 'Gastos de hoy anotados' : '¿Anotaste los gastos de hoy?', s: n ? `Hoy anotaste ${n}` : ya ? 'Día sin gastos' : 'Toca para anotar', chip: ya ? 'Listo' : '1 minuto', col: ya ? 'v' : 'a', hecho: ya, cierre: true, v: 'cierre', w: 'anotar'}]);
  return grupos;
}
const pendientesDia = () => gruposDia().flatMap(g => g.items.map(x => ({...x, g}))).filter(x => !x.hecho);
const papelera = (v, t) => `<button class="pap" data-a="borra" data-v="${esc(v)}" aria-label="Borrar: ${esc(t)}">${ico('basura', 17)}</button>`;
const filaDia = x => `<div class="di"><button class="dt" data-a="diaves" data-v="${esc(x.w || x.v)}"><span class="ob">${x.ob}</span><span class="dx"><span class="tt${x.hecho ? ' dn' : ''}">${esc(x.t)}</span><span class="ds"><span>${esc(x.s)}</span><span class="dc ${x.col}">${esc(x.chip)}</span></span></span></button>${x.hecho || !x.del ? '' : papelera(x.del, x.t)}<button class="dk${x.hecho ? ' ok' : ''}" data-a="diaves" data-v="${esc(x.v)}" aria-label="${x.hecho ? 'Hecho' : 'Marcar'}: ${esc(x.t)}">${x.hecho ? ico('check', 16) : ''}</button></div>`;
const vidrio = (e, n, hora, dentro, ir = '') => `<section class="vid${ir ? ' ahora' : ''}"><${ir ? 'button data-a="dia" aria-label="Abrir Mi día"' : 'div'} class="vh"><span class="ve">${e}</span><b>${n}</b><span class="vt">${hora}</span></${ir ? 'button' : 'div'}><div class="vi">${dentro}</div></section>`;

// en Inicio va una sola cosa: la que toca ahora. A la noche, primero el cierre del día
function tarjetaAhora() {
  const l = pendientesDia(), noche = new Date().getHours() >= 20;
  const x = (noche && l.find(x => x.cierre)) || l.find(x => !x.cierre);
  return x ? vidrio(x.g.e, x.g.n, x.g.hora, filaDia(x), 'dia') : `<button class="aldia" data-a="dia">🌸 Hoy estás al día</button>`;
}
function vDia() {
  const g = gruposDia(), todo = g.flatMap(x => x.items), falta = todo.filter(x => !x.hecho).length, mes = pendientesInicio(), h = hoy();
  const dia = mayus(new Date(h + 'T12:00').toLocaleDateString('es-AR', {weekday: 'long'}));
  return `<div><button class="volver" data-a="tab" data-v="inicio">${ico('izq', 18)}Inicio</button><h1 class="dh">Mi día${D.nombre ? `, <span>${esc(D.nombre)}</span>` : ''}</h1><div class="dsub">${dia} ${+h.slice(8)} · ${falta ? `te ${falta === 1 ? 'queda' : 'quedan'} ${falta} de ${todo.length}` : 'todo listo 🌸'}</div></div>
  ${g.map(x => vidrio(x.e, x.n, x.hora, x.items.map(filaDia).join(''))).join('')}
  ${mes.length ? vidrio('📌', 'ESTE MES', '', mes.map(x => `<button class="di" data-a="${x.k}" data-v="${esc(x.v)}"><span class="oi" style="${tinte('#d81b72')}">${ico(x.e, 18)}</span><span class="dx"><span class="tt">${esc(x.t)}</span><span class="ds"><span>${esc(x.s)}</span></span></span><b class="dn2">${x.n}</b>${flecha()}</button>`).join('')) : ''}`;
}
function diaToque(v) {
  const [a, ...r] = v.split('|'), resto = r.join('|');
  if (a === 'fijo') { ui.mes = mesDe(hoy()); return pagar(resto); }
  if (a === 'tarj') { ui.mesT = r[1]; return pagarResumen(r[0]); }
  if (a === 'vertarj') return globales.vertarjetas(resto);
  if (a === 'anotar') return anotar('gasto');
  if (a === 'cierre') { D.cierre = D.cierre === hoy() ? '' : hoy(); olvidarDeshacer(); guardar(true); pintar(); return D.cierre ? aviso('Día cerrado 🌙') : undefined; }
  if (globales[a]) globales[a](resto);
}

function resumen() {
  const {cats, pct} = datosCat();
  const antes = Object.fromEntries(porCategoria(delMes(moverMes(ui.mes, -1)), ui.tipo));
  abrir(ui.tipo === 'gasto' ? 'En qué se va' : 'De dónde entra', `<div class="m">${nombreMes(ui.mes)}${ui.mon ? ' · ' + esc(mon(ui.mon).nombre) : ''}</div>
  <div class="seg"><button class="${ui.tipo === 'gasto' ? 'sel' : ''}" data-a="tipores" data-v="gasto">Gastos</button><button class="${ui.tipo === 'ingreso' ? 'sel' : ''}" data-a="tipores" data-v="ingreso">Ingresos</button></div>
  <div class="g caja col">${cats.length ? cats.map(([id, v], i) => {
    const c = cat(id), dif = v - (antes[id] || 0), {l: lim, uso} = limiteDe(c, v);
    return `<button class="fila" data-a="detalle" data-v="${esc(id)}">${emo(c)}<span class="txt"><span>${esc(c.nombre)} <b>${pct[i]}%</b></span>
    <span class="m">${antes[id] ? (dif === 0 ? 'Igual que el mes anterior' : `${dif > 0 ? '▲' : '▼'} ${vista(Math.abs(dif))} vs mes anterior`) : 'Sin datos el mes anterior'}</span>
    ${lim ? barra(uso, uso >= 100 ? '#e02d3c' : uso >= 80 ? '#e8a23b' : fuerte(c.color)) + `<span class="m ${uso >= 80 ? 'alerta' : ''}">${uso > 100 ? 'Te pasaste del límite por ' + vista(v - lim) : `${uso >= 80 ? 'Cerca del límite: ' : 'Límite: '}quedan ${vista(lim - v)}`}</span>` : ''}</span><span class="num">${vista(v)}</span></button>`;
  }).join('') : '<div class="m">Sin movimientos en este mes</div>'}</div>`, {tipores: b => { ui.tipo = b.dataset.v; pintar(); resumen(); }});
}

function filaMov(x, conFecha = true) {
  const t = x.tipo === 'transfer', f = conFecha ? fechaCorta(x.fecha) + ' · ' : '';
  if (x.tipo === 'ahorro') return `<button class="fila" data-a="editar" data-v="${esc(x.id)}">${emo(AHORRO)}<span class="txt"><span>Compré ${dolar(x.usd)}</span><span class="m">${f}${esc(mon(x.mon).nombre)} · a ${pesos(x.cotiz)}</span></span><b class="num">−${plata(x.monto)}</b></button>`;
  const c = t ? {emo: '⇄', ico: 'pasar', color: '#2f8fc0', nombre: `${mon(x.mon).nombre} → ${mon(x.destino).nombre}`} : cat(x.cat);
  const sub = [t ? '' : esc(mon(x.mon).nombre), x.nota ? esc(x.nota) : '', x.caja ? 'parte de otra persona' : x.ajeno ? 'de otros, no cuenta' : ''].filter(Boolean).join(' · ');
  return `<button class="fila" data-a="editar" data-v="${esc(x.id)}">${emo(c)}<span class="txt"><span>${esc(c.nombre)}</span><span class="m">${conFecha ? fechaCorta(x.fecha) + (sub ? ' · ' : '') : ''}${sub}</span></span><b class="num ${t ? 'gris' : x.tipo === 'ingreso' ? 'verde' : ''}">${t ? '' : x.tipo === 'ingreso' ? '+' : '−'}${enMoneda(x.monto, x.mon)}${t && x.recibe ? ' → ' + enMoneda(x.recibe, x.destino) : ''}</b></button>`;
}
const ordenados = l => l.slice().sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
const vacio = (img, t) => `<div class="vacio"><img src="img/${img}.png" alt=""><p>${t}</p></div>`;
const diaTitulo = f => { const n = diasHasta(f), d = `${diaDe(f)} ${+f.slice(8)}`; return n === 0 ? 'Hoy · ' + d : n === -1 ? 'Ayer · ' + d : d[0].toUpperCase() + d.slice(1); };

function vMovs() {
  const l = ordenados(delMes(ui.mes, ui.mon, true)), propios = delMes(ui.mes);
  const dias = [...new Set(l.map(x => x.fecha))];
  return `${titulo('Historial')}${barraMes()}
  <div class="chips"><button class="chip ${ui.mon ? '' : 'sel'}" data-a="filtro" data-v="${esc(ui.mon)}">Todos</button>${D.monederos.map(w => `<button class="chip ${ui.mon === w.id ? 'sel' : ''}" data-a="filtro" data-v="${esc(w.id)}">${esc(w.nombre)}</button>`).join('')}</div>
  <div class="dos totales"><div><span class="m">Entró</span><b class="verde">${vista(totalTipo(propios, 'ingreso'))}</b></div><div><span class="m">Gastaste</span><b>${vista(totalTipo(propios, 'gasto') + totalTipo(propios, 'ahorro'))}</b></div></div>
  ${l.length ? dias.map(f => `<div class="dia">${diaTitulo(f)}</div><div class="g caja col">${l.filter(x => x.fecha === f).map(x => `<div class="filap">${filaMov(x, false)}${papelera('mov|' + x.id, x.nota || cat(x.cat).nombre)}</div>`).join('')}</div>`).join('') + '<div class="m nota">Toca un movimiento para corregirlo</div>' : vacio('corazon', 'No hay movimientos en este mes')}`;
}

const COLORES_M = ['#2f8fc0', '#e8743b', '#1f9d63', '#d81b72', '#c08a14', '#0f8b8d', '#7a5bd6'];
const icoMeta = n => { const s = n.toLowerCase(); return /viaj|vacac|brasil|playa|avi[oó]n|pasaje/.test(s) ? 'avion' : /emergen|salud|m[eé]dic|imprevist/.test(s) ? 'corazon' : /casa|depto|departamento|hogar|alquiler|mudanza/.test(s) ? 'casa' : /auto|moto|coche|bici/.test(s) ? 'auto' : /regalo|cumple|navidad/.test(s) ? 'regalo' : /curso|estudi|libro|facu|capacita/.test(s) ? 'libro' : /celu|tel[eé]fono|compu|notebook|tablet/.test(s) ? 'telefono' : /gym|gimnasio|pesa|entren/.test(s) ? 'pesa' : 'meta'; };
function vMetas() {
  if (ui.sub === 'usd' && D.dolares) return vDolaresDetalle();
  return `${titulo('Mis metas', pildora('meta', 'Meta'))}
  ${vDolares()}
  ${D.metas.length ? D.metas.map((g, i) => {
    const col = COLORES_M[i % COLORES_M.length], a = ahorrado(g), p = Math.floor(a * 100 / g.objetivo), falta = g.objetivo - a;
    let plan = falta <= 0 ? 'Meta cumplida' : `Faltan ${plata(falta)}`;
    if (falta > 0 && g.fecha) plan += g.fecha < hoy() ? ' · la fecha ya pasó' : ` · aparta ${plata(Math.ceil(falta / mesesHasta(g.fecha)))} por mes hasta ${nombreMes(mesDe(g.fecha)).toLowerCase()}`;
    return `<div class="caja col meta" style="background:${col}0f;border-color:${col}33"><button class="r cabm" data-a="meta" data-v="${esc(g.id)}"><span class="mic" style="color:${col};background:${col}1f">${ico(icoMeta(g.nombre), 20)}</span><span class="txt"><b>${esc(g.nombre)}</b><span class="m">${plata(a)} de ${plata(g.objetivo)} · editar</span></span><b class="pc" style="color:${col}">${p}%</b></button>${barra(p, col)}<div class="m">${plan}</div>
    <div class="dos"><button class="btn mini" style="background:${col};color:#fff" data-a="aporte" data-v="${esc(g.id)}">Apartar</button><button class="btn mini" style="border:1.5px solid ${col}66;color:${col}" data-a="retiro" data-v="${esc(g.id)}">Retirar</button></div></div>`;
  }).join('') : D.dolares ? '' : vacio('cerdito', 'Crea tu primera meta y mira cómo crece tu ahorro')}
  ${D.metas.length ? '<div class="m nota">Apartar no saca la plata del monedero, la marca como reservada</div>' : ''}`;
}

function vPagos() {
  const m = ui.mes, fs = D.fijos.filter(f => !saltado(f, m)).sort((a, b) => a.dia - b.dia);
  const falta = suma(fs.filter(f => !pagoDe(f, m))), pagados = fs.filter(f => pagoDe(f, m)).length;
  const pend = tipo => D.deudas.filter(d => d.tipo === tipo && d.monto > suma(d.pagos));
  const totD = tipo => suma(pend(tipo), d => d.monto - suma(d.pagos));
  const deudas = tipo => {
    const l = pend(tipo);
    return `<div class="r sec" id="${tipo}"><h2>${tipo === 'medeben' ? 'Me deben' : 'Debo'}</h2><b class="${tipo === 'medeben' ? 'verde' : 'fuc'}">${plata(totD(tipo))}</b></div>
    ${l.length ? `<div class="g caja col">${l.map(d => { const venc = d.fecha && d.fecha < hoy(); return `<div class="fila">${avatar(d.nombre)}<button class="txt" data-a="deuda" data-v="${esc(d.id)}"><span>${esc(d.nombre)}</span><span class="m ${venc ? 'rojo' : ''}">${plata(d.monto - suma(d.pagos))}${d.pagos.length ? ' de ' + plata(d.monto) : ''}${d.fecha ? (venc ? ' · venció el ' : ' · vence ') + fechaCorta(d.fecha) : ''}</span></button><button class="g mini" data-a="saldar" data-v="${esc(d.id)}">${tipo === 'medeben' ? 'Cobrar' : 'Pagar'}</button></div>`; }).join('')}</div>` : ''}
    <button class="g btn mini" data-a="nuevadeuda" data-v="${tipo}">+ Agregar</button>`;
  };
  return `${titulo('Pagos', pildora('fijo', 'Pago'))}${barraMes()}
  <section class="hero"><div class="m">Falta pagar</div><div class="enorme">${plata(falta)}</div>${fs.length ? `<div class="m">${pagados} de ${fs.length} pagados</div>${barra(pagados * 100 / fs.length, '#1f9d63')}` : ''}</section>
  <div class="dos"><button class="tile tv" data-a="ira" data-v="medeben"><span class="m">Me deben</span><b>${plata(totD('medeben'))}</b></button><button class="tile tf" data-a="ira" data-v="debo"><span class="m">Debo</span><b>${plata(totD('debo'))}</b></button></div>
  <h2>Pagos fijos</h2>
  ${fs.length ? `<div class="g caja col">${fs.map(f => {
    const p = pagoDe(f, m), fecha = `${m}-${pad(Math.min(f.dia, new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()))}`, venc = !p && fecha < hoy();
    return `<div class="fila ${p ? 'hecho' : ''}"><button class="check ${p ? 'ok' : venc ? 'venc' : ''}" data-a="pagar" data-v="${esc(f.id)}" aria-label="${p ? 'Ver el pago' : 'Marcar como pagado'}">${p ? ico('check', 17) : ''}</button><button class="txt" data-a="fijo" data-v="${esc(f.id)}"><span>${esc(f.nombre)}</span><span class="m ${venc ? 'rojo' : ''}">${p ? 'Pagado el ' + fechaCorta(p.fecha) : (venc ? 'Venció el ' : 'Vence el ') + fechaCorta(fecha)}</span></button><b class="num">${plata(p ? p.monto : f.monto)}</b></div>`;
  }).join('')}</div>` : '<div class="g caja m">Agrega alquiler, servicios o cuotas con el botón + Pago y márcalos cada mes</div>'}
  ${vSemanales(m)}
  ${deudas('medeben')}${deudas('debo')}`;
}

function vAjustes() {
  const fila = (accion, v, ic, t, s, color = '#7d7479') => `<button class="fila" data-a="${accion}" data-v="${esc(v)}"><span class="emo" style="${tinte(color)}">${ico(ic, 19)}</span><span class="txt"><span>${t}</span>${s ? `<span class="m">${s}</span>` : ''}</span>${flecha()}</button>`;
  const cats = t => D.categorias.filter(c => c.tipo === t);
  const lista = t => cats(t).map(c => `<button class="fila" data-a="categoria" data-v="${esc(c.id)}">${emo(c)}<span class="txt"><span>${esc(c.nombre)}</span>${c.limite ? `<span class="m">Límite ${plata(c.limite)} por mes</span>` : ''}</span>${flecha()}</button>`).join('');
  const volver = t => `<button class="volver" data-a="sub" data-v="">${ico('izq', 18)}Ajustes</button>${titulo(t)}`;
  const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  if (ui.sub === 'monederos') return `${volver('Monederos')}<div class="g caja col">${D.monederos.map(w => fila('monedero', w.id, 'cartera', esc(w.nombre), `${w.moneda === 'USD' ? 'En dólares · s' : 'S'}aldo inicial ${enMoneda(w.inicial, w.id)}${apartado(w.id) ? ' · apartado para metas ' + plata(apartado(w.id)) : ''}`, '#1f9d63')).join('')}</div><button class="g btn mini" data-a="monedero">+ Agregar monedero</button>`;
  if (ui.sub === 'tarjetas') return `${volver('Tarjetas')}${D.tarjetas.length ? `<div class="g caja col">${D.tarjetas.map(t => fila('tarjeta', t.id, 'tarjeta', esc(t.nombre), '', fuerte(t.color))).join('')}</div>` : ''}<button class="g btn mini" data-a="tarjeta">+ Agregar tarjeta</button>`;
  if (ui.sub === 'gastos') return `${volver('Categorías de gastos')}<div class="g caja col">${lista('gasto')}</div><button class="g btn mini" data-a="nuevacat" data-v="gasto">+ Crear categoría de gasto</button>`;
  if (ui.sub === 'ingresos') return `${volver('Categorías de ingresos')}<div class="g caja col">${lista('ingreso')}</div><button class="g btn mini" data-a="nuevacat" data-v="ingreso">+ Crear categoría de ingreso</button>`;
  return `${titulo('Ajustes')}
  <button class="g caja fila guiafila" data-a="guia"><span class="emo" style="${tinte('#d81b72')}">${ico('libro', 19)}</span><span class="txt"><span><b>Cómo usar Russ Wallet</b></span><span class="m">Una guía corta de cada pantalla</span></span>${flecha()}</button>
  <button class="g caja perfil" data-a="nombre">${avatar(D.nombre)}<span class="txt"><b>${esc(D.nombre)}</b><span class="m">Tu nombre · tocar para cambiarlo</span></span>${flecha()}</button>
  ${cajaAvisos()}
  <h2 class="grupo">Mi plata</h2><div class="g caja col">${fila('sub', 'monederos', 'cartera', 'Monederos', cuantos(D.monederos.length, 'monedero', 'monederos'), '#1f9d63')}${fila('sub', 'tarjetas', 'tarjeta', 'Tarjetas', cuantos(D.tarjetas.length, 'tarjeta', 'tarjetas'), '#2f8fc0')}${fila('sub', 'gastos', 'etiqueta', 'Categorías de gastos', cuantos(cats('gasto').length, 'categoría', 'categorías'), '#d81b72')}${fila('sub', 'ingresos', 'moneda', 'Categorías de ingresos', cuantos(cats('ingreso').length, 'categoría', 'categorías'), '#c08a14')}</div>
  <h2 class="grupo" id="copia">Copia de seguridad</h2><div class="g caja col">${fila('exportar', '', 'descarga', 'Guardar una copia', D.respaldo ? 'Última copia: ' + fechaCorta(D.respaldo) : 'Todavía no hiciste ninguna')}${fila('importar', '', 'subir', 'Restaurar una copia', '')}</div>
  <div class="m nota">Tus datos viven solo en este celular. Guarda una copia cada tanto en Drive o envíatela.</div>
  ${PRUEBA ? `<h2 class="grupo">Copia de prueba</h2><div class="g caja col">${fila('verbien', '', 'casa', 'Ver la bienvenida nueva', 'Si la terminas, reemplaza los datos de ejemplo')}${fila('demo', '', 'pasar', 'Volver a los datos de ejemplo', 'Borra lo que anotaste en esta prueba')}</div>` : ''}`;
}

function pintar() {
  const v = {inicio: vInicio, dia: vDia, auto: vAuto, movs: vMovs, tarjetas: vTarjetas, metas: vMetas, pagos: vPagos, ajustes: vAjustes}[ui.tab];
  const caja = $('#vista'), arriba = caja.dataset.tab === ui.tab ? caja.scrollTop : 0;
  caja.innerHTML = (PRUEBA ? '<div class="prueba">Copia de prueba con datos de ejemplo · tu app de siempre no cambia</div>' : '') + v(); caja.dataset.tab = ui.tab; caja.classList.toggle('midia', ui.tab === 'dia'); caja.scrollTop = arriba;
  $('#acc').innerHTML = (ui.tab === 'inicio' || ui.tab === 'movs' ? `<button class="menos" data-a="nuevo" data-v="gasto" aria-label="Anotar gasto">${ico('menos', 32)}</button>${D.monederos.length > 1 ? `<button class="pasar" data-a="nuevo" data-v="transfer" aria-label="Pasar entre monederos">${ico('pasar', 19)}<span>Pasar</span></button>` : ''}<button class="mas" data-a="nuevo" data-v="ingreso" aria-label="Anotar ingreso">${ico('mas', 32)}</button>` : '');
  $('#nav').innerHTML = [['inicio', 'casa', 'Inicio'], ['movs', 'lista', 'Historial'], ['tarjetas', 'tarjeta', 'Tarjetas'], ['metas', 'cerdito', 'Metas'], ['pagos', 'calendario', 'Pagos'], ['ajustes', 'ajustes', 'Ajustes']].map(([k, i, n]) => `<button class="${ui.tab === k || ((ui.tab === 'auto' || ui.tab === 'dia') && k === 'inicio') ? 'sel' : ''}" data-a="tab" data-v="${k}">${ico(i, 22)}<span>${n}</span></button>`).join('');
}

/* ---------- auto: dinero que se administra, no cuenta en los números propios ---------- */
const AUTO_TIPOS = {entra: ['🟢', 'transfirió'], cuota: ['🔴', 'Cuota del auto'], gas: ['🔴', 'Préstamo del gas']};
const autoSaldo = () => D.auto.movs.reduce((t, x) => t + (x.tipo === 'entra' ? x.monto : -x.monto), 0);
// lo recibido de lunes a domingo de la semana actual
function autoSemana() {
  const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  const lunes = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; d.setDate(d.getDate() + 6);
  const domingo = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // el alquiler semanal es solo de la primera persona
  return suma(D.auto.movs.filter(x => x.tipo === 'entra' && x.de !== 'otra' && x.fecha >= lunes && x.fecha <= domingo));
}
const autoQuien = de => de === 'otra' ? D.auto.otra : D.auto.persona;
const autoNombre = x => x.tipo === 'entra' ? `${autoQuien(x.de)} transfirió` : AUTO_TIPOS[x.tipo][1];

function vAuto() {
  const a = D.auto, n = autoSaldo(), sem = autoSemana();
  if (!a.persona) return `<h1>🚗 Auto</h1><div class="g caja">Aquí llevas el dinero que administras. No cuenta en tu saldo, ingresos, gastos ni gráfico.</div><button class="btn prin" data-a="autoconf">Empezar</button>`;
  const falta = a.semanal - sem;
  return `<h1>🚗 Auto</h1>
  <div class="g caja"><div class="m">${n < 0 ? 'Pagaste de más' : 'Guardado para pagar'}</div><div class="grande">${plata(Math.abs(n))}</div><div class="m">Dinero que administras · no cuenta en tus números</div></div>
  <div class="g caja">${!sem ? '<span class="alerta">⚠️ Esta semana todavía no anotaste transferencia</span>' : `Esta semana ${a.otra ? esc(a.persona) + ' puso' : 'entró'} <b>${plata(sem)}</b>${a.semanal ? falta > 0 ? ` · faltan <b class="alerta">${plata(falta)}</b>` : ' · <span class="verde">completo ✓</span>' : ''}`}</div>
  <button class="btn prin autoentra" data-a="automov" data-v="entra">+ ${esc(a.persona)} transfirió</button>
  ${a.otra ? `<button class="btn prin autoentra" data-a="autootra">+ ${esc(a.otra)} transfirió</button>` : ''}
  <div class="dos"><button class="g btn" data-a="automov" data-v="cuota">Pagar cuota</button>${creditoAuto() ? '<button class="g btn" data-a="vercredito">Ver préstamo gas</button>' : '<button class="g btn" data-a="automov" data-v="gas">Pagar gas</button>'}</div>
  ${a.movs.length ? `<h2>Movimientos</h2><div class="g caja col">${ordenados(a.movs).map(x => `<button class="fila" data-a="autoeditar" data-v="${esc(x.id)}"><span style="font-size:20px">${AUTO_TIPOS[x.tipo][0]}</span><span class="txt"><span>${esc(autoNombre(x))}</span><span class="m">${fechaCorta(x.fecha)}${x.nota ? ' · ' + esc(x.nota) : ''}</span></span><b class="num ${x.tipo === 'entra' ? 'verde' : 'rosa'}">${x.tipo === 'entra' ? '+' : '−'}${plata(x.monto)}</b></button>`).join('')}</div>` : ''}
  <button class="g btn mini" data-a="autoconf">✏️ Nombre y montos habituales</button>`;
}

function autoMov(tipo, id, de) {
  const a = D.auto, previo = a.movs.find(x => x.id === id);
  const sugerido = tipo !== 'entra' ? a[tipo] : de === 'otra' ? 0 : Math.max(0, a.semanal - autoSemana());
  const x = previo || {tipo, monto: sugerido, fecha: hoy(), nota: '', de};
  const otra = x.de === 'otra';
  // parte de la transferencia que cubre el crédito de ese mes
  const cr = x.tipo !== 'entra' ? null : (previo && previo.cred && credito(previo.cred)) || creditoAuto();
  const gk = cr ? (previo && previo.gk) || cuotaActual(cr) : 0, p = cr && slotDe(cr, x);
  // lo de la otra persona se deja vacío: cubre lo que falte de su parte
  const sugGas = !p ? 0 : previo ? previo.gas || 0 : otra ? '' : Math.max(0, Math.min(p.semanal || p.monto, p.monto - recibido(cr, gk, p), x.monto || Infinity));
  const quienes = previo && x.tipo === 'entra' && a.otra ? `<label>Quién transfirió<select name="de">${opciones([{id: 'persona', nombre: a.persona}, {id: 'otra', nombre: a.otra}], otra ? 'otra' : 'persona')}</select></label>` : '';
  formulario(esc(autoNombre(x)), quienes + dinero('Monto', 'monto', x.monto) + (p ? campo(`De esto, para ${esc(cr.nombre)} (cuota ${gk}; faltan ${plata(Math.max(0, p.monto - recibido(cr, gk, p)))}${otra && !previo ? '; vacío = lo que falte' : ''})`, 'gas', sugGas, 'inputmode="numeric"') : '') + campo('Fecha', 'fecha', x.fecha, 'type="date" required') + campo('Nota (opcional)', 'nota', x.nota, 'maxlength="60"'),
    v => {
      if (!num(v.monto) || !v.fecha) return aviso('Completa el monto y la fecha');
      const d = {monto: num(v.monto), fecha: v.fecha, nota: v.nota.trim()};
      if (x.tipo === 'entra') d.de = (v.de || x.de) === 'otra' ? 'otra' : '';
      if (p) {
        const auto = v.gas === '' && d.de === 'otra' && !previo;
        const gas = auto ? Math.max(0, Math.min(d.monto, p.monto - recibido(cr, gk, p))) : num(v.gas);
        if (gas > d.monto) return aviso('La parte del préstamo supera el monto');
        Object.assign(d, {gas, gk, cred: cr.id});
      }
      if (previo) Object.assign(previo, d); else a.movs.push({id: uid(), creado: Date.now(), tipo: x.tipo, ...d});
      listo('Guardado');
    },
    previo ? () => { a.movs = a.movs.filter(m => m.id !== id); if (previo.pagoK && credito(previo.cred)) delete credito(previo.cred).pagos[previo.pagoK]; listo('Borrado'); } : null);
}
function autoConf() {
  const a = D.auto;
  formulario('Datos del auto', campo('¿Quién te paga el alquiler?', 'persona', a.persona, 'required maxlength="20"') + campo('Otra persona que te transfiere (opcional)', 'otra', a.otra || '', 'maxlength="20"') +
    dinero('Cuánto debe entrar por semana (opcional)', 'semanal', a.semanal) + dinero('Pago habitual de la cuota (opcional)', 'cuota', a.cuota) + dinero('Pago habitual del gas (opcional)', 'gas', a.gas),
    v => {
      const otra = v.otra.trim();
      if (!v.persona.trim()) return aviso('Escribe un nombre');
      if (otra === v.persona.trim()) return aviso('Escribe dos nombres distintos');
      if (!otra && a.movs.some(m => m.de === 'otra')) return aviso('Hay transferencias de esa persona. Cámbialas antes de quitarla');
      Object.assign(a, {otra, persona: v.persona.trim(), semanal: num(v.semanal), cuota: num(v.cuota), gas: num(v.gas)}); listo('Guardado');
    });
}

/* ---------- vencimientos y avisos de quien te debe ---------- */
const DIAS_AVISO = 3;
// fecha exacta cargada para ese resumen o, si no hay, el último día de vencimiento usado
function vencDe(t, mes) {
  if (t.fechas && t.fechas[mes]) return t.fechas[mes];
  if (!t.dia) return '';
  const [y, m] = mes.split('-').map(Number);
  return `${mes}-${pad(Math.min(t.dia, new Date(y, m, 0).getDate()))}`;
}
const diasHasta = f => Math.round((new Date(f + 'T12:00') - new Date(hoy() + 'T12:00')) / 86400000);
const cuando = n => n === 0 ? 'hoy' : n === 1 ? 'mañana' : n > 1 ? `en ${n} días` : n === -1 ? 'ayer' : `hace ${-n} días`;
// todo lo que te deben, con su fecha; los semanales hasta la fecha indicada
function teDeben(hastaSem) {
  const deTarjeta = todasCuotas().filter(q => q.per && !cobrada(q)).map(q => ({quien: q.per, detalle: q.c.desc, monto: q.monto, usd: esUsdC(q.c), fecha: vencDe(tarjeta(q.c.tarjeta), q.mes), origen: tarjeta(q.c.tarjeta).nombre, accion: 'cobrarcuota', v: `${q.c.id}|${q.k}`}));
  const sueltas = D.deudas.filter(d => d.tipo === 'medeben' && d.monto > suma(d.pagos)).map(d => ({quien: d.nombre, detalle: 'Anotado en Me deben', monto: d.monto - suma(d.pagos), fecha: d.fecha, origen: 'Deuda', accion: 'saldar', v: d.id}));
  const deSemana = D.semanales.filter(w => w.persona).flatMap(w => fechasSem(w, hastaSem).filter(f => !semCobrado(w, f) && conQuien(w, f)).map(f => ({quien: w.persona, detalle: 'Su parte', monto: w.parte, fecha: f, origen: w.nombre, accion: 'semcobrar', v: `${w.id}|${f}`})));
  const deCredito = D.creditos.filter(c => cuotaActual(c)).flatMap(c => { const k = cuotaActual(c); return c.aportes.map((p, i) => ({quien: p.persona, detalle: `Cuota ${k} de ${c.total}`, monto: p.monto - recibido(c, k, p), fecha: vencCred(c, k), origen: c.nombre, accion: 'credaporte', v: `${c.id}|${i}`})).filter(x => x.monto > 0); });
  return [...deTarjeta, ...sueltas, ...deSemana, ...deCredito];
}
const porVencer = () => teDeben(sumarDias(hoy(), DIAS_AVISO)).filter(x => x.fecha && diasHasta(x.fecha) <= DIAS_AVISO).sort((a, b) => a.fecha.localeCompare(b.fecha));

function burbuja() {
  const n = pendientesDia().length;
  return `<button class="burbuja" data-a="dia" aria-label="Mi día${n ? ', ' + n + ' por hacer' : ''}">${ico('reloj', 22)}${n ? `<b>${n}</b>` : ''}</button>`;
}
function verPorVencer() {
  const l = porVencer(), grupos = [...new Set(l.map(x => x.origen + '|' + x.fecha))];
  abrir('Te deben', grupos.map(g => {
    const items = l.filter(x => x.origen + '|' + x.fecha === g), {origen, fecha} = items[0], n = diasHasta(fecha);
    return `<div class="g caja col porvencer"><div class="rojo">${esc(origen)} ${n < 0 ? 'venció' : 'vence'} el ${fechaCorta(fecha)} · ${cuando(n)}</div>${items.map(x => `<div class="fila"><span class="txt"><span><b>${esc(x.quien)}</b></span><span class="m">${esc(x.detalle)}</span></span><b class="num">${x.usd ? dolar(x.monto) : plata(x.monto)}</b><button class="g mini" data-a="${x.accion}" data-v="${esc(x.v)}">Cobrar</button></div>`).join('')}</div>`;
  }).join('') + `<div class="g caja r"><span>Falta que te paguen</span><b>${textoPD({p: suma(l.filter(x => !x.usd)), u: centavos(suma(l.filter(x => x.usd)))})}</b></div><button class="btn prin" data-a="cerrar">Entendido</button>`);
}
function botonVence(t, mes) {
  const f = vencDe(t, mes);
  return `<button class="m venc" data-a="vence" data-v="${esc(t.id)}">${f ? `Vence el ${fechaCorta(f)}${t.fechas && t.fechas[mes] ? '' : ' (estimado)'}` : 'Poner fecha de vencimiento'} ${ico('lapiz', 12)}</button>`;
}
function editarVence(id) {
  const t = D.tarjetas.find(t => t.id === id), m = ui.mesT;
  formulario(`Vencimiento ${esc(t.nombre)}`, campo(`Resumen de ${nombreMes(m).toLowerCase()} vence el`, 'fecha', vencDe(t, m), 'type="date" required') + '<div class="m">Si alguien te debe en esta tarjeta, te aviso 3 días antes</div>',
    v => { if (!v.fecha) return aviso('Elige la fecha'); t.fechas = {...t.fechas, [m]: v.fecha}; t.dia = +v.fecha.slice(8); listo('Vencimiento guardado'); },
    vencDe(t, m) ? () => { if (t.fechas) delete t.fechas[m]; t.dia = 0; listo('Vencimiento quitado'); } : null);
}

/* ---------- pagos semanales compartidos ---------- */
const sumarDias = (f, n) => { const d = new Date(f + 'T12:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const diaDe = f => DIAS[new Date(f + 'T12:00').getDay()];
// fechas de pago desde la primera hasta la fecha indicada
function fechasSem(w, hasta) { const l = []; for (let f = w.desde; f <= hasta; f = sumarDias(f, 7)) if (!(w.saltos || {})[f]) l.push(f); return l; }
// quién comparte ese pago: nadie si ella eligió no cobrar esa fecha
const conQuien = (w, f) => (w.sinCobro || {})[f] ? '' : w.persona;
const finDeMes = m => sumarDias(moverMes(m, 1) + '-01', -1);
const movPor = id => D.movimientos.find(x => x.id === id);
const semPagado = (w, f) => (w.pagos[f] || []).some(movPor);
const semCobrado = (w, f) => movPor(w.cobros[f]);
const semPendientes = () => D.semanales.flatMap(w => fechasSem(w, sumarDias(hoy(), DIAS_AVISO)).filter(f => !semPagado(w, f)).map(f => ({monto: w.monto, w, f})));

function vSemanales(m) {
  const filas = D.semanales.map(w => `<div class="g caja col"><button class="r" data-a="semanal" data-v="${esc(w.id)}"><span><b>${esc(w.nombre)}</b> <span class="m">cada ${diaDe(w.desde)} · ${plata(w.monto)}${w.persona ? ' · con ' + esc(w.persona) : ''}</span></span>${flecha()}</button>
    ${fechasSem(w, m === mesDe(hoy()) && sumarDias(hoy(), 7) > finDeMes(m) ? sumarDias(hoy(), 7) : finDeMes(m)).filter(f => mesDe(f) === m || (m === mesDe(hoy()) && f > finDeMes(m))).map(f => { const p = semPagado(w, f), c = semCobrado(w, f); return `<div class="fila"><span class="txt"><span>${fechaCorta(f)}</span>${w.persona ? `<span class="m">${conQuien(w, f) ? `Tuyo ${plata(w.monto - w.parte)} · ${esc(w.persona)} ${plata(w.parte)}` : `Todo tuyo ${plata(w.monto)}`}</span>` : ''}</span><button class="g mini ${p ? 'listo' : ''}" data-a="sempagar" data-v="${esc(w.id)}|${f}">${p ? 'Pagado' : 'Pagar'}</button>${conQuien(w, f) ? `<button class="g mini ${c ? 'listo' : ''}" data-a="semcobrar" data-v="${esc(w.id)}|${f}">${c ? '✓ ' + esc(w.persona) : 'Cobrar'}</button>` : ''}</div>`; }).join('') || '<div class="m">No hay pagos este mes</div>'}</div>`).join('');
  return `<h2>Pagos semanales</h2>${filas}<button class="g btn mini" data-a="semanal">+ Agregar pago semanal</button>`;
}
function editarSemanal(id) {
  const w = D.semanales.find(w => w.id === id), x = w || {nombre: '', monto: 0, desde: hoy(), persona: '', parte: 0, cat: ''};
  const cats = D.categorias.filter(c => c.tipo === 'gasto');
  formulario(w ? 'Editar pago semanal' : 'Pago semanal', campo('A quién o qué pagas', 'nombre', x.nombre, 'required maxlength="30"') + dinero('Monto total por semana', 'monto', x.monto) +
    campo('Primer día de pago (se repite cada 7 días)', 'desde', x.desde, 'type="date" required') + campo('¿Lo compartes? Escribe con quién (opcional)', 'persona', x.persona, 'maxlength="20"') +
    dinero('Cuánto pone esa persona (vacío = la mitad)', 'parte', x.parte) + `<label>Categoría de tu parte<select name="cat">${opciones(cats, x.cat || (cats.find(c => c.id === 'hogar') || cats.find(c => c.id === 'servicios') || cats[0]).id)}</select></label>`,
    v => {
      const monto = num(v.monto), persona = v.persona.trim(), parte = persona ? num(v.parte) || Math.floor(monto / 2) : 0;
      if (!v.nombre.trim() || !monto || !v.desde) return aviso('Completa nombre, monto y fecha');
      if (parte > monto) return aviso('La parte de la otra persona supera el total');
      if (w && v.desde !== w.desde && (Object.keys(w.pagos).length || Object.keys(w.cobros).length)) return aviso('Ya hay pagos registrados, la fecha inicial no se puede cambiar');
      const d = {nombre: v.nombre.trim(), monto, desde: v.desde, persona, parte, cat: v.cat};
      if (w) Object.assign(w, d); else D.semanales.push({id: uid(), pagos: {}, cobros: {}, ...d});
      listo('Guardado');
    }, w ? () => { D.semanales = D.semanales.filter(k => k.id !== id); listo('Borrado. Lo ya pagado sigue en el historial'); } : null);
}
// hojas cortas: solo el monto que corresponde y, si hay más de uno, el monedero
const elegirMon = et => enPesos().length > 1 ? `<label>${et}<select name="mon">${opciones(enPesos(), ui.mon)}</select></label>` : `<input type="hidden" name="mon" value="${esc(enPesos()[0].id)}">`;
function sempagar(v) {
  const [id, f] = v.split('|'), w = D.semanales.find(w => w.id === id);
  if (semPagado(w, f)) return anotar('gasto', w.pagos[f].find(movPor));
  const parte = conQuien(w, f) ? w.parte : 0;
  formulario(`Pagar a ${esc(w.nombre)}`, `<div class="m">${fechaCorta(f)}${parte ? ` · también salen ${plata(parte)} de ${esc(w.persona)} hasta que te pague` : ''}</div>` +
    dinero(parte ? 'Tu parte' : 'Monto', 'monto', w.monto - parte) + elegirMon('Sale de'),
    d => {
      const propia = num(d.monto), fecha = hoy();
      if (!propia && !parte) return aviso('Escribe el monto');
      w.pagos[f] = [[propia, false], [parte, true]].filter(([n]) => n).map(([n, ajeno], i) => { const mid = uid(); D.movimientos.push({id: mid, ajeno, caja: ajeno, creado: Date.now() + i, tipo: 'gasto', monto: n, mon: d.mon, cat: w.cat, fecha, nota: `${w.nombre}${ajeno ? ' · parte de ' + w.persona : ''}`}); return mid; });
      listo('Pago registrado');
    }, `sem|${v}`, 'Pagar');
}
function semcobrar(v) {
  const [id, f] = v.split('|'), w = D.semanales.find(w => w.id === id);
  if (semCobrado(w, f)) return anotar('ingreso', w.cobros[f]);
  formulario(`Cobrar a ${esc(w.persona)}`, `<div class="m">${esc(w.nombre)} · ${fechaCorta(f)}</div>` + dinero('Su parte', 'monto', w.parte) + elegirMon('Entra en'),
    d => {
      if (!num(d.monto)) return aviso('Escribe el monto');
      const mid = uid(); D.movimientos.push({id: mid, ajeno: true, caja: true, creado: Date.now(), tipo: 'ingreso', monto: num(d.monto), mon: d.mon, cat: categoriaFija('cobrotarjeta', 'ingreso', 'Cobro a otros', '🤝', '#8ff0cf'), fecha: hoy(), nota: `${w.persona} · ${w.nombre}`});
      w.cobros[f] = mid; listo('Cobro registrado');
    }, `semcobro|${v}`, 'Cobrar');
}

/* ---------- créditos que cubren otras personas ---------- */
const credito = id => D.creditos.find(c => c.id === id);
const mesesEntre = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5, 7) - +a.slice(5, 7);
const vencCred = (c, k) => { const m = moverMes(c.primer, k - c.desde); return `${m}-${pad(Math.min(c.dia, +finDeMes(m).slice(8)))}`; };
// la cuota que se está juntando: la primera sin pagar
const cuotaActual = c => { for (let k = c.desde; k <= c.total; k++) if (!c.pagos[k]) return k; return 0; };
const slotDe = (c, x) => c.aportes.find(p => x.de === 'otra' ? !p.auto : p.auto);
const porAuto = (c, k, p) => D.auto ? suma(D.auto.movs.filter(x => x.cred === c.id && x.gk === k && x.tipo === 'entra' && (!p || slotDe(c, x) === p)), x => x.gas || 0) : 0;
const recibido = (c, k, p) => suma(c.recibos.filter(r => r.k === k && r.persona === p.persona)) + porAuto(c, k, p);
const creditoAuto = () => D.auto && D.creditos.find(c => cuotaActual(c) && c.aportes.some(p => p.auto));

function tarjetaCredito(c, k) {
  const pago = c.pagos[k], junto = suma(c.aportes, p => recibido(c, k, p));
  return `<div class="g caja col tarj"><button class="r" data-a="credito" data-v="${esc(c.id)}"><span class="tnom"><span class="emo" style="${tinte('#2f8fc0')}">${ico('banco', 18)}</span><b>${esc(c.nombre)}</b></span><span class="m">Cuota ${k} de ${c.total}</span></button>
  <div class="r"><span class="m">Vence el ${fechaCorta(vencCred(c, k))}</span><b>${plata(c.cuota)}</b></div>
  ${c.aportes.map((p, i) => { const r = recibido(c, k, p), falta = p.monto - r; return `<div class="fila"><span class="txt"><span>${esc(p.persona)}: ${plata(r)} de ${plata(p.monto)}</span><span class="m ${falta > 0 && !pago ? 'alerta' : 'verde'}">${falta > 0 ? 'faltan ' + plata(falta) : 'completo ✓'}${p.auto || (D.auto && D.auto.otra) ? ' · se suma desde Auto' : ''}</span></span>${!pago && falta > 0 && k === cuotaActual(c) ? `<button class="g mini" data-a="credaporte" data-v="${esc(c.id)}|${i}">+ Transfirió</button>` : ''}</div>`; }).join('')}
  ${c.recibos.filter(r => r.k === k).map(r => `<button class="m venc" data-a="credrecibo" data-v="${esc(c.id)}|${esc(r.id)}">${esc(r.persona)} · ${plata(r.monto)} el ${fechaCorta(r.fecha)} ✏️</button>`).join('')}
  ${pago ? `<button class="g mini listo" data-a="credpagar" data-v="${esc(c.id)}|${k}">✓ Cuota pagada el ${fechaCorta(pago.fecha)}</button>` : k === cuotaActual(c) ? `<button class="btn suave" data-a="credpagar" data-v="${esc(c.id)}|${k}">Marcar cuota pagada${junto < c.cuota ? ' (faltan ' + plata(c.cuota - junto) + ')' : ''}</button>` : ''}</div>`;
}
function vCreditos(m) {
  return D.creditos.map(c => { const k = c.desde + mesesEntre(c.primer, m); return k >= c.desde && k <= c.total ? tarjetaCredito(c, k) : ''; }).join('') + '<button class="g btn mini" data-a="credito">+ Agregar crédito que cubren otros</button>';
}
function editarCredito(id) {
  const c = credito(id), a = c ? c.aportes[0] : {persona: D.auto ? D.auto.persona : '', monto: 0, auto: !!(D.auto && D.auto.persona), semanal: D.auto ? D.auto.gas : 0}, b = c ? c.aportes[1] : {persona: (D.auto && D.auto.otra) || ''};
  formulario(c ? 'Editar crédito' : 'Nuevo crédito', campo('Nombre', 'nombre', c ? c.nombre : 'Créditos Mercado Pago', 'required maxlength="30"') + dinero('Monto de la cuota', 'cuota', c && c.cuota) +
    `<div class="dos">${campo('Cuota actual', 'desde', c ? c.desde : 1, 'type="number" min="1" max="120" required')}${campo('De un total de', 'total', c ? c.total : '', 'type="number" min="1" max="120" required')}</div>` +
    campo('Vence la cuota actual', 'fecha', c ? vencCred(c, c.desde) : '', 'type="date" required') +
    campo('Primera persona que aporta', 'p1', a.persona, 'required maxlength="20"') + dinero('Cuánto pone por mes', 'm1', a.monto) +
    (D.auto ? `<label>¿Su dinero llega por Auto?<select name="auto"><option value="si" ${a.auto ? 'selected' : ''}>Sí, junto con el alquiler</option><option value="no" ${a.auto ? '' : 'selected'}>No</option></select></label>${dinero('Si llega por Auto: cuánto de cada semana es para esto', 'semanal', a.semanal)}` : '') +
    campo('Quién pone el resto (opcional)', 'p2', b ? b.persona : '', 'maxlength="20"'),
    v => {
      const cuota = num(v.cuota), desde = num(v.desde), total = num(v.total), p1 = v.p1.trim(), p2 = v.p2.trim(), m1 = num(v.m1) || cuota;
      if (!v.nombre.trim() || !cuota || !desde || !total || !v.fecha || !p1) return aviso('Completa los datos del crédito');
      if (desde > total) return aviso('La cuota actual supera el total');
      if (m1 > cuota) return aviso('Esa persona pone más que la cuota');
      if (m1 < cuota && !p2) return aviso('Escribe quién pone el resto');
      if (p1 === p2) return aviso('Escribe dos nombres distintos');
      if (c && (c.recibos.length || Object.keys(c.pagos).length || (D.auto && D.auto.movs.some(x => x.cred === c.id))) && (desde !== c.desde || (c.aportes[1] && m1 >= cuota))) return aviso('Ya hay registros: no cambies la cuota inicial ni quites personas');
      const aportes = [{persona: p1, monto: m1, auto: v.auto === 'si', semanal: num(v.semanal || 0)}];
      if (m1 < cuota) aportes.push({persona: p2, monto: cuota - m1, auto: false});
      const d = {nombre: v.nombre.trim(), cuota, desde, total, primer: mesDe(v.fecha), dia: +v.fecha.slice(8), aportes};
      // si cambia un nombre, lo ya anotado sigue siendo de esa persona
      if (c) c.recibos.forEach(r => { const i = c.aportes.findIndex(p => p.persona === r.persona); if (aportes[i]) r.persona = aportes[i].persona; });
      if (c) Object.assign(c, d); else D.creditos.push({id: uid(), recibos: [], pagos: {}, ...d});
      ui.tab = 'tarjetas'; ui.sub = ''; ui.mesT = d.primer; listo('Crédito guardado');
    }, c ? () => { D.creditos = D.creditos.filter(k => k.id !== id); listo('Crédito borrado'); } : null);
}
function credaporte(v) {
  const [id, i] = v.split('|'), c = credito(id), p = c.aportes[+i], k = cuotaActual(c);
  if (p.auto && D.auto) return autoMov('entra');
  if (D.auto && D.auto.otra && creditoAuto() === c) return autoMov('entra', null, 'otra');
  formulario(`${esc(p.persona)} transfirió`, dinero('Monto', 'monto', Math.max(0, p.monto - recibido(c, k, p))) + campo('Fecha', 'fecha', hoy(), 'type="date" required'),
    d => { if (!num(d.monto) || !d.fecha) return aviso('Completa el monto y la fecha'); c.recibos.push({id: uid(), k, persona: p.persona, monto: num(d.monto), fecha: d.fecha}); listo('Guardado'); });
}
function credrecibo(v) {
  const [id, rid] = v.split('|'), c = credito(id), r = c.recibos.find(r => r.id === rid);
  formulario(`${esc(r.persona)} transfirió`, dinero('Monto', 'monto', r.monto) + campo('Fecha', 'fecha', r.fecha, 'type="date" required'),
    d => { if (!num(d.monto) || !d.fecha) return aviso('Completa el monto y la fecha'); r.monto = num(d.monto); r.fecha = d.fecha; listo('Guardado'); },
    () => { c.recibos = c.recibos.filter(x => x.id !== rid); listo('Borrado'); });
}
function credpagar(v) {
  const [id, ks] = v.split('|'), c = credito(id), k = +ks, pago = c.pagos[k];
  if (pago) return formulario('Cuota pagada', `<div class="g caja">Cuota ${k} pagada el ${fechaCorta(pago.fecha)}</div>`, () => cerrar(), () => {
    delete c.pagos[k]; if (D.auto) D.auto.movs = D.auto.movs.filter(x => !(x.cred === id && x.pagoK === k)); listo('Pago desmarcado');
  }, 'Dejar como está');
  const junto = suma(c.aportes, p => recibido(c, k, p)), delAuto = porAuto(c, k);
  formulario('Marcar cuota pagada', `<div class="g caja">Cuota ${k} de ${c.total} · ${plata(c.cuota)}<div class="m">Juntado ${plata(junto)}${delAuto ? ` · se descuentan ${plata(delAuto)} de lo guardado en Auto` : ''}. No toca tus números</div></div>` + campo('Fecha en que se pagó o debitó', 'fecha', hoy(), 'type="date" required'),
    d => {
      if (!d.fecha) return aviso('Elige la fecha');
      c.pagos[k] = {fecha: d.fecha};
      if (delAuto) D.auto.movs.push({id: uid(), creado: Date.now(), tipo: 'gas', monto: delAuto, fecha: d.fecha, nota: `${c.nombre} ${k}/${c.total}`, cred: id, pagoK: k});
      listo('Cuota pagada');
    }, null, 'Marcar como pagada');
}

/* ---------- tarjetas y cuotas ---------- */
const COLORES_T = ['#ff8a3d', '#4aa3ff', '#b98cff', '#6fe3c0', '#ff85b0', '#ffd075'];
const tarjeta = id => D.tarjetas.find(t => t.id === id) || {nombre: 'Tarjeta', color: '#b9a9cf'};
// una compra puede ser en dólares (moneda USD) y puede repetirse todos los meses (suscripciones)
const esUsdC = c => c.moneda === 'USD';
const montoC = (c, n) => esUsdC(c) ? dolar(n) : plata(n);
const valorCuota = (c, k) => {
  if (c.repite) return c.total;
  if (esUsdC(c)) { const base = Math.floor(c.total * 100 / c.cuotas) / 100; return k < c.cuotas ? base : centavos(c.total - base * (c.cuotas - 1)); }
  const base = Math.floor(c.total / c.cuotas); return k < c.cuotas ? base : c.total - base * (c.cuotas - 1);
};
// lo que se repite se arma mes a mes hasta el mes que viene (o el que estés mirando), o hasta que la des de baja
const horizonte = () => { const p = moverMes(mesDe(hoy()), 1); return ui.mesT && ui.mesT > p ? ui.mesT : p; };
const cuotasDe = c => {
  const per = k => (c.sinCobro || {})[k] ? '' : c.persona;
  if (!c.repite) return Array.from({length: c.cuotas - c.desde + 1}, (_, i) => { const k = c.desde + i; return {c, k, per: per(k), mes: moverMes(c.primer, i), monto: valorCuota(c, k)}; });
  const fin = c.hasta && c.hasta < horizonte() ? c.hasta : horizonte(), l = [];
  for (let m = c.primer, k = 1; m <= fin && k <= 600; m = moverMes(m, 1), k++) l.push({c, k, per: per(k), mes: m, monto: c.total});
  return l;
};
const detalleCuota = q => q.c.repite ? 'Todos los meses' : `Cuota ${q.k} de ${q.c.cuotas}`;
const cortaCuota = q => q.c.repite ? nombreMes(q.mes).toLowerCase() : `${q.k}/${q.c.cuotas}`;
// pesos y dólares van siempre por separado, nunca se suman
const sumaPD = l => ({p: suma(l.filter(q => !esUsdC(q.c))), u: centavos(suma(l.filter(q => esUsdC(q.c))))});
const textoPD = ({p, u}) => [p || !u ? plata(p) : '', u ? dolar(u) : ''].filter(Boolean).join(' + ');
const hayPD = ({p, u}) => p > 0 || u > 0;
const todasCuotas = () => D.compras.flatMap(cuotasDe);
const pagada = q => D.movimientos.find(x => x.id === q.c.pagos[q.k]);
const cobrada = q => D.movimientos.find(x => x.id === q.c.cobros[q.k]);
// cuotas de un mes; en el mes actual se suman las atrasadas que siguen pendientes
const delResumen = (m, hecho) => todasCuotas().filter(q => q.mes === m || (m === mesDe(hoy()) && q.mes < m && !hecho(q)));

function categoriaFija(id, tipo, nombre, emo, color) {
  if (!D.categorias.some(c => c.id === id)) D.categorias.push({id, tipo, nombre, emo, color, limite: 0});
  return id;
}

// un solo número grande; los dólares van debajo, más chicos
const numPD = t => `<div class="enorme">${t.p || !t.u ? plata(t.p) : dolar(t.u)}</div>${t.p && t.u ? `<div class="usdb">y ${dolar(t.u)} en dólares</div>` : ''}`;
const yPD = ({p, u}) => [p || !u ? plata(p) : '', u ? dolar(u) : ''].filter(Boolean).join(' y ');
const enMes = m => `${MESES[+m.slice(5) - 1].toLowerCase()}${m.slice(0, 4) === hoy().slice(0, 4) || m === moverMes(mesDe(hoy()), 1) ? '' : ' de ' + m.slice(0, 4)}`;
const atraso = (q, m) => q.mes !== m ? ` · atrasada de ${enMes(q.mes)}` : '';

/* todo lo que otras personas te tienen que devolver hasta ese mes, cada cosa una sola vez:
   cuotas de sus compras sin cobrar y las semanas que ya pagaste por ellos */
function porDevolver(m) {
  const cuotas = todasCuotas().filter(q => q.per && q.mes <= m && !cobrada(q)).map(q => ({quien: q.per, t: q.c.desc, s: `${detalleCuota(q)} · ${tarjeta(q.c.tarjeta).nombre}${atraso(q, m)} · ${pagada(q) ? 'ya la pagaste tú' : 'falta pagarla'}`, c: q.c, monto: q.monto, usd: esUsdC(q.c), a: 'cobrarcuota', v: `${q.c.id}|${q.k}`, mes: q.mes}));
  const semanas = D.semanales.flatMap(w => Object.keys(w.pagos).filter(f => mesDe(f) <= m && conQuien(w, f) && !semCobrado(w, f) && adelanto(w, f)).sort().map(f => ({quien: w.persona, t: w.nombre, s: `${fechaCorta(f)} · ya lo pagaste tú`, monto: adelanto(w, f), usd: false, a: 'semcobrar', v: `${w.id}|${f}`, mes: mesDe(f)})));
  return [...cuotas, ...semanas];
}
const sumaDev = l => ({p: suma(l.filter(x => !x.usd)), u: centavos(suma(l.filter(x => x.usd)))});
/* lo que queda de "de otros" sin una compra o semana que lo explique: adelantos viejos o plata que te dieron antes */
function otrosSueltos() {
  const cs = D.compras.filter(c => c.persona).flatMap(cuotasDe).filter(q => q.per), mm = x => x ? x.monto : 0;
  const cuotas = suma(cs.filter(q => pagada(q) && !cobrada(q)), q => mm(pagada(q)));
  const semanas = suma(D.semanales.flatMap(w => Object.keys(w.pagos).filter(f => conQuien(w, f) && !semCobrado(w, f)).map(f => ({monto: adelanto(w, f)}))));
  return {antes: suma(cs.filter(q => cobrada(q) && !pagada(q)), q => mm(cobrada(q))) + suma(D.semanales.flatMap(w => Object.keys(w.cobros).filter(f => semCobrado(w, f) && !semPagado(w, f)).map(f => ({monto: semCobrado(w, f).monto})))), adelantado: cuotas + semanas};
}
function saldosOtros() {
  const {antes, adelantado} = otrosSueltos(), resto = centavos(deOtros() - antes + adelantado);
  return {teDieron: antes + Math.max(0, resto), sinDetalle: Math.max(0, -resto)};
}
const unir = l => l.length < 2 ? l.join('') : l.length > 3 ? `${l.slice(0, 2).join(', ')} y ${l.length - 2} más` : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;

function vTarjetas() {
  if (ui.sub === 'devolver') return vDevolver();
  const una = ui.sub && ui.sub.startsWith('t:') && D.tarjetas.find(t => 't:' + t.id === ui.sub);
  if (una) return vTarjeta(una);
  const m = ui.mesT, todas = delResumen(m, pagada), pend = todas.filter(q => !pagada(q)), falta = sumaPD(pend);
  const mias = sumaPD(pend.filter(q => !q.per)), otros = pend.some(q => q.per), hechas = todas.length - pend.length;
  const pregunta = !todas.length ? `En ${enMes(m)} no tienes nada para pagar` : !pend.length ? `Todo ${enMes(m)} está pagado` : hechas || m < mesDe(hoy()) ? `En ${enMes(m)} te falta pagar` : `En ${enMes(m)} pagas`;
  const cual = !pend.length ? '' : !otros ? 'Todo es tuyo.' : !hayPD(mias) ? 'Todo es de otros, y te lo devuelven.' : `De eso, <b>${yPD(mias)} son tuyos</b>.`;
  const filas = D.tarjetas.map(t => {
    const l = todas.filter(q => q.c.tarjeta === t.id), f = sumaPD(l.filter(q => !pagada(q))), v = vencDe(t, m);
    return {vacia: !l.length, h: `<button class="g cx${l.length ? '' : ' nada'}" data-a="sub" data-v="t:${esc(t.id)}"><i class="chipc" style="background:${esc(t.color)}"></i><span class="txt"><b>${esc(t.nombre)}</b><span class="m">${!l.length ? 'Sin compras en este resumen' : v ? `Vence el ${fechaCorta(v)}` : 'Sin fecha de vencimiento'}</span></span><span class="cn">${!l.length ? '' : !hayPD(f) ? '<b class="verde">Pagada</b>' : `<b>${f.p || !f.u ? plata(f.p) : dolar(f.u)}</b>${f.p && f.u ? `<span>+ ${dolar(f.u)}</span>` : ''}`}</span>${flecha()}</button>`};
  }).sort((a, b) => a.vacia - b.vacia);
  const dev = porDevolver(m), so = saldosOtros(), total = sumaDev(dev); total.p += so.sinDetalle;
  const hayPersonas = D.compras.some(c => c.persona) || dev.length || so.sinDetalle || so.teDieron;
  return `${titulo('Tarjetas', pildora('nuevacompra', 'Compra'))}
  ${barraMes('mest', nombreMes(m))}
  <section class="pago"><div class="pq">${pregunta}</div>${pend.length ? numPD(falta) : ''}${cual ? `<div class="py">${cual}</div>` : ''}</section>
  <h2>Tus tarjetas</h2>
  ${filas.map(f => f.h).join('') || '<div class="g caja m">Agrega tus tarjetas en Ajustes</div>'}
  ${hayPersonas ? `<h2>Lo que te tienen que devolver</h2><button class="g cx dev" data-a="sub" data-v="devolver"><span class="txt"><b>${hayPD(total) ? esc(unir([...new Set(dev.map(x => x.quien))])) || 'Otros adelantos' : 'Nadie te debe nada'}</b><span class="m">Toca para ver quién y cuánto</span></span>${hayPD(total) ? `<span class="cn"><b>${total.p || !total.u ? plata(total.p) : dolar(total.u)}</b>${total.p && total.u ? `<span>+ ${dolar(total.u)}</span>` : ''}</span>` : ''}${flecha()}</button>` : ''}
  <h2>Créditos</h2>${vCreditos(m)}`;
}

// una tarjeta por dentro: primero cuánto, después tus compras y al final las de otros
function vTarjeta(t) {
  const m = ui.mesT, l = delResumen(m, pagada).filter(q => q.c.tarjeta === t.id), falta = l.filter(q => !pagada(q));
  const fila = q => { const p = pagada(q); return `<div class="cf"><button class="txt" data-a="compra" data-v="${esc(q.c.id)}"><span>${esc(q.c.desc)}</span><span class="m${!p && q.mes < mesDe(hoy()) ? ' rojo' : ''}">${detalleCuota(q)}${q.per ? ` · es de ${esc(q.per)}` : ''}${atraso(q, m)}</span></button><b class="num">${esUsdC(q.c) ? dolar(q.monto) : plata(p ? p.monto : q.monto)}</b><button class="dk${p ? ' ok' : ''}" data-a="pagarcuota" data-v="${esc(q.c.id)}|${q.k}" aria-label="${p ? 'Pagada' : 'Marcar como pagada'}: ${esc(q.c.desc)}">${p ? ico('check', 16) : ''}</button></div>`; };
  const grupo = (titulo, cl, xs) => { const f = sumaPD(xs.filter(q => !pagada(q))); return xs.length ? `<div class="cg ${cl}">${titulo} · ${hayPD(f) ? yPD(f) : 'todo pagado'}</div><div>${xs.map(fila).join('')}</div>` : ''; };
  const ajenas = l.filter(q => q.per);
  return `<button class="volver" data-a="sub" data-v="">${ico('izq', 18)}Tarjetas</button>
  <section class="pago"><div class="pq"><i class="chipc" style="background:${esc(t.color)}"></i>${esc(t.nombre)} · ${enMes(m)}</div>${falta.length ? numPD(sumaPD(falta)) : `<div class="py">${l.length ? '<b class="verde">Este resumen ya está pagado</b>' : 'Sin compras en este resumen'}</div>`}${l.length ? `<div class="pv">${botonVence(t, m)}</div>` : ''}</section>
  ${falta.length > 1 ? `<button class="btn prin" data-a="pagarresumen" data-v="${esc(t.id)}">Pagar todo el resumen</button>` : ''}
  ${grupo('Compras tuyas', '', l.filter(q => !q.per))}
  ${grupo('De otros', 'verde', ajenas)}${ajenas.length ? '<div class="m cnota">Las pagas tú y ellos te las devuelven. No se restan de tu saldo.</div>' : ''}
  ${l.length ? '<div class="m nota">Toca una compra para corregirla o borrarla</div>' : ''}`;
}

function vDevolver() {
  const m = ui.mesT, dev = porDevolver(m), so = saldosOtros(), total = sumaDev(dev); total.p += so.sinDetalle;
  const listas = todasCuotas().filter(q => q.per && q.mes === m && cobrada(q));
  const gente = [...new Set([...dev.map(x => x.quien), ...D.compras.filter(c => c.persona).map(c => c.persona)])].sort((a, b) => sumaDev(dev.filter(x => x.quien === b)).p - sumaDev(dev.filter(x => x.quien === a)).p || a.localeCompare(b));
  const fila = x => `<div class="cf"><button class="txt" ${x.c ? `data-a="compra" data-v="${esc(x.c.id)}"` : `data-a="${x.a}" data-v="${esc(x.v)}"`}><span>${esc(x.t)}</span><span class="m">${esc(x.s)}</span></button><b class="num">${x.usd ? dolar(x.monto) : plata(x.monto)}</b><button class="g mini${x.ok ? ' listo' : ''}" data-a="${x.a}" data-v="${esc(x.v)}"${x.ok ? ' aria-label="Cobrado"' : ''}>${x.ok ? ico('check', 15) : 'Cobrar'}</button></div>`;
  const cuerpo = gente.map(p => {
    const l = dev.filter(x => x.quien === p), t = sumaDev(l), ok = listas.filter(q => q.per === p).map(q => ({t: q.c.desc, s: `${detalleCuota(q)} · ya te la pagó`, c: q.c, monto: esUsdC(q.c) ? q.monto : cobrada(q).monto, usd: esUsdC(q.c), a: 'cobrarcuota', v: `${q.c.id}|${q.k}`, ok: true}));
    const todo = sumaPD(todasCuotas().filter(q => q.per === p && !cobrada(q))), sem = sumaDev(l.filter(x => !x.c)); todo.p += sem.p;
    const juntas = delResumen(m, cobrada).filter(q => q.per === p && !cobrada(q));
    if (!l.length && !ok.length && !hayPD(todo)) return '';
    return `<div class="cg pers"><span>${avatar(p)}<b>${esc(p)}</b></span><b class="${hayPD(t) ? 'verde' : 'gris'}">${hayPD(t) ? yPD(t) : 'Al día'}</b></div>
    ${l.length || ok.length ? `<div>${[...l, ...ok].map(fila).join('')}</div>` : ''}
    ${yPD(todo) !== yPD(t) ? `<div class="m cnota">Con las cuotas que vienen, en total le falta devolverte ${yPD(todo)}</div>` : ''}
    ${juntas.length > 1 ? `<button class="btn suave" data-a="cobrarpersona" data-v="${esc(p)}">Cobrar las ${juntas.length} cuotas ${textoPD(sumaPD(juntas))}</button>` : ''}`;
  }).join('');
  return `<button class="volver" data-a="sub" data-v="">${ico('izq', 18)}Tarjetas</button>
  <section class="pago dev"><div class="pq">Te tienen que devolver, hasta ${enMes(m)}</div>${numPD(total)}</section>
  ${cuerpo || '<div class="g caja m">Cuando prestes una tarjeta, aquí verás cuánto te debe cada persona</div>'}
  ${so.sinDetalle ? `<div class="cg pers"><b>Otros adelantos</b><b class="verde">${plata(so.sinDetalle)}</b></div><div class="m cnota">Pagaste por otros y no quedó anotado de quién era. Lo encuentras en el Historial.</div>` : ''}
  ${so.teDieron ? `<div class="g caja">Ya te dieron <b>${plata(so.teDieron)}</b><div class="m">Te lo transfirieron y todavía no lo pagaste por ellos. No está sumado en tu saldo.</div></div>` : ''}`;
}

function editarCompra(id, montoInicial) {
  if (!D.tarjetas.length) return editarTarjeta(null);
  const c = D.compras.find(c => c.id === id);
  const x = c || {tarjeta: D.tarjetas[0].id, desc: '', total: montoInicial || 0, cuotas: 1, desde: 1, primer: moverMes(mesDe(hoy()), 1), fecha: hoy(), persona: '', cat: 'gustos', moneda: 'ARS', repite: false, hasta: ''};
  const usd = esUsdC(x), radio = (name, val, txt, on) => `<label class="${on ? 'sel' : ''}"><input type="radio" name="${name}" value="${val}" ${on ? 'checked' : ''}>${txt}</label>`;
  const bajas = c && c.repite ? Array.from({length: 14}, (_, i) => moverMes(mesDe(hoy()), i - 3)).filter(m => m >= c.primer) : [];
  const meses = Array.from({length: 16}, (_, i) => moverMes(mesDe(hoy()), i - 2));
  if (!meses.includes(x.primer)) meses.push(x.primer);
  const personas = [...new Set(D.compras.map(c => c.persona).filter(Boolean))];
  formulario(c ? 'Editar compra' : 'Compra con tarjeta',
    `<label>Tarjeta<select name="tarjeta">${opciones(D.tarjetas, x.tarjeta)}</select></label>` +
    campo('Qué compraste', 'desc', x.desc, 'required maxlength="40"') +
    `<div class="m">Moneda</div><div class="seg radio">${radio('moneda', 'ARS', 'Pesos', !usd)}${radio('moneda', 'USD', 'Dólares', usd)}</div>
    <label><span id="etmonto">${usd ? 'Monto en dólares' : 'Monto'}</span><input name="monto" value="${x.total ? (usd ? String(x.total).replace('.', ',') : x.total) : ''}" inputmode="decimal" autocomplete="off"></label>
    <label class="sw"><span class="txt"><span>Se repite todos los meses</span><span class="m">Para suscripciones como Netflix o Spotify</span></span><input type="checkbox" name="repite" ${x.repite ? 'checked' : ''}></label>
    <div id="cuotascampos" class="col"${x.repite ? ' hidden' : ''}><div class="dos"><label>El monto es<select name="modo"><option value="total">El total</option><option value="cuota">Cada cuota</option></select></label>${campo('Cantidad de cuotas', 'cuotas', x.cuotas, 'type="number" inputmode="numeric" min="1" max="60"')}</div>
    ${campo('Empiezo en la cuota', 'desde', x.desde, 'type="number" inputmode="numeric" min="1" max="60"')}</div>
    ${bajas.length ? `<label id="bajacampo">¿Sigue activa?<select name="hasta"><option value="">Sí, sigue</option>${bajas.map(m => `<option value="${m}" ${m === x.hasta ? 'selected' : ''}>La di de baja: último resumen ${nombreMes(m).toLowerCase()}</option>`).join('')}</select></label>` : ''}
    <label><span id="etprimer">${x.repite ? 'Desde qué resumen' : 'En qué resumen me viene esa cuota'}</span><select name="primer">${meses.sort().map(m => `<option value="${m}" ${m === x.primer ? 'selected' : ''}>${nombreMes(m)}</option>`).join('')}</select></label>
    <label>¿La presté? Escribe a quién (vacío si es tuya)<input name="persona" value="${esc(x.persona)}" maxlength="30" list="personas" autocomplete="off"><datalist id="personas">${personas.map(p => `<option value="${esc(p)}">`).join('')}</datalist></label>
    ${!c || !c.persona ? `<label class="chk"><input type="checkbox" name="div"> Se divide con otra persona</label>
    <div id="divcampos" hidden>${campo('¿Con quién?', 'con', '', 'maxlength="30" list="personas" autocomplete="off"')}${dinero('Su parte (del total)', 'parte', '')}</div>` : ''}
    <label>Categoría (para tu parte)<select name="cat">${opciones(D.categorias.filter(k => k.tipo === 'gasto'), x.cat)}</select></label>
    ${campo('Fecha de la compra', 'fecha', x.fecha, 'type="date" required')}
    <div class="g caja m" id="previa"></div>`,
    v => {
      const d = leerCompra(v);
      if (!d.desc || !d.total) return aviso('Completa qué compraste y el monto');
      if (d.desde > d.cuotas) return aviso('La cuota inicial no puede ser mayor que el total de cuotas');
      if (d.hasta && d.hasta < d.primer) return aviso('La baja no puede ser antes del primer resumen');
      // dividida: tu parte queda como tuya y la otra como prestada a esa persona, entre las dos suman lo que cobra la tarjeta
      let otra = null;
      if (v.div) {
        const con = v.con.trim(), parte = montoDe(v.parte, d) || mitad(d);
        if (!con) return aviso('Escribe con quién la divides');
        if (d.persona) return aviso('Si la divides, deja vacío "¿La presté?"');
        if (parte <= 0 || parte >= d.total) return aviso('Su parte debe ser menor que el total');
        otra = {...d, desc: `${d.desc} · parte de ${con}`, total: parte, persona: con};
        d.total = esUsdC(d) ? centavos(d.total - parte) : d.total - parte;
      }
      if (c) {
        const movida = Object.keys(c.pagos).length || Object.keys(c.cobros).length;
        // en lo que se repite se puede cambiar el precio y darla de baja; lo ya pagado queda como se pagó
        const fijas = c.repite ? ['primer', 'persona'] : ['total', 'cuotas', 'desde', 'primer', 'persona'];
        if (movida && (fijas.some(k => d[k] !== c[k]) || d.moneda !== (c.moneda || 'ARS') || d.repite !== !!c.repite)) return aviso(c.repite ? 'Ya hay meses registrados. Puedes cambiar el monto o darla de baja, pero no la moneda ni el primer resumen' : 'Ya hay cuotas registradas. Solo puedes cambiar nombre, tarjeta, categoría o fecha');
        Object.assign(c, d);
      } else D.compras.push({id: uid(), creado: Date.now(), pagos: {}, cobros: {}, ...d});
      if (otra) D.compras.push({id: uid(), creado: Date.now() + 1, pagos: {}, cobros: {}, ...otra});
      if (!c) { ui.sub = ''; ui.mesT = d.primer; } ui.tab = 'tarjetas'; listo(otra ? 'Compra dividida y guardada' : 'Compra guardada');
    },
    c ? () => { D.compras = D.compras.filter(k => k.id !== id); listo('Compra borrada. Lo ya pagado sigue en el historial'); } : null);
  vistaPrevia();
}
const montoDe = (s, d) => esUsdC(d) ? decimal(s) : num(s);
const mitad = d => esUsdC(d) ? Math.floor(d.total * 50) / 100 : Math.floor(d.total / 2);
function leerCompra(v) {
  const moneda = v.moneda === 'USD' ? 'USD' : 'ARS', repite = !!v.repite, monto = montoDe(v.monto, {moneda});
  const cuotas = repite ? 1 : Math.min(60, Math.max(1, num(v.cuotas)));
  const total = v.modo === 'cuota' && !repite ? (moneda === 'USD' ? centavos(monto * cuotas) : monto * cuotas) : monto;
  return {tarjeta: v.tarjeta, desc: v.desc.trim(), cuotas, desde: repite ? 1 : Math.max(1, num(v.desde)), total, primer: v.primer, persona: v.persona.trim(), cat: v.cat, fecha: v.fecha, moneda, repite, hasta: repite ? v.hasta || '' : ''};
}
function vistaPrevia() {
  const f = $('#hoja form'), usd = $('#usd');
  if (f && usd) { const c = decimal(f.cotiz.value); usd.textContent = dolar(c ? centavos(num(f.monto.value) / c) : 0); }
  if (f) f.querySelectorAll('.seg.radio label').forEach(l => l.classList.toggle('sel', l.querySelector('input').checked));
  previaPago();
  const caja = $('#previa'); if (!f || !caja) return;
  const fd = Object.fromEntries(new FormData(f)), d = leerCompra(fd), dv = $('#divcampos');
  const cc = $('#cuotascampos'); if (cc) cc.hidden = d.repite;
  if ($('#bajacampo')) $('#bajacampo').hidden = !d.repite;
  if ($('#etmonto')) $('#etmonto').textContent = esUsdC(d) ? 'Monto en dólares' : 'Monto';
  if ($('#etprimer')) $('#etprimer').textContent = d.repite ? 'Desde qué resumen' : 'En qué resumen me viene esa cuota';
  if (dv) {
    dv.hidden = !fd.div;
    // su parte se rellena sola con la mitad hasta que la escribas tú
    if (fd.div && event && event.target && event.target.name === 'parte') f.parte.dataset.manual = '1';
    if (fd.div && !f.parte.dataset.manual) f.parte.value = d.total ? String(mitad(d)).replace('.', ',') : '';
    if (fd.div && d.total) {
      const parte = montoDe(f.parte.value, d) || mitad(d), tuya = esUsdC(d) ? centavos(d.total - parte) : d.total - parte, n = d.repite ? 0 : cuotasDe({...d, total: tuya}).length;
      caja.textContent = `Tu parte ${montoC(d, tuya)} · parte de ${fd.con.trim() || 'la otra persona'} ${montoC(d, parte)}. ${d.repite ? 'Cada mes' : n === 1 ? '1 cuota' : n + ' cuotas'}; entre las dos suman ${montoC(d, d.total)}.`; return;
    }
  }
  if (!d.total || d.desde > d.cuotas) { caja.textContent = 'No se descuenta de tu saldo hasta que marques la cuota como pagada'; return; }
  if (d.repite) { caja.textContent = `${montoC(d, d.total)} cada mes, desde el resumen de ${nombreMes(d.primer).toLowerCase()}${d.hasta ? ' hasta el de ' + nombreMes(d.hasta).toLowerCase() : ''}. No se descuenta hasta que lo pagues.`; return; }
  const l = cuotasDe(d);
  caja.textContent = `${l.length === 1 ? '1 cuota' : l.length + ' cuotas'} de ${montoC(d, l[0].monto)} · de ${nombreMes(l[0].mes).toLowerCase()} a ${nombreMes(l[l.length - 1].mes).toLowerCase()}. No se descuenta hasta que la pagues.`;
}

// pagar a la tarjeta (gasto) o cobrar a quien se la presté (ingreso)
function registrarCuotas(lista, cobro) {
  if (!lista.length) return;
  const lp = lista.filter(q => !esUsdC(q.c)), lu = lista.filter(q => esUsdC(q.c)), uno = lista.length === 1 && lp.length === 1, total = sumaPD(lista);
  const monUsd = D.monederos.filter(w => w.moneda === 'USD');
  const radio = (val, txt, on) => `<label class="${on ? 'sel' : ''}"><input type="radio" name="conusd" value="${val}" ${on ? 'checked' : ''}>${txt}</label>`;
  const salePesos = `<label>${cobro ? 'Entra en' : 'Sale de'}<select name="mon">${opciones(enPesos(), ui.mon)}</select></label>`;
  const bloquePesos = lp.length ? (lu.length ? `<div class="g caja col"><div class="r"><b>En pesos</b><b>${plata(suma(lp))}</b></div>${salePesos}</div>` : salePesos) : '';
  const bloqueUsd = lu.length ? `<div class="g caja col pagousd" data-usd="${centavos(suma(lu))}" data-dir="${cobro ? 'entran en' : 'salen de'}"><div class="r"><b>En dólares</b><b>${dolar(suma(lu))}</b></div>
    ${monUsd.length ? `<div class="m">${cobro ? 'Te pagó con' : 'Los pago con'}</div><div class="seg radio">${radio('ARS', 'Pesos', true)}${radio('USD', 'Dólares', false)}</div>` : '<input type="hidden" name="conusd" value="ARS">'}
    <div id="usdpesos" class="col">${campoDec(cobro ? 'A cuánto el dólar' : 'A cuánto el dólar (lo dice tu resumen)', 'cotiz', '')}${lp.length ? '' : salePesos}<div class="g caja m" id="pagousd">Escribe a cuánto el dólar</div></div>
    ${monUsd.length ? `<div id="usddolares" class="col" hidden><label>${cobro ? 'Entra en' : 'Sale de'}<select name="monu">${opciones(monUsd, monUsd[0].id)}</select></label></div>` : ''}</div>` : '';
  formulario(cobro ? 'Registrar cobro' : 'Pagar tarjeta',
    `<div class="g caja">${lista.map(q => `<div class="r"><span>${esc(q.c.desc)} <span class="m">${cortaCuota(q)}</span></span><b>${montoC(q.c, q.monto)}</b></div>`).join('')}</div>
    ${!cobro && lista.some(q => q.per) ? `<div class="m">Tuyo ${textoPD(sumaPD(lista.filter(q => !q.per)))} · De otros ${textoPD(sumaPD(lista.filter(q => q.per)))} (no toca tu saldo)</div>` : ''}${cobro ? '<div class="m">Es dinero de otra persona: no cambia tu saldo ni tus ingresos</div>' : ''}
    ${uno ? dinero('Monto', 'monto', total.p) : ''}${bloquePesos}${bloqueUsd}${campo('Fecha', 'fecha', hoy(), 'type="date" required')}`,
    v => {
      if (!v.fecha || (uno && !num(v.monto))) return aviso('Completa el monto y la fecha');
      const enDolares = lu.length && v.conusd === 'USD', cotiz = decimal(v.cotiz || '');
      if (lu.length && !enDolares && !cotiz) return aviso('Escribe a cuánto el dólar');
      if (enDolares && !v.monu) return aviso('Elige el monedero en dólares');
      lista.forEach((q, i) => {
        const mid = uid(), usd = esUsdC(q.c);
        const cid = cobro ? categoriaFija('cobrotarjeta', 'ingreso', 'Cobro tarjeta', '🤝', '#8ff0cf')
          : q.per || !D.categorias.some(k => k.id === q.c.cat) ? categoriaFija('prestada', 'gasto', 'Tarjeta prestada', '💳', '#7cc4ff') : q.c.cat;
        const monto = !usd ? (uno ? num(v.monto) : q.monto) : enDolares ? q.monto : Math.round(q.monto * cotiz);
        D.movimientos.push({id: mid, ajeno: cobro || !!q.per, creado: Date.now() + i, tipo: cobro ? 'ingreso' : 'gasto', monto, mon: usd && enDolares ? v.monu : v.mon, cat: cid, fecha: v.fecha,
          nota: `${cobro ? q.per + ' · ' : ''}${tarjeta(q.c.tarjeta).nombre} · ${q.c.desc} ${cortaCuota(q)}${usd && !enDolares ? ` · ${dolar(q.monto)} a ${pesos(cotiz)}` : ''}`});
        (cobro ? q.c.cobros : q.c.pagos)[q.k] = mid;
      });
      listo(cobro ? 'Cobro registrado' : 'Pago registrado');
    }, lista.length > 1 ? null : `${cobro ? 'cuotacobro' : 'compra'}|${lista[0].c.id}|${lista[0].k}`, `${cobro ? 'Registrar cobro' : 'Marcar como pagado'}${uno ? '' : ' ' + textoPD(total)}`);
  previaPago();
}
// cuánto son en pesos los dólares de la tarjeta
function previaPago() {
  const f = $('#hoja form'), caja = $('#pagousd'); if (!f || !caja) return;
  const enDolares = f.elements.conusd && f.querySelector('input[name="conusd"]:checked') ? f.querySelector('input[name="conusd"]:checked').value === 'USD' : false;
  $('#usdpesos').hidden = enDolares; if ($('#usddolares')) $('#usddolares').hidden = !enDolares;
  const bloque = caja.closest('.pagousd'), usd = +bloque.dataset.usd, cotiz = decimal(f.elements.cotiz.value), w = f.elements.mon && mon(f.elements.mon.value);
  caja.textContent = cotiz ? `Son ${plata(Math.round(usd * cotiz))}${w ? ` que ${bloque.dataset.dir} ${w.nombre}` : ''}` : 'Escribe a cuánto el dólar';
}
function cuotaToque(v, cobro) {
  const [cid, k] = v.split('|'), q = todasCuotas().find(q => q.c.id === cid && q.k === +k);
  const hecho = cobro ? cobrada(q) : pagada(q);
  if (hecho) return anotar(hecho.tipo, hecho.id);
  registrarCuotas([q], cobro);
}
const pagarResumen = t => registrarCuotas(delResumen(ui.mesT, pagada).filter(q => q.c.tarjeta === t && !pagada(q)), false);
const cobrarPersona = p => registrarCuotas(delResumen(ui.mesT, cobrada).filter(q => q.per === p && !cobrada(q)), true);

function editarTarjeta(id) {
  const t = D.tarjetas.find(t => t.id === id) || {nombre: '', color: COLORES_T[D.tarjetas.length % COLORES_T.length]};
  formulario(id ? 'Editar tarjeta' : 'Nueva tarjeta', campo('Nombre', 'nombre', t.nombre, 'required maxlength="20"') + campo('Color', 'color', t.color, 'type="color"'),
    v => { if (!v.nombre.trim()) return aviso('Escribe un nombre'); const d = {nombre: v.nombre.trim(), color: v.color}; if (id) Object.assign(t, d); else D.tarjetas.push({id: uid(), ...d}); listo('Tarjeta guardada'); },
    id ? () => { if (D.compras.some(c => c.tarjeta === id)) return aviso('Tiene compras. Bórralas antes'); D.tarjetas = D.tarjetas.filter(x => x.id !== id); listo('Tarjeta borrada'); } : null);
}

/* ---------- primera vez: 3 pasos ---------- */
const TARJ_SUG = [['Naranja', '#ff8a3d'], ['Visa', '#4aa3ff'], ['Mastercard', '#f06a3c'], ['Ualá', '#b98cff'], ['Mercado Pago', '#3fa9f5'], ['Cencosud', '#6fe3c0'], ['Credicoop', '#4a90d9'], ['Santander', '#e8423f']];
const COL_MON_INI = {cartera: '#1f9d63', maletin: '#2f8fc0', moneda: '#c08a14'};
function bienvenida(previa) {
  const st = {paso: 1, nombre: '', mons: [{nombre: 'Personal', sub: 'Tu plata', img: 'cartera', sel: true}, {nombre: 'Emprendimiento', sub: 'Si tienes uno', img: 'maletin', sel: false}], editando: -1,
    tarj: TARJ_SUG.map(([nombre, color]) => ({nombre, color, sel: false})), otraT: false};
  // guarda lo escrito antes de volver a dibujar
  const leer = () => {
    const n = $('#hoja [name=nombre]'); if (n) st.nombre = n.value;
    const e = $('#hoja [name=monnom]'); if (e && st.mons[st.editando]) st.mons[st.editando].nombre = e.value.slice(0, 20);
  };
  const pasos = p => `<div class="bpasos"><div class="bbarra">${[1, 2, 3].map(i => `<i class="${i <= p ? 'on' : ''}"></i>`).join('')}</div><span class="m">Paso ${p} de 3</span></div><button type="button" class="bvolver" data-a="bvolver" aria-label="Volver">${ico('izq', 22)}</button>`;
  const flot = (n, col, cl) => `<span class="bflot ${cl}" style="color:${col}">${ico(n, 26)}</span>`;
  const p1 = () => `<div class="bien b1">
    <div class="bhero"><span class="bcirc"></span><span class="bcen">${ico('cartera', 54)}</span>${flot('tarjeta', '#2f8fc0', 'f1')}${flot('moneda', '#c08a14', 'f2')}${flot('calendario', '#7a5bd6', 'f3')}${flot('campana', '#f0479a', 'f4')}</div>
    <h1>Hola, soy Russ Wallet</h1><p class="bsub">Tus gastos, tus tarjetas y lo que te deben, en un solo lugar.</p>
    <div class="bpuntos">${[['mas', '#f0479a', 'Anotas un gasto en 2 toques'], ['tarjeta', '#2f8fc0', 'Tarjetas en pesos y en dólares'], ['campana', '#1f9d63', 'Te aviso antes de que venza']].map(([i, c, t]) => `<div><span style="${tinte(c)}">${ico(i, 17)}</span>${t}</div>`).join('')}</div>
    <div class="bpie"><button type="button" class="btn prin" data-a="bsig">Empezar</button><button type="button" class="benlace" data-a="restaurar">Ya tengo una copia de seguridad</button></div></div>`;
  const tile = (w, i) => {
    const col = COL_MON_INI[w.img] || '#c08a14';
    const nom = st.editando === i ? `<input name="monnom" class="bnomin" maxlength="20" value="${esc(w.nombre)}" placeholder="Nombre">` : `<b data-a="bnom" data-i="${i}">${esc(w.nombre) || 'Sin nombre'}</b>`;
    return `<div class="btile${w.sel ? ' sel' : ''}" data-a="bmon" data-i="${i}" role="button">${w.sel ? `<span class="bok">${ico('check', 13)}</span>` : ''}<span class="bic" style="${tinte(col)}">${ico(w.img, 28)}</span>${nom}<span class="m">${esc(w.sub)}</span></div>`;
  };
  const p2 = () => `<div class="bien">${pasos(2)}
    <h1>¿Cómo te llamas?</h1><input name="nombre" class="bin" maxlength="20" autocomplete="given-name" value="${esc(st.nombre)}" placeholder="Tu nombre">
    <h2 class="bh2">¿Dónde tienes tu plata?</h2><p class="m">Cada monedero lleva su propio saldo.</p>
    <div class="btiles">${st.mons.map(tile).join('')}</div>
    ${st.mons.length < 5 ? `<button type="button" class="botro" data-a="bmasmon">${ico('mas', 18)}Otro monedero</button>` : ''}
    <p class="m">Toca un nombre para cambiarlo.</p>
    <div class="bpie"><button type="button" class="btn prin" data-a="bsig">Siguiente</button></div></div>`;
  const elegidas = () => st.tarj.filter(t => t.sel);
  const p3 = () => { const e = elegidas(); return `<div class="bien">${pasos(3)}
    <h1>¿Qué tarjetas usas?</h1><p class="m bsub2">Toca las tuyas. Las cuotas y los vencimientos se anotan en la pestaña Tarjetas.</p>
    <div class="bchips">${st.tarj.map((t, i) => `<button type="button" class="bchip${t.sel ? ' sel' : ''}" style="--c:${t.color}" data-a="btar" data-i="${i}"><i></i>${esc(t.nombre)}</button>`).join('')}${st.otraT ? `<span class="bchip botra"><input name="otratar" maxlength="20" placeholder="Nombre"><button type="button" data-a="botraok" aria-label="Agregar">${ico('check', 16)}</button></span>` : `<button type="button" class="bchip bmas" data-a="botrat">${ico('mas', 15)}Otra</button>`}</div>
    ${e.length ? `<div class="belegi"><b>Elegiste ${e.length} ${e.length === 1 ? 'tarjeta' : 'tarjetas'}</b><span>${esc(e.map(t => t.nombre).join(', ').replace(/, ([^,]*)$/, ' y $1'))}. Las puedes cambiar después en Ajustes.</span></div>` : ''}
    <div class="bpie"><button type="button" class="btn prin" data-a="bfin">Listo, empezar</button><button type="button" class="benlace gris" data-a="bsaltar">Saltar este paso</button></div></div>`; };
  const dibujar = () => {
    $('#hoja .r').style.display = 'none';
    $('#hoja .bcuerpo').innerHTML = (previa ? '<button type="button" class="bprevia" data-a="bsalir">Vista previa de la bienvenida · Salir</button>' : '') + (st.paso === 1 ? p1() : st.paso === 2 ? p2() : p3());
    $('#hoja').scrollTop = 0;
    const ed = $('#hoja [name=monnom]'); if (ed) { ed.focus(); ed.select(); }
    const ot = $('#hoja [name=otratar]'); if (ot) ot.focus();
  };
  const sumarOtra = () => {
    const i = $('#hoja [name=otratar]'); const n = i ? i.value.trim().slice(0, 20) : '';
    st.otraT = false;
    if (n && !st.tarj.some(t => t.nombre.toLowerCase() === n.toLowerCase())) st.tarj.push({nombre: n, color: COLORES_T[st.tarj.length % COLORES_T.length], sel: true});
    else if (n) st.tarj.find(t => t.nombre.toLowerCase() === n.toLowerCase()).sel = true;
  };
  const terminar = conTarjetas => {
    if (st.otraT) sumarOtra();
    D.nombre = st.nombre.trim().slice(0, 20);
    const mons = st.mons.filter(w => w.sel && w.nombre.trim());
    D.monederos = (mons.length ? mons : [st.mons[0]]).map((w, i) => ({id: i ? uid() : 'personal', nombre: w.nombre.trim() || 'Personal', img: w.img, inicial: 0}));
    D.tarjetas = conTarjetas ? elegidas().map(t => ({id: uid(), nombre: t.nombre, color: t.color})) : [];
    listo('¡Listo!');
  };
  abrir('Te doy la bienvenida', '<div class="bcuerpo"></div>', {
    bsig: () => {
      if (st.paso === 2) {
        leer(); st.editando = -1;
        if (!st.nombre.trim()) { aviso('Escribe tu nombre'); const n = $('#hoja [name=nombre]'); if (n) n.focus(); return; }
        if (!st.mons.some(w => w.sel && w.nombre.trim())) return aviso('Elige al menos un monedero');
      }
      st.paso++; dibujar();
    },
    bvolver: () => { leer(); st.editando = -1; st.otraT = false; st.paso--; dibujar(); },
    bmon: b => {
      if (b.closest('input')) return;
      leer(); const i = +b.dataset.i;
      if (st.editando === i) return;
      st.editando = -1; st.mons[i].sel = !st.mons[i].sel; dibujar();
    },
    bnom: b => { leer(); const i = +b.dataset.i; st.editando = i; st.mons[i].sel = true; dibujar(); },
    bmasmon: () => { leer(); if (st.mons.length >= 5) return; st.mons.push({nombre: '', sub: 'Otro monedero', img: 'moneda', sel: true}); st.editando = st.mons.length - 1; dibujar(); },
    btar: b => { const t = st.tarj[+b.dataset.i]; t.sel = !t.sel; if (st.otraT) sumarOtra(); dibujar(); },
    botrat: () => { st.otraT = true; dibujar(); },
    botraok: () => { sumarOtra(); dibujar(); },
    bfin: () => terminar(true),
    bsaltar: () => terminar(false),
    restaurar: () => importar(),
    bsalir: () => { cerrar(); pintar(); },
    cerrar: () => {},
    // Enter en un campo: pasa al siguiente o confirma el nombre
    enviar: () => {}
  });
  $('#hoja').classList.add('bienv');
  $('#hoja .bcuerpo').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (e.target.name === 'otratar') { sumarOtra(); dibujar(); }
    else if (e.target.name === 'monnom') { leer(); st.editando = -1; dibujar(); }
    else if (e.target.name === 'nombre') hoja.bsig();
  });
  dibujar();
}


/* ---------- guía de uso ---------- */
const GUIA = [
  {id: 'gastos', ic: 'mas', col: '#d81b72', t: 'Anota un gasto', s: 'Es lo que más vas a usar.', nom: 'Gastos e ingresos', sub: 'Los botones −, + y Pasar', pasos: [
    ['Toca −', 'El círculo fucsia de abajo, en Inicio o en Historial.'],
    ['Escribe el monto', 'Elige de qué monedero sale y la categoría.'],
    ['Toca Guardar', 'Y ya queda en tu Historial.'],
    ['Para lo que entra, toca +', 'Funciona igual, en verde.'],
    ['Pasar mueve plata', 'De un monedero a otro, sin contarlo como gasto.']],
    tip: 'Si lo pagaste con tarjeta, toca Con tarjeta al elegir la categoría.', ir: 'Probarlo ahora'},
  {id: 'historial', ic: 'lista', col: '#e0762b', t: 'Historial', nom: 'Historial', sub: 'Ver y corregir lo que anotaste', pasos: [
    ['Mira cada mes', 'Con las flechas de arriba cambias de mes.'],
    ['Filtra por monedero', 'Toca Todos o el nombre de un monedero.'],
    ['Corrige un movimiento', 'Tócalo, cambia lo que haga falta y toca Guardar.'],
    ['Borra un movimiento', 'Tócalo y toca Borrar dos veces.']],
    tip: 'Arriba ves cuánto entró y cuánto gastaste en el mes.', ir: 'Ir al Historial'},
  {id: 'tarjetas', ic: 'tarjeta', col: '#2f8fc0', t: 'Tarjetas y cuotas', nom: 'Tarjetas y cuotas', sub: 'En pesos, en dólares y prestadas', pasos: [
    ['Anota la compra', 'Toca − y elige Con tarjeta, o en Tarjetas toca + Compra.'],
    ['Elige tarjeta y cuotas', 'Si la pagaste en dólares, cambia la moneda a Dólares.'],
    ['Netflix, Spotify y otras', 'Prende “Se repite todos los meses” y aparece sola cada mes.'],
    ['¿Prestaste la tarjeta?', 'Escribe a quién en la compra. La cobras en “Lo que te tienen que devolver”.'],
    ['Llega el resumen', 'Toca la tarjeta, después Pagar todo el resumen, y elige de qué monedero sale.']],
    tip: 'Los pesos y los dólares se muestran por separado, nunca sumados.', ir: 'Ir a Tarjetas'},
  {id: 'metas', ic: 'meta', col: '#c08a14', t: 'Metas y dólares', nom: 'Metas y dólares', sub: 'Ahorrar y apartar plata', pasos: [
    ['Crea una meta', 'Toca + Meta: para qué ahorras, cuánto quieres juntar y para cuándo.'],
    ['Aparta plata', 'Toca Apartar en la meta y la plata queda reservada.'],
    ['¿La necesitas?', 'Toca Retirar y vuelve a estar libre.'],
    ['Ahorro en dólares', 'Está arriba de todo. Cuando compres, toca Compré dólares.']],
    tip: 'Apartar no saca la plata del monedero, solo la marca como reservada.', ir: 'Ir a Metas'},
  {id: 'pagos', ic: 'calendario', col: '#7a5bd6', t: 'Pagos', nom: 'Pagos', sub: 'Fijos, semanales, me deben y debo', pasos: [
    ['Agrega tus pagos fijos', 'Toca + Pago: alquiler, servicios o cuotas, con el día que vencen.'],
    ['Márcalos cada mes', 'Toca el círculo de la izquierda cuando lo pagas.'],
    ['Pagos semanales', 'Toca + Agregar pago semanal. Cada semana tocas Pagar.'],
    ['Me deben y Debo', 'Toca + Agregar. Cuando te paguen o pagues, toca Cobrar o Pagar.']],
    tip: 'Lo que ya venció se ve en rojo.', ir: 'Ir a Pagos'},
  {id: 'avisos', ic: 'campana', col: '#1f9d63', t: 'Avisos al celular', nom: 'Avisos al celular', sub: 'Cómo activarlos', pasos: [
    ['Si tienes iPhone', 'Primero agrega Russ Wallet a la pantalla de inicio desde Compartir.'],
    ['Actívalos', 'En Ajustes, toca Avisos al celular y acepta el permiso.'],
    ['Elige la hora', 'Te aviso de tarjetas y pagos a la hora que elijas.'],
    ['Elige qué te aviso', 'Prende o apaga cada tipo de aviso.']],
    tip: 'Al tocar un aviso, la app se abre justo en ese pago.', ir: 'Ir a los avisos'},
  {id: 'copia', ic: 'descarga', col: '#6d656a', t: 'Copia de seguridad', nom: 'Copia de seguridad', sub: 'Guardar y pasar a otro celular', pasos: [
    ['Guarda una copia', 'En Ajustes, toca Guardar una copia y mándala a Drive o a tu correo.'],
    ['Hazlo cada tanto', 'Tus datos viven solo en este celular.'],
    ['¿Celular nuevo?', 'Abre la app, toca Restaurar una copia y elige el archivo.']],
    tip: 'Restaurar reemplaza todo lo que hay en ese celular.', ir: 'Ir a la copia'}
];
const vistos = () => { if (!D.guia || !Array.isArray(D.guia.vistos)) D.guia = {vistos: []}; return D.guia.vistos; };
function marcarTema(id) {
  if (vistos().includes(id)) return;
  vistos().push(id); guardar(true);
}
// cada tema lleva a su pantalla
function guiaIr(id) {
  cerrar();
  if (id === 'gastos') { globales.tab('inicio'); return anotar('gasto'); }
  const tab = {historial: 'movs', tarjetas: 'tarjetas', metas: 'metas', pagos: 'pagos', avisos: 'ajustes', copia: 'ajustes'}[id];
  globales.tab(tab);
  if (id === 'avisos' || id === 'copia') { const e = document.getElementById(id); if (e) e.scrollIntoView({block: 'start'}); }
}
const guiaAcc = {
  guiatema: b => guiaTema(+b.dataset.v),
  guiaindice: () => guiaIndice(),
  guiair: b => guiaIr(b.dataset.v),
  guiafin: () => { cerrar(); pintar(); aviso('¡Listo! La guía queda en Ajustes'); }
};
function guiaIndice() {
  abrir('Cómo usar Russ Wallet', `<div class="m">Toca un tema para ver los pasos.</div>
  <button class="gempieza" data-a="guiatema" data-v="0"><span class="txt"><span class="etq">Empieza por acá</span><b>Un gasto en 2 toques</b><span>Toca −, escribe el monto y elige la categoría.</span></span><span class="gbot"><i class="gm">${ico('menos', 20)}</i><i class="gp">${ico('mas', 20)}</i></span></button>
  <div class="g caja col">${GUIA.map((g, i) => `<button class="fila" data-a="guiatema" data-v="${i}"><span class="emo" style="${tinte(g.col)}">${ico(g.ic, 19)}</span><span class="txt"><span>${esc(g.nom)}${vistos().includes(g.id) ? ` <span class="verde">${ico('check', 14)}</span>` : ''}</span><span class="m">${esc(g.sub)}</span></span>${flecha()}</button>`).join('')}</div>`, guiaAcc);
  $('#hoja').classList.add('guia');
}
function guiaTema(i) {
  const g = GUIA[i], ant = GUIA[i - 1], sig = GUIA[i + 1];
  marcarTema(g.id);
  const cab = g.id === 'gastos'
    ? `<h2 class="gtit">${esc(g.t)}</h2><div class="m">${esc(g.s)}</div><div class="gdemo"><div><i class="gm late">${ico('menos', 30)}</i><span class="rosa">Gasto</span></div><div><i class="gp">${ico('mas', 30)}</i><span class="verde">Ingreso</span></div></div>`
    : `<div class="gcab"><span class="emo grande" style="${tinte(g.col)}">${ico(g.ic, 24)}</span><span><h2 class="gtit">${esc(g.t)}</h2><span class="m">${g.pasos.length} pasos</span></span></div>`;
  abrir(`<span class="gpaso">Tema ${i + 1} de ${GUIA.length}</span>`, `<div class="gprog">${GUIA.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
  ${cab}
  <ol class="gpasos" style="--c:${g.col}">${g.pasos.map(([t, s]) => `<li><b>${esc(t)}</b><span>${esc(s)}</span></li>`).join('')}</ol>
  <div class="gtip">${ico('foco', 20)}<span>${esc(g.tip)}</span></div>
  <button class="btn gir" data-a="guiair" data-v="${g.id}">${esc(g.ir)}</button>
  <div class="r gnav">${ant ? `<button data-a="guiatema" data-v="${i - 1}">‹ ${esc(ant.nom)}</button>` : '<span></span>'}${sig ? `<button class="fuc" data-a="guiatema" data-v="${i + 1}">${esc(sig.nom)} ›</button>` : `<button class="fuc" data-a="guiafin">Terminar la guía ✓</button>`}</div>
  <button class="gtodos" data-a="guiaindice">Ver todos los temas</button>`, guiaAcc);
  $('#hoja').classList.add('guia');
}
/* ---------- borrar: qué se borra, qué pasa con la plata y Deshacer ---------- */
function quitarMov(id) {
  D.movimientos = D.movimientos.filter(m => m.id !== id);
  D.fijos.forEach(f => Object.keys(f.pagos).forEach(k => { if (f.pagos[k] === id) delete f.pagos[k]; }));
  D.deudas.forEach(d => d.pagos = d.pagos.filter(p => p.mov !== id));
  D.compras.forEach(c => [c.pagos, c.cobros].forEach(o => Object.keys(o).forEach(k => { if (o[k] === id) delete o[k]; })));
  D.semanales.forEach(w => { Object.keys(w.cobros).forEach(k => { if (w.cobros[k] === id) delete w.cobros[k]; }); Object.keys(w.pagos).forEach(k => { w.pagos[k] = w.pagos[k].filter(m => m !== id); if (!w.pagos[k].length) delete w.pagos[k]; }); });
}
let vuelta = null, tVuelta;
function capa(id) { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; e.hidden = true; document.body.appendChild(e); } return e; }
function olvidarDeshacer() { vuelta = null; clearTimeout(tVuelta); const e = document.getElementById('deshacer'); if (e) e.hidden = true; }
function conDeshacer(texto, fn) {
  const antes = JSON.stringify(D);
  fn(); listo(); vuelta = antes;
  const e = capa('deshacer'); e.setAttribute('role', 'status');
  e.innerHTML = `<span>${esc(texto)}</span><button data-a="deshacer">Deshacer</button>`; e.hidden = false;
  clearTimeout(tVuelta); tVuelta = setTimeout(olvidarDeshacer, 10000);
}
function deshacerBorrado() {
  if (!vuelta) return;
  D = {...JSON.parse(vuelta), dispositivo: D.dispositivo, push: D.push, sincro: D.sincro};
  cerrarMenu(); listo('Listo, quedó como antes');
}
let menuB = [];
function cerrarMenu() { const e = document.getElementById('menub'); if (e) { e.hidden = true; e.innerHTML = ''; } menuB = []; }
function menuBorrar(titulo, sub, ops) {
  menuB = ops;
  const e = capa('menub');
  e.innerHTML = `<div class="velo" data-a="bno"></div><div class="bhoja" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><h1>${esc(titulo)}</h1><div class="m">${esc(sub)}</div>${ops.map((o, i) => `<button class="bop" data-a="bop" data-v="${i}"><i>${o.e}</i><span><b>${esc(o.b)}</b><span>${esc(o.s)}</span></span></button>`).join('')}<button class="bcan" data-a="bno">Cancelar</button></div>`;
  e.hidden = false;
}
// qué papelera le toca a cada cobro (los créditos se manejan desde Tarjetas)
const DEL = {semcobrar: 'semcobro', cobrarcuota: 'cuotacobro', saldar: 'deuda'};
// lo que ella adelantó por alguien que ya no se lo va a pagar pasa a ser gasto suyo
function volverPropio(x, categoria) { if (!x || !x.ajeno || x.tipo !== 'gasto') return; x.ajeno = false; delete x.caja; if (categoria && D.categorias.some(c => c.id === categoria)) x.cat = categoria; }
const adelanto = (w, f) => suma((w.pagos[f] || []).map(movPor).filter(x => x && x.ajeno));
function noCobrar(w, f) { (w.sinCobro = w.sinCobro || {})[f] = true; (w.pagos[f] || []).map(movPor).filter(x => x && x.ajeno).forEach(x => { volverPropio(x); x.nota = w.nombre; }); }
function saltarSemana(w, f) { [...(w.pagos[f] || []), w.cobros[f]].filter(Boolean).forEach(quitarMov); delete w.pagos[f]; delete w.cobros[f]; (w.saltos = w.saltos || {})[f] = true; }
const devuelve = l => { const g = l.filter(x => !x.ajeno || x.caja), t = {}; g.forEach(x => t[x.mon] = (t[x.mon] || 0) + (x.tipo === 'ingreso' ? -x.monto : x.monto)); return Object.entries(t).map(([m, n]) => `${enMoneda(Math.abs(n), m)} ${n >= 0 ? (Math.abs(n) === 1 ? 'vuelve a' : 'vuelven a') : 'se restan de'} ${mon(m).nombre}`).join(' y '); };

function pedirBorrar(v) {
  const [tipo, id, k] = v.split('|');
  if (tipo === 'mov') return borrarMovimiento(id);
  if (tipo === 'fijo') {
    const f = D.fijos.find(x => x.id === id), mes = m => MESES[+m.slice(5) - 1].toLowerCase();
    return menuBorrar(`¿Borras ${f.nombre}?`, `Pago fijo · ${plata(f.monto)}`, [
      {e: '📅', b: `Solo ${mes(k)}`, s: `Este mes no te aparece más. En ${mes(moverMes(k, 1))} vuelve.`, fn: () => conDeshacer(`${f.nombre} quitado de ${mes(k)}`, () => { (f.saltos = f.saltos || {})[k] = true; })},
      {e: '🗑️', b: 'Para siempre', s: 'Se quita de tus pagos fijos. Lo que ya pagaste queda en el Historial.', fn: () => conDeshacer(`${f.nombre} borrado`, () => { D.fijos = D.fijos.filter(x => x.id !== id); })}]);
  }
  if (tipo === 'sem' || tipo === 'semcobro') {
    const w = D.semanales.find(x => x.id === id), dia = fechaCorta(k), quien = conQuien(w, k), ops = [];
    const pagos = (w.pagos[k] || []).map(movPor).filter(Boolean), deben = w.persona ? teDeben(hoy()).filter(x => x.accion === 'semcobrar' && x.v.startsWith(id + '|') && x.fecha <= hoy()).map(x => x.fecha) : [];
    if (tipo === 'semcobro') {
      ops.push({e: '🤝', b: `Solo el cobro a ${quien}`, s: pagos.length ? `${quien} ya no te debe esos ${plata(w.parte)}. El pago a ${w.nombre} queda, y todo pasa a ser gasto tuyo.` : `${quien} ya no te debe esos ${plata(w.parte)}. Cuando pagues a ${w.nombre} esa fecha, va todo de tu parte.`, fn: () => conDeshacer(`Cobro a ${quien} borrado`, () => noCobrar(w, k))});
      if (deben.length > 1) ops.push({e: '🧹', b: `Los ${deben.length} cobros atrasados de ${quien}`, s: `Son ${plata(w.parte * deben.length)}. Ya no te los debe, y lo que pagaste queda como gasto tuyo.`, fn: () => conDeshacer(`${deben.length} cobros a ${quien} borrados`, () => deben.forEach(f => noCobrar(w, f)))});
    }
    ops.push({e: '🧾', b: `Todo lo del ${dia}`, s: `${w.persona ? `Se borran el pago a ${w.nombre} y la parte de ${w.persona}` : 'Esa semana no te aparece más'}.${pagos.length ? ` ${devuelve(pagos)}.` : ''}`, fn: () => conDeshacer(`${w.nombre} del ${dia} borrado`, () => saltarSemana(w, k))});
    ops.push({e: '🗓️', b: `${w.nombre} para siempre`, s: `No te aparece más cada semana. Lo que ya pagaste queda en el Historial${w.persona && Object.keys(w.pagos).some(f => !semCobrado(w, f) && adelanto(w, f)) ? `, y lo que ${w.persona} no te pagó pasa a ser gasto tuyo` : ''}.`, fn: () => conDeshacer(`${w.nombre} borrado`, () => { Object.keys(w.pagos).forEach(f => { if (!semCobrado(w, f)) noCobrar(w, f); }); D.semanales = D.semanales.filter(x => x.id !== id); })});
    return menuBorrar('¿Qué quieres borrar?', `${w.nombre} · ${dia}`, ops);
  }
  if (tipo === 'deuda') {
    const d = D.deudas.find(x => x.id === id), resta = plata(d.monto - suma(d.pagos)), me = d.tipo === 'medeben';
    return menuBorrar(`¿Borras lo de ${d.nombre}?`, `${me ? 'Me deben' : 'Debo'} · ${resta}`, [{e: '🗑️', b: me ? 'Sí, ya no me debe' : 'Sí, ya no debo', s: `Se quitan esos ${resta}. ${d.pagos.length ? 'Lo que ya se pagó queda en el Historial.' : 'Tu saldo no cambia.'}`, fn: () => conDeshacer(`Lo de ${d.nombre} borrado`, () => { D.deudas = D.deudas.filter(x => x.id !== id); })}]);
  }
  if (tipo === 'resumen') {
    const l = delResumen(k, pagada).filter(q => q.c.tarjeta === id && !pagada(q));
    return menuBorrar('¿Qué compra quieres borrar?', `${tarjeta(id).nombre} · resumen de ${nombreMes(k).toLowerCase()}`, l.map(q => ({e: '🛍️', b: q.c.desc, s: `${montoC(q.c, q.monto)} · ${detalleCuota(q)}${q.per ? ' · de ' + q.per : ''}`, fn: () => pedirBorrar(`compra|${q.c.id}|${q.k}`)})));
  }
  if (tipo === 'compra' || tipo === 'cuotacobro') {
    const c = D.compras.find(x => x.id === id), q = cuotasDe(c).find(q => q.k === +k), ops = [], ya = Object.keys(c.pagos).length;
    const sinPagar = q => q.per && pagada(q) && !cobrada(q);
    const perdonar = q => { (c.sinCobro = c.sinCobro || {})[q.k] = true; volverPropio(pagada(q), c.cat); };
    if (tipo === 'cuotacobro') ops.push({e: '🤝', b: `Solo este cobro a ${q.per}`, s: `${q.per} ya no te debe esta cuota de ${montoC(c, q.monto)}. ${pagada(q) ? `Como ya la pagaste, pasa a ser gasto tuyo: ${enMoneda(pagada(q).monto, pagada(q).mon)} se restan de ${mon(pagada(q).mon).nombre}.` : 'Pasa a ser tuya en el resumen.'}`, fn: () => conDeshacer(`Cobro a ${q.per} borrado`, () => perdonar(q))});
    const perd = cuotasDe(c).filter(sinPagar), resta = suma(perd, q => pagada(q).monto);
    ops.push({e: '🗑️', b: c.repite ? `${c.desc} para siempre` : 'La compra entera', s: `Se quita ${c.desc}${c.repite ? '' : ' con todas sus cuotas'}. ${ya ? 'Lo que ya pagaste queda en el Historial.' : 'Tu saldo no cambia.'}${perd.length ? ` Lo que ${c.persona} no te pagó (${plata(resta)}) pasa a ser gasto tuyo y se resta de tu saldo.` : ''}`, fn: () => conDeshacer(`${c.desc} borrado`, () => { perd.forEach(perdonar); D.compras = D.compras.filter(x => x.id !== id); })});
    return menuBorrar(tipo === 'compra' ? `¿Borras ${c.desc}?` : '¿Qué quieres borrar?', `${tarjeta(c.tarjeta).nombre} · ${detalleCuota(q)}`, ops);
  }
}
function borrarMovimiento(id) {
  const x = movPor(id), que = {gasto: 'este gasto', ingreso: 'este ingreso', transfer: 'esta transferencia', ahorro: 'esta compra de dólares'}[x.tipo];
  const nombre = x.nota || (x.tipo === 'transfer' ? `${mon(x.mon).nombre} → ${mon(x.destino).nombre}` : x.tipo === 'ahorro' ? 'Dólares' : cat(x.cat).nombre);
  const plataTxt = x.tipo === 'transfer' ? `${enMoneda(x.monto, x.mon)} vuelven a ${mon(x.mon).nombre}.` : x.ajeno && !x.caja ? 'Es plata de otra persona, tu saldo no cambia.' : `${devuelve([x])}.`;
  const f = D.fijos.find(f => Object.values(f.pagos).includes(id)), w = D.semanales.find(w => Object.values(w.pagos).flat().includes(id));
  const otro = D.semanales.some(w => Object.values(w.cobros).includes(id)) || D.compras.some(c => [...Object.values(c.pagos), ...Object.values(c.cobros)].includes(id)) || D.deudas.some(d => d.pagos.some(p => p.mov === id));
  const solo = extra => ({e: '🗑️', b: 'Sí, borrar', s: `${plataTxt}${extra}`, fn: () => conDeshacer('Borrado', () => quitarMov(id))}), ops = [];
  if (f) {
    const m = Object.keys(f.pagos).find(k => f.pagos[k] === id), mes = MESES[+m.slice(5) - 1].toLowerCase();
    ops.push({...solo(` ${f.nombre} vuelve a quedar pendiente.`), b: 'Borrar el pago'}, {e: '📅', b: `Borrar y quitarlo de ${mes}`, s: `${plataTxt} ${f.nombre} no te aparece más ese mes.`, fn: () => conDeshacer('Borrado', () => { quitarMov(id); (f.saltos = f.saltos || {})[m] = true; })});
  } else if (w) {
    const k = Object.keys(w.pagos).find(k => w.pagos[k].includes(id)), l = w.pagos[k].map(movPor).filter(Boolean), cobro = movPor(w.cobros[k]);
    ops.push({...solo(l.length > 1 ? '' : ' Vuelve a quedar pendiente.'), b: 'Solo este movimiento'}, {e: '🧾', b: `Todo lo del ${fechaCorta(k)}`, s: `Se borra ${w.nombre} de esa fecha${w.persona ? `, con la parte de ${w.persona}` : ''}. ${devuelve(cobro ? [...l, cobro] : l)}.`, fn: () => conDeshacer(`${w.nombre} del ${fechaCorta(k)} borrado`, () => saltarSemana(w, k))});
  } else ops.push(solo(otro ? ' Vuelve a quedar pendiente.' : ''));
  menuBorrar(`¿Borras ${que}?`, `${nombre} · ${enMoneda(x.monto, x.mon)} · ${fechaCorta(x.fecha)}`, ops);
}

/* ---------- hojas ---------- */
let hoja = {};
function abrir(titulo, html, acciones = {}) {
  hoja = acciones;
  $('#hoja').innerHTML = `<div><div class="r"><h1>${titulo}</h1><button class="x" data-a="cerrar" aria-label="Cerrar">${ico('x', 20)}</button></div>${html}</div>`;
  $('#hoja').classList.remove('anotar', 'bienv', 'guia');
  $('#hoja').hidden = false; $('#hoja').scrollTop = 0;
}
function cerrar() { $('#hoja').hidden = true; $('#hoja').innerHTML = ''; hoja = {}; }
const listo = t => { guardar(); cerrar(); pintar(); if (t && !bloqueado) aviso(t); };
const opciones = (l, sel) => l.map(x => `<option value="${esc(x.id)}" ${x.id === sel ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('');
const campo = (et, name, val = '', extra = '') => `<label>${et}<input name="${name}" value="${esc(val)}" ${extra}></label>`;
const dinero = (et, name, val) => campo(et, name, val || '', 'inputmode="numeric" autocomplete="off"');
const num = s => Number(String(s).replace(/\D/g, '').slice(0, 12)) || 0;

// formulario genérico
function formulario(titulo, campos, alGuardar, alBorrar, boton = 'Guardar') {
  let confirmado = false;
  abrir(titulo, `<form class="col">${campos}<button class="btn prin">${boton}</button>${alBorrar ? `<button type="button" class="g btn rosa bor" data-a="borrar">${ico('basura', 17)}Borrar</button>` : ''}</form>`, {
    enviar: f => alGuardar(Object.fromEntries(new FormData(f))),
    borrar: b => { if (typeof alBorrar === 'string') return pedirBorrar(alBorrar); if (!confirmado) { confirmado = true; b.textContent = 'Toca otra vez para confirmar'; return; } alBorrar(); }
  });
}

// anotar gasto, ingreso o transferencia
function anotar(tipo, id) {
  const previo = D.movimientos.find(x => x.id === id);
  if (previo && previo.tipo === 'ahorro') return compraUsd(id);
  const x = previo ? {...previo} : {tipo, monto: 0, mon: ui.mon || D.monederos[0].id, cat: '', nota: '', fecha: ui.mes === mesDe(hoy()) ? hoy() : ui.mes + '-01'};
  if (x.tipo === 'transfer' && !x.destino) x.destino = D.monederos.find(w => w.id !== x.mon).id;
  let confirmado = false;
  // lo tecleado se guarda como texto para poder escribir centavos de dólar
  let tecleado = x.monto ? String(x.monto).replace('.', ',') : '';
  const textoMonto = () => { if (!esUsd(x.mon)) return plata(x.monto); const [e, d] = tecleado.split(','); return 'US$' + Number(e || 0).toLocaleString('es-AR', {useGrouping: 'always'}) + (d === undefined ? '' : ',' + d); };
  const cruzada = () => x.tipo === 'transfer' && esUsd(x.mon) !== esUsd(x.destino);
  // lo ya guardado no cambia de moneda, y lo de tarjetas o de otras personas es siempre en pesos
  const permitido = (key, w) => !previo || (w.moneda === 'USD') === esUsd(previo[key]);
  const ligado = previo && (D.semanales.some(w => [...Object.values(w.pagos).flat(), ...Object.values(w.cobros)].includes(id)) || D.compras.some(c => [...Object.values(c.pagos), ...Object.values(c.cobros)].includes(id)) || D.fijos.some(f => Object.values(f.pagos).includes(id)) || D.deudas.some(d => d.pagos.some(p => p.mov === id)));
  const dibujar = () => {
    const t = x.tipo, titulo = (previo ? 'Editar ' : t === 'transfer' ? '' : 'Nuevo ') + (t === 'transfer' ? (previo ? 'transferencia' : 'Transferir') : t);
    const botones = (key) => `<div class="varios">${D.monederos.filter(w => permitido(key, w)).map(w => `<button class="g chip ${x[key] === w.id ? 'sel' : ''}" data-a="wm" data-k="${key}" data-v="${esc(w.id)}">${esc(w.nombre)}</button>`).join('')}</div>`;
    const arriba = $('#hoja .cats') ? $('#hoja .cats').scrollTop : 0;
    abrir(titulo, `<div class="g monto r"><div class="m">Monto</div><div class="grande ${t === 'ingreso' ? 'verde' : t === 'gasto' ? 'rosa' : ''}" id="monto">${textoMonto()}</div></div>
    <div class="m">${t === 'ingreso' ? 'Entra en' : t === 'gasto' ? 'Sale de' : 'Desde'}</div>${botones('mon')}
    ${t === 'transfer' ? `<div class="m">Hacia</div>${botones('destino')}${cruzada() ? `<label>Cuánto llega en ${esUsd(x.destino) ? 'dólares' : 'pesos'}<input id="recibe" inputmode="decimal" autocomplete="off" value="${x.recibe ? String(x.recibe).replace('.', ',') : ''}"></label>` : ''}` : `<div class="m">${t === 'ingreso' ? 'De dónde viene' : 'Categoría'}</div><div class="cats">${D.categorias.filter(c => c.tipo === t && (enTemporada(c, x.fecha) || c.id === x.cat)).map(c => `<button class="g ${x.cat === c.id ? 'sel' : ''}" data-a="elegir" data-v="${esc(c.id)}"><i style="color:${fuerte(c.color)}">${icono(c, 22)}</i>${esc(c.nombre)}</button>`).join('')}<button class="g" data-a="crear"><i>${ico('mas', 22)}</i>Crear</button>${t === 'gasto' && !previo && !esUsd(x.mon) ? `<button class="g contarjeta" data-a="tarjetazo"><i>${ico('tarjeta', 22)}</i>Con tarjeta</button>` : ''}</div>`}
    <div class="dos"><input type="date" id="fecha" value="${x.fecha}" aria-label="Fecha"><input id="nota" placeholder="Nota (opcional)" maxlength="60" value="${esc(x.nota)}"></div>
    <div class="g teclas">${['1','2','3','4','5','6','7','8','9',esUsd(x.mon) ? ',' : '00','0','⌫'].map(k => `<button data-a="tecla" data-v="${k}">${k}</button>`).join('')}</div>
    <div class="r pie">${previo ? `<button class="g btn rosa" data-a="borrar">Borrar</button>` : ''}<button class="btn prin" data-a="ok">Guardar</button></div>`, acc);
    $('#hoja').classList.add('anotar');
    $('#fecha').onchange = () => { leer(); const c = D.categorias.find(c => c.id === x.cat); if (c && !enTemporada(c, x.fecha)) x.cat = ''; dibujar(); };
    if ($('#hoja .cats')) $('#hoja .cats').scrollTop = arriba;
  };
  const leer = () => { x.nota = $('#nota').value.trim(); x.fecha = $('#fecha').value || x.fecha; if ($('#recibe')) x.recibe = decimal($('#recibe').value); };
  const acc = {
    tecla: (b) => {
      const k = b.dataset.v;
      let s = k === '⌫' ? tecleado.slice(0, -1) : tecleado + (k === ',' && !tecleado ? '0,' : k);
      if (s.length <= 12 && /^\d*(,\d{0,2})?$/.test(s)) tecleado = s.replace(/^0+(?=\d)/, '');
      x.monto = Number(tecleado.replace(',', '.')) || 0; $('#monto').textContent = textoMonto();
    },
    wm: b => { leer(); const k = b.dataset.k; const antes = [x.mon, x.destino].map(esUsd).join(); x[k] = b.dataset.v; if (x.tipo === 'transfer' && x.mon === x.destino) x[k === 'mon' ? 'destino' : 'mon'] = D.monederos.find(w => w.id !== b.dataset.v).id; if ([x.mon, x.destino].map(esUsd).join() !== antes) delete x.recibe; if (!esUsd(x.mon)) { x.monto = Math.round(x.monto); tecleado = x.monto ? String(x.monto) : ''; } dibujar(); },
    elegir: b => { leer(); x.cat = b.dataset.v; dibujar(); },
    tarjetazo: () => editarCompra(null, x.monto),
    crear: () => { leer(); editarCat(null, x.tipo, nueva => { if (nueva) x.cat = nueva; dibujar(); }); },
    ok: () => {
      leer();
      if (!x.monto) return aviso('Escribe el monto');
      if (cruzada() && !x.recibe) return aviso('Escribe cuánto llega');
      if (!cruzada()) delete x.recibe;
      if (previo && !esUsd(x.mon) && ligado) x.monto = Math.round(x.monto);
      if (x.tipo !== 'transfer' && !x.cat) return aviso(x.tipo === 'ingreso' ? 'Elige de dónde viene' : 'Elige una categoría');
      if (previo) {
        const deuda = D.deudas.find(d => d.pagos.some(p => p.mov === id));
        if (deuda) { const pago = deuda.pagos.find(p => p.mov === id); if (x.monto > deuda.monto - suma(deuda.pagos) + pago.monto) return aviso('Ese monto supera la deuda'); pago.monto = x.monto; }
        if (!cruzada()) delete previo.recibe;
        Object.assign(previo, x);
      } else D.movimientos.push({...x, id: uid(), creado: Date.now()});
      ui.mes = mesDe(x.fecha);
      listo('Guardado');
    },
    borrar: b => {
      if (!confirmado) { confirmado = true; b.textContent = ligado ? 'Se desmarcará el pago. Toca para confirmar' : 'Toca otra vez para confirmar'; return; }
      conDeshacer('Borrado', () => quitarMov(id));
    }
  };
  dibujar();
}

function editarCat(id, tipo, volver) {
  const c = D.categorias.find(c => c.id === id) || {tipo, nombre: '', emo: '⭐', color: '#ff85b0', limite: 0};
  const usada = id && (D.movimientos.some(x => x.cat === id) || D.fijos.some(f => f.cat === id) || D.compras.some(c => c.cat === id) || D.semanales.some(w => w.cat === id));
  formulario(id ? 'Editar categoría' : 'Nueva categoría',
    campo('Nombre', 'nombre', c.nombre, 'required maxlength="24"') + campo('Icono (un emoji)', 'emo', c.emo, 'maxlength="8"') +
    campo('Color', 'color', c.color, 'type="color"') + (c.tipo === 'gasto' ? dinero('Límite por mes (opcional)', 'limite', c.limite) : ''),
    v => {
      if (!v.nombre.trim()) return aviso('Escribe un nombre');
      const datos = {nombre: v.nombre.trim(), emo: v.emo.trim() || '⭐', color: v.color, limite: num(v.limite || '')};
      let nid = id;
      if (id) Object.assign(c, datos); else { nid = uid(); D.categorias.push({id: nid, tipo: c.tipo, ...datos}); }
      guardar();
      if (volver) volver(nid); else listo('Categoría guardada');
    },
    id ? () => {
      if (usada) return aviso('Tiene movimientos o pagos fijos. Cámbialos antes de borrarla');
      D.categorias = D.categorias.filter(x => x.id !== id); listo('Categoría borrada');
    } : null);
  if (volver) hoja.cerrar = () => volver(null);
}

function editarMeta(id) {
  const g = D.metas.find(g => g.id === id) || {nombre: '', objetivo: 0, fecha: ''};
  formulario(id ? 'Editar meta' : 'Nueva meta',
    campo('Para qué ahorras', 'nombre', g.nombre, 'required maxlength="40"') + dinero('Cuánto quieres juntar', 'objetivo', g.objetivo) + campo('Fecha ideal (opcional)', 'fecha', g.fecha, 'type="date"'),
    v => {
      if (!v.nombre.trim() || !num(v.objetivo)) return aviso('Completa el nombre y el monto');
      const d = {nombre: v.nombre.trim(), objetivo: num(v.objetivo), fecha: v.fecha};
      if (id) Object.assign(g, d); else D.metas.push({id: uid(), aportes: [], ...d});
      listo('Meta guardada');
    },
    id ? () => { D.metas = D.metas.filter(x => x.id !== id); listo('Meta borrada'); } : null);
}
function aportar(id, signo) {
  const g = D.metas.find(g => g.id === id);
  formulario(signo > 0 ? 'Apartar ahorro' : 'Retirar ahorro',
    dinero('Monto', 'monto') + `<label>${signo > 0 ? 'Desde' : 'Devolver a'}<select name="mon">${opciones(enPesos(), ui.mon)}</select></label>`,
    v => {
      const n = num(v.monto); if (!n) return aviso('Escribe el monto');
      const enMeta = suma(g.aportes.filter(a => a.mon === v.mon));
      if (signo > 0 && n > saldo(v.mon) - apartado(v.mon)) return aviso('Solo tienes libre ' + plata(Math.max(0, saldo(v.mon) - apartado(v.mon))));
      if (signo < 0 && n > enMeta) return aviso('De ese monedero hay apartado ' + plata(enMeta));
      g.aportes.push({monto: n * signo, mon: v.mon, fecha: hoy()}); listo(signo > 0 ? '¡Bien! Ahorro apartado' : 'Ahorro retirado');
    });
}

function editarFijo(id) {
  const f = D.fijos.find(f => f.id === id) || {nombre: '', monto: 0, dia: 1, mon: D.monederos[0].id, cat: 'servicios'};
  formulario(id ? 'Editar pago fijo' : 'Nuevo pago fijo',
    campo('Nombre', 'nombre', f.nombre, 'required maxlength="40"') + dinero('Monto aproximado', 'monto', f.monto) + campo('Día de vencimiento (1 a 31)', 'dia', f.dia, 'type="number" min="1" max="31"') +
    `<label>Se paga desde<select name="mon">${opciones(enPesos(), f.mon)}</select></label><label>Categoría<select name="cat">${opciones(D.categorias.filter(c => c.tipo === 'gasto'), f.cat)}</select></label>`,
    v => {
      if (!v.nombre.trim() || !num(v.monto)) return aviso('Completa el nombre y el monto');
      const d = {nombre: v.nombre.trim(), monto: num(v.monto), dia: Math.min(31, Math.max(1, num(v.dia))), mon: v.mon, cat: v.cat};
      if (id) Object.assign(f, d); else D.fijos.push({id: uid(), pagos: {}, ...d});
      listo('Pago fijo guardado');
    },
    id ? () => { D.fijos = D.fijos.filter(x => x.id !== id); listo('Pago fijo borrado. Lo ya pagado sigue en movimientos'); } : null);
}
function pagar(id) {
  const f = D.fijos.find(f => f.id === id), m = ui.mes, p = pagoDe(f, m);
  if (p) return anotar(p.tipo, p.id);
  formulario('Pagar ' + esc(f.nombre),
    dinero('Cuánto pagaste', 'monto', f.monto) + `<label>Desde<select name="mon">${opciones(enPesos(), f.mon)}</select></label>` + campo('Fecha del pago', 'fecha', m === mesDe(hoy()) ? hoy() : `${m}-01`, 'type="date" required'),
    v => {
      if (!num(v.monto) || !v.fecha) return aviso('Completa el monto y la fecha');
      const mid = uid();
      D.movimientos.push({id: mid, creado: Date.now(), tipo: 'gasto', monto: num(v.monto), mon: v.mon, cat: f.cat, nota: f.nombre, fecha: v.fecha});
      f.pagos[m] = mid; listo('Marcado como pagado');
    }, `fijo|${id}|${m}`, 'Marcar como pagado');
}

function editarDeuda(id, tipo) {
  const d = D.deudas.find(d => d.id === id) || {tipo, nombre: '', monto: 0, fecha: ''};
  formulario(d.tipo === 'medeben' ? 'Me deben' : 'Debo',
    campo(d.tipo === 'medeben' ? 'Quién y por qué' : 'A quién o qué', 'nombre', d.nombre, 'required maxlength="40"') + dinero('Monto total', 'monto', d.monto) + campo('Vence (opcional)', 'fecha', d.fecha, 'type="date"'),
    v => {
      if (!v.nombre.trim() || !num(v.monto)) return aviso('Completa el nombre y el monto');
      if (id && num(v.monto) < suma(d.pagos)) return aviso('Ya hay pagos por ' + plata(suma(d.pagos)));
      const n = {nombre: v.nombre.trim(), monto: num(v.monto), fecha: v.fecha};
      if (id) Object.assign(d, n); else D.deudas.push({id: uid(), tipo: d.tipo, pagos: [], ...n});
      listo('Guardado');
    },
    id ? () => { D.deudas = D.deudas.filter(x => x.id !== id); listo('Borrado. Los movimientos se conservan'); } : null);
}
function saldar(id) {
  const d = D.deudas.find(d => d.id === id), resta = d.monto - suma(d.pagos), cobro = d.tipo === 'medeben', tipo = cobro ? 'ingreso' : 'gasto';
  const cid = cobro ? 'cobros' : 'deudas';
  const sel = cobro ? 'otros' : cid;
  const cats = D.categorias.filter(c => c.tipo === tipo && enTemporada(c, hoy()));
  if (!cobro && !cats.some(c => c.id === cid)) cats.push({id: cid, nombre: 'Deudas'});
  formulario(cobro ? 'Registrar cobro' : 'Registrar pago',
    dinero('Monto (puede ser una parte)', 'monto', resta) + `<label>${cobro ? 'Entra en' : 'Sale de'}<select name="mon">${opciones(enPesos(), ui.mon)}</select></label><label>Categoría<select name="cat">${opciones(cats, sel)}</select></label>`,
    v => {
      const n = num(v.monto); if (!n || n > resta) return aviso('Escribe un monto hasta ' + plata(resta));
      if (v.cat === 'deudas' && !D.categorias.some(c => c.id === 'deudas')) D.categorias.push({id: 'deudas', tipo: 'gasto', nombre: 'Deudas', emo: '💳', color: '#ff6b8a', limite: 0});
      const mid = uid();
      D.movimientos.push({id: mid, creado: Date.now(), tipo, monto: n, mon: v.mon, cat: v.cat, nota: d.nombre, fecha: hoy()});
      d.pagos.push({monto: n, mov: mid}); listo(n === resta ? 'Deuda saldada' : 'Registrado');
    }, `deuda|${id}`);
}

function editarMonedero(id) {
  const w = D.monederos.find(w => w.id === id) || {nombre: '', img: 'moneda', inicial: 0};
  const enUso = id && (D.movimientos.some(x => x.mon === id || x.destino === id) || D.metas.some(g => g.aportes.some(a => a.mon === id)) || D.fijos.some(f => f.mon === id));
  // las tarjetas y los pagos necesitan al menos un monedero en pesos
  const unicoPesos = id && w.moneda !== 'USD' && enPesos().length === 1;
  formulario(id ? 'Editar monedero' : 'Nuevo monedero', campo('Nombre', 'nombre', w.nombre, 'required maxlength="20"') + `<label>Moneda<select name="moneda">${opciones([{id: 'ARS', nombre: 'Pesos'}, {id: 'USD', nombre: 'Dólares'}], w.moneda || 'ARS')}</select></label>` + campoDec('Saldo inicial (lo que tenías al empezar)', 'inicial', w.inicial) +
    `<label>Icono<select name="img">${opciones([['cartera','Billetera'],['maletin','Maletín'],['moneda','Moneda'],['corazon','Corazón'],['mancuerna','Mancuerna'],['cerdito','Cerdito'],['billetera','Ícono de la app']].map(([id, nombre]) => ({id, nombre})), w.img)}</select></label>`,
    v => { if (!v.nombre.trim()) return aviso('Escribe un nombre'); const usd = v.moneda === 'USD';
      if (id && usd !== (w.moneda === 'USD')) {
        if (enUso) return aviso('Ya tiene registros. Crea un monedero nuevo en esa moneda');
        if (usd && unicoPesos) return aviso('Necesitas al menos un monedero en pesos');
      }
      const d = {nombre: v.nombre.trim(), inicial: usd ? decimal(v.inicial) : Math.round(decimal(v.inicial)), img: v.img, moneda: v.moneda}; if (id) Object.assign(w, d); else D.monederos.push({id: uid(), ...d}); listo('Monedero guardado'); },
    id && D.monederos.length > 1 ? () => {
      if (enUso) return aviso('Tiene movimientos, metas o pagos fijos. No se puede borrar');
      if (unicoPesos) return aviso('Necesitas al menos un monedero en pesos');
      D.monederos = D.monederos.filter(x => x.id !== id); if (ui.mon === id) ui.mon = ''; listo('Monedero borrado');
    } : null);
}

function detalle(cid) {
  const l = ordenados(delMes(ui.mes).filter(x => x.cat === cid && (!ui.mon || x.mon === ui.mon)));
  abrir(esc(cat(cid).nombre), `<div class="m">${nombreMes(ui.mes)} · ${vista(suma(l))}</div><div class="g caja col">${l.map(filaMov).join('')}</div>`);
}

async function exportar() {
  const {dispositivo, push, sincro, ...resto} = D;
  const copia = JSON.stringify({...resto, respaldo: hoy()});
  const nombre = `russ-wallet-copia-${hoy()}.json`;
  const archivo = new File([copia], nombre, {type: 'application/json'});
  try {
    if (navigator.canShare && navigator.canShare({files: [archivo]}) && matchMedia('(pointer:coarse)').matches) await navigator.share({files: [archivo]});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  } catch (e) { if (e.name !== 'AbortError') aviso('No se pudo guardar la copia'); return; }
  D.respaldo = hoy(); guardar(); pintar();
}
function importar() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = async () => {
    let n;
    try { n = JSON.parse(await i.files[0].text()); } catch (e) {}
    if (!valido(n)) return aviso('Ese archivo no es una copia de Russ Wallet');
    abrir('Restaurar copia', `<div class="g caja">La copia tiene ${n.movimientos.length} movimientos. Reemplaza todo lo que hay ahora en este celular.</div><button class="btn prin" data-a="si">Sí, restaurar</button>`,
      {si: () => { D = conCelular(completar(n)); bloqueado = false; ui.mon = ''; listo('Copia restaurada'); }});
  };
  i.click();
}

/* ---------- ahorro en dólares ---------- */
// admite "1.485,50", "1485.5" y "1.500"
function decimal(s) {
  const t = String(s).replace(/[^\d.,]/g, ''), m = t.match(/[.,](\d{1,2})$/);
  const entero = (m ? t.slice(0, m.index) : t).replace(/\D/g, '').slice(0, 12);
  return Number(entero + (m ? '.' + m[1] : '')) || 0;
}
const centavos = n => Math.round(n * 100) / 100;
const numero = n => n.toLocaleString('es-AR', {maximumFractionDigits: 2, useGrouping: 'always'});
const dolar = n => { const v = Math.abs(centavos(n)); return (centavos(n) < 0 ? '−' : '') + 'US$' + v.toLocaleString('es-AR', {minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2, useGrouping: 'always'}); };
const pesos = n => '$' + numero(n);
const campoDec = (et, name, val) => campo(et, name, val ? numero(val).replace(/\./g, '') : '', 'inputmode="decimal" autocomplete="off"');
const comprasUsd = () => D.movimientos.filter(x => x.tipo === 'ahorro');
const cobradoUsd = p => centavos(suma(p.pagos, x => x.usd));
const pendienteUsd = p => centavos(p.usd - cobradoUsd(p));
const ahorroUsd = () => centavos(D.dolares.inicial + suma(comprasUsd(), x => x.usd) + suma(D.dolares.sumas, x => x.usd) + suma(D.dolares.deben, cobradoUsd));

function vDolares() {
  const d = D.dolares;
  if (!d) return `<button class="g caja fila" data-a="dolares"><span class="emo" style="${tinte('#1f9d63')}">${ico('billete', 19)}</span><span class="txt"><b>Ahorro en dólares</b><span class="m">Toca para empezar</span></span>${flecha()}</button>`;
  const tengo = ahorroUsd(), p = Math.floor(tengo * 100 / d.meta);
  const porCobrar = centavos(suma(d.deben.filter(x => pendienteUsd(x) > 0), pendienteUsd));
  const falta = centavos(d.meta - tengo - porCobrar), vencida = d.fecha && d.fecha < hoy();
  const meses = d.fecha ? mesesHasta(d.fecha) : 1;
  // una sola cifra grande; lo demás vive en "Ver más"
  let plan;
  if (tengo >= d.meta) plan = '<span class="verde"><b>Meta cumplida</b></span>';
  else if (falta <= 0) plan = 'Cuando te paguen llegas a tu meta';
  else plan = `Te faltan ${dolar(falta)}${vencida ? ' · la fecha ya pasó' : meses > 1 ? ` · ${dolar(Math.ceil(falta / meses))} por mes` : ''}`;
  return `<div class="g caja col dolares"><div class="r dcab"><span class="tnom"><span class="emo" style="${tinte('#1f9d63')}">${ico('billete', 18)}</span><span>Ahorro en dólares</span></span><button class="vermas" data-a="sub" data-v="usd">Ver más</button></div>
    <div class="usd">${dolar(tengo)}</div>
    <div class="r m"><span>de ${dolar(d.meta)}</span><b class="verde">${p}%</b></div>${barra(p, '#1f9d63')}
    <div class="m">${plan}</div>
    <button class="btn verdeb" data-a="comprausd">${ico('mas', 16)}Compré dólares</button></div>`;
}

function vDolaresDetalle() {
  const d = D.dolares;
  const deben = d.deben.filter(x => pendienteUsd(x) > 0);
  const historial = [
    ...comprasUsd().map(x => ({...x, accion: 'editar', titulo: 'Compraste', detalle: plata(x.monto)})),
    ...d.sumas.map(x => ({...x, accion: 'sumausd', titulo: 'Sumaste', detalle: x.nota})),
    ...d.deben.flatMap(x => x.pagos.map(g => ({...g, id: x.id, accion: 'dedolar', titulo: x.persona + ' te pagó', detalle: ''})))].sort((a, b) => b.fecha.localeCompare(a.fecha));
  return `<button class="volver" data-a="sub" data-v="">${ico('izq', 18)}Metas</button>${titulo('Ahorro en dólares')}
  <button class="m editusd" data-a="dolares">Meta ${dolar(d.meta)}${d.fecha ? ' para el ' + fechaCorta(d.fecha) : ''} · <span class="fuc">editar</span></button>
  ${deben.length ? `<div class="grupo">Te deben</div><div class="g caja col">${deben.map(x => `<div class="fila">${avatar(x.persona)}<button class="txt" data-a="dedolar" data-v="${esc(x.id)}"><span>${esc(x.persona)}</span>${x.pagos.length ? `<span class="m">de ${dolar(x.usd)}</span>` : ''}</button><b class="num verde">${dolar(pendienteUsd(x))}</b><button class="g mini" data-a="cobrarusd" data-v="${esc(x.id)}">Cobrar</button></div>`).join('')}</div>` : ''}
  ${historial.length ? `<div class="grupo">Movimientos</div><div class="g caja col">${historial.map(x => `<button class="fila" data-a="${x.accion}" data-v="${esc(x.id)}"><span class="txt"><span>${esc(x.titulo)}</span><span class="m">${fechaCorta(x.fecha)}${x.detalle ? ' · ' + esc(x.detalle) : ''}</span></span><b class="num verde">+${dolar(x.usd)}</b></button>`).join('')}</div>` : ''}
  <div class="grupo">Otras formas de sumar</div><div class="g caja col">
    <button class="fila" data-a="sumausd"><span class="emo" style="${tinte('#1f9d63')}">${ico('mas', 18)}</span><span class="txt"><span>Sumé dólares</span><span class="m">Sin usar pesos: un regalo, un pago</span></span>${flecha()}</button>
    <button class="fila" data-a="dedolar"><span class="emo" style="${tinte('#1f9d63')}">${ico('pasar', 18)}</span><span class="txt"><span>Me deben dólares</span></span>${flecha()}</button></div>`;
}

function editarDolares() {
  const d = D.dolares || {inicial: 0, meta: 0, fecha: hoy().slice(0, 4) + '-12-31'};
  formulario(D.dolares ? 'Editar ahorro' : 'Ahorro en dólares',
    campoDec(D.dolares ? 'Saldo inicial en dólares (sin lo que sumaste después)' : 'Cuántos dólares tienes hoy', 'inicial', d.inicial) + campoDec('Meta en dólares', 'meta', d.meta) + campo('Para cuándo', 'fecha', d.fecha, 'type="date"'),
    v => {
      if (!decimal(v.meta)) return aviso('Escribe tu meta');
      D.dolares = {deben: [], sumas: [], ...D.dolares, inicial: decimal(v.inicial), meta: decimal(v.meta), fecha: v.fecha};
      listo('Guardado');
    });
}

function compraUsd(id) {
  const previo = D.movimientos.find(x => x.id === id);
  const x = previo || {monto: 0, cotiz: 0, mon: ui.mon || D.monederos[0].id, fecha: hoy()};
  formulario(previo ? 'Editar compra de dólares' : 'Compré dólares',
    dinero('Cuántos pesos gastaste', 'monto', x.monto) + campoDec('A cuánto el dólar', 'cotiz', x.cotiz) +
    `<div class="g caja col"><div class="r"><span>Sumas a tu ahorro</span><b class="verde" id="usd" style="font-size:24px"></b></div><div class="m">Los pesos salen del monedero como ahorro, no como gasto</div></div><label>Desde<select name="mon">${opciones(enPesos(), x.mon)}</select></label>` + campo('Fecha', 'fecha', x.fecha, 'type="date" required'),
    v => {
      const monto = num(v.monto), cotiz = decimal(v.cotiz), usd = cotiz ? centavos(monto / cotiz) : 0;
      if (!monto || !usd) return aviso('Completa los pesos y la cotización');
      const m = {tipo: 'ahorro', cat: '_ahorro', monto, cotiz, usd, mon: v.mon, fecha: v.fecha, nota: ''};
      if (previo) Object.assign(previo, m); else D.movimientos.push({id: uid(), creado: Date.now(), ...m});
      ui.mes = mesDe(v.fecha); listo(`Sumaste ${dolar(usd)}`);
    },
    previo ? () => { D.movimientos = D.movimientos.filter(m => m.id !== id); listo('Compra borrada. Los pesos volvieron al monedero'); } : null);
  vistaPrevia();
}

// dólares que llegan sin cambiar pesos: un pago, un regalo, ahorros que ya tenías
function sumarUsd(id) {
  const previo = D.dolares.sumas.find(x => x.id === id), x = previo || {usd: 0, nota: '', fecha: hoy()};
  formulario(previo ? 'Editar dólares sumados' : '💵 Sumé dólares',
    campoDec('Cuántos dólares', 'usd', x.usd) + campo('De dónde vienen (opcional)', 'nota', x.nota, 'maxlength="40"') + campo('Fecha', 'fecha', x.fecha, 'type="date" required') + '<div class="m">Se suman a tu ahorro en dólares. No toca tus pesos</div>',
    v => {
      const usd = decimal(v.usd); if (!usd) return aviso('Escribe cuántos dólares');
      const n = {usd, nota: v.nota.trim(), fecha: v.fecha};
      if (previo) Object.assign(previo, n); else D.dolares.sumas.push({id: uid(), ...n});
      listo(previo ? 'Guardado' : `Sumaste ${dolar(usd)}`);
    },
    previo ? () => { D.dolares.sumas = D.dolares.sumas.filter(s => s.id !== id); listo('Borrado'); } : null);
}

function editarDeudaUsd(id) {
  const p = D.dolares.deben.find(p => p.id === id) || {persona: '', usd: 0, pagos: []};
  formulario(id ? 'Editar deuda en dólares' : 'Me deben dólares',
    campo('Quién', 'persona', p.persona, 'required maxlength="30"') + campoDec('Cuántos dólares en total', 'usd', p.usd) +
    (p.pagos.length ? `<div class="g caja col">${p.pagos.map(g => `<div class="r"><span>Pagó el ${fechaCorta(g.fecha)}</span><b>${dolar(g.usd)}</b></div>`).join('')}</div><button type="button" class="g btn mini" data-a="deshacer">Deshacer el último pago</button>` : ''),
    v => {
      const usd = decimal(v.usd);
      if (!v.persona.trim() || !usd) return aviso('Completa quién y cuánto');
      if (usd < cobradoUsd(p)) return aviso('Ya te pagó ' + dolar(cobradoUsd(p)));
      const n = {persona: v.persona.trim(), usd};
      if (id) Object.assign(p, n); else D.dolares.deben.push({id: uid(), pagos: [], ...n});
      listo('Guardado');
    },
    id ? () => { D.dolares.deben = D.dolares.deben.filter(x => x.id !== id); listo('Borrado'); } : null);
  hoja.deshacer = () => { p.pagos.pop(); listo('Pago deshecho'); };
}

function cobrarUsd(id) {
  const p = D.dolares.deben.find(p => p.id === id), resta = pendienteUsd(p);
  formulario('Cobro de ' + esc(p.persona),
    campoDec('Dólares que te pagó (puede ser una parte)', 'usd', resta) + campo('Fecha', 'fecha', hoy(), 'type="date" required') + '<div class="m">Se suma a tu ahorro en dólares. No toca tus pesos</div>',
    v => {
      const usd = decimal(v.usd); if (!usd || usd > resta) return aviso('Escribe un monto hasta ' + dolar(resta));
      p.pagos.push({usd, fecha: v.fecha}); listo(`Sumaste ${dolar(usd)}`);
    });
}

/* ---------- eventos ---------- */
/* ---------- avisos al celular (mismo sistema de avisos que Russ Trainer) ---------- */
const FN = 'https://yarqttoduryzhinnxgio.supabase.co/functions/v1/russ-wallet';
const AV_TIPOS = [
  ['tarjetas', 'tarjeta', 'Tarjetas por vencer', '3 días antes y el día que vence', '#d81b72'],
  ['fijos', 'pin', 'Pagos fijos', 'El día que vencen', '#e02d3c'],
  ['deben', 'persona', 'Te deben', 'El día antes de que venza', '#1f9d63'],
  ['semanales', 'calendario', 'Pagos semanales', 'El día antes', '#c08a14'],
  ['gastos', 'luna', 'Anotar los gastos del día', 'Todos los días a las 21:00', '#7a5bd6']
];
const esIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent || '');
const instalada = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
function pushEstado() {
  if (PRUEBA) return 'prueba';
  const hay = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!hay) return esIphone() && !instalada() ? 'iphone' : 'sin-soporte';
  if (Notification.permission === 'denied') return 'bloqueado';
  return D.push && Notification.permission === 'granted' ? 'activo' : 'apagado';
}
// la copia restaurada o los datos de ejemplo conservan la conexión de avisos de este celular
function conCelular(n) { n.dispositivo = D.dispositivo; n.push = D.push; n.sincro = null; return n; }
const mayus = t => t[0].toUpperCase() + t.slice(1);
// momento exacto (en la hora del celular) de un día y una hora "HH:MM"
const alas = (f, hhmm) => { const [h, m] = String(hhmm || '10:00').split(':').map(Number); const d = new Date(f + 'T00:00'); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); };

/* los avisos de los próximos 31 días, según lo anotado en este celular */
function listaAvisos(ahora = Date.now()) {
  const a = D.avisos, r = [], f0 = hoy(), fin = sumarDias(f0, 31), meses = [mesDe(f0), moverMes(mesDe(f0), 1)];
  const poner = (id, f, hora, titulo, cuerpo) => { const c = alas(f, hora); if (f <= fin && c > ahora) r.push({id, cuando: new Date(c).toISOString(), titulo, cuerpo}); };
  if (a.tarjetas) D.tarjetas.forEach(t => meses.forEach(m => {
    const f = vencDe(t, m); if (!f || f < f0) return;
    const debe = sumaPD(delResumen(m, pagada).filter(q => q.c.tarjeta === t.id && !pagada(q)));
    if (!hayPD(debe)) return;
    poner(`tarj|${t.id}|${m}|3`, sumarDias(f, -3), a.hora, `💳 TARJETA · ${t.nombre} vence en 3 días`, `${mayus(diaDe(f))} ${+f.slice(8)} · ${textoPD(debe)} por pagar`);
    poner(`tarj|${t.id}|${m}|0`, f, a.hora, `💳 TARJETA · Hoy vence ${t.nombre}`, `${textoPD(debe)} por pagar`);
  }));
  if (a.fijos) D.fijos.forEach(x => meses.forEach(m => {
    if (pagoDe(x, m) || saltado(x, m)) return;
    poner(`fijo|${x.id}|${m}`, `${m}-${pad(Math.min(x.dia, +finDeMes(m).slice(8)))}`, a.hora, `${momento(a.hora).join(' ')} · Hoy vence ${x.nombre}`, `${plata(x.monto)} · toca para marcarlo pagado`);
  }));
  if (a.deben) {
    const grupos = {};
    teDeben(fin).filter(x => x.fecha && x.fecha > f0 && x.monto > 0).forEach(x => (grupos[x.quien + '|' + x.fecha] = grupos[x.quien + '|' + x.fecha] || []).push(x));
    Object.entries(grupos).forEach(([k, l]) => {
      const {quien, fecha, origen, detalle} = l[0];
      const total = textoPD({p: suma(l.filter(x => !x.usd)), u: centavos(suma(l.filter(x => x.usd)))});
      const cuerpo = l.length > 1 ? `${l.map(x => x.detalle).join(', ')} · vence mañana` : origen === 'Deuda' ? 'Lo anotaste en Me deben · vence mañana' : `${detalle} · ${origen} vence mañana`;
      poner(`deben|${k}`, sumarDias(fecha, -1), a.hora, `🤝 TE DEBEN · ${quien} te debe ${total}`, cuerpo);
    });
  }
  if (a.semanales) D.semanales.forEach(w => fechasSem(w, fin).forEach(f => {
    if (f <= f0 || semPagado(w, f)) return;
    poner(`sem|${w.id}|${f}`, sumarDias(f, -1), a.hora, `🗓️ SEMANAL · Mañana: ${w.nombre}`, `${plata(w.monto)}${conQuien(w, f) ? ` · ${w.persona} pone ${plata(w.parte)}` : ''}`);
  }));
  if (a.gastos) for (let i = 0; i <= 31; i++) { const f = sumarDias(f0, i); poner(`gasto|${f}`, f, '21:00', '🌙 CIERRE DEL DÍA · ¿Anotaste los gastos de hoy?', 'Toca para anotar'); }
  return r.sort((x, y) => x.cuando.localeCompare(y.cuando)).slice(0, 300);
}

function cajaAvisos() {
  const e = pushEstado(), a = D.avisos, error = e === 'activo' && D.sincro && D.sincro.error;
  const estado = {activo: 'Activados en este celular', apagado: 'Apagados en este celular', iphone: 'En iPhone, primero agrega la app a la pantalla de inicio', bloqueado: 'Bloqueados en la configuración del celular', 'sin-soporte': 'Este navegador no permite avisos', prueba: 'En la copia de prueba no se activan'}[e];
  const tog = on => `<span class="tog${on ? ' on' : ''}" role="switch" aria-checked="${on}"></span>`;
  const fila = (accion, v, ic, color, t, s, der) => `<button class="fila" data-a="${accion}" data-v="${v}"><span class="emo" style="${tinte(color)}">${ico(ic, 19)}</span><span class="txt"><span>${t}</span>${s ? `<span class="m${accion === 'avisos' && e === 'activo' && !error ? ' verde' : error && accion === 'avisos' ? ' rojo' : ''}">${s}</span>` : ''}</span>${der}</button>`;
  return `<h2 class="grupo" id="avisos">Avisos al celular <span class="nuevo">NUEVO</span></h2>
  <div class="g caja col">${fila('avisos', '', 'campana', '#d81b72', 'Avisos al celular', error ? 'No se pudieron poner al día. Se vuelve a intentar cuando tengas internet.' : estado, tog(e === 'activo'))}${fila('avhora', '', 'reloj', '#7d7479', 'Hora de los avisos', '', `<b class="fuc">${esc(a.hora)}</b>${flecha()}`)}</div>
  <div class="m etq">Qué te aviso</div>
  <div class="g caja col">${AV_TIPOS.map(([k, ic, t, s, col]) => fila('avtipo', k, ic, col, t, s, tog(a[k]))).join('')}</div>
  ${e === 'prueba' ? `<div class="g caja m">En la copia de prueba los avisos no llegan al celular. Cuando lo subamos a tu app, los activas aquí.</div><div class="g caja col">${fila('vistaavisos', '', 'lista', '#2f8fc0', 'Ver los avisos que te llegarían', 'Con los datos de ejemplo', flecha())}</div>`
    : e !== 'activo' && esIphone() ? '<div class="g caja m">En iPhone, primero agrega Russ Wallet a la pantalla de inicio. Después tocas Activar.</div>' : ''}`;
}
function verAvisos() {
  const l = listaAvisos().slice(0, 40), dias = [];
  l.forEach(x => { const d = new Date(x.cuando), f = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; let g = dias.find(g => g.f === f); if (!g) dias.push(g = {f, l: []}); g.l.push({...x, h: `${pad(d.getHours())}:${pad(d.getMinutes())}`}); });
  abrir('Avisos que te llegarían', (dias.length ? dias.map(g => `<div class="m etq">${diaTitulo(g.f)}</div><div class="g caja col">${g.l.map(x => `<div class="fila"><span class="txt"><span><b>${esc(x.titulo)}</b></span><span class="m">${esc(x.h)} · ${esc(x.cuerpo)}</span></span></div>`).join('')}</div>`).join('') : '<div class="g caja m">Con lo que hay anotado no te llegaría ningún aviso en los próximos días.</div>') + '<button class="btn prin" data-a="cerrar">Entendido</button>');
}
function editarHoraAvisos() {
  formulario('Hora de los avisos', campo('Te aviso de tarjetas y pagos a las', 'hora', D.avisos.hora, 'type="time" required') + '<div class="m">El aviso de anotar los gastos sigue llegando a las 21:00</div>',
    v => { if (!/^\d{2}:\d{2}$/.test(v.hora || '')) return aviso('Elige la hora'); D.avisos.hora = v.hora; listo('Hora guardada'); });
}
function avisoToque() {
  const e = pushEstado();
  if (e === 'activo') return desactivarAvisos();
  if (e === 'apagado') return activarAvisos();
  aviso({prueba: 'En la copia de prueba no se activan. Abajo ves cuáles te llegarían.', iphone: 'En iPhone, primero agrega Russ Wallet a la pantalla de inicio desde Compartir', bloqueado: 'Están bloqueados. Permítelos en la configuración del celular, en Notificaciones', 'sin-soporte': 'Este navegador no permite avisos'}[e]);
}
const b64aBytes = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...b].map(c => c.charCodeAt(0))); };
async function llamar(cuerpo) {
  const r = await fetch(FN, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(cuerpo)});
  if (!r.ok) throw new Error('fn ' + r.status);
  return r.json();
}
function idDispositivo() {
  if (!/^[a-f0-9]{32}$/.test(D.dispositivo || '')) { const b = new Uint8Array(16); crypto.getRandomValues(b); D.dispositivo = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); guardar(true); }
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
    D.push = true; guardar(true);
    await sincronizar(true, 'probar');
    pintar(); aviso(D.sincro && !D.sincro.error ? 'Avisos activados. Te llegó uno de prueba.' : 'No se pudieron activar. Revisa tu conexión e intenta de nuevo.');
  } catch (e) { pintar(); aviso('No se pudieron activar los avisos. Revisa tu conexión e intenta de nuevo.'); }
  finally { activando = false; }
}
async function desactivarAvisos() {
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {}
  D.push = false; D.sincro = null; guardar(true); pintar(); aviso('Avisos apagados en este celular');
  try { await llamar({modo: 'borrar', id: idDispositivo()}); } catch (e) {}
}
const huellaDe = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length; };
var tSincro = null;
function pedirSincro() { clearTimeout(tSincro); tSincro = setTimeout(() => sincronizar(false), 700); }
// manda la lista de avisos a la función solo si cambió (o cada 6 horas)
async function sincronizar(forzar, modo) {
  if (pushEstado() !== 'activo') return;
  const repintar = () => { if (ui.tab === 'ajustes' && $('#hoja').hidden) pintar(); };
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (!sub) { D.push = false; guardar(true); repintar(); return; }
    const avisos = listaAvisos(), huella = huellaDe(sub.endpoint + JSON.stringify(avisos));
    const viejo = D.sincro && !D.sincro.error && D.sincro.huella === huella && Date.now() - D.sincro.t < 6 * 3600000;
    if (viejo && !forzar) return;
    await llamar({modo: modo || 'guardar', id: idDispositivo(), sub: sub.toJSON(), avisos});
    const antes = D.sincro && D.sincro.error;
    D.sincro = {huella, t: Date.now()}; guardar(true); if (antes) repintar();
  } catch (e) {
    const antes = D.sincro && D.sincro.error;
    D.sincro = {error: true, t: Date.now()}; guardar(true); if (!antes) repintar();
  }
}
// al tocar un aviso, la app se abre en la pantalla de ese pago
function abrirDesdeAviso(ir, v) {
  if (ir === 'tarjetas') { globales.tab('tarjetas'); if (/^\d{4}-\d{2}$/.test(v)) { ui.mesT = v; pintar(); } }
  else if (ir === 'pagar') { globales.tab('pagos'); ui.mes = mesDe(hoy()); pintar(); const f = D.fijos.find(x => x.id === v); if (f && !pagoDe(f, ui.mes)) pagar(f.id); }
  else if (ir === 'deben') { globales.tab('pagos'); if (porVencer().length) verPorVencer(); }
  else if (ir === 'pagos') globales.tab('pagos');
  else if (ir === 'gasto') anotar('gasto');
}

const globales = {
  tab: v => { ui.sub = ''; if (v === 'tarjetas') ui.mesT = delResumen(mesDe(hoy()), pagada).some(q => !pagada(q)) ? mesDe(hoy()) : moverMes(mesDe(hoy()), 1); ui.tab = v; cerrar(); pintar(); $('#vista').scrollTop = 0; },
  mes: v => { ui.mes = moverMes(ui.mes, +v); pintar(); },
  filtro: v => { ui.mon = ui.mon === v ? '' : v; pintar(); },
  tipo: v => { ui.tipo = v; pintar(); },
  nuevo: v => anotar(v), editar: v => anotar(null, v), detalle, resumen,
  meta: editarMeta, aporte: v => aportar(v, 1), retiro: v => aportar(v, -1),
  fijo: editarFijo, pagar, deuda: v => editarDeuda(v), nuevadeuda: v => editarDeuda(null, v), saldar,
  categoria: v => editarCat(v), nuevacat: v => editarCat(null, v), monedero: editarMonedero,
  exportar, importar,
  dolares: editarDolares, comprausd: () => compraUsd(), sumausd: sumarUsd, dedolar: v => editarDeudaUsd(v), cobrarusd: cobrarUsd,
  nuevacompra: () => editarCompra(), compra: v => editarCompra(v), tarjeta: editarTarjeta,
  pagarcuota: v => cuotaToque(v, false), cobrarcuota: v => cuotaToque(v, true), pagarresumen: pagarResumen, cobrarpersona: cobrarPersona,
  mest: v => { ui.mesT = moverMes(ui.mesT, +v); pintar(); },
  auto: () => { ui.tab = 'auto'; pintar(); }, automov: autoMov, autoconf: autoConf,
  autootra: () => autoMov('entra', null, 'otra'),
  autoeditar: id => autoMov(D.auto.movs.find(x => x.id === id).tipo, id),
  porvencer: verPorVencer, vence: editarVence,
  avisos: avisoToque, avhora: editarHoraAvisos, vistaavisos: verAvisos,
  avtipo: v => { if (!(v in D.avisos)) return; D.avisos[v] = !D.avisos[v]; guardar(); pintar(); },
  semanal: editarSemanal, sempagar, semcobrar, credito: editarCredito, credaporte, credrecibo, credpagar,
  vercredito: () => { const c = creditoAuto(); ui.tab = 'tarjetas'; ui.sub = ''; ui.mesT = mesDe(vencCred(c, cuotaActual(c))); pintar(); $('#vista').scrollTop = 1e5; },
  dia: () => { ui.tab = 'dia'; cerrar(); pintar(); $('#vista').scrollTop = 0; }, diaves: v => diaToque(v),
  borra: v => pedirBorrar(v), bop: v => { const o = menuB[+v]; cerrarMenu(); o.fn(); }, bno: () => cerrarMenu(), deshacer: () => deshacerBorrado(),
  guia: () => guiaIndice(),
  guiaayuda: v => { const i = GUIA.findIndex(g => g.id === v); i < 0 ? guiaIndice() : guiaTema(i); },
  sub: v => { ui.sub = v; pintar(); $('#vista').scrollTop = 0; },
  ira: v => { const e = document.getElementById(v); if (e) e.scrollIntoView({behavior: 'smooth', block: 'start'}); },
  verbien: () => bienvenida(true),
  demo: () => { D = conCelular(completar(demo())); ui.mes = mesDe(hoy()); ui.mon = ''; guardar(); pintar(); aviso('Listo, volvieron los datos de ejemplo'); },
  verotros: () => { ui.tab = 'tarjetas'; ui.sub = 'devolver'; ui.mesT = mesDe(hoy()); pintar(); $('#vista').scrollTop = 0; },
  vertarjetas: v => { ui.tab = 'tarjetas'; ui.sub = ''; ui.mesT = v; pintar(); },
  nombre: () => formulario('Tu nombre', campo('Nombre', 'nombre', D.nombre, 'required maxlength="20"'), v => { if (!v.nombre.trim()) return aviso('Escribe tu nombre'); D.nombre = v.nombre.trim(); listo('Guardado'); }),
  actualizar: () => { if (!swNuevo) return; acepto = true; swNuevo.postMessage('actualizar'); },
  despues: () => { $('#nueva').hidden = true; }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'actualizar' || a === 'despues' || a === 'deshacer' || b.closest('#menub')) return globales[a](b.dataset.v);
  if (a === 'cerrar') { if (hoja.cerrar) return hoja.cerrar(); cerrar(); if (!D.nombre) bienvenida(); return; }
  if (!$('#hoja').hidden && hoja[a]) return hoja[a](b);
  if (globales[a]) globales[a](b.dataset.v);
});
document.addEventListener('scroll', e => {
  const c = e.target; if (!c.classList || !c.classList.contains('carr')) return;
  const n = Math.round(c.scrollLeft / Math.max(1, c.clientWidth)); [...c.parentNode.querySelectorAll('.puntos i')].forEach((d, i) => d.classList.toggle('on', i === n));
}, true);
document.addEventListener('input', vistaPrevia);
document.addEventListener('submit', e => { e.preventDefault(); if (hoja.enviar) hoja.enviar(e.target); });
// si la app queda abierta y cambia el mes, avanzar sola
let mesActual = mesDe(hoy());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const m = mesDe(hoy()); if (m !== mesActual) { if (ui.mes === mesActual) ui.mes = m; mesActual = m; }
  if ($('#hoja').hidden) pintar();
  sincronizar(false);
});

// pantalla fija: sin zoom con dos dedos
['gesturestart','gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault(), {passive: false}));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});

pintar();
if (primeraVez) bienvenida();
else {
  const ir = /[?&]ir=([a-z]+)(?:&v=([^&#]*))?/.exec(location.search);
  if (ir) { try { history.replaceState(null, '', location.pathname); } catch (e) {} try { abrirDesdeAviso(ir[1], decodeURIComponent(ir[2] || '')); } catch (e) {} }
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
/* ---------- nuevas versiones ---------- */
let swNuevo = null, acepto = false;
function ofrecer(sw) { swNuevo = sw; $('#nueva').hidden = false; }
if (!PRUEBA && 'serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(reg => {
    const revisar = () => { if (reg.waiting && navigator.serviceWorker.controller) ofrecer(reg.waiting); };
    revisar();
    const seguir = sw => sw && sw.addEventListener('statechange', () => { if (sw.state === 'installed') revisar(); });
    seguir(reg.installing);
    reg.addEventListener('updatefound', () => seguir(reg.installing));
    const buscar = () => reg.update().catch(() => {});
    buscar();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { revisar(); buscar(); } });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (acepto) location.reload(); });
  if (D.push) sincronizar(false);
}
