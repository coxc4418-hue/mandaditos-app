// Datos de contacto de la promo. Al cambiar algo aquí: npm run deploy.
// WhatsApp en formato internacional, solo dígitos (ej.: 584141234567). Vacío = los botones abren la app.
export const WHATSAPP = '';
export const MENSAJE = '¡Hola Mandaditos! 👋 Vi su página y quiero pedir un servicio.';
export const APP_URL = 'https://mandaditos-ve.web.app';
export const INSTAGRAM = '';

export const waUrl = (texto = MENSAJE) =>
  WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}` : APP_URL;
