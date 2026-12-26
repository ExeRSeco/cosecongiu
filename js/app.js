/**
 * ====================================================================
 * TIENDA DE MOLDES DIGITALES - ECOMERCE MVP
 * Código simple, claro y comentado para aprender JavaScript paso a paso.
 * ====================================================================
 */

// 1. DATOS INICIALES POR DEFECTO
// En producción la tienda inicia limpia sin moldes demo precargados
const PRODUCTOS_POR_DEFECTO = [];

// Pedidos iniciales en producción (comienza vacío sin datos de prueba)
const PEDIDOS_POR_DEFECTO = [];

// Enlace de video tutorial general (si el molde no tiene uno propio configurado en el admin)
const ENLACE_VIDEO_GENERAL = "";

// Claves utilizadas para guardar en el almacenamiento del navegador (localStorage y sessionStorage)
const STORAGE_PRODUCTOS = "tienda_moldes_productos";
const STORAGE_CARRITO = "tienda_moldes_carrito";
const STORAGE_PEDIDOS = "tienda_moldes_pedidos";
const STORAGE_ADMIN_AUTH = "cose_admin_auth";
const STORAGE_DATOS_BANCO = "cose_datos_bancarios";
const STORAGE_CATEGORIAS = "cose_categorias_moldes";

// Categorías oficiales por defecto de la tienda de moldes
const CATEGORIAS_POR_DEFECTO = [
  "Vestidos",
  "Pantalones",
  "Camisas",
  "Bolsos y Accesorios",
  "Otros"
];

let categorias = [...CATEGORIAS_POR_DEFECTO];

// Datos bancarios, Mercado Pago y de contacto iniciales por defecto para cobro y atención al cliente
const DATOS_BANCARIOS_POR_DEFECTO = {
  banco: "Banco Nación / Mercado Pago",
  titular: "Cosé con Giu - Moldes Digitales",
  alias: "COSE.CON.GIU",
  cbu: "0000003100012345678901",
  cuit: "27-38491204-4",
  whatsapp: "+54 9 381 358-1558",
  instagram: "@cosecongiu",
  mercadoPagoAlias: "COSECONGIU.MP"
};

let datosBancarios = { ...DATOS_BANCARIOS_POR_DEFECTO };
let archivoComprobanteSeleccionado = null;
let archivoComprobanteDataUrl = null;
let metodoPagoCheckout = "mercadopago"; // "mercadopago" | "transferencia"

/**
 * ====================================================================
 * UTILIDADES DE FECHAS LOCALES (Reglas de la skill local-dates)
 * ====================================================================
 */
function obtenerFechaLocalTexto(d = new Date()) {
  const anio = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${dia}/${mes}/${anio}`;
}

function obtenerFechaLocalHoraTexto(d = new Date()) {
  const fechaStr = obtenerFechaLocalTexto(d);
  const hora = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${fechaStr}, ${hora}:${min}`;
}

/**
 * Genera un código de pedido único y resistente a colisiones
 */
function generarCodigoPedido(prefijo = "ORD") {
  const tiempo = Date.now().toString(36).toUpperCase();
  const aleatorio = Math.floor(1000 + Math.random() * 9000);
  return `${prefijo}-${tiempo}-${aleatorio}`;
}

/**
 * Valida si una URL utiliza protocolos web seguros (evita javascript: o esquemas maliciosos)
 */
function esUrlSegura(url) {
  if (!url || typeof url !== "string") return false;
  const u = url.trim().toLowerCase();
  return (
    u.startsWith("https://") ||
    u.startsWith("http://") ||
    u.startsWith("blob:") ||
    u.startsWith("data:image/jpeg") ||
    u.startsWith("data:image/jpg") ||
    u.startsWith("data:image/png") ||
    u.startsWith("data:image/webp") ||
    u.startsWith("data:image/gif") ||
    u.startsWith("data:application/pdf")
  );
}

/**
 * ====================================================================
 * UTILIDADES DE ICONOS VECTORIALES (LUCIDE ICONS)
 * ====================================================================
 */
function actualizarIconosLucide() {
  if (typeof lucide !== "undefined" && lucide.createIcons) {
    lucide.createIcons();
  }
}

function renderIconoMolde(icono, clase = "") {
  const mapa = {
    "👗": "scissors",
    "👖": "layers",
    "👔": "shirt",
    "👜": "shopping-bag",
    "🧵": "scissors",
    "📄": "file-text",
    "scissors": "scissors",
    "shirt": "shirt",
    "shopping-bag": "shopping-bag",
    "file-text": "file-text",
    "sparkles": "sparkles",
    "layers": "layers"
  };
  const iconoLucide = mapa[icono] || (icono && icono.length > 2 ? icono : "scissors");
  return `<i data-lucide="${iconoLucide}" class="${clase}"></i>`;
}

// Metadatos uniformes por nivel de dificultad de moldería
const NIVELES_DIFICULTAD = {
  principiante: {
    clave: "principiante",
    etiqueta: "Principiante",
    nivel: 1,
    clase: "nivel-principiante",
    icono: "sparkles",
    aclaracion: "Ideal si recién empezás en la costura o buscás un proyecto simple, rápido y guiado paso a paso."
  },
  intermedio: {
    clave: "intermedio",
    etiqueta: "Intermedio",
    nivel: 2,
    clase: "nivel-intermedio",
    icono: "layers",
    aclaracion: "Pensado para quienes ya dominan costuras rectas básicas e incorporan cierres, forrería o vistas."
  },
  avanzado: {
    clave: "avanzado",
    etiqueta: "Avanzado",
    nivel: 3,
    clase: "nivel-avanzado",
    icono: "zap",
    aclaracion: "Requiere experiencia previa con máquina de coser, terminaciones cuidadas y armado en varias etapas."
  },
  experto: {
    clave: "experto",
    etiqueta: "Experto",
    nivel: 4,
    clase: "nivel-experto",
    icono: "trophy",
    aclaracion: "Moldería técnica de alta complejidad con múltiples piezas, estructura y acabados profesionales."
  }
};

function normalizarDificultad(valor) {
  if (!valor || typeof valor !== "string") return "";
  const limpia = valor
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return NIVELES_DIFICULTAD[limpia] ? limpia : "";
}

function obtenerMetaDificultad(valor) {
  const clave = normalizarDificultad(valor);
  return clave ? NIVELES_DIFICULTAD[clave] : null;
}

function renderBarrasDificultad(nivelNum) {
  let html = '<span class="difficulty-bars" aria-hidden="true">';
  for (let i = 1; i <= 4; i++) {
    html += `<span class="difficulty-bar ${i <= nivelNum ? 'active' : ''}"></span>`;
  }
  html += '</span>';
  return html;
}

function renderBadgeDificultad(valor, esCompactoAdmin = false) {
  const meta = obtenerMetaDificultad(valor);
  if (!meta) return "";
  const claseBase = esCompactoAdmin ? "difficulty-chip-mini" : "product-difficulty-badge";
  return `
    <span class="${claseBase} ${meta.clase}" title="Nivel de dificultad: ${escaparHTML(meta.etiqueta)}">
      ${renderBarrasDificultad(meta.nivel)}
      <span>${escaparHTML(meta.etiqueta)}</span>
    </span>
  `;
}

function renderCartelDificultadProducto(valor) {
  const meta = obtenerMetaDificultad(valor);
  if (!meta) return "";
  return `
    <div class="product-detail-difficulty-card ${meta.clase}" role="note" aria-label="Nivel de dificultad del molde">
      <div class="product-detail-difficulty-icon">
        <i data-lucide="${meta.icono}" class="ui-icon"></i>
      </div>
      <div class="product-detail-difficulty-body">
        <div class="product-detail-difficulty-top">
          <span class="product-detail-difficulty-title">Nivel de dificultad: ${escaparHTML(meta.etiqueta)}</span>
          ${renderBarrasDificultad(meta.nivel)}
        </div>
        <p class="product-detail-difficulty-note">${escaparHTML(meta.aclaracion)}</p>
      </div>
    </div>
  `;
}

/**
 * Ejecuta fetch en navegador con timeout explícito para evitar esperas colgadas ante red lenta.
 */
async function fetchConTimeout(url, options = {}, timeoutMs = 15000) {
  if (typeof AbortController === "undefined") {
    return fetch(url, options);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Devuelve únicamente las URLs de imagen seguras de un molde (portada o carrusel).
 */
function obtenerImagenesSegurasProducto(producto) {
  if (!producto) return [];
  const lista = (Array.isArray(producto.imagenes) && producto.imagenes.length > 0)
    ? producto.imagenes
    : (producto.imagen ? [producto.imagen] : []);
  return lista.filter(esUrlSegura);
}

/**
 * Puebla los selectores de nivel de dificultad desde NIVELES_DIFICULTAD (fuente única).
 */
function renderSelectsDificultad() {
  const niveles = Object.values(NIVELES_DIFICULTAD);
  const opcionesHtml = niveles
    .map(n => `<option value="${escaparHTML(n.clave)}">${escaparHTML(n.etiqueta)}</option>`)
    .join("");

  const selectFiltro = document.getElementById("catalogo-dificultad");
  if (selectFiltro) {
    selectFiltro.innerHTML = `<option value="todas">Todos los niveles</option>${opcionesHtml}`;
    selectFiltro.value = filtrosCatalogo.dificultad || "todas";
  }

  const selectAdmin = document.getElementById("producto-dificultad");
  if (selectAdmin) {
    const valorPrevio = normalizarDificultad(selectAdmin.value);
    selectAdmin.innerHTML = `<option value="">Sin especificar (no mostrar etiqueta)</option>${opcionesHtml}`;
    selectAdmin.value = valorPrevio;
  }
}

// Variables globales del estado de nuestra tienda
let productos = [];
let carrito = [];
let pedidos = [];
// Cache temporal para reutilizar una orden ya guardada en Supabase si falla MP y el cliente reintenta
let ordenMpPendienteCache = null;

// Estados de filtrado y búsqueda reactiva
let filtrosCatalogo = {
  busqueda: "",
  categoria: "todas",
  dificultad: "todas",
  orden: "defecto" // "defecto", "precio-menor", "precio-mayor", "nombre"
};

const STORAGE_ADMIN_TAB = "cose_admin_active_tab";
const TABS_ADMIN_VALIDOS = ["ventas", "catalogo", "banco"];
const PEDIDOS_POR_PAGINA_ADMIN = 10;
let tabAdminActual = "ventas";

let filtrosAdmin = {
  busqueda: "",
  estado: "todos",
  fechaRapida: "todas",
  fechaEspecifica: "",
  pagina: 1
};

// Conjunto para controlar qué pedidos están expandidos en la lista de ventas
let pedidosExpandidos = new Set();

/**
 * Restaura la vista correspondiente según el hash de la URL.
 * Permite deep linking: recargar la página mantiene la vista actual.
 * Soporta hashes como #producto-5, #carrito, #admin.
 */
function restaurarVistaDesdeHash() {
  const hash = location.hash;
  if (!hash || hash === "#catalogo") {
    // Si la vista actual no es catálogo (ej. usuario presionó "Atrás" en el navegador), volver al catálogo
    const viewCatalogo = document.getElementById("view-catalogo");
    if (viewCatalogo && viewCatalogo.style.display === "none") {
      cambiarVista("catalogo");
    }
    return;
  }

  if (hash.startsWith("#producto-")) {
    const idStr = hash.replace("#producto-", "");
    const productoId = parseInt(idStr, 10);
    if (!isNaN(productoId)) {
      const producto = productos.find(p => p.id === productoId);
      if (producto) {
        verDetalleProducto(productoId);
        return;
      }
    }
  } else if (hash === "#carrito") {
    cambiarVista("carrito");
    return;
  } else if (hash === "#admin") {
    cambiarVista("admin");
    return;
  }
}

/**
 * ====================================================================
 * 0. ERROR BOUNDARIES Y DIÁLOGOS ESTILIZADOS (SISTEMA DE RESILIENCIA)
 * ====================================================================
 */
const registroErroresBoundary = [];
let ultimoErrorBoundaryFirma = "";
let ultimoErrorBoundaryTs = 0;
let errorBoundaryActual = null;
let callbackReintentoBoundary = null;
let resolverDialogoPendiente = null;

function inicializarErrorBoundariesGlobales() {
  if (typeof window === "undefined" || window.__coseErrorBoundariesActivos) return;
  window.__coseErrorBoundariesActivos = true;

  window.addEventListener("error", (event) => {
    // Ignorar errores benignos de red/layout del navegador sin impacto funcional
    const msg = String(event?.message || "");
    if (msg.includes("ResizeObserver loop")) return;
    const errObj = event?.error || new Error(msg || "Error de ejecución en la aplicación");
    const origen = event?.filename ? `${event.filename.split("/").pop()}:${event.lineno || 0}` : "Script";
    registrarYMostrarErrorBoundary(`Runtime (${origen})`, errObj);
  });

  window.addEventListener("unhandledrejection", (event) => {
    const razon = event?.reason;
    const msg = typeof razon === "string" ? razon : (razon?.message || "");
    // No bloquear por errores menores de carga de iconos o extensiones
    if (msg.includes("lucide") || msg.includes("Extension context")) return;
    const errObj = razon instanceof Error ? razon : new Error(msg || "Error asíncrono inesperado");
    registrarYMostrarErrorBoundary("Operación Asíncrona", errObj);
  });
}

function construirDetalleError(contexto, error) {
  const mensaje = error?.message ? String(error.message) : String(error || "Error desconocido");
  const stack = error?.stack ? String(error.stack).split("\n").slice(0, 6).join("\n") : "Sin traza disponible";
  const hora = new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return { contexto, mensaje, stack, hora };
}

function registrarYMostrarErrorBoundary(contexto, error, reintentarFn = null, contenedor = null) {
  const info = construirDetalleError(contexto, error);
  console.error(`[ErrorBoundary - ${contexto}]`, error);

  registroErroresBoundary.unshift(info);
  if (registroErroresBoundary.length > 20) registroErroresBoundary.pop();

  if (contenedor) {
    renderizarFallbackErrorBoundary(contenedor, info, reintentarFn);
    return;
  }

  // Deduplicación anti-bucle si el mismo error se dispara repetidamente en 2.5s
  const firma = `${contexto}|${info.mensaje}`;
  const ahora = Date.now();
  if (firma === ultimoErrorBoundaryFirma && ahora - ultimoErrorBoundaryTs < 2500) {
    return;
  }
  ultimoErrorBoundaryFirma = firma;
  ultimoErrorBoundaryTs = ahora;

  mostrarErrorBoundaryGlobal(info, reintentarFn);
}

/**
 * Envuelve el renderizado o ejecución de una vista/sección para aislar fallos sin romper el resto de la tienda
 */
function ejecutarConErrorBoundary(contexto, fn, contenedorId = null, reintentarFn = null) {
  try {
    const resultado = fn();
    if (resultado && typeof resultado.catch === "function") {
      return resultado.catch(err => {
        const cont = contenedorId ? document.getElementById(contenedorId) : null;
        registrarYMostrarErrorBoundary(contexto, err, reintentarFn || fn, cont);
        return null;
      });
    }
    return resultado;
  } catch (err) {
    const cont = contenedorId ? document.getElementById(contenedorId) : null;
    registrarYMostrarErrorBoundary(contexto, err, reintentarFn || fn, cont);
    return null;
  }
}

function renderizarFallbackErrorBoundary(contenedor, info, reintentarFn = null) {
  if (!contenedor) return;
  errorBoundaryActual = info;
  callbackReintentoBoundary = typeof reintentarFn === "function" ? reintentarFn : null;

  contenedor.innerHTML = `
    <div class="error-boundary-card" role="alert">
      <div class="error-boundary-card-icon">
        <i data-lucide="shield-alert" class="ui-icon-lg"></i>
      </div>
      <h4>No pudimos mostrar "${escaparHTML(info.contexto)}"</h4>
      <p>
        Ocurrió un inconveniente temporal al cargar esta sección. Tu carrito y tus datos guardados están a salvo.
      </p>
      <details class="error-boundary-details">
        <summary>Ver detalle técnico (${escaparHTML(info.hora)})</summary>
        <pre class="error-boundary-stack">${escaparHTML(info.mensaje)}\n\n${escaparHTML(info.stack)}</pre>
      </details>
      <div class="error-boundary-card-actions">
        <button type="button" class="btn btn-primary btn-sm" onclick="reintentarDesdeErrorBoundary()">
          <i data-lucide="refresh-cw" class="ui-icon"></i> Reintentar
        </button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="copiarDetalleErrorBoundary()">
          <i data-lucide="copy" class="ui-icon"></i> Copiar detalle
        </button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="recuperarVistaDesdeErrorBoundary()">
          <i data-lucide="home" class="ui-icon"></i> Ir al Catálogo
        </button>
      </div>
    </div>
  `;
  actualizarIconosLucide();
}

function mostrarErrorBoundaryGlobal(info, reintentarFn = null) {
  errorBoundaryActual = info;
  callbackReintentoBoundary = typeof reintentarFn === "function" ? reintentarFn : null;

  const modal = document.getElementById("modal-error-boundary");
  if (!modal) {
    mostrarToast(`Error en ${info.contexto}: ${info.mensaje}`, "error", 5000);
    return;
  }

  const elCtx = document.getElementById("eb-contexto");
  const elHora = document.getElementById("eb-hora");
  const elDetalle = document.getElementById("eb-detalle-tecnico");
  const btnReintentar = document.getElementById("eb-btn-reintentar");

  if (elCtx) elCtx.textContent = info.contexto || "Aplicación";
  if (elHora) elHora.textContent = info.hora || "";
  if (elDetalle) elDetalle.textContent = `${info.mensaje}\n\n${info.stack}`;
  if (btnReintentar) btnReintentar.style.display = callbackReintentoBoundary ? "inline-flex" : "none";

  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  actualizarIconosLucide();
}

function cerrarModalErrorBoundary() {
  const modal = document.getElementById("modal-error-boundary");
  if (modal) {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
  }
}

function reintentarDesdeErrorBoundary() {
  const fn = callbackReintentoBoundary;
  cerrarModalErrorBoundary();
  if (typeof fn === "function") {
    fn();
  } else {
    window.location.reload();
  }
}

function recuperarVistaDesdeErrorBoundary() {
  cerrarModalErrorBoundary();
  if (typeof cambiarVista === "function") {
    cambiarVista("catalogo");
  } else {
    window.location.hash = "";
    window.location.reload();
  }
}

async function copiarDetalleErrorBoundary() {
  if (!errorBoundaryActual) return;
  const reporte = `[Cosé con Giu - Reporte de Error]\nSección: ${errorBoundaryActual.contexto}\nHora: ${errorBoundaryActual.hora}\nMensaje: ${errorBoundaryActual.mensaje}\n\n${errorBoundaryActual.stack}`;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(reporte);
      mostrarToast("✓ Detalle del error copiado al portapapeles.", "success");
      return;
    }
  } catch (e) {}
  mostrarToast("No se pudo copiar automáticamente. Abrí el detalle técnico para seleccionarlo.", "warning");
}

inicializarErrorBoundariesGlobales();

/**
 * ====================================================================
 * INICIALIZACIÓN
 * ====================================================================
 */
document.addEventListener("DOMContentLoaded", () => {
  ejecutarConErrorBoundary("Carga Inicial de la Tienda", () => {
    cargarDatosDesdeLocalStorage();
    cargarCategorias();
    cargarDatosBancarios();
    actualizarCategoriasUI();
    renderSelectsDificultad();
    inicializarTabAdmin();
    renderCatalogo();
    renderCarrito();
    renderAdmin();
    actualizarContadorCarrito();
    actualizarIconosLucide();
    actualizarBadgeSupabaseUI();
    inicializarAuthAdmin();

    // Restaurar vista según el hash de la URL (deep linking: permite recargar sin perder la vista actual)
    restaurarVistaDesdeHash();
  });

  // Cierre al hacer clic fuera en modales de diálogo y error boundary
  const modalDialogo = document.getElementById("modal-sistema-dialogo");
  if (modalDialogo) {
    modalDialogo.addEventListener("click", (e) => {
      if (e.target === modalDialogo) resolverDialogoSistema(false);
    });
  }
  const modalEB = document.getElementById("modal-error-boundary");
  if (modalEB) {
    modalEB.addEventListener("click", (e) => {
      if (e.target === modalEB) cerrarModalErrorBoundary();
    });
  }

  // Escuchar cambios de hash y navegación con botones "Atrás/Adelante" del navegador
  window.addEventListener("hashchange", restaurarVistaDesdeHash);
  window.addEventListener("popstate", restaurarVistaDesdeHash);

  // Escuchar tecla Escape para cerrar modales activos con el teclado (accesibilidad)
  window.addEventListener("keydown", manejarTeclaEscapeModales);

  // Procesar parámetros en la URL (?descarga=ORD-XXXX) si el cliente viene de un enlace directo
  ejecutarConErrorBoundary("Acceso por Enlace de Descarga", () => procesarParametrosDescargaUrl());

  // Procesar retorno automático de pago con Mercado Pago si la URL contiene parámetros
  ejecutarConErrorBoundary("Retorno de Pago Mercado Pago", () => procesarRetornoMercadoPago(), null, procesarRetornoMercadoPago);

  // Sincronización transparente con base de datos Supabase en segundo plano
  ejecutarConErrorBoundary("Sincronización con Supabase", () => sincronizarConSupabaseSiAplica(), null, sincronizarConSupabaseSiAplica);

  // Escuchar cambios en el precio normal para calcular 10% OFF si está seleccionada la promo automática
  const inputPrecioNormal = document.getElementById("producto-precio");
  if (inputPrecioNormal) {
    inputPrecioNormal.addEventListener("input", () => {
      const selectPromo = document.getElementById("producto-promo");
      if (selectPromo && selectPromo.value === "10") {
        const inputPrecioPromo = document.getElementById("producto-precio-promo");
        const precio = parseFloat(inputPrecioNormal.value || 0);
        if (inputPrecioPromo) {
          inputPrecioPromo.value = precio > 0 ? Math.round(precio * 0.90) : "";
        }
      }
    });
  }

  // Mostrar vista previa optimizada de imagen al seleccionar un archivo en el formulario admin
  const inputImagen = document.getElementById('producto-imagen');
  if (inputImagen) {
    inputImagen.addEventListener('change', async function () {
      const file = this.files && this.files[0];
      const previewWrap = document.getElementById('producto-preview-wrap');
      const previewImg = document.getElementById('producto-preview');
      if (file && previewImg && previewWrap) {
        mostrarToast("Optimizando imagen...");
        const opt = await optimizarImagen(file, 1200, 0.82);
        previewImg.src = opt.dataUrl;
        previewWrap.style.display = 'block';
        if (opt.porcentajeAhorro > 15) {
          mostrarToast(`✓ Foto optimizada: ${(opt.pesoOriginal / 1024).toFixed(0)} KB ➔ ${(opt.pesoComprimido / 1024).toFixed(0)} KB (-${opt.porcentajeAhorro}%)`);
        }
      } else if (previewWrap && previewImg) {
        previewImg.src = '';
        previewWrap.style.display = 'none';
      }
    });
  }
});

/**
 * ====================================================================
 * SINCRONIZACIÓN Y ESTADO DE SUPABASE (PRODUCCIÓN)
 * ====================================================================
 */

/**
 * Actualiza la apariencia del botón de estado de Supabase en el panel admin y el modal
 */
function actualizarBadgeSupabaseUI(estadoForzado = null) {
  const dot = document.getElementById("status-dot-supabase");
  const texto = document.getElementById("texto-status-supabase");
  const modalDot = document.getElementById("modal-status-dot");
  const modalText = document.getElementById("modal-status-text");
  const modalBanner = document.getElementById("supabase-status-banner");

  const configurado = typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado();
  const estado = estadoForzado || (configurado ? "online" : "local");

  if (dot) {
    dot.className = `status-dot-supabase ${estado === 'online' ? 'online' : (estado === 'error' ? 'offline' : '')}`;
  }

  if (texto) {
    if (estado === "online") {
      texto.textContent = "Supabase Conectado";
    } else if (estado === "error") {
      texto.textContent = "Error de Conexión";
    } else {
      texto.textContent = "Modo Local (Respaldo)";
    }
  }

  if (modalDot) {
    modalDot.className = `status-dot-supabase ${estado === 'online' ? 'online' : (estado === 'error' ? 'offline' : '')}`;
  }

  if (modalText && modalBanner) {
    if (estado === "online") {
      modalBanner.className = "supabase-status-banner online";
      modalText.textContent = "Conectado a Supabase (PostgreSQL en la Nube)";
    } else if (estado === "error") {
      modalBanner.className = "supabase-status-banner error";
      modalText.textContent = "Error al conectar con Supabase (revisa claves)";
    } else {
      modalBanner.className = "supabase-status-banner local";
      modalText.textContent = "Modo Local Activo (almacenamiento en este navegador)";
    }
  }
}

/**
 * Consulta los datos en Supabase al abrir la aplicación si está configurado
 */
async function sincronizarConSupabaseSiAplica() {
  if (typeof estaSupabaseConfigurado !== "function" || !estaSupabaseConfigurado()) {
    actualizarBadgeSupabaseUI("local");
    return;
  }

  try {
    actualizarBadgeSupabaseUI("online");

    // 1. Obtener catálogo desde Supabase
    if (typeof supabaseObtenerProductos === "function") {
      const productosRemotos = await supabaseObtenerProductos();
      if (Array.isArray(productosRemotos) && productosRemotos.length > 0) {
        // Fusionar defensivamente con productos creados localmente que aún no se hayan sincronizado
        const idsRemotos = new Set(productosRemotos.map(p => p.id));
        const localesNuevos = productos.filter(p => !idsRemotos.has(p.id) && p.id > 100);

        productos = [...productosRemotos, ...localesNuevos];
        guardarProductosEnStorage();
        renderCategoriasChips();
        renderCatalogo();
        renderCatalogoAdmin();

        // Reintentar deep linking: si el hash apunta a un producto que ahora sí existe tras la sincronización
        restaurarVistaDesdeHash();
      }
    }

    // 2. Obtener pedidos desde Supabase
    if (typeof supabaseObtenerPedidos === "function") {
      const pedidosRemotos = await supabaseObtenerPedidos();
      if (Array.isArray(pedidosRemotos)) {
        pedidos = pedidosRemotos;
        guardarPedidosEnStorage();
        renderAdmin();
      }
    }

    // 3. Obtener configuración de cuenta bancaria y Mercado Pago desde Supabase
    if (typeof supabaseObtenerConfig === "function") {
      const configBanco = await supabaseObtenerConfig("datos_bancarios");
      if (configBanco && typeof configBanco === "object") {
        let waRemoto = (configBanco.whatsapp || "").trim();
        // Si el número remoto en Supabase es el placeholder anterior de prueba o está vacío, forzamos el nuevo número oficial
        if (!waRemoto || waRemoto.includes("4455-8899") || waRemoto.includes("1144558899")) {
          waRemoto = DATOS_BANCARIOS_POR_DEFECTO.whatsapp;
        }

        datosBancarios = {
          ...DATOS_BANCARIOS_POR_DEFECTO,
          ...configBanco,
          whatsapp: waRemoto,
          mercadoPagoAlias: configBanco.mercadoPagoAlias || configBanco.mercado_pago_alias || DATOS_BANCARIOS_POR_DEFECTO.mercadoPagoAlias
        };
        localStorage.setItem(STORAGE_DATOS_BANCO, JSON.stringify(datosBancarios));
        actualizarDatosBancariosUI();

        // Si el usuario es administrador aprobado y Supabase aún tenía el valor antiguo, lo sincronizamos automáticamente
        if (configBanco.whatsapp !== waRemoto && typeof estaAdminLogueado === "function" && estaAdminLogueado() && typeof supabaseGuardarConfig === "function") {
          supabaseGuardarConfig("datos_bancarios", datosBancarios);
        }
      }
    }

    // 4. Obtener categorías personalizadas de moldes desde Supabase
    if (typeof supabaseObtenerConfig === "function") {
      const configCat = await supabaseObtenerConfig("categorias_moldes");
      if (Array.isArray(configCat) && configCat.length > 0) {
        categorias = [...new Set([...configCat, ...productos.map(p => (p.categoria || '').trim()).filter(Boolean)])];
        localStorage.setItem(STORAGE_CATEGORIAS, JSON.stringify(categorias));
        actualizarCategoriasUI();
      }
    }

    actualizarBadgeSupabaseUI("online");
  } catch (err) {
    console.warn("[Supabase] No se pudo sincronizar en segundo plano:", err);
    actualizarBadgeSupabaseUI("error");
  }
}


/**
 * Carga los productos, el carrito y los pedidos guardados en localStorage.
 * Si es la primera vez, inicializa con los datos por defecto.
 */
function cargarDatosDesdeLocalStorage() {
  const productosGuardados = localStorage.getItem(STORAGE_PRODUCTOS);
  if (productosGuardados) {
    try {
      const parsed = JSON.parse(productosGuardados);
      // Depuración de datos de prueba legacy: descartar productos mock precargados
      const nombresDemo = [
        "Molde Vestido Solero Verano",
        "Molde Pantalón Palazzo con Cintura Elástica",
        "Molde Camisa Oversize Cuello Clásico",
        "Molde Bolso Tote Bag y Neceser",
        "Molde Antifaz para Dormir & Scrunchie"
      ];
      const filtrados = (Array.isArray(parsed) ? parsed : []).filter(p => {
        if (!p) return false;
        if (nombresDemo.includes(p.nombre)) return false;
        return true;
      });

      productos = filtrados.map(p => {
        const imagenesArray = Array.isArray(p.imagenes)
          ? p.imagenes
          : (p.imagen ? [p.imagen] : []);
        const imagenPrincipal = imagenesArray.length > 0
          ? imagenesArray[0]
          : (p.imagen || null);

        return {
          ...p,
          precio: Math.round(Number(p.precio) || 0),
          precioPromo: Math.round(Number(p.precioPromo || 0)),
          archivoUrl: p.archivoUrl || null,
          archivoSpecsUrl: p.archivoSpecsUrl || null,
          imagenes: imagenesArray,
          imagen: imagenPrincipal,
          esGratuito: Boolean(p.esGratuito || p.precio === 0),
          dificultad: normalizarDificultad(p.dificultad),
          precioUsd: (typeof p.precioUsd !== "undefined" && p.precioUsd !== null) ? Number(p.precioUsd) : 0,
          precioPromoUsd: (typeof p.precioPromoUsd !== "undefined" && p.precioPromoUsd !== null) ? Number(p.precioPromoUsd) : 0
        };
      });
      guardarProductosEnStorage();
    } catch (e) {
      productos = [];
      guardarProductosEnStorage();
    }
  } else {
    productos = [];
    guardarProductosEnStorage();
  }

  const carritoGuardado = localStorage.getItem(STORAGE_CARRITO);
  if (carritoGuardado) {
    try {
      carrito = JSON.parse(carritoGuardado);
      if (!Array.isArray(carrito)) carrito = [];
    } catch (e) {
      carrito = [];
    }
  } else {
    carrito = [];
  }

  const pedidosGuardados = localStorage.getItem(STORAGE_PEDIDOS);
  if (pedidosGuardados) {
    try {
      pedidos = JSON.parse(pedidosGuardados);
      // Depuración defensiva: eliminar cualquier pedido de prueba previo de testing
      pedidos = pedidos.filter(p => p && p.id !== 1713001 && p.id !== 1713002 && p.id !== 1713003 && !String(p.codigo || "").startsWith("ORD-7821"));
      guardarPedidosEnStorage();
    } catch (e) {
      pedidos = [];
      guardarPedidosEnStorage();
    }
  } else {
    pedidos = [];
    guardarPedidosEnStorage();
  }
}

function guardarProductosEnStorage() {
  try {
    // Guardamos una versión limpia: nunca persistir data:URLs de PDFs (pueden ser varios MB)
    const productosSinBinarios = productos.map(p => ({
      ...p,
      // Si archivoUrl o archivoSpecsUrl contienen base64 de PDF, los omitimos del storage local
      archivoUrl: (p.archivoUrl && p.archivoUrl.startsWith("data:application")) ? null : (p.archivoUrl || null),
      archivoSpecsUrl: (p.archivoSpecsUrl && p.archivoSpecsUrl.startsWith("data:application")) ? null : (p.archivoSpecsUrl || null),
    }));
    localStorage.setItem(STORAGE_PRODUCTOS, JSON.stringify(productosSinBinarios));
  } catch (e) {
    console.error("[Storage] Error al guardar productos en localStorage:", e.message);
    // Intento de emergencia: guardar solo campos esenciales sin URLs de archivos
    try {
      const productosMini = productos.map(p => ({
        id: p.id, nombre: p.nombre, descripcion: p.descripcion,
        categoria: p.categoria, icono: p.icono, precio: p.precio,
        enPromo: p.enPromo, precioPromo: p.precioPromo,
        esGratuito: p.esGratuito, dificultad: normalizarDificultad(p.dificultad), archivoUrl: null, archivoSpecsUrl: null,
        imagenes: (p.imagenes || []).filter(img => !img.startsWith("data:")),
        imagen: p.imagen && !p.imagen.startsWith("data:") ? p.imagen : null,
        linkVideo: p.linkVideo || ""
      }));
      localStorage.setItem(STORAGE_PRODUCTOS, JSON.stringify(productosMini));
    } catch (e2) {
      console.error("[Storage] Error crítico, localStorage lleno:", e2.message);
    }
  }
}

