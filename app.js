const DB_NAME = 'PaleteriaMabelPOS';
const DB_VERSION = 2;

const CATEGORIAS = [
  { id: 'Todas', color: '#0f172a' },
  { id: 'Paletas de Agua', color: '#0ea5e9' },
  { id: 'Paletas de Leche', color: '#ec4899' },
  { id: 'Helados', color: '#8b5cf6' },
  { id: 'Aguas Frescas', color: '#10b981' },
  { id: 'Botanas', color: '#f59e0b' },
  { id: 'Otros', color: '#64748b' }
];

const EXTRAS_DISPONIBLES = [
  { id: 'waffle', nombre: 'Cono Waffle', precio: 8 },
  { id: 'chamoy', nombre: 'Chamoy', precio: 5 },
  { id: 'miguelito', nombre: 'Miguelito', precio: 0 },
  { id: 'chispas', nombre: 'Chispas de chocolate', precio: 5 },
  { id: 'crema', nombre: 'Crema batida', precio: 6 },
  { id: 'nuez', nombre: 'Topping de nuez', precio: 7 }
];

const PRODUCTOS_INICIALES = [
  { nombre: 'Paleta Limón', categoria: 'Paletas de Agua', color: '#0ea5e9', precio: 18, precioMayoreo: 15, minMayoreo: 10, stock: 50, extrasPermitidos: false },
  { nombre: 'Paleta Fresa', categoria: 'Paletas de Agua', color: '#0ea5e9', precio: 18, precioMayoreo: 15, minMayoreo: 10, stock: 45, extrasPermitidos: false },
  { nombre: 'Paleta Mango c/ Chile', categoria: 'Paletas de Agua', color: '#0ea5e9', precio: 20, precioMayoreo: 17, minMayoreo: 10, stock: 40, extrasPermitidos: false },
  { nombre: 'Paleta Jamaica', categoria: 'Paletas de Agua', color: '#0ea5e9', precio: 18, precioMayoreo: 15, minMayoreo: 10, stock: 35, extrasPermitidos: false },
  { nombre: 'Paleta Rompope', categoria: 'Paletas de Leche', color: '#ec4899', precio: 24, precioMayoreo: 20, minMayoreo: 10, stock: 30, extrasPermitidos: false },
  { nombre: 'Queso c/ Zarzamora', categoria: 'Paletas de Leche', color: '#ec4899', precio: 25, precioMayoreo: 21, minMayoreo: 10, stock: 30, extrasPermitidos: false },
  { nombre: 'Paleta Nuez', categoria: 'Paletas de Leche', color: '#ec4899', precio: 25, precioMayoreo: 21, minMayoreo: 10, stock: 25, extrasPermitidos: false },
  { nombre: 'Cookies & Cream', categoria: 'Paletas de Leche', color: '#ec4899', precio: 25, precioMayoreo: 21, minMayoreo: 10, stock: 30, extrasPermitidos: false },
  { nombre: 'Helado 1 Bola', categoria: 'Helados', color: '#8b5cf6', precio: 28, precioMayoreo: null, minMayoreo: null, stock: 80, extrasPermitidos: true },
  { nombre: 'Helado 2 Bolas', categoria: 'Helados', color: '#8b5cf6', precio: 45, precioMayoreo: null, minMayoreo: null, stock: 60, extrasPermitidos: true },
  { nombre: 'Nieve de Limón', categoria: 'Helados', color: '#8b5cf6', precio: 25, precioMayoreo: null, minMayoreo: null, stock: 50, extrasPermitidos: true },
  { nombre: 'Helado 1/2 Litro', categoria: 'Helados', color: '#8b5cf6', precio: 95, precioMayoreo: 85, minMayoreo: 4, stock: 20, extrasPermitidos: false },
  { nombre: 'Horchata 1 L', categoria: 'Aguas Frescas', color: '#10b981', precio: 35, precioMayoreo: null, minMayoreo: null, stock: 20, extrasPermitidos: false },
  { nombre: 'Jamaica 1 L', categoria: 'Aguas Frescas', color: '#10b981', precio: 30, precioMayoreo: null, minMayoreo: null, stock: 20, extrasPermitidos: false },
  { nombre: 'Esquites Vaso', categoria: 'Botanas', color: '#f59e0b', precio: 35, precioMayoreo: null, minMayoreo: null, stock: 30, extrasPermitidos: false }
];

const DEFAULT_TICKET_CONFIG = {
  nombreNegocio: 'Paletería Mabel',
  encabezado: 'Centro, Metepec, Hidalgo',
  pie: '¡Gracias por su compra!',
  ancho: 58,
  mostrarAlCobrar: true,
  mostrarMayoreo: true,
  autoImprimir: false
};

const SESSION_USER_KEY = 'paleteria_mabel_usuario_id';

let db = null;
let productos = [];
let usuarios = [];
let ventasCache = [];
let turnosCache = [];
let movimientosCache = [];
let cortesCache = [];
let configTicket = { ...DEFAULT_TICKET_CONFIG };

let usuarioActivo = null;
let turnoActual = null;
let carrito = [];
let vistaActiva = 'cobrar';
let subtabVentas = 'turno';
let categoriaActiva = 'Todas';
let textoBusqueda = '';
let textoBusquedaAdmin = '';
let categoriaAdmin = 'Todas';
let productoPendienteExtras = null;
let extrasSeleccionados = new Set();
let metodoPago = 'efectivo';
let modoAuth = 'login';
let textoTicketActual = '';
let abrirTurnoDespuesTicket = false;
let resumenCortePendiente = null;
let toastTimer = null;

function formatoMXN(monto) {
  return '$' + Number(monto || 0).toFixed(2);
}

function escapeHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function colorPorCategoria(catId) {
  const found = CATEGORIAS.find((c) => c.id === catId);
  return found ? found.color : '#e11d48';
}

function fechaLocalISO(fecha = new Date()) {
  const d = new Date(fecha);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function horaCorta(iso) {
  return new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}

function fechaHoraCorta(iso) {
  return new Date(iso).toLocaleString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function mostrarToast(mensaje) {
  const el = document.getElementById('toast');
  el.textContent = mensaje;
  el.classList.remove('oculto');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('oculto'), 2400);
}

async function hashPin(pin) {
  const texto = 'mabel-pos-v2:' + String(pin);
  if (window.crypto && window.crypto.subtle) {
    const data = new TextEncoder().encode(texto);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fnv-' + (h >>> 0).toString(16);
}

function textoABase64Utf8(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function normalizarLinea(izq, der, ancho) {
  const r = String(der);
  const maxLeft = Math.max(4, ancho - r.length - 1);
  const l = String(izq).slice(0, maxLeft);
  const espacios = Math.max(1, ancho - l.length - r.length);
  return l + ' '.repeat(espacios) + r;
}

function centrarLinea(texto, ancho) {
  const t = String(texto).slice(0, ancho);
  const pad = Math.max(0, Math.floor((ancho - t.length) / 2));
  return ' '.repeat(pad) + t;
}

function partirTexto(texto, ancho) {
  const palabras = String(texto).split(/\s+/).filter(Boolean);
  const lineas = [];
  let actual = '';
  palabras.forEach((p) => {
    const candidato = actual ? actual + ' ' + p : p;
    if (candidato.length <= ancho) {
      actual = candidato;
    } else {
      if (actual) lineas.push(actual);
      actual = p.slice(0, ancho);
    }
  });
  if (actual) lineas.push(actual);
  return lineas;
}

function csvCell(val) {
  return '"' + String(val ?? '').replace(/"/g, '""') + '"';
}

function abrirBD() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const database = event.target.result;
      if (!database.objectStoreNames.contains('productos')) {
        database.createObjectStore('productos', { keyPath: 'id', autoIncrement: true });
      }
      if (!database.objectStoreNames.contains('ventas')) {
        const ventasStore = database.createObjectStore('ventas', { keyPath: 'id', autoIncrement: true });
        ventasStore.createIndex('fecha', 'fecha', { unique: false });
      }
      if (!database.objectStoreNames.contains('config')) {
        database.createObjectStore('config', { keyPath: 'key' });
      }
      if (!database.objectStoreNames.contains('usuarios')) {
        database.createObjectStore('usuarios', { keyPath: 'id', autoIncrement: true });
      }
      if (!database.objectStoreNames.contains('turnos')) {
        database.createObjectStore('turnos', { keyPath: 'id', autoIncrement: true });
      }
      if (!database.objectStoreNames.contains('movimientos')) {
        const movStore = database.createObjectStore('movimientos', { keyPath: 'id', autoIncrement: true });
        movStore.createIndex('turnoId', 'turnoId', { unique: false });
      }
      if (!database.objectStoreNames.contains('cortes')) {
        const cortesStore = database.createObjectStore('cortes', { keyPath: 'id', autoIncrement: true });
        cortesStore.createIndex('fecha', 'fecha', { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function leerStore(nombre) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(nombre, 'readonly');
    const req = tx.objectStore(nombre).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

function obtenerConfig(key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('config', 'readonly');
    const req = tx.objectStore('config').get(key);
    req.onsuccess = () => resolve(req.result ? req.result.value : undefined);
    req.onerror = () => reject(req.error);
  });
}

function guardarConfig(key, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('config', 'readwrite');
    tx.objectStore('config').put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function guardarRegistro(storeName, obj) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).put(obj);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function eliminarRegistro(storeName, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function inicializarDatos() {
  const prods = await leerStore('productos');
  if (prods.length === 0) {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(['productos', 'config'], 'readwrite');
      const prodStore = tx.objectStore('productos');
      PRODUCTOS_INICIALES.forEach((p) => prodStore.add(p));
      tx.objectStore('config').put({ key: 'folio', value: 1 });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  const savedTicket = await obtenerConfig('ticket');
  configTicket = { ...DEFAULT_TICKET_CONFIG, ...(savedTicket || {}) };
}

async function recargarTodo() {
  const [p, u, v, t, m, c] = await Promise.all([
    leerStore('productos'),
    leerStore('usuarios'),
    leerStore('ventas'),
    leerStore('turnos'),
    leerStore('movimientos'),
    leerStore('cortes')
  ]);
  productos = p;
  usuarios = u;
  ventasCache = v.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  turnosCache = t.sort((a, b) => (b.id || 0) - (a.id || 0));
  movimientosCache = m.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  cortesCache = c.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  turnoActual = turnosCache.find((x) => x.estado === 'abierto') || null;
  if (usuarioActivo) {
    usuarioActivo = usuarios.find((x) => x.id === usuarioActivo.id && x.activo !== false) || null;
  }
}

function actualizarEncabezado() {
  document.getElementById('topbar-negocio').textContent = configTicket.nombreNegocio;
  document.title = `${configTicket.nombreNegocio} - Punto de Venta`;

  const hoy = fechaLocalISO();
  const ventasHoyActivas = ventasCache.filter((v) => v.estado !== 'cancelada' && fechaLocalISO(v.fecha) === hoy);
  const totalHoy = ventasHoyActivas.reduce((sum, v) => sum + v.total, 0);
  const infoTurno = turnoActual ? `Turno #${turnoActual.numeroTurno}` : 'Sin turno';
  const infoUsuario = usuarioActivo ? usuarioActivo.nombre : '—';

  document.getElementById('topbar-subtitulo').textContent =
    `${infoTurno} · ${infoUsuario} · Hoy: ${formatoMXN(totalHoy)}`;
  document.getElementById('btn-cambiar-usuario').textContent = usuarioActivo ? 'Cambiar' : 'Entrar';

  document.getElementById('banner-sin-turno').classList.toggle('oculto', Boolean(turnoActual));
  actualizarVisibilidadBarraMovil();
}

function actualizarVisibilidadBarraMovil() {
  const bar = document.getElementById('mobile-cart-bar');
  bar.classList.toggle('oculto', vistaActiva !== 'cobrar');
}

function cambiarVista(vista) {
  vistaActiva = vista;
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.view === vista);
  });
  document.querySelectorAll('.app-view').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `view-${vista}`);
  });
  actualizarVisibilidadBarraMovil();
  if (vista === 'ventas') renderVentasYCorte();
  if (vista === 'productos') renderProductosAdmin();
  if (vista === 'ajustes') {
    cargarFormAjustesTicket();
    renderUsuarios();
  }
}

function poblarSelectoresCategorias() {
  const soloCats = CATEGORIAS.filter((c) => c.id !== 'Todas');
  document.getElementById('prod-categoria').innerHTML = soloCats
    .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.id)}</option>`)
    .join('');

  document.getElementById('select-cat-admin').innerHTML = CATEGORIAS
    .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.id === 'Todas' ? 'Todas las categorías' : c.id)}</option>`)
    .join('');
}

