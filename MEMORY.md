# MEMORY.md — Cosé con Giu - Tienda de Moldes Digitales
Memoria del proyecto entre sesiones. Máximo ~50 líneas.

Última actualización: 15/12/2026 — Limpieza global de malas prácticas (timeouts, SQL search_path, data-attrs, código muerto, CSS y SEO) (?v=2.11).

## Estado actual
- Niveles de Dificultad de Moldes (`index.html`, `css/styles.css`, `js/app.js`, `js/supabase.js`, `sql/supabase-schema.sql`): Escala `principiante`, `intermedio`, `avanzado` y `experto` desde fuente única (`renderSelectsDificultad()`). Chip compacto en tarjetas/admin, cartel destacado en `#view-producto` (`.nivel-avanzado` `#855d06`), filtro sincronizado `#catalogo-dificultad`, `payloadBase` sin `dificultad`, y cache busting `?v=2.11`.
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
