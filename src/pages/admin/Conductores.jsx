import { useEffect, useMemo, useState } from 'react';
import {
  Plus, Pencil, Phone, MessageCircle, Truck, Camera, ImagePlus, X, Search, KeyRound, ShieldCheck, ShieldOff, AlertTriangle,
  UserRound, IdCard, CarFront, FileText, Copy, Trash2, Wand2
} from 'lucide-react';
import { Button, Field, Sheet, Empty, Toggle, Badge, Confirm, Segmented, Avatar, useAction, useToast, cx } from '../../components/ui.jsx';
import { VehiculoArt } from '../../components/Vehiculos.jsx';
import {
  watchConductores, crearConductor, guardarConductor, getDocsConductor, borrarConductor, nuevoAccesoConductor, enviarClaveConductor, DOMINIO_CONDUCTOR
} from '../../lib/api.js';
import { VEHICULOS, LICENCIAS, PROPIEDAD, VENCIMIENTOS, estadoVence, alertasConductor } from '../../lib/servicios.js';
import { compressImage } from '../../lib/images.js';
import { waLink, telLimpio, fecha, hace } from '../../lib/format.js';
import { useSession } from '../../lib/session.jsx';

const VACIO = {
  nombre: '', cedula: '', telefono: '', telefono2: '', email: '', fechaNac: '', direccion: '', sector: '',
  foto: '', fotoMini: '',
  licenciaGrado: '3ra', licenciaVence: '', certMedicoVence: '',
  emergencia: { nombre: '', parentesco: '', telefono: '' },
  pagoMovil: { banco: '', telefono: '', cedula: '' },
  vehiculo: { tipo: 'moto', marca: '', modelo: '', anio: '', color: '', placa: '', serialCarroceria: '', serialMotor: '', capacidad: '', propiedad: 'propio', titular: '', foto: '' },
  rcvAseguradora: '', rcvPoliza: '', rcvVence: '', trimestreVence: '',
  zonas: '', horario: '', notas: ''
};
const DOCS = [
  { k: 'fotoCedula', t: 'Cédula de identidad' },
  { k: 'fotoLicencia', t: 'Licencia de conducir' },
  { k: 'fotoCertMedico', t: 'Certificado médico' },
  { k: 'fotoCarnet', t: 'Carnet de circulación / título' },
  { k: 'fotoRCV', t: 'Póliza RCV' },
  { k: 'fotoVehiculo2', t: 'Vehículo (otro ángulo)' }
];
const TABS = [
  { value: 'conductor', label: 'Conductor' },
  { value: 'vehiculo', label: 'Vehículo' },
  { value: 'documentos', label: 'Documentos' },
  { value: 'acceso', label: 'Acceso' }
];
const clave = () => {
  const a = 'abcdefghjkmnpqrstuvwxyz'; const n = '23456789';
  return `${a[Math.floor(Math.random() * a.length)].toUpperCase()}${Array.from({ length: 4 }, () => a[Math.floor(Math.random() * a.length)]).join('')}${Array.from({ length: 3 }, () => n[Math.floor(Math.random() * n.length)]).join('')}`;
};
const vehTxt = (v = {}) => [v.marca, v.modelo, v.anio].filter(Boolean).join(' ') || VEHICULOS[v.tipo]?.nombre || '';
/** Texto para mover al conductor sus datos de acceso. */
const textoAcceso = (c, pass) => `Hola ${c.nombre.split(' ')[0]}, bienvenido a Mandaditos 🚀\n\nTu cuenta de conductor:\n• Usuario: ${c.acceso?.usuario || c.cedula}\n${pass ? `• Contraseña: ${pass}\n` : ''}\nEntra en la app Mandaditos (o https://mandaditos-ve.web.app/entrar) con tu cédula y esa contraseña. Ahí verás los servicios que te asignemos.`;