function renderCategorias() {
  const barra = document.getElementById('barra-categorias');
  barra.innerHTML = CATEGORIAS.map((cat) => `
    <button
      type="button"
      class="cat-btn ${cat.id === categoriaActiva ? 'active' : ''}"
      style="border-left-color: ${cat.color};"
      data-cat="${escapeHtml(cat.id)}"
    >${escapeHtml(cat.id)}</button>
  `).join('');
}

function renderProductos() {
  const grid = document.getElementById('grid-productos');
  const q = textoBusqueda.trim().toLowerCase();
  const filtrados = productos.filter((p) => {
    const okCat = categoriaActiva === 'Todas' || p.categoria === categoriaActiva;
    const okBusq = !q || p.nombre.toLowerCase().includes(q) || p.categoria.toLowerCase().includes(q);
    return okCat && okBusq;
  });

  if (filtrados.length === 0) {
    grid.innerHTML = '<p class="empty-state">No se encontraron productos.</p>';
    return;
  }

  grid.innerHTML = filtrados.map((p) => {
    const stock = Number(p.stock ?? 0);
    const lowStock = stock <= 5;
    const infoMayoreo = p.precioMayoreo && p.minMayoreo
      ? `<span class="product-wholesale">Mayoreo ${formatoMXN(p.precioMayoreo)} (${p.minMayoreo}+)</span>`
      : '';
    return `
      <button
        type="button"
        class="product-card"
        style="--card-accent: ${escapeHtml(p.color || colorPorCategoria(p.categoria))};"
        data-id="${p.id}"
      >
        <span class="product-name">${escapeHtml(p.nombre)}</span>
        <div class="product-meta">
          <span class="product-price">${formatoMXN(p.precio)}</span>
          ${infoMayoreo}
          <span class="product-stock ${lowStock ? 'low' : ''}">Stock: ${stock}</span>
        </div>
      </button>
    `;
  }).join('');
}

function calcularLineasCarrito() {
  const cantidadesPorProducto = new Map();
  carrito.forEach((item) => {
    cantidadesPorProducto.set(
      item.productoId,
      (cantidadesPorProducto.get(item.productoId) || 0) + item.cantidad
    );
  });

  return carrito.map((item) => {
    const totalProdQty = cantidadesPorProducto.get(item.productoId) || item.cantidad;
    const esMayoreo = Boolean(item.precioMayoreo && item.minMayoreo && totalProdQty >= item.minMayoreo);
    const precioBaseAplicado = esMayoreo ? Number(item.precioMayoreo) : Number(item.precio);
    const precioExtras = item.extras.reduce((sum, e) => sum + Number(e.precio), 0);
    const unitarioFinal = precioBaseAplicado + precioExtras;
    return {
      ...item,
      esMayoreo,
      precioBaseAplicado,
      unitarioFinal,
      subtotal: unitarioFinal * item.cantidad
    };
  });
}

function totalCarrito() {
  return calcularLineasCarrito().reduce((sum, l) => sum + l.subtotal, 0);
}

function agregarAlCarrito(prod, extras = [], nota = '') {
  const extrasOrd = [...extras].sort((a, b) => a.id.localeCompare(b.id));
  const notaLimpia = nota.trim();
  const key = `${prod.id}|${extrasOrd.map((e) => e.id).join(',')}|${notaLimpia.toLowerCase()}`;
  const existente = carrito.find((item) => item.key === key);

  if (existente) {
    existente.cantidad += 1;
  } else {
    carrito.push({
      key,
      productoId: prod.id,
      nombre: prod.nombre,
      precio: Number(prod.precio),
      precioMayoreo: prod.precioMayoreo ? Number(prod.precioMayoreo) : null,
      minMayoreo: prod.minMayoreo ? Number(prod.minMayoreo) : null,
      extras: extrasOrd,
      nota: notaLimpia,
      cantidad: 1
    });
  }
  renderCarrito();
  mostrarToast(`+1 ${prod.nombre}`);
}

function renderCarrito() {
  const lista = document.getElementById('lista-carrito');
  const lineas = calcularLineasCarrito();
  const numArticulos = lineas.reduce((sum, l) => sum + l.cantidad, 0);
  const total = lineas.reduce((sum, l) => sum + l.subtotal, 0);

  document.getElementById('cantidad-articulos').textContent =
    `${numArticulos} ${numArticulos === 1 ? 'artículo' : 'artículos'}`;
  document.getElementById('total-carrito').textContent = formatoMXN(total);
  document.getElementById('mobile-cart-info').textContent =
    `${numArticulos} ${numArticulos === 1 ? 'artículo' : 'artículos'} · ${formatoMXN(total)}`;
  document.getElementById('btn-cobrar').disabled = lineas.length === 0;

  if (lineas.length === 0) {
    lista.innerHTML = '<p class="empty-state">Toca un producto para agregarlo al ticket.</p>';
    return;
  }

  lista.innerHTML = lineas.map((l) => {
    const detalleExtras = l.extras.length ? l.extras.map((e) => e.nombre).join(', ') : '';
    const subTexto = [`${formatoMXN(l.unitarioFinal)} c/u`, detalleExtras, l.nota].filter(Boolean).join(' · ');

    return `
      <div class="cart-item">
        <div class="cart-item-top">
          <div>
            <div class="cart-item-name">
              ${escapeHtml(l.nombre)}
              ${l.esMayoreo ? '<span class="badge-mayoreo">MAYOREO</span>' : ''}
            </div>
            <div class="cart-item-sub">${escapeHtml(subTexto)}</div>
          </div>
          <button type="button" class="btn-text-danger" data-accion="del" data-key="${escapeHtml(l.key)}">✕</button>
        </div>
        <div class="cart-item-bottom">
          <div class="qty-controls">
            <button type="button" class="qty-btn" data-accion="dec" data-key="${escapeHtml(l.key)}">−</button>
            <span class="qty-val">${l.cantidad}</span>
            <button type="button" class="qty-btn" data-accion="inc" data-key="${escapeHtml(l.key)}">+</button>
          </div>
          <span class="cart-subtotal">${formatoMXN(l.subtotal)}</span>
        </div>
      </div>
    `;
  }).join('');
}

