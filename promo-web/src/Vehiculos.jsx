import { useId } from 'react';
import { VEHICULOS } from './datos.js';

// Ilustraciones vectoriales propias de cada vehículo (vista lateral, carrocería blanca con la marca naranja).
// Se dibujan en un lienzo de 320×180; el suelo está en y≈160.

function Defs({ id }) {
  return (
    <defs>
      <linearGradient id={`body${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#eef1f7" /><stop offset="1" stopColor="#c8cfdd" />
      </linearGradient>
      <linearGradient id={`glass${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#456aa8" /><stop offset=".45" stopColor="#14264f" /><stop offset="1" stopColor="#0a1530" />
      </linearGradient>
      <linearGradient id={`or${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffb347" /><stop offset=".5" stopColor="#ff8a00" /><stop offset="1" stopColor="#e35d04" />
      </linearGradient>
      <linearGradient id={`navy${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#24439a" /><stop offset="1" stopColor="#0a1a3d" />
      </linearGradient>
      <radialGradient id={`tire${id}`} cx=".5" cy=".45" r=".6">
        <stop offset="0" stopColor="#4a505c" /><stop offset=".7" stopColor="#1e2129" /><stop offset="1" stopColor="#0d0f13" />
      </radialGradient>
      <radialGradient id={`rim${id}`} cx=".4" cy=".35" r=".7">
        <stop offset="0" stopColor="#ffffff" /><stop offset=".6" stopColor="#c3cad8" /><stop offset="1" stopColor="#7f8aa1" />
      </radialGradient>
      <radialGradient id={`shadow${id}`} cx=".5" cy=".5" r=".5">
        <stop offset="0" stopColor="#000" stopOpacity=".38" /><stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

function Rueda({ x, y = 140, r = 21, id }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={`url(#tire${id})`} />
      <circle cx={x} cy={y} r={r * 0.56} fill={`url(#rim${id})`} />
      {[0, 72, 144, 216, 288].map((a) => (
        <line key={a} x1={x} y1={y} x2={x + Math.cos((a * Math.PI) / 180) * r * 0.5} y2={y + Math.sin((a * Math.PI) / 180) * r * 0.5} stroke="#8590a6" strokeWidth="2.2" strokeLinecap="round" />
      ))}
      <circle cx={x} cy={y} r={r * 0.17} fill="#2b2f38" />
    </g>
  );
}

const Arco = ({ x, y = 138, r = 27 }) => <path d={`M${x - r} ${y} A${r} ${r} 0 0 1 ${x + r} ${y} Z`} fill="#0b1226" />;
const Sombra = ({ id, x = 160, w = 150 }) => <ellipse cx={x} cy="161" rx={w} ry="10" fill={`url(#shadow${id})`} />;

function MBadge({ x, y, s = 1, id }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="0" y="0" width="30" height="22" rx="5" fill={`url(#or${id})`} />
      <path d="M6 17 V5.5 L10.5 5.5 L15 11.5 L19.5 5.5 L24 5.5 V17 H20 V11 L15 17 L10 11 V17 Z" fill="#fff" />
    </g>
  );
}
const Rayas = ({ x, y, c = '#ff8a00' }) => (
  <g stroke={c} strokeWidth="3.2" strokeLinecap="round">
    <line x1={x} y1={y} x2={x + 22} y2={y} /><line x1={x + 6} y1={y + 7} x2={x + 22} y2={y + 7} /><line x1={x + 12} y1={y + 14} x2={x + 22} y2={y + 14} />
  </g>
);

function Carro({ id }) {
  return (
    <g>
      <Sombra id={id} w={140} />
      <Arco x={86} /><Arco x={244} />
      <path d="M30 136 L30 113 Q32 101 48 99 L94 96 Q114 66 152 62 L200 62 Q222 63 242 90 L270 97 Q292 101 296 116 L296 131 Q296 138 288 138 L30 138 Z" fill={`url(#body${id})`} stroke="#aab3c6" strokeWidth="1.2" />
      <Arco x={86} y={139} r={25} /><Arco x={244} y={139} r={25} />
      <path d="M104 95 Q120 73 152 70 L170 70 L170 95 Z" fill={`url(#glass${id})`} />
      <path d="M178 70 L199 70 Q215 71 232 94 L178 95 Z" fill={`url(#glass${id})`} />
      <path d="M112 90 Q124 77 146 74" stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M36 115 L292 117 L292 123 L34 122 Z" fill={`url(#or${id})`} />
      <line x1="173" y1="72" x2="173" y2="134" stroke="#b3bccd" strokeWidth="1.4" />
      <rect x="150" y="102" width="14" height="3.4" rx="1.7" fill="#9aa4b8" /><rect x="196" y="102" width="14" height="3.4" rx="1.7" fill="#9aa4b8" />
      <path d="M282 104 Q292 106 294 112 L282 112 Z" fill="#fff6c9" stroke="#e6c85a" strokeWidth=".8" />
      <rect x="30" y="104" width="7" height="8" rx="2" fill="#e5322d" />
      <MBadge x={116} y={124} s={0.55} id={id} />
      <Rueda x={86} id={id} /><Rueda x={244} id={id} />
    </g>
  );
}

function Pickup({ id }) {
  return (
    <g>
      <Sombra id={id} w={146} />
      <rect x="40" y="76" width="22" height="24" rx="3" fill={`url(#or${id})`} stroke="#c45000" strokeWidth=".8" />
      <rect x="64" y="70" width="30" height="30" rx="3" fill={`url(#or${id})`} stroke="#c45000" strokeWidth=".8" />
      <MBadge x={68} y={78} s={0.72} id={id} />
      <rect x="96" y="82" width="26" height="18" rx="3" fill="#d39a5a" stroke="#a87035" strokeWidth=".8" />
      <path d="M22 136 L22 99 L134 99 L140 64 Q142 57 151 57 L210 57 Q223 57 233 72 L247 94 L284 100 Q298 104 300 117 L300 131 Q300 138 292 138 L22 138 Z" fill={`url(#body${id})`} stroke="#aab3c6" strokeWidth="1.2" />
      <Arco x={72} y={139} r={27} /><Arco x={250} y={139} r={27} />
      <path d="M149 65 L186 65 L186 94 L147 94 Z" fill={`url(#glass${id})`} />
      <path d="M192 65 L208 65 Q216 65 222 74 L235 94 L192 94 Z" fill={`url(#glass${id})`} />
      <line x1="134" y1="99" x2="134" y2="134" stroke="#b3bccd" strokeWidth="1.4" />
      <line x1="189" y1="66" x2="189" y2="134" stroke="#b3bccd" strokeWidth="1.4" />
      <path d="M26 112 L296 114 L296 121 L26 120 Z" fill={`url(#or${id})`} />
      <path d="M287 104 Q296 107 298 113 L287 113 Z" fill="#fff6c9" stroke="#e6c85a" strokeWidth=".8" />
      <rect x="22" y="103" width="6" height="9" rx="2" fill="#e5322d" />
      <rect x="160" y="100" width="13" height="3.4" rx="1.7" fill="#9aa4b8" />
      <Rueda x={72} r={23} id={id} /><Rueda x={250} r={23} id={id} />
    </g>
  );
}

function Van({ id }) {
  return (
    <g>
      <Sombra id={id} w={146} />
      <path d="M22 136 L22 70 Q22 50 44 50 L212 50 Q228 50 240 63 L264 92 L288 99 Q300 104 300 118 L300 131 Q300 138 292 138 L22 138 Z" fill={`url(#body${id})`} stroke="#aab3c6" strokeWidth="1.2" />
      <Arco x={70} y={139} r={26} /><Arco x={248} y={139} r={26} />
      <path d="M216 59 Q228 59 236 69 L254 93 L216 93 Z" fill={`url(#glass${id})`} />
      <rect x="160" y="59" width="46" height="30" rx="5" fill={`url(#glass${id})`} />
      <path d="M222 66 L232 76" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
      <line x1="210" y1="56" x2="210" y2="134" stroke="#b3bccd" strokeWidth="1.4" />
      <line x1="154" y1="56" x2="154" y2="134" stroke="#c6cddb" strokeWidth="1" />
      <Rayas x={44} y={78} />
      <MBadge x={74} y={68} s={1.25} id={id} />
      <path d="M26 112 L296 114 L296 120 L26 119 Z" fill={`url(#or${id})`} />
      <path d="M289 104 Q298 107 299 113 L289 113 Z" fill="#fff6c9" stroke="#e6c85a" strokeWidth=".8" />
      <rect x="22" y="100" width="6" height="10" rx="2" fill="#e5322d" />
      <rect x="226" y="98" width="13" height="3.4" rx="1.7" fill="#9aa4b8" />
      <Rueda x={70} id={id} /><Rueda x={248} id={id} />
    </g>
  );
}

function Camion({ id }) {
  return (
    <g>
      <Sombra id={id} w={150} />
      <rect x="20" y="128" width="200" height="10" fill="#1d2433" />
      <rect x="14" y="30" width="196" height="100" rx="6" fill={`url(#body${id})`} stroke="#aab3c6" strokeWidth="1.2" />
      <rect x="14" y="30" width="196" height="12" rx="6" fill="#dfe4ee" />
      <path d="M20 104 L204 104 L204 112 L20 112 Z" fill={`url(#or${id})`} />
      <Rayas x={30} y={62} />
      <MBadge x={60} y={52} s={1.35} id={id} />
      <text x="106" y="76" fontFamily="Sora Variable, Inter Variable, sans-serif" fontWeight="800" fontSize="17" fill="#0a1a3d">Mandaditos</text>
      <text x="107" y="92" fontFamily="Inter Variable, sans-serif" fontWeight="600" fontSize="9" fill="#e35d04">MUDANZAS · FLETES</text>
      <path d="M212 136 L212 62 Q212 54 220 54 L254 54 Q265 54 271 65 L286 95 Q300 100 302 114 L302 131 Q302 138 294 138 L212 138 Z" fill={`url(#body${id})`} stroke="#aab3c6" strokeWidth="1.2" />
      <path d="M220 62 L252 62 Q259 62 263 69 L276 94 L220 94 Z" fill={`url(#glass${id})`} />
      <path d="M215 112 L298 114 L298 121 L215 120 Z" fill={`url(#or${id})`} />
      <path d="M291 102 Q300 105 301 112 L291 112 Z" fill="#fff6c9" stroke="#e6c85a" strokeWidth=".8" />
      <Arco x={60} y={139} r={25} /><Arco x={108} y={139} r={25} /><Arco x={262} y={139} r={26} />
      <Rueda x={60} id={id} /><Rueda x={108} id={id} /><Rueda x={262} id={id} />
    </g>
  );
}

function Autobus({ id }) {
  return (
    <g>
      <Sombra id={id} w={155} />
      <rect x="40" y="30" width="90" height="10" rx="4" fill="#cdd4e1" />
      <path d="M10 134 L10 50 Q10 38 24 38 L282 38 Q298 38 302 54 L306 96 L306 131 Q306 138 298 138 L10 138 Z" fill={`url(#body${id})`} stroke="#aab3c6" strokeWidth="1.2" />
      {[18, 52, 86, 120, 154, 188, 222].map((x) => <rect key={x} x={x} y="50" width="29" height="36" rx="4" fill={`url(#glass${id})`} />)}
      <path d="M284 48 Q296 50 299 62 L302 92 L284 92 Z" fill={`url(#glass${id})`} />
      <rect x="256" y="48" width="24" height="84" rx="3" fill={`url(#glass${id})`} />
      <line x1="268" y1="50" x2="268" y2="130" stroke="#7d8aa6" strokeWidth="1.2" />
      <path d="M10 96 Q90 88 160 96 T306 96 L306 106 Q230 112 160 106 T10 106 Z" fill={`url(#or${id})`} />
      <text x="26" y="124" fontFamily="Sora Variable, Inter Variable, sans-serif" fontWeight="800" fontSize="12" fill="#0a1a3d">MANDADITOS</text>
      <text x="124" y="124" fontFamily="Inter Variable, sans-serif" fontWeight="600" fontSize="8.5" fill="#e35d04">VIAJES ESPECIALES</text>
      <path d="M296 110 Q305 111 306 118 L296 118 Z" fill="#fff6c9" stroke="#e6c85a" strokeWidth=".8" />
      <Arco x={68} y={139} r={26} /><Arco x={226} y={139} r={26} />
      <Rueda x={68} id={id} /><Rueda x={226} id={id} />
    </g>
  );
}

function Moto({ id }) {
  return (
    <g>
      <Sombra id={id} w={120} />
      <path d="M62 140 A30 30 0 0 1 118 132" stroke="#0a1a3d" strokeWidth="7" fill="none" strokeLinecap="round" />
      <Rueda x={90} r={22} id={id} />
      <Rueda x={236} r={22} id={id} />
      <line x1="222" y1="92" x2="236" y2="140" stroke="#3a4152" strokeWidth="7" strokeLinecap="round" />
      <path d="M66 120 Q70 98 108 95 L172 97 Q182 99 178 110 L160 127 L88 128 Q70 128 66 120 Z" fill={`url(#or${id})`} />
      <path d="M100 94 Q122 82 162 87 L170 97 L104 99 Z" fill={`url(#navy${id})`} />
      <path d="M150 128 L204 128 L210 118 L158 118 Z" fill="#1d2a4d" />
      <path d="M196 127 Q204 92 214 70 L228 64 Q234 92 226 118 L214 132 Z" fill={`url(#or${id})`} />
      <path d="M216 70 L230 52 L244 50" stroke="#1d2433" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="244" cy="49" r="4" fill="#1d2433" />
      <ellipse cx="229" cy="76" rx="5" ry="7" fill="#fff6c9" stroke="#e6c85a" strokeWidth="1" />
      <path d="M60 46 Q60 38 68 38 L126 38 Q134 38 134 46 L134 88 Q134 94 128 94 L66 94 Q60 94 60 88 Z" fill={`url(#or${id})`} stroke="#c45000" strokeWidth="1" />
      <rect x="60" y="38" width="74" height="9" rx="4" fill="#ffb347" />
      <path d="M80 82 V56 L89 56 L97 68 L105 56 L114 56 V82 H106 V69 L97 81 L88 69 V82 Z" fill="#fff" />
      <Rayas x={30} y={56} />
      <rect x="66" y="112" width="10" height="5" rx="2" fill="#e5322d" />
    </g>
  );
}

function MotoCarga({ id }) {
  return (
    <g>
      <Sombra id={id} w={140} />
      <rect x="30" y="54" width="34" height="26" rx="3" fill={`url(#or${id})`} stroke="#c45000" strokeWidth=".8" />
      <rect x="68" y="46" width="40" height="34" rx="3" fill="#d39a5a" stroke="#a87035" strokeWidth=".8" />
      <path d="M68 60 H108 M88 46 V80" stroke="#a87035" strokeWidth="1" />
      <rect x="112" y="58" width="44" height="22" rx="3" fill={`url(#or${id})`} stroke="#c45000" strokeWidth=".8" />
      <MBadge x={121} y={61} s={0.6} id={id} />
      <path d="M22 78 L170 78 L170 124 Q170 128 166 128 L26 128 Q22 128 22 124 Z" fill={`url(#body${id})`} stroke="#aab3c6" strokeWidth="1.2" />
      <path d="M22 78 L170 78 L170 86 L22 86 Z" fill="#cfd6e3" />
      {[50, 80, 110, 140].map((x) => <line key={x} x1={x} y1="88" x2={x} y2="126" stroke="#c3cad8" strokeWidth="1.2" />)}
      <path d="M26 104 L166 104 L166 112 L26 112 Z" fill={`url(#or${id})`} />
      <text x="40" y="100" fontFamily="Sora Variable, Inter Variable, sans-serif" fontWeight="800" fontSize="11" fill="#0a1a3d">MOTO CARGA</text>
      <rect x="160" y="122" width="48" height="8" rx="3" fill="#1d2433" />
      <Arco x={84} y={140} r={26} />
      <Rueda x={84} r={21} id={id} />
      <Rueda x={248} r={21} id={id} />
      <line x1="232" y1="90" x2="248" y2="140" stroke="#3a4152" strokeWidth="7" strokeLinecap="round" />
      <path d="M172 112 Q180 92 212 90 L224 104 L196 124 L176 124 Z" fill={`url(#or${id})`} />
      <path d="M168 98 Q182 88 204 90 L206 98 L172 102 Z" fill={`url(#navy${id})`} />
      <path d="M210 124 Q216 92 226 72 L238 68 Q242 94 236 118 L226 130 Z" fill={`url(#or${id})`} />
      <path d="M228 72 L240 56 L254 54" stroke="#1d2433" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="240" cy="80" rx="5" ry="7" fill="#fff6c9" stroke="#e6c85a" strokeWidth="1" />
    </g>
  );
}

const DIBUJOS = { carro: Carro, camioneta: Pickup, van: Van, camion: Camion, autobus: Autobus, moto: Moto, moto_carga: MotoCarga };

export function VehiculoArt({ id, className, title }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const D = DIBUJOS[id] || Carro;
  return (
    <svg viewBox="0 0 320 180" className={className} role="img" aria-label={title || VEHICULOS[id]?.nombre}>
      <Defs id={uid} />
      <D id={uid} />
    </svg>
  );
}

