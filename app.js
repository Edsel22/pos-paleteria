const DB_NAME = 'PaleteriaMabelPOS';
const DB_VERSION = 1;

const CATEGORIAS = [
  { id: 'Todas', color: '#0f172a' },
  { id: 'Paletas de Agua', color: '#0ea5e9' },
  { id: 'Paletas de Leche', color: '#ec4899' },
  { id: 'Helados', color: '#8b5cf6' },
  { id: 'Aguas Frescas', color: '#10b981' },
  { id: 'Botanas', color: '#f59e0b' }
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

let db = null;
let productos = [];
let carrito = [];
let categoriaActiva = 'Todas';
let textoBusqueda = '';
let productoPendienteExtras = null;
let extrasSeleccionados = new Set();
let metodoPago = 'efectivo';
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

function mostrarToast(mensaje) {
  const el = document.getElementById('toast');
  el.textContent = mensaje;
  el.classList.remove('oculto');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('oculto'), 2200);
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
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function contarProductos() {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('productos', 'readonly');
    const req = tx.objectStore('productos').count();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function inicializarDatos() {
  const total = await contarProductos();
  if (total > 0) return;

  return new Promise((resolve, reject) => {
    const tx = db.transaction(['productos', 'config'], 'readwrite');
    const prodStore = tx.objectStore('productos');
    PRODUCTOS_INICIALES.forEach((p) => prodStore.add(p));
    tx.objectStore('config').put({ key: 'folio', value: 1 });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function leerStore(nombreStore) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(nombreStore, 'readonly');
    const req = tx.objectStore(nombreStore).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function cargarProductos() {
  productos = await leerStore('productos');
  renderProductos();
}

async function actualizarResumenHoy() {
  const ventas = await leerStore('ventas');
  const hoyStr = new Date().toDateString();
  const ventasHoy = ventas.filter((v) => new Date(v.fecha).toDateString() === hoyStr);
  const totalHoy = ventasHoy.reduce((sum, v) => sum + v.total, 0);
  document.getElementById('resumen-hoy').textContent =
    `Hoy: ${formatoMXN(totalHoy)} · ${ventasHoy.length} tickets`;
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
    const coincideCat = categoriaActiva === 'Todas' || p.categoria === categoriaActiva;
    const coincideBusq = !q || p.nombre.toLowerCase().includes(q) || p.categoria.toLowerCase().includes(q);
    return coincideCat && coincideBusq;
  });

  if (filtrados.length === 0) {
    grid.innerHTML = '<p class="empty-state">No se encontraron productos.</p>';
    return;
  }

  grid.innerHTML = filtrados.map((p) => {
    const lowStock = p.stock <= 5;
    const infoMayoreo = p.precioMayoreo && p.minMayoreo
      ? `<span class="product-wholesale">Mayoreo ${formatoMXN(p.precioMayoreo)} (${p.minMayoreo}+)</span>`
      : '';
    return `
      <button
        type="button"
        class="product-card"
        style="--card-accent: ${escapeHtml(p.color || '#e11d48')};"
        data-id="${p.id}"
      >
        <span class="product-name">${escapeHtml(p.nombre)}</span>
        <div class="product-meta">
          <span class="product-price">${formatoMXN(p.precio)}</span>
          ${infoMayoreo}
          <span class="product-stock ${lowStock ? 'low' : ''}">Stock: ${p.stock}</span>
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
    const precioBaseAplicado = esMayoreo ? item.precioMayoreo : item.precio;
    const precioExtras = item.extras.reduce((sum, e) => sum + e.precio, 0);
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
      precio: prod.precio,
      precioMayoreo: prod.precioMayoreo,
      minMayoreo: prod.minMayoreo,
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
    const subTexto = [
      `${formatoMXN(l.unitarioFinal)} c/u`,
      detalleExtras,
      l.nota
    ].filter(Boolean).join(' · ');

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
  const cont = document.getElementById('lista-extras');
  cont.innerHTML = EXTRAS_DISPONIBLES.map((ext) => `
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
  const total = totalCarrito();
  if (total <= 0) return;
  metodoPago = 'efectivo';
  document.getElementById('cobro-total').textContent = formatoMXN(total);
  document.getElementById('input-pago-con').value = total.toFixed(2);
  actualizarEstadoMetodoPago();
  actualizarCambio();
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
  const btnConfirmar = document.getElementById('btn-confirmar-venta');

  if (diff < -0.001) {
    box.textContent = `Falta: ${formatoMXN(Math.abs(diff))}`;
    box.classList.add('faltante');
    btnConfirmar.disabled = true;
  } else {
    box.textContent = `Cambio: ${formatoMXN(Math.max(0, diff))}`;
    box.classList.remove('faltante');
    btnConfirmar.disabled = false;
  }
}

function finalizarVenta() {
  const lineas = calcularLineasCarrito();
  if (lineas.length === 0) return;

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

  let folioAsignado = '';

  const folioReq = configStore.get('folio');
  folioReq.onsuccess = () => {
    const numero = folioReq.result ? folioReq.result.value : 1;
    folioAsignado = 'M-' + String(numero).padStart(4, '0');
    configStore.put({ key: 'folio', value: numero + 1 });

    ventasStore.add({
      folio: folioAsignado,
      fecha: new Date().toISOString(),
      metodoPago,
      total,
      pagoCon,
      cambio,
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
    });

    vendidosPorId.forEach((qty, prodId) => {
      const pReq = prodStore.get(prodId);
      pReq.onsuccess = () => {
        const prod = pReq.result;
        if (prod) {
          prod.stock = Math.max(0, (prod.stock || 0) - qty);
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
    await cargarProductos();
    await actualizarResumenHoy();
    mostrarToast(`Venta ${folioAsignado} guardada`);
  };

  tx.onerror = () => {
    mostrarToast('Error al guardar la venta');
  };
}

async function exportarRespaldo() {
  const [prods, ventas, config] = await Promise.all([
    leerStore('productos'),
    leerStore('ventas'),
    leerStore('config')
  ]);
  const fecha = new Date().toISOString().slice(0, 10);
  const data = {
    negocio: 'Paletería Mabel',
    exportadoEl: new Date().toISOString(),
    config,
    productos: prods,
    ventas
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

function enlazarEventos() {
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
    if (prod.extrasPermitidos) {
      abrirModalExtras(prod);
    } else {
      agregarAlCarrito(prod);
    }
  });

  document.getElementById('lista-carrito').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-accion]');
    if (!btn) return;
    const key = btn.dataset.key;
    const idx = carrito.findIndex((i) => i.key === key);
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
    const extras = EXTRAS_DISPONIBLES.filter((e) => extrasSeleccionados.has(e.id));
    const nota = document.getElementById('input-nota-sabor').value;
    agregarAlCarrito(productoPendienteExtras, extras, nota);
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
    const valor = btn.dataset.monto === 'exacto' ? total : Number(btn.dataset.monto);
    document.getElementById('input-pago-con').value = valor.toFixed(2);
    actualizarCambio();
  });

  document.getElementById('input-pago-con').addEventListener('input', actualizarCambio);
  document.getElementById('btn-confirmar-venta').addEventListener('click', finalizarVenta);
  document.getElementById('btn-respaldo').addEventListener('click', exportarRespaldo);
}

function registrarServiceWorker() {
  const esLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || esLocal)) {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('No se pudo registrar el Service Worker:', err);
    });
  }
}

async function iniciarApp() {
  db = await abrirBD();
  await inicializarDatos();
  renderCategorias();
  await cargarProductos();
  await actualizarResumenHoy();
  renderCarrito();
  enlazarEventos();
  registrarServiceWorker();
}

iniciarApp().catch((err) => {
  console.error('Error al iniciar la app:', err);
  mostrarToast('Error al abrir la base de datos local');
});