function guardarCarritoEnStorage() {
  try {
    localStorage.setItem(STORAGE_CARRITO, JSON.stringify(carrito));
  } catch (e) {
    console.error("[Storage] Error al guardar carrito en localStorage:", e.message);
  }
}

function guardarPedidosEnStorage() {
  try {
    localStorage.setItem(STORAGE_PEDIDOS, JSON.stringify(pedidos));
  } catch (e) {
    console.error("[Storage] Error al guardar pedidos en localStorage:", e.message);
  }
}

/**
 * ====================================================================
 * GESTIÓN DE DATOS BANCARIOS (CONFIGURACIÓN EDITABLE DESDE ADMIN)
 * ====================================================================
 */

/**
 * Carga los datos bancarios desde localStorage o inicia con los datos por defecto
 */
function cargarDatosBancarios() {
  const guardados = localStorage.getItem(STORAGE_DATOS_BANCO);
  if (guardados) {
    try {
      const parsed = JSON.parse(guardados);
      datosBancarios = {
        ...DATOS_BANCARIOS_POR_DEFECTO,
        ...parsed,
        mercadoPagoAlias: parsed.mercadoPagoAlias || parsed.mercado_pago_alias || DATOS_BANCARIOS_POR_DEFECTO.mercadoPagoAlias
      };

      // Si el número de WhatsApp guardado era el placeholder anterior de prueba, actualizamos automáticamente al número oficial
      if (datosBancarios.whatsapp === "+54 9 11 4455-8899" || datosBancarios.whatsapp === "5491144558899" || !datosBancarios.whatsapp) {
        datosBancarios.whatsapp = DATOS_BANCARIOS_POR_DEFECTO.whatsapp;
        localStorage.setItem(STORAGE_DATOS_BANCO, JSON.stringify(datosBancarios));
      }
    } catch (e) {
      datosBancarios = { ...DATOS_BANCARIOS_POR_DEFECTO };
    }
  } else {
    datosBancarios = { ...DATOS_BANCARIOS_POR_DEFECTO };
    localStorage.setItem(STORAGE_DATOS_BANCO, JSON.stringify(datosBancarios));
  }
  actualizarDatosBancariosUI();
}

/**
 * Actualiza los textos del checkout, los inputs del panel de administración y los enlaces de contacto
 */
function actualizarDatosBancariosUI() {
  // 1. Textos en el checkout de compra
  const elemBanco = document.getElementById("checkout-banco-nombre");
  const elemTitular = document.getElementById("checkout-banco-titular");
  const elemAlias = document.getElementById("checkout-banco-alias");
  const elemCbu = document.getElementById("checkout-banco-cbu");
  const elemCuit = document.getElementById("checkout-banco-cuit");

  // Mercado Pago en checkout
  const elemMpAlias = document.getElementById("checkout-mp-alias");
  const elemMpTitular = document.getElementById("checkout-mp-titular");

  if (elemBanco) elemBanco.textContent = datosBancarios.banco || DATOS_BANCARIOS_POR_DEFECTO.banco;
  if (elemTitular) elemTitular.textContent = datosBancarios.titular || DATOS_BANCARIOS_POR_DEFECTO.titular;
  if (elemAlias) elemAlias.textContent = datosBancarios.alias || DATOS_BANCARIOS_POR_DEFECTO.alias;
  if (elemCbu) elemCbu.textContent = datosBancarios.cbu || DATOS_BANCARIOS_POR_DEFECTO.cbu;
  if (elemCuit) elemCuit.textContent = datosBancarios.cuit || DATOS_BANCARIOS_POR_DEFECTO.cuit;

  if (elemMpAlias) elemMpAlias.textContent = datosBancarios.mercadoPagoAlias || DATOS_BANCARIOS_POR_DEFECTO.mercadoPagoAlias;
  if (elemMpTitular) elemMpTitular.textContent = datosBancarios.titular || DATOS_BANCARIOS_POR_DEFECTO.titular;

  // 2. Inputs en el formulario de configuración bancaria y tienda del admin
  const inBanco = document.getElementById("admin-banco-nombre");
  const inTitular = document.getElementById("admin-banco-titular");
  const inAlias = document.getElementById("admin-banco-alias");
  const inCbu = document.getElementById("admin-banco-cbu");
  const inCuit = document.getElementById("admin-banco-cuit");
  const inWhatsapp = document.getElementById("admin-tienda-whatsapp");
  const inInstagram = document.getElementById("admin-tienda-instagram");
  const inMpAlias = document.getElementById("admin-mp-alias");

  if (inBanco && document.activeElement !== inBanco) {
    inBanco.value = datosBancarios.banco;
  }
  if (inTitular && document.activeElement !== inTitular) {
    inTitular.value = datosBancarios.titular;
  }
  if (inAlias && document.activeElement !== inAlias) {
    inAlias.value = datosBancarios.alias;
  }
  if (inCbu && document.activeElement !== inCbu) {
    inCbu.value = datosBancarios.cbu;
  }
  if (inCuit && document.activeElement !== inCuit) {
    inCuit.value = datosBancarios.cuit;
  }
  if (inMpAlias && document.activeElement !== inMpAlias) {
    inMpAlias.value = datosBancarios.mercadoPagoAlias || DATOS_BANCARIOS_POR_DEFECTO.mercadoPagoAlias;
  }
  if (inWhatsapp && document.activeElement !== inWhatsapp) {
    inWhatsapp.value = datosBancarios.whatsapp || DATOS_BANCARIOS_POR_DEFECTO.whatsapp;
  }
  if (inInstagram && document.activeElement !== inInstagram) {
    inInstagram.value = datosBancarios.instagram || DATOS_BANCARIOS_POR_DEFECTO.instagram;
  }

  // 3. Enlaces dinámicos en el pie de página y botón flotante de WhatsApp
  const footerTextoWa = document.getElementById("footer-texto-whatsapp");
  const footerBtnWa = document.getElementById("footer-btn-whatsapp");
  const btnWaFlotante = document.getElementById("btn-whatsapp-flotante");
  const footerTextoIg = document.getElementById("footer-texto-instagram");
  const footerBtnIg = document.getElementById("footer-btn-instagram");

  const waTelDisplay = datosBancarios.whatsapp || DATOS_BANCARIOS_POR_DEFECTO.whatsapp;
  const waTelLimpio = normalizarNumeroWhatsApp(waTelDisplay);
  const waUrl = `https://api.whatsapp.com/send?phone=${waTelLimpio}&text=${encodeURIComponent("¡Hola Giu! Estoy viendo los moldes en la tienda oficial y tengo una consulta...")}`;

  if (footerTextoWa) {
    footerTextoWa.textContent = waTelDisplay;
  }
  if (footerBtnWa) {
    footerBtnWa.href = waUrl;
  }
  if (btnWaFlotante) {
    btnWaFlotante.href = waUrl;
  }
  if (footerTextoIg) {
    footerTextoIg.textContent = datosBancarios.instagram || DATOS_BANCARIOS_POR_DEFECTO.instagram;
  }
  if (footerBtnIg && datosBancarios.instagram) {
    const handleIg = datosBancarios.instagram.replace("@", "").trim();
    footerBtnIg.href = `https://instagram.com/${handleIg}`;
  }
}

/**
 * Guarda los datos bancarios y de contacto modificados desde el panel admin (local + Supabase)
 */
async function guardarDatosBancariosDesdeAdmin() {
  const inBanco = document.getElementById("admin-banco-nombre");
  const inTitular = document.getElementById("admin-banco-titular");
  const inAlias = document.getElementById("admin-banco-alias");
  const inCbu = document.getElementById("admin-banco-cbu");
  const inCuit = document.getElementById("admin-banco-cuit");
  const inWhatsapp = document.getElementById("admin-tienda-whatsapp");
  const inInstagram = document.getElementById("admin-tienda-instagram");
  const inMpAlias = document.getElementById("admin-mp-alias");
  const btnGuardar = document.getElementById("btn-guardar-banco");

  const banco = inBanco ? inBanco.value.trim() : "";
  const titular = inTitular ? inTitular.value.trim() : "";
  const alias = inAlias ? inAlias.value.trim() : "";
  const cbu = inCbu ? inCbu.value.trim() : "";
  const cuit = inCuit ? inCuit.value.trim() : "";
  const whatsapp = inWhatsapp ? inWhatsapp.value.trim() : (datosBancarios.whatsapp || DATOS_BANCARIOS_POR_DEFECTO.whatsapp);
  const instagram = inInstagram ? inInstagram.value.trim() : (datosBancarios.instagram || DATOS_BANCARIOS_POR_DEFECTO.instagram);
  const mercadoPagoAlias = inMpAlias ? inMpAlias.value.trim() : (datosBancarios.mercadoPagoAlias || DATOS_BANCARIOS_POR_DEFECTO.mercadoPagoAlias);

  if (!banco || !titular || !alias || !cbu || !cuit) {
    mostrarToast("Por favor completa todos los campos de la cuenta bancaria.");
    return;
  }

  datosBancarios = { banco, titular, alias, cbu, cuit, whatsapp, instagram, mercadoPagoAlias };
  localStorage.setItem(STORAGE_DATOS_BANCO, JSON.stringify(datosBancarios));
  actualizarDatosBancariosUI();

  if (btnGuardar) {
    btnGuardar.classList.add("is-loading");
    btnGuardar.disabled = true;
  }

  try {
    if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado() && typeof supabaseGuardarConfig === "function") {
      const ok = await supabaseGuardarConfig("datos_bancarios", datosBancarios);
      if (ok) {
        mostrarToast("¡Configuración de tienda y banco guardada en la nube!");
      } else {
        mostrarToast("Guardado localmente. (Supabase requiere sesión de admin aprobada)");
      }
    } else {
      mostrarToast("¡Configuración de tienda y banco guardada con éxito!");
    }
  } catch (err) {
    console.error("[Config Banco] Error al guardar en Supabase:", err);
    mostrarToast("Guardado localmente. Error al sincronizar con la nube.");
  } finally {
    if (btnGuardar) {
      btnGuardar.classList.remove("is-loading");
      btnGuardar.disabled = false;
    }
  }
}

/**
 * Normaliza un número de WhatsApp al formato internacional estándar (E.164: 549 + código de área + número)
 */
function normalizarNumeroWhatsApp(tel) {
  if (!tel) return "5493813581558";
  let limpio = String(tel).replace(/[^0-9]/g, "");
  // Si ingresaron 10 dígitos (ej. 3813581558), se antepone el código de Argentina para celulares (549)
  if (limpio.length === 10) {
    limpio = "549" + limpio;
  } else if (limpio.startsWith("54") && !limpio.startsWith("549") && limpio.length === 12) {
    // Si viene como 543813581558, se agrega el 9 requerido por WhatsApp en Argentina
    limpio = "549" + limpio.slice(2);
  }
  return limpio;
}

/**
 * Abre un chat directo de WhatsApp con el número oficial de la tienda
 */
function abrirWhatsappConsulta(event) {
  if (event) event.preventDefault();
  const telOriginal = datosBancarios.whatsapp || DATOS_BANCARIOS_POR_DEFECTO.whatsapp;
  const telLimpio = normalizarNumeroWhatsApp(telOriginal);
  const mensaje = encodeURIComponent("¡Hola Giu! Estoy viendo los moldes en la tienda oficial y tengo una consulta...");
  window.open(`https://api.whatsapp.com/send?phone=${telLimpio}&text=${mensaje}`, "_blank", "noopener,noreferrer");
}

/**
 * ====================================================================
 * GESTIÓN DINÁMICA DE CATEGORÍAS DE MOLDES (ADMINISTRACIÓN)
 * ====================================================================
 */

/**
 * Carga las categorías desde localStorage o inicializa con las categorías por defecto
 */
function cargarCategorias() {
  const guardadas = localStorage.getItem(STORAGE_CATEGORIAS);
  if (guardadas) {
    try {
      const parsed = JSON.parse(guardadas);
      if (Array.isArray(parsed) && parsed.length > 0) {
        categorias = parsed;
      } else {
        categorias = [...CATEGORIAS_POR_DEFECTO];
      }
    } catch (e) {
      categorias = [...CATEGORIAS_POR_DEFECTO];
    }
  } else {
    categorias = [...CATEGORIAS_POR_DEFECTO];
  }

  // Respaldo de seguridad: aseguramos que cualquier categoría presente en los productos esté en la lista
  const catsEnProductos = productos.map(p => (p.categoria || "").trim()).filter(Boolean);
  catsEnProductos.forEach(cp => {
    if (!categorias.some(c => c.toLowerCase() === cp.toLowerCase())) {
      categorias.push(cp);
    }
  });

  localStorage.setItem(STORAGE_CATEGORIAS, JSON.stringify(categorias));
}

/**
 * Guarda las categorías en localStorage y en Supabase si está disponible
 */
function guardarCategorias() {
  localStorage.setItem(STORAGE_CATEGORIAS, JSON.stringify(categorias));
  actualizarCategoriasUI();

  if (typeof supabaseGuardarConfig === "function" && estaSupabaseConfigurado()) {
    supabaseGuardarConfig("categorias_moldes", categorias).catch(err => {
      console.warn("[Supabase] No se pudo guardar categorías en segundo plano:", err);
    });
  }
}

/**
 * Actualiza la UI de categorías en todas las vistas:
 * 1. Opciones del select en el formulario de moldes (#producto-categoria)
 * 2. Chips de filtrado en el catálogo (#categoria-chips)
 * 3. Lista con botones de eliminación en el panel admin (#admin-lista-categorias)
 */
function actualizarCategoriasUI() {
  renderCategoriasSelect();
  renderAdminCategorias();
  renderCategoriasChips();
  actualizarIconosLucide();
}

/**
 * Rellena las opciones del select del formulario de creación/edición de moldes
 */
function renderCategoriasSelect() {
  const select = document.getElementById("producto-categoria");
  if (!select) return;

  const valorPrevio = select.value;
  select.innerHTML = categorias.map(cat => `
    <option value="${escaparHTML(cat)}">${escaparHTML(cat)}</option>
  `).join("");

  if (valorPrevio && categorias.includes(valorPrevio)) {
    select.value = valorPrevio;
  }
}

/**
 * Renderiza la lista de categorías con contador y botón para eliminar en el panel de administración
 */
function renderAdminCategorias() {
  const listaEl = document.getElementById("admin-lista-categorias");
  const badgeEl = document.getElementById("admin-total-categorias-badge");
  if (!listaEl) return;

  if (badgeEl) {
    badgeEl.textContent = `${categorias.length} ${categorias.length === 1 ? 'categoría' : 'categorías'}`;
  }

  if (categorias.length === 0) {
    listaEl.innerHTML = `<p style="color: var(--text-muted); font-size: 0.85rem; margin: 0;">No hay categorías registradas.</p>`;
    return;
  }

  listaEl.innerHTML = categorias.map(cat => {
    // Calculamos cuántos moldes pertenecen a esta categoría
    const conteo = productos.filter(p => (p.categoria || "").trim().toLowerCase() === cat.trim().toLowerCase()).length;
    const esUnica = categorias.length === 1;

    return `
      <div class="admin-cat-chip" data-categoria="${escaparHTML(cat)}">
        <span class="cat-chip-name">${escaparHTML(cat)}</span>
        <span class="cat-chip-count" title="${conteo} molde(s) en esta categoría">${conteo}</span>
        <button type="button" class="btn-del-cat" 
          data-categoria="${escaparHTML(cat)}"
          onclick="confirmarEliminarCategoria(this.getAttribute('data-categoria'))" 
          title="${esUnica ? 'No puedes eliminar la única categoría existente' : `Eliminar categoría '${escaparHTML(cat)}'`}"
          aria-label="Eliminar categoría ${escaparHTML(cat)}"
          ${esUnica ? 'disabled style="opacity: 0.35; cursor: not-allowed;"' : ''}>
          ✕
        </button>
      </div>
    `;
  }).join("");
}

/**
 * Agrega una nueva categoría al catálogo desde el panel de administración
 */
function agregarNuevaCategoria() {
  const input = document.getElementById("nueva-categoria-nombre");
  if (!input) return;

  const nombreRaw = input.value.trim();
  const nombreLimpio = nombreRaw.replace(/\s+/g, ' ');

  if (!nombreLimpio) {
    mostrarToast("Por favor ingresa un nombre para la categoría.");
    input.focus();
    return;
  }

  if (nombreLimpio.toLowerCase() === "todas") {
    mostrarToast("El nombre 'Todas' es una palabra reservada del catálogo.");
    input.focus();
    return;
  }

  const yaExiste = categorias.some(c => c.trim().toLowerCase() === nombreLimpio.toLowerCase());
  if (yaExiste) {
    mostrarToast(`La categoría "${nombreLimpio}" ya existe.`);
    input.focus();
    return;
  }

  categorias.push(nombreLimpio);
  guardarCategorias();
  input.value = "";
  mostrarToast(`✓ Categoría "${nombreLimpio}" agregada con éxito.`);

  // Seleccionar automáticamente la nueva categoría en el formulario
  const select = document.getElementById("producto-categoria");
  if (select) {
    select.value = nombreLimpio;
  }
}

/**
 * Elimina una categoría del catálogo, con confirmación y reasignación automática a "Otros"
 */
async function confirmarEliminarCategoria(nombreCat) {
  if (categorias.length <= 1) {
    mostrarToast("Debe existir al menos una categoría en la tienda.");
    return;
  }

  const catEncontrada = categorias.find(c => c.trim().toLowerCase() === nombreCat.trim().toLowerCase());
  if (!catEncontrada) return;

  // Verificamos si hay moldes que usen esta categoría
  const moldesAfectados = productos.filter(p => (p.categoria || "").trim().toLowerCase() === catEncontrada.trim().toLowerCase());

  let mensaje = `¿Estás seguro de que deseas eliminar la categoría "${catEncontrada}"?`;
  if (moldesAfectados.length > 0) {
    mensaje = `Atención: Hay ${moldesAfectados.length} molde(s) en la categoría "${catEncontrada}".\n\nSi la eliminas, pasarán automáticamente a la categoría "Otros".\n\n¿Deseas continuar?`;
  }

  const confirmado = await mostrarConfirmacion({
    titulo: moldesAfectados.length > 0 ? "Categoría con moldes asociados" : "Eliminar categoría",
    mensaje,
    textoConfirmar: "Sí, eliminar",
    variante: "danger",
    icono: "trash-2"
  });
  if (!confirmado) return;

  // Si hay moldes afectados, los reasignamos a "Otros"
  if (moldesAfectados.length > 0) {
    const destino = "Otros";
    if (!categorias.some(c => c.toLowerCase() === "otros")) {
      categorias.push("Otros");
    }

    productos.forEach(p => {
      if ((p.categoria || "").trim().toLowerCase() === catEncontrada.trim().toLowerCase()) {
        p.categoria = destino;
        if (typeof supabaseActualizarProducto === "function" && estaSupabaseConfigurado()) {
          supabaseActualizarProducto(p.id, p).catch(err => console.warn("[Supabase] Error actualizando producto tras eliminar categoría:", err));
        }
      }
    });

    guardarProductosEnStorage();
    renderCatalogo();
    renderCatalogoAdmin();
  }

  // Eliminamos la categoría
  categorias = categorias.filter(c => c.trim().toLowerCase() !== catEncontrada.trim().toLowerCase());
  guardarCategorias();

  // Si el filtro activo del catálogo era esta categoría, volver a 'todas'
  if (filtrosCatalogo.categoria.toLowerCase() === catEncontrada.toLowerCase()) {
    filtrosCatalogo.categoria = "todas";
    renderCategoriasChips();
    renderCatalogo();
  }

  mostrarToast(`Categoría "${catEncontrada}" eliminada.`);
}

/**
 * Copia el Alias o CBU al portapapeles con confirmación visual
 */
async function copiarDatoBancario(tipo, btnElement) {
  let texto = "";
  let etiqueta = "";
  if (tipo === "alias") {
    texto = datosBancarios.alias || DATOS_BANCARIOS_POR_DEFECTO.alias;
    etiqueta = "Alias";
  } else if (tipo === "cbu") {
    texto = datosBancarios.cbu || DATOS_BANCARIOS_POR_DEFECTO.cbu;
    etiqueta = "CBU / CVU";
  } else if (tipo === "mpAlias") {
    texto = datosBancarios.mercadoPagoAlias || DATOS_BANCARIOS_POR_DEFECTO.mercadoPagoAlias;
    etiqueta = "Alias de Mercado Pago";
  }

  if (!texto) return;

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(texto);
    } else {
      const ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }

    if (btnElement) {
      const htmlOriginal = btnElement.innerHTML;
      btnElement.innerHTML = `<i data-lucide="check" class="ui-icon"></i> ¡Copiado!`;
      btnElement.classList.add("copied");
      actualizarIconosLucide();

      setTimeout(() => {
        btnElement.innerHTML = htmlOriginal;
        btnElement.classList.remove("copied");
        actualizarIconosLucide();
      }, 2000);
    }
    mostrarToast(`✓ ${etiqueta} copiado al portapapeles: ${texto}`);
  } catch (err) {
    console.warn("Fallo al copiar con clipboard:", err);
    mostrarToast(`Copia manualmente: ${texto}`);
  }
}

/**
 * Procesa y optimiza automáticamente el comprobante de transferencia seleccionado
 */
async function manejarSeleccionComprobante(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;

  // Límite amplio de 15 MB y whitelist estricta de formatos seguros (prohibido SVG/HTML)
  const maxBytes = 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    mostrarToast("El archivo supera el límite de 15 MB. Por favor elige uno más liviano.");
    input.value = "";
    return;
  }

  const extPermitidas = ["jpg", "jpeg", "png", "webp", "pdf"];
  const extArchivo = (file.name.split(".").pop() || "").toLowerCase();
  const mimesPermitidos = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];
  if (!extPermitidas.includes(extArchivo) || (file.type && !mimesPermitidos.includes(file.type.toLowerCase()))) {
    mostrarToast("Formato no permitido. Solo aceptamos imágenes JPG, PNG, WEBP o PDF.", "warning");
    input.value = "";
    return;
  }

  const dropzoneVacio = document.getElementById("dropzone-vacio");
  const dropzonePrevia = document.getElementById("dropzone-previa");
  const previaNombre = document.getElementById("previa-nombre");
  const previaTamano = document.getElementById("previa-tamano");

  // Si es imagen raster válida (JPG, PNG, WEBP), la optimizamos en el navegador para no saturar almacenamiento
  if (file.type && file.type.startsWith("image/") && file.type !== "image/svg+xml") {
    mostrarToast("Optimizando comprobante...");
    const opt = await optimizarImagen(file, 1200, 0.82);
    archivoComprobanteSeleccionado = opt.file;
    archivoComprobanteDataUrl = opt.dataUrl;

    const textoTamano = opt.porcentajeAhorro > 15
      ? `(${(opt.pesoComprimido / 1024).toFixed(0)} KB - optimizado -${opt.porcentajeAhorro}%)`
      : `(${(opt.pesoComprimido / 1024).toFixed(0)} KB)`;

    if (dropzoneVacio) dropzoneVacio.style.display = "none";
    if (dropzonePrevia) dropzonePrevia.style.display = "flex";
    if (previaNombre) previaNombre.textContent = opt.file.name;
    if (previaTamano) previaTamano.textContent = textoTamano;

    actualizarIconosLucide();
    mostrarToast(`✓ Comprobante optimizado (${(opt.pesoComprimido / 1024).toFixed(0)} KB).`);
  } else {
    // Si es un documento PDF, lo mantenemos como archivo original
    archivoComprobanteSeleccionado = file;
    archivoComprobanteDataUrl = null;

    const kb = (file.size / 1024).toFixed(1);
    const textoTamano = kb > 1024 ? `(${(kb / 1024).toFixed(2)} MB)` : `(${kb} KB)`;

    if (dropzoneVacio) dropzoneVacio.style.display = "none";
    if (dropzonePrevia) dropzonePrevia.style.display = "flex";
    if (previaNombre) previaNombre.textContent = file.name;
    if (previaTamano) previaTamano.textContent = textoTamano;

    actualizarIconosLucide();
    mostrarToast("Documento de comprobante adjuntado correctamente.");
  }
}

/**
 * Quita el archivo de comprobante seleccionado y restablece la dropzone
 */
function quitarComprobante() {
  archivoComprobanteSeleccionado = null;
  archivoComprobanteDataUrl = null;
  const input = document.getElementById("checkout-comprobante-file");
  if (input) input.value = "";

  const dropzoneVacio = document.getElementById("dropzone-vacio");
  const dropzonePrevia = document.getElementById("dropzone-previa");

  if (dropzoneVacio) dropzoneVacio.style.display = "flex";
  if (dropzonePrevia) dropzonePrevia.style.display = "none";
  actualizarIconosLucide();
}

/**
 * Convierte un File a DataURL base64 para guardado local como respaldo
 */
function leerArchivoComoDataUrl(file) {
  return new Promise(resolve => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

/**
 * ====================================================================
 * OPTIMIZADOR Y COMPRESOR DE IMÁGENES CLIENT-SIDE (HTML5 CANVAS)
 * Reduce el peso entre un 85% y un 98% (de 5-15 MB a ~120-250 KB)
 * sin perder nitidez visual para pantallas ni catálogos.
 * ====================================================================
 */

/**
 * Optimiza y comprime una imagen en el navegador usando HTML5 Canvas (Vanilla JS)
 * @param {File} archivo - Archivo de imagen seleccionado
 * @param {number} maxDimension - Ancho o alto máximo en píxeles (1200 px)
 * @param {number} calidad - Calidad de compresión (0.82)
 * @returns {Promise<{ file: File, dataUrl: string, pesoOriginal: number, pesoComprimido: number, porcentajeAhorro: number }>}
 */
function optimizarImagen(archivo, maxDimension = 1200, calidad = 0.82) {
  return new Promise((resolve) => {
    // Si no es un archivo de imagen (ej: documento PDF de comprobante), devolver intacto
    if (!archivo || !archivo.type || !archivo.type.startsWith("image/")) {
      return resolve({
        file: archivo,
        dataUrl: null,
        pesoOriginal: archivo ? archivo.size : 0,
        pesoComprimido: archivo ? archivo.size : 0,
        porcentajeAhorro: 0
      });
    }

    const reader = new FileReader();
    reader.onerror = () => {
      console.warn("[Optimizador] Error al leer archivo, devolviendo original.");
      resolve({
        file: archivo,
        dataUrl: null,
        pesoOriginal: archivo.size,
        pesoComprimido: archivo.size,
        porcentajeAhorro: 0
      });
    };

    reader.onload = (eventoCarga) => {
      const img = new Image();
      img.onerror = () => {
        console.warn("[Optimizador] No se pudo decodificar la imagen, devolviendo original.");
        resolve({
          file: archivo,
          dataUrl: null,
          pesoOriginal: archivo.size,
          pesoComprimido: archivo.size,
          porcentajeAhorro: 0
        });
      };

      img.onload = () => {
        try {
          let ancho = img.naturalWidth || img.width;
          let alto = img.naturalHeight || img.height;

          // Escalado proporcional respetando relación de aspecto si supera maxDimension
          if (ancho > maxDimension || alto > maxDimension) {
            if (ancho > alto) {
              alto = Math.round((alto * maxDimension) / ancho);
              ancho = maxDimension;
            } else {
              ancho = Math.round((ancho * maxDimension) / alto);
              alto = maxDimension;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = ancho;
          canvas.height = alto;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            return resolve({
              file: archivo,
              dataUrl: eventoCarga.target.result,
              pesoOriginal: archivo.size,
              pesoComprimido: archivo.size,
              porcentajeAhorro: 0
            });
          }

          // Filtro bicúbico de alta calidad para evitar pixelado
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";

          // Fondo blanco preventivo para PNGs transparentes al exportar
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, ancho, alto);
          ctx.drawImage(img, 0, 0, ancho, alto);

          // Intentamos exportar a WebP (más eficiente) con fallback a JPEG
          let mimeDestino = "image/webp";
          let dataUrl = canvas.toDataURL(mimeDestino, calidad);
          if (!dataUrl || !dataUrl.startsWith("data:image/webp")) {
            mimeDestino = "image/jpeg";
            dataUrl = canvas.toDataURL(mimeDestino, calidad);
          }

          canvas.toBlob((blob) => {
            if (!blob) {
              return resolve({
                file: archivo,
                dataUrl: dataUrl,
                pesoOriginal: archivo.size,
                pesoComprimido: archivo.size,
                porcentajeAhorro: 0
              });
            }

            const ext = mimeDestino === "image/webp" ? "webp" : "jpg";
            const nombreBase = archivo.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 25);
            const archivoComprimido = new File([blob], `${nombreBase}.${ext}`, {
              type: mimeDestino,
              lastModified: Date.now()
            });

            const ahorro = archivo.size > blob.size
              ? Math.round(((archivo.size - blob.size) / archivo.size) * 100)
              : 0;

            console.info(`[Optimizador] Imagen optimizada: ${(archivo.size / 1024).toFixed(1)} KB ➔ ${(blob.size / 1024).toFixed(1)} KB (${ahorro}% ahorro)`);

            resolve({
              file: archivoComprimido,
              dataUrl: dataUrl,
              pesoOriginal: archivo.size,
              pesoComprimido: blob.size,
              porcentajeAhorro: ahorro
            });
          }, mimeDestino, calidad);
        } catch (errCanvas) {
          console.warn("[Optimizador] Excepción durante canvas:", errCanvas);
          resolve({
            file: archivo,
            dataUrl: eventoCarga.target.result,
            pesoOriginal: archivo.size,
            pesoComprimido: archivo.size,
            porcentajeAhorro: 0
          });
        }
      };

      img.src = eventoCarga.target.result;
    };

    reader.readAsDataURL(archivo);
  });
}

/**
 * ====================================================================
 * SISTEMA DE AUTENTICACIÓN Y SESIÓN DEL PANEL DE ADMINISTRACIÓN
 * Autenticación exclusiva vía Supabase Auth con verificación de aprobación manual.
 * ====================================================================
 */

/**
 * Inicializa el estado de autenticación al arrancar la aplicación
 */
async function inicializarAuthAdmin() {
  actualizarUIAdminSesion();

  // Si Supabase está disponible, recuperamos sesión previa automáticamente
  if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado() && typeof supabaseObtenerSesion === "function") {
    try {
      const sesion = await supabaseObtenerSesion();
      if (sesion && sesion.user) {
        // Verificación de aprobación manual en Supabase
        if (typeof supabaseVerificarAdminAprobado === "function") {
          const check = await supabaseVerificarAdminAprobado(sesion.user.email);
          if (check.verificado && !check.aprobado) {
            await supabaseCerrarSesion();
            borrarSesionAdmin();
            actualizarUIAdminSesion();
            return;
          }
        }

        guardarSesionAdmin({
          metodo: "supabase",
          email: sesion.user.email
        });
        actualizarUIAdminSesion();
      }
    } catch (e) {
      console.warn("[Auth] No se pudo recuperar sesión previa de Supabase:", e);
    }

    // Escucha reactiva de eventos de sesión
    if (typeof supabaseEscucharCambiosAuth === "function") {
      supabaseEscucharCambiosAuth((event, sesion) => {
        if (event === "SIGNED_IN" && sesion && sesion.user) {
          guardarSesionAdmin({
            metodo: "supabase",
            email: sesion.user.email
          });
          actualizarUIAdminSesion();
        } else if (event === "SIGNED_OUT") {
          borrarSesionAdmin();
          actualizarUIAdminSesion();
          const viewAdmin = document.getElementById("view-admin");
          if (viewAdmin && viewAdmin.style.display !== "none") {
            cambiarVista("admin");
          }
        }
      });
    }
  }
}

function obtenerInfoAdminSesion() {
  try {
    const raw = sessionStorage.getItem(STORAGE_ADMIN_AUTH);
    if (!raw) return null;
    const datos = JSON.parse(raw);
    return Boolean(datos && datos.logueado && datos.metodo === "supabase") ? datos : null;
  } catch (error) {
    return null;
  }
}

function estaAdminLogueado() {
  return Boolean(obtenerInfoAdminSesion());
}

function guardarSesionAdmin(datos = {}) {
  const payload = {
    logueado: true,
    metodo: "supabase",
    email: datos.email || "",
    iniciadoEn: new Date().toISOString()
  };

  sessionStorage.setItem(STORAGE_ADMIN_AUTH, JSON.stringify(payload));
  // Asegurar que no queden credenciales de sesión persistentes en localStorage
  localStorage.removeItem(STORAGE_ADMIN_AUTH);
}

function borrarSesionAdmin() {
  sessionStorage.removeItem(STORAGE_ADMIN_AUTH);
  localStorage.removeItem(STORAGE_ADMIN_AUTH);
}

/**
 * Valida en segundo plano que la sesión real de Supabase Auth y la aprobación sigan activas
 * al abrir la vista de Administración (mitiga manipulación local de sessionStorage).
 */
async function verificarSesionAdminRealAsync() {
  if (typeof estaSupabaseConfigurado !== "function" || !estaSupabaseConfigurado()) return;
  if (typeof supabaseObtenerSesion !== "function") return;
  try {
    const sesion = await supabaseObtenerSesion();
    if (!sesion || !sesion.user) {
      borrarSesionAdmin();
      actualizarUIAdminSesion();
      const viewAdmin = document.getElementById("view-admin");
      if (viewAdmin && viewAdmin.style.display !== "none") {
        cambiarVista("admin");
      }
      return;
    }
    if (typeof supabaseVerificarAdminAprobado === "function") {
      const check = await supabaseVerificarAdminAprobado(sesion.user.email);
      if (check && check.verificado && !check.aprobado) {
        await cerrarSesionAdmin();
      }
    }
  } catch (e) {}
}