/** Conductores con cuenta propia: el equipo los registra con su ficha y la de su vehículo. */
export default function Conductores() {
  const { isAdmin } = useSession();
  const [lista, setLista] = useState(null);
  const [form, setForm] = useState(null); // { modo:'nuevo'|'editar', ficha, docs, id, acceso }
  const [ver, setVer] = useState(null);
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState('');
  useEffect(() => watchConductores(setLista), []);

  const filtrados = useMemo(() => (lista || []).filter((c) => {
    if (filtro === 'alertas') { if (!alertasConductor(c).length) return false; }
    else if (filtro === 'inactivos') { if (c.activo !== false) return false; }
    else if (filtro && c.vehiculo?.tipo !== filtro) return false;
    if (!q) return true;
    return `${c.nombre} ${c.cedula} ${c.telefono} ${c.vehiculo?.placa} ${vehTxt(c.vehiculo)}`.toLowerCase().includes(q.toLowerCase());
  }), [lista, q, filtro]);
  const nAlertas = (lista || []).filter((c) => alertasConductor(c).length).length;
  const activos = (lista || []).filter((c) => c.activo !== false);

  const abrirNuevo = () => setForm({ modo: 'nuevo', ficha: structuredClone(VACIO), docs: {}, acceso: { tipo: 'cedula', email: '', pass: clave() } });
  const abrirEditar = async (c) => {
    setVer(null);
    const { id, acceso, activo, disponible, servicios, creado, creadoPor, actualizado, cedulaNum, visto, ...ficha } = c; // eslint-disable-line no-unused-vars
    setForm({ modo: 'editar', id, c, ficha: { ...structuredClone(VACIO), ...ficha, emergencia: { ...VACIO.emergencia, ...ficha.emergencia }, pagoMovil: { ...VACIO.pagoMovil, ...ficha.pagoMovil }, vehiculo: { ...VACIO.vehiculo, ...ficha.vehiculo } }, docs: null, activo: activo !== false });
    const d = await getDocsConductor(id).catch(() => ({}));
    setForm((f) => (f && f.id === id ? { ...f, docs: d } : f));
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Conductores</h1>
        <span className="rounded-full surface-2 px-3 py-1 text-xs font-semibold text-ink-2">{activos.length} activos</span>
        <Button size="sm" icon={Plus} className="ml-auto" onClick={abrirNuevo} data-nuevo-conductor>Nuevo conductor</Button>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-ink-3">Cada conductor recibe una cuenta creada aquí (no se registran por su cuenta). Entra con su cédula y ve solo los servicios que le asignes.</p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative block sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre, cédula o placa" className="field h-11 py-2 pl-10 text-sm" />
        </label>
        <div className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto pb-1">
          {[['', 'Todos'], ...(nAlertas ? [['alertas', `⚠️ Vencimientos (${nAlertas})`]] : []), ...Object.values(VEHICULOS).map((v) => [v.id, v.corto]), ['inactivos', 'Inactivos']].map(([v, t]) => (
            <button key={v} type="button" onClick={() => setFiltro(v)} className={cx('shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold', filtro === v ? 'border-gold-500 bg-gold-500/10 text-gold-600' : 'border-line')}>{t}</button>
          ))}
        </div>
      </div>

      {lista === null ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-36" />)}</div> : filtrados.length === 0 ? (
        <Empty icon={Truck} title={lista.length ? 'Sin resultados' : 'Aún no hay conductores'} text={lista.length ? 'Prueba con otro filtro.' : 'Registra motorizados, choferes de pick-up, camiones y autobuses con su cuenta de acceso.'}
          action={!lista.length && <Button icon={Plus} onClick={abrirNuevo}>Registrar el primero</Button>} />
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {filtrados.map((c) => <Tarjeta key={c.id} c={c} onVer={() => setVer(c)} onEditar={() => abrirEditar(c)} />)}
        </div>
      )}

      <Ficha c={ver} onClose={() => setVer(null)} onEditar={() => abrirEditar(ver)} isAdmin={isAdmin} />
      <Formulario form={form} setForm={setForm} />
    </div>
  );
}