function abrirModalExtras(prod) {
  productoPendienteExtras = prod;
  extrasSeleccionados = new Set();
  document.getElementById('extras-titulo').textContent = prod.nombre;
  document.getElementById('input-nota-sabor').value = '';
  renderExtrasChips();
  document.getElementById('modal-extras').classList.remove('oculto');
}

function renderExtrasChips() {
  document.getElementById('lista-extras').innerHTML = EXTRAS_DISPONIBLES.map((ext) => `
    <button
      type="button"
      class="extra-chip ${extrasSeleccionados.has(ext.id) ? 'selected' : ''}"
      data-extra="${ext.id}"
    >
      <strong>${escapeHtml(ext.nombre)}</strong>
      <span>${ext.precio > 0 ? '+' + formatoMXN(ext.precio) : 'Sin costo'}</span>
    </button>
  `).join('');
}

function cerrarModalExtras() {
  productoPendienteExtras = null;
  document.getElementById('modal-extras').classList.add('oculto');
}

function abrirModalCobro() {
  if (!turnoActual) {
    mostrarToast('Primero abre un turno con fondo inicial');
    abrirModalNuevoTurno(true);
    return;
  }
  const total = totalCarrito();
  if (total <= 0) return;
  metodoPago = 'efectivo';
  document.getElementById('cobro-total').textContent = formatoMXN(total);
  document.getElementById('input-pago-con').value = total.toFixed(2);
  actualizarEstadoMetodoPago();
  document.getElementById('modal-cobro').classList.remove('oculto');
}

function actualizarEstadoMetodoPago() {
  document.querySelectorAll('#metodos-pago .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.metodo === metodoPago);
  });
  document.getElementById('seccion-efectivo').classList.toggle('oculto', metodoPago !== 'efectivo');
  if (metodoPago !== 'efectivo') {
    document.getElementById('btn-confirmar-venta').disabled = false;
  } else {
    actualizarCambio();
  }
}

function actualizarCambio() {
  if (metodoPago !== 'efectivo') return;
  const total = totalCarrito();
  const pago = parseFloat(document.getElementById('input-pago-con').value) || 0;
  const diff = pago - total;
  const box = document.getElementById('texto-cambio');
  const btn = document.getElementById('btn-confirmar-venta');

  if (diff < -0.001) {
    box.textContent = `Falta: ${formatoMXN(Math.abs(diff))}`;
    box.classList.add('faltante');
    btn.disabled = true;
  } else {
    box.textContent = `Cambio: ${formatoMXN(Math.max(0, diff))}`;
    box.classList.remove('faltante');
    btn.disabled = false;
  }
}

function finalizarVenta() {
  const lineas = calcularLineasCarrito();
  if (lineas.length === 0 || !turnoActual) return;

  const total = lineas.reduce((sum, l) => sum + l.subtotal, 0);
  const pagoCon = metodoPago === 'efectivo'
    ? (parseFloat(document.getElementById('input-pago-con').value) || 0)
    : total;
  const cambio = metodoPago === 'efectivo' ? Math.max(0, pagoCon - total) : 0;
  if (metodoPago === 'efectivo' && pagoCon + 0.001 < total) return;

  const vendidosPorId = new Map();
  lineas.forEach((l) => {
    vendidosPorId.set(l.productoId, (vendidosPorId.get(l.productoId) || 0) + l.cantidad);
  });

  const tx = db.transaction(['ventas', 'productos', 'config'], 'readwrite');
  const configStore = tx.objectStore('config');
  const ventasStore = tx.objectStore('ventas');
  const prodStore = tx.objectStore('productos');

  let ventaGuardada = null;

  const folioReq = configStore.get('folio');
  folioReq.onsuccess = () => {
    const numero = folioReq.result ? folioReq.result.value : 1;
    const folioAsignado = 'M-' + String(numero).padStart(4, '0');
    configStore.put({ key: 'folio', value: numero + 1 });

    ventaGuardada = {
      folio: folioAsignado,
      fecha: new Date().toISOString(),
      metodoPago,
      total,
      pagoCon,
      cambio,
      estado: 'activa',
      turnoId: turnoActual.id,
      numeroTurno: turnoActual.numeroTurno,
      usuarioId: usuarioActivo ? usuarioActivo.id : null,
      usuarioNombre: usuarioActivo ? usuarioActivo.nombre : 'Admin',
      items: lineas.map((l) => ({
        productoId: l.productoId,
        nombre: l.nombre,
        cantidad: l.cantidad,
        precioBase: l.precio,
        precioAplicado: l.precioBaseAplicado,
        esMayoreo: l.esMayoreo,
        extras: l.extras.map((e) => e.nombre).join(', '),
        nota: l.nota,
        subtotal: l.subtotal
      }))
    };

    ventasStore.add(ventaGuardada);

    vendidosPorId.forEach((qty, prodId) => {
      const pReq = prodStore.get(prodId);
      pReq.onsuccess = () => {
        const prod = pReq.result;
        if (prod) {
          prod.stock = Math.max(0, Number(prod.stock || 0) - qty);
          prodStore.put(prod);
        }
      };
    });
  };

  tx.oncomplete = async () => {
    carrito = [];
    renderCarrito();
    document.getElementById('modal-cobro').classList.add('oculto');
    document.getElementById('ticket-panel').classList.remove('abierto');
    await recargarTodo();
    renderProductos();
    actualizarEncabezado();
    if (ventaGuardada) {
      mostrarToast(`Venta ${ventaGuardada.folio} guardada`);
      if (configTicket.mostrarAlCobrar || configTicket.autoImprimir) {
        abrirPreviewTicket(construirTextoTicketVenta(ventaGuardada));
        if (configTicket.autoImprimir) {
          setTimeout(() => ejecutarImpresionSistema(), 280);
        }
      }
    }
  };

  tx.onerror = () => mostrarToast('Error al guardar la venta');
}

function construirTextoTicketVenta(venta) {
  const ancho = Number(configTicket.ancho) === 80 ? 46 : 32;
  const sep = '-'.repeat(ancho);
  const lineas = [];

  lineas.push(centrarLinea(configTicket.nombreNegocio.toUpperCase(), ancho));
  String(configTicket.encabezado || '').split('\n').forEach((l) => {
    if (l.trim()) partirTexto(l.trim(), ancho).forEach((p) => lineas.push(centrarLinea(p, ancho)));
  });
  lineas.push(sep);
  lineas.push(normalizarLinea(`FOLIO: ${venta.folio}`, horaCorta(venta.fecha), ancho));
  lineas.push(`FECHA: ${fechaLocalISO(venta.fecha)}`);
  if (venta.usuarioNombre) lineas.push(`CAJA: ${venta.usuarioNombre}`);
  if (venta.estado === 'cancelada') lineas.push(centrarLinea('*** CANCELADO ***', ancho));
  lineas.push(sep);

  (venta.items || []).forEach((it) => {
    const tagMay = configTicket.mostrarMayoreo && it.esMayoreo ? ' [MAY]' : '';
    const desc = `${it.cantidad}x ${it.nombre}${tagMay}`;
    lineas.push(normalizarLinea(desc, formatoMXN(it.subtotal), ancho));
    const detalle = [it.extras, it.nota].filter(Boolean).join(' · ');
    if (detalle) {
      partirTexto('  ' + detalle, ancho).forEach((p) => lineas.push(p));
    }
  });

  lineas.push(sep);
  lineas.push(normalizarLinea('TOTAL:', formatoMXN(venta.total), ancho));
  lineas.push(normalizarLinea('PAGO:', venta.metodoPago.toUpperCase(), ancho));
  if (venta.metodoPago === 'efectivo') {
    lineas.push(normalizarLinea('RECIBIDO:', formatoMXN(venta.pagoCon), ancho));
    lineas.push(normalizarLinea('CAMBIO:', formatoMXN(venta.cambio), ancho));
  }
  lineas.push(sep);
  if (configTicket.pie) {
    partirTexto(configTicket.pie, ancho).forEach((p) => lineas.push(centrarLinea(p, ancho)));
  }
  lineas.push('');
  lineas.push('');
  return lineas.join('\n');
}

function construirTextoTicketCorte(corte) {
  const ancho = Number(configTicket.ancho) === 80 ? 46 : 32;
  const sep = '-'.repeat(ancho);
  const lineas = [];

  lineas.push(centrarLinea(configTicket.nombreNegocio.toUpperCase(), ancho));
  lineas.push(centrarLinea(`CORTE DE CAJA - TURNO #${corte.numeroTurno}`, ancho));
  lineas.push(sep);
  lineas.push(`FECHA: ${fechaHoraCorta(corte.fecha)}`);
  lineas.push(`RESP.: ${corte.usuarioNombre}`);
  lineas.push(`TIPO:  ${corte.cierraTurno ? 'CIERRE DE TURNO' : 'CORTE PARCIAL'}`);
  lineas.push(sep);
  lineas.push(normalizarLinea('Tickets activos:', String(corte.numTickets), ancho));
  lineas.push(normalizarLinea('Cancelados:', String(corte.numCancelados || 0), ancho));
  lineas.push(normalizarLinea('Total vendido:', formatoMXN(corte.totalVentas), ancho));
  lineas.push(sep);
  lineas.push(normalizarLinea('Fondo inicial:', formatoMXN(corte.fondoInicial), ancho));
  lineas.push(normalizarLinea('Ventas efectivo:', formatoMXN(corte.ventasEfectivo), ancho));
  lineas.push(normalizarLinea('Entradas caja:', formatoMXN(corte.entradas), ancho));
  lineas.push(normalizarLinea('Salidas caja:', '-' + formatoMXN(corte.salidas), ancho));
  lineas.push(sep);
  lineas.push(normalizarLinea('ESPERADO EN CAJA:', formatoMXN(corte.efectivoEsperado), ancho));
  lineas.push(normalizarLinea('CONTADO (REAL):', formatoMXN(corte.efectivoReal), ancho));
  const labelDif = corte.diferencia >= 0 ? 'DIFERENCIA (+):' : 'DIFERENCIA (-):';
  lineas.push(normalizarLinea(labelDif, formatoMXN(corte.diferencia), ancho));
  lineas.push(sep);
  lineas.push(normalizarLinea('Transferencia:', formatoMXN(corte.ventasTransferencia), ancho));
  lineas.push(normalizarLinea('Tarjeta:', formatoMXN(corte.ventasTarjeta), ancho));
  if (corte.notas) {
    lineas.push(sep);
    partirTexto('NOTAS: ' + corte.notas, ancho).forEach((p) => lineas.push(p));
  }
  lineas.push('');
  lineas.push('');
  return lineas.join('\n');
}

