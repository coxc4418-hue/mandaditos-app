# Mandaditos

**Compras • Envíos • Entregas · Carga y viajes especiales** en Puerto Ayacucho y todo el estado Amazonas.
RIF J-50890548-2 · Av. Perimetral (Av. Transversal), frente a la U.E.N. Félix Solano, Sector El Escondido I, Parroquia Luis Alberto Gómez, Puerto Ayacucho, Amazonas, ZP 7101.

- Web / PWA: **https://mandaditos-ve.web.app**
- Panel del equipo: **https://mandaditos-ve.web.app/admin**
- Conductores: **https://mandaditos-ve.web.app/entrar?modo=conductor**
- APK: `APK/Mandaditos.apk` (clientes · com.mandaditos.app), `APK/Mandaditos-Panel.apk` (equipo · com.mandaditos.admin), `APK/Mandaditos-Conductor.apk` (conductores · com.mandaditos.conductor). Las tres cargan la web publicada: cada despliegue las actualiza sin reinstalar.
- Firebase: proyecto `mandaditos-amazonas` (plan gratuito Spark: Auth correo/contraseña + Firestore + Hosting; sin Functions ni Storage).
- Accesos y contraseñas: `ACCESOS_MANDADITOS.txt` (no se sube a git).

## Cómo funciona

1. **Cliente** (se registra solo): elige el servicio (Delivery, Envíos y encomiendas, Mandado personal, Carga y fletes, Traslados, Viajes especiales), marca dónde buscar y dónde entregar (solo lugares del estado Amazonas), el vehículo (moto, moto carga, carro, pick-up, van, camión 350, autobús), detalles, hora y forma de pago.
2. La solicitud cae al instante en la **bandeja del panel** con sonido, notificación y un **chat**. La asistente coordina precio, recogida, entrega y hora, y envía la **cotización** (USD + Bs a tasa BCV) que el cliente acepta o pide ajustar desde el chat.
3. La asistente **asigna un conductor** de la lista (o uno externo). El cliente ve nombre, foto, vehículo, placa y botón para llamar.
4. El **conductor** (cuenta creada por el equipo, entra con su cédula) ve el servicio en su app con mapa, ruta, referencias y datos del cliente, y marca *En camino → Recogido/en ruta → Completado*. Cliente y panel lo ven en vivo.
5. El cliente califica el servicio. Reportes, CSV, clientes y ajustes en el panel.

### Roles
| Rol | Cómo obtiene la cuenta | Qué puede hacer |
|---|---|---|
| Cliente | Se registra en la web/APK | Pedir, chatear, aceptar precio, reportar pago, cancelar antes de la salida, calificar |
| Conductor | **La crea el equipo** en *Conductores* (ficha completa del conductor y del vehículo, documentos, vencimientos) | Ver solo los servicios que le asignan, avanzar su estado, marcar disponibilidad, cambiar su contraseña |
| Asistente | La crea el administrador en *Ajustes → Equipo* | Bandeja, chat, cotizar, asignar, clientes, conductores, reportes |
| Administrador | `admin@mandaditos.app` o rol admin | Todo, más ajustes del negocio, equipo y bajas |

### Conductores
- Ficha: foto, cédula, teléfonos, nacimiento, dirección, licencia (grado y vencimiento), certificado médico, contacto de emergencia, pago móvil, zonas, horario y notas internas.
- Vehículo: tipo, marca, modelo, año, color, placa, seriales, capacidad, propiedad/titular, foto, seguro RCV y permiso con vencimientos.
- Documentos (fotos comprimidas en `conductores/{uid}/privado/documentos`): cédula, licencia, certificado médico, carnet de circulación, póliza RCV y otra foto del vehículo.
- Alertas de vencimiento 30 días antes (panel y app del conductor).
- Acceso: usuario = cédula (internamente `CEDULA@conductor.mandaditos.app`, resuelto vía `accesos/{cedula}`) o un correo real. Contraseña nueva desde la ficha (crea un acceso nuevo y mueve sus servicios activos), desactivar o dar de baja.

## Búsquedas solo en Amazonas
- Nomenclátor local (`src/data/lugares.json`, 446 lugares del estado) con resultados instantáneos y sin acentos.
- Photon/Nominatim limitados al rectángulo del estado y filtrados por el **contorno oficial** (`src/data/amazonas.json`): se excluyen Casuarito y Puerto Carreño (Colombia) y Caicara (Bolívar).
- El mapa no deja salir del estado y las reglas de Firestore rechazan puntos fuera de él.

## Desarrollo
```bash
npm install
npm run emulators                      # Auth 9099 + Firestore 8080 (proyecto demo-mandaditos)
node scripts/seed.mjs --emu            # cuentas, configuración y 4 conductores de ejemplo
VITE_EMU=1 npx vite                    # http://localhost:5173
```

## Pruebas
```bash
node scripts/test-unit.mjs       # 23 pruebas: zona Amazonas, buscador, precios, vencimientos
node scripts/test-rules.mjs      # 98 pruebas de seguridad de Firestore (con emuladores)
node scripts/e2e.mjs             # 16 pasos en Chrome: cliente, asistente y conductor (con emuladores + vite)
node scripts/responsive.mjs      # 11 pantallas en 320/375/414/768/1024/1440 px sin desbordes
node scripts/smoke-prod.mjs      # producción: portada y acceso de cada rol
```

## Despliegue
```bash
npm run deploy            # build + reglas + índices + hosting (cuenta tu-cuenta-firebase)
node scripts/seed.mjs     # solo la primera vez en producción (idempotente)
```

## APK
```bash
export JAVA_HOME="/c/Program Files/Android/Android Studio/jbr"
npx cap sync android && (cd android && ./gradlew assembleRelease)
(cd admin-android && npx cap sync android && cd android && ./gradlew assembleRelease)
(cd conductor-android && npx cap sync android && cd android && ./gradlew assembleRelease)
node scripts/android-assets.mjs   # íconos y splash (después de cap sync)
```
Firma: `APK/firma-respaldo/mandaditos-release.jks` + `keystore.properties` (copiados en cada `android/`). **Respáldalos**: sin ellos no se pueden publicar actualizaciones en Play Store. No están en git.

## Estructura
- `src/pages/cliente` — inicio, asistente de pedido en 5 pasos, chat del pedido, historial y perfil.
- `src/pages/admin` — bandeja con chat, pedidos, clientes, conductores, reportes y ajustes.
- `src/pages/conductor` — app del conductor.
- `src/lib` — Firebase, sesión, API, catálogos, geografía, avisos (sonido, vibración y notificaciones sin servidor), BCV.
- `firestore.rules` — permisos por rol y transiciones de estado válidas.

## Web Promocional (`promo-web/`)
Código fuente de la landing comercial publicada en **https://pidemandaditos.web.app** (React + Vite + Firebase Hosting).

```bash
cd promo-web
npm install
npm run build
```
