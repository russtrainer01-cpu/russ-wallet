'use strict';
const KEY = 'russwallet-v1';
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

const valido = d => d && d.version === 1 && ['monederos','categorias','movimientos','metas','fijos','deudas'].every(k => Array.isArray(d[k])) && d.monederos.length > 0;

// quien ya usaba la app antes de las tarjetas conserva todo y recibe las suyas
const AGUINALDO = {id: 'aguinaldo', tipo: 'ingreso', nombre: 'Aguinaldo', emo: '🎁', color: '#7cc4ff', limite: 0, meses: [7, 12]};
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
  // apartado de dinero que se administra: solo para quien ya tenía el monedero de su emprendimiento original
  if (d.auto === undefined && d.monederos.some(w => w.id === 'trainer')) d.auto = {persona: '', semanal: 0, cuota: 0, gas: 0, movs: []};
  if (d.dolares && !d.dolares.sumas) d.dolares.sumas = [];
  const prestados = new Set(d.compras.filter(c => c.persona).flatMap(c => [...Object.values(c.pagos), ...Object.values(c.cobros)]));
  d.movimientos.forEach(x => { if (prestados.has(x.id)) x.ajeno = true; });
  // en los pagos semanales compartidos el dinero de la otra persona sí sale y entra del monedero
  const compartidos = new Set(d.semanales.flatMap(w => [...Object.values(w.pagos).flat(), ...Object.values(w.cobros)]));
  d.movimientos.forEach(x => { if (x.ajeno && compartidos.has(x.id)) x.caja = true; });
  return d;
}

let bloqueado = false, primeraVez = false;
function cargar() {
  let t = null;
  try { t = localStorage.getItem(KEY); } catch (e) { bloqueado = true; }
  if (!t) { primeraVez = !bloqueado; return inicial(); }
  try { const d = JSON.parse(t); if (valido(d)) return completar(d); } catch (e) {}
  bloqueado = true; // no pisar datos que no se pudieron leer
  return inicial();
}
let D = cargar();
let ui = {tab: 'inicio', mes: mesDe(hoy()), mon: '', tipo: 'gasto', mesT: '', vistaT: 'tarjeta'};