function abrirPreviewTicket(texto, alCerrarAbrirTurno = false) {
  textoTicketActual = texto;
  abrirTurnoDespuesTicket = alCerrarAbrirTurno;
  document.getElementById('ticket-preview-box').textContent = texto;
  const rawbt = document.getElementById('btn-ticket-rawbt');
  rawbt.href = 'rawbt:base64,' + textoABase64Utf8(texto);
  document.getElementById('modal-ticket').classList.remove('oculto');
}

function ejecutarImpresionSistema() {
  const printArea = document.getElementById('print-area');
  printArea.className = Number(configTicket.ancho) === 80 ? 'w-80' : 'w-58';
  printArea.textContent = textoTicketActual;
  window.print();
}

function calcularResumenTurno(turno) {
  const ventasTurno = turno ? ventasCache.filter((v) => v.turnoId === turno.id) : [];
  const activas = ventasTurno.filter((v) => v.estado !== 'cancelada');
  const canceladas = ventasTurno.filter((v) => v.estado === 'cancelada');
  const movs = turno ? movimientosCache.filter((m) => m.turnoId === turno.id) : [];

  const ventasEfectivo = activas.filter((v) => v.metodoPago === 'efectivo').reduce((s, v) => s + v.total, 0);
  const ventasTransferencia = activas.filter((v) => v.metodoPago === 'transferencia').reduce((s, v) => s + v.total, 0);
  const ventasTarjeta = activas.filter((v) => v.metodoPago === 'tarjeta').reduce((s, v) => s + v.total, 0);
  const entradas = movs.filter((m) => m.tipo === 'entrada').reduce((s, m) => s + Number(m.monto), 0);
  const salidas = movs.filter((m) => m.tipo === 'salida').reduce((s, m) => s + Number(m.monto), 0);
  const fondoInicial = turno ? Number(turno.fondoInicial || 0) : 0;

  return {
    ventasTurno,
    movs,
    fondoInicial,
    numTickets: activas.length,
    numCancelados: canceladas.length,
    totalVentas: ventasEfectivo + ventasTransferencia + ventasTarjeta,
    ventasEfectivo,
    ventasTransferencia,
    ventasTarjeta,
    entradas,
    salidas,
    efectivoEsperado: fondoInicial + ventasEfectivo + entradas - salidas
  };
}