function Tarjeta({ c, onVer, onEditar }) {
  const al = alertasConductor(c);
  const v = c.vehiculo || {};
  return (
    <div className={cx('flex flex-col rounded-3xl border border-line surface p-4', c.activo === false && 'opacity-60')} data-conductor={c.cedula}>
      <button type="button" onClick={onVer} className="flex items-start gap-3 text-left">
        <span className="relative shrink-0">
          <Avatar name={c.nombre} src={c.fotoMini || c.foto} size={56} />
          {c.activo !== false && <span className={cx('absolute -bottom-0.5 -right-0.5 size-4 rounded-full border-2 border-[var(--surface)]', c.disponible === false ? 'bg-ink-3' : 'bg-ok')} title={c.disponible === false ? 'No disponible' : 'Disponible'} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-lg font-bold leading-tight">{c.nombre}</span>
          <span className="block truncate text-sm text-ink-2">{c.cedula} · {c.telefono}</span>
          <span className="mt-1 flex flex-wrap gap-1.5">
            <Badge tone="gold">{VEHICULOS[v.tipo]?.corto}</Badge>
            {c.activo === false ? <Badge tone="bad">Inactivo</Badge> : c.disponible === false ? <Badge tone="neutral">No disponible</Badge> : <Badge tone="ok">Disponible</Badge>}
          </span>
        </span>
        <span className="hidden h-14 w-20 shrink-0 min-[380px]:grid place-items-center overflow-hidden rounded-2xl surface-2">
          {v.foto ? <img src={v.foto} alt="" className="h-full w-full object-cover" /> : <VehiculoArt id={v.tipo} className="h-12 w-[72px]" />}
        </span>
      </button>
      <p className="mt-3 truncate text-sm"><b>{vehTxt(v)}</b>{v.color ? ` · ${v.color}` : ''}{v.placa ? <span className="ml-1.5 rounded-md border border-line px-1.5 py-px font-mono text-xs font-bold">{v.placa}</span> : null}</p>
      {al.length > 0 && (
        <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-bad/10 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-400">
          <AlertTriangle className="mt-px size-3.5 shrink-0" />{al.map((a) => `${a.t}: ${a.estado === 'vencido' ? 'venció' : 'vence pronto'}`).join(' · ')}
        </p>
      )}
      <div className="mt-auto flex items-center gap-1 pt-3">
        <span className="text-xs text-ink-3"><b className="text-ink">{c.servicios || 0}</b> servicios</span>
        <span className="ml-auto flex gap-1">
          {c.telefono && <a href={waLink(c.telefono)} target="_blank" rel="noreferrer" className="grid size-9 place-items-center rounded-full surface-2 text-emerald-600" aria-label="WhatsApp"><MessageCircle className="size-4" /></a>}
          {c.telefono && <a href={`tel:+${telLimpio(c.telefono)}`} className="grid size-9 place-items-center rounded-full surface-2" aria-label="Llamar"><Phone className="size-4" /></a>}
          <button type="button" onClick={onEditar} className="grid size-9 place-items-center rounded-full surface-2" aria-label="Editar"><Pencil className="size-4" /></button>
        </span>
      </div>
    </div>
  );
}

/** Vista completa del conductor (solo lectura) con acciones de acceso. */
function Ficha({ c, onClose, onEditar, isAdmin }) {
  const { staff } = useSession();
  const [docs, setDocs] = useState(null);
  const [zoom, setZoom] = useState(null);
  const [nueva, setNueva] = useState(null);
  const [baja, setBaja] = useState(false);
  const [run, busy] = useAction();
  const toast = useToast();
  useEffect(() => { setDocs(null); if (c) getDocsConductor(c.id).then(setDocs).catch(() => setDocs({})); }, [c?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) return <Sheet open={false} onClose={onClose} />;
  const v = c.vehiculo || {};
  const correoReal = c.acceso?.tipo === 'correo';
  const fila = (t, x) => x ? <div className="flex justify-between gap-3 border-b border-line py-2 text-sm last:border-0"><span className="text-ink-3">{t}</span><span className="text-right font-medium">{x}</span></div> : null;
  const vence = (t, x) => {
    if (!x) return null;
    const e = estadoVence(x);
    return fila(t, <span className={cx(e === 'vencido' && 'text-red-600', e === 'pronto' && 'text-amber-600')}>{fecha(x)}{e === 'vencido' ? ' · vencido' : e === 'pronto' ? ' · por vencer' : ''}</span>);
  };

  return (
    <Sheet open={!!c} onClose={onClose} title="Ficha del conductor" wide>
      <div className="flex flex-col gap-4 rounded-3xl navy-grad p-4 text-white sm:flex-row sm:items-center">
        <Avatar name={c.nombre} src={c.foto || c.fotoMini} size={84} className="ring-4 ring-white/15" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xl font-extrabold leading-tight">{c.nombre}</p>
          <p className="text-sm text-white/75">{c.cedula} · {c.telefono}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="chip-label !text-xs">{VEHICULOS[v.tipo]?.nombre}</span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">{c.servicios || 0} servicios</span>
            {c.activo === false && <span className="rounded-full bg-red-500/80 px-2.5 py-0.5 text-xs font-semibold">Inactivo</span>}
          </div>
        </div>
        <span className="grid h-24 w-full shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/95 sm:w-36">
          {v.foto ? <img src={v.foto} alt="" className="h-full w-full object-cover" /> : <VehiculoArt id={v.tipo} className="h-20 w-32" />}
        </span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <section className="rounded-3xl border border-line p-4">
          <h4 className="mb-1 flex items-center gap-2 font-semibold"><UserRound className="size-4 text-gold-600" />Datos personales</h4>
          {fila('Teléfono alterno', c.telefono2)}{fila('Correo', c.email)}{fila('Nacimiento', c.fechaNac && fecha(c.fechaNac))}
          {fila('Dirección', [c.direccion, c.sector].filter(Boolean).join(', '))}
          {fila('Emergencia', c.emergencia?.nombre && `${c.emergencia.nombre}${c.emergencia.parentesco ? ` (${c.emergencia.parentesco})` : ''} · ${c.emergencia.telefono}`)}
          {fila('Pago móvil', c.pagoMovil?.banco && `${c.pagoMovil.banco} · ${c.pagoMovil.telefono} · ${c.pagoMovil.cedula}`)}
          {fila('Zonas', c.zonas)}{fila('Horario', c.horario)}
        </section>
        <section className="rounded-3xl border border-line p-4">
          <h4 className="mb-1 flex items-center gap-2 font-semibold"><CarFront className="size-4 text-gold-600" />Vehículo</h4>
          {fila('Vehículo', vehTxt(v))}{fila('Color', v.color)}{fila('Placa', v.placa)}{fila('Capacidad', v.capacidad)}
          {fila('Serial carrocería', v.serialCarroceria)}{fila('Serial motor', v.serialMotor)}
          {fila('Propiedad', `${PROPIEDAD.find((p) => p.v === v.propiedad)?.t || '—'}${v.titular ? ` · ${v.titular}` : ''}`)}
        </section>
        <section className="rounded-3xl border border-line p-4">
          <h4 className="mb-1 flex items-center gap-2 font-semibold"><IdCard className="size-4 text-gold-600" />Licencia y seguros</h4>
          {fila('Licencia', LICENCIAS.find((l) => l.v === c.licenciaGrado)?.t)}
          {vence('Licencia vence', c.licenciaVence)}{vence('Certificado médico', c.certMedicoVence)}
          {fila('Seguro RCV', [c.rcvAseguradora, c.rcvPoliza].filter(Boolean).join(' · '))}{vence('RCV vence', c.rcvVence)}{vence('Permiso / trimestre', c.trimestreVence)}
        </section>
        <section className="rounded-3xl border border-line p-4">
          <h4 className="mb-1 flex items-center gap-2 font-semibold"><KeyRound className="size-4 text-gold-600" />Acceso a la app</h4>
          {fila('Usuario', c.acceso?.usuario || c.cedula)}{fila('Entra con', correoReal ? 'Correo' : 'Cédula')}
          {fila('Registrado', c.creado && `${fecha(c.creado)}${c.creadoPor ? ` · ${c.creadoPor}` : ''}`)}{fila('Última conexión', c.visto && hace(c.visto))}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="soft" icon={Copy} onClick={() => { navigator.clipboard?.writeText(textoAcceso(c)); toast('Datos de acceso copiados'); }}>Copiar acceso</Button>
            {correoReal
              ? <Button size="sm" variant="soft" icon={KeyRound} loading={busy} onClick={() => run(() => enviarClaveConductor(c.acceso.email), 'Enlace enviado a su correo')}>Enviar nueva clave</Button>
              : <Button size="sm" variant="soft" icon={KeyRound} onClick={() => setNueva(clave())}>Nueva contraseña</Button>}
          </div>
        </section>
      </div>

      <section className="mt-4 rounded-3xl border border-line p-4">
        <h4 className="mb-3 flex items-center gap-2 font-semibold"><FileText className="size-4 text-gold-600" />Documentos</h4>
        {docs === null ? <div className="skeleton h-24" /> : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DOCS.map((d) => (
              <button key={d.k} type="button" disabled={!docs[d.k]} onClick={() => setZoom(docs[d.k])} className="overflow-hidden rounded-2xl border border-line text-left">
                {docs[d.k] ? <img src={docs[d.k]} alt={d.t} className="h-24 w-full object-cover" /> : <span className="grid h-24 place-items-center surface-2 text-xs text-ink-3">Sin foto</span>}
                <span className="block truncate px-2 py-1.5 text-xs font-medium">{d.t}</span>
              </button>
            ))}
          </div>
        )}
      </section>
      {c.notas && <p className="mt-4 rounded-2xl surface-2 p-3 text-sm text-ink-2"><b>Notas internas:</b> {c.notas}</p>}

      <div className="mt-5 flex flex-wrap gap-2">
        <Button icon={Pencil} onClick={onEditar} data-editar-conductor>Editar ficha</Button>
        <Button variant="soft" icon={c.activo === false ? ShieldCheck : ShieldOff} loading={busy}
          onClick={() => run(() => guardarConductor(c.id, { activo: c.activo === false }), c.activo === false ? 'Cuenta activada' : 'Cuenta desactivada').then(onClose)}>
          {c.activo === false ? 'Activar cuenta' : 'Desactivar cuenta'}
        </Button>
        {isAdmin && <Button variant="ghost" icon={Trash2} className="text-red-600" onClick={() => setBaja(true)}>Dar de baja</Button>}
      </div>

      {zoom && (
        <div className="fixed inset-0 z-[1400] grid place-items-center bg-black/85 p-4" onClick={() => setZoom(null)}>
          <img src={zoom} alt="Documento" className="max-h-full max-w-full rounded-2xl" />
          <button className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/15 text-white" aria-label="Cerrar"><X className="size-5" /></button>
        </div>
      )}
      <Confirm open={!!nueva} onClose={() => setNueva(null)} title="Nueva contraseña" confirmText="Crear acceso"
        text={`Se crea un acceso nuevo para ${c.nombre}. Sigue entrando con su cédula ${c.cedula}; la contraseña anterior deja de funcionar.`}
        onConfirm={async () => {
          const ok = await run(async () => { await nuevoAccesoConductor(c, nueva, staff); return true; }, 'Acceso renovado');
          if (ok) { navigator.clipboard?.writeText(textoAcceso(c, nueva)).catch(() => {}); toast('Datos copiados para enviarlos por WhatsApp'); setNueva(null); onClose(); }
        }}>
        <Field className="mt-3" label="Contraseña nueva" value={nueva || ''} onChange={(e) => setNueva(e.target.value)} minLength={6} />
      </Confirm>
      <Confirm open={baja} onClose={() => setBaja(false)} title="¿Dar de baja al conductor?" tone="danger" confirmText="Dar de baja"
        text="Su cuenta deja de funcionar, se borran las fotos de sus documentos y sale de la lista. Los pedidos que ya hizo se conservan."
        onConfirm={async () => { await run(() => borrarConductor(c), 'Conductor dado de baja'); setBaja(false); onClose(); }} />
    </Sheet>
  );
}