function actualizarUIAdminSesion() {
  const badge = document.getElementById("admin-user-badge");
  const badgeText = document.getElementById("admin-user-badge-text");
  const sesion = obtenerInfoAdminSesion();

  if (!badge || !badgeText) return;

  if (sesion && sesion.logueado) {
    badge.style.display = "inline-flex";
    badgeText.textContent = sesion.email || "Administrador Autorizado";
    badge.title = `Autenticado en Supabase Auth como ${sesion.email}`;
  } else {
    badge.style.display = "none";
  }

  actualizarIconosLucide();
}

function mostrarErrorLoginAdmin(mensaje) {
  const cajaError = document.getElementById("admin-login-error");
  if (!cajaError) return;
  cajaError.textContent = mensaje;
  cajaError.style.display = mensaje ? "block" : "none";
}

/**
 * Traduce mensajes de error técnicos de Supabase Auth a explicaciones amigables en español
 */
function traducirErrorAuth(errorMsg) {
  if (!errorMsg) return "Ocurrió un error inesperado al procesar la solicitud.";
  const msg = errorMsg.toLowerCase();

  if (msg.includes("invalid login credentials")) {
    return "Correo o contraseña incorrectos. Verifica tus credenciales.";
  }
  if (msg.includes("email not confirmed")) {
    return "Tu correo electrónico aún no ha sido confirmado. Revisa tu casilla de entrada para verificar tu cuenta.";
  }
  if (msg.includes("user already registered")) {
    return "Ya existe una cuenta registrada con este correo electrónico. Intenta iniciar sesión.";
  }
  if (msg.includes("password should be at least")) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return "Demasiados intentos seguidos. Por favor espera unos minutos antes de volver a intentar.";
  }
  if (msg.includes("network") || msg.includes("failed to fetch")) {
    return "Error de red o sin conexión. Comprueba tu internet o las credenciales de Supabase.";
  }

  return errorMsg;
}

async function iniciarSesionAdmin() {
  const inputUsuario = document.getElementById("admin-login-usuario");
  const inputPassword = document.getElementById("admin-login-password");
  const btnSubmit = document.getElementById("btn-submit-admin-login");
  const usuario = inputUsuario ? inputUsuario.value.trim() : "";
  const password = inputPassword ? inputPassword.value.trim() : "";

  if (!usuario || !password) {
    mostrarErrorLoginAdmin("Por favor ingresa tu usuario/correo y contraseña.");
    return;
  }

  // Validamos que sea un correo válido; no mapeamos alias a correos hardcodeados
  let emailAuth = usuario;

  const supabaseActivo = typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado();

  // Bloqueo visual de carga
  if (btnSubmit) {
    btnSubmit.classList.add("is-loading");
    btnSubmit.disabled = true;
  }

  try {
    if (!emailAuth.includes("@")) {
      mostrarErrorLoginAdmin("Ingresa un correo electrónico válido para iniciar sesión.");
      return;
    }

    if (!supabaseActivo) {
      mostrarErrorLoginAdmin("Supabase no está conectado. Configura tu base de datos para iniciar sesión de forma segura.");
      return;
    }

    const resAuth = await supabaseIniciarSesion(emailAuth, password);
    if (resAuth && resAuth.exito) {
      const emailAdmin = resAuth.usuario?.email || emailAuth;

      // Verificación estricta de aprobación manual antes de conceder acceso al panel
      if (typeof supabaseVerificarAdminAprobado === "function") {
        const check = await supabaseVerificarAdminAprobado(emailAdmin);
        if (check.verificado && !check.aprobado) {
          if (typeof supabaseCerrarSesion === "function") {
            await supabaseCerrarSesion();
          }
          borrarSesionAdmin();
          mostrarErrorLoginAdmin("Tu cuenta está registrada pero aún se encuentra pendiente de aprobación manual. Contacta a Giu para habilitar tu acceso.");
          return;
        }
      }

      guardarSesionAdmin({
        metodo: "supabase",
        email: emailAdmin
      });
      mostrarErrorLoginAdmin("");
      if (document.getElementById("form-admin-login")) {
        document.getElementById("form-admin-login").reset();
      }
      mostrarToast(`Sesión iniciada con éxito como ${emailAdmin} (Supabase Auth).`);
      actualizarUIAdminSesion();
      cambiarVista("admin");
      return;
    } else {
      const errorTraducido = traducirErrorAuth(resAuth?.mensaje);
      mostrarErrorLoginAdmin(errorTraducido);
      if (inputPassword) {
        inputPassword.value = "";
        inputPassword.focus();
      }
      return;
    }
  } catch (err) {
    mostrarErrorLoginAdmin(`Error al iniciar sesión: ${err.message}`);
  } finally {
    if (btnSubmit) {
      btnSubmit.classList.remove("is-loading");
      btnSubmit.disabled = false;
    }
  }
}

async function cerrarSesionAdmin() {
  if (typeof supabaseCerrarSesion === "function") {
    await supabaseCerrarSesion();
  }
  borrarSesionAdmin();
  actualizarUIAdminSesion();
  mostrarErrorLoginAdmin("");
  mostrarToast("Sesión cerrada correctamente.");
  cambiarVista("catalogo");
}

/**
 * Calcula cuál es el producto más vendido de la tienda.
 * Se consideran únicamente compras en estado 'completada' (molde entregado).
 * Devuelve un objeto con datos del producto líder o null si no hay ventas.
 */
function obtenerProductoMasVendido() {
  const ventasMap = {}; // { [id]: { id, nombre, unidades: 0, total: 0 } }

  pedidos.forEach(pedido => {
    if (pedido.estado === "completada") {
      pedido.items.forEach(item => {
        if (!ventasMap[item.id]) {
          ventasMap[item.id] = {
            id: item.id,
            nombre: item.nombre,
            unidades: 0,
            total: 0
          };
        }
        ventasMap[item.id].unidades += Number(item.cantidad || 1);
        ventasMap[item.id].total += (Number(item.precio || 0) * Number(item.cantidad || 1));
      });
    }
  });

  const ids = Object.keys(ventasMap);
  if (ids.length === 0) return null;

  // Ordenar por unidades vendidas descendente; desempate por recaudación
  ids.sort((a, b) => {
    if (ventasMap[b].unidades !== ventasMap[a].unidades) {
      return ventasMap[b].unidades - ventasMap[a].unidades;
    }
    return ventasMap[b].total - ventasMap[a].total;
  });

  const topId = parseInt(ids[0], 10);
  const data = ventasMap[topId];
  const productoActual = productos.find(p => p.id === topId);

  return {
    id: topId,
    nombre: productoActual ? productoActual.nombre : data.nombre,
    unidades: data.unidades,
    total: data.total,
    icono: productoActual ? productoActual.icono : "scissors"
  };
}

/**
 * Calcula métricas globales de compras para el panel de administración.
 */
function calcularMetricasAdmin() {
  const topProducto = obtenerProductoMasVendido();
  const totalPedidos = pedidos.length;
  const completados = pedidos.filter(p => p.estado === "completada").length;
  const pendientes = pedidos.filter(p => p.estado === "pendiente").length;
  const cancelados = pedidos.filter(p => p.estado === "cancelada").length;

  const pedidosCompletados = pedidos.filter(p => p.estado === "completada");
  const totalArs = pedidosCompletados
    .filter(p => (p.moneda || "ARS") === "ARS")
    .reduce((sum, p) => sum + (Number(p.total) || 0), 0);
  const totalUsd = pedidosCompletados
    .filter(p => p.moneda === "USD" || p.metodoPago === "paypal")
    .reduce((sum, p) => sum + (Number(p.total) || 0), 0);

  return {
    topProducto,
    totalPedidos,
    completados,
    pendientes,
    cancelados,
    totalArs,
    totalUsd,
    totalRecaudado: totalArs
  };
}

/**
 * ====================================================================
 * NAVEGACIÓN ENTRE VISTAS (Catálogo, Carrito, Admin)
 * ====================================================================
 */
function cambiarVista(vista) {
  // Ocultar todas las secciones (incluido el login de admin)
  document.getElementById("view-catalogo").style.display = "none";
  if (document.getElementById("view-producto")) {
    document.getElementById("view-producto").style.display = "none";
  }
  document.getElementById("view-carrito").style.display = "none";
  if (document.getElementById("view-admin-login")) {
    document.getElementById("view-admin-login").style.display = "none";
  }
  document.getElementById("view-admin").style.display = "none";

  // Remover clase activa de los botones
  document.getElementById("btn-nav-catalogo").classList.remove("active");
  document.getElementById("btn-nav-carrito").classList.remove("active");
  document.getElementById("btn-nav-admin").classList.remove("active");

  // Mostrar la sección seleccionada y activar su botón correspondiente
  if (vista === "catalogo") {
    document.getElementById("view-catalogo").style.display = "block";
    document.getElementById("btn-nav-catalogo").classList.add("active");
    renderCategoriasChips();
    renderCatalogo();
    // Actualizar hash de la URL sin disparar hashchange adicional
    if (location.hash !== "" && location.hash !== "#catalogo") {
      history.pushState(null, "", location.pathname + location.search);
    }
  } else if (vista === "producto") {
    if (document.getElementById("view-producto")) {
      document.getElementById("view-producto").style.display = "block";
    }
    // El hash se establece en verDetalleProducto() antes de llamar aquí
  } else if (vista === "carrito") {
    document.getElementById("view-carrito").style.display = "block";
    document.getElementById("btn-nav-carrito").classList.add("active");
    renderCarrito();
    if (location.hash !== "#carrito") {
      history.pushState(null, "", location.pathname + location.search + "#carrito");
    }
  } else if (vista === "admin") {
    document.getElementById("btn-nav-admin").classList.add("active");
    if (estaAdminLogueado()) {
      document.getElementById("view-admin").style.display = "block";
      actualizarUIAdminSesion();
      renderAdmin();
      verificarSesionAdminRealAsync();
    } else if (document.getElementById("view-admin-login")) {
      document.getElementById("view-admin-login").style.display = "block";
      mostrarErrorLoginAdmin("");
    }
    if (location.hash !== "#admin") {
      history.pushState(null, "", location.pathname + location.search + "#admin");
    }
  }

  // Scroll suave al inicio y actualización de iconos
  actualizarIconosLucide();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * ====================================================================
 * GESTIÓN DE CARRUSELES INTERACTIVOS (CATÁLOGO Y VISTA DETALLE)
 * ====================================================================
 */
let imagenesDetalleActuales = [];
let indiceImagenDetalleActual = 0;

function rotarImagenDetalle(delta) {
  if (imagenesDetalleActuales.length <= 1) return;
  const nuevoIdx = (indiceImagenDetalleActual + delta + imagenesDetalleActuales.length) % imagenesDetalleActuales.length;
  irAImagenDetalle(nuevoIdx);
}

function irAImagenDetalle(idx) {
  if (!imagenesDetalleActuales || imagenesDetalleActuales.length === 0) return;
  indiceImagenDetalleActual = idx;
  const mainImg = document.getElementById("detail-carousel-main-img");
  if (mainImg) {
    mainImg.src = imagenesDetalleActuales[idx];
  }
  const counter = document.getElementById("detail-carousel-counter");
  if (counter) {
    counter.textContent = `${idx + 1} / ${imagenesDetalleActuales.length}`;
  }
  const thumbs = document.querySelectorAll(".carousel-thumbnails-strip .thumb-btn");
  thumbs.forEach((thumb, tIdx) => {
    if (tIdx === idx) {
      thumb.classList.add("active");
    } else {
      thumb.classList.remove("active");
    }
  });
}

function rotarImagenCard(productoId, delta) {
  const container = document.getElementById(`card-carousel-slides-${productoId}`);
  if (!container) return;
  const imgs = container.querySelectorAll(".card-carousel-img");
  if (imgs.length <= 1) return;
  let activeIdx = 0;
  imgs.forEach((img, idx) => {
    if (img.classList.contains("active")) activeIdx = idx;
  });
  const nextIdx = (activeIdx + delta + imgs.length) % imgs.length;
  irAImagenCard(productoId, nextIdx);
}

function irAImagenCard(productoId, nextIdx) {
  const container = document.getElementById(`card-carousel-slides-${productoId}`);
  if (!container) return;
  const imgs = container.querySelectorAll(".card-carousel-img");
  imgs.forEach((img, idx) => {
    if (idx === nextIdx) {
      img.classList.add("active");
    } else {
      img.classList.remove("active");
    }
  });
  const card = container.closest(".product-card");
  if (card) {
    const dots = card.querySelectorAll(".card-dot");
    dots.forEach((dot, idx) => {
      if (idx === nextIdx) {
        dot.classList.add("active");
      } else {
        dot.classList.remove("active");
      }
    });
  }
}

/**
 * Muestra la vista dedicada con el detalle de un molde individual
 */
function verDetalleProducto(productoId) {
  return ejecutarConErrorBoundary("Detalle del Molde", () => verDetalleProductoInterno(productoId), "producto-detalle-contenedor", () => verDetalleProducto(productoId));
}

function verDetalleProductoInterno(productoId) {
  const producto = productos.find(p => p.id === productoId);
  if (!producto) return;

  const contenedor = document.getElementById("producto-detalle-contenedor");
  if (!contenedor) return;

  const topProducto = obtenerProductoMasVendido();
  const esMasVendido = topProducto && topProducto.id === producto.id && topProducto.unidades > 0;
  const esGratis = Boolean(producto.esGratuito || producto.precio === 0);
  const tieneDescuento = !esGratis && producto.enPromo && producto.precioPromo > 0;
  const precioFinal = esGratis ? 0 : (tieneDescuento ? producto.precioPromo : producto.precio);
  const precioTransferencia = esGratis ? 0 : Math.round(precioFinal * 0.90);

  const imgsProducto = obtenerImagenesSegurasProducto(producto);
  imagenesDetalleActuales = imgsProducto;
  indiceImagenDetalleActual = 0;

  contenedor.innerHTML = `
    <div class="product-detail-visual">
      ${esMasVendido ? '<span class="product-badge-bestseller" style="position: absolute; top: 1.25rem; left: 1.25rem; z-index: 6;"><i data-lucide="sparkles" class="badge-icon"></i> Más Vendido</span>' : ''}
      ${esGratis ? '<span class="product-badge-free" style="position: absolute; top: 1.25rem; right: 1.25rem; z-index: 6;"><i data-lucide="gift" class="badge-icon"></i> ¡Gratis!</span>' : (tieneDescuento ? '<span class="product-badge-promo" style="position: absolute; top: 1.25rem; right: 1.25rem; z-index: 6;"><i data-lucide="tag" class="badge-icon"></i> ¡Oferta!</span>' : '')}
      
      ${imgsProducto.length > 0 ? `
        <div class="product-detail-carousel">
          <div class="carousel-main-wrap">
            <img id="detail-carousel-main-img" src="${escaparHTML(imgsProducto[0])}" alt="${escaparHTML(producto.nombre)}">
            ${imgsProducto.length > 1 ? `
              <button type="button" class="carousel-nav-btn prev" onclick="rotarImagenDetalle(-1)" aria-label="Foto anterior">‹</button>
              <button type="button" class="carousel-nav-btn next" onclick="rotarImagenDetalle(1)" aria-label="Siguiente foto">›</button>
              <span class="carousel-counter" id="detail-carousel-counter">1 / ${imgsProducto.length}</span>
            ` : ''}
          </div>
          ${imgsProducto.length > 1 ? `
            <div class="carousel-thumbnails-strip">
              ${imgsProducto.map((img, idx) => `
                <button type="button" class="thumb-btn ${idx === 0 ? 'active' : ''}" onclick="irAImagenDetalle(${idx})" aria-label="Ver foto ${idx + 1}">
                  <img src="${escaparHTML(img)}" alt="Miniatura ${idx + 1}">
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      ` : `
        <div class="product-detail-icon">${renderIconoMolde(producto.icono)}</div>
      `}

      <span class="product-category-badge" style="font-size: 0.85rem; padding: 0.2rem 0.6rem; background: #ffffff; border-radius: 999px; border: 1px solid var(--border); margin-top: 0.5rem;">
        ${escaparHTML(producto.categoria || 'Moldería')}
      </span>
    </div>

    <div class="product-detail-info">
      <div class="product-detail-meta">
        <span class="badge" style="background: var(--primary-soft); color: var(--primary-dark); border: 1px solid var(--primary-border); font-size: 0.8rem; padding: 0.3rem 0.65rem;">
          <i data-lucide="file-text" class="ui-icon"></i> Molde en PDF Descargable
        </span>
        <span class="badge" style="background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; font-size: 0.8rem; padding: 0.3rem 0.65rem;">
          <i data-lucide="zap" class="ui-icon"></i> Entrega Digital
        </span>
        ${esGratis ? `
          <span class="badge" style="background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; font-size: 0.8rem; padding: 0.3rem 0.65rem;">
            <i data-lucide="gift" class="ui-icon"></i> Descarga Libre
          </span>
        ` : ''}
      </div>

      <h2 class="product-detail-title">${escaparHTML(producto.nombre)}</h2>
      <p class="product-detail-desc">${escaparHTML(producto.descripcion)}</p>
      ${renderCartelDificultadProducto(producto.dificultad)}

      <div class="product-price-box" style="margin-top: 0.5rem; margin-bottom: 0.5rem;">
        ${esGratis ? `
          <div style="margin-bottom: 0.5rem;">
            <span class="price-free" style="font-size: 2.2rem; font-weight: 800; color: #15803d; letter-spacing: -0.5px;">¡100% GRATIS!</span>
            <p style="margin: 0.25rem 0 0 0; color: var(--text-muted); font-size: 0.88rem;">
              Descarga este molde de inmediato completando tu nombre y correo.
            </p>
          </div>
        ` : `
          <div style="display: flex; align-items: baseline; gap: 0.5rem; flex-wrap: wrap;">
            ${tieneDescuento ? `
              <span class="price-promo" style="font-size: 1.9rem;">$${formatearPrecio(precioFinal)} <small style="font-size: 0.95rem; color: var(--text-muted);">ARS</small></span>
              <span class="price-old" style="font-size: 1.15rem;">$${formatearPrecio(producto.precio)}</span>
            ` : `
              <span class="price-regular" style="font-size: 1.9rem;">$${formatearPrecio(precioFinal)} <small style="font-size: 0.95rem; color: var(--text-muted);">ARS</small></span>
            `}
          </div>

          <!-- Precio con 10% OFF por Transferencia Bancaria -->
          <div>
            <span class="product-price-transfer-tag">
              <i data-lucide="tag" class="ui-icon" style="width: 14px; height: 14px;"></i>
              $${formatearPrecio(precioTransferencia)} ARS abonando por Transferencia (10% OFF)
            </span>
          </div>

          <!-- Cuadro aclaratorio de medios de pago y plazos de entrega -->
          <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 0.65rem; background: var(--bg-page); padding: 0.6rem 0.85rem; border-radius: 6px; border: 1px solid var(--border); line-height: 1.45; word-break: break-word;">
            <div style="display: flex; align-items: flex-start; gap: 0.4rem; color: #0284c7; font-weight: 600; margin-bottom: 0.25rem;">
              <i data-lucide="zap" style="width: 14px; height: 14px; flex-shrink: 0; margin-top: 2px;"></i>
              <span><strong>Mercado Pago:</strong> Acreditación y entrega inmediata.</span>
            </div>
            <div style="display: flex; align-items: flex-start; gap: 0.4rem; color: #b45309; font-weight: 600;">
              <i data-lucide="clock" style="width: 14px; height: 14px; flex-shrink: 0; margin-top: 2px;"></i>
              <span><strong>Transferencia (10% OFF):</strong> Acceso con verificación de hasta 48 horas hábiles.</span>
            </div>
          </div>
        `}
      </div>

      <div class="product-detail-actions">
        ${esGratis ? `
          <button type="button" class="btn btn-free-download" style="font-size: 1.05rem; padding: 0.85rem 1.75rem; flex: 1;" onclick="abrirModalMoldeGratis(${producto.id})">
            <i data-lucide="gift" class="ui-icon"></i> Descargar Gratis Ahora
          </button>
        ` : `
          <button type="button" class="btn btn-primary" style="font-size: 1.05rem; padding: 0.85rem 1.75rem; flex: 1;" onclick="agregarAlCarrito(${producto.id})">
            <i data-lucide="shopping-bag" class="ui-icon"></i> Agregar al carrito
          </button>
        `}
        <button type="button" class="btn btn-secondary" style="font-size: 0.95rem; padding: 0.85rem 1.25rem;" onclick="cambiarVista('catalogo')">
          <i data-lucide="arrow-left" class="ui-icon"></i> Volver
        </button>
      </div>
    </div>
  `;

  // Actualizar el hash de la URL para deep linking (permitir recargar y volver a este producto)
  if (location.hash !== "#producto-" + productoId) {
    history.pushState(null, "", location.pathname + location.search + "#producto-" + productoId);
  }

  actualizarIconosLucide();
  cambiarVista("producto");
}

/**
 * ====================================================================
 * 1. RENDERIZAR Y FILTRAR CATÁLOGO DE MOLDES
 * ====================================================================
 */
function renderCategoriasChips() {
  const contenedor = document.getElementById("categoria-chips");
  if (!contenedor) return;

  // Lista única: categorías activas configuradas + cualquier categoría usada en moldes
  const catsUnicas = [...new Set([...categorias, ...productos.map(p => p.categoria || "Otros")])];
  const listaChips = ["todas", ...catsUnicas];

  contenedor.innerHTML = listaChips.map(cat => {
    const esActivo = filtrosCatalogo.categoria.toLowerCase() === cat.toLowerCase();
    // Limpieza de cualquier emoji o icono residual para un diseño tipográfico limpio
    const nombreLimpio = cat.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim();
    const etiqueta = cat === "todas" ? "Todas las categorías" : (nombreLimpio || cat);
    return `
      <button type="button" class="category-chip ${esActivo ? 'active' : ''}" data-categoria="${escaparHTML(cat)}" onclick="seleccionarCategoria(this.getAttribute('data-categoria'))">
        ${escaparHTML(etiqueta)}
      </button>
    `;
  }).join("");
}

function seleccionarCategoria(cat) {
  filtrosCatalogo.categoria = cat;
  renderCategoriasChips();
  renderCatalogo();
}

let debounceTimerBusquedaCatalogo = null;
function filtrarCatalogoPorBusqueda(query) {
  filtrosCatalogo.busqueda = (query || "").trim().toLowerCase();
  const btnClear = document.getElementById("btn-clear-catalogo-search");
  if (btnClear) {
    btnClear.style.display = filtrosCatalogo.busqueda ? "flex" : "none";
  }
  clearTimeout(debounceTimerBusquedaCatalogo);
  debounceTimerBusquedaCatalogo = setTimeout(() => {
    renderCatalogo();
  }, 120);
}

function limpiarBusquedaCatalogo() {
  clearTimeout(debounceTimerBusquedaCatalogo);
  const input = document.getElementById("catalogo-busqueda");
  if (input) input.value = "";
  filtrosCatalogo.busqueda = "";
  const btnClear = document.getElementById("btn-clear-catalogo-search");
  if (btnClear) btnClear.style.display = "none";
  renderCatalogo();
  if (input) input.focus();
}

function filtrarCatalogoPorDificultad(nuevoNivel) {
  filtrosCatalogo.dificultad = normalizarDificultad(nuevoNivel) || "todas";
  renderCatalogo();
}

function restablecerFiltrosCatalogo(opciones = {}) {
  const { renderizar = true } = opciones;
  filtrosCatalogo.busqueda = "";
  filtrosCatalogo.categoria = "todas";
  filtrosCatalogo.dificultad = "todas";

  const inputBusq = document.getElementById("catalogo-busqueda");
  if (inputBusq) inputBusq.value = "";
  const btnClear = document.getElementById("btn-clear-catalogo-search");
  if (btnClear) btnClear.style.display = "none";
  const selectDif = document.getElementById("catalogo-dificultad");
  if (selectDif) selectDif.value = "todas";

  renderCategoriasChips();
  if (renderizar) {
    renderCatalogo();
  }
}

function cambiarOrdenCatalogo(nuevoOrden) {
  filtrosCatalogo.orden = nuevoOrden;
  renderCatalogo();
}

function renderCatalogo() {
  return ejecutarConErrorBoundary("Catálogo de Moldes", renderCatalogoInterno, "catalogo-grid", renderCatalogo);
}

function renderCatalogoInterno() {
  const catalogoGrid = document.getElementById("catalogo-grid");
  const contadorEl = document.getElementById("catalogo-counter");
  if (!catalogoGrid) return;

  // Evitar desfasaje visual si el navegador restauró otra opción del select tras recargar
  const selectDif = document.getElementById("catalogo-dificultad");
  if (selectDif && selectDif.value !== filtrosCatalogo.dificultad) {
    selectDif.value = filtrosCatalogo.dificultad || "todas";
  }

  const topProducto = obtenerProductoMasVendido();

  // 1. Filtrado por texto (búsqueda en nombre, descripción, categoría y nivel)
  let listaFiltrada = productos.filter(producto => {
    if (!filtrosCatalogo.busqueda) return true;
    const nombreMatch = (producto.nombre || "").toLowerCase().includes(filtrosCatalogo.busqueda);
    const descMatch = (producto.descripcion || "").toLowerCase().includes(filtrosCatalogo.busqueda);
    const catMatch = (producto.categoria || "").toLowerCase().includes(filtrosCatalogo.busqueda);
    const metaDif = obtenerMetaDificultad(producto.dificultad);
    const difMatch = metaDif ? metaDif.etiqueta.toLowerCase().includes(filtrosCatalogo.busqueda) : false;
    return nombreMatch || descMatch || catMatch || difMatch;
  });

  // 2. Filtrado por categoría
  if (filtrosCatalogo.categoria && filtrosCatalogo.categoria !== "todas") {
    listaFiltrada = listaFiltrada.filter(producto => {
      return (producto.categoria || "Otros").toLowerCase() === filtrosCatalogo.categoria.toLowerCase();
    });
  }

  // 2.1 Filtrado por nivel de dificultad
  if (filtrosCatalogo.dificultad && filtrosCatalogo.dificultad !== "todas") {
    listaFiltrada = listaFiltrada.filter(producto => {
      return normalizarDificultad(producto.dificultad) === filtrosCatalogo.dificultad;
    });
  }

  // 3. Ordenamiento
  listaFiltrada.sort((a, b) => {
    const precioA = a.enPromo && a.precioPromo > 0 ? a.precioPromo : a.precio;
    const precioB = b.enPromo && b.precioPromo > 0 ? b.precioPromo : b.precio;

    if (filtrosCatalogo.orden === "precio-menor") {
      return precioA - precioB;
    } else if (filtrosCatalogo.orden === "precio-mayor") {
      return precioB - precioA;
    } else if (filtrosCatalogo.orden === "nombre") {
      return a.nombre.localeCompare(b.nombre, "es");
    } else {
      // Orden por defecto: El Más Vendido primero, luego por ID
      const aEsTop = topProducto && topProducto.id === a.id;
      const bEsTop = topProducto && topProducto.id === b.id;
      if (aEsTop && !bEsTop) return -1;
      if (!aEsTop && bEsTop) return 1;
      return a.id - b.id;
    }
  });

  // Actualizar contador de resultados
  if (contadorEl) {
    if (listaFiltrada.length === productos.length) {
      contadorEl.textContent = `Mostrando todos los moldes (${productos.length})`;
    } else {
      contadorEl.textContent = `Mostrando ${listaFiltrada.length} de ${productos.length} moldes`;
    }
  }

  // Si el catálogo está completamente vacío (sin productos cargados aún)
  if (productos.length === 0) {
    catalogoGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3.5rem 1.5rem; background: var(--bg-card); border-radius: var(--radius); border: 1px dashed var(--border);">
        <div style="margin-bottom: 0.6rem;"><i data-lucide="sparkles" class="ui-icon-lg" style="color: var(--primary); width: 3rem; height: 3rem;"></i></div>
        <h3>Catálogo de Moldes en Preparación</h3>
        <p style="color: var(--text-muted); margin: 0.5rem auto 1.25rem auto; max-width: 480px;">
          Próximamente publicaremos nuevos moldes de costura descargables en PDF.
        </p>
      </div>
    `;
    actualizarIconosLucide();
    return;
  }

  // Si no hay moldes que coincidan con la búsqueda o filtro
  if (listaFiltrada.length === 0) {
    catalogoGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1.5rem; background: var(--bg-card); border-radius: var(--radius); border: 1px dashed var(--border);">
        <div style="margin-bottom: 0.6rem;"><i data-lucide="search-x" class="ui-icon-lg" style="color: var(--text-muted); width: 3rem; height: 3rem;"></i></div>
        <h3>No encontramos moldes con ese criterio</h3>
        <p style="color: var(--text-muted); margin: 0.5rem 0 1.25rem 0;">Prueba usando otras palabras o restableciendo los filtros de categoría o nivel.</p>
        <button type="button" class="btn btn-secondary btn-sm" onclick="restablecerFiltrosCatalogo()">
          <i data-lucide="rotate-ccw" class="ui-icon"></i> Restablecer búsqueda y filtros
        </button>
      </div>
    `;
    actualizarIconosLucide();
    return;
  }

  catalogoGrid.innerHTML = listaFiltrada.map(producto => {
    const esGratis = Boolean(producto.esGratuito || producto.precio === 0);
    const precioFinal = esGratis ? 0 : (producto.enPromo && producto.precioPromo > 0 ? producto.precioPromo : producto.precio);
    const precioTransferencia = esGratis ? 0 : Math.round(precioFinal * 0.90);
    const tieneDescuento = !esGratis && producto.enPromo && producto.precioPromo > 0;
    const esMasVendido = topProducto && topProducto.id === producto.id && topProducto.unidades > 0;

    const imgs = obtenerImagenesSegurasProducto(producto);

    return `
      <article class="product-card ${esMasVendido ? 'card-bestseller' : ''} ${esGratis ? 'card-freebie' : ''}">
        <div class="product-badges-container">
          ${esMasVendido ? `<span class="product-badge-bestseller" title="¡El más vendido de la tienda con ${topProducto.unidades} compras entregadas!"><i data-lucide="sparkles" class="badge-icon"></i> Más Vendido (${topProducto.unidades})</span>` : ''}
          ${esGratis ? '<span class="product-badge-free"><i data-lucide="gift" class="badge-icon"></i> ¡Gratis!</span>' : (tieneDescuento ? '<span class="product-badge-promo"><i data-lucide="tag" class="badge-icon"></i> ¡Oferta!</span>' : '')}
        </div>
        
        ${imgs.length > 1 ? `
        <div class="product-image-wrap product-card-carousel" onclick="verDetalleProducto(${producto.id})" style="cursor: pointer;" title="Ver detalle del molde">
          <div class="card-carousel-slides" id="card-carousel-slides-${producto.id}">
            ${imgs.map((img, idx) => `
              <img src="${escaparHTML(img)}" alt="${escaparHTML(producto.nombre)} - Foto ${idx + 1}" class="card-carousel-img ${idx === 0 ? 'active' : ''}" data-idx="${idx}">
            `).join('')}
          </div>
          <button type="button" class="card-carousel-arrow prev" onclick="event.stopPropagation(); rotarImagenCard(${producto.id}, -1);" aria-label="Imagen anterior">‹</button>
          <button type="button" class="card-carousel-arrow next" onclick="event.stopPropagation(); rotarImagenCard(${producto.id}, 1);" aria-label="Siguiente imagen">›</button>
          <div class="card-carousel-dots">
            ${imgs.map((_, idx) => `<span class="card-dot ${idx === 0 ? 'active' : ''}" onclick="event.stopPropagation(); irAImagenCard(${producto.id}, ${idx});"></span>`).join('')}
          </div>
        </div>
        ` : (imgs.length === 1 ? `
        <div class="product-image-wrap" onclick="verDetalleProducto(${producto.id})" style="cursor: pointer;" title="Ver detalle del molde">
          <img src="${escaparHTML(imgs[0])}" alt="${escaparHTML(producto.nombre)}">
        </div>
        ` : `
        <div class="product-icon-wrap" onclick="verDetalleProducto(${producto.id})" style="cursor: pointer;" title="Ver detalle del molde">
          ${renderIconoMolde(producto.icono)}
        </div>
        `)}

        <div class="product-meta-pills">
          <span class="product-category-badge">${escaparHTML(producto.categoria || 'Moldería')}</span>
          ${renderBadgeDificultad(producto.dificultad)}
        </div>

        <h3 class="product-title">
          <a href="#producto-${producto.id}" class="product-title-link" onclick="verDetalleProducto(${producto.id}); return false;" title="Ver página y detalles de este molde">
            ${escaparHTML(producto.nombre)}
          </a>
        </h3>
        
        <p class="product-desc">${escaparHTML(producto.descripcion)}</p>

        <div class="product-price-box">
          ${esGratis ? `
            <div class="product-price-row">
              <span class="price-free" style="font-size: 1.45rem; font-weight: 800; color: #15803d;">¡GRATIS!</span>
            </div>
            <div class="price-free-subtext" style="font-size: 0.78rem; color: #166534; font-weight: 600;">
              <i data-lucide="sparkles" class="ui-icon-xs"></i> Descarga libre en PDF + Video
            </div>
          ` : `
            <div class="product-price-row">
              ${tieneDescuento ? `
                <span class="price-promo">$${formatearPrecio(precioFinal)}</span>
                <span class="price-old">$${formatearPrecio(producto.precio)}</span>
              ` : `
                <span class="price-regular">$${formatearPrecio(precioFinal)}</span>
              `}
            </div>
            <div class="price-transfer-pill">
              <i data-lucide="percent" class="ui-icon-xs"></i> $${formatearPrecio(precioTransferencia)} con Transferencia (10% OFF)
            </div>
          `}
        </div>

        ${esGratis ? `
          <button type="button" class="btn btn-free-download btn-block" onclick="abrirModalMoldeGratis(${producto.id})">
            <i data-lucide="gift" class="ui-icon"></i> Obtener Gratis
          </button>
        ` : `
          <button type="button" class="btn btn-primary btn-block" onclick="agregarAlCarrito(${producto.id})">
            <i data-lucide="shopping-bag" class="ui-icon"></i> Agregar al carrito
          </button>
        `}
      </article>
    `;
  }).join("");

  renderPaginacionPedidosAdmin(totalResultados, totalPaginas, inicioIdx, finIdx);
  actualizarIconosLucide();
}

/**
 * ====================================================================
 * 2. FUNCIONES DEL CARRITO DE COMPRAS
 * ====================================================================
 */
function agregarAlCarrito(productoId) {
  const producto = productos.find(p => p.id === productoId);
  if (!producto) return;

  // Verificamos si ya está en el carrito
  const itemExistente = carrito.find(item => item.id === productoId);

  if (itemExistente) {
    itemExistente.cantidad += 1;
  } else {
    // Tomamos el precio vigente (promoción o regular) en ARS y USD
    const precioEfectivo = producto.enPromo && producto.precioPromo > 0 ? producto.precioPromo : producto.precio;
    const precioEfectivoUsd = producto.enPromo && producto.precioPromoUsd > 0 ? producto.precioPromoUsd : (Number(producto.precioUsd) || 0);
    carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: precioEfectivo,
      precioUsd: precioEfectivoUsd,
      cantidad: 1
    });
  }

  guardarCarritoEnStorage();
  actualizarContadorCarrito();
  mostrarToast(`"${producto.nombre}" se agregó al carrito.`);
}