function renderVentasYCorte() {
  const infoEl = document.getElementById('info-turno-actual');
  const btnMov = document.getElementById('btn-movimiento-caja');
  const btnCorte = document.getElementById('btn-abrir-corte');

  if (turnoActual) {
    infoEl.textContent = `Turno #${turnoActual.numeroTurno} abierto por ${turnoActual.usuarioNombre} (${fechaHoraCorta(turnoActual.fechaApertura)}) · Fondo: ${formatoMXN(turnoActual.fondoInicial)}`;
    btnMov.disabled = false;
    btnCorte.textContent = 'Hacer Corte / Turno';
  } else {
    infoEl.textContent = 'No hay turno abierto actualmente.';
    btnMov.disabled = true;
    btnCorte.textContent = 'Abrir turno';
  }

  document.querySelectorAll('.subtab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.subtab === subtabVentas);
  });

  const resTurno = calcularResumenTurno(turnoActual);
  const hoy = fechaLocalISO();
  const ventasHoy = ventasCache.filter((v) => fechaLocalISO(v.fecha) === hoy);
  const activasHoy = ventasHoy.filter((v) => v.estado !== 'cancelada');

  if (subtabVentas === 'hoy') {
    const totalHoy = activasHoy.reduce((s, v) => s + v.total, 0);
    const otrosHoy = activasHoy.filter((v) => v.metodoPago !== 'efectivo').reduce((s, v) => s + v.total, 0);
    document.getElementById('kpi-total').textContent = formatoMXN(totalHoy);
    document.getElementById('kpi-tickets').textContent = String(activasHoy.length);
    document.getElementById('kpi-efectivo-caja').textContent = formatoMXN(resTurno.efectivoEsperado);
    document.getElementById('kpi-otros-metodos').textContent = formatoMXN(otrosHoy);
  } else {
    document.getElementById('kpi-total').textContent = formatoMXN(resTurno.totalVentas);
    document.getElementById('kpi-tickets').textContent = String(resTurno.numTickets);
    document.getElementById('kpi-efectivo-caja').textContent = formatoMXN(resTurno.efectivoEsperado);
    document.getElementById('kpi-otros-metodos').textContent = formatoMXN(resTurno.ventasTransferencia + resTurno.ventasTarjeta);
  }

  const panelMov = document.getElementById('panel-movimientos');
  const listaMov = document.getElementById('lista-movimientos');
  if (subtabVentas === 'turno' && resTurno.movs.length > 0) {
    panelMov.classList.remove('oculto');
    listaMov.innerHTML = resTurno.movs.map((m) => `
      <div class="record-card">
        <div class="record-main">
          <div class="record-title">
            <span class="${m.tipo === 'entrada' ? 'badge-ok' : 'badge-warn'}">${m.tipo === 'entrada' ? 'ENTRADA' : 'SALIDA'}</span>
            ${escapeHtml(m.motivo)}
          </div>
          <div class="record-meta">${horaCorta(m.fecha)} · ${escapeHtml(m.usuarioNombre || 'Admin')}</div>
        </div>
        <div class="record-right">
          <span class="record-amount">${m.tipo === 'entrada' ? '+' : '-'}${formatoMXN(m.monto)}</span>
          <button type="button" class="btn-danger-outline btn-sm" data-del-mov="${m.id}">Quitar</button>
        </div>
      </div>
    `).join('');
  } else {
    panelMov.classList.add('oculto');
  }

  const cont = document.getElementById('lista-ventas');
  if (subtabVentas === 'cortes') {
    if (cortesCache.length === 0) {
      cont.innerHTML = '<p class="empty-state">Aún no hay cortes guardados.</p>';
      return;
    }
    cont.innerHTML = cortesCache.map((c) => {
      const difClass = Math.abs(c.diferencia) < 0.01 ? 'badge-ok' : (c.diferencia > 0 ? 'badge-warn' : 'badge-danger');
      const difTxt = Math.abs(c.diferencia) < 0.01 ? 'Exacto' : (c.diferencia > 0 ? `Sobra ${formatoMXN(c.diferencia)}` : `Falta ${formatoMXN(Math.abs(c.diferencia))}`);
      return `
        <div class="record-card">
          <div class="record-main">
            <div class="record-title">
              Turno #${c.numeroTurno}
              <span class="badge-neutral">${c.cierraTurno ? 'Cierre' : 'Parcial'}</span>
              <span class="${difClass}">${difTxt}</span>
            </div>
            <div class="record-meta">${fechaHoraCorta(c.fecha)} · ${escapeHtml(c.usuarioNombre)} · ${c.numTickets} tickets</div>
          </div>
          <div class="record-right">
            <span class="record-amount">${formatoMXN(c.totalVentas)}</span>
            <button type="button" class="btn-outline-dark btn-sm" data-ver-corte="${c.id}">Ticket</button>
          </div>
        </div>
      `;
    }).join('');
    return;
  }

  const listado = subtabVentas === 'hoy' ? ventasHoy : resTurno.ventasTurno;
  if (listado.length === 0) {
    cont.innerHTML = `<p class="empty-state">${subtabVentas === 'hoy' ? 'No hay ventas registradas hoy.' : 'No hay ventas en este turno todavía.'}</p>`;
    return;
  }

  cont.innerHTML = listado.map((v) => {
    const cancelada = v.estado === 'cancelada';
    const resumenItems = (v.items || []).map((i) => `${i.cantidad}x ${i.nombre}`).join(', ');
    return `
      <div class="record-card ${cancelada ? 'record-cancelled' : ''}">
        <div class="record-main">
          <div class="record-title">
            ${escapeHtml(v.folio)}
            <span class="badge-neutral">${escapeHtml(String(v.metodoPago).toUpperCase())}</span>
            ${cancelada ? '<span class="badge-danger">CANCELADA</span>' : ''}
          </div>
          <div class="record-meta">${horaCorta(v.fecha)} · ${escapeHtml(v.usuarioNombre || '—')} · ${escapeHtml(resumenItems)}</div>
        </div>
        <div class="record-right">
          <span class="record-amount">${formatoMXN(v.total)}</span>
          <button type="button" class="btn-outline-dark btn-sm" data-ver-venta="${v.id}">Ticket</button>
          ${!cancelada ? `<button type="button" class="btn-danger-outline btn-sm" data-cancelar-venta="${v.id}">Cancelar</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

async function cancelarVenta(ventaId) {
  const venta = ventasCache.find((v) => v.id === ventaId);
  if (!venta || venta.estado === 'cancelada') return;
  if (!confirm(`¿Cancelar el ticket ${venta.folio} por ${formatoMXN(venta.total)}? Se devolverá el stock.`)) return;

  const tx = db.transaction(['ventas', 'productos'], 'readwrite');
  const vStore = tx.objectStore('ventas');
  const pStore = tx.objectStore('productos');

  const actualizada = {
    ...venta,
    estado: 'cancelada',
    canceladaEl: new Date().toISOString(),
    canceladaPor: usuarioActivo ? usuarioActivo.nombre : 'Admin'
  };
  vStore.put(actualizada);

  (venta.items || []).forEach((it) => {
    const req = pStore.get(it.productoId);
    req.onsuccess = () => {
      const prod = req.result;
      if (prod) {
        prod.stock = Number(prod.stock || 0) + Number(it.cantidad || 0);
        pStore.put(prod);
      }
    };
  });

  tx.oncomplete = async () => {
    await recargarTodo();
    renderProductos();
    renderVentasYCorte();
    actualizarEncabezado();
    mostrarToast(`Ticket ${venta.folio} cancelado`);
  };
}

function exportarVentasCSV() {
  const hoy = fechaLocalISO();
  const base = subtabVentas === 'hoy'
    ? ventasCache.filter((v) => fechaLocalISO(v.fecha) === hoy)
    : (turnoActual ? ventasCache.filter((v) => v.turnoId === turnoActual.id) : []);

  if (base.length === 0) {
    mostrarToast('No hay ventas para exportar');
    return;
  }

  const encabezados = ['Folio', 'Fecha', 'Hora', 'Turno', 'Usuario', 'Estado', 'MetodoPago', 'Total', 'Articulos'];
  const filas = base.map((v) => [
    v.folio,
    fechaLocalISO(v.fecha),
    horaCorta(v.fecha),
    v.numeroTurno || '',
    v.usuarioNombre || '',
    v.estado || 'activa',
    v.metodoPago,
    Number(v.total).toFixed(2),
    (v.items || []).map((i) => `${i.cantidad}x ${i.nombre}`).join(' | ')
  ].map(csvCell).join(','));

  const contenido = '\uFEFF' + [encabezados.map(csvCell).join(','), ...filas].join('\r\n');
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ventas-${subtabVentas}-${hoy}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  mostrarToast('Archivo CSV descargado');
}

function abrirModalCorte() {
  if (!turnoActual) {
    abrirModalNuevoTurno(true);
    return;
  }
  const r = calcularResumenTurno(turnoActual);
  resumenCortePendiente = r;
  document.getElementById('corte-resumen').innerHTML = `
    <div class="summary-line"><span>Turno:</span><strong>#${turnoActual.numeroTurno} (${escapeHtml(turnoActual.usuarioNombre)})</strong></div>
    <div class="summary-line"><span>Fondo inicial:</span><span>${formatoMXN(r.fondoInicial)}</span></div>
    <div class="summary-line"><span>Ventas en efectivo (${r.numTickets} tickets):</span><span>${formatoMXN(r.ventasEfectivo)}</span></div>
    <div class="summary-line"><span>Entradas de caja:</span><span>+${formatoMXN(r.entradas)}</span></div>
    <div class="summary-line"><span>Salidas de caja:</span><span>-${formatoMXN(r.salidas)}</span></div>
    <div class="summary-line"><span>Transferencia / Tarjeta:</span><span>${formatoMXN(r.ventasTransferencia + r.ventasTarjeta)}</span></div>
    <div class="summary-line strong"><span>Efectivo esperado:</span><span>${formatoMXN(r.efectivoEsperado)}</span></div>
  `;
  document.getElementById('corte-contado').value = r.efectivoEsperado.toFixed(2);
  document.getElementById('corte-notas').value = '';
  document.getElementById('corte-cerrar-turno').checked = true;
  actualizarDiferenciaCorte();
  document.getElementById('modal-corte').classList.remove('oculto');
}

function actualizarDiferenciaCorte() {
  if (!resumenCortePendiente) return;
  const real = parseFloat(document.getElementById('corte-contado').value) || 0;
  const diff = real - resumenCortePendiente.efectivoEsperado;
  const box = document.getElementById('corte-diferencia');
  if (Math.abs(diff) < 0.005) {
    box.textContent = 'Caja cuadrada ($0.00)';
    box.classList.remove('faltante');
  } else if (diff > 0) {
    box.textContent = `Sobrante: +${formatoMXN(diff)}`;
    box.classList.remove('faltante');
  } else {
    box.textContent = `Faltante: ${formatoMXN(diff)}`;
    box.classList.add('faltante');
  }
}

async function guardarCorte(e) {
  e.preventDefault();
  if (!turnoActual || !resumenCortePendiente) return;

  const efectivoReal = parseFloat(document.getElementById('corte-contado').value) || 0;
  const notas = document.getElementById('corte-notas').value.trim();
  const cierraTurno = document.getElementById('corte-cerrar-turno').checked;
  const r = resumenCortePendiente;

  const corte = {
    fecha: new Date().toISOString(),
    turnoId: turnoActual.id,
    numeroTurno: turnoActual.numeroTurno,
    usuarioId: usuarioActivo ? usuarioActivo.id : null,
    usuarioNombre: usuarioActivo ? usuarioActivo.nombre : turnoActual.usuarioNombre,
    cierraTurno,
    numTickets: r.numTickets,
    numCancelados: r.numCancelados,
    totalVentas: r.totalVentas,
    fondoInicial: r.fondoInicial,
    ventasEfectivo: r.ventasEfectivo,
    ventasTransferencia: r.ventasTransferencia,
    ventasTarjeta: r.ventasTarjeta,
    entradas: r.entradas,
    salidas: r.salidas,
    efectivoEsperado: r.efectivoEsperado,
    efectivoReal,
    diferencia: efectivoReal - r.efectivoEsperado,
    notas
  };

  await guardarRegistro('cortes', corte);
  if (cierraTurno) {
    await guardarRegistro('turnos', {
      ...turnoActual,
      estado: 'cerrado',
      fechaCierre: new Date().toISOString(),
      cerradoPor: usuarioActivo ? usuarioActivo.nombre : 'Admin'
    });
  }

  document.getElementById('modal-corte').classList.add('oculto');
  await recargarTodo();
  renderVentasYCorte();
  actualizarEncabezado();
  mostrarToast(cierraTurno ? 'Turno cerrado y corte guardado' : 'Corte parcial guardado');
  abrirPreviewTicket(construirTextoTicketCorte(corte), cierraTurno);
}

function abrirModalNuevoTurno(permitirPosponer = true) {
  const activos = usuarios.filter((u) => u.activo !== false);
  const sel = document.getElementById('turno-usuario-select');
  sel.innerHTML = activos
    .map((u) => `<option value="${u.id}" ${usuarioActivo && u.id === usuarioActivo.id ? 'selected' : ''}>${escapeHtml(u.nombre)} (Admin)</option>`)
    .join('');
  document.getElementById('turno-fondo-inicial').value = '200.00';
  document.getElementById('turno-pin-cambio').value = '';
  document.getElementById('btn-turno-cancelar').classList.toggle('oculto', !permitirPosponer);
  actualizarPinCambioTurno();
  document.getElementById('modal-abrir-turno').classList.remove('oculto');
}

function actualizarPinCambioTurno() {
  const selId = Number(document.getElementById('turno-usuario-select').value);
  const requierePin = !usuarioActivo || selId !== usuarioActivo.id;
  document.getElementById('bloque-pin-cambio').classList.toggle('oculto', !requierePin);
}

async function guardarNuevoTurno(e) {
  e.preventDefault();
  const selId = Number(document.getElementById('turno-usuario-select').value);
  const user = usuarios.find((u) => u.id === selId && u.activo !== false);
  if (!user) return;

  if (!usuarioActivo || user.id !== usuarioActivo.id) {
    const pin = document.getElementById('turno-pin-cambio').value;
    if ((await hashPin(pin)) !== user.pinHash) {
      mostrarToast('PIN incorrecto para ese usuario');
      return;
    }
    usuarioActivo = user;
    localStorage.setItem(SESSION_USER_KEY, String(user.id));
  }

  const ultimoNum = await obtenerConfig('ultimoTurnoNum');
  const nextNum = (Number(ultimoNum) || 0) + 1;
  await guardarConfig('ultimoTurnoNum', nextNum);

  const fondoInicial = parseFloat(document.getElementById('turno-fondo-inicial').value) || 0;
  await guardarRegistro('turnos', {
    numeroTurno: nextNum,
    usuarioId: user.id,
    usuarioNombre: user.nombre,
    fechaApertura: new Date().toISOString(),
    fondoInicial,
    estado: 'abierto'
  });

  document.getElementById('modal-abrir-turno').classList.add('oculto');
  await recargarTodo();
  actualizarEncabezado();
  if (vistaActiva === 'ventas') renderVentasYCorte();
  mostrarToast(`Turno #${nextNum} abierto`);
}

function renderProductosAdmin() {
  const q = textoBusquedaAdmin.trim().toLowerCase();
  const lista = productos.filter((p) => {
    const okCat = categoriaAdmin === 'Todas' || p.categoria === categoriaAdmin;
    const okBusq = !q || p.nombre.toLowerCase().includes(q) || p.categoria.toLowerCase().includes(q);
    return okCat && okBusq;
  });

  const cont = document.getElementById('lista-productos-admin');
  if (lista.length === 0) {
    cont.innerHTML = '<p class="empty-state">No hay productos que coincidan.</p>';
    return;
  }

  cont.innerHTML = lista.map((p) => {
    const may = p.precioMayoreo && p.minMayoreo ? `Mayoreo ${formatoMXN(p.precioMayoreo)} (${p.minMayoreo}+)` : 'Sin mayoreo';
    return `
      <div class="record-card">
        <div class="record-main">
          <div class="record-title">
            ${escapeHtml(p.nombre)}
            <span class="badge-neutral">${escapeHtml(p.categoria)}</span>
            ${p.extrasPermitidos ? '<span class="badge-ok">Extras</span>' : ''}
          </div>
          <div class="record-meta">${formatoMXN(p.precio)} · ${may} · Stock: <strong>${p.stock ?? 0}</strong></div>
        </div>
        <div class="record-right">
          <button type="button" class="btn-outline-dark btn-sm" data-editar-prod="${p.id}">Editar</button>
          <button type="button" class="btn-danger-outline btn-sm" data-eliminar-prod="${p.id}">Eliminar</button>
        </div>
      </div>
    `;
  }).join('');
}

function abrirModalProducto(prod = null) {
  document.getElementById('prod-modal-titulo').textContent = prod ? 'Editar producto' : 'Nuevo producto';
  document.getElementById('prod-id').value = prod ? prod.id : '';
  document.getElementById('prod-nombre').value = prod ? prod.nombre : '';
  document.getElementById('prod-categoria').value = prod ? prod.categoria : 'Paletas de Agua';
  document.getElementById('prod-precio').value = prod ? prod.precio : '';
  document.getElementById('prod-stock').value = prod ? (prod.stock ?? 0) : 0;
  document.getElementById('prod-mayoreo').value = prod && prod.precioMayoreo ? prod.precioMayoreo : '';
  document.getElementById('prod-min-mayoreo').value = prod && prod.minMayoreo ? prod.minMayoreo : '';
  document.getElementById('prod-extras').checked = Boolean(prod && prod.extrasPermitidos);
  document.getElementById('modal-producto').classList.remove('oculto');
}

async function guardarProducto(e) {
  e.preventDefault();
  const idRaw = document.getElementById('prod-id').value;
  const nombre = document.getElementById('prod-nombre').value.trim();
  const categoria = document.getElementById('prod-categoria').value;
  const precio = parseFloat(document.getElementById('prod-precio').value);
  const stock = parseInt(document.getElementById('prod-stock').value, 10) || 0;
  const mayRaw = document.getElementById('prod-mayoreo').value;
  const minRaw = document.getElementById('prod-min-mayoreo').value;
  const extrasPermitidos = document.getElementById('prod-extras').checked;

  const precioMayoreo = mayRaw ? parseFloat(mayRaw) : null;
  const minMayoreo = minRaw ? parseInt(minRaw, 10) : null;

  if (!nombre || isNaN(precio) || precio < 0) return;
  if ((precioMayoreo && !minMayoreo) || (!precioMayoreo && minMayoreo)) {
    mostrarToast('Completa precio y mínimo de mayoreo, o deja ambos vacíos');
    return;
  }

  const obj = {
    nombre,
    categoria,
    color: colorPorCategoria(categoria),
    precio,
    precioMayoreo: precioMayoreo || null,
    minMayoreo: minMayoreo || null,
    stock: Math.max(0, stock),
    extrasPermitidos
  };
  if (idRaw) obj.id = Number(idRaw);

  await guardarRegistro('productos', obj);
  document.getElementById('modal-producto').classList.add('oculto');
  await recargarTodo();
  renderProductos();
  renderProductosAdmin();
  mostrarToast(idRaw ? 'Producto actualizado' : 'Producto agregado');
}

async function eliminarProducto(prodId) {
  const prod = productos.find((p) => p.id === prodId);
  if (!prod) return;
  if (!confirm(`¿Eliminar "${prod.nombre}" del catálogo? Las ventas anteriores se conservarán.`)) return;

  await eliminarRegistro('productos', prodId);
  carrito = carrito.filter((item) => item.productoId !== prodId);
  await recargarTodo();
  renderProductos();
  renderProductosAdmin();
  renderCarrito();
  mostrarToast('Producto eliminado');
}

function cargarFormAjustesTicket() {
  document.getElementById('cfg-nombre-negocio').value = configTicket.nombreNegocio;
  document.getElementById('cfg-encabezado').value = configTicket.encabezado;
  document.getElementById('cfg-pie').value = configTicket.pie;
  document.getElementById('cfg-ancho').value = String(configTicket.ancho);
  document.getElementById('cfg-mostrar-al-cobrar').checked = Boolean(configTicket.mostrarAlCobrar);
  document.getElementById('cfg-mostrar-mayoreo').checked = Boolean(configTicket.mostrarMayoreo);
  document.getElementById('cfg-auto-imprimir').checked = Boolean(configTicket.autoImprimir);
}

async function guardarAjustesTicket(e) {
  e.preventDefault();
  configTicket = {
    nombreNegocio: document.getElementById('cfg-nombre-negocio').value.trim() || 'Paletería Mabel',
    encabezado: document.getElementById('cfg-encabezado').value.trim(),
    pie: document.getElementById('cfg-pie').value.trim(),
    ancho: Number(document.getElementById('cfg-ancho').value) === 80 ? 80 : 58,
    mostrarAlCobrar: document.getElementById('cfg-mostrar-al-cobrar').checked,
    mostrarMayoreo: document.getElementById('cfg-mostrar-mayoreo').checked,
    autoImprimir: document.getElementById('cfg-auto-imprimir').checked
  };
  await guardarConfig('ticket', configTicket);
  actualizarEncabezado();
  mostrarToast('Ajustes de ticket guardados');
}

function renderUsuarios() {
  const cont = document.getElementById('lista-usuarios');
  cont.innerHTML = usuarios.map((u) => `
    <div class="record-card">
      <div class="record-main">
        <div class="record-title">
          ${escapeHtml(u.nombre)}
          <span class="badge-neutral">Admin</span>
          <span class="${u.activo !== false ? 'badge-ok' : 'badge-danger'}">${u.activo !== false ? 'Activo' : 'Inactivo'}</span>
          ${usuarioActivo && usuarioActivo.id === u.id ? '<span class="badge-mayoreo">Sesión actual</span>' : ''}
        </div>
        <div class="record-meta">Usuario: ${escapeHtml(u.login)}</div>
      </div>
      <div class="record-right">
        <button type="button" class="btn-outline-dark btn-sm" data-editar-usr="${u.id}">Editar</button>
      </div>
    </div>
  `).join('');
}

function abrirModalUsuario(usr = null) {
  document.getElementById('usr-modal-titulo').textContent = usr ? 'Editar usuario Administrador' : 'Crear usuario Administrador';
  document.getElementById('usr-id').value = usr ? usr.id : '';
  document.getElementById('usr-nombre').value = usr ? usr.nombre : '';
  document.getElementById('usr-login').value = usr ? usr.login : '';
  document.getElementById('usr-pin').value = '';
  document.getElementById('usr-pin').required = !usr;
  document.getElementById('usr-pin-label').textContent = usr
    ? 'Nuevo PIN (deja vacío para conservar el actual)'
    : 'PIN de acceso (4 a 8 dígitos)';
  document.getElementById('usr-activo').checked = usr ? usr.activo !== false : true;
  document.getElementById('usr-grupo-activo').classList.toggle('oculto', !usr);
  document.getElementById('modal-usuario').classList.remove('oculto');
}

async function guardarUsuario(e) {
  e.preventDefault();
  const idRaw = document.getElementById('usr-id').value;
  const nombre = document.getElementById('usr-nombre').value.trim();
  const login = document.getElementById('usr-login').value.trim().toLowerCase();
  const pin = document.getElementById('usr-pin').value.trim();
  const activo = document.getElementById('usr-activo').checked;

  if (!nombre || !login) return;
  const duplicado = usuarios.find((u) => u.login === login && String(u.id) !== idRaw);
  if (duplicado) {
    mostrarToast('Ese nombre de usuario ya existe');
    return;
  }

  if (idRaw) {
    const existente = usuarios.find((u) => u.id === Number(idRaw));
    if (!existente) return;
    if (!activo) {
      const otrosActivos = usuarios.filter((u) => u.id !== existente.id && u.activo !== false);
      if (otrosActivos.length === 0) {
        mostrarToast('Debe quedar al menos un administrador activo');
        return;
      }
      if (usuarioActivo && usuarioActivo.id === existente.id) {
        mostrarToast('No puedes desactivar el usuario con sesión abierta');
        return;
      }
    }
    if (pin && !/^[0-9]{4,8}$/.test(pin)) {
      mostrarToast('El PIN debe tener entre 4 y 8 números');
      return;
    }
    await guardarRegistro('usuarios', {
      ...existente,
      nombre,
      login,
      activo,
      pinHash: pin ? await hashPin(pin) : existente.pinHash
    });
  } else {
    if (!/^[0-9]{4,8}$/.test(pin)) {
      mostrarToast('El PIN debe tener entre 4 y 8 números');
      return;
    }
    await guardarRegistro('usuarios', {
      nombre,
      login,
      rol: 'admin',
      activo: true,
      pinHash: await hashPin(pin),
      creadoEl: new Date().toISOString()
    });
  }

  document.getElementById('modal-usuario').classList.add('oculto');
  await recargarTodo();
  renderUsuarios();
  actualizarEncabezado();
  mostrarToast(idRaw ? 'Usuario actualizado' : 'Usuario Administrador creado');
}

function mostrarModalAuth(modo) {
  modoAuth = modo;
  document.getElementById('auth-error').classList.add('oculto');
  const esSetup = modo === 'setup';

  document.getElementById('auth-titulo').textContent = esSetup ? 'Crear Administrador inicial' : 'Iniciar sesión';
  document.getElementById('auth-subtitulo').textContent = esSetup
    ? 'Crea tu primera cuenta de Administrador para proteger la configuración y cortes.'
    : 'Selecciona tu usuario e ingresa tu PIN.';
  document.getElementById('btn-auth-submit').textContent = esSetup ? 'Crear cuenta y entrar' : 'Entrar';
  document.getElementById('auth-grupo-setup').classList.toggle('oculto', !esSetup);
  document.getElementById('auth-grupo-login').classList.toggle('oculto', esSetup);

  if (esSetup) {
    document.getElementById('auth-nombre-setup').value = '';
    document.getElementById('auth-login-setup').value = 'admin';
    document.getElementById('auth-pin-setup').value = '';
    document.getElementById('auth-pin-confirm').value = '';
  } else {
    const activos = usuarios.filter((u) => u.activo !== false);
    document.getElementById('auth-select-user').innerHTML = activos
      .map((u) => `<option value="${u.id}">${escapeHtml(u.nombre)} (${escapeHtml(u.login)})</option>`)
      .join('');
    document.getElementById('auth-pin-login').value = '';
  }

  document.getElementById('modal-auth').classList.remove('oculto');
}

async function procesarAuth(e) {
  e.preventDefault();
  const errEl = document.getElementById('auth-error');
  errEl.classList.add('oculto');

  if (modoAuth === 'setup') {
    const nombre = document.getElementById('auth-nombre-setup').value.trim();
    const login = document.getElementById('auth-login-setup').value.trim().toLowerCase();
    const pin = document.getElementById('auth-pin-setup').value.trim();
    const conf = document.getElementById('auth-pin-confirm').value.trim();

    if (!nombre || !login) {
      errEl.textContent = 'Completa tu nombre y usuario.';
      errEl.classList.remove('oculto');
      return;
    }
    if (!/^[0-9]{4,8}$/.test(pin)) {
      errEl.textContent = 'El PIN debe tener entre 4 y 8 números.';
      errEl.classList.remove('oculto');
      return;
    }
    if (pin !== conf) {
      errEl.textContent = 'Los PIN no coinciden.';
      errEl.classList.remove('oculto');
      return;
    }

    const id = await guardarRegistro('usuarios', {
      nombre,
      login,
      rol: 'admin',
      activo: true,
      pinHash: await hashPin(pin),
      creadoEl: new Date().toISOString()
    });
    localStorage.setItem(SESSION_USER_KEY, String(id));
    await recargarTodo();
    usuarioActivo = usuarios.find((u) => u.id === id);
    document.getElementById('modal-auth').classList.add('oculto');
    actualizarEncabezado();
    mostrarToast('Cuenta Administrador creada');
    if (!turnoActual) abrirModalNuevoTurno(true);
    return;
  }

  const selId = Number(document.getElementById('auth-select-user').value);
  const pin = document.getElementById('auth-pin-login').value.trim();
  const user = usuarios.find((u) => u.id === selId && u.activo !== false);
  if (!user) return;

  if ((await hashPin(pin)) !== user.pinHash) {
    errEl.textContent = 'PIN incorrecto.';
    errEl.classList.remove('oculto');
    return;
  }

  usuarioActivo = user;
  localStorage.setItem(SESSION_USER_KEY, String(user.id));
  document.getElementById('modal-auth').classList.add('oculto');
  actualizarEncabezado();
  if (vistaActiva === 'ajustes') renderUsuarios();
  if (vistaActiva === 'ventas') renderVentasYCorte();
  mostrarToast(`Hola, ${user.nombre}`);
  if (!turnoActual) abrirModalNuevoTurno(true);
}

async function exportarRespaldo() {
  const [prods, ventas, config, usrs, turnos, movs, cortes] = await Promise.all([
    leerStore('productos'),
    leerStore('ventas'),
    leerStore('config'),
    leerStore('usuarios'),
    leerStore('turnos'),
    leerStore('movimientos'),
    leerStore('cortes')
  ]);
  const fecha = fechaLocalISO();
  const data = {
    version: 2,
    negocio: configTicket.nombreNegocio,
    exportadoEl: new Date().toISOString(),
    config,
    productos: prods,
    ventas,
    usuarios: usrs,
    turnos,
    movimientos: movs,
    cortes
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `respaldo-paleteria-${fecha}.json`;
  a.click();
  URL.revokeObjectURL(url);
  mostrarToast('Respaldo JSON descargado');
}

async function restaurarRespaldo(file) {
  if (!file) return;
  try {
    const texto = await file.text();
    const data = JSON.parse(texto);
    if (!Array.isArray(data.productos) || !Array.isArray(data.ventas)) {
      mostrarToast('Archivo de respaldo no válido');
      return;
    }
    if (!confirm('Esto reemplazará los datos actuales por los del respaldo. ¿Continuar?')) return;

    const stores = ['productos', 'ventas', 'config', 'usuarios', 'turnos', 'movimientos', 'cortes'];
    const tx = db.transaction(stores, 'readwrite');
    stores.forEach((s) => {
      if (Array.isArray(data[s])) {
        const st = tx.objectStore(s);
        st.clear();
        data[s].forEach((item) => st.put(item));
      }
    });

    tx.oncomplete = async () => {
      const savedTicket = await obtenerConfig('ticket');
      configTicket = { ...DEFAULT_TICKET_CONFIG, ...(savedTicket || {}) };
      await recargarTodo();
      renderProductos();
      renderProductosAdmin();
      renderVentasYCorte();
      renderUsuarios();
      cargarFormAjustesTicket();
      actualizarEncabezado();
      mostrarToast('Respaldo restaurado correctamente');
      if (usuarios.length === 0) mostrarModalAuth('setup');
      else if (!usuarioActivo) mostrarModalAuth('login');
    };
    tx.onerror = () => mostrarToast('Error al restaurar respaldo');
  } catch {
    mostrarToast('No se pudo leer el archivo JSON');
  }
}

function enlazarEventos() {
  document.querySelector('.main-nav').addEventListener('click', (e) => {
    const tab = e.target.closest('.nav-tab');
    if (tab) cambiarVista(tab.dataset.view);
  });

  document.getElementById('btn-cambiar-usuario').addEventListener('click', () => {
    if (usuarios.length === 0) mostrarModalAuth('setup');
    else mostrarModalAuth('login');
  });

  document.getElementById('btn-banner-abrir-turno').addEventListener('click', () => abrirModalNuevoTurno(true));

  document.getElementById('input-busqueda').addEventListener('input', (e) => {
    textoBusqueda = e.target.value;
    renderProductos();
  });

  document.getElementById('barra-categorias').addEventListener('click', (e) => {
    const btn = e.target.closest('.cat-btn');
    if (!btn) return;
    categoriaActiva = btn.dataset.cat;
    renderCategorias();
    renderProductos();
  });

  document.getElementById('grid-productos').addEventListener('click', (e) => {
    const card = e.target.closest('.product-card');
    if (!card) return;
    const prod = productos.find((p) => p.id === Number(card.dataset.id));
    if (!prod) return;
    if (prod.extrasPermitidos) abrirModalExtras(prod);
    else agregarAlCarrito(prod);
  });

  document.getElementById('lista-carrito').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-accion]');
    if (!btn) return;
    const idx = carrito.findIndex((i) => i.key === btn.dataset.key);
    if (idx === -1) return;
    if (btn.dataset.accion === 'inc') carrito[idx].cantidad += 1;
    if (btn.dataset.accion === 'dec') {
      carrito[idx].cantidad -= 1;
      if (carrito[idx].cantidad <= 0) carrito.splice(idx, 1);
    }
    if (btn.dataset.accion === 'del') carrito.splice(idx, 1);
    renderCarrito();
  });

  document.getElementById('btn-vaciar').addEventListener('click', () => {
    if (carrito.length === 0) return;
    carrito = [];
    renderCarrito();
  });

  document.getElementById('mobile-cart-bar').addEventListener('click', () => {
    document.getElementById('ticket-panel').classList.add('abierto');
  });

  document.getElementById('btn-cerrar-ticket').addEventListener('click', () => {
    document.getElementById('ticket-panel').classList.remove('abierto');
  });

  document.getElementById('lista-extras').addEventListener('click', (e) => {
    const chip = e.target.closest('.extra-chip');
    if (!chip) return;
    const id = chip.dataset.extra;
    if (extrasSeleccionados.has(id)) extrasSeleccionados.delete(id);
    else extrasSeleccionados.add(id);
    renderExtrasChips();
  });

  document.getElementById('btn-extras-cancelar').addEventListener('click', cerrarModalExtras);
  document.getElementById('btn-extras-directo').addEventListener('click', () => {
    if (!productoPendienteExtras) return;
    agregarAlCarrito(productoPendienteExtras, [], '');
    cerrarModalExtras();
  });
  document.getElementById('btn-extras-agregar').addEventListener('click', () => {
    if (!productoPendienteExtras) return;
    const extras = EXTRAS_DISPONIBLES.filter((ex) => extrasSeleccionados.has(ex.id));
    agregarAlCarrito(productoPendienteExtras, extras, document.getElementById('input-nota-sabor').value);
    cerrarModalExtras();
  });

  document.getElementById('btn-cobrar').addEventListener('click', abrirModalCobro);
  document.getElementById('btn-cobro-cancelar').addEventListener('click', () => {
    document.getElementById('modal-cobro').classList.add('oculto');
  });

  document.getElementById('metodos-pago').addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    metodoPago = btn.dataset.metodo;
    actualizarEstadoMetodoPago();
  });

  document.getElementById('botones-rapidos').addEventListener('click', (e) => {
    const btn = e.target.closest('.cash-btn');
    if (!btn) return;
    const total = totalCarrito();
    document.getElementById('input-pago-con').value = (btn.dataset.monto === 'exacto' ? total : Number(btn.dataset.monto)).toFixed(2);
    actualizarCambio();
  });

  document.getElementById('input-pago-con').addEventListener('input', actualizarCambio);
  document.getElementById('btn-confirmar-venta').addEventListener('click', finalizarVenta);

  document.querySelector('.subtabs-row').addEventListener('click', (e) => {
    const btn = e.target.closest('.subtab-btn');
    if (!btn) return;
    subtabVentas = btn.dataset.subtab;
    renderVentasYCorte();
  });

  document.getElementById('btn-movimiento-caja').addEventListener('click', () => {
    if (!turnoActual) return;
    document.getElementById('mov-monto').value = '';
    document.getElementById('mov-motivo').value = '';
    document.getElementById('modal-movimiento').classList.remove('oculto');
  });
  document.getElementById('btn-mov-cancelar').addEventListener('click', () => {
    document.getElementById('modal-movimiento').classList.add('oculto');
  });
  document.getElementById('form-movimiento').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!turnoActual) return;
    const tipo = document.getElementById('mov-tipo').value;
    const monto = parseFloat(document.getElementById('mov-monto').value) || 0;
    const motivo = document.getElementById('mov-motivo').value.trim();
    if (monto <= 0 || !motivo) return;
    await guardarRegistro('movimientos', {
      turnoId: turnoActual.id,
      tipo,
      monto,
      motivo,
      usuarioNombre: usuarioActivo ? usuarioActivo.nombre : 'Admin',
      fecha: new Date().toISOString()
    });
    document.getElementById('modal-movimiento').classList.add('oculto');
    await recargarTodo();
    renderVentasYCorte();
    mostrarToast('Movimiento registrado');
  });

  document.getElementById('lista-movimientos').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-del-mov]');
    if (!btn) return;
    if (!confirm('¿Eliminar este movimiento de caja?')) return;
    await eliminarRegistro('movimientos', Number(btn.dataset.delMov));
    await recargarTodo();
    renderVentasYCorte();
  });

  document.getElementById('lista-ventas').addEventListener('click', (e) => {
    const verVenta = e.target.closest('[data-ver-venta]');
    if (verVenta) {
      const v = ventasCache.find((x) => x.id === Number(verVenta.dataset.verVenta));
      if (v) abrirPreviewTicket(construirTextoTicketVenta(v));
      return;
    }
    const cancelBtn = e.target.closest('[data-cancelar-venta]');
    if (cancelBtn) {
      cancelarVenta(Number(cancelBtn.dataset.cancelarVenta));
      return;
    }
    const verCorte = e.target.closest('[data-ver-corte]');
    if (verCorte) {
      const c = cortesCache.find((x) => x.id === Number(verCorte.dataset.verCorte));
      if (c) abrirPreviewTicket(construirTextoTicketCorte(c));
    }
  });

  document.getElementById('btn-abrir-corte').addEventListener('click', abrirModalCorte);
  document.getElementById('btn-corte-cancelar').addEventListener('click', () => {
    document.getElementById('modal-corte').classList.add('oculto');
  });
  document.getElementById('corte-contado').addEventListener('input', actualizarDiferenciaCorte);
  document.getElementById('form-corte').addEventListener('submit', guardarCorte);
  document.getElementById('btn-exportar-csv').addEventListener('click', exportarVentasCSV);

  document.getElementById('turno-usuario-select').addEventListener('change', actualizarPinCambioTurno);
  document.getElementById('btn-turno-cancelar').addEventListener('click', () => {
    document.getElementById('modal-abrir-turno').classList.add('oculto');
  });
  document.getElementById('form-abrir-turno').addEventListener('submit', guardarNuevoTurno);

  document.getElementById('input-busqueda-admin').addEventListener('input', (e) => {
    textoBusquedaAdmin = e.target.value;
    renderProductosAdmin();
  });
  document.getElementById('select-cat-admin').addEventListener('change', (e) => {
    categoriaAdmin = e.target.value;
    renderProductosAdmin();
  });
  document.getElementById('btn-nuevo-producto').addEventListener('click', () => abrirModalProducto(null));
  document.getElementById('btn-prod-cancelar').addEventListener('click', () => {
    document.getElementById('modal-producto').classList.add('oculto');
  });
  document.getElementById('form-producto').addEventListener('submit', guardarProducto);
  document.querySelectorAll('.btn-add-stock').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById('prod-stock');
      inp.value = String((parseInt(inp.value, 10) || 0) + Number(btn.dataset.add));
    });
  });
  document.getElementById('lista-productos-admin').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-editar-prod]');
    if (edit) {
      const prod = productos.find((p) => p.id === Number(edit.dataset.editarProd));
      if (prod) abrirModalProducto(prod);
      return;
    }
    const del = e.target.closest('[data-eliminar-prod]');
    if (del) eliminarProducto(Number(del.dataset.eliminarProd));
  });

  document.getElementById('form-ticket').addEventListener('submit', guardarAjustesTicket);
  document.getElementById('btn-probar-ticket').addEventListener('click', () => {
    const demo = {
      folio: 'PRUEBA-01',
      fecha: new Date().toISOString(),
      metodoPago: 'efectivo',
      total: 63,
      pagoCon: 100,
      cambio: 37,
      estado: 'activa',
      usuarioNombre: usuarioActivo ? usuarioActivo.nombre : 'Admin',
      items: [
        { cantidad: 1, nombre: 'Paleta Limón', esMayoreo: false, extras: '', nota: '', subtotal: 18 },
        { cantidad: 1, nombre: 'Helado 2 Bolas', esMayoreo: false, extras: 'Chamoy', nota: 'Mango y fresa', subtotal: 45 }
      ]
    };
    abrirPreviewTicket(construirTextoTicketVenta(demo));
  });

  document.getElementById('btn-nuevo-usuario').addEventListener('click', () => abrirModalUsuario(null));
  document.getElementById('btn-usr-cancelar').addEventListener('click', () => {
    document.getElementById('modal-usuario').classList.add('oculto');
  });
  document.getElementById('form-usuario').addEventListener('submit', guardarUsuario);
  document.getElementById('lista-usuarios').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-editar-usr]');
    if (!btn) return;
    const usr = usuarios.find((u) => u.id === Number(btn.dataset.editarUsr));
    if (usr) abrirModalUsuario(usr);
  });

  document.getElementById('form-auth').addEventListener('submit', procesarAuth);
  document.getElementById('btn-respaldo').addEventListener('click', exportarRespaldo);
  document.getElementById('input-restaurar-json').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    await restaurarRespaldo(file);
    e.target.value = '';
  });

  document.getElementById('btn-ticket-imprimir').addEventListener('click', ejecutarImpresionSistema);
  document.getElementById('btn-ticket-compartir').addEventListener('click', async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text: textoTicketActual });
      } else {
        await navigator.clipboard.writeText(textoTicketActual);
        mostrarToast('Ticket copiado al portapapeles');
      }
    } catch {
      mostrarToast('No se pudo compartir');
    }
  });
  document.getElementById('btn-ticket-cerrar').addEventListener('click', () => {
    document.getElementById('modal-ticket').classList.add('oculto');
    if (abrirTurnoDespuesTicket) {
      abrirTurnoDespuesTicket = false;
      abrirModalNuevoTurno(true);
    }
  });
}

function registrarServiceWorker() {
  const esLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || esLocal)) {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.update().catch(() => {});
    }).catch((err) => {
      console.warn('No se pudo registrar el Service Worker:', err);
    });
  }
}

async function iniciarApp() {
  db = await abrirBD();
  await inicializarDatos();
  await recargarTodo();

  poblarSelectoresCategorias();
  renderCategorias();
  renderProductos();
  renderCarrito();
  cargarFormAjustesTicket();
  enlazarEventos();
  registrarServiceWorker();

  const savedUserId = Number(localStorage.getItem(SESSION_USER_KEY));
  if (usuarios.length === 0) {
    actualizarEncabezado();
    mostrarModalAuth('setup');
    return;
  }

  usuarioActivo = usuarios.find((u) => u.id === savedUserId && u.activo !== false) || null;
  actualizarEncabezado();
  if (!usuarioActivo) {
    mostrarModalAuth('login');
  } else if (!turnoActual) {
    abrirModalNuevoTurno(true);
  }
}

iniciarApp().catch((err) => {
  console.error('Error al iniciar la app:', err);
  mostrarToast('Error al abrir la base de datos local');
});
