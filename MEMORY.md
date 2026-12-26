# MEMORY.md — Cosé con Giu - Tienda de Moldes Digitales
Memoria del proyecto entre sesiones. Máximo ~50 líneas.

Última actualización: 26/12/2026 — Panel Admin reorganizado con pestañas (Ventas, Catálogo, Banco), chips rápidos de estado y paginación de 10 ventas (?v=2.13).

## Estado actual
- Panel Admin en Pestañas y Ventas Paginadas (`index.html`, `css/styles.css`, `js/app.js`): `#view-admin` dividido en 3 pestañas (`#admin-panel-ventas`, `#admin-panel-catalogo`, `#admin-panel-banco`) con badges de pendientes/catálogo, buscador contextual `#admin-busqueda`, chips rápidos de estado (`#admin-orders-quick-chips`), filas compactas y paginación de 10 ventas por página (`PEDIDOS_POR_PAGINA_ADMIN = 10`). `editarProducto()` cambia automáticamente a la pestaña Catálogo. Hotfix `?v=2.13`: removidas 2 llamadas duplicadas a `renderPaginacionPedidosAdmin()` en `renderCatalogoInterno()` y `renderCatalogoAdmin()`.
- Niveles de Dificultad de Moldes (`index.html`, `css/styles.css`, `js/app.js`, `js/supabase.js`, `sql/supabase-schema.sql`): Escala `principiante`, `intermedio`, `avanzado` y `experto` desde fuente única (`renderSelectsDificultad()`). Chip compacto, cartel destacado en `#view-producto` y filtro `#catalogo-dificultad`.
- Seguridad SQL, RLS y Storage (`sql/supabase-schema.sql`): RLS restringida en `pedidos` y `pedido_items` para `anon`; `handle_nuevo_usuario_admin()` con `SET search_path = public`; `registrar_pedido_checkout` recalcula totales y 10% transferencia en servidor; bucket `comprobantes-transferencia` limitado a 15 MB, MIME seguros y patrón estricto. Pendiente ejecutar en Supabase SQL Editor.
- Seguridad APIs Serverless (`api/*.js`): CORS, `obtenerUrlTiendaSegura`, rate limit por IP, constante `SUPABASE_URL_DEFAULT` compartida y `fetchConTimeout()` (12 s); bloqueo de spam relay en `/api/enviar-email`; fail-closed (`503`/`404`) en `/api/crear-preferencia`; validación de monto y moneda en `procesarAprobacionMercadoPagoServer`. Pendiente configurar `SUPABASE_SERVICE_ROLE_KEY` y `MP_WEBHOOK_SECRET` en Vercel.
- Seguridad Frontend & Limpieza (`js/app.js`, `js/supabase.js`, `css/styles.css`, `index.html`): `fetchConTimeout()` (15 s); `obtenerImagenesSegurasProducto()` con `esUrlSegura()`; `data-codigo`/`data-email` en botón de Mis Descargas; resguardo `String(pedido.fecha || "")` en filtro admin; `type="button"` completo; removida `leerArchivoComoDataURL` y funciones auth muertas en `supabase.js`; consolidadas `.btn-link`, `.footer` y `.btn-copy-chip`; alineados `.gitignore`, `js/env.example.js`, `README.md`, `robots.txt`, `sitemap.xml`, `vercel.json` y `netlify.toml`.
- Error Boundaries y UI Estilizada: Captura global (`window.onerror`, `unhandledrejection`), `ejecutarConErrorBoundary()`, `#modal-sistema-dialogo` y `.toast` con Lucide.
- Descargas Seguras y MP (`api/*.js`, `sql/supabase-schema.sql`): `puede_descargar_archivo_molde()`, lock atómico `archivos_enviados` y envío manual admin (`#modal-admin-enviar-molde`).
- Precios ARS y Accesibilidad: Redondeo entero (`Math.round`), `Cache-Control` en `vercel.json`, `type="button"`, Escape en modales y deep linking `#producto-:id`.

## Decisiones y por qué
- Fail-closed en APIs de pago y correo: Nunca confiar en precios, totales o destinatarios enviados por el cliente; ante fallo de Supabase o falta de clave, responder `503`/`403` en vez de continuar.
- `SECURITY DEFINER` en Storage RLS: El rol `anon` tiene revocado `SELECT` en tablas privadas, por lo que `storage.objects` delega la validación en `puede_descargar_archivo_molde()`.
- Precios ARS sin centavos: Todo monto ARS se redondea a entero (`Math.round`).

## Aprendizajes y errores a evitar
- No permitir `data:image/svg+xml` ni interpolar campos sin `escaparHTML()` en `innerHTML`; validar tipo/tamaño de archivo en frontend, Storage y SQL.
- Nunca persistir sesión administrativa en `localStorage`; verificar sesión JWT real contra Supabase.
- Los descuentos en ARS siempre se redondean a entero y `anon` no debe poder insertar órdenes `gratuito`/`completada` directo por RLS.
