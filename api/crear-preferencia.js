// Vercel Serverless Function: Creación de Preferencia de Pago en Mercado Pago
// Protección: Rate limiting por IP y validación de precios oficial contra base de datos Supabase

const {
  obtenerUrlTiendaSegura,
  aplicarCorsSeguro,
  verificarRateLimitIp,
  SUPABASE_URL_DEFAULT,
  fetchConTimeout
} = require("./enviar-email");

module.exports = async (req, res) => {
  // Configuración de cabeceras CORS restringidas a orígenes válidos de la tienda
  aplicarCorsSeguro(req, res, "GET,OPTIONS,POST");

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido. Utiliza POST." });
  }

  // Rate Limiting anti-abuso (máximo 20 preferencias por IP por minuto)
  if (!verificarRateLimitIp(req, 20, "crear-preferencia")) {
    return res.status(429).json({ error: "Demasiadas solicitudes. Por favor espera un momento antes de volver a intentar." });
  }

  try {
    const { codigoPedido, cliente, items } = req.body || {};

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "El pedido no contiene ítems para cobrar." });
    }

    // Token oficial de producción de Mercado Pago desde variables de entorno
    const mpAccessToken = process.env.MP_ACCESS_TOKEN;
    if (!mpAccessToken) {
      console.error("[Crear Preferencia] Error: MP_ACCESS_TOKEN no está configurado en las variables de entorno del servidor.");
      return res.status(500).json({ error: "La pasarela de pagos no está configurada en el servidor." });
    }

    // URL base validada contra lista blanca de dominios de la tienda
    const siteUrl = obtenerUrlTiendaSegura(req);

    // Validación y mapeo seguro de ítems del molde al formato requerido por Mercado Pago
    const preferenceItems = [];
    for (const item of items) {
      const precioUnitario = Number(item.precio);
      const cantidad = parseInt(item.cantidad, 10);

      // Verificación de integridad: precios y cantidades válidas
      if (isNaN(precioUnitario) || precioUnitario <= 0) {
        return res.status(400).json({ error: `El producto "${String(item.nombre || 'Molde')}" tiene un precio inválido.` });
      }

      if (isNaN(cantidad) || cantidad < 1 || cantidad > 50) {
        return res.status(400).json({ error: `La cantidad solicitada para "${String(item.nombre || 'Molde')}" no es válida.` });
      }

      preferenceItems.push({
        id: String(item.id || "molde").replace(/[^\w-]/g, "").slice(0, 50),
        title: String(item.nombre || "Molde Digital en PDF").replace(/[\r\n]/g, " ").trim().slice(0, 250),
        description: "Molde de costura descargable en PDF con guía y video",
        quantity: cantidad,
        unit_price: Math.round(precioUnitario),
        currency_id: "ARS"
      });
    }

    // Validación y recálculo ESTRICTO contra Supabase (nunca aceptar precios no verificados del cliente)
    const supabaseUrl = process.env.SUPABASE_URL || SUPABASE_URL_DEFAULT;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return res.status(500).json({ error: "Error de configuración del servidor al validar el catálogo." });
    }

    const idsNumericos = preferenceItems
      .map(i => i.id)
      .filter(id => /^\d+$/.test(id) && Number(id) > 0);

    if (idsNumericos.length !== preferenceItems.length) {
      return res.status(400).json({ error: "Uno o más identificadores de molde son inválidos." });
    }

    try {
      const baseUrl = supabaseUrl.replace(/\/+$/, "");
      const idsQuery = idsNumericos.join(",");
      const resProd = await fetchConTimeout(`${baseUrl}/rest/v1/productos?id=in.(${idsQuery})&select=id,nombre,precio,en_promo,precio_promo,es_gratuito`, {
        headers: {
          "apikey": supabaseKey,
          "Authorization": `Bearer ${supabaseKey}`
        }
      });

      if (!resProd.ok) {
        console.error(`[Crear Preferencia] Supabase rechazó la consulta de catálogo (HTTP ${resProd.status}).`);
        return res.status(503).json({ error: "No se pudo verificar los precios oficiales en este momento." });
      }

      const dbProducts = await resProd.json();
      const dbMap = new Map();
      (dbProducts || []).forEach(p => dbMap.set(String(p.id), p));

      for (const item of preferenceItems) {
        const prodDb = dbMap.get(String(item.id));
        if (!prodDb) {
          return res.status(400).json({ error: `El producto ID "${item.id}" no existe en el catálogo oficial.` });
        }

        const esGratisDb = Boolean(prodDb.es_gratuito) || Number(prodDb.precio) <= 0;
        const precioOficial = esGratisDb
          ? 0
          : Math.round(
            (prodDb.en_promo && Number(prodDb.precio_promo) > 0)
              ? Number(prodDb.precio_promo)
              : Number(prodDb.precio)
          );

        if (precioOficial <= 0) {
          return res.status(400).json({ error: `El molde "${prodDb.nombre || item.id}" es gratuito y no requiere pago por Mercado Pago.` });
        }

        // Forzar siempre el título y precio oficial registrados en la base de datos
        item.title = String(prodDb.nombre || item.title).replace(/[\r\n]/g, " ").trim().slice(0, 250);
        if (item.unit_price !== precioOficial) {
          console.info(`[Crear Preferencia] Sincronizando precio oficial para molde ID ${item.id}: $${precioOficial} (enviado: $${item.unit_price})`);
          item.unit_price = precioOficial;
        }
      }

      // Si existe SERVICE_ROLE_KEY y viene codigoPedido, comprobar también coincidencia y existencia de la orden en BD
      if (codigoPedido && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        const totalPreferencia = preferenceItems.reduce((acc, it) => acc + (it.unit_price * it.quantity), 0);
        const resPedCheck = await fetchConTimeout(
          `${baseUrl}/rest/v1/pedidos?codigo=eq.${encodeURIComponent(String(codigoPedido))}&select=id,total,estado`,
          {
            headers: {
              "apikey": supabaseKey,
              "Authorization": `Bearer ${supabaseKey}`
            }
          }
        );
        if (!resPedCheck.ok) {
          console.error(`[Crear Preferencia] Error consultando orden ${codigoPedido} (HTTP ${resPedCheck.status}).`);
          return res.status(503).json({ error: "No se pudo verificar el pedido registrado. Intenta nuevamente." });
        }
        const pedidosCheck = await resPedCheck.json();
        if (!Array.isArray(pedidosCheck) || pedidosCheck.length === 0) {
          console.warn(`[Seguridad MP] Intento de crear preferencia para pedido inexistente: ${codigoPedido}`);
          return res.status(404).json({ error: "El pedido no se registró correctamente en la base de datos. Intenta nuevamente." });
        }
        const pedReal = pedidosCheck[0];
        if (pedReal.estado === "completada") {
          return res.status(409).json({ error: "Este pedido ya fue completado anteriormente." });
        }
        if (Math.abs(Math.round(Number(pedReal.total || 0)) - totalPreferencia) > 1) {
          console.warn(`[Seguridad MP] Discrepancia de total para ${codigoPedido}: preferencia=${totalPreferencia} vs orden=${pedReal.total}`);
          return res.status(400).json({ error: "Los ítems enviados no coinciden con el total del pedido registrado." });
        }
      }
    } catch (errSupabase) {
      console.error("[Crear Preferencia] Error verificando precios en Supabase:", errSupabase.message);
      return res.status(503).json({ error: "Error de conexión al validar precios oficiales. Intenta nuevamente." });
    }

    const payerEmail = (cliente && cliente.email && cliente.email.includes("@")) 
      ? cliente.email.trim().toLowerCase() 
      : "comprador@email.com";

    const payerNombre = (cliente && cliente.nombre) ? cliente.nombre.trim().slice(0, 80) : "Cliente";

    const codigo = String(codigoPedido || `ORD-${Date.now()}`);

    const payload = {
      items: preferenceItems,
      payer: {
        name: payerNombre,
        email: payerEmail
      },
      back_urls: {
        success: `${siteUrl}/?mp_status=approved&orden=${encodeURIComponent(codigo)}`,
        pending: `${siteUrl}/?mp_status=pending&orden=${encodeURIComponent(codigo)}`,
        failure: `${siteUrl}/?mp_status=failure&orden=${encodeURIComponent(codigo)}`
      },
      auto_return: "approved",
      external_reference: codigo,
      notification_url: `${siteUrl}/api/webhook-mercadopago`,
      statement_descriptor: "COSE CON GIU"
    };

    const mpResponse = await fetchConTimeout("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${mpAccessToken}`
      },
      body: JSON.stringify(payload)
    });

    const data = await mpResponse.json();

    if (!mpResponse.ok) {
      console.error("[Mercado Pago Error]", data);
      return res.status(mpResponse.status).json({
        error: "Error al generar la preferencia en Mercado Pago."
      });
    }

    return res.status(200).json({
      id: data.id,
      init_point: data.init_point,
      sandbox_init_point: data.sandbox_init_point
    });
  } catch (error) {
    console.error("[Crear Preferencia Error]", error);
    return res.status(500).json({
      error: "Error interno al comunicarse con Mercado Pago."
    });
  }
};

