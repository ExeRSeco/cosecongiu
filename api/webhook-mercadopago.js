// Vercel Serverless Function: Webhook de Notificaciones de Mercado Pago (IPN)
// Protección: Verificación de firma criptográfica HMAC-SHA256 (x-signature) y consulta directa a API oficial

const crypto = require("crypto");
const {
  procesarAprobacionMercadoPagoServer,
  obtenerUrlTiendaSegura,
  aplicarCorsSeguro,
  verificarRateLimitIp,
  SUPABASE_URL_DEFAULT,
  fetchConTimeout
} = require("./enviar-email");

/**
 * Valida la firma criptográfica x-signature enviada por Mercado Pago.
 * Si la variable MP_WEBHOOK_SECRET está configurada, asegura que la notificación provenga legítimamente de MP.
 */
function validarFirmaMercadoPago(req, dataId) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) {
    if (process.env.VERCEL_ENV === "production") {
      console.warn("[Webhook MP] RECOMENDACIÓN DE SEGURIDAD: MP_WEBHOOK_SECRET no está configurado en Vercel.");
    }
    return true;
  }

  const signatureHeader = req.headers["x-signature"];
  const xRequestId = req.headers["x-request-id"];

  if (!signatureHeader) {
    console.warn("[Webhook MP] Firma rechazada: Falta encabezado x-signature.");
    return false;
  }

  // Desglosar campos ts y v1 del encabezado (ej. ts=1700000000,v1=bc63...)
  const parts = {};
  signatureHeader.split(",").forEach(item => {
    const [k, v] = item.split("=");
    if (k && v) parts[k.trim()] = v.trim();
  });

  const ts = parts.ts;
  const v1 = parts.v1;

  if (!ts || !v1) {
    console.warn("[Webhook MP] Firma rechazada: Encabezado x-signature no contiene ts o v1.");
    return false;
  }

  // Plantilla oficial de datos de Mercado Pago: id:[data.id];request-id:[x-request-id];ts:[ts];
  const manifest = `id:${dataId || ""};request-id:${xRequestId || ""};ts:${ts};`;
  const hmac = crypto.createHmac("sha256", secret).update(manifest).digest("hex");

  // Comparación en tiempo constante para mitigar ataques de temporización (timing attacks)
  const hmacBuf = Buffer.from(hmac, "utf8");
  const v1Buf = Buffer.from(v1, "utf8");

  if (hmacBuf.length !== v1Buf.length || !crypto.timingSafeEqual(hmacBuf, v1Buf)) {
    console.warn("[Webhook MP] Firma criptográfica inválida para el evento recibido.");
    return false;
  }

  return true;
}

module.exports = async (req, res) => {
  aplicarCorsSeguro(req, res, "GET,POST,OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (!verificarRateLimitIp(req, 60, "webhook-mp")) {
    return res.status(429).json({ error: "Demasiadas solicitudes al webhook." });
  }

  // Credenciales activas exclusivamente desde variables de entorno seguras
  const mpAccessToken = process.env.MP_ACCESS_TOKEN;
  const supabaseUrl = process.env.SUPABASE_URL || SUPABASE_URL_DEFAULT;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!mpAccessToken) {
    console.error("[Webhook MP] Error: MP_ACCESS_TOKEN no está configurado en las variables de entorno.");
    return res.status(500).json({ error: "Configuración incompleta en el servidor (MP_ACCESS_TOKEN ausente)." });
  }

  if (!supabaseKey) {
    console.error("[Webhook MP] Error: Credencial de Supabase no configurada (SUPABASE_SERVICE_ROLE_KEY o SUPABASE_ANON_KEY requerida).");
    return res.status(500).json({ error: "Configuración incompleta en el servidor (Supabase Key ausente)." });
  }

  try {
    const query = req.query || {};
    const body = req.body || {};
    const type = query.type || query.topic || body.type || body.topic;
    const paymentId = query["data.id"] || query.id || (body.data && body.data.id) || body.id;

    console.log("[Webhook MP] Evento recibido:", { type, paymentId });

    // Verificación criptográfica de firma (si MP_WEBHOOK_SECRET está configurado)
    if (!validarFirmaMercadoPago(req, paymentId)) {
      return res.status(401).json({ error: "Firma de webhook inválida o no autorizada." });
    }

    if (paymentId && !/^\d+$/.test(String(paymentId).trim())) {
      return res.status(400).json({ error: "Formato de paymentId inválido." });
    }

    if (paymentId && (type === "payment" || !type)) {
      // 1. Consultamos el estado fáctico del pago directamente en la API oficial de Mercado Pago
      const pagoRes = await fetchConTimeout(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(String(paymentId).trim())}`, {
        headers: {
          "Authorization": `Bearer ${mpAccessToken}`
        }
      });

      if (pagoRes.ok) {
        const pago = await pagoRes.json();
        console.log("[Webhook MP] Detalle del cobro:", {
          id: pago.id,
          estado: pago.status,
          referencia: pago.external_reference,
          monto: pago.transaction_amount
        });

        // 2. Si el pago fue acreditado y aprobado, validar monto real, actualizar pedido en Supabase y enviar email
        if (pago.status === "approved" && pago.external_reference) {
          const codigoPedido = pago.external_reference;
          const urlTienda = obtenerUrlTiendaSegura(req);

          const resultadoMp = await procesarAprobacionMercadoPagoServer({
            supabaseUrl,
            supabaseKey,
            codigoPedido,
            numeroOperacion: String(pago.id),
            montoPagado: Number(pago.transaction_amount),
            monedaPagada: pago.currency_id || "ARS",
            urlTienda
          });

          console.log(`[Webhook MP] Resultado para ${codigoPedido}:`, resultadoMp);
        }
      } else {
        console.warn("[Webhook MP] No se pudo consultar pago en MP:", pagoRes.status);
      }
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("[Webhook MP Error]", err);
    return res.status(200).json({ ok: false, error: "Error procesando notificación." });
  }
};