function cambiarCantidad(productoId, cambio) {
  const item = carrito.find(p => p.id === productoId);
  if (!item) return;

  item.cantidad += cambio;

  if (item.cantidad <= 0) {
    eliminarDelCarrito(productoId);
    return;
  }

  guardarCarritoEnStorage();
  renderCarrito();
  actualizarContadorCarrito();
}

function eliminarDelCarrito(productoId) {
  carrito = carrito.filter(item => item.id !== productoId);
  guardarCarritoEnStorage();
  renderCarrito();
  actualizarContadorCarrito();
  mostrarToast("Molde eliminado del carrito.");
}

function calcularTotalCarrito(moneda = "ARS") {
  if (moneda === "USD") {
    return carrito.reduce((acumulado, item) => {
      let usd = item.precioUsd;
      if (typeof usd === "undefined" || usd === null) {
        const prod = productos.find(p => p.id === item.id);
        usd = prod ? ((prod.enPromo && prod.precioPromoUsd > 0) ? prod.precioPromoUsd : (Number(prod.precioUsd) || 0)) : 0;
      }
      return acumulado + (usd * item.cantidad);
    }, 0);
  }
  return carrito.reduce((acumulado, item) => acumulado + (item.precio * item.cantidad), 0);
}

function calcularTotalCopias() {
  return carrito.reduce((acumulado, item) => acumulado + item.cantidad, 0);
}

function actualizarContadorCarrito() {
  const totalItems = calcularTotalCopias();
  const badge = document.getElementById("cart-badge");
  if (badge) {
    badge.textContent = totalItems;
  }
}

function renderCarrito() {
  return ejecutarConErrorBoundary("Carrito de Compras", renderCarritoInterno, "carrito-contenedor", renderCarrito);
}

function renderCarritoInterno() {
  const contenedor = document.getElementById("carrito-contenedor");
  if (!contenedor) return;

  if (carrito.length === 0) {
    contenedor.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon"><i data-lucide="shopping-bag" style="width: 3.5rem; height: 3.5rem; color: var(--primary);"></i></div>
        <h3>Tu carrito está vacío</h3>
        <p style="color: var(--text-muted); margin: 0.5rem 0 1.5rem 0;">No has seleccionado ningún molde todavía.</p>
        <button type="button" class="btn btn-primary" onclick="cambiarVista('catalogo')"><i data-lucide="scissors" class="ui-icon"></i> Ver Catálogo de Moldes</button>
      </div>
    `;
    actualizarIconosLucide();
    return;
  }

  const sumaTotal = calcularTotalCarrito();
  const totalCopias = calcularTotalCopias();

  contenedor.innerHTML = `
    <div class="cart-layout">
      <!-- Lista de artículos en el carrito -->
      <div class="card">
        <h3 style="margin-bottom: 1rem;"><i data-lucide="shopping-bag" class="ui-icon"></i> Moldes en tu pedido</h3>
        <div class="cart-items-list">
          ${carrito.map(item => `
            <div class="cart-item">
              <div class="cart-item-info">
                <div class="cart-item-title">${escaparHTML(item.nombre)}</div>
                <div class="cart-item-unit-price">Precio unitario: $${formatearPrecio(item.precio)}</div>
              </div>

              <!-- Control de cantidad de copias -->
              <div class="cart-item-qty">
                <button type="button" class="qty-btn" title="Restar una copia" onclick="cambiarCantidad(${item.id}, -1)">−</button>
                <span class="qty-value">${item.cantidad}</span>
                <button type="button" class="qty-btn" title="Sumar una copia" onclick="cambiarCantidad(${item.id}, 1)">+</button>
              </div>

              <!-- Subtotal por molde -->
              <div class="cart-item-subtotal">
                $${formatearPrecio(item.precio * item.cantidad)}
              </div>

              <!-- Botón para eliminar -->
              <button type="button" class="btn btn-danger btn-sm" title="Quitar molde" onclick="eliminarDelCarrito(${item.id})">
                <i data-lucide="trash-2" class="ui-icon"></i>
              </button>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- Resumen y botón de finalizar compra -->
      <div class="cart-summary-box">
        <h3 class="summary-title">Resumen de Compra</h3>

        <div class="summary-row">
          <span>Total de copias/moldes:</span>
          <strong>${totalCopias}</strong>
        </div>

        <div class="summary-row">
          <span>Entrega:</span>
          <span style="color: var(--accent-green); font-weight: 600;">Descarga Digital Inmediata</span>
        </div>

        <div class="summary-total">
          <span>Suma total:</span>
          <span class="summary-total-monto">$${formatearPrecio(sumaTotal)}</span>
        </div>

        <button type="button" class="btn btn-success btn-block" style="margin-top: 1.25rem; font-size: 1.05rem;" onclick="abrirCheckout()">
          <i data-lucide="credit-card" class="ui-icon"></i> Finalizar Compra
        </button>

        <button type="button" class="btn btn-secondary btn-block btn-sm" style="margin-top: 0.6rem;" onclick="cambiarVista('catalogo')">
          <i data-lucide="arrow-left" class="ui-icon"></i> Continuar viendo moldes
        </button>

        <div class="cart-trust-badges">
          <div class="cart-trust-item"><i data-lucide="shield-check" class="ui-icon-xs"></i> Pago 100% Seguro</div>
          <div class="cart-trust-item"><i data-lucide="zap" class="ui-icon-xs"></i> Entrega inmediata con Mercado Pago</div>
          <div class="cart-trust-item"><i data-lucide="percent" class="ui-icon-xs"></i> 10% OFF pagando por Transferencia</div>
        </div>
      </div>
    </div>
  `;

  actualizarIconosLucide();
}

/**
 * ====================================================================
 * 3. CHECKOUT (MERCADO PAGO OFICIAL O TRANSFERENCIA BANCARIA)
 * ====================================================================
 */

/**
 * Conmuta entre pago por Mercado Pago oficial y Transferencia Bancaria
 */
function seleccionarMetodoPagoCheckout(metodo = "mercadopago") {
  if (metodo !== "transferencia") {
    metodo = "mercadopago";
  }
  metodoPagoCheckout = metodo;

  const tabMercadoPago = document.getElementById("tab-pago-mercadopago");
  const tabTransferencia = document.getElementById("tab-pago-transferencia");

  const secMercadoPago = document.getElementById("seccion-pago-mercadopago");
  const secTransferencia = document.getElementById("seccion-transferencia-bancaria");

  const alertMercadoPago = document.getElementById("alert-plazo-mercadopago");
  const alertTransferencia = document.getElementById("alert-plazo-transferencia");

  const filaSubtotal = document.getElementById("checkout-fila-subtotal");
  const subtotalMonto = document.getElementById("checkout-subtotal-monto");
  const filaDescuento = document.getElementById("checkout-fila-descuento");
  const descuentoMonto = document.getElementById("checkout-descuento-monto");

  const tituloModal = document.getElementById("checkout-title");
  const totalEtiqueta = document.getElementById("checkout-total-etiqueta");
  const elemTotalMonto = document.getElementById("checkout-total-monto");
  const btnConfirmarTexto = document.getElementById("btn-confirmar-texto");
  const elemResumen = document.getElementById("checkout-resumen-items");

  const esMp = metodo === "mercadopago";
  const esTransferencia = metodo === "transferencia";

  // Actualizar estados visuales de las pestañas
  if (tabMercadoPago) {
    tabMercadoPago.classList.toggle("active", esMp);
    tabMercadoPago.setAttribute("aria-selected", esMp ? "true" : "false");
  }
  if (tabTransferencia) {
    tabTransferencia.classList.toggle("active", esTransferencia);
    tabTransferencia.setAttribute("aria-selected", esTransferencia ? "true" : "false");
  }

  // Visibilidad de secciones con datos de cobro
  if (secMercadoPago) secMercadoPago.style.display = esMp ? "block" : "none";
  if (secTransferencia) secTransferencia.style.display = esTransferencia ? "block" : "none";

  // Visibilidad de alertas dinámicas de plazos de entrega
  if (alertMercadoPago) alertMercadoPago.style.display = esMp ? "block" : "none";
  if (alertTransferencia) alertTransferencia.style.display = esTransferencia ? "block" : "none";

  // Configuración de títulos, desglose y montos según método seleccionado
  if (tituloModal) tituloModal.textContent = "Finalizar Compra";

  if (esTransferencia) {
    const subtotalArs = calcularTotalCarrito("ARS");
    const totalConDescuento = Math.round(subtotalArs * 0.90);
    const descuento = Math.round(subtotalArs - totalConDescuento);

    if (filaSubtotal) {
      filaSubtotal.style.display = "flex";
      if (subtotalMonto) subtotalMonto.textContent = `$${formatearPrecio(subtotalArs)}`;
    }
    if (filaDescuento) {
      filaDescuento.style.display = "flex";
      if (descuentoMonto) descuentoMonto.textContent = `-$${formatearPrecio(descuento)}`;
    }
    if (elemTotalMonto) elemTotalMonto.textContent = `$${formatearPrecio(totalConDescuento)}`;
    if (totalEtiqueta) totalEtiqueta.textContent = "Total a transferir (10% OFF):";
    if (btnConfirmarTexto) btnConfirmarTexto.textContent = "Confirmar Transferencia Bancaria";
  } else {
    // Mercado Pago (por defecto)
    if (filaSubtotal) filaSubtotal.style.display = "none";
    if (filaDescuento) filaDescuento.style.display = "none";

    const totalArs = calcularTotalCarrito("ARS");
    if (elemTotalMonto) elemTotalMonto.textContent = `$${formatearPrecio(totalArs)}`;
    if (totalEtiqueta) totalEtiqueta.textContent = "Total a pagar:";
    if (btnConfirmarTexto) btnConfirmarTexto.textContent = "Pagar con Mercado Pago";
  }

  if (elemResumen) {
    elemResumen.innerHTML = carrito.map(item => {
      return `<span class="checkout-item-badge">${escaparHTML(item.nombre)} <small>x${item.cantidad}</small></span>`;
    }).join(" ");
  }

  actualizarIconosLucide();
}

function abrirCheckout() {
  if (carrito.length === 0) {
    mostrarToast("El carrito está vacío.");
    return;
  }

  actualizarDatosBancariosUI();
  quitarComprobante();
  const numOpInput = document.getElementById("checkout-num-operacion");
  if (numOpInput) numOpInput.value = "";

  seleccionarMetodoPagoCheckout(metodoPagoCheckout || "mercadopago");

  // Mostramos el modal
  const modal = document.getElementById("modal-checkout");
  if (modal) {
    modal.style.display = "flex";
    modal.setAttribute('aria-hidden', 'false');
    actualizarIconosLucide();
  }
  // Poner foco en el primer campo del formulario para accesibilidad
  const nombreInput = document.getElementById("cliente-nombre");
  if (nombreInput) nombreInput.focus();
}

function cerrarCheckout() {
  const modal = document.getElementById("modal-checkout");
  if (modal) {
    modal.style.display = "none";
    modal.setAttribute('aria-hidden', 'true');
  }
  // Devolver foco al botón del carrito
  const btnCarrito = document.getElementById('btn-nav-carrito');
  if (btnCarrito) btnCarrito.focus();
}

async function confirmarPedido() {
  const nombreInput = document.getElementById("cliente-nombre");
  const emailInput = document.getElementById("cliente-email");
  const telefonoInput = document.getElementById("cliente-telefono");
  const numOpInput = document.getElementById("checkout-num-operacion");

  const nombre = nombreInput ? nombreInput.value.trim() : "";
  const email = emailInput ? emailInput.value.trim() : "";
  const telefono = telefonoInput ? telefonoInput.value.trim() : "";

  const esTransferencia = metodoPagoCheckout === "transferencia";
  const esMercadoPago = !esTransferencia;
  const numeroOperacion = esTransferencia && numOpInput ? numOpInput.value.trim() : "";

  if (!nombre) {
    mostrarToast("Por favor ingresa tu Nombre y Apellido para recibir los moldes.");
    if (nombreInput) nombreInput.focus();
    return;
  }

  if (!esCorreoValido(email)) {
    mostrarToast("Por favor ingresa un correo electrónico válido.");
    if (emailInput) emailInput.focus();
    return;
  }

  const emailComprador = email.trim().toLowerCase();

  if (carrito.length === 0) {
    mostrarToast("Tu carrito está vacío.");
    cerrarCheckout();
    return;
  }

  let moneda = "ARS";
  const sumaTotal = esTransferencia ? Math.round(calcularTotalCarrito("ARS") * 0.90) : calcularTotalCarrito("ARS");
  const fechaActual = obtenerFechaLocalHoraTexto(new Date());
  const supabaseActivo = typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado();
  const esMpDirecto = esMercadoPago && !numeroOperacion && !archivoComprobanteSeleccionado;
  const fingerprintOrden = esMpDirecto
    ? JSON.stringify({
      metodo: metodoPagoCheckout,
      email: emailComprador,
      nombre,
      telefono: telefono || "No especificado",
      total: sumaTotal,
      items: carrito.map(i => ({ id: i.id, c: i.cantidad, p: i.precio }))
    })
    : "";

  const reutilizandoOrdenMp = Boolean(
    esMpDirecto &&
    ordenMpPendienteCache &&
    ordenMpPendienteCache.fingerprint === fingerprintOrden &&
    ordenMpPendienteCache.guardadoNube
  );

  const codigoPedido = reutilizandoOrdenMp
    ? ordenMpPendienteCache.pedido.codigo
    : generarCodigoPedido("ORD");

  // Subida del comprobante optimizado a Supabase Storage con fallback local en Base64
  let comprobanteUrl = null;
  if (archivoComprobanteSeleccionado) {
    mostrarToast("Procesando comprobante de pago...");

    let archivoParaSubir = archivoComprobanteSeleccionado;
    let dataUrlFallback = archivoComprobanteDataUrl;

    if (!dataUrlFallback && archivoComprobanteSeleccionado.type && archivoComprobanteSeleccionado.type.startsWith("image/")) {
      const opt = await optimizarImagen(archivoComprobanteSeleccionado, 1200, 0.82);
      archivoParaSubir = opt.file;
      dataUrlFallback = opt.dataUrl;
    }

    if (supabaseActivo && typeof supabaseSubirComprobanteTransferencia === "function") {
      comprobanteUrl = await supabaseSubirComprobanteTransferencia(archivoParaSubir, codigoPedido);
    }
    // Si no está Supabase o falló la subida a Storage, se guarda en Base64 optimizado
    if (!comprobanteUrl) {
      comprobanteUrl = dataUrlFallback || await leerArchivoComoDataUrl(archivoParaSubir);
    }
  }

  // Creamos (o reutilizamos si el intento MP previo ya quedó en Supabase) la orden pendiente
  const nuevoPedido = reutilizandoOrdenMp
    ? ordenMpPendienteCache.pedido
    : {
      id: Date.now(),
      codigo: codigoPedido,
      fecha: fechaActual,
      cliente: {
        nombre: nombre,
        email: emailComprador,
        telefono: telefono || "No especificado"
      },
      items: carrito.map(item => {
        const prodOriginal = productos.find(p => p.id === item.id) || {};
        const itemPrecio = esTransferencia
          ? Math.round(item.precio * 0.90)
          : item.precio;

        return {
          id: item.id,
          nombre: item.nombre,
          precio: itemPrecio,
          cantidad: item.cantidad,
          archivoUrl: prodOriginal.archivoUrl || null,
          archivoSpecsUrl: prodOriginal.archivoSpecsUrl || null,
          linkArchivos: prodOriginal.linkArchivos || prodOriginal.archivoUrl || "",
          linkVideo: prodOriginal.linkVideo || ""
        };
      }),
      total: sumaTotal,
      moneda: moneda,
      metodoPago: metodoPagoCheckout,
      estado: "pendiente", // "pendiente" | "completada" | "cancelada"
      archivosEnviados: false,
      fechaEnvioArchivos: null,
      comprobanteUrl: comprobanteUrl || null,
      numeroOperacion: numeroOperacion || null
    };

  pedidos = pedidos.filter(p => p.codigo !== nuevoPedido.codigo);
  pedidos.unshift(nuevoPedido);
  guardarPedidosEnStorage();

  // Sincronización en la nube con Supabase si está configurado (omite duplicar si se reutiliza orden MP)
  let guardadoNube = true;
  if (supabaseActivo) {
    if (reutilizandoOrdenMp) {
      guardadoNube = true;
    } else {
      guardadoNube = false;
      try {
        guardadoNube = Boolean(await supabaseCrearPedido(nuevoPedido));
        guardarPedidosEnStorage();
      } catch (err) {
        console.warn("[Supabase] No se pudo guardar pedido en la nube:", err);
        guardadoNube = false;
      }
    }
  }

  // Si eligió Mercado Pago sin ingresar comprobante manual, iniciamos el Checkout Pro oficial
  if (esMpDirecto) {
    const revertirOrdenLocalFallida = () => {
      pedidos = pedidos.filter(p => p.codigo !== nuevoPedido.codigo);
      guardarPedidosEnStorage();
    };
    const esEntornoLocalSinApi =
      typeof window !== "undefined" &&
      (window.location.protocol === "file:" || !supabaseActivo);

    if (supabaseActivo && !guardadoNube) {
      ordenMpPendienteCache = null;
      revertirOrdenLocalFallida();
      mostrarToast("No se pudo registrar tu pedido antes de ir a Mercado Pago. Por favor intenta nuevamente.", "error", 5000);
      if (typeof mostrarAlerta === "function") {
        mostrarAlerta({
          titulo: "No se pudo iniciar el pago",
          mensaje: "No pudimos guardar tu orden en la base de datos antes de conectarte con Mercado Pago.\n\nTu carrito sigue intacto para que intentes nuevamente.",
          variante: "warning",
          icono: "alert-triangle"
        });
      }
      return;
    }

    const btnConfirmar = document.getElementById("btn-confirmar-checkout");
    const textoOriginal = btnConfirmar ? btnConfirmar.innerHTML : "";
    if (btnConfirmar) {
      btnConfirmar.disabled = true;
      btnConfirmar.innerHTML = `<i data-lucide="loader" class="ui-icon is-spinning"></i> Abriendo Mercado Pago...`;
      actualizarIconosLucide();
    }

    let mensajeErrorMp = null;
    let statusErrorMp = 0;
    try {
      mostrarToast("Conectando con pasarela segura de Mercado Pago...");
      const resPref = await fetchConTimeout("/api/crear-preferencia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigoPedido: nuevoPedido.codigo,
          cliente: nuevoPedido.cliente,
          items: nuevoPedido.items
        })
      });

      if (resPref.ok) {
        const dataPref = await resPref.json();
        if (dataPref && dataPref.init_point) {
          ordenMpPendienteCache = null;
          sessionStorage.setItem("cose_mp_pending_order", nuevoPedido.codigo);
          // Redirigir directamente a la pantalla oficial de Mercado Pago
          window.location.href = dataPref.init_point;
          return;
        }
        mensajeErrorMp = "Mercado Pago no devolvió el enlace de pago. Por favor intenta nuevamente.";
      } else {
        statusErrorMp = resPref.status;
        const es404Localhost = resPref.status === 404 &&
          (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
        if (!es404Localhost && !esEntornoLocalSinApi) {
          const errPref = await resPref.json().catch(() => ({}));
          mensajeErrorMp = errPref.error || `No se pudo iniciar Mercado Pago (HTTP ${resPref.status}). Por favor intenta nuevamente.`;
        } else {
          console.warn("[Mercado Pago] API serverless no disponible en servidor estático local (fallback local activo).");
        }
      }
    } catch (ePref) {
      if (esEntornoLocalSinApi) {
        console.warn("[Mercado Pago] No se pudo conectar con /api/crear-preferencia (fallback local activo):", ePref);
      } else {
        console.warn("[Mercado Pago] Error conectando con /api/crear-preferencia:", ePref);
        mensajeErrorMp = "No se pudo conectar con Mercado Pago. Verificá tu conexión e intenta nuevamente.";
      }
    } finally {
      if (btnConfirmar) {
        btnConfirmar.disabled = false;
        btnConfirmar.innerHTML = textoOriginal;
        actualizarIconosLucide();
      }
    }

    if (mensajeErrorMp) {
      // Conservar la orden en caché si ya existe en Supabase (y no fue 404/409) para evitar duplicados al reintentar
      if (guardadoNube && statusErrorMp !== 404 && statusErrorMp !== 409) {
        ordenMpPendienteCache = {
          fingerprint: fingerprintOrden,
          pedido: nuevoPedido,
          guardadoNube: true
        };
      } else {
        ordenMpPendienteCache = null;
      }
      revertirOrdenLocalFallida();
      mostrarToast(mensajeErrorMp, "error", 5000);
      if (typeof mostrarAlerta === "function") {
        mostrarAlerta({
          titulo: "Error al abrir Mercado Pago",
          mensaje: `${mensajeErrorMp}\n\nTu carrito permanece guardado para que puedas reintentar o elegir Transferencia Bancaria.`,
          variante: "danger",
          icono: "alert-circle"
        });
      }
      return;
    }
  }
  ordenMpPendienteCache = null;

  // Vaciamos el carrito tras finalizar la orden
  carrito = [];
  guardarCarritoEnStorage();
  actualizarContadorCarrito();
  renderCarrito();

  // Limpiamos los campos del formulario del cliente y el comprobante
  if (document.getElementById("form-datos-cliente")) {
    document.getElementById("form-datos-cliente").reset();
  }
  quitarComprobante();
  if (numOpInput) numOpInput.value = "";

  cerrarCheckout();

  // Desplegamos modal de confirmación con WhatsApp y descarga de PDF de muestra
  mostrarModalConfirmacion(nuevoPedido);

  renderAdmin();
  renderCatalogo();
  cambiarVista("catalogo");
  mostrarToast("¡Pedido registrado exitosamente!");
}

/**
 * ====================================================================
 * RETORNO AUTOMÁTICO TRAS PAGO CON MERCADO PAGO
 * ====================================================================
 */
async function procesarRetornoMercadoPago() {
  if (typeof window === "undefined" || !window.location.search) return;

  const urlParams = new URLSearchParams(window.location.search);
  const status = urlParams.get("mp_status") || urlParams.get("collection_status") || urlParams.get("status");
  const codigoOrden = urlParams.get("orden") || urlParams.get("external_reference") || sessionStorage.getItem("cose_mp_pending_order");
  const paymentId = urlParams.get("payment_id") || urlParams.get("collection_id") || "";

  if (!status && !paymentId && !codigoOrden) return;

  console.log("[Mercado Pago Retorno]", { status, codigoOrden, paymentId });

  // Buscar el pedido registrado en memoria local
  let pedido = pedidos.find(p => p.codigo === codigoOrden);

  const esStatusAprobado = status === "approved";
  const esStatusPendiente = status === "pending" || status === "in_process";
  const esStatusFallido = status === "failure" || status === "rejected";

  let verificado = false;
  let estadoPago = status;
  let emailEnviadoPorBackend = false;

  // 1. Verificación segura en backend contra API de Mercado Pago (también marca completada y dispara email en servidor)
  if (paymentId && codigoOrden) {
    try {
      const respVerif = await fetchConTimeout(`/api/verificar-pago?payment_id=${encodeURIComponent(paymentId)}&codigo=${encodeURIComponent(codigoOrden)}`);
      if (respVerif.ok) {
        const dataVerif = await respVerif.json();
        if (dataVerif && dataVerif.verified) {
          verificado = true;
          estadoPago = "approved";
          emailEnviadoPorBackend = Boolean(dataVerif.emailEnviado);
        } else if (dataVerif && dataVerif.status) {
          estadoPago = dataVerif.status;
        }
      }
    } catch (errVerif) {
      console.warn("[Mercado Pago] No se pudo conectar al endpoint de verificación:", errVerif.message);
    }
  }

  // 2. Si no hubo backend o el webhook ya lo procesó, verificar si ya está completado en Supabase
  if (!verificado && codigoOrden && typeof supabaseObtenerDescargasPedido === "function" && pedido && pedido.cliente && pedido.cliente.email) {
    try {
      const checkDb = await supabaseObtenerDescargasPedido(codigoOrden, pedido.cliente.email);
      if (checkDb && checkDb.estado === "completada") {
        verificado = true;
        estadoPago = "approved";
      }
    } catch (e) {
      console.warn("[Mercado Pago] Error consultando respaldo de descargas en Supabase:", e.message || e);
    }
  }

  // Si no hay Supabase configurado (modo local/demo), se acepta si coincide la orden en memoria
  if (!verificado && (!estaSupabaseConfigurado || !estaSupabaseConfigurado()) && esStatusAprobado && pedido) {
    verificado = true;
  }

  if (verificado) {
    if (pedido) {
      pedido.estado = "completada";
      if (paymentId) pedido.numeroOperacion = paymentId;
      if (emailEnviadoPorBackend) {
        pedido.archivosEnviados = true;
        pedido.fechaEnvioArchivos = obtenerFechaLocalHoraTexto(new Date());
      }
      guardarPedidosEnStorage();
    }

    // Respaldo: si el servidor no envió el correo automáticamente (ej. sin SERVICE_ROLE_KEY), dispararlo desde aquí
    if (!emailEnviadoPorBackend && pedido && pedido.cliente && pedido.cliente.email) {
      const enviadoOk = await enviarCorreoConfirmacion(pedido);
      if (enviadoOk) {
        pedido.archivosEnviados = true;
        pedido.fechaEnvioArchivos = obtenerFechaLocalHoraTexto(new Date());
        guardarPedidosEnStorage();
      }
    }

    // Vaciamos el carrito tras compra exitosa
    carrito = [];
    guardarCarritoEnStorage();
    actualizarContadorCarrito();
    renderCarrito();
    renderAdmin();

    mostrarModalConfirmacion(pedido || { codigo: codigoOrden, estado: "completada", metodoPago: "mercadopago", cliente: { nombre: "Cliente" } });
    mostrarToast("¡Pago con Mercado Pago verificado y aprobado exitosamente! Acceso listo.");
    sessionStorage.removeItem("cose_mp_pending_order");
  } else if (esStatusPendiente || estadoPago === "in_process" || estadoPago === "pending") {
    // El pago está en proceso de acreditación por Mercado Pago (ej. tarjeta prepaga / débito)
    if (pedido) {
      if (paymentId) pedido.numeroOperacion = paymentId;
      guardarPedidosEnStorage();
    }

    // Vaciamos el carrito para no duplicar el pago
    carrito = [];
    guardarCarritoEnStorage();
    actualizarContadorCarrito();
    renderCarrito();
    renderAdmin();

    mostrarModalConfirmacion(pedido || { codigo: codigoOrden, estado: "pendiente", metodoPago: "mercadopago", cliente: { nombre: "Cliente" } });
    mostrarToast("⏳ Tu pago está en proceso de acreditación por Mercado Pago. Te llegará la confirmación en breve.", 6000);
    sessionStorage.removeItem("cose_mp_pending_order");
  } else if (esStatusFallido) {
    mostrarToast("El pago no fue completado en Mercado Pago. Podés intentar nuevamente.");
  }

  // Limpiar parámetros de la URL sin recargar la página para una experiencia limpia
  try {
    const cleanUrl = window.location.origin + window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
  } catch (e) {
    // ignorar si el navegador restringe replaceState
  }
}

/**
 * ====================================================================
 * MODAL DE CONFIRMACIÓN Y COMPROBANTE WHATSAPP
 * ====================================================================
 */
function mostrarModalConfirmacion(pedido) {
  const modal = document.getElementById("modal-confirmacion-pedido");
  const contenedorBody = document.getElementById("confirmacion-modal-body");
  if (!modal || !contenedorBody) return;

  const esUsd = pedido.moneda === "USD" || pedido.metodoPago === "paypal";
  const esTransferencia = pedido.metodoPago === "transferencia";
  const esMercadoPago = pedido.metodoPago === "mercadopago";

  let metodoTexto = "Mercado Pago";
  let totalFormateado = `$${formatearPrecio(pedido.total)} ARS`;
  let metodoBadgeHtml = '<span class="badge-metodo-pago mercadopago"><i data-lucide="credit-card" class="badge-icon"></i> Mercado Pago</span>';
  let plazoHeroHtml = "";
  let plazoEntregaFila = "Descarga directa digital";
  let infoPlazoWa = "Quedo a la espera de la confirmación y enlaces de descarga.";

  if (esUsd) {
    metodoTexto = "PayPal";
    totalFormateado = `USD $${Number(pedido.total).toFixed(2)}`;
    metodoBadgeHtml = '<span class="badge-metodo-pago paypal"><i data-lucide="globe" class="badge-icon"></i> PayPal</span>';
    plazoEntregaFila = "Descarga directa digital";
    plazoHeroHtml = `
      <div class="alert-box alert-plazo-paypal" style="margin: 0.9rem 0; text-align: left;">
        <div class="alert-plazo-header">
          <i data-lucide="globe" class="ui-icon alert-plazo-icon" style="color: #0284c7;"></i>
          <strong style="color: #0284c7;">Plazo de entrega:</strong>
        </div>
        <p class="alert-plazo-texto" style="color: #075985;">
          En un <strong>plazo de 1 a 2 horas</strong> tras verificar tu pago en PayPal, recibirás la confirmación con los enlaces de descarga en tu correo <strong>${escaparHTML(pedido.cliente.email)}</strong>.
        </p>
      </div>`;
    infoPlazoWa = "Quedo a la espera de los enlaces de descarga en el plazo de 1 a 2 horas.";
  } else if (esTransferencia) {
    metodoTexto = "Transferencia Bancaria";
    totalFormateado = `$${formatearPrecio(pedido.total)} ARS con 10% OFF`;
    metodoBadgeHtml = '<span class="badge-metodo-pago transferencia" style="background: #f0fdf4; color: #15803d; border: 1px solid #86efac;"><i data-lucide="landmark" class="badge-icon"></i> Transferencia 10% OFF</span>';
    plazoEntregaFila = "Verificación bancaria (hasta 48 hs hábiles)";
    plazoHeroHtml = `
      <div class="alert-box alert-plazo-transferencia" style="margin: 0.9rem 0; text-align: left;">
        <div class="alert-plazo-header">
          <i data-lucide="clock" class="ui-icon alert-plazo-icon" style="color: #d97706;"></i>
          <strong style="color: #b45309;">Plazo de verificación bancaria: hasta 48 horas hábiles</strong>
        </div>
        <p class="alert-plazo-texto" style="color: #78350f;">
          Al haber abonado por transferencia bancaria con el <strong>10% de descuento</strong>, se requiere verificación manual de la acreditación bancaria. Te notificaremos a tu correo <strong>${escaparHTML(pedido.cliente.email)}</strong> y habilitaremos tus descargas una vez acreditado.
        </p>
      </div>`;
    infoPlazoWa = "Quedo a la espera de la verificación bancaria para recibir mis descargas.";
  } else {
    // Mercado Pago
    metodoTexto = "Mercado Pago";
    totalFormateado = `$${formatearPrecio(pedido.total)} ARS`;
    metodoBadgeHtml = '<span class="badge-metodo-pago mercadopago"><i data-lucide="credit-card" class="badge-icon"></i> Mercado Pago</span>';

    if (pedido.estado === "completada") {
      plazoEntregaFila = "Descarga directa digital";
      plazoHeroHtml = `
        <div class="alert-box alert-plazo-inmediato" style="margin: 0.9rem 0; text-align: left;">
          <div class="alert-plazo-header">
            <i data-lucide="zap" class="ui-icon alert-plazo-icon" style="color: #16a34a;"></i>
            <strong style="color: #15803d;">Acreditación y entrega inmediata:</strong>
          </div>
          <p class="alert-plazo-texto" style="color: #166534;">
            Tu pago por Mercado Pago cuenta con <strong>acreditación inmediata</strong>. Podés descargar tus moldes directamente y también recibirás una copia en tu correo <strong>${escaparHTML(pedido.cliente.email)}</strong>.
          </p>
        </div>`;
      infoPlazoWa = "Quedo a la espera de la confirmación de mi pedido.";
    } else {
      // Mercado Pago en proceso de acreditación (pending / in_process)
      plazoEntregaFila = "En proceso de acreditación (Mercado Pago)";
      plazoHeroHtml = `
        <div class="alert-box alert-plazo-inmediato" style="margin: 0.9rem 0; text-align: left; background: #fffbeb; border: 1.5px solid #fde68a;">
          <div class="alert-plazo-header">
            <i data-lucide="clock" class="ui-icon alert-plazo-icon" style="color: #d97706;"></i>
            <strong style="color: #b45309;">Pago en proceso de acreditación en Mercado Pago:</strong>
          </div>
          <p class="alert-plazo-texto" style="color: #78350f;">
            Mercado Pago está procesando tu pago. En cuanto se confirme la acreditación, tus moldes quedarán habilitados automáticamente y recibirás los enlaces de descarga en tu correo <strong>${escaparHTML(pedido.cliente.email)}</strong>.
          </p>
        </div>`;
      infoPlazoWa = "Aboné con Mercado Pago y el pago se encuentra en proceso de acreditación.";
    }
  }

  const itemsLista = pedido.items.map(i => `${i.nombre} x${i.cantidad}`).join(", ");
  const tieneComprobante = Boolean(pedido.comprobanteUrl);
  const infoOp = pedido.numeroOperacion
    ? (esUsd ? `• ID Transacción PayPal: ${pedido.numeroOperacion}\n` : (esMercadoPago ? `• N° Operación MP: ${pedido.numeroOperacion}\n` : `• N° de Operación: ${pedido.numeroOperacion}\n`))
    : "";
  const infoComp = tieneComprobante
    ? `• Comprobante: Adjunto en la tienda web ✓\n`
    : `• Comprobante: Se adjunta en este mensaje\n`;

  const telefonoWa = normalizarNumeroWhatsApp(datosBancarios.whatsapp || DATOS_BANCARIOS_POR_DEFECTO.whatsapp);

  const mensajeWhatsApp = encodeURIComponent(
    `¡Hola Cosé con Giu! Acabo de registrar mi compra por ${metodoTexto} para el pedido ${pedido.codigo}.\n` +
    `• Nombre: ${pedido.cliente.nombre}\n` +
    `• Correo: ${pedido.cliente.email}\n` +
    `• Moldes: ${itemsLista}\n` +
    `• Monto: ${totalFormateado}\n` +
    `• Medio de Pago: ${metodoTexto}\n` +
    infoOp +
    infoComp +
    `\n${infoPlazoWa}`
  );

  contenedorBody.innerHTML = `
    <div class="order-success-hero">
      <div class="order-success-icon"><i data-lucide="check-check" style="width: 3.2rem; height: 3.2rem; color: #16a34a;"></i></div>
      <h3 style="color: var(--primary-dark); margin-bottom: 0.35rem;">¡Muchas gracias, ${escaparHTML(pedido.cliente.nombre)}!</h3>
      <p style="color: var(--text-muted); font-size: 0.92rem;">
        ${pedido.estado === 'completada' ? 'Tu pago ha sido confirmado y tus moldes ya están disponibles.' : 'Tu pedido ha sido registrado con éxito bajo estado <strong>Pendiente de revisión o acreditación</strong>.'}
      </p>
      <div class="order-success-code-pill">
        Código de Pedido: <strong>${escaparHTML(pedido.codigo)}</strong>
      </div>
    </div>

    ${plazoHeroHtml}

    <!-- AVISO DE ENTREGA 100% POR CORREO ELECTRÓNICO -->
    <div class="alert-box alert-entrega-email">
      <div class="alert-entrega-email-header">
        <i data-lucide="mail-check" class="alert-entrega-email-icon"></i>
        <strong>📩 Entrega 100% por correo electrónico:</strong>
      </div>
      <p class="alert-entrega-email-text">
        Si abonaste con Mercado Pago, el enlace de descarga ya fue enviado a tu email (revisá también la carpeta de Spam o Promociones). Si abonaste por transferencia, lo recibirás en ese mismo correo una vez verificado el pago (dentro de las 24 a 48 hs hábiles). <strong>No se realizan envíos por WhatsApp ni Instagram.</strong>
      </p>
    </div>

    <div class="order-success-details">
      <div class="order-success-row">
        <span>Total abonado:</span>
        <strong style="color: ${esUsd ? '#003087' : (esTransferencia ? '#15803d' : 'var(--primary)')}; font-size: 1.05rem;">${totalFormateado}</strong>
      </div>
      <div class="order-success-row">
        <span>Medio de Pago:</span>
        ${metodoBadgeHtml}
      </div>
      <div class="order-success-row">
        <span>Correo registrado:</span>
        <strong>${escaparHTML(pedido.cliente.email)}</strong>
      </div>
      ${pedido.numeroOperacion ? `
      <div class="order-success-row">
        <span>${esUsd ? 'ID Transacción PayPal:' : (esMercadoPago ? 'N° Operación MP:' : 'N° de Operación:')}</span>
        <strong style="font-family: monospace; color: var(--primary-dark);">${escaparHTML(pedido.numeroOperacion)}</strong>
      </div>` : ''}
      <div class="order-success-row">
        <span>Comprobante:</span>
        <span>${tieneComprobante ? '✓ Adjuntado en la orden' : 'Pendiente de envío por WhatsApp'}</span>
      </div>
      <div class="order-success-row">
        <span>Estado del pedido:</span>
        <span class="badge-estado ${pedido.estado === 'completada' ? 'completada' : 'pendiente'}"><i data-lucide="${pedido.estado === 'completada' ? 'check' : 'clock'}" class="badge-icon"></i> ${pedido.estado === 'completada' ? 'Completada' : 'Pendiente'}</span>
      </div>
      <div class="order-success-row">
        <span>Entrega:</span>
        <span>${plazoEntregaFila}</span>
      </div>
    </div>

    ${pedido.estado === 'completada' ? `
      <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: var(--radius); padding: 1rem 1.15rem; text-align: center; margin-bottom: 0.9rem;">
        <h4 style="color: #15803d; margin-bottom: 0.35rem; font-size: 1rem;">
          <i data-lucide="download-cloud" class="ui-icon"></i> Tus archivos ya están habilitados
        </h4>
        <p style="font-size: 0.85rem; color: #166534; margin-bottom: 0.75rem;">
          Podés descargar tus moldes en PDF y especificaciones directamente desde la tienda ahora mismo:
        </p>
        <button type="button" class="btn btn-primary btn-block" data-codigo="${escaparHTML(pedido.codigo || '')}" data-email="${escaparHTML((pedido.cliente && pedido.cliente.email) || '')}" onclick="abrirModalMisDescargasConPedido(this.dataset.codigo, this.dataset.email)">
          <i data-lucide="download" class="ui-icon"></i> Descargar mis moldes ahora
        </button>
      </div>
    ` : `
      <div class="whatsapp-action-box">
        <h4 style="color: #166534; margin-bottom: 0.35rem; font-size: 1rem;"><i data-lucide="message-circle" class="ui-icon"></i> Envíanos un aviso por WhatsApp</h4>
        <p style="font-size: 0.85rem; color: #14532d; margin-bottom: 0.85rem;">
          ${tieneComprobante ? 'Ya adjuntaste el comprobante, pero puedes notificarnos por WhatsApp para agilizar la entrega:' : 'Haz clic para avisarnos y adjuntar la captura de tu pago:'}
        </p>
        <a href="https://api.whatsapp.com/send?phone=${telefonoWa}&text=${mensajeWhatsApp}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp" title="Avisar por WhatsApp">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" style="vertical-align: -0.2em; margin-right: 0.35rem; display: inline-block;">
            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
          </svg>
          Notificar Pago por WhatsApp
        </a>
      </div>

      <div style="background: var(--bg-page); border: 1px solid var(--border); border-radius: var(--radius); padding: 0.85rem 1rem; text-align: left;">
        <h5 style="color: var(--primary-dark); font-size: 0.88rem; margin-bottom: 0.2rem;"><i data-lucide="file-text" class="ui-icon"></i> Muestra de Costura preliminar:</h5>
        <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.5rem;">
          Puedes descargar una guía de prueba de impresión en PDF mientras verificamos tu pago.
        </p>
        <button type="button" class="btn-sample-download" onclick="descargarMuestraPDF()">
          <i data-lucide="download" class="ui-icon"></i> Descargar Guía de Costura de Muestra
        </button>
      </div>
    `}
  `;

  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  actualizarIconosLucide();
}

function cerrarModalConfirmacion() {
  const modal = document.getElementById("modal-confirmacion-pedido");
  if (modal) {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
  }
}

/**
 * Genera y descarga un archivo PDF de muestra válido en Vanilla JS
 */
function descargarMuestraPDF() {
  const contenidoPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 280 >> stream
BT
/F1 20 Tf
50 720 Td
(COSE CON GIU - MUESTRA DE COSTURA) Tj
/F1 12 Tf
0 -40 Td
(Felicitaciones por tu compra en Cose con Giu.) Tj
0 -20 Td
(Esta es una muestra de calibracion de impresion para molderia en PDF.) Tj
0 -20 Td
(Asegurate de imprimir en escala 100% sin ajuste automatico.) Tj
0 -25 Td
(Tus moldes finales completos estan listos para descargar.) Tj
ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000010 00000 n 
0000000060 00000 n 
0000000118 00000 n 
0000000250 00000 n 
0000000582 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
654
%%EOF`;

  try {
    const blob = new Blob([contenidoPdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "Guia_Muestra_Costura_Cose_con_Giu.pdf";
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
    mostrarToast("Descargando guía de muestra en PDF...");
  } catch (error) {
    mostrarToast("No se pudo generar la descarga en este navegador.");
  }
}

/**
 * Genera un PDF válido con el nombre del molde para pruebas o moldes demo
 */
function generarPdfMuestraBase64(nombreMolde = "Molde Cosé con Giu") {
  const nombreLimpio = (nombreMolde || "Molde Cosé con Giu").replace(/[^a-zA-Z0-9 _-]/g, "");
  const streamTexto = `BT\n/F1 18 Tf\n50 720 Td\n(COSE CON GIU - MOLDE DIGITAL) Tj\n/F1 12 Tf\n0 -35 Td\n(Molde: ${nombreLimpio}) Tj\n0 -22 Td\n(Molde digital preparado para imprimir en hojas A4 y escala 100%.) Tj\n0 -22 Td\n(Verifica el recuadro de calibracion de 5x5 cm antes de cortar la tela.) Tj\n0 -25 Td\n(Disfruta mucho de tu proyecto de costura!) Tj\nET`;
  const streamLen = streamTexto.length;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${streamLen} >> stream
${streamTexto}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000010 00000 n 
0000000060 00000 n 
0000000118 00000 n 
0000000250 00000 n 
0000000582 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
654
%%EOF`;

  try {
    const blob = new Blob([pdf], { type: "application/pdf" });
    return URL.createObjectURL(blob);
  } catch (e) {
    return "data:application/pdf;base64," + btoa(pdf);
  }
}

/**
 * Disparador universal de descarga de archivos de moldes
 */
function descargarArchivoMolde(url, nombre = "Molde_Digital") {
  if (!url || url === "#") {
    mostrarToast("El archivo de este molde aún se encuentra en preparación.");
    return;
  }
  mostrarToast("Iniciando descarga de tu molde...");
  try {
    const a = document.createElement("a");
    a.href = url;
    const extension = (url.toLowerCase().includes(".zip") || (nombre && nombre.toLowerCase().endsWith(".zip"))) ? ".zip" : ".pdf";
    const nombreLimpio = (nombre || "Molde_Costura").replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_pdf$/i, "");
    a.download = `${nombreLimpio}${extension}`;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (document.body.contains(a)) document.body.removeChild(a);
    }, 200);
  } catch (err) {
    console.error("Error al descargar archivo:", err);
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
window.descargarArchivoMolde = descargarArchivoMolde;

/**
 * Descarga segura referenciada por índice para evitar problemas de comillas en HTML
 * Permite seleccionar entre archivo de 'molde' o 'specs' (especificaciones)
 */
window.descargarItemConsultado = function (index, tipo = 'molde') {
  const item = (window.ultimasDescargasConsultadas || [])[index];
  if (!item) {
    mostrarToast("No se pudo localizar el archivo seleccionado.");
    return;
  }
  const url = tipo === 'specs' ? (item.linkSpecs || item.archivo_specs_url) : item.linkDescarga;
  const sufijo = tipo === 'specs' ? 'Especificaciones' : 'Molde';
  descargarArchivoMolde(url, `${item.nombre} - ${sufijo}`);
};

/**
 * ====================================================================
 * 4. PANEL DE ADMINISTRACIÓN (MOLDES, PRECIOS, PROMOCIONES)
 * ====================================================================
 */
let imagenesAdminSeleccionadas = [];

async function manejarSeleccionImagenesMultiples(input) {
  if (!input || !input.files || input.files.length === 0) return;
  mostrarToast(`Procesando ${input.files.length} ${input.files.length === 1 ? 'imagen' : 'imágenes'}...`);

  for (let i = 0; i < input.files.length; i++) {
    const file = input.files[i];
    try {
      const opt = await optimizarImagen(file, 1200, 0.82);
      imagenesAdminSeleccionadas.push({
        file: opt.file,
        dataUrl: opt.dataUrl,
        urlStorage: null
      });
    } catch (e) {
      console.warn("Error optimizando imagen:", e);
    }
  }

  try { input.value = null; } catch (e) { }
  renderizarPreviewImagenesAdmin();
}

function quitarImagenPreview(index) {
  if (index >= 0 && index < imagenesAdminSeleccionadas.length) {
    imagenesAdminSeleccionadas.splice(index, 1);
    renderizarPreviewImagenesAdmin();
  }
}

function renderizarPreviewImagenesAdmin() {
  const grid = document.getElementById("producto-imagenes-preview-grid");
  if (!grid) return;

  if (imagenesAdminSeleccionadas.length === 0) {
    grid.style.display = "none";
    grid.innerHTML = "";
    return;
  }

  grid.style.display = "grid";
  grid.innerHTML = imagenesAdminSeleccionadas.map((item, idx) => {
    const srcFoto = item.dataUrl || item.urlStorage || "";
    const srcSegura = esUrlSegura(srcFoto) ? escaparHTML(srcFoto) : "";
    return `
    <div class="admin-image-preview-item">
      ${srcSegura ? `<img src="${srcSegura}" alt="Foto ${idx + 1}">` : ""}
      ${idx === 0 ? '<span class="admin-image-cover-badge">Portada</span>' : ''}
      <button type="button" class="admin-image-preview-remove" onclick="quitarImagenPreview(${idx})" title="Eliminar foto">×</button>
    </div>
  `;
  }).join("");
}

function toggleCampoPromo() {
  const selectPromo = document.getElementById("producto-promo");
  const grupoPrecioPromo = document.getElementById("grupo-precio-promo");
  const inputPrecioPromo = document.getElementById("producto-precio-promo");
  const inputPrecioPromoUsd = document.getElementById("producto-precio-promo-usd");
  const inputPrecioNormal = document.getElementById("producto-precio");

  if (!selectPromo) return;

  if (selectPromo.value === "10") {
    if (grupoPrecioPromo) grupoPrecioPromo.style.display = "grid";
    if (inputPrecioPromo) {
      inputPrecioPromo.required = true;
      const precioNormal = parseFloat(inputPrecioNormal?.value || 0);
      if (precioNormal > 0) {
        inputPrecioPromo.value = Math.round(precioNormal * 0.90);
      }
    }
  } else if (selectPromo.value === "si") {
    if (grupoPrecioPromo) grupoPrecioPromo.style.display = "grid";
    if (inputPrecioPromo) inputPrecioPromo.required = true;
  } else {
    if (grupoPrecioPromo) grupoPrecioPromo.style.display = "none";
    if (inputPrecioPromo) {
      inputPrecioPromo.required = false;
      inputPrecioPromo.value = "";
    }
    if (inputPrecioPromoUsd) {
      inputPrecioPromoUsd.value = "";
    }
  }
}

/**
 * Conmuta la visibilidad de los precios cuando un molde es marcado como gratuito (Freebie)
 */
function alternarCamposMoldeGratuito(esGratuito) {
  const bloquePrecios = document.getElementById("bloque-precios-molde");
  const bloquePromo = document.getElementById("bloque-promo-molde");
  const grupoPrecioPromo = document.getElementById("grupo-precio-promo");
  const inPrecio = document.getElementById("producto-precio");

  if (esGratuito) {
    if (bloquePrecios) bloquePrecios.style.display = "none";
    if (bloquePromo) bloquePromo.style.display = "none";
    if (grupoPrecioPromo) grupoPrecioPromo.style.display = "none";
    if (inPrecio) {
      inPrecio.required = false;
      inPrecio.value = "0";
    }
  } else {
    if (bloquePrecios) bloquePrecios.style.display = "grid";
    if (bloquePromo) bloquePromo.style.display = "block";
    if (inPrecio) {
      inPrecio.required = true;
      if (inPrecio.value === "0") inPrecio.value = "";
    }
    toggleCampoPromo();
  }
}

async function guardarProducto(evento) {
  evento.preventDefault();
  const idInput = document.getElementById("producto-id").value;
  const nombre = document.getElementById("producto-nombre").value.trim();
  const descripcion = document.getElementById("producto-descripcion").value.trim();
  const categoria = document.getElementById("producto-categoria") ? document.getElementById("producto-categoria").value : "Otros";
  const icono = document.getElementById("producto-icono") ? document.getElementById("producto-icono").value : "file-text";
  const dificultad = normalizarDificultad(document.getElementById("producto-dificultad") ? document.getElementById("producto-dificultad").value : "");
  const checkGratuito = document.getElementById("producto-es-gratuito");
  const esGratuito = checkGratuito ? checkGratuito.checked : false;

  const precioRaw = parseFloat(document.getElementById("producto-precio").value);
  const precio = esGratuito ? 0 : (isNaN(precioRaw) ? 0 : Math.round(precioRaw));
  const precioUsd = esGratuito ? 0 : parseFloat(document.getElementById("producto-precio-usd")?.value || 0);
  const promoVal = document.getElementById("producto-promo")?.value;
  const esPromo = !esGratuito && (promoVal === "si" || promoVal === "10");
  let precioPromo = 0;
  if (esPromo) {
    if (promoVal === "10") {
      precioPromo = Math.round(precio * 0.90);
    } else {
      precioPromo = Math.round(parseFloat(document.getElementById("producto-precio-promo")?.value || 0));
    }
  }
  const precioPromoUsd = esPromo ? parseFloat(document.getElementById("producto-precio-promo-usd")?.value || 0) : 0;

  const archivoMoldeInput = document.getElementById("producto-archivo-file");
  const archivoMoldeFile = archivoMoldeInput && archivoMoldeInput.files && archivoMoldeInput.files[0] ? archivoMoldeInput.files[0] : null;

  const archivoSpecsInput = document.getElementById("producto-specs-file");
  const archivoSpecsFile = archivoSpecsInput && archivoSpecsInput.files && archivoSpecsInput.files[0] ? archivoSpecsInput.files[0] : null;

  const linkArchivos = document.getElementById("producto-link-archivos") ? document.getElementById("producto-link-archivos").value.trim() : "";
  const linkVideo = document.getElementById("producto-link-video") ? document.getElementById("producto-link-video").value.trim() : "";

  if (!nombre) {
    mostrarToast("Por favor ingresa el nombre del molde.");
    return;
  }

  if (!esGratuito && (isNaN(precio) || precio < 0)) {
    mostrarToast("Por favor ingresa un precio en ARS válido.");
    return;
  }

  // 1. Subir y optimizar imágenes seleccionadas
  let urlsImagenesFinales = [];
  if (imagenesAdminSeleccionadas.length > 0) {
    for (let i = 0; i < imagenesAdminSeleccionadas.length; i++) {
      const item = imagenesAdminSeleccionadas[i];
      if (item.urlStorage && !item.file) {
        urlsImagenesFinales.push(item.urlStorage);
      } else if (item.file) {
        let urlSubida = null;
        if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado() && typeof supabaseSubirImagenMolde === "function") {
          mostrarToast(`Subiendo foto ${i + 1} de ${imagenesAdminSeleccionadas.length} a Supabase...`);
          urlSubida = await supabaseSubirImagenMolde(item.file);
        }
        if (urlSubida) {
          item.urlStorage = urlSubida;
          urlsImagenesFinales.push(urlSubida);
        } else {
          urlsImagenesFinales.push(item.dataUrl);
        }
      } else if (item.dataUrl) {
        urlsImagenesFinales.push(item.dataUrl);
      }
    }
  }

  // 2. Subir archivo PDF 1: Molde
  let nuevoArchivoUrl = null;
  if (archivoMoldeFile) {
    if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado() && typeof supabaseSubirArchivoMolde === "function") {
      mostrarToast("Subiendo molde PDF a la nube...");
      nuevoArchivoUrl = await supabaseSubirArchivoMolde(archivoMoldeFile, nombre);
      if (!nuevoArchivoUrl) {
        // Si Supabase rechazó el archivo (ej: tamaño excedido), informar sin guardar base64
        mostrarToast("⚠️ No se pudo subir el molde PDF. Verificá el tamaño máximo permitido en Supabase Storage (bucket moldes-archivos).");
        // Guardar solo el nombre de archivo como referencia, nunca el contenido binario
        nuevoArchivoUrl = null;
      }
    } else {
      // Sin Supabase: solo guardamos el nombre del archivo como referencia (no el contenido)
      mostrarToast("⚠️ Supabase no está conectado. El molde PDF no se pudo almacenar.");
      nuevoArchivoUrl = null;
    }
  }

  // 3. Subir archivo PDF 2: Especificaciones y Materiales
  let nuevoSpecsUrl = null;
  if (archivoSpecsFile) {
    if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado() && typeof supabaseSubirArchivoSpecs === "function") {
      mostrarToast("Subiendo especificaciones PDF a la nube...");
      nuevoSpecsUrl = await supabaseSubirArchivoSpecs(archivoSpecsFile, nombre);
      if (!nuevoSpecsUrl) {
        mostrarToast("⚠️ No se pudo subir el PDF de especificaciones. Verificá el tamaño en Supabase Storage.");
        nuevoSpecsUrl = null;
      }
    } else {
      nuevoSpecsUrl = null;
    }
  }

  // Función interna para persistir producto una vez resueltos los archivos y fotos
  async function aplicarGuardado() {
    let productoGuardado = null;
    const esNuevo = !idInput;

    if (idInput) {
      // MODO EDITAR PRODUCTO EXISTENTE
      const productoId = parseInt(idInput, 10);
      const index = productos.findIndex(p => p.id === productoId);
      if (index !== -1) {
        productos[index].nombre = nombre;
        productos[index].descripcion = descripcion;
        productos[index].categoria = categoria;
        productos[index].icono = icono;
        productos[index].dificultad = dificultad;
        productos[index].precio = precio;
        productos[index].precioUsd = isNaN(precioUsd) ? 0 : precioUsd;
        productos[index].enPromo = esPromo;
        productos[index].precioPromo = precioPromo;
        productos[index].precioPromoUsd = isNaN(precioPromoUsd) ? 0 : precioPromoUsd;
        productos[index].esGratuito = esGratuito;
        productos[index].linkArchivos = linkArchivos;
        productos[index].linkVideo = linkVideo;
        if (nuevoArchivoUrl) productos[index].archivoUrl = nuevoArchivoUrl;
        if (nuevoSpecsUrl) productos[index].archivoSpecsUrl = nuevoSpecsUrl;
        if (urlsImagenesFinales.length > 0) {
          productos[index].imagenes = urlsImagenesFinales;
          productos[index].imagen = urlsImagenesFinales[0];
        } else if (imagenesAdminSeleccionadas.length === 0) {
          productos[index].imagenes = [];
          productos[index].imagen = null;
        }
        productoGuardado = productos[index];
        mostrarToast("Molde actualizado con éxito.");
      }
    } else {
      // MODO AGREGAR NUEVO PRODUCTO
      const nuevoId = productos.length > 0 ? Math.max(...productos.map(p => p.id)) + 1 : 1;
      productoGuardado = {
        id: nuevoId,
        nombre: nombre,
        descripcion: descripcion,
        categoria: categoria,
        icono: icono,
        dificultad: dificultad,
        precio: precio,
        precioUsd: isNaN(precioUsd) ? 0 : precioUsd,
        enPromo: esPromo,
        precioPromo: precioPromo,
        precioPromoUsd: isNaN(precioPromoUsd) ? 0 : precioPromoUsd,
        esGratuito: esGratuito,
        archivoUrl: nuevoArchivoUrl || null,
        archivoSpecsUrl: nuevoSpecsUrl || null,
        linkArchivos: linkArchivos,
        linkVideo: linkVideo,
        imagen: urlsImagenesFinales[0] || null,
        imagenes: urlsImagenesFinales
      };
      productos.push(productoGuardado);
      mostrarToast("Nuevo molde guardado en el catálogo.");
    }

    guardarProductosEnStorage();

    // Sincronización en la nube con Supabase si está activo
    if (productoGuardado && typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado()) {
      try {
        await supabaseGuardarProducto(productoGuardado, esNuevo);
        guardarProductosEnStorage();
      } catch (err) {
        console.warn("[Supabase] No se pudo guardar molde en la nube:", err);
      }
    }

    resetearFormulario();
    restablecerFiltrosCatalogo({ renderizar: false });
    renderAdmin();
    renderCatalogo();
    if (typeof renderCatalogoAdmin === "function") renderCatalogoAdmin();
  }

  await aplicarGuardado();
}

