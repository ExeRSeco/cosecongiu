# MEMORY.md — Cosé con Giu - Tienda de Moldes Digitales
Memoria del proyecto entre sesiones. Máximo ~50 líneas.

Última actualización: 15/12/2026 — Etiquetas, cartel destacado, filtro y gestión admin de nivel de dificultad de moldes (?v=2.9).

## Estado actual
- Niveles de Dificultad de Moldes (`index.html`, `css/styles.css`, `js/app.js`, `js/supabase.js`, `sql/supabase-schema.sql`): Escala `principiante`, `intermedio`, `avanzado` y `experto` (más `Sin especificar`). Selector en formulario admin (`#producto-dificultad`), chip compacto en tarjetas/catálogo admin (`renderBadgeDificultad`), cartel destacado con guía aclaratoria por nivel en `#view-producto` (`renderCartelDificultadProducto`) y filtro `#catalogo-dificultad` + búsqueda. Columna `dificultad` en `public.productos` y `GRANT SELECT` con fallback seguro a `colsPublicasBase`; cache busting `?v=2.9`.
- Seguridad SQL, RLS y Storage (`sql/supabase-schema.sql`): RLS restringida en `pedidos` y `pedido_items` para `anon`; `registrar_pedido_checkout` recalcula totales y 10% transferencia en servidor y bloquea `gratuito` con ítems pagos; bucket `comprobantes-transferencia` limitado a 15 MB, MIME seguros y patrón estricto. Pendiente ejecutar en Supabase SQL Editor.
- Seguridad APIs Serverless (`api/enviar-email.js`, `crear-preferencia.js`, `verificar-pago.js`, `webhook-mercadopago.js`): CORS y `obtenerUrlTiendaSegura` por lista blanca; rate limit por IP; bloqueo de spam relay en `/api/enviar-email`; fail-closed (`503`/`404`) en `/api/crear-preferencia` exigiendo existencia/coincidencia de la orden y precios desde DB; validación de monto y moneda en `procesarAprobacionMercadoPagoServer`. Pendiente configurar `SUPABASE_SERVICE_ROLE_KEY` y `MP_WEBHOOK_SECRET` en Vercel.
- Seguridad Frontend (`js/app.js`, `js/supabase.js`, `index.html`): `esUrlSegura()` bloquea `data:image/svg+xml`; XSS sanitizado en pedidos, previews, comprobantes y moldes gratis; comprobantes limitados a 15 MB y extensiones/MIME seguros; checkout MP aborta con alerta sin vaciar el carrito si falla el registro en Supabase o `/api/crear-preferencia`; sesión admin en `sessionStorage` con `verificarSesionAdminRealAsync()`.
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
