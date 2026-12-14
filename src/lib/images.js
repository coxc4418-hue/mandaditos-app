// Las fotos se guardan comprimidas dentro de Firestore (plan gratuito sin Storage).
export function compressImage(file, { max = 1100, quality = 0.72, limitKB = 380 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) return reject(new Error('El archivo debe ser una imagen'));
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width: w, height: h } = img;
      const s = Math.min(1, max / Math.max(w, h));
      w = Math.round(w * s); h = Math.round(h * s);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      let q = quality;
      let out = c.toDataURL('image/jpeg', q);
      while (out.length * 0.75 > limitKB * 1024 && q > 0.35) { q -= 0.08; out = c.toDataURL('image/jpeg', q); }
      resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen')); };
    img.src = url;
  });
}