function editarProducto(id) {
  const producto = productos.find(p => p.id === id);
  if (!producto) return;

  // Llenamos el formulario con los datos a editar
  document.getElementById("producto-id").value = producto.id;
  document.getElementById("producto-nombre").value = producto.nombre;
  document.getElementById("producto-descripcion").value = producto.descripcion;
  document.getElementById("producto-precio").value = producto.precio;
  if (document.getElementById("producto-precio-usd")) {
    document.getElementById("producto-precio-usd").value = producto.precioUsd || "";
  }

  if (document.getElementById("producto-categoria")) {
    renderCategoriasSelect();
    document.getElementById("producto-categoria").value = producto.categoria || categorias[0] || "Vestidos";
  }

  if (document.getElementById("producto-icono")) {
    document.getElementById("producto-icono").value = producto.icono || "scissors";
  }

  if (document.getElementById("producto-dificultad")) {
    renderSelectsDificultad();
    document.getElementById("producto-dificultad").value = normalizarDificultad(producto.dificultad);
  }

  if (document.getElementById("producto-link-archivos")) {
    document.getElementById("producto-link-archivos").value = producto.linkArchivos || "";
  }

  if (document.getElementById("producto-link-video")) {
    document.getElementById("producto-link-video").value = producto.linkVideo || "";
  }

  const checkGratis = document.getElementById("producto-es-gratuito");
  if (checkGratis) {
    checkGratis.checked = Boolean(producto.esGratuito || producto.precio === 0);
    alternarCamposMoldeGratuito(checkGratis.checked);
  }

  const infoArchivo = document.getElementById("producto-archivo-info");
  if (infoArchivo) {
    if (producto.archivoUrl) {
      infoArchivo.innerHTML = `<i data-lucide="check-circle" class="ui-icon-xs"></i> <span>🔒 Molde PDF cargado:</span> <code>${escaparHTML(producto.archivoUrl)}</code>`;
      infoArchivo.style.display = "flex";
    } else {
      infoArchivo.style.display = "none";
      infoArchivo.textContent = "";
    }
  }

  const infoSpecs = document.getElementById("producto-specs-info");
  if (infoSpecs) {
    if (producto.archivoSpecsUrl) {
      infoSpecs.innerHTML = `<i data-lucide="check-circle" class="ui-icon-xs"></i> <span>📋 Especificaciones cargadas:</span> <code>${escaparHTML(producto.archivoSpecsUrl)}</code>`;
      infoSpecs.style.display = "flex";
    } else {
      infoSpecs.style.display = "none";
      infoSpecs.textContent = "";
    }
  }

  actualizarIconosLucide();

  const selectPromo = document.getElementById("producto-promo");
  if (selectPromo) {
    if (producto.enPromo) {
      const diezPorciento = Math.round((producto.precio || 0) * 0.90);
      if (producto.precioPromo && Math.abs(producto.precioPromo - diezPorciento) < 0.05) {
        selectPromo.value = "10";
      } else {
        selectPromo.value = "si";
      }
    } else {
      selectPromo.value = "no";
    }
    toggleCampoPromo();
  }

  if (producto.enPromo) {
    if (document.getElementById("producto-precio-promo")) {
      document.getElementById("producto-precio-promo").value = producto.precioPromo || "";
    }
    if (document.getElementById("producto-precio-promo-usd")) {
      document.getElementById("producto-precio-promo-usd").value = producto.precioPromoUsd || "";
    }
  }

  document.getElementById("admin-form-titulo").textContent = "Editar Molde Existente";
  document.getElementById("btn-guardar-producto").textContent = "Actualizar Molde";
  document.getElementById("btn-cancelar-edicion").style.display = "inline-flex";

  // Resaltar visualmente la tarjeta que se está editando en la lista
  document.querySelectorAll(".admin-inventory-item").forEach(el => el.classList.remove("editing"));
  const itemEl = document.getElementById(`admin-prod-item-${producto.id}`);
  if (itemEl) itemEl.classList.add("editing");

  // Asegurar que la pestaña de Catálogo esté visible antes de hacer scroll al formulario
  cambiarTabAdmin("catalogo", { scroll: false });

  // Hacer scroll suave hacia el formulario respetando el margen del encabezado fijo
  const formCard = document.querySelector(".admin-form-card");
  if (formCard) {
    formCard.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    document.getElementById("admin-form-titulo").scrollIntoView({ behavior: "smooth" });
  }

  // Cargar imágenes seleccionadas para admin
  if (Array.isArray(producto.imagenes) && producto.imagenes.length > 0) {
    imagenesAdminSeleccionadas = producto.imagenes.map(url => ({ dataUrl: url, urlStorage: url }));
  } else if (producto.imagen) {
    imagenesAdminSeleccionadas = [{ dataUrl: producto.imagen, urlStorage: producto.imagen }];
  } else {
    imagenesAdminSeleccionadas = [];
  }
  renderizarPreviewImagenesAdmin();
}

async function eliminarProducto(id) {
  const producto = productos.find(p => p.id === id);
  if (!producto) return;

  const confirmacion = await mostrarConfirmacion({
    titulo: "Eliminar molde del catálogo",
    subtitulo: producto.nombre,
    mensaje: `¿Estás seguro de que deseas eliminar "${producto.nombre}" del catálogo?\nEsta acción quitará el molde de la tienda.`,
    textoConfirmar: "Eliminar molde",
    variante: "danger",
    icono: "trash-2"
  });
  if (!confirmacion) return;

  // Sincronización en la nube si Supabase está activo
  if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado()) {
    try {
      await supabaseEliminarProducto(id);
    } catch (err) {
      console.warn("[Supabase] Error al eliminar molde en la nube:", err);
    }
  }

  productos = productos.filter(p => p.id !== id);
  guardarProductosEnStorage();

  // Si también estaba en el carrito, lo quitamos
  carrito = carrito.filter(item => item.id !== id);
  guardarCarritoEnStorage();
  actualizarContadorCarrito();

  renderCategoriasChips();
  renderAdmin();
  renderCatalogo();
  mostrarToast("Molde eliminado correctamente.");
}

