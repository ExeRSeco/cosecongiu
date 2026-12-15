// ====================================================================
// PLANTILLA DE VARIABLES DE ENTORNO PARA COSÉ CON GIU (SOLO CLIENTE)
// ====================================================================
// Para usar tus credenciales públicas de Supabase en desarrollo local:
// 1. Copia este archivo con el nombre 'js/env.js'
// 2. Reemplaza los valores con tu Project URL y Anon Key de Supabase
//    (Disponibles en: Supabase Dashboard -> Settings -> API)
// 3. Este archivo 'js/env.js' está excluido en .gitignore.
//
// IMPORTANTE DE SEGURIDAD:
// Nunca coloques secretos privados (MP_ACCESS_TOKEN, SUPABASE_SERVICE_ROLE_KEY,
// MP_WEBHOOK_SECRET, GMAIL_APP_PASSWORD) en el frontend. Esas claves van
// únicamente en Vercel Dashboard -> Settings -> Environment Variables.
// ====================================================================

window.__ENV = {
  SUPABASE_URL: "https://tu-proyecto.supabase.co",
  SUPABASE_ANON_KEY: "tu-anon-key-aqui",
  MP_PUBLIC_KEY: "APP_USR-..."
};