function FotoInput({ label, value, onChange, opts, redonda, className }) {
  const toast = useToast();
  const [cargando, setCargando] = useState(false);
  return (
    <div className={className}>
      {label && <p className="mb-1.5 text-[13px] font-medium text-ink-2">{label}</p>}
      <div className="relative">
        <label className={cx('flex cursor-pointer items-center justify-center overflow-hidden border-2 border-dashed border-line surface-2 transition hover:border-gold-500',
          redonda ? 'size-28 rounded-full' : 'h-32 w-full rounded-2xl')}>
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : (
            <span className="flex flex-col items-center gap-1 px-2 text-center text-xs text-ink-3">{redonda ? <Camera className="size-6" /> : <ImagePlus className="size-6" />}{cargando ? 'Procesando…' : 'Subir foto'}</span>
          )}
          <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0]; e.target.value = '';
            if (!f) return;
            setCargando(true);
            try { await onChange(f); } catch (er) { toast(er.message, 'bad'); } finally { setCargando(false); }
          }} {...(opts || {})} />
        </label>
        {value && <button type="button" onClick={() => onChange(null)} className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/60 text-white" aria-label="Quitar foto"><X className="size-3.5" /></button>}
      </div>
    </div>
  );
}

function Formulario({ form, setForm }) {
  const { staff } = useSession();
  const [tab, setTab] = useState('conductor');
  const [listo, setListo] = useState(null);
  const [run, busy] = useAction();
  const toast = useToast();
  useEffect(() => { if (form) setTab('conductor'); }, [form?.modo, form?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const f = form?.ficha;
  const setF = (k, val) => setForm((x) => ({ ...x, ficha: { ...x.ficha, [k]: val } }));
  const setSub = (g, k, val) => setForm((x) => ({ ...x, ficha: { ...x.ficha, [g]: { ...x.ficha[g], [k]: val } } }));
  const setDoc = (k, val) => setForm((x) => ({ ...x, docs: { ...(x.docs || {}), [k]: val } }));
  const inp = (k, extra = {}) => ({ value: f?.[k] ?? '', onChange: (e) => setF(k, e.target.value), ...extra });
  const sub = (g, k, extra = {}) => ({ value: f?.[g]?.[k] ?? '', onChange: (e) => setSub(g, k, e.target.value), ...extra });

  const guardar = async () => {
    const faltan = [];
    if (f.nombre.trim().length < 3) faltan.push('nombre');
    if (f.cedula.replace(/\D/g, '').length < 5) faltan.push('cédula');
    if (f.telefono.replace(/\D/g, '').length < 10) faltan.push('teléfono');
    if (!f.vehiculo.placa.trim() && !['moto', 'moto_carga'].includes(f.vehiculo.tipo)) faltan.push('placa');
    if (faltan.length) { toast(`Completa: ${faltan.join(', ')}`, 'bad'); setTab(faltan.includes('placa') && faltan.length === 1 ? 'vehiculo' : 'conductor'); return; }
    const ficha = {
      ...f, nombre: f.nombre.trim(), cedula: f.cedula.trim().toUpperCase().replace(/^(\d)/, 'V-$1'),
      vehiculo: { ...f.vehiculo, placa: f.vehiculo.placa.trim().toUpperCase() }
    };
    if (form.modo === 'nuevo') {
      const a = form.acceso;
      if (a.tipo === 'correo' && !/^\S+@\S+\.\S+$/.test(a.email)) { toast('Escribe un correo válido para el acceso', 'bad'); setTab('acceso'); return; }
      if ((a.pass || '').length < 6) { toast('La contraseña debe tener al menos 6 caracteres', 'bad'); setTab('acceso'); return; }
      const uid = await run(() => crearConductor({ ficha, docs: form.docs || {}, acceso: a, staff }), 'Conductor registrado');
      if (uid) { setListo({ c: { ...ficha, acceso: { usuario: a.tipo === 'correo' ? a.email : ficha.cedula } }, pass: a.pass }); setForm(null); }
    } else {
      const ok = await run(async () => { await guardarConductor(form.id, { ...ficha, activo: form.activo }, form.docs || undefined); return true; }, 'Ficha actualizada');
      if (ok) setForm(null);
    }
  };

  const tipos = Object.values(VEHICULOS);
  return (
    <>
      <Sheet open={!!form} onClose={() => setForm(null)} title={form?.modo === 'nuevo' ? 'Nuevo conductor' : `Editar · ${f?.nombre || ''}`} wide>
        {f && (
          <div>
            <Segmented options={TABS} value={tab} onChange={setTab} className="sticky top-14 z-[5] mb-4" />
            {tab === 'conductor' && (
              <div className="space-y-4">
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                  <FotoInput redonda value={f.foto} onChange={async (file) => {
                    if (!file) { setF('foto', ''); setF('fotoMini', ''); return; }
                    const [g, m] = await Promise.all([compressImage(file, { max: 480, limitKB: 55 }), compressImage(file, { max: 120, quality: 0.7, limitKB: 7 })]);
                    setForm((x) => ({ ...x, ficha: { ...x.ficha, foto: g, fotoMini: m } }));
                  }} />
                  <div className="grid w-full flex-1 gap-3 sm:grid-cols-2">
                    <Field label="Nombre y apellido *" name="c-nombre" maxLength={70} {...inp('nombre')} />
                    <Field label="Cédula *" name="c-cedula" placeholder="V-12345678" maxLength={14} {...inp('cedula')} disabled={form.modo === 'editar'} hint={form.modo === 'editar' ? 'Es su usuario de acceso' : 'Será su usuario para entrar'} />
                    <Field label="Teléfono (WhatsApp) *" name="c-telefono" type="tel" placeholder="0414-1234567" maxLength={20} {...inp('telefono')} />
                    <Field label="Teléfono alterno" type="tel" maxLength={20} {...inp('telefono2')} />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Correo de contacto" type="email" maxLength={80} {...inp('email')} />
                  <Field label="Fecha de nacimiento" type="date" {...inp('fechaNac')} />
                  <Field label="Sector" placeholder="Barrio Unión" maxLength={60} {...inp('sector')} />
                </div>
                <Field label="Dirección de habitación" placeholder="Calle, casa, punto de referencia" maxLength={200} {...inp('direccion')} />
                <div>
                  <p className="mb-2 text-sm font-semibold">Licencia de conducir</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {LICENCIAS.map((l) => (
                      <button key={l.v} type="button" onClick={() => setF('licenciaGrado', l.v)} className={cx('rounded-2xl border-2 p-2 text-left', f.licenciaGrado === l.v ? 'border-gold-500 bg-gold-500/10' : 'border-line')}>
                        <span className="block text-sm font-bold">{l.t}</span><span className="block text-[11px] text-ink-3">{l.d}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Licencia vence" type="date" {...inp('licenciaVence')} />
                    <Field label="Certificado médico vence" type="date" {...inp('certMedicoVence')} />
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">Contacto de emergencia</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Nombre" maxLength={60} {...sub('emergencia', 'nombre')} />
                    <Field label="Parentesco" placeholder="Esposa, hermano…" maxLength={30} {...sub('emergencia', 'parentesco')} />
                    <Field label="Teléfono" type="tel" maxLength={20} {...sub('emergencia', 'telefono')} />
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">Pago móvil (para pagarle sus servicios)</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Banco" placeholder="0102 Venezuela" maxLength={40} {...sub('pagoMovil', 'banco')} />
                    <Field label="Teléfono" type="tel" maxLength={20} {...sub('pagoMovil', 'telefono')} />
                    <Field label="Cédula" maxLength={14} {...sub('pagoMovil', 'cedula')} />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Zonas que cubre" placeholder="Centro, Alto Carinagua, Puerto Ayacucho – Samariapo" maxLength={150} {...inp('zonas')} />
                  <Field label="Horario" placeholder="Lunes a sábado, 7 a. m. a 6 p. m." maxLength={80} {...inp('horario')} />
                </div>
                <Field as="textarea" label="Notas internas (el conductor no las ve)" maxLength={500} {...inp('notas')} />
              </div>
            )}

            {tab === 'vehiculo' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
                  {tipos.map((v) => (
                    <button key={v.id} type="button" onClick={() => setSub('vehiculo', 'tipo', v.id)} data-tipo={v.id}
                      className={cx('flex flex-col items-center rounded-2xl border-2 p-2', f.vehiculo.tipo === v.id ? 'border-gold-500 bg-gold-500/10' : 'border-line')}>
                      <VehiculoArt id={v.id} className="h-10 w-full" /><span className="mt-1 text-[11px] font-bold">{v.corto}</span>
                    </button>
                  ))}
                </div>
                <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Marca" placeholder="Toyota, Bera, Encava…" maxLength={30} {...sub('vehiculo', 'marca')} name="v-marca" />
                    <Field label="Modelo" placeholder="Hilux, BR 150, ENT-610" maxLength={30} {...sub('vehiculo', 'modelo')} />
                    <Field label="Año" inputMode="numeric" maxLength={4} {...sub('vehiculo', 'anio')} />
                    <Field label="Color" maxLength={20} {...sub('vehiculo', 'color')} />
                    <Field label={`Placa${['moto', 'moto_carga'].includes(f.vehiculo.tipo) ? '' : ' *'}`} maxLength={10} {...sub('vehiculo', 'placa')} name="v-placa" className="[&_input]:uppercase" />
                    <Field label="Capacidad" placeholder={f.vehiculo.tipo === 'autobus' ? '32 puestos' : '500 kg / 4 pasajeros'} maxLength={40} {...sub('vehiculo', 'capacidad')} />
                    <Field label="Serial de carrocería" maxLength={30} {...sub('vehiculo', 'serialCarroceria')} />
                    <Field label="Serial de motor" maxLength={30} {...sub('vehiculo', 'serialMotor')} />
                    <Field as="select" label="Propiedad" {...sub('vehiculo', 'propiedad')}>{PROPIEDAD.map((p) => <option key={p.v} value={p.v}>{p.t}</option>)}</Field>
                  </div>
                  <FotoInput label="Foto del vehículo" value={f.vehiculo.foto} onChange={async (file) => setSub('vehiculo', 'foto', file ? await compressImage(file, { max: 640, limitKB: 70 }) : '')} />
                </div>
                {f.vehiculo.propiedad === 'tercero' && <Field label="Titular del vehículo" maxLength={60} {...sub('vehiculo', 'titular')} />}
                <div>
                  <p className="mb-2 text-sm font-semibold">Seguro y permisos</p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Aseguradora RCV" maxLength={40} {...inp('rcvAseguradora')} />
                    <Field label="N.º de póliza" maxLength={30} {...inp('rcvPoliza')} />
                    <Field label="RCV vence" type="date" {...inp('rcvVence')} />
                    <Field label="Permiso / trimestre vence" type="date" {...inp('trimestreVence')} />
                  </div>
                </div>
              </div>
            )}

            {tab === 'documentos' && (
              form.docs === null ? <div className="skeleton h-48" /> : (
                <div>
                  <p className="mb-3 text-sm text-ink-3">Fotos legibles de los documentos. Se guardan comprimidas y solo las ve el equipo y el propio conductor.</p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {DOCS.map((d) => (
                      <FotoInput key={d.k} label={d.t} value={form.docs?.[d.k]} onChange={async (file) => setDoc(d.k, file ? await compressImage(file, { max: 1000, limitKB: 105 }) : null)} />
                    ))}
                  </div>
                  <div className="mt-4 rounded-2xl surface-2 p-3 text-xs text-ink-2">
                    <b>Vencimientos:</b> {VENCIMIENTOS.map((v) => `${v.t}: ${f[v.k] ? fecha(f[v.k]) : '—'}`).join(' · ')}. El panel avisa 30 días antes.
                  </div>
                </div>
              )
            )}

            {tab === 'acceso' && (
              form.modo === 'nuevo' ? (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-gold-500/10 p-4 text-sm">
                    <p className="flex items-center gap-2 font-semibold text-gold-700 dark:text-gold-400"><KeyRound className="size-4" />Cuenta del conductor</p>
                    <p className="mt-1 text-ink-2">El conductor no se registra: tú creas su cuenta aquí y le envías el usuario y la contraseña. Con ella ve solo los servicios que le asignes y marca cuando va en camino, recoge y entrega.</p>
                  </div>
                  <Segmented value={form.acceso.tipo} onChange={(t) => setForm((x) => ({ ...x, acceso: { ...x.acceso, tipo: t } }))}
                    options={[{ value: 'cedula', label: 'Entra con su cédula' }, { value: 'correo', label: 'Entra con su correo' }]} />
                  {form.acceso.tipo === 'cedula' ? (
                    <Field label="Usuario" value={f.cedula || 'Escribe la cédula en la pestaña Conductor'} disabled hint={`Internamente: ${(f.cedula || '').replace(/\D/g, '') || '…'}@${DOMINIO_CONDUCTOR}`} />
                  ) : (
                    <Field label="Correo del conductor" type="email" value={form.acceso.email} onChange={(e) => setForm((x) => ({ ...x, acceso: { ...x.acceso, email: e.target.value } }))} hint="Podrá recuperar su contraseña por correo." />
                  )}
                  <Field label="Contraseña inicial" name="c-pass" value={form.acceso.pass} onChange={(e) => setForm((x) => ({ ...x, acceso: { ...x.acceso, pass: e.target.value } }))} minLength={6}
                    right={<button type="button" onClick={() => setForm((x) => ({ ...x, acceso: { ...x.acceso, pass: clave() } }))} className="grid size-10 place-items-center text-gold-600" aria-label="Generar contraseña" title="Generar otra"><Wand2 className="size-4" /></button>} />
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm">Usuario: <b>{form.c?.acceso?.usuario || f.cedula}</b></p>
                  <Toggle checked={form.activo} onChange={(v) => setForm((x) => ({ ...x, activo: v }))} label="Cuenta activa" desc="Si la desactivas, el conductor no puede entrar ni ver sus servicios." />
                  <p className="text-xs text-ink-3">Para cambiarle la contraseña usa “Nueva contraseña” en su ficha.</p>
                </div>
              )
            )}

            <div className="sticky bottom-0 -mx-5 mt-6 flex gap-2 border-t border-line surface px-5 pt-3">
              {tab !== 'acceso' && <Button variant="soft" onClick={() => setTab(TABS[TABS.findIndex((t) => t.value === tab) + 1].value)} data-pestana-siguiente>Siguiente</Button>}
              <Button block loading={busy} onClick={guardar} data-guardar-conductor>{form.modo === 'nuevo' ? 'Crear conductor y su cuenta' : 'Guardar cambios'}</Button>
            </div>
          </div>
        )}
      </Sheet>

      <Sheet open={!!listo} onClose={() => setListo(null)} title="¡Conductor registrado!">
        {listo && (
          <div>
            <p className="text-sm text-ink-2">Envíale sus datos de acceso. La contraseña no se vuelve a mostrar.</p>
            <pre className="mt-3 whitespace-pre-wrap rounded-2xl surface-2 p-4 font-sans text-sm" data-acceso-creado>{textoAcceso(listo.c, listo.pass)}</pre>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="soft" icon={Copy} onClick={() => { navigator.clipboard?.writeText(textoAcceso(listo.c, listo.pass)); toast('Copiado'); }}>Copiar</Button>
              <a href={waLink(listo.c.telefono, textoAcceso(listo.c, listo.pass))} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 font-semibold text-white"><MessageCircle className="size-4" />WhatsApp</a>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}