function resetearFormulario() {
  document.getElementById("form-producto").reset();
  document.getElementById("producto-id").value = "";
  if (document.getElementById("producto-precio-usd")) document.getElementById("producto-precio-usd").value = "";
  if (document.getElementById("producto-precio-promo-usd")) document.getElementById("producto-precio-promo-usd").value = "";
  document.getElementById("admin-form-titulo").textContent = "Agregar Nuevo Molde";
  document.getElementById("btn-guardar-producto").textContent = "Guardar Molde";
  document.getElementById("btn-cancelar-edicion").style.display = "none";
  document.querySelectorAll(".admin-inventory-item").forEach(el => el.classList.remove("editing"));
  if (document.getElementById("producto-categoria")) {
    document.getElementById("producto-categoria").value = categorias[0] || "Vestidos";
  }
  if (document.getElementById("producto-icono")) {
    document.getElementById("producto-icono").value = "scissors";
  }
  if (document.getElementById("producto-dificultad")) {
    document.getElementById("producto-dificultad").value = "";
  }
  const checkGratis = document.getElementById("producto-es-gratuito");
  if (checkGratis) {
    checkGratis.checked = false;
    alternarCamposMoldeGratuito(false);
  }
  const fileMolde = document.getElementById("producto-archivo-file");
  if (fileMolde) {
    try { fileMolde.value = null; } catch (e) { /* ignore */ }
  }
  const infoArchivo = document.getElementById("producto-archivo-info");
  if (infoArchivo) {
    infoArchivo.style.display = "none";
    infoArchivo.textContent = "";
  }
  const fileSpecs = document.getElementById("producto-specs-file");
  if (fileSpecs) {
    try { fileSpecs.value = null; } catch (e) { /* ignore */ }
  }
  const infoSpecs = document.getElementById("producto-specs-info");
  if (infoSpecs) {
    infoSpecs.style.display = "none";
    infoSpecs.textContent = "";
  }
  toggleCampoPromo();

  // Limpiar imágenes seleccionadas y previsualización
  imagenesAdminSeleccionadas = [];
  renderizarPreviewImagenesAdmin();

  const fileInput = document.getElementById("producto-imagen");
  if (fileInput) {
    try { fileInput.value = null; } catch (e) { /* ignore */ }
  }
  const previewWrap = document.getElementById("producto-preview-wrap");
  const previewImg = document.getElementById("producto-preview");
  if (previewWrap) previewWrap.style.display = "none";
  if (previewImg) previewImg.src = "";
}

function inicializarTabAdmin() {
  try {
    const guardada = sessionStorage.getItem(STORAGE_ADMIN_TAB);
    if (guardada && TABS_ADMIN_VALIDOS.includes(guardada)) {
      tabAdminActual = guardada;
    }
  } catch (e) {
    tabAdminActual = "ventas";
  }
  aplicarTabAdminUI(tabAdminActual);
}

function aplicarTabAdminUI(tab) {
  const tabFinal = TABS_ADMIN_VALIDOS.includes(tab) ? tab : "ventas";
  tabAdminActual = tabFinal;

  for (const t of TABS_ADMIN_VALIDOS) {
    const btn = document.getElementById(`tab-btn-${t}`);
    const panel = document.getElementById(`admin-panel-${t}`);
    const activo = t === tabFinal;
    if (btn) {
      btn.classList.toggle("active", activo);
      btn.setAttribute("aria-selected", activo ? "true" : "false");
    }
    if (panel) {
      panel.style.display = activo ? "block" : "none";
      panel.classList.toggle("active", activo);
    }
  }

  const searchCard = document.getElementById("admin-search-card");
  const searchInput = document.getElementById("admin-busqueda");
  if (searchCard) {
    searchCard.style.display = tabFinal === "banco" ? "none" : "block";
  }
  if (searchInput) {
    searchInput.placeholder = tabFinal === "catalogo"
      ? "Buscar molde por nombre, categoría o nivel..."
      : "Buscar pedido, comprador, email o molde...";
  }
}