function guardar() {
  if (bloqueado) { aviso('No se pudo guardar en este navegador'); return; }
  try { localStorage.setItem(KEY, JSON.stringify(D)); }
  catch (e) { aviso('No se pudo guardar. Revisa el espacio del celular'); }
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
const textoOtros = n => n > 0 ? `🤝 De otros, sin pagar: <b>${plata(n)}</b>` : `🤝 Adelantaste: <b>${plata(-n)}</b>`;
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
function mesesHasta(fecha) {
  const a = new Date(), [y, m] = fecha.split('-').map(Number);
  return Math.max(1, (y - a.getFullYear()) * 12 + (m - 1 - a.getMonth()));
}

/* ---------- vistas ---------- */
const IMAGENES = {corazon: 'corazon.png', mancuerna: 'mancuerna.png', cerdito: 'cerdito.png', billetera: 'icono-180.png'};
const imagen = w => 'img/' + (IMAGENES[w.img] || 'corazon.png');
const barraMes = () => `<div class="r mes"><button class="g" data-a="mes" data-v="-1" aria-label="Mes anterior">‹</button><h2 style="margin:0">${nombreMes(ui.mes)}</h2><button class="g" data-a="mes" data-v="1" aria-label="Mes siguiente">›</button></div>`;
const barra = (p, color) => `<div class="barra"><i style="width:${Math.min(100, Math.max(0, p))}%;background:${color}"></i></div>`;
const emo = c => `<span class="emo" style="background:${esc(c.color)}40">${esc(c.emo)}</span>`;

function datosCat() {
  const cats = porCategoria(delMes(ui.mes), ui.tipo);
  return {cats, pct: porcentajes(cats.map(c => c[1]))};
}
const limiteDe = (c, v) => { const l = ui.tipo === 'gasto' && !ui.mon ? c.limite : 0; return {l, uso: l ? v * 100 / l : 0}; };

function vInicio() {
  const lista = delMes(ui.mes), ent = totalTipo(lista, 'ingreso'), sal = totalTipo(lista, 'gasto'), aho = totalTipo(lista, 'ahorro');
  // al filtrar un monedero, las transferencias también cuentan para lo que queda
  const tr = ui.mon ? suma(lista.filter(x => x.tipo === 'transfer'), x => x.destino === ui.mon ? llega(x) : -x.monto) : 0;
  // partes de otros que ya salieron de tu bolsillo, o que te devolvieron
  const caja = suma(D.movimientos.filter(x => x.caja && mesDe(x.fecha) === ui.mes && (ui.mon ? x.mon === ui.mon : !esUsd(x.mon))), x => x.tipo === 'ingreso' ? x.monto : -x.monto);
  const {cats, pct} = datosCat();
  let ac = 0;
  const cono = cats.map(([id, v]) => { const ini = ac; ac += v * 100 / suma(cats, c => c[1]); return `${esc(cat(id).color)} ${ini}% ${ac}%`; }).join(',');
  // al estilo Monefy: el icono de cada categoría sobre el aro y su porcentaje afuera
  let ang = 0; const suma0 = suma(cats, c => c[1]);
  const marcas = cats.map(([id, v], i) => {
    const pc = v * 100 / suma0, mid = (ang + pc / 2) * 3.6 * Math.PI / 180; ang += pc;
    if (pc < 4) return '';
    const pos = r => `left:${50 + r * Math.sin(mid)}%;top:${50 - r * Math.cos(mid)}%`, c = cat(id);
    return `<i class="marca" style="${pos(43)};background:${esc(c.color)}">${esc(c.emo)}</i><em class="porc" style="${pos(60)}">${pct[i]}%</em>`;
  }).join('');
  const total = ui.tipo === 'gasto' ? sal + aho : ent;
  // el ahorro siempre se ve en la leyenda, aunque sea de los montos más chicos
  const visibles = cats.map((c, i) => [...c, i]).filter(([id], i) => i < (cats.findIndex(c => c[0] === '_ahorro') > 5 ? 5 : 6) || id === '_ahorro');
  const pendientes = ui.mes === mesDe(hoy()) ? [...D.fijos.filter(f => !pagoDe(f, ui.mes)), ...semPendientes()] : [];
  const alertas = cats.filter(([id, v]) => limiteDe(cat(id), v).uso >= 80).length;
  const monsHtml = `<div class="mons n${Math.min(3, D.monederos.length)}">${D.monederos.map(w => `<button class="g mon ${ui.mon === w.id ? 'sel' : ''}" data-a="filtro" data-v="${esc(w.id)}"><img src="${imagen(w)}" alt=""><span><span class="m">${esc(w.nombre)}</span><b>${enMoneda(saldo(w.id), w.id)}</b>${apartado(w.id) ? `<span class="m apart">🐷 ${plata(apartado(w.id))}</span>` : ''}</span></button>`).join('')}</div>`;
  return `<div class="r cab"><h1>Hola, ${esc(D.nombre)}</h1>${barraMes()}</div>
  ${bloqueado ? '<div class="g caja alerta">No se pueden leer o guardar tus datos. No anotes nada todavía y restaura una copia desde Ajustes.</div>' : ''}
  <div class="sobre"><div class="g resumen"><div class="m">${ui.mon ? esc(mon(ui.mon).nombre) + ' · ' : ''}Te queda de este mes</div><div class="grande">${vista(ent - sal - aho + tr + caja)}</div>
    <div class="r"><span class="verde">↑ ${vista(ent)}</span>${tr ? `<span class="m">⇄ ${vista(tr)}</span>` : ''}${aho ? `<span class="ahorro">🐷 ${vista(aho)}</span>` : ''}${caja ? `<span class="m">🤝 ${caja > 0 ? '+' : ''}${vista(caja)}</span>` : ''}<span class="rosa">↓ ${vista(sal)}</span></div>${monsHtml}</div>${burbuja()}</div>
  ${(() => { const n = pendientesInicio().length; return n ? `<button class="g pend pendientes" data-a="pendientes">📌 Pendientes <b>${n}</b> ›</button>` : ''; })()}
  <div class="g grafico">
    <div class="carr"><div class="slide"><button class="zona" data-a="resumen" aria-label="Ver detalle por categoría"><span class="lienzo"><span class="dona" style="background:${cats.length ? `conic-gradient(${cono})` : 'rgba(255,255,255,.12)'}"><span><span class="m">${ui.tipo === 'ingreso' ? 'Ingresos' : aho ? 'Salidas' : 'Gastos'}</span><b>${vista(total)}</b></span>${marcas}</span></span></button></div>
    <div class="slide"><div class="leyenda2"><button class="g chip cambio" data-a="tipo" data-v="${ui.tipo === 'gasto' ? 'ingreso' : 'gasto'}">${ui.tipo === 'gasto' ? 'En qué se va' : 'De dónde entra'} · ver ${ui.tipo === 'gasto' ? 'ingresos' : 'gastos'} ⇄</button>${cats.length ? cats.map(([id, v], i) => { const c = cat(id); return `<span class="ley"><i style="background:${esc(c.color)}"></i><span>${esc(c.emo)} ${esc(c.nombre)}${limiteDe(c, v).uso >= 80 ? ' ⚠️' : ''}</span><b>${vista(v)}</b><b class="m">${pct[i]}%</b></span>`; }).join('') : `<span class="m">Aún no hay ${ui.tipo === 'gasto' ? 'gastos' : 'ingresos'} en este mes</span>`}</div></div></div>
    <div class="puntos"><i class="on"></i><i></i></div>
    ${cats.length ? `<button class="vertodo ${alertas ? 'alerta' : ''}" data-a="resumen">${alertas ? '⚠️ Revisa tus límites' : 'Ver detalle'} ›</button>` : ''}
  </div>`;
}

// todo lo que está por pagar, cobrar o guardar, en una sola lista
function pendientesInicio() {
  const l = [], prox = moverMes(mesDe(hoy()), 1);
  const pend = [...D.fijos.filter(f => !pagoDe(f, mesDe(hoy()))), ...semPendientes()];
  if (pend.length) l.push({e: '📌', t: `${pend.length} por pagar`, s: 'Pagos fijos y semanales', n: plata(suma(pend)), k: 'tab', v: 'pagos'});
  const actual = suma(delResumen(mesDe(hoy()), pagada).filter(q => !pagada(q))), sig = suma(todasCuotas().filter(q => q.mes === prox && !pagada(q)));
  if (actual || sig) l.push({e: '💳', t: 'Tarjetas', s: actual ? 'Resumen de este mes' : 'Resumen del próximo mes', n: plata(actual || sig), k: 'vertarjetas', v: actual ? mesDe(hoy()) : prox});
  if (deOtros()) l.push({e: '🤝', t: deOtros() > 0 ? 'De otros' : 'Adelantado por otros', s: deOtros() > 0 ? 'Te lo transfirieron, aún no lo pagaste' : 'Pagaste por ellos, aún no te transfieren', n: plata(Math.abs(deOtros())), k: 'verotros', v: ''});
  if (D.auto) l.push({e: '🚗', t: 'Auto', s: D.auto.persona ? 'Guardado para pagar' + (autoSemana() ? '' : ' · ⚠️ sin transferencia esta semana') : 'Toca para empezar', n: D.auto.persona ? plata(autoSaldo()) : '', k: 'auto', v: ''});
  return l;
}
function verPendientes() {
  abrir('📌 Pendientes', `<div class="g caja col">${pendientesInicio().map(x => `<button class="fila" data-a="ir" data-k="${x.k}" data-v="${esc(x.v)}"><span style="font-size:22px">${x.e}</span><span class="txt"><span><b>${esc(x.t)}</b></span><span class="m">${esc(x.s)}</span></span><b class="num">${x.n}</b><span>›</span></button>`).join('') || '<div class="m">No tienes nada pendiente</div>'}</div>`, {ir: b => { cerrar(); globales[b.dataset.k](b.dataset.v); }});
}

function resumen() {
  const {cats, pct} = datosCat();
  const antes = Object.fromEntries(porCategoria(delMes(moverMes(ui.mes, -1)), ui.tipo));
  abrir(ui.tipo === 'gasto' ? 'En qué se va' : 'De dónde entra', `<div class="m">${nombreMes(ui.mes)}${ui.mon ? ' · ' + esc(mon(ui.mon).nombre) : ''}</div>
  <div class="g caja col">${cats.length ? cats.map(([id, v], i) => {
    const c = cat(id), dif = v - (antes[id] || 0), {l: lim, uso} = limiteDe(c, v);
    return `<button class="fila" data-a="detalle" data-v="${esc(id)}">${emo(c)}<span class="txt"><span>${esc(c.nombre)} <b>${pct[i]}%</b></span>
    <span class="m">${antes[id] ? (dif === 0 ? 'Igual que el mes anterior' : `${dif > 0 ? '▲' : '▼'} ${vista(Math.abs(dif))} vs mes anterior`) : 'Sin datos el mes anterior'}</span>
    ${lim ? barra(uso, uso >= 100 ? '#ff6b8a' : uso >= 80 ? '#ffd075' : c.color) + `<span class="m ${uso >= 80 ? 'alerta' : ''}">${uso > 100 ? 'Te pasaste del límite por ' + vista(v - lim) : `${uso >= 80 ? 'Cerca del límite: ' : 'Límite: '}quedan ${vista(lim - v)}`}</span>` : ''}</span><span class="num">${vista(v)}</span></button>`;
  }).join('') : '<div class="m">Sin movimientos en este mes</div>'}</div>`);
}

function filaMov(x) {
  const t = x.tipo === 'transfer';
  if (x.tipo === 'ahorro') return `<button class="fila" data-a="editar" data-v="${esc(x.id)}">${emo(AHORRO)}<span class="txt"><span>Compré ${dolar(x.usd)}</span><span class="m">${fechaCorta(x.fecha)} · ${esc(mon(x.mon).nombre)} · a ${pesos(x.cotiz)}</span></span><b class="num ahorro">−${plata(x.monto)}</b></button>`;
  const c = t ? {emo: '⇄', color: '#7cc4ff', nombre: `${mon(x.mon).nombre} → ${mon(x.destino).nombre}`} : cat(x.cat);
  return `<button class="fila" data-a="editar" data-v="${esc(x.id)}">${emo(c)}<span class="txt"><span>${esc(c.nombre)}</span><span class="m">${fechaCorta(x.fecha)}${t ? '' : ' · ' + esc(mon(x.mon).nombre)}${x.nota ? ' · ' + esc(x.nota) : ''}${x.caja ? ' · parte de otra persona' : x.ajeno ? ' · de otros, no cuenta' : ''}</span></span><b class="num ${t ? '' : x.tipo === 'ingreso' ? 'verde' : 'rosa'}">${t ? '' : x.tipo === 'ingreso' ? '+' : '−'}${enMoneda(x.monto, x.mon)}${t && x.recibe ? ' → ' + enMoneda(x.recibe, x.destino) : ''}</b></button>`;
}
const ordenados = l => l.slice().sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
const vacio = (img, t) => `<div class="g vacio"><img src="img/${img}.png" alt=""><p>${t}</p></div>`;

function vMovs() {
  const l = ordenados(delMes(ui.mes, ui.mon, true));
  return `<h1>Movimientos</h1>${barraMes()}
  <div class="varios">${D.monederos.map(w => `<button class="g chip ${ui.mon === w.id ? 'sel' : ''}" data-a="filtro" data-v="${esc(w.id)}">${esc(w.nombre)}</button>`).join('')}</div>
  ${l.length ? `<div class="g caja col">${l.map(filaMov).join('')}</div><div class="m" style="text-align:center">Toca un movimiento para corregirlo o borrarlo</div>` : vacio('corazon', 'No hay movimientos en este mes')}`;
}

function vMetas() {
  return `<h1>Mis metas</h1>
  ${vDolares()}
  ${D.metas.length ? D.metas.map(g => {
    const a = ahorrado(g), p = Math.floor(a * 100 / g.objetivo), falta = g.objetivo - a;
    let plan = falta <= 0 ? '🎉 Meta cumplida' : `Faltan ${plata(falta)}`;
    if (falta > 0 && g.fecha) plan += g.fecha < hoy() ? ' · la fecha ya pasó' : ` · aparta ${plata(Math.ceil(falta / mesesHasta(g.fecha)))} por mes hasta ${nombreMes(mesDe(g.fecha)).toLowerCase()}`;
    return `<div class="g caja col"><button class="r" data-a="meta" data-v="${esc(g.id)}" style="text-align:left"><span><b>${esc(g.nombre)}</b><br><span class="m">${plata(a)} de ${plata(g.objetivo)} · editar</span></span><b style="font-size:23px">${p}%</b></button>${barra(p, 'linear-gradient(90deg,#8b5cf6,#ff85b0)')}<div class="m">${plan}</div>
    <div class="dos"><button class="btn prin mini" data-a="aporte" data-v="${esc(g.id)}">Apartar</button><button class="g mini" data-a="retiro" data-v="${esc(g.id)}">Retirar</button></div></div>`;
  }).join('') : D.dolares ? '' : vacio('cerdito', 'Crea tu primera meta y mira cómo crece tu ahorro')}
  <button class="btn prin" data-a="meta">+ Nueva meta</button>
  ${D.metas.length ? '<div class="m" style="text-align:center">Apartar no saca la plata del monedero, la marca como reservada</div>' : ''}`;
}

function vPagos() {
  const m = ui.mes, fs = D.fijos.slice().sort((a, b) => a.dia - b.dia);
  const falta = suma(fs.filter(f => !pagoDe(f, m)));
  const deudas = tipo => {
    const l = D.deudas.filter(d => d.tipo === tipo && d.monto > suma(d.pagos));
    return `<div class="r"><h2>${tipo === 'medeben' ? 'Me deben' : 'Debo'}</h2><b class="${tipo === 'medeben' ? 'verde' : 'rosa'}">${plata(suma(l, d => d.monto - suma(d.pagos)))}</b></div>
    ${l.length ? `<div class="g caja col">${l.map(d => `<div class="fila"><button class="txt" data-a="deuda" data-v="${esc(d.id)}" style="text-align:left"><span>${esc(d.nombre)}</span><span class="m">${plata(d.monto - suma(d.pagos))}${d.pagos.length ? ' de ' + plata(d.monto) : ''}${d.fecha ? ' · vence ' + fechaCorta(d.fecha) : ''}${d.fecha && d.fecha < hoy() ? ' ⚠️' : ''}</span></button><button class="g mini" data-a="saldar" data-v="${esc(d.id)}">${tipo === 'medeben' ? 'Cobrar' : 'Pagar'}</button></div>`).join('')}</div>` : ''}
    <button class="g btn mini" data-a="nuevadeuda" data-v="${tipo}">+ Agregar</button>`;
  };
  return `<h1>Pagos y deudas</h1>${barraMes()}
  <div class="r"><h2>Pagos fijos</h2><span class="m">Falta pagar ${plata(falta)}</span></div>
  ${fs.length ? `<div class="g caja col">${fs.map(f => {
    const p = pagoDe(f, m), fecha = `${m}-${pad(Math.min(f.dia, new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()))}`;
    return `<div class="fila"><button class="check ${p ? 'ok' : ''}" data-a="pagar" data-v="${esc(f.id)}" aria-label="${p ? 'Desmarcar' : 'Marcar como pagado'}">${p ? '✓' : ''}</button><button class="txt" data-a="fijo" data-v="${esc(f.id)}" style="text-align:left"><span>${esc(f.nombre)}</span><span class="m ${!p && fecha < hoy() ? 'alerta' : ''}">${p ? 'Pagado el ' + fechaCorta(p.fecha) : (fecha < hoy() ? 'Venció el ' : 'Vence el ') + fechaCorta(fecha)}</span></button><b class="num">${plata(p ? p.monto : f.monto)}</b></div>`;
  }).join('')}</div>` : '<div class="g caja m">Agrega alquiler, servicios o cuotas y márcalos cada mes</div>'}
  <button class="g btn mini" data-a="fijo">+ Agregar pago fijo</button>
  ${vSemanales(m)}
  ${deudas('medeben')}${deudas('debo')}`;
}

function vAjustes() {
  const lista = t => D.categorias.filter(c => c.tipo === t).map(c => `<button class="fila" data-a="categoria" data-v="${esc(c.id)}">${emo(c)}<span class="txt"><span>${esc(c.nombre)}</span>${c.limite ? `<span class="m">Límite ${plata(c.limite)} por mes</span>` : ''}</span><span>›</span></button>`).join('');
  return `<h1>Ajustes</h1>
  <h2>Monederos</h2><div class="g caja col">${D.monederos.map(w => `<button class="fila" data-a="monedero" data-v="${esc(w.id)}"><span class="txt"><span>${esc(w.nombre)}</span><span class="m">${w.moneda === 'USD' ? 'En dólares · s' : 'S'}aldo inicial ${enMoneda(w.inicial, w.id)}</span></span><span>›</span></button>`).join('')}</div><button class="g btn mini" data-a="monedero">+ Agregar monedero</button>
  <h2>Tarjetas</h2>${D.tarjetas.length ? `<div class="g caja col">${D.tarjetas.map(t => `<button class="fila" data-a="tarjeta" data-v="${esc(t.id)}">${emo({emo: '💳', color: t.color})}<span class="txt">${esc(t.nombre)}</span><span>›</span></button>`).join('')}</div>` : ''}<button class="g btn mini" data-a="tarjeta">+ Agregar tarjeta</button>
  <h2>Tu nombre</h2><button class="g caja r" data-a="nombre"><span>${esc(D.nombre)}</span><span>›</span></button>
  <h2>Copia de seguridad</h2><div class="g caja col"><div class="m">Tus datos viven solo en este celular. Guarda una copia cada tanto en Drive o envíatela. ${D.respaldo ? 'Última copia: ' + fechaCorta(D.respaldo) : 'Todavía no hiciste ninguna.'}</div><button class="btn prin" data-a="exportar">Guardar copia</button><button class="g btn" data-a="importar">Restaurar una copia</button></div>
  <h2>Categorías de gastos</h2><div class="g caja col">${lista('gasto')}</div><button class="g btn mini" data-a="nuevacat" data-v="gasto">+ Crear categoría de gasto</button>
  <h2>Categorías de ingresos</h2><div class="g caja col">${lista('ingreso')}</div><button class="g btn mini" data-a="nuevacat" data-v="ingreso">+ Crear categoría de ingreso</button>`;
}

function pintar() {
  const v = {inicio: vInicio, auto: vAuto, movs: vMovs, tarjetas: vTarjetas, metas: vMetas, pagos: vPagos, ajustes: vAjustes}[ui.tab];
  const caja = $('#vista'), arriba = caja.dataset.tab === ui.tab ? caja.scrollTop : 0;
  caja.innerHTML = v(); caja.dataset.tab = ui.tab; caja.scrollTop = arriba;
  $('#acc').innerHTML = ui.tab === 'inicio' || ui.tab === 'movs' ? `<button class="menos" data-a="nuevo" data-v="gasto"><i>−</i>Gasto</button>${D.monederos.length > 1 ? '<button class="pasar" data-a="nuevo" data-v="transfer" aria-label="Transferir entre monederos"><i>⇄</i>Pasar</button>' : ''}<button class="mas" data-a="nuevo" data-v="ingreso"><i>+</i>Ingreso</button>` : '';
  $('#nav').innerHTML = [['inicio','🏠','Inicio'],['movs','🧾','Historial'],['tarjetas','💳','Tarjetas'],['metas','🐷','Metas'],['pagos','📅','Pagos'],['ajustes','⚙️','Ajustes']].map(([k, i, n]) => `<button class="${ui.tab === k || (ui.tab === 'auto' && k === 'inicio') ? 'sel' : ''}" data-a="tab" data-v="${k}"><i>${i}</i>${n}</button>`).join('');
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
function porVencer() {
  const deTarjeta = todasCuotas().filter(q => q.c.persona && !cobrada(q)).map(q => ({quien: q.c.persona, detalle: q.c.desc, monto: q.monto, fecha: vencDe(tarjeta(q.c.tarjeta), q.mes), origen: tarjeta(q.c.tarjeta).nombre, accion: 'cobrarcuota', v: `${q.c.id}|${q.k}`}));
  const sueltas = D.deudas.filter(d => d.tipo === 'medeben' && d.monto > suma(d.pagos)).map(d => ({quien: d.nombre, detalle: 'Anotado en Me deben', monto: d.monto - suma(d.pagos), fecha: d.fecha, origen: 'Deuda', accion: 'saldar', v: d.id}));
  const deSemana = D.semanales.filter(w => w.persona).flatMap(w => fechasSem(w, sumarDias(hoy(), DIAS_AVISO)).filter(f => !semCobrado(w, f)).map(f => ({quien: w.persona, detalle: 'Su parte', monto: w.parte, fecha: f, origen: w.nombre, accion: 'semcobrar', v: `${w.id}|${f}`})));
  const deCredito = D.creditos.filter(c => cuotaActual(c)).flatMap(c => { const k = cuotaActual(c); return c.aportes.map((p, i) => ({quien: p.persona, detalle: `Cuota ${k} de ${c.total}`, monto: p.monto - recibido(c, k, p), fecha: vencCred(c, k), origen: c.nombre, accion: 'credaporte', v: `${c.id}|${i}`})).filter(x => x.monto > 0); });
  return [...deTarjeta, ...sueltas, ...deSemana, ...deCredito].filter(x => x.fecha && diasHasta(x.fecha) <= DIAS_AVISO).sort((a, b) => a.fecha.localeCompare(b.fecha));
}
function burbuja() {
  const l = porVencer(), n = new Set(l.map(x => x.quien)).size;
  return l.length ? `<button class="burbuja" data-a="porvencer" aria-label="Te deben y está por vencer">⏰<b>${n}</b></button>` : '';
}
function verPorVencer() {
  const l = porVencer(), grupos = [...new Set(l.map(x => x.origen + '|' + x.fecha))];
  abrir('⏰ Te deben', grupos.map(g => {
    const items = l.filter(x => x.origen + '|' + x.fecha === g), {origen, fecha} = items[0], n = diasHasta(fecha);
    return `<div class="g caja col porvencer"><div class="alerta">${esc(origen)} ${n < 0 ? 'venció' : 'vence'} el ${fechaCorta(fecha)} · ${cuando(n)}</div>${items.map(x => `<div class="fila"><span class="txt"><span><b>${esc(x.quien)}</b></span><span class="m">${esc(x.detalle)}</span></span><b class="num">${plata(x.monto)}</b><button class="g mini" data-a="${x.accion}" data-v="${esc(x.v)}">Cobrar</button></div>`).join('')}</div>`;
  }).join('') + `<div class="g caja r"><span>Falta que te paguen</span><b>${plata(suma(l))}</b></div><button class="btn prin" data-a="cerrar">Entendido</button>`);
}
function botonVence(t, mes) {
  const f = vencDe(t, mes);
  return `<button class="m venc" data-a="vence" data-v="${esc(t.id)}">📅 ${f ? `Vence el ${fechaCorta(f)}${t.fechas && t.fechas[mes] ? '' : ' (estimado)'} ✏️` : 'Poner fecha de vencimiento'}</button>`;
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
function fechasSem(w, hasta) { const l = []; for (let f = w.desde; f <= hasta; f = sumarDias(f, 7)) l.push(f); return l; }
const finDeMes = m => sumarDias(moverMes(m, 1) + '-01', -1);
const movPor = id => D.movimientos.find(x => x.id === id);
const semPagado = (w, f) => (w.pagos[f] || []).some(movPor);
const semCobrado = (w, f) => movPor(w.cobros[f]);
const semPendientes = () => D.semanales.flatMap(w => fechasSem(w, sumarDias(hoy(), DIAS_AVISO)).filter(f => !semPagado(w, f)).map(f => ({monto: w.monto, w, f})));

function vSemanales(m) {
  const filas = D.semanales.map(w => `<div class="g caja col"><button class="r" data-a="semanal" data-v="${esc(w.id)}"><span><b>${esc(w.nombre)}</b> <span class="m">cada ${diaDe(w.desde)} · ${plata(w.monto)}${w.persona ? ' · con ' + esc(w.persona) : ''}</span></span><span>›</span></button>
    ${fechasSem(w, m === mesDe(hoy()) && sumarDias(hoy(), 7) > finDeMes(m) ? sumarDias(hoy(), 7) : finDeMes(m)).filter(f => mesDe(f) === m || (m === mesDe(hoy()) && f > finDeMes(m))).map(f => { const p = semPagado(w, f), c = semCobrado(w, f); return `<div class="fila"><span class="txt"><span>${fechaCorta(f)}</span>${w.persona ? `<span class="m">Tuyo ${plata(w.monto - w.parte)} · ${esc(w.persona)} ${plata(w.parte)}</span>` : ''}</span><button class="g mini ${p ? 'listo' : ''}" data-a="sempagar" data-v="${esc(w.id)}|${f}">${p ? '✓ Pagado' : 'Pagar'}</button>${w.persona ? `<button class="g mini ${c ? 'listo' : ''}" data-a="semcobrar" data-v="${esc(w.id)}|${f}">${c ? '✓ ' + esc(w.persona) : 'Cobrar'}</button>` : ''}</div>`; }).join('') || '<div class="m">No hay pagos este mes</div>'}</div>`).join('');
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
  const parte = w.persona ? w.parte : 0;
  formulario(`Pagar a ${esc(w.nombre)}`, `<div class="m">${fechaCorta(f)}${parte ? ` · también salen ${plata(parte)} de ${esc(w.persona)} hasta que te pague` : ''}</div>` +
    dinero(parte ? 'Tu parte' : 'Monto', 'monto', w.monto - parte) + elegirMon('Sale de'),
    d => {
      const propia = num(d.monto), fecha = hoy();
      if (!propia && !parte) return aviso('Escribe el monto');
      w.pagos[f] = [[propia, false], [parte, true]].filter(([n]) => n).map(([n, ajeno], i) => { const mid = uid(); D.movimientos.push({id: mid, ajeno, caja: ajeno, creado: Date.now() + i, tipo: 'gasto', monto: n, mon: d.mon, cat: w.cat, fecha, nota: `${w.nombre}${ajeno ? ' · parte de ' + w.persona : ''}`}); return mid; });
      listo('Pago registrado');
    }, null, 'Pagar');
}
function semcobrar(v) {
  const [id, f] = v.split('|'), w = D.semanales.find(w => w.id === id);
  if (semCobrado(w, f)) return anotar('ingreso', w.cobros[f]);
  formulario(`Cobrar a ${esc(w.persona)}`, `<div class="m">${esc(w.nombre)} · ${fechaCorta(f)}</div>` + dinero('Su parte', 'monto', w.parte) + elegirMon('Entra en'),
    d => {
      if (!num(d.monto)) return aviso('Escribe el monto');
      const mid = uid(); D.movimientos.push({id: mid, ajeno: true, caja: true, creado: Date.now(), tipo: 'ingreso', monto: num(d.monto), mon: d.mon, cat: categoriaFija('cobrotarjeta', 'ingreso', 'Cobro a otros', '🤝', '#8ff0cf'), fecha: hoy(), nota: `${w.persona} · ${w.nombre}`});
      w.cobros[f] = mid; listo('Cobro registrado');
    }, null, 'Cobrar');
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
  return `<div class="g caja col tarj" style="border-left:5px solid #00b1ea"><button class="r" data-a="credito" data-v="${esc(c.id)}"><b>🏦 ${esc(c.nombre)}</b><span>Cuota ${k} de ${c.total} ›</span></button>
  <div class="r"><span class="m">Vence el ${fechaCorta(vencCred(c, k))}</span><b>${plata(c.cuota)}</b></div>
  ${c.aportes.map((p, i) => { const r = recibido(c, k, p), falta = p.monto - r; return `<div class="fila"><span class="txt"><span>${esc(p.persona)}: ${plata(r)} de ${plata(p.monto)}</span><span class="m ${falta > 0 && !pago ? 'alerta' : 'verde'}">${falta > 0 ? 'faltan ' + plata(falta) : 'completo ✓'}${p.auto || (D.auto && D.auto.otra) ? ' · se suma desde Auto' : ''}</span></span>${!pago && falta > 0 && k === cuotaActual(c) ? `<button class="g mini" data-a="credaporte" data-v="${esc(c.id)}|${i}">+ Transfirió</button>` : ''}</div>`; }).join('')}
  ${c.recibos.filter(r => r.k === k).map(r => `<button class="m venc" data-a="credrecibo" data-v="${esc(c.id)}|${esc(r.id)}">${esc(r.persona)} · ${plata(r.monto)} el ${fechaCorta(r.fecha)} ✏️</button>`).join('')}
  ${pago ? `<button class="g mini listo" data-a="credpagar" data-v="${esc(c.id)}|${k}">✓ Cuota pagada el ${fechaCorta(pago.fecha)}</button>` : k === cuotaActual(c) ? `<button class="btn prin mini" data-a="credpagar" data-v="${esc(c.id)}|${k}">Marcar cuota pagada${junto < c.cuota ? ' (faltan ' + plata(c.cuota - junto) + ')' : ''}</button>` : ''}</div>`;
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
      ui.tab = 'tarjetas'; ui.vistaT = 'tarjeta'; ui.mesT = d.primer; listo('Crédito guardado');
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
const valorCuota = (c, k) => { const base = Math.floor(c.total / c.cuotas); return k < c.cuotas ? base : c.total - base * (c.cuotas - 1); };
const cuotasDe = c => Array.from({length: c.cuotas - c.desde + 1}, (_, i) => { const k = c.desde + i; return {c, k, mes: moverMes(c.primer, i), monto: valorCuota(c, k)}; });
const todasCuotas = () => D.compras.flatMap(cuotasDe);
const pagada = q => D.movimientos.find(x => x.id === q.c.pagos[q.k]);
const cobrada = q => D.movimientos.find(x => x.id === q.c.cobros[q.k]);
// cuotas de un mes; en el mes actual se suman las atrasadas que siguen pendientes
const delResumen = (m, hecho) => todasCuotas().filter(q => q.mes === m || (m === mesDe(hoy()) && q.mes < m && !hecho(q)));

function categoriaFija(id, tipo, nombre, emo, color) {
  if (!D.categorias.some(c => c.id === id)) D.categorias.push({id, tipo, nombre, emo, color, limite: 0});
  return id;
}

function vTarjetas() {
  const m = ui.mesT, porPersona = ui.vistaT === 'persona';
  const todas = delResumen(m, pagada), pend = todas.filter(q => !pagada(q));
  const mias = suma(pend.filter(q => !q.c.persona)), prest = suma(pend.filter(q => q.c.persona));
  const linea = (q, hecho, accion, etiqueta, detalle) => `<div class="fila"><button class="txt" data-a="compra" data-v="${esc(q.c.id)}" style="text-align:left"><span>${esc(q.c.desc)}</span><span class="m ${!hecho && q.mes < mesDe(hoy()) ? 'alerta' : ''}">Cuota ${q.k} de ${q.c.cuotas} · ${esc(detalle)}${q.mes !== m ? ' · atrasada de ' + nombreMes(q.mes).toLowerCase() : ''}</span></button><b class="num">${plata(hecho ? hecho.monto : q.monto)}</b><button class="g mini ${hecho ? 'listo' : ''}" data-a="${accion}" data-v="${esc(q.c.id)}|${q.k}">${hecho ? '✓' : etiqueta}</button></div>`;
  let cuerpo = '';
  if (!porPersona) {
    cuerpo = D.tarjetas.map(t => {
      const l = todas.filter(q => q.c.tarjeta === t.id), falta = l.filter(q => !pagada(q));
      const fila = q => linea(q, pagada(q), 'pagarcuota', 'Pagar', q.c.persona ? 'de ' + q.c.persona : 'mía');
      const propias = l.filter(q => !q.c.persona), ajenas = l.filter(q => q.c.persona), faltaP = propias.filter(q => !pagada(q)), abierta = ui.abiertaT === t.id;
      // lo tuyo en un solo total, para saber cuánto es tuyo de esa tarjeta
      const lineas = (propias.length > 1 ? `<button class="mio" data-a="mios" data-v="${esc(t.id)}"><span><b>🙋 Lo mío</b><br><span class="m">${propias.length} compras · toca para ${abierta ? 'cerrar' : 'ver el detalle'}</span></span><b class="${faltaP.length ? '' : 'verde'}" style="font-size:19px">${faltaP.length ? plata(suma(faltaP)) : 'Pagado ✓'}</b></button>${abierta ? propias.map(fila).join('') : ''}` : propias.map(fila).join('')) + ajenas.map(fila).join('');
      return `<div class="g caja col tarj" style="border-left:5px solid ${esc(t.color)}"><div class="r"><b>💳 ${esc(t.nombre)}</b><span>${falta.length ? 'Por pagar <b>' + plata(suma(falta)) + '</b>' : l.length ? '<span class="verde">Pagado ✓</span>' : '<span class="m">Sin cuotas</span>'}</span></div>
      ${l.length ? botonVence(t, m) : ''}
      ${lineas}
      ${falta.length > 1 ? `<button class="btn prin mini" data-a="pagarresumen" data-v="${esc(t.id)}">Pagar resumen ${plata(suma(falta))}</button>` : ''}</div>`;
    }).join('') || '<div class="g caja m">Agrega tus tarjetas en Ajustes</div>';
    cuerpo += vCreditos(m);
  } else {
    const personas = [...new Set(D.compras.filter(c => c.persona).map(c => c.persona))].sort((a, b) => a.localeCompare(b));
    cuerpo = personas.map(p => {
      const l = delResumen(m, cobrada).filter(q => q.c.persona === p), falta = l.filter(q => !cobrada(q));
      const total = suma(todasCuotas().filter(q => q.c.persona === p && !cobrada(q)));
      if (!l.length && !total) return '';
      return `<div class="g caja col"><div class="r"><b>👤 ${esc(p)}</b><span>${falta.length ? 'Te debe <b class="verde">' + plata(suma(falta)) + '</b>' : l.length ? '<span class="verde">Al día ✓</span>' : '<span class="m">Nada este mes</span>'}</span></div>
      <div class="m">En total le falta pagarte ${plata(total)}</div>
      ${l.map(q => linea(q, cobrada(q), 'cobrarcuota', 'Cobrar', tarjeta(q.c.tarjeta).nombre)).join('')}
      ${falta.length > 1 ? `<button class="btn prin mini" data-a="cobrarpersona" data-v="${esc(p)}">Cobrar todo ${plata(suma(falta))}</button>` : ''}</div>`;
    }).join('') || '<div class="g caja m">Cuando prestes una tarjeta, aquí verás cuánto te debe cada persona</div>';
  }
  return `<h1>Tarjetas</h1>
  <div class="r mes"><button class="g" data-a="mest" data-v="-1" aria-label="Mes anterior">‹</button><h2 style="margin:0">Resumen de ${nombreMes(m).toLowerCase()}</h2><button class="g" data-a="mest" data-v="1" aria-label="Mes siguiente">›</button></div>
  <div class="g caja"><div class="m">Por pagar</div><div class="grande">${plata(mias + prest)}</div><div class="r"><span>Mías ${plata(mias)}</span><span class="alerta">Prestadas ${plata(prest)}</span></div></div>
  ${deOtros() ? `<div class="g caja">${textoOtros(deOtros())}<div class="m">${deOtros() > 0 ? 'Te lo transfirieron y todavía no lo pagaste por ellos. No está sumado en tu saldo' : 'Pagaste por otros y aún no te transfieren. No está restado de tu saldo'}</div></div>` : ''}
  <button class="btn prin" data-a="nuevacompra">+ Compra con tarjeta</button>
  <div class="dos"><button class="g chip ${porPersona ? '' : 'sel'}" data-a="vistat" data-v="tarjeta">Por tarjeta</button><button class="g chip ${porPersona ? 'sel' : ''}" data-a="vistat" data-v="persona">Por persona</button></div>
  ${cuerpo}`;
}

function editarCompra(id, montoInicial) {
  if (!D.tarjetas.length) return editarTarjeta(null);
  const c = D.compras.find(c => c.id === id);
  const x = c || {tarjeta: D.tarjetas[0].id, desc: '', total: montoInicial || 0, cuotas: 1, desde: 1, primer: moverMes(mesDe(hoy()), 1), fecha: hoy(), persona: '', cat: 'gustos'};
  const meses = Array.from({length: 16}, (_, i) => moverMes(mesDe(hoy()), i - 2));
  if (!meses.includes(x.primer)) meses.push(x.primer);
  const personas = [...new Set(D.compras.map(c => c.persona).filter(Boolean))];
  formulario(c ? 'Editar compra' : 'Compra con tarjeta',
    `<label>Tarjeta<select name="tarjeta">${opciones(D.tarjetas, x.tarjeta)}</select></label>` +
    campo('Qué compraste', 'desc', x.desc, 'required maxlength="40"') +
    `<div class="dos"><label>El monto es<select name="modo"><option value="total">El total</option><option value="cuota">Cada cuota</option></select></label>${dinero('Monto', 'monto', x.total)}</div>
    <div class="dos">${campo('Cantidad de cuotas', 'cuotas', x.cuotas, 'type="number" inputmode="numeric" min="1" max="60"')}${campo('Empiezo en la cuota', 'desde', x.desde, 'type="number" inputmode="numeric" min="1" max="60"')}</div>
    <label>En qué resumen me viene esa cuota<select name="primer">${meses.sort().map(m => `<option value="${m}" ${m === x.primer ? 'selected' : ''}>${nombreMes(m)}</option>`).join('')}</select></label>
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
      // dividida: tu parte queda como tuya y la otra como prestada a esa persona, entre las dos suman lo que cobra la tarjeta
      let otra = null;
      if (v.div) {
        const con = v.con.trim(), parte = num(v.parte) || Math.floor(d.total / 2);
        if (!con) return aviso('Escribe con quién la divides');
        if (d.persona) return aviso('Si la divides, deja vacío "¿La presté?"');
        if (parte <= 0 || parte >= d.total) return aviso('Su parte debe ser menor que el total');
        otra = {...d, desc: `${d.desc} · parte de ${con}`, total: parte, persona: con};
        d.total -= parte;
      }
      if (c) {
        const movida = Object.keys(c.pagos).length || Object.keys(c.cobros).length;
        if (movida && ['total', 'cuotas', 'desde', 'primer', 'persona'].some(k => d[k] !== c[k])) return aviso('Ya hay cuotas registradas. Solo puedes cambiar nombre, tarjeta, categoría o fecha');
        Object.assign(c, d);
      } else D.compras.push({id: uid(), creado: Date.now(), pagos: {}, cobros: {}, ...d});
      if (otra) D.compras.push({id: uid(), creado: Date.now() + 1, pagos: {}, cobros: {}, ...otra});
      ui.tab = 'tarjetas'; ui.mesT = d.primer; listo(otra ? 'Compra dividida y guardada' : 'Compra guardada');
    },
    c ? () => { D.compras = D.compras.filter(k => k.id !== id); listo('Compra borrada. Lo ya pagado sigue en el historial'); } : null);
  vistaPrevia();
}
function leerCompra(v) {
  const cuotas = Math.min(60, Math.max(1, num(v.cuotas))), monto = num(v.monto);
  return {tarjeta: v.tarjeta, desc: v.desc.trim(), cuotas, desde: Math.max(1, num(v.desde)), total: v.modo === 'cuota' ? monto * cuotas : monto, primer: v.primer, persona: v.persona.trim(), cat: v.cat, fecha: v.fecha};
}
function vistaPrevia() {
  const f = $('#hoja form'), usd = $('#usd');
  if (f && usd) { const c = decimal(f.cotiz.value); usd.textContent = dolar(c ? centavos(num(f.monto.value) / c) : 0); }
  const caja = $('#previa'); if (!f || !caja) return;
  const fd = Object.fromEntries(new FormData(f)), d = leerCompra(fd), dv = $('#divcampos');
  if (dv) {
    dv.hidden = !fd.div;
    // su parte se rellena sola con la mitad hasta que la escribas tú
    if (fd.div && event && event.target && event.target.name === 'parte') f.parte.dataset.manual = '1';
    if (fd.div && !f.parte.dataset.manual) f.parte.value = d.total ? Math.floor(d.total / 2) : '';
    if (fd.div && d.total) {
      const parte = num(f.parte.value) || Math.floor(d.total / 2), n = cuotasDe({...d, total: d.total - parte}).length;
      caja.textContent = `Tu parte ${plata(d.total - parte)} · parte de ${fd.con.trim() || 'la otra persona'} ${plata(parte)}. ${n === 1 ? '1 cuota' : n + ' cuotas'}; entre las dos suman ${plata(d.total)}.`; return;
    }
  }
  if (!d.total || d.desde > d.cuotas) { caja.textContent = 'No se descuenta de tu saldo hasta que marques la cuota como pagada'; return; }
  const l = cuotasDe(d);
  caja.textContent = `${l.length === 1 ? '1 cuota' : l.length + ' cuotas'} de ${plata(l[0].monto)} · de ${nombreMes(l[0].mes).toLowerCase()} a ${nombreMes(l[l.length - 1].mes).toLowerCase()}. No se descuenta hasta que la pagues.`;
}

// pagar a la tarjeta (gasto) o cobrar a quien se la presté (ingreso)
function registrarCuotas(lista, cobro) {
  if (!lista.length) return;
  const total = suma(lista), uno = lista.length === 1;
  formulario(cobro ? 'Registrar cobro' : 'Pagar tarjeta',
    `<div class="g caja">${lista.map(q => `<div class="r"><span>${esc(q.c.desc)} <span class="m">${q.k}/${q.c.cuotas}</span></span><b>${plata(q.monto)}</b></div>`).join('')}</div>
    ${!cobro && lista.some(q => q.c.persona) ? `<div class="m">Tuyo ${plata(suma(lista.filter(q => !q.c.persona)))} · De otros ${plata(suma(lista.filter(q => q.c.persona)))} (no toca tu saldo)</div>` : ''}${cobro ? '<div class="m">Es dinero de otra persona: no cambia tu saldo ni tus ingresos</div>' : ''}
    ${uno ? dinero('Monto', 'monto', total) : ''}<label>${cobro ? 'Entra en' : 'Sale de'}<select name="mon">${opciones(enPesos(), ui.mon)}</select></label>${campo('Fecha', 'fecha', hoy(), 'type="date" required')}`,
    v => {
      if (!v.fecha || (uno && !num(v.monto))) return aviso('Completa el monto y la fecha');
      lista.forEach((q, i) => {
        const mid = uid();
        const cid = cobro ? categoriaFija('cobrotarjeta', 'ingreso', 'Cobro tarjeta', '🤝', '#8ff0cf')
          : q.c.persona || !D.categorias.some(k => k.id === q.c.cat) ? categoriaFija('prestada', 'gasto', 'Tarjeta prestada', '💳', '#7cc4ff') : q.c.cat;
        D.movimientos.push({id: mid, ajeno: cobro || !!q.c.persona, creado: Date.now() + i, tipo: cobro ? 'ingreso' : 'gasto', monto: uno ? num(v.monto) : q.monto, mon: v.mon, cat: cid, fecha: v.fecha,
          nota: `${cobro ? q.c.persona + ' · ' : ''}${tarjeta(q.c.tarjeta).nombre} · ${q.c.desc} ${q.k}/${q.c.cuotas}`});
        (cobro ? q.c.cobros : q.c.pagos)[q.k] = mid;
      });
      listo(cobro ? 'Cobro registrado' : 'Pago registrado');
    }, null, `${cobro ? 'Registrar cobro' : 'Marcar como pagado'}${uno ? '' : ' ' + plata(total)}`);
}
function cuotaToque(v, cobro) {
  const [cid, k] = v.split('|'), q = todasCuotas().find(q => q.c.id === cid && q.k === +k);
  const hecho = cobro ? cobrada(q) : pagada(q);
  if (hecho) return anotar(hecho.tipo, hecho.id);
  registrarCuotas([q], cobro);
}
const pagarResumen = t => registrarCuotas(delResumen(ui.mesT, pagada).filter(q => q.c.tarjeta === t && !pagada(q)), false);
const cobrarPersona = p => registrarCuotas(delResumen(ui.mesT, cobrada).filter(q => q.c.persona === p && !cobrada(q)), true);

function editarTarjeta(id) {
  const t = D.tarjetas.find(t => t.id === id) || {nombre: '', color: COLORES_T[D.tarjetas.length % COLORES_T.length]};
  formulario(id ? 'Editar tarjeta' : 'Nueva tarjeta', campo('Nombre', 'nombre', t.nombre, 'required maxlength="20"') + campo('Color', 'color', t.color, 'type="color"'),
    v => { if (!v.nombre.trim()) return aviso('Escribe un nombre'); const d = {nombre: v.nombre.trim(), color: v.color}; if (id) Object.assign(t, d); else D.tarjetas.push({id: uid(), ...d}); listo('Tarjeta guardada'); },
    id ? () => { if (D.compras.some(c => c.tarjeta === id)) return aviso('Tiene compras. Bórralas antes'); D.tarjetas = D.tarjetas.filter(x => x.id !== id); listo('Tarjeta borrada'); } : null);
}

/* ---------- primera vez ---------- */
function bienvenida() {
  const caja = n => `<label>Nombre del monedero ${n}<input name="mon${n}" maxlength="20" ${n === 1 ? 'value="Personal" required' : 'placeholder="Ej. Mi emprendimiento"'}></label>`;
  let n = 1;
  abrir('Te doy la bienvenida', `<form class="col">${campo('¿Cómo te llamas?', 'nombre', '', 'required maxlength="20"')}<div id="mons" class="col">${caja(1)}</div>
    <button type="button" class="g btn mini" data-a="otro">+ Agregar monedero (si tienes un emprendimiento)</button>
    ${campo('Tus tarjetas, separadas por coma (opcional)', 'tarjetas', '', 'maxlength="120" placeholder="Visa, Mastercard"')}
    <button class="btn prin">Empezar</button><button type="button" class="g btn mini" data-a="restaurar">Ya tengo una copia de seguridad</button></form>`, {
    otro: () => { if (n < 5) $('#mons').insertAdjacentHTML('beforeend', caja(++n)); },
    restaurar: () => importar(),
    cerrar: () => {},
    enviar: f => {
      const v = Object.fromEntries(new FormData(f));
      if (!v.nombre.trim()) return aviso('Escribe tu nombre');
      D.nombre = v.nombre.trim();
      D.monederos = [1, 2, 3, 4, 5].map(i => (v['mon' + i] || '').trim()).filter(Boolean).map((nombre, i) => ({id: i ? uid() : 'personal', nombre, img: i ? 'cerdito' : 'corazon', inicial: 0}));
      if (!D.monederos.length) D.monederos = [{id: 'personal', nombre: 'Personal', img: 'corazon', inicial: 0}];
      D.tarjetas = v.tarjetas.split(',').map(s => s.trim().slice(0, 20)).filter(Boolean).map((nombre, i) => ({id: uid(), nombre, color: COLORES_T[i % COLORES_T.length]}));
      listo('¡Listo!');
    }
  });
  $('#hoja .x').hidden = true;
}

/* ---------- hojas ---------- */
let hoja = {};
function abrir(titulo, html, acciones = {}) {
  hoja = acciones;
  $('#hoja').innerHTML = `<div><div class="r"><h1>${titulo}</h1><button class="g x" data-a="cerrar" aria-label="Cerrar">✕</button></div>${html}</div>`;
  $('#hoja').classList.remove('anotar');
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
  abrir(titulo, `<form class="col">${campos}<button class="btn prin">${boton}</button>${alBorrar ? '<button type="button" class="g btn rosa" data-a="borrar">Borrar</button>' : ''}</form>`, {
    enviar: f => alGuardar(Object.fromEntries(new FormData(f))),
    borrar: b => { if (!confirmado) { confirmado = true; b.textContent = 'Toca otra vez para confirmar'; return; } alBorrar(); }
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
    ${t === 'transfer' ? `<div class="m">Hacia</div>${botones('destino')}${cruzada() ? `<label>Cuánto llega en ${esUsd(x.destino) ? 'dólares' : 'pesos'}<input id="recibe" inputmode="decimal" autocomplete="off" value="${x.recibe ? String(x.recibe).replace('.', ',') : ''}"></label>` : ''}` : `<div class="m">${t === 'ingreso' ? 'De dónde viene' : 'Categoría'}</div><div class="cats">${D.categorias.filter(c => c.tipo === t && (enTemporada(c, x.fecha) || c.id === x.cat)).map(c => `<button class="g ${x.cat === c.id ? 'sel' : ''}" data-a="elegir" data-v="${esc(c.id)}"><i>${esc(c.emo)}</i>${esc(c.nombre)}</button>`).join('')}<button class="g" data-a="crear"><i>＋</i>Crear</button>${t === 'gasto' && !previo && !esUsd(x.mon) ? '<button class="g contarjeta" data-a="tarjetazo"><i>💳</i>Con tarjeta</button>' : ''}</div>`}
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
      D.movimientos = D.movimientos.filter(m => m.id !== id);
      D.fijos.forEach(f => Object.keys(f.pagos).forEach(k => { if (f.pagos[k] === id) delete f.pagos[k]; }));
      D.deudas.forEach(d => d.pagos = d.pagos.filter(p => p.mov !== id));
      D.compras.forEach(c => [c.pagos, c.cobros].forEach(o => Object.keys(o).forEach(k => { if (o[k] === id) delete o[k]; })));
      D.semanales.forEach(w => { Object.keys(w.cobros).forEach(k => { if (w.cobros[k] === id) delete w.cobros[k]; }); Object.keys(w.pagos).forEach(k => { w.pagos[k] = w.pagos[k].filter(m => m !== id); if (!w.pagos[k].length) delete w.pagos[k]; }); });
      listo('Borrado');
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
    }, null, 'Marcar como pagado');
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
    });
}

function editarMonedero(id) {
  const w = D.monederos.find(w => w.id === id) || {nombre: '', img: 'cerdito', inicial: 0};
  const enUso = id && (D.movimientos.some(x => x.mon === id || x.destino === id) || D.metas.some(g => g.aportes.some(a => a.mon === id)) || D.fijos.some(f => f.mon === id));
  // las tarjetas y los pagos necesitan al menos un monedero en pesos
  const unicoPesos = id && w.moneda !== 'USD' && enPesos().length === 1;
  formulario(id ? 'Editar monedero' : 'Nuevo monedero', campo('Nombre', 'nombre', w.nombre, 'required maxlength="20"') + `<label>Moneda<select name="moneda">${opciones([{id: 'ARS', nombre: 'Pesos'}, {id: 'USD', nombre: 'Dólares'}], w.moneda || 'ARS')}</select></label>` + campoDec('Saldo inicial (lo que tenías al empezar)', 'inicial', w.inicial) +
    `<label>Icono<select name="img">${opciones([['corazon','Corazón'],['mancuerna','Mancuerna'],['cerdito','Cerdito'],['billetera','Billetera']].map(([id, nombre]) => ({id, nombre})), w.img)}</select></label>`,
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
  const copia = JSON.stringify({...D, respaldo: hoy()});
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
      {si: () => { D = completar(n); bloqueado = false; ui.mon = ''; listo('Copia restaurada'); }});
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
  if (!d) return '<button class="g caja r" data-a="dolares" style="text-align:left"><span><b>💵 Ahorro en dólares</b><br><span class="m">Toca para empezar</span></span><span>›</span></button>';
  const tengo = ahorroUsd(), p = Math.floor(tengo * 100 / d.meta);
  const deben = d.deben.filter(x => pendienteUsd(x) > 0), porCobrar = centavos(suma(deben, pendienteUsd));
  const falta = centavos(d.meta - tengo - porCobrar), vencida = d.fecha && d.fecha < hoy();
  const meses = d.fecha ? mesesHasta(d.fecha) : 1;
  let plan;
  if (tengo >= d.meta) plan = '<div class="verde">🎉 Meta cumplida</div>';
  else if (falta <= 0) plan = '<div class="verde">Cuando te paguen llegas a tu meta</div>';
  else plan = `<div class="r alerta"><span>${vencida ? 'La fecha ya pasó, te falta' : 'Te falta comprar' + (d.fecha ? ' antes del ' + fechaCorta(d.fecha) : '')}</span><b>${dolar(falta)}</b></div>${!vencida && meses > 1 ? `<div class="m">Son ${dolar(Math.ceil(falta / meses))} por mes</div>` : ''}`;
  const historial = [
    ...comprasUsd().map(x => ({...x, accion: 'editar', titulo: 'Compraste', detalle: plata(x.monto)})),
    ...d.sumas.map(x => ({...x, accion: 'sumausd', titulo: 'Sumaste', detalle: x.nota})),
    ...d.deben.flatMap(x => x.pagos.map(g => ({...g, id: x.id, accion: 'dedolar', titulo: x.persona + ' te pagó', detalle: ''})))].sort((a, b) => b.fecha.localeCompare(a.fecha));
  return `<div class="g caja col dolares"><button class="r" data-a="dolares" style="text-align:left"><span><b>💵 Ahorro en dólares</b><br><span class="m">${dolar(tengo)} de ${dolar(d.meta)} · editar</span></span><b style="font-size:23px">${p}%</b></button>${barra(p, 'linear-gradient(90deg,#8b5cf6,#ff85b0)')}
    ${deben.map(x => `<div class="fila"><span style="font-size:20px">👤</span><button class="txt" data-a="dedolar" data-v="${esc(x.id)}" style="text-align:left"><span><b>${esc(x.persona)} te debe</b></span>${x.pagos.length ? `<span class="m">de ${dolar(x.usd)}</span>` : ''}</button><b class="num">${dolar(pendienteUsd(x))}</b><button class="g mini" data-a="cobrarusd" data-v="${esc(x.id)}">Cobrar</button></div>`).join('')}
    ${porCobrar && tengo < d.meta ? `<div class="r"><span>Cuando te paguen</span><b>${dolar(centavos(tengo + porCobrar))}</b></div>` : ''}${plan}
    <button class="btn prin" data-a="comprausd">Compré dólares</button><button class="g btn mini" data-a="sumausd">+ Sumé dólares (sin usar pesos)</button><button class="g btn mini" data-a="dedolar">+ Me deben dólares</button>
    ${historial.map(x => `<button class="fila" data-a="${x.accion}" data-v="${esc(x.id)}"><span class="txt"><span>${esc(x.titulo)}</span><span class="m">${fechaCorta(x.fecha)}${x.detalle ? ' · ' + esc(x.detalle) : ''}</span></span><b class="num verde">+${dolar(x.usd)}</b></button>`).join('')}</div>`;
}

function editarDolares() {
  const d = D.dolares || {inicial: 0, meta: 0, fecha: hoy().slice(0, 4) + '-12-31'};
  formulario(D.dolares ? 'Editar ahorro' : '💵 Ahorro en dólares',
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
  formulario(previo ? 'Editar compra de dólares' : '💵 Compré dólares',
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
const globales = {
  tab: v => { if (v === 'tarjetas') ui.mesT = delResumen(mesDe(hoy()), pagada).some(q => !pagada(q)) ? mesDe(hoy()) : moverMes(mesDe(hoy()), 1); ui.tab = v; cerrar(); pintar(); $('#vista').scrollTop = 0; },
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
  mest: v => { ui.mesT = moverMes(ui.mesT, +v); pintar(); }, vistat: v => { ui.vistaT = v; pintar(); },
  auto: () => { ui.tab = 'auto'; pintar(); }, automov: autoMov, autoconf: autoConf,
  autootra: () => autoMov('entra', null, 'otra'),
  autoeditar: id => autoMov(D.auto.movs.find(x => x.id === id).tipo, id),
  porvencer: verPorVencer, vence: editarVence,
  semanal: editarSemanal, sempagar, semcobrar, credito: editarCredito, credaporte, credrecibo, credpagar,
  vercredito: () => { const c = creditoAuto(); ui.tab = 'tarjetas'; ui.vistaT = 'tarjeta'; ui.mesT = mesDe(vencCred(c, cuotaActual(c))); pintar(); $('#vista').scrollTop = 1e5; },
  mios: v => { ui.abiertaT = ui.abiertaT === v ? '' : v; pintar(); },
  pendientes: verPendientes,
  verotros: () => { ui.tab = 'tarjetas'; ui.vistaT = 'persona'; ui.mesT = mesDe(hoy()); pintar(); },
  vertarjetas: v => { ui.tab = 'tarjetas'; ui.mesT = v; pintar(); },
  nombre: () => formulario('Tu nombre', campo('Nombre', 'nombre', D.nombre, 'required maxlength="20"'), v => { if (!v.nombre.trim()) return aviso('Escribe tu nombre'); D.nombre = v.nombre.trim(); listo('Guardado'); }),
  actualizar: () => { if (!swNuevo) return; acepto = true; swNuevo.postMessage('actualizar'); },
  despues: () => { $('#nueva').hidden = true; }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'actualizar' || a === 'despues') return globales[a]();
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
});

// pantalla fija: sin zoom con dos dedos
['gesturestart','gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault(), {passive: false}));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});

pintar();
if (primeraVez) bienvenida();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
/* ---------- nuevas versiones ---------- */
let swNuevo = null, acepto = false;
function ofrecer(sw) { swNuevo = sw; $('#nueva').hidden = false; }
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
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (acepto) location.reload(); });
}
