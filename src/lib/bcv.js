// Tasa oficial BCV desde fuentes públicas gratuitas (con respaldo).
export async function fetchTasaBCV() {
  const fuentes = [
    async () => {
      const r = await fetch('https://ve.dolarapi.com/v1/dolares/oficial');
      const j = await r.json();
      return { tasa: Number(j.promedio), fecha: j.fechaActualizacion, fuente: 'BCV (dolarapi)' };
    },
    async () => {
      const r = await fetch('https://pydolarve.org/api/v2/dollar?page=bcv&monitor=usd');
      const j = await r.json();
      return { tasa: Number(j.price), fecha: j.last_update, fuente: 'BCV (pydolarve)' };
    }
  ];
  for (const f of fuentes) {
    try {
      const out = await f();
      if (out.tasa > 0) return out;
    } catch { /* siguiente fuente */ }
  }
  throw new Error('No se pudo consultar la tasa BCV. Ingrésala manualmente.');
}

// Pesos colombianos por dólar (fuentes públicas gratuitas, con respaldo).
export async function fetchTasaCOP() {
  const fuentes = [
    async () => {
      const j = await (await fetch('https://co.dolarapi.com/v1/cotizaciones/usd')).json();
      return { tasa: Number(j.venta || j.compra), fecha: j.fechaActualizacion, fuente: 'Dólar en Colombia (dolarapi)' };
    },
    async () => {
      const j = await (await fetch('https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=1&$order=vigenciadesde%20DESC')).json();
      return { tasa: Number(j[0]?.valor), fecha: j[0]?.vigenciadesde, fuente: 'TRM Banco de la República' };
    },
    async () => {
      const j = await (await fetch('https://open.er-api.com/v6/latest/USD')).json();
      return { tasa: Number(j.rates?.COP), fecha: j.time_last_update_utc, fuente: 'ExchangeRate-API' };
    }
  ];
  for (const f of fuentes) {
    try {
      const out = await f();
      if (out.tasa > 1000) return out;
    } catch { /* siguiente fuente */ }
  }
  throw new Error('No se pudo consultar la tasa del peso. Ingrésala manualmente.');
}