function cambiarTabAdmin(tab, opciones = {}) {
  const { scroll = false } = opciones;
  const tabFinal = TABS_ADMIN_VALIDOS.includes(tab) ? tab : "ventas";
  try {
    sessionStorage.setItem(STORAGE_ADMIN_TAB, tabFinal);
  } catch (e) {
    // ignorar si sessionStorage está restringido
  }

  aplicarTabAdminUI(tabFinal);
  actualizarIconosLucide();

  if (scroll) {
    const target = document.getElementById(`admin-panel-${tabFinal}`);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function actualizarBadgesTabsAdmin() {
  const metricas = calcularMetricasAdmin();
  const badgePend = document.getElementById("admin-tab-badge-pendientes");
  if (badgePend) {
    if (metricas.pendientes > 0) {
      badgePend.textContent = metricas.pendientes;
      badgePend.style.display = "inline-flex";
    } else {
      badgePend.style.display = "none";
    }
  }

  const badgeCat = document.getElementById("admin-tab-badge-catalogo");
  if (badgeCat) {
    badgeCat.textContent = productos.length;
  }

  const quickChips = document.getElementById("admin-orders-quick-chips");
  if (quickChips) {
    const opcionesEstado = [
      { id: "todos", label: "Todos", count: metricas.totalPedidos, extra: "" },
      { id: "pendiente", label: "Pendientes", count: metricas.pendientes, extra: metricas.pendientes > 0 ? "pendientes-alerta" : "" },
      { id: "completada", label: "Completadas", count: metricas.completados, extra: "" },
      { id: "cancelada", label: "Canceladas", count: metricas.cancelados, extra: "" }
    ];
    quickChips.innerHTML = opcionesEstado.map(op => `
      <button type="button" class="order-status-chip ${op.extra} ${filtrosAdmin.estado === op.id ? "active" : ""}" onclick="seleccionarFiltroEstadoAdmin('${op.id}')">
        <span>${op.label}</span>
        <span>(${op.count})</span>
      </button>
    `).join("");
  }
}

function renderAdmin() {
  const contenedorFallback = tabAdminActual === "catalogo"
    ? "tabla-admin-productos"
    : (tabAdminActual === "ventas" ? "lista-admin-pedidos" : null);
  return ejecutarConErrorBoundary("Panel de Administración", renderAdminInterno, contenedorFallback, renderAdmin);
}

function renderAdminInterno() {
  aplicarTabAdminUI(tabAdminActual);
  renderMetricasAdmin();
  renderPedidosAdmin();
  renderCatalogoAdmin();
  actualizarDatosBancariosUI();
  actualizarCategoriasUI();
}

/**
 * Renderiza los paneles de métricas (Producto Más Vendido, Total Pedidos e Ingresos)
 */
function renderMetricasAdmin() {
  const metricas = calcularMetricasAdmin();

  const elTopNombre = document.getElementById("admin-top-producto-nombre");
  const elTopDetalle = document.getElementById("admin-top-producto-detalle");
  const elTotalPedidos = document.getElementById("admin-total-pedidos");
  const elPedidosDetalle = document.getElementById("admin-pedidos-detalle");
  const elTotalRecaudado = document.getElementById("admin-total-recaudado");

  if (metricas.topProducto) {
    if (elTopNombre) elTopNombre.textContent = metricas.topProducto.nombre;
    if (elTopDetalle) {
      elTopDetalle.textContent = `${metricas.topProducto.unidades} ${metricas.topProducto.unidades === 1 ? 'unidad entregada' : 'unidades entregadas'} ($${formatearPrecio(metricas.topProducto.total)})`;
    }
  } else {
    if (elTopNombre) elTopNombre.textContent = "Aún sin ventas entregadas";
    if (elTopDetalle) elTopDetalle.textContent = "Las compras confirmadas se reflejarán aquí";
  }

  if (elTotalPedidos) elTotalPedidos.textContent = metricas.totalPedidos;
  if (elPedidosDetalle) {
    elPedidosDetalle.textContent = `${metricas.completados} completados · ${metricas.pendientes} pendientes · ${metricas.cancelados} cancelados`;
  }

  if (elTotalRecaudado) {
    if (metricas.totalUsd > 0) {
      elTotalRecaudado.innerHTML = `
        <span>$${formatearPrecio(metricas.totalArs)} <small style="font-size: 0.8rem; color: var(--text-muted);">ARS</small></span>
        <span style="display: block; font-size: 0.95rem; color: #003087; margin-top: 0.15rem; font-weight: 700;">+ USD $${metricas.totalUsd.toFixed(2)}</span>
      `;
    } else {
      elTotalRecaudado.textContent = `$${formatearPrecio(metricas.totalArs)}`;
    }
  }
}

/**
 * Búsqueda y Filtros en Panel Admin
 */
let debounceTimerBusquedaAdmin = null;
function filtrarAdminPorBusqueda(query) {
  filtrosAdmin.busqueda = (query || "").trim().toLowerCase();
  filtrosAdmin.pagina = 1;
  const btnClear = document.getElementById("btn-clear-admin-search");
  if (btnClear) {
    btnClear.style.display = filtrosAdmin.busqueda ? "flex" : "none";
  }
  clearTimeout(debounceTimerBusquedaAdmin);
  debounceTimerBusquedaAdmin = setTimeout(() => {
    renderPedidosAdmin();
    renderCatalogoAdmin();
  }, 150);
}

function limpiarBusquedaAdmin() {
  clearTimeout(debounceTimerBusquedaAdmin);
  const input = document.getElementById("admin-busqueda");
  if (input) input.value = "";
  filtrosAdmin.busqueda = "";
  filtrosAdmin.pagina = 1;
  const btnClear = document.getElementById("btn-clear-admin-search");
  if (btnClear) btnClear.style.display = "none";
  renderPedidosAdmin();
  renderCatalogoAdmin();
  if (input) input.focus();
}

function seleccionarFiltroEstadoAdmin(nuevoEstado) {
  const estadosValidos = ["todos", "pendiente", "completada", "cancelada"];
  const estadoFinal = estadosValidos.includes(nuevoEstado) ? nuevoEstado : "todos";
  filtrosAdmin.estado = estadoFinal;
  filtrosAdmin.pagina = 1;

  const selectEstado = document.getElementById("filtro-pedidos-estado");
  if (selectEstado) selectEstado.value = estadoFinal;

  renderPedidosAdmin();
}

function filtrarPedidosAdmin() {
  const filtroEstado = document.getElementById("filtro-pedidos-estado");
  const filtroFechaRapida = document.getElementById("filtro-pedidos-fecha-rapida");
  const filtroFechaInput = document.getElementById("filtro-pedidos-fecha-input");

  filtrosAdmin.estado = filtroEstado ? filtroEstado.value : "todos";
  filtrosAdmin.fechaRapida = filtroFechaRapida ? filtroFechaRapida.value : "todas";
  filtrosAdmin.fechaEspecifica = filtroFechaInput ? filtroFechaInput.value : "";
  filtrosAdmin.pagina = 1;

  renderPedidosAdmin();
}

function cambiarPaginaPedidosAdmin(nuevaPagina) {
  const num = parseInt(nuevaPagina, 10);
  if (isNaN(num) || num < 1) return;
  filtrosAdmin.pagina = num;
  renderPedidosAdmin();

  const ordersCard = document.querySelector(".admin-orders-card");
  if (ordersCard) {
    ordersCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function construirNumerosPagina(actual, totalPaginas) {
  if (totalPaginas <= 7) {
    return Array.from({ length: totalPaginas }, (_, idx) => idx + 1);
  }
  const paginas = [1];
  if (actual > 3) paginas.push("...");
  const inicio = Math.max(2, actual - 1);
  const fin = Math.min(totalPaginas - 1, actual + 1);
  for (let p = inicio; p <= fin; p++) paginas.push(p);
  if (actual < totalPaginas - 2) paginas.push("...");
  paginas.push(totalPaginas);
  return paginas;
}

function renderPaginacionPedidosAdmin(totalResultados, totalPaginas, inicioIdx, finIdx) {
  const bar = document.getElementById("admin-pedidos-paginacion");
  if (!bar) return;

  if (totalResultados === 0 || totalPaginas <= 1) {
    bar.innerHTML = "";
    bar.style.display = "none";
    return;
  }

  const paginaActual = filtrosAdmin.pagina;
  const items = construirNumerosPagina(paginaActual, totalPaginas);
  const botonesPaginas = items.map(item => {
    if (item === "...") {
      return `<span class="admin-page-ellipsis" aria-hidden="true">…</span>`;
    }
    return `
      <button type="button" class="admin-page-btn ${item === paginaActual ? "active" : ""}"
        onclick="cambiarPaginaPedidosAdmin(${item})"
        ${item === paginaActual ? 'aria-current="page"' : ""}>
        ${item}
      </button>
    `;
  }).join("");

  bar.style.display = "flex";
  bar.innerHTML = `
    <span class="admin-pagination-info">
      Mostrando ${inicioIdx + 1}–${finIdx} de ${totalResultados} ventas
    </span>
    <div class="admin-pagination-controls" aria-label="Paginación de ventas">
      <button type="button" class="admin-page-btn" onclick="cambiarPaginaPedidosAdmin(${paginaActual - 1})"
        ${paginaActual <= 1 ? "disabled" : ""} aria-label="Página anterior">
        ← Anterior
      </button>
      ${botonesPaginas}
      <button type="button" class="admin-page-btn" onclick="cambiarPaginaPedidosAdmin(${paginaActual + 1})"
        ${paginaActual >= totalPaginas ? "disabled" : ""} aria-label="Página siguiente">
        Siguiente →
      </button>
    </div>
  `;
}

function toggleDetallePedido(pedidoId) {
  if (pedidosExpandidos.has(pedidoId)) {
    pedidosExpandidos.delete(pedidoId);
  } else {
    pedidosExpandidos.add(pedidoId);
  }
  renderPedidosAdmin();
}

/**
 * Renderiza el listado de ventas en tarjetas expandibles paginadas con color según estado
 */
function renderPedidosAdmin() {
  const contenedor = document.getElementById("lista-admin-pedidos");
  const contador = document.getElementById("total-pedidos-count");
  if (!contenedor) return;

  actualizarBadgesTabsAdmin();

  const hoy = new Date();
  const hoyStr = obtenerFechaLocalTexto(hoy);

  let pedidosFiltrados = pedidos.filter(pedido => {
    // 1. Filtro por estado
    if (filtrosAdmin.estado !== "todos" && pedido.estado !== filtrosAdmin.estado) {
      return false;
    }

    // 2. Filtro por texto (comprador, email, teléfono, código o nombre de molde)
    if (filtrosAdmin.busqueda) {
      const q = filtrosAdmin.busqueda;
      const codMatch = (pedido.codigo || "").toLowerCase().includes(q);
      const nombreMatch = (pedido.cliente.nombre || "").toLowerCase().includes(q);
      const emailMatch = (pedido.cliente.email || "").toLowerCase().includes(q);
      const telMatch = (pedido.cliente.telefono || "").toLowerCase().includes(q);
      const itemsMatch = pedido.items.some(i => (i.nombre || "").toLowerCase().includes(q));

      if (!codMatch && !nombreMatch && !emailMatch && !telMatch && !itemsMatch) {
        return false;
      }
    }

    const fechaTexto = String(pedido.fecha || "");

    // 3. Filtro por fecha específica (input date: YYYY-MM-DD -> DD/MM/YYYY)
    if (filtrosAdmin.fechaEspecifica) {
      const partes = filtrosAdmin.fechaEspecifica.split("-");
      if (partes.length === 3) {
        const fechaTarget = `${partes[2]}/${partes[1]}/${partes[0]}`;
        if (!fechaTexto.startsWith(fechaTarget)) {
          return false;
        }
      }
    } else if (filtrosAdmin.fechaRapida && filtrosAdmin.fechaRapida !== "todas") {
      // 4. Filtro por fecha rápida (hoy, semana, mes) conforme a la skill local-dates
      const fechaCorta = fechaTexto.split(",")[0].trim();
      const partesFecha = fechaCorta.split("/").map(Number);

      if (partesFecha.length === 3 && !partesFecha.some(isNaN)) {
        // Construcción segura en hora local sin desvío UTC
        const fechaOrden = new Date(partesFecha[2], partesFecha[1] - 1, partesFecha[0]);
        const hoyInicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());

        if (filtrosAdmin.fechaRapida === "hoy") {
          if (fechaCorta !== hoyStr) return false;
        } else if (filtrosAdmin.fechaRapida === "semana") {
          // Usamos setDate() para restar 7 días sin depender de milisegundos ni fallar en cambio de hora
          const limiteSemana = new Date(hoyInicio.getFullYear(), hoyInicio.getMonth(), hoyInicio.getDate());
          limiteSemana.setDate(limiteSemana.getDate() - 7);
          if (fechaOrden < limiteSemana || fechaOrden > hoyInicio) {
            return false;
          }
        } else if (filtrosAdmin.fechaRapida === "mes") {
          if (fechaOrden.getMonth() !== hoy.getMonth() || fechaOrden.getFullYear() !== hoy.getFullYear()) {
            return false;
          }
        }
      } else {
        return false;
      }
    }

    return true;
  });

  if (contador) contador.textContent = pedidosFiltrados.length;

  const totalResultados = pedidosFiltrados.length;
  const totalPaginas = Math.max(1, Math.ceil(totalResultados / PEDIDOS_POR_PAGINA_ADMIN));
  if (filtrosAdmin.pagina > totalPaginas) filtrosAdmin.pagina = totalPaginas;
  if (filtrosAdmin.pagina < 1) filtrosAdmin.pagina = 1;

  if (totalResultados === 0) {
    contenedor.innerHTML = `
      <div style="text-align: center; padding: 2.5rem 1rem; background: var(--bg-card); border-radius: 10px; border: 1px dashed var(--border);">
        <div style="margin-bottom: 0.4rem;"><i data-lucide="inbox" style="width: 2.5rem; height: 2.5rem; color: var(--text-muted);"></i></div>
        <h4>No se encontraron ventas</h4>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 0.25rem;">Prueba ajustando los filtros de fecha, estado o búsqueda.</p>
      </div>
    `;
    renderPaginacionPedidosAdmin(0, 1, 0, 0);
    actualizarIconosLucide();
    return;
  }

  const inicioIdx = (filtrosAdmin.pagina - 1) * PEDIDOS_POR_PAGINA_ADMIN;
  const finIdx = Math.min(inicioIdx + PEDIDOS_POR_PAGINA_ADMIN, totalResultados);
  const pedidosPagina = pedidosFiltrados.slice(inicioIdx, finIdx);

  contenedor.innerHTML = pedidosPagina.map(pedido => {
    const estaExpandido = pedidosExpandidos.has(pedido.id);

    const estadoPill = {
      pendiente: '<span class="badge-estado pendiente"><i data-lucide="clock" class="badge-icon"></i> Pendiente</span>',
      completada: '<span class="badge-estado completada"><i data-lucide="check-circle-2" class="badge-icon"></i> Completada</span>',
      cancelada: '<span class="badge-estado cancelada"><i data-lucide="x-circle" class="badge-icon"></i> Cancelada</span>'
    }[pedido.estado] || `<span class="badge-estado">${escaparHTML(pedido.estado)}</span>`;

    // Botones de acción según el estado actual del pedido
    let accionesHtml = "";
    if (pedido.estado === "pendiente") {
      accionesHtml = `
        <button type="button" class="btn-action btn-action-complete" onclick="aprobarTransferenciaYEnviarArchivos(${pedido.id})" title="Confirmar transferencia bancaria, habilitar descargas y enviar correo automático">
          <i data-lucide="check-circle-2" class="ui-icon"></i> ✓ Aprobar y Enviar Moldes
        </button>
        <button type="button" class="btn-action btn-action-cancel" onclick="cambiarEstadoPedido(${pedido.id}, 'cancelada')" title="Cancelar pedido por falta de transferencia">
          <i data-lucide="x-circle" class="ui-icon"></i> Cancelar
        </button>
      `;
    } else if (pedido.estado === "completada") {
      const yaEnviado = Boolean(pedido.archivosEnviados);
      const botonEnvio = yaEnviado
        ? `
          <button type="button" class="btn-action btn-action-send-files sent" disabled title="Archivos y video enviados el ${escaparHTML(pedido.fechaEnvioArchivos || '')}">
            <i data-lucide="check-check" class="ui-icon"></i> Archivos enviados ✓
          </button>
          <button type="button" class="btn-action btn-action-resend" onclick="reenviarArchivosPedido(${pedido.id})" title="Volver a abrir el correo por si el cliente no lo recibió">
            <i data-lucide="rotate-ccw" class="ui-icon"></i> Reenviar
          </button>
        `
        : `
          <button type="button" class="btn-action btn-action-send-files" onclick="enviarArchivosPedido(${pedido.id})" title="Abrir correo con enlaces de Google Drive y Video Tutorial para el comprador">
            <i data-lucide="send" class="ui-icon"></i> Enviar archivos y video
          </button>
        `;

      accionesHtml = `
        ${botonEnvio}
        <button type="button" class="btn-action btn-action-pending" onclick="cambiarEstadoPedido(${pedido.id}, 'pendiente')" title="Volver a estado pendiente de revisión">
          <i data-lucide="clock" class="ui-icon"></i> Volver a Pendiente
        </button>
        <button type="button" class="btn-action btn-action-cancel" onclick="cambiarEstadoPedido(${pedido.id}, 'cancelada')" title="Cancelar compra">
          <i data-lucide="x-circle" class="ui-icon"></i> Cancelar
        </button>
      `;
    } else if (pedido.estado === "cancelada") {
      accionesHtml = `
        <button type="button" class="btn-action btn-action-pending" onclick="cambiarEstadoPedido(${pedido.id}, 'pendiente')" title="Reactivar pedido a pendiente">
          <i data-lucide="rotate-ccw" class="ui-icon"></i> Reactivar
        </button>
        <button type="button" class="btn-action btn-action-cancel" onclick="eliminarPedido(${pedido.id})" title="Eliminar registro definitivamente">
          <i data-lucide="trash-2" class="ui-icon"></i> Borrar
        </button>
      `;
    }

    const totalUnidades = pedido.items.reduce((acc, item) => acc + (item.cantidad || 1), 0);

    const esPaypal = pedido.metodoPago === "paypal" || pedido.moneda === "USD";
    const esMp = pedido.metodoPago === "mercadopago";
    const esTransferencia = pedido.metodoPago === "transferencia";
    const totalDisplay = esPaypal ? `USD $${Number(pedido.total).toFixed(2)}` : `$${formatearPrecio(pedido.total)}`;

    let metodoBadge = "";
    if (esPaypal) {
      metodoBadge = '<span class="badge-metodo-pago paypal" title="Pago mediante PayPal"><i data-lucide="globe" class="badge-icon"></i> PayPal (USD)</span>';
    } else if (esMp) {
      metodoBadge = '<span class="badge-metodo-pago mercadopago" title="Pago mediante Mercado Pago"><i data-lucide="credit-card" class="badge-icon"></i> Mercado Pago</span>';
    } else {
      metodoBadge = '<span class="badge-metodo-pago transferencia" style="background:#f0fdf4;color:#15803d;border:1px solid #86efac;" title="Pago por Transferencia Bancaria (10% OFF)"><i data-lucide="landmark" class="badge-icon"></i> Transferencia (10% OFF)</span>';
    }

    return `
      <div class="order-expandable-card ${pedido.estado}" id="order-card-${pedido.id}">
        <!-- Cabecera de la tarjeta: siempre visible y clicable -->
        <div class="order-card-header" onclick="toggleDetallePedido(${Number(pedido.id) || 0})" title="Haz clic para desplegar u ocultar detalles">
          <div class="order-card-meta">
            <span class="order-code-badge">${escaparHTML(pedido.codigo || ('#' + String(pedido.id).slice(-4)))}</span>
            ${metodoBadge}
            <span class="order-card-buyer">${escaparHTML(pedido.cliente.nombre)}</span>
            <span class="order-card-date"><i data-lucide="calendar" class="ui-icon"></i> ${escaparHTML(pedido.fecha)}</span>
            ${pedido.numeroOperacion ? `<span class="badge-op-num" title="${esPaypal ? 'ID Transacción PayPal' : (esMp ? 'N° Operación Mercado Pago' : 'N° de Operación Bancaria')}">${esPaypal ? 'ID' : (esMp ? 'MP' : 'Op')}: ${escaparHTML(pedido.numeroOperacion)}</span>` : ''}
            ${pedido.comprobanteUrl ? `<span class="badge-comprobante-pill" title="Comprobante de pago adjuntado"><i data-lucide="file-check" class="badge-icon"></i> Comprobante</span>` : ''}
          </div>

          <div class="order-card-amount-box">
            <span class="order-card-total" style="color: ${esPaypal ? '#003087' : 'inherit'};">${totalDisplay}</span>
            ${estadoPill}
            <button type="button" class="order-toggle-btn" onclick="event.stopPropagation(); toggleDetallePedido(${pedido.id});">
              ${estaExpandido ? 'Ocultar ▲' : 'Ver detalle ▼'}
            </button>
          </div>
        </div>

        <!-- Cuerpo desplegable de la tarjeta -->
        <div class="order-card-body ${estaExpandido ? 'open' : ''}">
          <div class="order-detail-grid">
            <div class="order-detail-block">
              <h5><i data-lucide="user" class="ui-icon"></i> Datos del Comprador</h5>
              <div class="order-detail-content">
                <strong>${escaparHTML(pedido.cliente.nombre)}</strong><br>
                <i data-lucide="mail" class="ui-icon"></i> <a href="mailto:${escaparHTML(pedido.cliente.email)}" style="color: var(--primary); text-decoration: none;">${escaparHTML(pedido.cliente.email)}</a><br>
                <i data-lucide="phone" class="ui-icon"></i> ${pedido.cliente.telefono && pedido.cliente.telefono !== "No especificado" ? escaparHTML(pedido.cliente.telefono) : '<span style="color: var(--text-muted);">Sin WhatsApp</span>'}
              </div>
            </div>

            <div class="order-detail-block order-detail-block-items">
              <h5><i data-lucide="package" class="ui-icon"></i> Moldes Comprados (${totalUnidades} ${totalUnidades === 1 ? 'unidad' : 'unidades'})</h5>
              <div class="order-detail-content">
                ${pedido.items.map(item => `
                  <div style="padding: 0.35rem 0; border-bottom: 1px dashed rgba(0,0,0,0.05); display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem;">
                    <span style="flex: 1; min-width: 0; word-break: break-word;">• <strong>${escaparHTML(item.nombre)}</strong> (x${item.cantidad})</span>
                    <strong style="white-space: nowrap; margin-left: 0.5rem; flex-shrink: 0; color: ${esPaypal ? '#003087' : 'inherit'};">
                      ${esPaypal ? `USD $${(item.precio * item.cantidad).toFixed(2)}` : `$${formatearPrecio(item.precio * item.cantidad)}`}
                    </strong>
                  </div>
                `).join("")}

                ${pedido.archivosEnviados ? `
                  <div style="margin-top: 0.65rem; padding: 0.45rem 0.65rem; background: #ecfdf5; border-radius: 6px; font-size: 0.82rem; color: #065f46; display: flex; align-items: center; gap: 0.35rem; border: 1px solid #a7f3d0;">
                    <i data-lucide="check-check" class="ui-icon"></i> Archivos y video enviados por correo el <strong>${escaparHTML(pedido.fechaEnvioArchivos || 'fecha registrada')}</strong>
                  </div>
                ` : (pedido.estado === 'completada' ? `
                  <div style="margin-top: 0.65rem; padding: 0.45rem 0.65rem; background: #fefce8; border-radius: 6px; font-size: 0.82rem; color: #854d0e; display: flex; align-items: center; gap: 0.35rem; border: 1px solid #fef08a;">
                    <i data-lucide="alert-circle" class="ui-icon"></i> Pago confirmado. Haz clic en <strong>"Enviar archivos y video"</strong> para enviar los accesos por correo.
                  </div>
                ` : '')}
              </div>
            </div>

            <div class="order-detail-block order-detail-block-transfer">
              <h5><i data-lucide="${esPaypal ? 'globe' : (esMp ? 'credit-card' : 'receipt')}" class="ui-icon"></i> ${esPaypal ? 'Detalle de Pago PayPal' : (esMp ? 'Mercado Pago' : 'Transferencia Bancaria')}</h5>
              <div class="order-detail-content">
                <div style="margin-bottom: 0.35rem;">
                  <span style="color: var(--text-muted); font-size: 0.82rem;">${esPaypal ? 'ID Transacción PayPal:' : (esMp ? 'N° Operación MP:' : 'N° de Operación:')}</span><br>
                  ${pedido.numeroOperacion ? `<strong style="font-family: monospace; color: var(--primary-dark); font-size: 0.95rem;">${escaparHTML(pedido.numeroOperacion)}</strong>` : '<span style="color: var(--text-muted); font-size: 0.85rem;">No informado</span>'}
                </div>
                ${esTransferencia ? `
                  <div style="margin-top: 0.35rem; font-size: 0.76rem; color: #b45309; background: #fffbeb; padding: 0.3rem 0.5rem; border-radius: 4px; border: 1px solid #fde68a; display: flex; align-items: center; gap: 0.3rem;">
                    <i data-lucide="clock" class="ui-icon" style="width: 12px; height: 12px;"></i> Demora de hasta 48 hs hábiles
                  </div>
                ` : (esMp ? `
                  <div style="margin-top: 0.35rem; font-size: 0.76rem; color: #0284c7; background: #f0f9ff; padding: 0.3rem 0.5rem; border-radius: 4px; border: 1px solid #bae6fd; display: flex; align-items: center; gap: 0.3rem;">
                    <i data-lucide="zap" class="ui-icon" style="width: 12px; height: 12px;"></i> Acreditación inmediata
                  </div>
                ` : '')}
                <div style="margin-top: 0.6rem;">
                  ${pedido.comprobanteUrl ? `
                    <button type="button" class="btn-action btn-action-view-receipt" onclick="verComprobantePorId(${pedido.id})" title="Ver comprobante adjunto">
                      <i data-lucide="file-text" class="ui-icon"></i> Ver Comprobante
                    </button>
                  ` : `
                    <span style="font-size: 0.82rem; color: var(--text-muted); display: inline-flex; align-items: center; gap: 0.25rem;">
                      <i data-lucide="info" class="ui-icon" style="width: 14px; height: 14px;"></i> Sin comprobante
                    </span>
                  `}
                </div>
              </div>
            </div>
          </div>

          <div class="order-card-footer">
            <span style="font-size: 0.85rem; color: var(--text-muted);">
              Total de la orden: <strong style="color: ${esPaypal ? '#003087' : 'var(--text-main)'}; font-size: 1.05rem;">${totalDisplay}</strong>
            </span>
            <div class="actions-cell">
              ${accionesHtml}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");

  renderPaginacionPedidosAdmin(totalResultados, totalPaginas, inicioIdx, finIdx);
  actualizarIconosLucide();
}

/**
 * Busca un pedido por ID y abre el visor de comprobante de manera segura
 */
function verComprobantePorId(pedidoId) {
  const p = pedidos.find(item => item.id === pedidoId);
  if (!p || !p.comprobanteUrl) {
    mostrarToast("No hay comprobante disponible para este pedido.");
    return;
  }
  const esPaypal = p.metodoPago === "paypal" || p.moneda === "USD";
  const totalDisplay = esPaypal ? `USD $${Number(p.total).toFixed(2)}` : `$${formatearPrecio(p.total)}`;
  verComprobanteModal(p.comprobanteUrl, p.codigo || `#${p.id}`, p.numeroOperacion || '', p.cliente?.nombre || 'Cliente', totalDisplay);
}

/**
 * Despliega el modal visor con la imagen o documento del comprobante bancario
 */
async function verComprobanteModal(url, codigo, numOperacion, clienteNombre, total) {
  const modal = document.getElementById("modal-visor-comprobante");
  const contenedorBody = document.getElementById("visor-comprobante-body");
  const btnEnlace = document.getElementById("visor-comprobante-enlace");
  const titulo = document.getElementById("visor-comprobante-titulo");

  if (!modal || !contenedorBody) return;

  if (titulo) {
    titulo.innerHTML = `<i data-lucide="receipt" class="ui-icon"></i> Comprobante de Pedido ${escaparHTML(codigo)}`;
  }

  // Si el comprobante está alojado en el bucket privado de Supabase, generamos una URL firmada con tiempo limitado
  let urlSegura = url;
  if (typeof supabaseObtenerUrlComprobante === "function") {
    try {
      urlSegura = (await supabaseObtenerUrlComprobante(url)) || url;
    } catch (e) {
      console.warn("[Visor Comprobante] Fallback a URL original:", e);
    }
  }

  if (urlSegura && !esUrlSegura(urlSegura)) {
    mostrarToast("El formato del comprobante no es válido o seguro.");
    return;
  }

  const esPdf = (urlSegura || "").toLowerCase().includes(".pdf") || (urlSegura || "").startsWith("data:application/pdf");

  let visorHtml = "";
  if (esPdf) {
    visorHtml = `
      <div class="visor-pdf-container">
        <i data-lucide="file-text" style="width: 3.5rem; height: 3.5rem; color: var(--primary); margin-bottom: 0.5rem;"></i>
        <h4 style="margin-bottom: 0.25rem; color: var(--primary-dark);">Comprobante en Formato PDF</h4>
        <p style="color: var(--text-muted); font-size: 0.88rem; margin-bottom: 1.25rem;">
          El comprador adjuntó su comprobante bancario en formato PDF.
        </p>
        <a href="${escaparHTML(urlSegura)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" download="comprobante_${escaparHTML(codigo)}.pdf">
          <i data-lucide="download" class="ui-icon"></i> Descargar o Abrir PDF
        </a>
      </div>
    `;
  } else {
    visorHtml = `
      <div class="visor-imagen-container">
        <img src="${escaparHTML(urlSegura)}" alt="Comprobante de transferencia ${escaparHTML(codigo)}" class="visor-imagen-preview">
      </div>
    `;
  }

  const totalTexto = String(total || "");
  const totalSeguroHtml = (totalTexto.startsWith("$") || totalTexto.toUpperCase().startsWith("USD"))
    ? escaparHTML(totalTexto)
    : `$${escaparHTML(totalTexto)}`;

  contenedorBody.innerHTML = `
    <div class="visor-meta-bar">
      <div><strong>Comprador:</strong> ${escaparHTML(clienteNombre || '')}</div>
      <div><strong>Total:</strong> ${totalSeguroHtml}</div>
      <div><strong>N° Operación:</strong> ${numOperacion ? `<span style="font-family: monospace; font-weight: 700; color: var(--primary-dark);">${escaparHTML(numOperacion)}</span>` : '<span style="color: var(--text-muted);">No especificado</span>'}</div>
    </div>
    ${visorHtml}
  `;

  if (btnEnlace) {
    if (urlSegura && !urlSegura.toLowerCase().startsWith("data:application/pdf")) {
      btnEnlace.href = urlSegura;
      btnEnlace.style.display = "inline-flex";
    } else {
      btnEnlace.style.display = "none";
    }
  }

  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  actualizarIconosLucide();
}

/**
 * Cierra el modal visor de comprobantes
 */
function cerrarModalComprobante() {
  const modal = document.getElementById("modal-visor-comprobante");
  if (modal) {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
  }
}

/**
 * ====================================================================
 * 5. ENTREGA DIGITAL: GENERACIÓN Y ENVÍO DE ARCHIVOS Y VIDEO POR EMAIL
 * ====================================================================
 */

/**
 * Genera el asunto, cuerpo y las URLs de envío de correo (Gmail Web Compose y mailto)
 * para la entrega de los moldes y videos de un pedido confirmado.
 */
function generarEnlaceCorreoEntrega(pedido) {
  const clienteNombre = (pedido.cliente && pedido.cliente.nombre) ? pedido.cliente.nombre.trim() : "Comprador";
  const clienteEmail = (pedido.cliente && pedido.cliente.email) ? pedido.cliente.email.trim() : "";
  const codigo = pedido.codigo || ('#' + pedido.id.toString().slice(-4));

  // Generamos la lista de enlaces por cada molde comprado
  const lineasMoldes = pedido.items.map((item, idx) => {
    const prodEnCatalogo = productos.find(p => p.id === item.id) || {};
    const linkVideo = (item.linkVideo || prodEnCatalogo.linkVideo || ENLACE_VIDEO_GENERAL).trim();

    return `${idx + 1}. ${item.nombre} (x${item.cantidad || 1})\n` +
      `   • Descarga directa en la tienda con tu código ${codigo}\n` +
      `   • Video Tutorial paso a paso (YouTube): ${linkVideo}`;
  }).join("\n\n");

  const asunto = `Entrega de Moldes Digitales y Video Tutorial - Pedido ${codigo} | Cosé con Giu`;
  const cuerpo =
    `¡Hola, ${clienteNombre}!

¡Muchísimas gracias por tu compra en Cosé con Giu!
Hemos verificado tu pago con éxito. A continuación encontrarás los enlaces de acceso inmediato a tus moldes en PDF listos para imprimir y sus correspondientes videos tutoriales paso a paso:

${lineasMoldes}

💡 Recomendaciones de costura e impresión:
- Al imprimir los moldes, selecciona "Tamaño real" o "Escala 100%" en los ajustes de tu impresora y verifica el cuadrado de calibración de 5x5 cm.
- Puedes ver el video tutorial todas las veces que lo desees para guiarte en el corte de telas, armado y confección de la prenda.

Si tienes alguna duda o precisas asistencia, puedes responder directamente a este correo o escribirnos a nuestro WhatsApp.

¡Que disfrutes muchísimo tu proyecto de costura!
Con cariño,
Giu - Cosé con Giu`;

  const urlGmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(clienteEmail)}&su=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
  const urlMailto = `mailto:${encodeURIComponent(clienteEmail)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;

  return { urlGmail, urlMailto, asunto, cuerpo };
}

/**
 * Helper compartido para despachar/reenviar los archivos y video de un pedido desde el Admin.
 * Prioriza el envío automático por correo (con URLs firmadas de 7 días); si el servidor SMTP no está activo, abre Gmail Compose.
 */
async function despacharEntregaPedidoAdmin(pedidoId, esReenvio = false) {
  const pedido = pedidos.find(p => p.id === pedidoId || p.codigo === pedidoId);
  if (!pedido) return;

  if (!pedido.cliente || !pedido.cliente.email) {
    mostrarToast("Este pedido no tiene un correo electrónico registrado.");
    return;
  }

  mostrarToast(esReenvio ? `Reenviando moldes a ${pedido.cliente.email}...` : `Enviando moldes a ${pedido.cliente.email}...`);

  // Hidratar rutas faltantes desde el catálogo oficial antes de enviar
  if (Array.isArray(pedido.items)) {
    pedido.items = pedido.items.map(it => {
      const prodRef = productos.find(p => p.id === it.id || p.nombre === it.nombre) || {};
      return {
        ...it,
        archivoUrl: it.archivoUrl || it.archivo_url || prodRef.archivoUrl || null,
        archivoSpecsUrl: it.archivoSpecsUrl || it.archivo_specs_url || prodRef.archivoSpecsUrl || null,
        linkArchivos: it.linkArchivos || prodRef.linkArchivos || prodRef.archivoUrl || "",
        linkVideo: it.linkVideo || prodRef.linkVideo || ""
      };
    });
  }

  const enviadoAuto = await enviarCorreoConfirmacion(pedido);

  if (enviadoAuto) {
    pedido.archivosEnviados = true;
    pedido.fechaEnvioArchivos = obtenerFechaLocalHoraTexto(new Date());
    guardarPedidosEnStorage();

    if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado()) {
      try {
        await supabaseActualizarEstadoPedido(pedido.id, pedido.estado, true, pedido.fechaEnvioArchivos);
      } catch (e) {
        console.warn("[Supabase] Error al actualizar estado de envío:", e);
      }
    }

    renderPedidosAdmin();
    mostrarToast(`✓ ¡Moldes enviados por correo a ${pedido.cliente.email}!`);
    return;
  }

  // Fallback a Gmail Web Compose si el endpoint SMTP está en simulación o falló
  const { urlGmail, urlMailto } = generarEnlaceCorreoEntrega(pedido);
  const ventana = window.open(urlGmail, "_blank", "noopener,noreferrer");
  if (!ventana || ventana.closed || typeof ventana.closed === "undefined") {
    window.location.href = urlMailto;
  }

  pedido.archivosEnviados = true;
  pedido.fechaEnvioArchivos = obtenerFechaLocalHoraTexto(new Date());
  guardarPedidosEnStorage();
  if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado()) {
    try {
      await supabaseActualizarEstadoPedido(pedido.id, pedido.estado, true, pedido.fechaEnvioArchivos);
    } catch (e) {}
  }
  renderPedidosAdmin();
  mostrarToast(`Correo preparado en tu cliente para ${pedido.cliente.nombre}.`);
}

function enviarArchivosPedido(pedidoId) {
  return despacharEntregaPedidoAdmin(pedidoId, false);
}

function reenviarArchivosPedido(pedidoId) {
  return despacharEntregaPedidoAdmin(pedidoId, true);
}

/**
 * Permite cambiar el estado de un pedido (completada, cancelada, pendiente)
 */
async function cambiarEstadoPedido(pedidoId, nuevoEstado) {
  const pedido = pedidos.find(p => p.id === pedidoId);
  if (!pedido) return;

  pedido.estado = nuevoEstado;
  guardarPedidosEnStorage();

  // Sincronización en la nube si Supabase está activo
  if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado()) {
    try {
      await supabaseActualizarEstadoPedido(pedidoId, nuevoEstado);
    } catch (e) {
      console.warn("[Supabase] Error al sincronizar estado de pedido:", e);
    }
  }

  renderAdmin();
  renderCatalogo(); // El producto más vendido se recalcula dinámicamente

  const nombresEstado = {
    completada: "COMPLETADA (Molde entregado)",
    cancelada: "CANCELADA",
    pendiente: "PENDIENTE de transferencia"
  };

  mostrarToast(`Pedido ${pedido.codigo || ''}: marcado como ${nombresEstado[nuevoEstado] || nuevoEstado}.`);
}

/**
 * Elimina permanentemente un pedido cancelado
 */
async function eliminarPedido(pedidoId) {
  const pedido = pedidos.find(p => p.id === pedidoId);
  if (!pedido) return;

  const confirmar = await mostrarConfirmacion({
    titulo: "Eliminar registro de pedido",
    subtitulo: pedido.codigo || "",
    mensaje: `¿Deseas eliminar permanentemente el registro del pedido ${pedido.codigo || ''} de ${pedido.cliente.nombre}?`,
    textoConfirmar: "Eliminar pedido",
    variante: "danger",
    icono: "trash-2"
  });
  if (!confirmar) return;

  // Sincronización en la nube si Supabase está activo
  if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado()) {
    try {
      await supabaseEliminarPedido(pedidoId);
    } catch (e) {
      console.warn("[Supabase] Error al eliminar pedido en la nube:", e);
    }
  }

  pedidos = pedidos.filter(p => p.id !== pedidoId);
  pedidosExpandidos.delete(pedidoId);
  guardarPedidosEnStorage();
  renderAdmin();
  renderCatalogo();
  mostrarToast("Pedido eliminado del registro.");
}

/**
 * ====================================================================
 * CONTROLADORES DEL MODAL DE CONFIGURACIÓN DE SUPABASE (PRODUCCIÓN)
 * ====================================================================
 */
function abrirModalConfigSupabase() {
  const modal = document.getElementById("modal-config-supabase");
  if (!modal) return;

  const creds = typeof obtenerCredencialesSupabase === "function" ? obtenerCredencialesSupabase() : { url: "", anonKey: "" };
  const inputUrl = document.getElementById("input-supabase-url");
  const inputAnon = document.getElementById("input-supabase-anon");
  const feedback = document.getElementById("supabase-test-feedback");

  if (inputUrl) inputUrl.value = creds.url || "";
  if (inputAnon) inputAnon.value = creds.anonKey || "";
  if (feedback) feedback.style.display = "none";

  actualizarBadgeSupabaseUI();
  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  actualizarIconosLucide();
}

function cerrarModalConfigSupabase() {
  const modal = document.getElementById("modal-config-supabase");
  if (modal) {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
  }
}

async function probarConexionSupabaseModal() {
  const inputUrl = document.getElementById("input-supabase-url");
  const inputAnon = document.getElementById("input-supabase-anon");
  const feedback = document.getElementById("supabase-test-feedback");
  if (!feedback) return;

  const url = inputUrl ? inputUrl.value.trim() : "";
  const key = inputAnon ? inputAnon.value.trim() : "";

  if (!url || !key) {
    feedback.className = "supabase-feedback-box error";
    feedback.textContent = "Ingresa la URL y la Anon Key antes de probar.";
    feedback.style.display = "block";
    return;
  }

  // Guardamos temporalmente para probar
  supabaseGuardarConfiguracion(url, key);
  feedback.className = "supabase-feedback-box";
  feedback.textContent = "Probando conexión con Supabase...";
  feedback.style.display = "block";

  const res = await supabaseProbarConexion();
  if (res.ok) {
    feedback.className = "supabase-feedback-box success";
    feedback.innerHTML = `<strong>✓ Conexión exitosa:</strong> ${escaparHTML(res.mensaje)}`;
    actualizarBadgeSupabaseUI("online");
  } else {
    feedback.className = "supabase-feedback-box error";
    feedback.innerHTML = `<strong>✕ Error al conectar:</strong> ${escaparHTML(res.mensaje)}`;
    actualizarBadgeSupabaseUI("error");
  }
}

async function guardarConfigSupabaseDesdeModal() {
  const inputUrl = document.getElementById("input-supabase-url");
  const inputAnon = document.getElementById("input-supabase-anon");
  const feedback = document.getElementById("supabase-test-feedback");

  const url = inputUrl ? inputUrl.value.trim() : "";
  const key = inputAnon ? inputAnon.value.trim() : "";

  const res = supabaseGuardarConfiguracion(url, key);
  if (!res.ok) {
    if (feedback) {
      feedback.className = "supabase-feedback-box error";
      feedback.textContent = res.mensaje;
      feedback.style.display = "block";
    }
    return;
  }

  mostrarToast("Guardando credenciales y sincronizando datos...");
  await sincronizarConSupabaseSiAplica();
  cerrarModalConfigSupabase();
  mostrarToast("¡Base de datos conectada con éxito!");
}

async function restablecerModoLocalSupabase() {
  const confirmar = await mostrarConfirmacion({
    titulo: "Desconectar Supabase",
    mensaje: "¿Deseas desconectar Supabase y volver al modo local con localStorage?",
    textoConfirmar: "Desconectar",
    variante: "warning",
    icono: "database-zap"
  });
  if (!confirmar) return;

  supabaseBorrarConfiguracion();
  actualizarBadgeSupabaseUI("local");

  const inputUrl = document.getElementById("input-supabase-url");
  const inputAnon = document.getElementById("input-supabase-anon");
  const feedback = document.getElementById("supabase-test-feedback");

  if (inputUrl) inputUrl.value = "";
  if (inputAnon) inputAnon.value = "";
  if (feedback) feedback.style.display = "none";

  cerrarModalConfigSupabase();
  mostrarToast("Desconectado de Supabase. Modo local activo.");
}

/**
 * Renderiza la lista moderna de moldes registrados en el catálogo con enlaces directos
 */
function renderCatalogoAdmin() {
  const contenedor = document.getElementById("tabla-admin-productos");
  const contador = document.getElementById("total-productos-count");
  if (!contenedor) return;

  // Filtrado por búsqueda en admin si aplica
  let moldesFiltrados = productos;
  if (filtrosAdmin.busqueda) {
    const q = filtrosAdmin.busqueda;
    moldesFiltrados = productos.filter(p => {
      const nombreMatch = (p.nombre || "").toLowerCase().includes(q);
      const descMatch = (p.descripcion || "").toLowerCase().includes(q);
      const catMatch = (p.categoria || "").toLowerCase().includes(q);
      const metaDif = obtenerMetaDificultad(p.dificultad);
      const difMatch = metaDif ? metaDif.etiqueta.toLowerCase().includes(q) : false;
      return nombreMatch || descMatch || catMatch || difMatch;
    });
  }

  if (contador) contador.textContent = moldesFiltrados.length;

  if (moldesFiltrados.length === 0) {
    contenedor.innerHTML = `
      <div style="text-align: center; padding: 2.5rem 1rem; color: var(--text-muted); background: var(--bg-page); border-radius: 12px; border: 1px dashed var(--border);">
        <i data-lucide="package-search" style="width: 2.2rem; height: 2.2rem; color: var(--primary); margin-bottom: 0.5rem; opacity: 0.7;"></i>
        <p style="margin: 0; font-size: 0.9rem;">No se encontraron moldes en el catálogo con ese término de búsqueda.</p>
      </div>
    `;
    actualizarIconosLucide();
    return;
  }

  const idEdicionActiva = Number(document.getElementById("producto-id")?.value) || null;

  contenedor.innerHTML = moldesFiltrados.map(producto => {
    const imgsAdmin = obtenerImagenesSegurasProducto(producto);
    const tieneFotos = imgsAdmin.length > 0;
    const fotoPrincipal = imgsAdmin[0] || "";
    const esGratis = Boolean(producto.esGratuito || producto.precio === 0);
    const precioFinal = (producto.enPromo && Number(producto.precioPromo) > 0)
      ? Number(producto.precioPromo)
      : Number(producto.precio);
    const tienePdf = Boolean(producto.archivoUrl || producto.linkArchivos);
    const tieneSpecs = Boolean(producto.archivoSpecsUrl);
    const tieneVideo = Boolean(producto.linkVideo);
    const estaEditando = idEdicionActiva === producto.id;

    return `
      <div class="admin-inventory-item ${estaEditando ? 'editing' : ''}" id="admin-prod-item-${producto.id}">
        <div class="admin-inventory-thumb-wrap" onclick="verDetalleProducto(${producto.id})" style="cursor: pointer;" title="Ver molde en la tienda">
          ${fotoPrincipal ? `
            <img src="${escaparHTML(fotoPrincipal)}" alt="${escaparHTML(producto.nombre)}" class="admin-inventory-thumb">
          ` : `
            <span class="admin-inventory-thumb-icon">${renderIconoMolde(producto.icono)}</span>
          `}
          ${tieneFotos && imgsAdmin.length > 1 ? `
            <span class="admin-inventory-photo-count" title="${imgsAdmin.length} fotos cargadas">
              <i data-lucide="camera" style="width: 10px; height: 10px;"></i>${imgsAdmin.length}
            </span>
          ` : ''}
        </div>

        <div class="admin-inventory-info">
          <div class="admin-inventory-top">
            <a href="#producto-${producto.id}" class="admin-inventory-name" onclick="verDetalleProducto(${producto.id}); return false;" title="Ver página del molde en la tienda">
              <strong>${escaparHTML(producto.nombre)}</strong> ↗
            </a>
            <span class="category-chip-mini">${escaparHTML(producto.categoria || 'Otros')}</span>
            ${renderBadgeDificultad(producto.dificultad, true)}
            ${esGratis ? `
              <span class="free-badge-mini"><i data-lucide="gift" class="ui-icon-xs"></i> GRATIS</span>
            ` : (producto.enPromo ? `
              <span class="promo-badge-mini"><i data-lucide="percent" class="ui-icon-xs"></i> 10% OFF</span>
            ` : '')}
          </div>

          <div class="admin-inventory-meta">
            ${esGratis ? `
              <span class="admin-inventory-price free">¡Molde Gratuito!</span>
            ` : `
              <span class="admin-inventory-price ${producto.enPromo ? 'promo' : ''}">
                $${formatearPrecio(precioFinal)} <small style="font-size:0.75rem; color:var(--text-muted); font-weight:normal;">ARS</small>
              </span>
              ${producto.enPromo ? `
                <del class="admin-inventory-price-old">$${formatearPrecio(producto.precio)}</del>
              ` : ''}
              ${Number(producto.precioUsd) > 0 ? `
                <span class="admin-inventory-usd">· USD $${Number(producto.enPromo && producto.precioPromoUsd > 0 ? producto.precioPromoUsd : producto.precioUsd).toFixed(2)}</span>
              ` : ''}
            `}
            <span class="admin-inventory-indicators">
              ${tienePdf ? `<span class="indicator-tag ready" title="Molde PDF listo"><i data-lucide="file-check" class="ui-icon-xs"></i> PDF</span>` : `<span class="indicator-tag missing" title="Sin PDF cargado"><i data-lucide="alert-circle" class="ui-icon-xs"></i> Sin PDF</span>`}
              ${tieneSpecs ? `<span class="indicator-tag ready" title="Guía de armado / specs lista"><i data-lucide="clipboard-list" class="ui-icon-xs"></i> Specs</span>` : ''}
              ${tieneVideo ? `<span class="indicator-tag video" title="Tutorial en YouTube vinculado"><i data-lucide="video" class="ui-icon-xs"></i> Video</span>` : ''}
            </span>
          </div>
        </div>

        <div class="admin-inventory-actions">
          <button type="button" class="btn btn-secondary btn-sm btn-admin-send-mold" onclick="abrirModalAdminEnviarMolde(${producto.id})" title="Enviar archivos de este molde a un comprador por correo">
            <i data-lucide="send" class="ui-icon"></i> <span class="action-btn-text">Enviar</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="editarProducto(${producto.id})" title="Editar este molde">
            <i data-lucide="edit-3" class="ui-icon"></i> <span class="action-btn-text">Editar</span>
          </button>
          <button type="button" class="btn btn-danger btn-sm" onclick="eliminarProducto(${producto.id})" title="Eliminar del catálogo">
            <i data-lucide="trash-2" class="ui-icon"></i> <span class="action-btn-text">Borrar</span>
          </button>
        </div>
      </div>
    `;
  }).join("");

  renderPaginacionPedidosAdmin(totalResultados, totalPaginas, inicioIdx, finIdx);
  actualizarIconosLucide();
}

/**
 * ====================================================================
 * UTILIDADES AUXILIARES
 * ====================================================================
 */
function formatearPrecio(numero) {
  const num = Math.round(Number(numero) || 0) || 0;
  return num.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
}

/**
 * Valida formato estándar de correo electrónico (admite cualquier proveedor válido)
 */
function esCorreoValido(email) {
  if (!email || typeof email !== "string") return false;
  const normalizado = email.trim().toLowerCase();
  if (normalizado.includes("..") || normalizado.startsWith(".") || normalizado.endsWith(".")) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(normalizado);
}

// Alias para compatibilidad interna
const esCorreoGmail = esCorreoValido;

function escaparHTML(texto) {
  if (texto === null || texto === undefined) return "";
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

let toastTimeout;
function inferirTipoToast(mensaje) {
  const txt = String(mensaje || "").toLowerCase();
  if (txt.includes("error") || txt.includes("no se pudo") || txt.includes("inválid") || txt.includes("expiró") || txt.includes("rechazad") || txt.includes("supera el límite") || txt.includes("no encontramos")) {
    return "error";
  }
  if (txt.includes("⚠️") || txt.includes("⏳") || txt.includes("atención") || txt.includes("simulación") || txt.includes("debe existir") || txt.includes("requerida") || txt.includes("faltan") || txt.includes("vacío") || txt.includes("seleccioná") || txt.includes("por favor")) {
    return "warning";
  }
  if (txt.includes("✓") || txt.includes("éxito") || txt.includes("aprobada") || txt.includes("listo") || txt.includes("conectada") || txt.includes("enviado") || txt.includes("copiado") || txt.includes("agregó") || txt.includes("guardad") || txt.includes("eliminad") || txt.includes("actualizad") || txt.includes("optimizada") || txt.includes("adjuntado")) {
    return "success";
  }
  return "info";
}

function mostrarToast(mensaje, tipoODuracion = null, duracionOpcional = 3000) {
  const toast = document.getElementById("toast");
  if (!toast) return;

  let tipo = "info";
  let duracion = 3000;

  if (typeof tipoODuracion === "number") {
    duracion = tipoODuracion;
    tipo = inferirTipoToast(mensaje);
  } else if (typeof tipoODuracion === "string" && ["success", "error", "warning", "info"].includes(tipoODuracion)) {
    tipo = tipoODuracion;
    if (typeof duracionOpcional === "number") duracion = duracionOpcional;
  } else {
    tipo = inferirTipoToast(mensaje);
    if (typeof duracionOpcional === "number") duracion = duracionOpcional;
  }

  const iconosPorTipo = {
    success: "check-circle-2",
    error: "alert-circle",
    warning: "alert-triangle",
    info: "sparkles"
  };

  const iconWrap = document.getElementById("toast-icon-wrap");
  const msgEl = document.getElementById("toast-message");

  if (iconWrap && msgEl) {
    iconWrap.innerHTML = `<i data-lucide="${iconosPorTipo[tipo] || 'sparkles'}" aria-hidden="true"></i>`;
    msgEl.textContent = mensaje;
  } else {
    toast.textContent = mensaje;
  }

  toast.className = `toast toast-${tipo} show`;
  actualizarIconosLucide();

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, duracion);
}

function ocultarToast() {
  const toast = document.getElementById("toast");
  if (!toast) return;
  clearTimeout(toastTimeout);
  toast.classList.remove("show");
}

/**
 * Diálogo modal estilizado al estilo Cosé con Giu (reemplaza window.confirm / window.alert nativos)
 */
function abrirDialogoSistema({
  titulo = "Confirmación",
  subtitulo = "",
  mensaje = "",
  textoConfirmar = "Confirmar",
  textoCancelar = "Cancelar",
  mostrarCancelar = true,
  variante = "primary",
  icono = "help-circle"
} = {}) {
  const modal = document.getElementById("modal-sistema-dialogo");
  if (!modal) {
    return Promise.resolve(mostrarCancelar ? window.confirm(mensaje) : (window.alert(mensaje), true));
  }

  if (typeof resolverDialogoPendiente === "function") {
    resolverDialogoPendiente(false);
  }

  const elTitulo = document.getElementById("dialogo-titulo");
  const elSubtitulo = document.getElementById("dialogo-subtitulo");
  const elMensaje = document.getElementById("dialogo-mensaje");
  const elIconWrap = document.getElementById("dialogo-icono-wrap");
  const elIcon = document.getElementById("dialogo-icono");
  const btnCancelar = document.getElementById("dialogo-btn-cancelar");
  const btnConfirmar = document.getElementById("dialogo-btn-confirmar");

  if (elTitulo) elTitulo.textContent = titulo;
  if (elSubtitulo) {
    elSubtitulo.textContent = subtitulo || "";
    elSubtitulo.style.display = subtitulo ? "block" : "none";
  }
  if (elMensaje) elMensaje.textContent = mensaje;

  if (elIconWrap) elIconWrap.className = `dialogo-icono-wrap ${variante}`;
  if (elIcon) elIcon.setAttribute("data-lucide", icono);

  if (btnCancelar) {
    btnCancelar.style.display = mostrarCancelar ? "inline-flex" : "none";
    btnCancelar.textContent = textoCancelar;
  }

  if (btnConfirmar) {
    btnConfirmar.textContent = textoConfirmar;
    let claseBtn = "btn btn-primary";
    if (variante === "danger") claseBtn = "btn btn-danger";
    else if (variante === "warning") claseBtn = "btn btn-warning-soft";
    else if (variante === "success") claseBtn = "btn btn-free-download";
    btnConfirmar.className = claseBtn;
  }

  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  actualizarIconosLucide();

  return new Promise((resolve) => {
    resolverDialogoPendiente = resolve;
    setTimeout(() => {
      if (btnConfirmar) btnConfirmar.focus();
    }, 30);
  });
}

function resolverDialogoSistema(valor) {
  const modal = document.getElementById("modal-sistema-dialogo");
  if (modal) {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
  }
  if (typeof resolverDialogoPendiente === "function") {
    const fn = resolverDialogoPendiente;
    resolverDialogoPendiente = null;
    fn(Boolean(valor));
  }
}

function mostrarConfirmacion(opciones) {
  if (typeof opciones === "string") {
    return abrirDialogoSistema({ mensaje: opciones });
  }
  return abrirDialogoSistema({ mostrarCancelar: true, ...opciones });
}

function mostrarAlerta(opciones) {
  if (typeof opciones === "string") {
    return abrirDialogoSistema({ titulo: "Aviso", mensaje: opciones, textoConfirmar: "Entendido", mostrarCancelar: false, variante: "info", icono: "info" });
  }
  return abrirDialogoSistema({ textoConfirmar: "Entendido", mostrarCancelar: false, variante: "info", icono: "info", ...opciones });
}

/**
 * ====================================================================
 * 5. SISTEMA DE DESCARGA DIRECTA, MOLDES GRATIS Y ENVÍO DE EMAIL GMAIL
 * ====================================================================
 */

/**
 * Abre el modal express para descargar un molde 100% gratuito
 */
function abrirModalMoldeGratis(productoId) {
  const producto = productos.find(p => p.id === productoId);
  if (!producto) return;

  const modal = document.getElementById("modal-molde-gratis");
  const inId = document.getElementById("molde-gratis-id");
  const preview = document.getElementById("molde-gratis-preview");
  const resultado = document.getElementById("molde-gratis-resultado");
  const btnSubmit = document.getElementById("btn-submit-molde-gratis");
  const inNombre = document.getElementById("molde-gratis-nombre");
  const inEmail = document.getElementById("molde-gratis-email");

  if (inId) inId.value = producto.id;
  if (resultado) {
    resultado.style.display = "none";
    resultado.innerHTML = "";
  }
  if (btnSubmit) {
    btnSubmit.style.display = "inline-flex";
    btnSubmit.disabled = false;
    btnSubmit.innerHTML = `<i data-lucide="download" class="ui-icon"></i> Obtener Molde Gratis Ahora`;
  }
  if (inNombre) inNombre.value = "";
  if (inEmail) inEmail.value = "";

  if (preview) {
    const imgGratisSegura = (producto.imagen && esUrlSegura(producto.imagen)) ? escaparHTML(producto.imagen) : "";
    preview.innerHTML = `
      ${imgGratisSegura ? `
        <img src="${imgGratisSegura}" alt="${escaparHTML(producto.nombre)}" style="width: 58px; height: 58px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border);">
      ` : `
        <div style="width: 55px; height: 55px; border-radius: 8px; background: #dcfce7; display: flex; align-items: center; justify-content: center; color: #15803d; flex-shrink: 0;">
          ${renderIconoMolde(producto.icono || 'gift')}
        </div>
      `}
      <div>
        <h4 style="margin: 0 0 0.25rem 0; font-size: 0.98rem; color: #15803d;">${escaparHTML(producto.nombre)}</h4>
        <span class="badge" style="background: #15803d; color: #ffffff; font-size: 0.75rem; font-weight: 700; padding: 0.2rem 0.55rem;">100% Gratuito</span>
      </div>
    `;
  }

  if (modal) {
    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
    actualizarIconosLucide();
  }
  if (inNombre) inNombre.focus();
}

function cerrarModalMoldeGratis() {
  const modal = document.getElementById("modal-molde-gratis");
  if (modal) {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
  }
}

/**
 * Registra la adquisición del molde gratuito, despacha el correo y muestra los links de descarga directa
 */
async function confirmarDescargaGratis() {
  const idInput = document.getElementById("molde-gratis-id");
  const nombreInput = document.getElementById("molde-gratis-nombre");
  const emailInput = document.getElementById("molde-gratis-email");
  const btnSubmit = document.getElementById("btn-submit-molde-gratis");
  const resultado = document.getElementById("molde-gratis-resultado");

  const prodId = parseInt(idInput ? idInput.value : 0, 10);
  const producto = productos.find(p => p.id === prodId);
  const nombre = nombreInput ? nombreInput.value.trim() : "";
  const email = emailInput ? emailInput.value.trim().toLowerCase() : "";

  if (!producto) {
    mostrarToast("No se encontró el molde seleccionado.");
    return;
  }
  if (!nombre) {
    mostrarToast("Por favor ingresa tu Nombre y Apellido.");
    if (nombreInput) nombreInput.focus();
    return;
  }
  if (!esCorreoValido(email)) {
    mostrarToast("Por favor ingresa un correo electrónico válido.");
    if (emailInput) emailInput.focus();
    return;
  }

  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = `<i data-lucide="loader" class="ui-icon is-spinning"></i> Preparando tu descarga...`;
    actualizarIconosLucide();
  }

  const codigoPedido = generarCodigoPedido("ORD-FREE");
  const fechaActual = obtenerFechaLocalHoraTexto(new Date());

  // Resolver link de descarga directa de molde y de especificaciones
  let linkDescargaDirecta = producto.archivoUrl || null;
  if (producto.archivoUrl && typeof supabaseObtenerUrlDescargaMolde === "function") {
    const urlFirmada = await supabaseObtenerUrlDescargaMolde(producto.archivoUrl, 86400);
    if (urlFirmada) linkDescargaDirecta = urlFirmada;
  }
  if (!linkDescargaDirecta || linkDescargaDirecta === "#") {
    linkDescargaDirecta = generarPdfMuestraBase64(producto.nombre);
  }

  let linkSpecsDirecta = producto.archivoSpecsUrl || null;
  if (producto.archivoSpecsUrl && typeof supabaseObtenerUrlDescargaMolde === "function") {
    const urlFirmadaSpecs = await supabaseObtenerUrlDescargaMolde(producto.archivoSpecsUrl, 86400);
    if (urlFirmadaSpecs) linkSpecsDirecta = urlFirmadaSpecs;
  }

  const nuevoPedido = {
    id: Date.now(),
    codigo: codigoPedido,
    fecha: fechaActual,
    cliente: {
      nombre: nombre,
      email: email,
      telefono: "Descarga Gratuita"
    },
    items: [{
      id: producto.id,
      nombre: producto.nombre,
      precio: 0,
      cantidad: 1,
      archivoUrl: producto.archivoUrl || null,
      archivoSpecsUrl: producto.archivoSpecsUrl || null,
      linkArchivos: producto.linkArchivos || "",
      linkVideo: producto.linkVideo || "",
      linkDescarga: linkDescargaDirecta,
      linkSpecs: linkSpecsDirecta,
      esGratuito: true
    }],
    total: 0,
    moneda: "ARS",
    metodoPago: "gratuito",
    estado: "completada",
    archivosEnviados: true,
    fechaEnvioArchivos: fechaActual,
    comprobanteUrl: null,
    numeroOperacion: "GRATIS"
  };

  pedidos.unshift(nuevoPedido);
  guardarPedidosEnStorage();

  // Guardar en Supabase si está activo
  if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado() && typeof supabaseCrearPedido === "function") {
    try {
      await supabaseCrearPedido(nuevoPedido);
    } catch (e) {
      console.warn("[Supabase] Error registrando descarga gratis:", e);
    }
  }

  // Disparar envío automático de email con Gmail SMTP
  enviarCorreoConfirmacion(nuevoPedido);

  // Mostrar la zona de descarga inmediata en el modal
  if (btnSubmit) btnSubmit.style.display = "none";
  if (resultado) {
    const linkVidGratis = (producto.linkVideo && esUrlSegura(producto.linkVideo)) ? producto.linkVideo : "";

    resultado.style.display = "block";
    resultado.innerHTML = `
      <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 10px; padding: 1.25rem; text-align: center;">
        <i data-lucide="check-circle" style="width: 2.8rem; height: 2.8rem; color: #16a34a; margin-bottom: 0.5rem;"></i>
        <h4 style="margin: 0 0 0.4rem 0; color: #15803d; font-size: 1.15rem;">¡Listo, ${escaparHTML(nombre)}!</h4>
        <p style="margin: 0 0 0.9rem 0; color: #166534; font-size: 0.9rem; line-height: 1.45;">
          También te enviamos una copia a <strong>${escaparHTML(email)}</strong>. Podés descargar tus archivos directamente aquí:
        </p>
        <div style="display: flex; flex-direction: column; gap: 0.65rem; margin-top: 0.75rem;">
          <button type="button" class="btn btn-primary" id="btn-descarga-gratis-molde" style="font-size: 0.95rem; justify-content: center; padding: 0.75rem 1rem; width: 100%;">
            <i data-lucide="download" class="ui-icon"></i> Descargar Molde (PDF)
          </button>
          ${linkSpecsDirecta ? `
            <button type="button" class="btn btn-secondary" id="btn-descarga-gratis-specs" style="font-size: 0.95rem; justify-content: center; padding: 0.75rem 1rem; width: 100%; border-color: var(--primary);">
              <i data-lucide="file-text" class="ui-icon"></i> Descargar Especificaciones y Materiales (PDF)
            </button>
          ` : ''}
          ${linkVidGratis ? `
            <a href="${escaparHTML(linkVidGratis)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="font-size: 0.92rem; justify-content: center; color: #dc2626; border-color: #fca5a5;">
              <i data-lucide="youtube" class="ui-icon"></i> Ver Video Tutorial en YouTube
            </a>
          ` : ''}
        </div>
      </div>
    `;

    const bMolde = document.getElementById("btn-descarga-gratis-molde");
    if (bMolde) {
      bMolde.addEventListener("click", () => descargarArchivoMolde(linkDescargaDirecta, `${producto.nombre} - Molde`));
    }
    const bSpecs = document.getElementById("btn-descarga-gratis-specs");
    if (bSpecs) {
      bSpecs.addEventListener("click", () => descargarArchivoMolde(linkSpecsDirecta, `${producto.nombre} - Especificaciones`));
    }

    actualizarIconosLucide();
  }

  renderAdmin();
  mostrarToast("¡Molde gratuito listo para descargar!");
}

/**
 * Dispara el envío de correo automático utilizando la API serverless de Gmail SMTP
 */
async function enviarCorreoConfirmacion(pedido) {
  if (!pedido || !pedido.cliente || !pedido.cliente.email) return;

  // Recuperar ítems de pedidos locales si vienen vacíos
  let itemsParaCorreo = (pedido.items && pedido.items.length > 0) ? pedido.items : [];
  if (itemsParaCorreo.length === 0) {
    const pedidoLocal = pedidos.find(p => p.codigo === pedido.codigo);
    if (pedidoLocal && pedidoLocal.items && pedidoLocal.items.length > 0) {
      itemsParaCorreo = pedidoLocal.items;
    }
  }

  // Generar URLs firmadas de descarga para cada ítem (con 7 días de validez para el correo)
  const itemsCompletos = [];
  for (const item of itemsParaCorreo) {
    const prodRef = productos.find(p => p.id === item.id || p.nombre === item.nombre) || {};
    let archMolde = item.archivoUrl || item.archivo_url || prodRef.archivoUrl || item.linkArchivos || prodRef.linkArchivos || "";
    let archSpecs = item.archivoSpecsUrl || item.archivo_specs_url || prodRef.archivoSpecsUrl || "";
    const linkVideo = item.linkVideo || item.link_video || prodRef.linkVideo || "";

    if (typeof archMolde === "string" && archMolde.startsWith("{")) {
      try {
        const parsed = JSON.parse(archMolde);
        archMolde = parsed.molde || "";
        if (!archSpecs) archSpecs = parsed.specs || "";
      } catch (e) {}
    }

    let linkDescarga = archMolde;
    if (archMolde && typeof supabaseObtenerUrlDescargaMolde === "function") {
      const firmada = await supabaseObtenerUrlDescargaMolde(archMolde, 86400 * 7);
      if (firmada) linkDescarga = firmada;
    }

    let linkSpecs = archSpecs;
    if (archSpecs && typeof supabaseObtenerUrlDescargaMolde === "function") {
      const firmadaSpecs = await supabaseObtenerUrlDescargaMolde(archSpecs, 86400 * 7);
      if (firmadaSpecs) linkSpecs = firmadaSpecs;
    }

    itemsCompletos.push({
      id: item.id || prodRef.id,
      nombre: item.nombre || prodRef.nombre || "Molde Digital",
      linkDescarga: linkDescarga,
      linkSpecs: linkSpecs,
      linkVideo: linkVideo,
      precio: item.precio || 0,
      cantidad: item.cantidad || 1
    });
  }

  try {
    const tokenAdmin = typeof supabaseObtenerAccessTokenAdmin === "function" ? await supabaseObtenerAccessTokenAdmin() : null;
    const headers = { "Content-Type": "application/json" };
    if (tokenAdmin) headers["Authorization"] = `Bearer ${tokenAdmin}`;

    const res = await fetchConTimeout("/api/enviar-email", {
      method: "POST",
      headers,
      body: JSON.stringify({
        codigoPedido: pedido.codigo,
        cliente: pedido.cliente,
        items: itemsCompletos,
        metodoPago: pedido.metodoPago,
        total: pedido.total,
        urlTienda: window.location.origin
      })
    });

    if (res.ok) {
      const data = await res.json();
      console.log(`[Email] Correo enviado exitosamente para pedido ${pedido.codigo} a ${pedido.cliente.email}`, data);
      return Boolean(data && data.success && !data.simulado);
    } else {
      const errorData = await res.json().catch(() => ({}));
      console.warn("[Email] Advertencia al despachar correo:", errorData);
      return false;
    }
  } catch (err) {
    console.warn("[Email] No se pudo conectar con el endpoint serverless de email:", err);
    return false;
  }
}

/**
 * Abre "Mis Descargas" precargado con un código y correo de un pedido recién aprobado
 */
function abrirModalMisDescargasConPedido(codigo, email) {
  cerrarModalConfirmacion();
  abrirModalMisDescargas();
  const inCod = document.getElementById("input-descargas-codigo");
  const inMail = document.getElementById("input-descargas-email");
  if (inCod && codigo) inCod.value = codigo;
  if (inMail && email) inMail.value = email;
  if (codigo && email) {
    consultarDescargasDesdeModal();
  }
}

/**
 * Abre el modal de consulta y descarga de pedidos previos ("Mis Descargas")
 */
function abrirModalMisDescargas() {
  const modal = document.getElementById("modal-mis-descargas");
  if (modal) {
    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
    actualizarIconosLucide();
    const inCodigo = document.getElementById("input-descargas-codigo");
    if (inCodigo) inCodigo.focus();
  }
}

function cerrarModalMisDescargas() {
  const modal = document.getElementById("modal-mis-descargas");
  if (modal) {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
  }
}

/**
 * Consulta de descargas autorizadas desde el modal del cliente
 */
async function consultarDescargasDesdeModal() {
  const inCodigo = document.getElementById("input-descargas-codigo");
  const inEmail = document.getElementById("input-descargas-email");
  const btn = document.getElementById("btn-consultar-descargas");
  const contenedor = document.getElementById("contenedor-resultado-descargas");

  const codigo = inCodigo ? inCodigo.value.trim().toUpperCase() : "";
  const email = inEmail ? inEmail.value.trim().toLowerCase() : "";

  if (!codigo || !email) {
    mostrarToast("Por favor ingresa tu código de pedido y tu correo.");
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i data-lucide="loader" class="ui-icon is-spinning"></i> Buscando...`;
    actualizarIconosLucide();
  }

  try {
    let resultadoDescargas = null;

    // 1. Consultar a través de Supabase RPC segura si está activo
    if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado() && typeof supabaseObtenerDescargasPedido === "function") {
      resultadoDescargas = await supabaseObtenerDescargasPedido(codigo, email);
    }

    // 2. Fallback a búsqueda en almacenamiento local si no está Supabase o no arrojó resultado
    if (!resultadoDescargas || !resultadoDescargas.encontrado) {
      const pedidoLocal = pedidos.find(p =>
        String(p.codigo || "").trim().toUpperCase() === codigo &&
        String(p.cliente?.email || "").trim().toLowerCase() === email
      );

      if (pedidoLocal) {
        resultadoDescargas = {
          encontrado: true,
          estado: pedidoLocal.estado,
          codigo: pedidoLocal.codigo,
          cliente_nombre: pedidoLocal.cliente?.nombre || "Cliente",
          metodo_pago: pedidoLocal.metodoPago,
          items: (pedidoLocal.items || []).map(item => {
            const prodRef = productos.find(p => p.id === item.id) || {};
            return {
              id: item.id,
              nombre: item.nombre,
              archivo_url: item.archivoUrl || item.archivo_url || prodRef.archivoUrl || null,
              archivo_specs_url: item.archivoSpecsUrl || item.archivo_specs_url || prodRef.archivoSpecsUrl || null,
              link_archivos: item.linkArchivos || prodRef.linkArchivos || "",
              link_video: item.linkVideo || prodRef.linkVideo || "",
              linkDescarga: item.linkDescarga || item.archivoUrl || prodRef.archivoUrl || "#",
              linkSpecs: item.linkSpecs || item.archivoSpecsUrl || prodRef.archivoSpecsUrl || ""
            };
          })
        };
      }
    }

    if (!contenedor) return;

    if (!resultadoDescargas || !resultadoDescargas.encontrado) {
      contenedor.innerHTML = `
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 1.25rem; text-align: center; color: #991b1b;">
          <i data-lucide="alert-circle" style="width: 2.2rem; height: 2.2rem; color: #dc2626; margin-bottom: 0.35rem;"></i>
          <h4 style="margin: 0 0 0.35rem 0;">No encontramos ese pedido</h4>
          <p style="margin: 0; font-size: 0.88rem; line-height: 1.45;">
            Verifica que el código (ej. <strong>ORD-1234</strong>) y el correo coincidan exactamente con los datos de tu compra.
          </p>
        </div>
      `;
      actualizarIconosLucide();
      return;
    }

    if (resultadoDescargas.estado === "pendiente") {
      contenedor.innerHTML = `
        <div style="background: #fef9e8; border: 1.5px solid #f6e3a4; border-radius: 10px; padding: 1.25rem; text-align: center;">
          <i data-lucide="clock" style="width: 2.5rem; height: 2.5rem; color: #d97706; margin-bottom: 0.4rem;"></i>
          <h4 style="margin: 0 0 0.4rem 0; color: #b45309; font-size: 1.1rem;">Verificación Bancaria en Proceso</h4>
          <p style="margin: 0 0 0.85rem 0; color: #78350f; font-size: 0.88rem; line-height: 1.5;">
            Tu pedido <strong>${escaparHTML(resultadoDescargas.codigo)}</strong> fue registrado correctamente. Estamos verificando la acreditación de tu transferencia bancaria.
          </p>
          <div style="padding: 0.75rem; background: #ffffff; border-radius: 6px; font-size: 0.82rem; color: var(--text-muted); margin-bottom: 0.75rem;">
            En cuanto se confirme el pago (máximo 48 hs hábiles), esta misma pantalla se actualizará automáticamente con tus enlaces de descarga y te llegará un correo de aviso.
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="descargarMuestraPDF()">
            <i data-lucide="download" class="ui-icon-xs"></i> Descargar Guía de Muestra preliminar
          </button>
        </div>
      `;
      actualizarIconosLucide();
      return;
    }

    if (resultadoDescargas.estado === "cancelada") {
      contenedor.innerHTML = `
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 1.25rem; text-align: center; color: #991b1b;">
          <i data-lucide="x-circle" style="width: 2.2rem; height: 2.2rem; color: #dc2626; margin-bottom: 0.35rem;"></i>
          <h4 style="margin: 0 0 0.35rem 0;">Pedido Cancelado</h4>
          <p style="margin: 0; font-size: 0.88rem;">Este pedido fue cancelado. Si consideras que se trata de un error, contáctanos por WhatsApp.</p>
        </div>
      `;
      actualizarIconosLucide();
      return;
    }

    // Pedido COMPLETADO: resolver URLs y renderizar tarjetas de descarga
    let items = (resultadoDescargas.items && resultadoDescargas.items.length > 0) ? resultadoDescargas.items : [];

    // Fallback defensivo: si el pedido está completado pero la BD devolvió 0 ítems,
    // recuperar los ítems desde el pedido registrado en memoria local o catálogo
    if (items.length === 0) {
      const pedidoLocal = pedidos.find(p =>
        String(p.codigo || "").trim().toUpperCase() === codigo
      );
      if (pedidoLocal && Array.isArray(pedidoLocal.items) && pedidoLocal.items.length > 0) {
        items = pedidoLocal.items.map(it => {
          const prodRef = productos.find(p => p.id === it.id || p.nombre === it.nombre) || {};
          return {
            id: it.id || prodRef.id || null,
            nombre: it.nombre || prodRef.nombre || "Molde Digital",
            archivo_url: it.archivoUrl || it.archivo_url || prodRef.archivoUrl || null,
            archivo_specs_url: it.archivoSpecsUrl || it.archivo_specs_url || prodRef.archivoSpecsUrl || null,
            link_archivos: it.linkArchivos || prodRef.linkArchivos || "",
            link_video: it.linkVideo || prodRef.linkVideo || "",
            linkDescarga: it.linkDescarga || it.archivoUrl || prodRef.archivoUrl || "#",
            linkSpecs: it.linkSpecs || it.archivoSpecsUrl || prodRef.archivoSpecsUrl || ""
          };
        });
      }
    }

    for (const item of items) {
      // Si el link de archivos viene con JSON empaquetado (molde + specs):
      if (typeof item.link_archivos === "string" && item.link_archivos.startsWith("{")) {
        try {
          const parsed = JSON.parse(item.link_archivos);
          if (!item.archivo_url) item.archivo_url = parsed.molde || "";
          if (!item.archivo_specs_url) item.archivo_specs_url = parsed.specs || "";
        } catch (e) {}
      }

      let link = item.linkDescarga || item.archivo_url || item.link_archivos || "";
      const esRutaStorageMolde = link && !link.startsWith("http://") && !link.startsWith("https://") && !link.startsWith("data:") && !link.startsWith("blob:");
      if (item.archivo_url && typeof supabaseObtenerUrlDescargaMolde === "function" && (!link || link === "#" || esRutaStorageMolde || link.includes("/moldes-archivos/"))) {
        const firmada = await supabaseObtenerUrlDescargaMolde(item.archivo_url, 86400);
        if (firmada) link = firmada;
      }
      // Si la ruta sigue siendo un nombre de archivo interno sin firmar (falló la firma), no exponer ruta relativa 404
      if (!link || link === "#" || (!link.startsWith("http://") && !link.startsWith("https://") && !link.startsWith("data:") && !link.startsWith("blob:"))) {
        link = "";
      }
      item.linkDescarga = link;

      let linkSpecs = item.linkSpecs || item.archivo_specs_url || "";
      const esRutaStorageSpecs = linkSpecs && !linkSpecs.startsWith("http://") && !linkSpecs.startsWith("https://") && !linkSpecs.startsWith("data:") && !linkSpecs.startsWith("blob:");
      if (item.archivo_specs_url && typeof supabaseObtenerUrlDescargaMolde === "function" && (!linkSpecs || esRutaStorageSpecs || linkSpecs.includes("/moldes-archivos/"))) {
        const firmadaSpecs = await supabaseObtenerUrlDescargaMolde(item.archivo_specs_url, 86400);
        if (firmadaSpecs) linkSpecs = firmadaSpecs;
      }
      if (linkSpecs && !linkSpecs.startsWith("http://") && !linkSpecs.startsWith("https://") && !linkSpecs.startsWith("data:") && !linkSpecs.startsWith("blob:")) {
        linkSpecs = "";
      }
      item.linkSpecs = linkSpecs;
    }

    window.ultimasDescargasConsultadas = items;

    if (items.length === 0) {
      contenedor.innerHTML = `
        <div style="margin-bottom: 1rem; padding: 0.75rem 1rem; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; display: flex; align-items: center; justify-content: space-between;">
          <span style="font-size: 0.88rem; color: #15803d; font-weight: 600;">
            ✓ Pedido verificado: <strong>${escaparHTML(resultadoDescargas.codigo)}</strong>
          </span>
          <span class="badge" style="background: #15803d; color: #ffffff;">Pago Aprobado</span>
        </div>
        <div style="background: #faf7fd; border: 1.5px solid #ebdcfc; border-radius: 10px; padding: 1.25rem; text-align: center;">
          <i data-lucide="package-check" style="width: 2.5rem; height: 2.5rem; color: var(--primary); margin-bottom: 0.5rem;"></i>
          <h4 style="margin: 0 0 0.4rem 0; color: var(--primary-dark);">¡Tu compra está autorizada!</h4>
          <p style="margin: 0 0 1rem 0; color: var(--text-muted); font-size: 0.88rem; line-height: 1.5;">
            Tu pedido está confirmado. Podés descargar tu guía de costura directamente aquí:
          </p>
          <div style="display: flex; gap: 0.6rem; justify-content: center; flex-wrap: wrap;">
            <button type="button" class="btn btn-primary" onclick="descargarMuestraPDF()">
              <i data-lucide="download" class="ui-icon"></i> Descargar Guía de Costura
            </button>
            <a href="https://api.whatsapp.com/send?phone=${normalizarNumeroWhatsApp(datosBancarios.whatsapp || DATOS_BANCARIOS_POR_DEFECTO.whatsapp)}&text=Hola%20Giu!%20Consulta%20por%20pedido%20${encodeURIComponent(resultadoDescargas.codigo)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="color: #15803d; border-color: #86efac;">
              <i data-lucide="message-circle" class="ui-icon"></i> Consultar por WhatsApp
            </a>
          </div>
        </div>
      `;
      actualizarIconosLucide();
      return;
    }

    const itemsHtml = items.map((item, index) => {
      const linkVid = (item.link_video && esUrlSegura(item.link_video)) ? item.link_video : "";

      return `
        <div class="download-item-card" style="background: #ffffff; border: 1.5px solid #ebdcfc; border-radius: 10px; padding: 1rem 1.15rem; margin-bottom: 0.85rem; box-shadow: 0 2px 6px rgba(132, 94, 194, 0.08);">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; margin-bottom: 0.65rem;">
            <div>
              <h4 style="margin: 0 0 0.2rem 0; color: var(--primary-dark); font-size: 1.05rem;">
                ✂️ ${escaparHTML(item.nombre)}
              </h4>
              <span class="badge" style="background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; font-size: 0.75rem;">
                Acceso Permanente
              </span>
            </div>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; margin-top: 0.75rem;">
            <button type="button" class="btn btn-primary" onclick="descargarItemConsultado(${index}, 'molde')" style="font-size: 0.88rem; padding: 0.6rem 1.1rem;">
              <i data-lucide="download" class="ui-icon"></i> Descargar Molde (PDF)
            </button>

            ${item.linkSpecs ? `
              <button type="button" class="btn btn-secondary" onclick="descargarItemConsultado(${index}, 'specs')" style="font-size: 0.88rem; padding: 0.6rem 1.1rem; border-color: var(--primary);">
                <i data-lucide="file-text" class="ui-icon"></i> Descargar Especificaciones (PDF)
              </button>
            ` : ''}

            ${linkVid ? `
              <a href="${escaparHTML(linkVid)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="font-size: 0.88rem; padding: 0.6rem 1.1rem; color: #dc2626; border-color: #fca5a5;">
                <i data-lucide="youtube" class="ui-icon"></i> Ver Video Tutorial
              </a>
            ` : ''}
          </div>
        </div>
      `;
    }).join("");

    contenedor.innerHTML = `
      <div style="margin-bottom: 1rem; padding: 0.75rem 1rem; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; display: flex; align-items: center; justify-content: space-between;">
        <span style="font-size: 0.88rem; color: #15803d; font-weight: 600;">
          ✓ Pedido verificado: <strong>${escaparHTML(resultadoDescargas.codigo)}</strong>
        </span>
        <span class="badge" style="background: #15803d; color: #ffffff;">Pago Aprobado</span>
      </div>
      ${itemsHtml}
    `;
    actualizarIconosLucide();

  } catch (err) {
    registrarYMostrarErrorBoundary("Consulta de Descargas", err, consultarDescargasDesdeModal, contenedor);
    mostrarToast("Error al consultar el pedido. Intenta nuevamente.", "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i data-lucide="search" class="ui-icon"></i> Consultar Descargas`;
      actualizarIconosLucide();
    }
  }
}

/**
 * Aprueba una transferencia bancaria desde el panel admin, habilita descargas y dispara email
 */
async function aprobarTransferenciaYEnviarArchivos(pedidoId) {
  const pedido = pedidos.find(p => p.id === pedidoId || p.codigo === pedidoId);
  if (!pedido) return;

  const confirmar = await mostrarConfirmacion({
    titulo: "Confirmar Transferencia y Enviar Moldes",
    subtitulo: `${pedido.codigo} • ${pedido.cliente.nombre}`,
    mensaje: `¿Confirmas la recepción de la transferencia del pedido ${pedido.codigo}?\n\nAl confirmar:\n1. El pedido pasará a Completada.\n2. Se enviará el correo automático con los enlaces de descarga directa y video tutorial.\n3. El cliente podrá descargar los archivos en la web.`,
    textoConfirmar: "✓ Aprobar y Enviar",
    variante: "success",
    icono: "check-circle-2"
  });
  if (!confirmar) return;

  pedido.estado = "completada";
  pedido.archivosEnviados = true;
  pedido.fechaEnvioArchivos = obtenerFechaLocalHoraTexto(new Date());

  guardarPedidosEnStorage();

  // Sincronizar en Supabase con RPC segura
  if (typeof estaSupabaseConfigurado === "function" && estaSupabaseConfigurado()) {
    try {
      if (typeof supabaseAprobarPedidoTransferencia === "function") {
        await supabaseAprobarPedidoTransferencia(pedido.codigo);
      } else {
        await supabaseActualizarEstadoPedido(pedido.id, "completada", true, pedido.fechaEnvioArchivos);
      }
    } catch (e) {
      console.warn("[Supabase] Error al aprobar pedido:", e);
    }
  }

  // Disparar envío automático de email con Gmail SMTP
  enviarCorreoConfirmacion(pedido);

  renderPedidosAdmin();
  renderAdmin();
  renderCatalogo();

  mostrarToast(`✓ ¡Transferencia aprobada! Moldes enviados a ${pedido.cliente.email}.`);

  // Opcional: avisar por WhatsApp con el link directo a "Mis Descargas"
  if (pedido.cliente.telefono && pedido.cliente.telefono !== "No especificado" && !pedido.cliente.telefono.includes("Descarga")) {
    const waLimpio = normalizarNumeroWhatsApp(pedido.cliente.telefono);
    const urlDescarga = `${window.location.origin}?descarga=${encodeURIComponent(pedido.codigo)}&email=${encodeURIComponent(pedido.cliente.email)}`;
    const msg = encodeURIComponent(`¡Hola ${pedido.cliente.nombre}! Te confirmamos que tu transferencia para el pedido ${pedido.codigo} fue aprobada con éxito ✓. Ya te enviamos tus moldes al correo y podés descargarlos directamente desde aquí: ${urlDescarga}`);

    setTimeout(async () => {
      const abrirWa = await mostrarConfirmacion({
        titulo: "Notificar por WhatsApp",
        subtitulo: pedido.cliente.nombre,
        mensaje: `El correo ya fue enviado a ${pedido.cliente.email}.\n\n¿Deseas abrir WhatsApp para avisarle también con su link directo a Mis Descargas?`,
        textoConfirmar: "Abrir WhatsApp",
        textoCancelar: "No, gracias",
        variante: "success",
        icono: "message-circle"
      });
      if (abrirWa) {
        window.open(`https://api.whatsapp.com/send?phone=${waLimpio}&text=${msg}`, "_blank", "noopener,noreferrer");
      }
    }, 350);
  }
}

/**
 * Procesa parámetros de la URL (?descarga=ORD-XXXX&email=...) al cargar la página
 * (Unificado en el ciclo de inicialización principal)
 */
function procesarParametrosDescargaUrl() {
  if (typeof window === "undefined" || !window.location.search) return;
  const params = new URLSearchParams(window.location.search);
  const codDescarga = params.get("descarga");
  const emailDescarga = params.get("email");

  if (codDescarga) {
    setTimeout(() => {
      abrirModalMisDescargas();
      const inCod = document.getElementById("input-descargas-codigo");
      const inMail = document.getElementById("input-descargas-email");
      if (inCod) inCod.value = codDescarga;
      if (inMail && emailDescarga) inMail.value = emailDescarga;
      consultarDescargasDesdeModal();
    }, 450);
  }
}

/**
 * Cierra cualquier ventana modal activa cuando el usuario presiona la tecla Escape (WCAG a11y)
 */
function manejarTeclaEscapeModales(e) {
  if (e.key !== "Escape") return;
  const dialogo = document.getElementById("modal-sistema-dialogo");
  if (dialogo && dialogo.style.display !== "none") {
    resolverDialogoSistema(false);
    return;
  }
  const eb = document.getElementById("modal-error-boundary");
  if (eb && eb.style.display !== "none") {
    cerrarModalErrorBoundary();
    return;
  }
  const visor = document.getElementById("modal-visor-comprobante");
  if (visor && visor.style.display !== "none") {
    cerrarModalComprobante();
    return;
  }
  const envioAdmin = document.getElementById("modal-admin-enviar-molde");
  if (envioAdmin && envioAdmin.style.display !== "none") {
    cerrarModalAdminEnviarMolde();
    return;
  }
  const gratis = document.getElementById("modal-molde-gratis");
  if (gratis && gratis.style.display !== "none") {
    cerrarModalMoldeGratis();
    return;
  }
  const descargas = document.getElementById("modal-mis-descargas");
  if (descargas && descargas.style.display !== "none") {
    cerrarModalMisDescargas();
    return;
  }
  const supa = document.getElementById("modal-config-supabase");
  if (supa && supa.style.display !== "none") {
    cerrarModalConfigSupabase();
    return;
  }
  const confirmacion = document.getElementById("modal-confirmacion-pedido");
  if (confirmacion && confirmacion.style.display !== "none") {
    cerrarModalConfirmacion();
    return;
  }
  const checkout = document.getElementById("modal-checkout");
  if (checkout && checkout.style.display !== "none") {
    cerrarCheckout();
    return;
  }
}

/**
 * ====================================================================
 * 6. HERRAMIENTA ADMIN: ENVÍO MANUAL DE MOLDES POR EMAIL ANTE ERRORES
 * ====================================================================
 */
let moldesSeleccionadosEnvioAdmin = new Set();

function abrirModalAdminEnviarMolde(productoIdOpcional = null) {
  if (!estaAdminLogueado()) {
    mostrarToast("Debes iniciar sesión como administrador.");
    return;
  }

  const modal = document.getElementById("modal-admin-enviar-molde");
  if (!modal) return;

  moldesSeleccionadosEnvioAdmin = new Set();
  if (productoIdOpcional) {
    moldesSeleccionadosEnvioAdmin.add(Number(productoIdOpcional));
  }

  const form = document.getElementById("form-admin-enviar-molde");
  if (form) form.reset();

  const inBusqueda = document.getElementById("admin-envio-busqueda");
  if (inBusqueda) inBusqueda.value = "";

  renderListaMoldesEnvioAdmin("");

  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  actualizarIconosLucide();

  const inEmail = document.getElementById("admin-envio-email");
  if (inEmail) inEmail.focus();
}

function cerrarModalAdminEnviarMolde() {
  const modal = document.getElementById("modal-admin-enviar-molde");
  if (modal) {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
  }
}

function toggleMoldeEnvioAdmin(productoId, checkbox) {
  const idNum = Number(productoId);
  if (checkbox && checkbox.checked) {
    moldesSeleccionadosEnvioAdmin.add(idNum);
  } else {
    moldesSeleccionadosEnvioAdmin.delete(idNum);
  }
  const wrap = checkbox ? checkbox.closest(".admin-envio-molde-option") : null;
  if (wrap) {
    wrap.classList.toggle("selected", Boolean(checkbox.checked));
  }
}

function renderListaMoldesEnvioAdmin(filtro = "") {
  const contenedor = document.getElementById("admin-envio-lista-moldes");
  if (!contenedor) return;

  const q = (filtro || "").trim().toLowerCase();
  const filtrados = productos.filter(p => !q || (p.nombre || "").toLowerCase().includes(q) || (p.categoria || "").toLowerCase().includes(q));

  if (filtrados.length === 0) {
    contenedor.innerHTML = `<p style="padding: 1rem; text-align: center; color: var(--text-muted); font-size: 0.85rem;">No hay moldes cargados que coincidan.</p>`;
    return;
  }

  contenedor.innerHTML = filtrados.map(prod => {
    const marcado = moldesSeleccionadosEnvioAdmin.has(Number(prod.id));
    const tienePdf = Boolean(prod.archivoUrl || prod.linkArchivos);
    const tieneSpecs = Boolean(prod.archivoSpecsUrl);
    const tieneVideo = Boolean(prod.linkVideo);

    return `
      <label class="admin-envio-molde-option ${marcado ? "selected" : ""}">
        <input type="checkbox" value="${prod.id}" ${marcado ? "checked" : ""} onchange="toggleMoldeEnvioAdmin(${prod.id}, this)">
        <div class="admin-envio-molde-info">
          <div class="admin-envio-molde-title">${escaparHTML(prod.nombre)}</div>
          <div class="admin-envio-molde-meta">
            <span>${escaparHTML(prod.categoria || "Otros")}</span>
            ${tienePdf ? `<span class="indicator-tag ready">PDF</span>` : `<span class="indicator-tag missing">Sin PDF</span>`}
            ${tieneSpecs ? `<span class="indicator-tag ready">Specs</span>` : ""}
            ${tieneVideo ? `<span class="indicator-tag video">Video</span>` : ""}
          </div>
        </div>
      </label>
    `;
  }).join("");
}

async function enviarMoldesManualDesdeAdmin() {
  if (!estaAdminLogueado()) {
    mostrarToast("Sesión de administrador requerida.");
    return;
  }

  const inEmail = document.getElementById("admin-envio-email");
  const inNombre = document.getElementById("admin-envio-nombre");
  const inCodigo = document.getElementById("admin-envio-codigo");
  const btn = document.getElementById("btn-confirmar-envio-manual");

  const email = inEmail ? inEmail.value.trim().toLowerCase() : "";
  const nombre = (inNombre && inNombre.value.trim()) ? inNombre.value.trim() : "Cliente";
  const codigoRef = (inCodigo && inCodigo.value.trim()) ? inCodigo.value.trim().toUpperCase() : "";

  if (!esCorreoValido(email)) {
    mostrarToast("Por favor ingresa un correo electrónico válido.");
    if (inEmail) inEmail.focus();
    return;
  }

  if (moldesSeleccionadosEnvioAdmin.size === 0) {
    mostrarToast("Seleccioná al menos un molde del catálogo para enviar.");
    return;
  }

  const moldesElegidos = productos.filter(p => moldesSeleccionadosEnvioAdmin.has(Number(p.id)));
  if (moldesElegidos.length === 0) {
    mostrarToast("No se encontraron los moldes seleccionados.");
    return;
  }

  const tokenAdmin = typeof supabaseObtenerAccessTokenAdmin === "function" ? await supabaseObtenerAccessTokenAdmin() : null;
  if (!tokenAdmin) {
    mostrarToast("Tu sesión de Supabase Auth expiró. Volvé a iniciar sesión en Administración.");
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i data-lucide="loader" class="ui-icon is-spinning"></i> Preparando y enviando...`;
    actualizarIconosLucide();
  }

  try {
    const itemsListos = [];
    for (const prod of moldesElegidos) {
      const archMolde = prod.archivoUrl || prod.linkArchivos || "";
      const archSpecs = prod.archivoSpecsUrl || "";

      let linkDescarga = archMolde;
      if (archMolde && typeof supabaseObtenerUrlDescargaMolde === "function") {
        const firmada = await supabaseObtenerUrlDescargaMolde(archMolde, 86400 * 7);
        if (firmada) linkDescarga = firmada;
      }

      let linkSpecs = archSpecs;
      if (archSpecs && typeof supabaseObtenerUrlDescargaMolde === "function") {
        const firmadaSpecs = await supabaseObtenerUrlDescargaMolde(archSpecs, 86400 * 7);
        if (firmadaSpecs) linkSpecs = firmadaSpecs;
      }

      itemsListos.push({
        id: prod.id,
        producto_id: prod.id,
        nombre: prod.nombre,
        archivoUrl: archMolde,
        archivoSpecsUrl: archSpecs,
        linkDescarga: linkDescarga,
        linkSpecs: linkSpecs,
        linkVideo: prod.linkVideo || "",
        precio: prod.precio || 0,
        cantidad: 1
      });
    }

    const res = await fetchConTimeout("/api/enviar-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${tokenAdmin}`
      },
      body: JSON.stringify({
        modoManualAdmin: true,
        codigoPedido: codigoRef || `ENV-MANUAL-${Date.now().toString(36).toUpperCase()}`,
        cliente: { nombre, email },
        items: itemsListos,
        metodoPago: codigoRef.startsWith("ORD-") ? "mercadopago" : "manual",
        total: 0,
        urlTienda: window.location.origin
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "No se pudo completar el envío.");
    }

    if (data.simulado) {
      mostrarToast("Modo simulación: faltan variables GMAIL_USER / GMAIL_APP_PASSWORD en Vercel.");
    } else {
      mostrarToast(`✓ ¡Moldes enviados con éxito por email a ${email}!`);
      cerrarModalAdminEnviarMolde();
    }
  } catch (err) {
    console.error("[Admin Envío Manual] Error:", err);
    mostrarToast(`Error al enviar: ${err.message}`);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i data-lucide="send" class="ui-icon"></i> Enviar Archivos por Email`;
      actualizarIconosLucide();
    }
  }
}
