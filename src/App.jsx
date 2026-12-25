import React, { useState, useEffect, useMemo } from 'react';
import {
  Home, Calendar, MapPin, DollarSign, Plus, Sun, Moon,
  Clock, Navigation, Trash2, Download, ChevronLeft, ChevronRight,
  Upload, Pencil, User, List, CalendarDays, Smartphone, Share, AlertTriangle, Type, LayoutGrid
} from 'lucide-react';
import {
  obtenerFechaLocalISO,
  obtenerPeriodoContable,
  moverPeriodo,
  desglosarTurno,
  calcularResumenPeriodo,
  obtenerDiasParaCierre,
  buscarSuperposicionTurno,
  filtrarTurnosConObjetivosValidos
} from './utils/calculosHoras';
import { generarPlanillaDocxBlob } from './utils/generarPlanillaDocx';
import {
  PALETA_COLORES_OBJETIVO,
  COLOR_OBJETIVO_DEFECTO,
  normalizarObjetivosConColor,
  obtenerSiguienteColorObjetivo
} from './utils/coloresObjetivos';
import SelectorMapa from './components/SelectorMapa';
import CalendarioPeriodo from './components/CalendarioPeriodo';
import ModalPerfil from './components/ModalPerfil';
import TarjetaTurno from './components/TarjetaTurno';

function leerLocalStorage(clave, fallback, validar) {
  try {
    const guardado = localStorage.getItem(clave);
    if (!guardado) return fallback;
    const parsed = JSON.parse(guardado);
    if (validar && !validar(parsed)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

function guardarLocalStorage(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Evita caída si se llena la cuota de almacenamiento
  }
}

const TARIFA_INICIAL = {
  valorHoraBasica: 4000
};

const TAMANOS_FUENTE = [
  { id: 'normal', etiqueta: 'Normal', porcentaje: 100, abreviado: 'A-' },
  { id: 'grande', etiqueta: 'Grande', porcentaje: 115, abreviado: 'A' },
  { id: 'muy_grande', etiqueta: 'Muy grande', porcentaje: 130, abreviado: 'A+' }
];

const OBJETIVOS_INICIALES = [
  { id: '1', nombre: 'Depósito Norte', direccion: 'Av. Paraguay 1450, Salta', coords: '-24.8123, -65.4211', color: '#38bdf8' },
  { id: '2', nombre: 'Edificio Central', direccion: 'Belgrano 650, Salta', coords: '-24.7891, -65.4105', color: '#a78bfa' }
];

const PERFIL_INICIAL = {
  nombre: '',
  apellido: '',
  legajo: '',
  fechaIngreso: '',
  dni: '',
  celular: '',
  foto: '',
  firma: '',
  configurado: false
};

export default function App() {
  const [pestana, setPestana] = useState('inicio');
  const [vistaRegistro, setVistaRegistro] = useState('calendario'); // 'calendario' | 'lista'
  const [modalCarga, setModalCarga] = useState(false);
  const [editandoTurnoId, setEditandoTurnoId] = useState(null);
  const [modalPerfilAbierto, setModalPerfilAbierto] = useState(false);
  const [mapaAbiertoPara, setMapaAbiertoPara] = useState(null); // 'turno' | 'objetivo' | null
  const [generandoDOCX, setGenerandoDOCX] = useState(false);
  const [objetivoPlanillaId, setObjetivoPlanillaId] = useState('todos');

  // Estados para instalación directa PWA / APK
  const [eventoInstalacion, setEventoInstalacion] = useState(() => window.__deferredPrompt || null);
  const [appInstalada, setAppInstalada] = useState(() =>
    window.matchMedia('(display-mode: standalone)').matches || Boolean(window.navigator.standalone)
  );
  const [mostrarAyudaInstalar, setMostrarAyudaInstalar] = useState(false);

  const [perfil, setPerfil] = useState(() =>
    leerLocalStorage('star_perfil', PERFIL_INICIAL, (v) => v && typeof v === 'object' && !Array.isArray(v))
  );

  const [objetivos, setObjetivos] = useState(() =>
    normalizarObjetivosConColor(
      leerLocalStorage('star_objetivos', OBJETIVOS_INICIALES, Array.isArray)
    )
  );

  // Limpia turnos huérfanos cuyo objetivo ya no existe al iniciar
  const [turnos, setTurnos] = useState(() =>
    filtrarTurnosConObjetivosValidos(
      leerLocalStorage('star_turnos', [], Array.isArray),
      objetivos
    )
  );

  const [objetivoAEliminar, setObjetivoAEliminar] = useState(null);

  const [tarifa, setTarifa] = useState(() =>
    leerLocalStorage('star_tarifa', TARIFA_INICIAL, (v) => v && typeof v === 'object' && !Array.isArray(v))
  );

  const [tamanoFuente, setTamanoFuente] = useState(() =>
    leerLocalStorage(
      'star_tamano_fuente',
      'normal',
      (v) => typeof v === 'string' && TAMANOS_FUENTE.some((t) => t.id === v)
    )
  );

  const [vistaApp, setVistaApp] = useState(() =>
    leerLocalStorage(
      'star_vista_app',
      'completa',
      (v) => v === 'sencilla' || v === 'completa'
    )
  );
  const esModoSencillo = vistaApp === 'sencilla';

  useEffect(() => guardarLocalStorage('star_perfil', perfil), [perfil]);
  useEffect(() => guardarLocalStorage('star_turnos', turnos), [turnos]);
  useEffect(() => guardarLocalStorage('star_objetivos', objetivos), [objetivos]);
  useEffect(() => guardarLocalStorage('star_tarifa', tarifa), [tarifa]);
  useEffect(() => guardarLocalStorage('star_vista_app', vistaApp), [vistaApp]);
  useEffect(() => {
    guardarLocalStorage('star_tamano_fuente', tamanoFuente);
    const opcion = TAMANOS_FUENTE.find((t) => t.id === tamanoFuente) || TAMANOS_FUENTE[0];
    document.documentElement.style.fontSize = `${opcion.porcentaje}%`;
  }, [tamanoFuente]);

  useEffect(() => {
    const syncPrompt = () => setEventoInstalacion(window.__deferredPrompt);
    const onAppInstalled = () => {
      window.__deferredPrompt = null;
      setAppInstalada(true);
      setEventoInstalacion(null);
      setMostrarAyudaInstalar(false);
    };
    window.addEventListener('pwa-prompt-ready', syncPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('pwa-prompt-ready', syncPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const instalarAppDirecto = async () => {
    if (eventoInstalacion) {
      eventoInstalacion.prompt();
      const { outcome } = await eventoInstalacion.userChoice;
      if (outcome === 'accepted') {
        window.__deferredPrompt = null;
        setEventoInstalacion(null);
      }
      return;
    }
    setMostrarAyudaInstalar(true);
  };

  const [hoyStr] = useState(() => obtenerFechaLocalISO());
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState(() => obtenerPeriodoContable(hoyStr));

  const infoCierre = useMemo(() => obtenerDiasParaCierre(periodoSeleccionado), [periodoSeleccionado]);

  const turnosPeriodo = useMemo(
    () =>
      turnos
        .filter((t) => obtenerPeriodoContable(t.fecha).idPeriodo === periodoSeleccionado.idPeriodo)
        .sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [turnos, periodoSeleccionado]
  );

  const resumen = useMemo(
    () => calcularResumenPeriodo(turnosPeriodo, periodoSeleccionado.metaHoras, tarifa),
    [turnosPeriodo, periodoSeleccionado, tarifa]
  );

  const objetivosEnPeriodo = useMemo(() => {
    const ids = Array.from(new Set(turnosPeriodo.map((t) => t.objetivoId).filter(Boolean)));
    return ids.map((id) =>
      objetivos.find((o) => o.id === id) || {
        id,
        nombre: turnosPeriodo.find((t) => t.objetivoId === id)?.objetivoNombre || 'Sin especificar',
        direccion: ''
      }
    );
  }, [turnosPeriodo, objetivos]);

  useEffect(() => {
    if (objetivoPlanillaId !== 'todos' && !objetivosEnPeriodo.some((o) => String(o.id) === String(objetivoPlanillaId))) {
      setObjetivoPlanillaId('todos');
    }
  }, [objetivosEnPeriodo, objetivoPlanillaId]);

  const turnosPlanilla = useMemo(() => {
    if (objetivosEnPeriodo.length <= 1 || objetivoPlanillaId === 'todos') return turnosPeriodo;
    return turnosPeriodo.filter((t) => String(t.objetivoId) === String(objetivoPlanillaId));
  }, [turnosPeriodo, objetivosEnPeriodo, objetivoPlanillaId]);

  const objetivoPlanilla = useMemo(() => {
    if (objetivosEnPeriodo.length === 1) return objetivosEnPeriodo[0];
    if (objetivoPlanillaId !== 'todos') {
      return objetivosEnPeriodo.find((o) => String(o.id) === String(objetivoPlanillaId)) || objetivos[0];
    }
    return null;
  }, [objetivosEnPeriodo, objetivoPlanillaId, objetivos]);

  const resumenPlanilla = useMemo(
    () => calcularResumenPeriodo(turnosPlanilla, periodoSeleccionado.metaHoras, tarifa),
    [turnosPlanilla, periodoSeleccionado, tarifa]
  );

  const [nuevoTurno, setNuevoTurno] = useState({
    fecha: hoyStr,
    objetivoId: objetivos[0]?.id || '',
    horaIngreso: '06:00',
    horaEgreso: '14:00',
    esFrancoOFeriado: false,
    observaciones: '',
    gpsCapturado: objetivos[0]?.coords || ''
  });

  const vistaPreviaTurno = useMemo(
    () => desglosarTurno(nuevoTurno.horaIngreso, nuevoTurno.horaEgreso),
    [nuevoTurno.horaIngreso, nuevoTurno.horaEgreso]
  );

  const conflictoTurno = useMemo(
    () => buscarSuperposicionTurno(nuevoTurno, turnos, editandoTurnoId),
    [nuevoTurno, turnos, editandoTurnoId]
  );

  const abrirModalCargaEnFecha = (fechaCustom = hoyStr) => {
    const objActual = objetivos.find((o) => o.id === nuevoTurno.objetivoId) || objetivos[0];
    setEditandoTurnoId(null);
    setNuevoTurno((prev) => ({
      ...prev,
      fecha: fechaCustom,
      objetivoId: objActual?.id || '',
      horaIngreso: '06:00',
      horaEgreso: '14:00',
      esFrancoOFeriado: false,
      observaciones: '',
      gpsCapturado: objActual?.coords || ''
    }));
    setModalCarga(true);
  };

  const iniciarEdicionTurno = (turno) => {
    setEditandoTurnoId(turno.id);
    setNuevoTurno({
      fecha: turno.fecha,
      objetivoId: turno.objetivoId || objetivos[0]?.id || '',
      horaIngreso: turno.horaIngreso,
      horaEgreso: turno.horaEgreso,
      esFrancoOFeriado: Boolean(turno.esFrancoOFeriado),
      observaciones: turno.observaciones || '',
      gpsCapturado: turno.gpsCapturado || ''
    });
    setModalCarga(true);
  };

  const aplicarTurnoRapido = (ingreso, egreso) => {
    setNuevoTurno((prev) => ({ ...prev, horaIngreso: ingreso, horaEgreso: egreso }));
  };

  const cambiarObjetivoTurno = (idObj) => {
    const obj = objetivos.find((o) => o.id === idObj);
    setNuevoTurno((prev) => ({
      ...prev,
      objetivoId: idObj,
      gpsCapturado: obj?.coords || ''
    }));
  };

  const capturarGPS = () => {
    if (!navigator.geolocation) return alert('Tu navegador no soporta GPS');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
        setNuevoTurno((prev) => ({ ...prev, gpsCapturado: coords }));
      },
      () => alert('No se pudo obtener ubicación. Revisá los permisos en el navegador.')
    );
  };

  const guardarTurno = (e) => {
    e.preventDefault();
    if (conflictoTurno) {
      alert(
        `Ese horario se superpone con otro turno ya cargado (${conflictoTurno.fecha} · ${conflictoTurno.horaIngreso} a ${conflictoTurno.horaEgreso}).`
      );
      return;
    }
    const objSeleccionado = objetivos.find((o) => o.id === nuevoTurno.objetivoId);
    const datosBase = {
      ...nuevoTurno,
      objetivoNombre: objSeleccionado ? objSeleccionado.nombre : 'Sin especificar',
      objetivoDireccion: objSeleccionado ? objSeleccionado.direccion : '',
      ...vistaPreviaTurno
    };

    if (editandoTurnoId) {
      setTurnos((prev) =>
        prev.map((t) => (t.id === editandoTurnoId ? { ...t, ...datosBase } : t))
      );
      setEditandoTurnoId(null);
    } else {
      const registro = {
        id: Date.now().toString(),
        ...datosBase
      };
      setTurnos((prev) => [registro, ...prev]);
    }
    setPeriodoSeleccionado(obtenerPeriodoContable(nuevoTurno.fecha));
    setModalCarga(false);
  };

  const eliminarTurno = (id) => {
    if (confirm('¿Eliminar este registro?')) {
      setTurnos(turnos.filter((t) => t.id !== id));
    }
  };

  const [formObj, setFormObj] = useState(() => ({
    nombre: '',
    direccion: '',
    coords: '',
    color: obtenerSiguienteColorObjetivo(objetivos)
  }));
  const [editandoObjId, setEditandoObjId] = useState(null);

  const guardarObjetivo = (e) => {
    e.preventDefault();
    if (!formObj.nombre.trim()) return;

    const colorFinal = formObj.color || COLOR_OBJETIVO_DEFECTO;

    if (editandoObjId) {
      setObjetivos((prev) => {
        const actualizados = prev.map((o) =>
          o.id === editandoObjId ? { ...o, ...formObj, color: colorFinal, nombre: formObj.nombre.trim() } : o
        );
        setFormObj({
          nombre: '',
          direccion: '',
          coords: '',
          color: obtenerSiguienteColorObjetivo(actualizados)
        });
        return actualizados;
      });
      setTurnos((prev) =>
        prev.map((t) =>
          t.objetivoId === editandoObjId
            ? { ...t, objetivoNombre: formObj.nombre.trim(), objetivoDireccion: formObj.direccion }
            : t
        )
      );
      setEditandoObjId(null);
      return;
    } else {
      const nuevo = { id: Date.now().toString(), ...formObj, color: colorFinal, nombre: formObj.nombre.trim() };
      setObjetivos((prev) => {
        const actualizados = [...prev, nuevo];
        setFormObj({
          nombre: '',
          direccion: '',
          coords: '',
          color: obtenerSiguienteColorObjetivo(actualizados)
        });
        return actualizados;
      });
      if (!nuevoTurno.objetivoId) {
        setNuevoTurno((prev) => ({
          ...prev,
          objetivoId: nuevo.id,
          gpsCapturado: nuevo.coords || prev.gpsCapturado
        }));
      }
    }
  };

  const iniciarEdicionObjetivo = (obj) => {
    setEditandoObjId(obj.id);
    setFormObj({
      nombre: obj.nombre,
      direccion: obj.direccion || '',
      coords: obj.coords || '',
      color: obj.color || COLOR_OBJETIVO_DEFECTO
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicionObjetivo = () => {
    setEditandoObjId(null);
    setFormObj({
      nombre: '',
      direccion: '',
      coords: '',
      color: obtenerSiguienteColorObjetivo(objetivos)
    });
  };

  const solicitarEliminarObjetivo = (obj) => {
    const cantidadTurnos = turnos.filter((t) => String(t.objetivoId) === String(obj.id)).length;
    setObjetivoAEliminar({
      id: obj.id,
      nombre: obj.nombre,
      color: obj.color || COLOR_OBJETIVO_DEFECTO,
      cantidadTurnos
    });
  };

  const confirmarEliminacionObjetivo = () => {
    if (!objetivoAEliminar) return;
    const { id } = objetivoAEliminar;
    const restantes = objetivos.filter((o) => String(o.id) !== String(id));
    setObjetivos(restantes);
    setTurnos((prev) => prev.filter((t) => String(t.objetivoId) !== String(id)));

    if (String(objetivoPlanillaId) === String(id)) {
      setObjetivoPlanillaId('todos');
    }
    if (String(editandoObjId) === String(id)) {
      cancelarEdicionObjetivo();
    }
    if (String(nuevoTurno.objetivoId) === String(id)) {
      setNuevoTurno((prev) => ({
        ...prev,
        objetivoId: restantes[0]?.id || '',
        gpsCapturado: restantes[0]?.coords || ''
      }));
    }
    setObjetivoAEliminar(null);
  };

  const descargarPlanillaDOCX = async () => {
    setGenerandoDOCX(true);
    try {
      const blob = await generarPlanillaDocxBlob({
        periodo: periodoSeleccionado,
        turnos: turnosPlanilla,
        objetivo: objetivoPlanilla,
        resumen: resumenPlanilla,
        operario: nombreCompleto,
        legajo: perfil.legajo,
        firma: perfil.firma
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Planilla-STAR-${periodoSeleccionado.idPeriodo}.docx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      alert(err?.message || 'No se pudo generar la planilla Word original.');
    } finally {
      setGenerandoDOCX(false);
    }
  };

  const exportarBackup = () => {
    const data = JSON.stringify({ perfil, turnos, objetivos, tarifa, tamanoFuente, vistaApp }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `respaldo-star-${hoyStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importarBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Formato inválido');
        }
        if (parsed.perfil && typeof parsed.perfil === 'object' && !Array.isArray(parsed.perfil)) {
          setPerfil(parsed.perfil);
        }
        const objetivosRestaurados = Array.isArray(parsed.objetivos)
          ? normalizarObjetivosConColor(parsed.objetivos)
          : objetivos;

        if (Array.isArray(parsed.objetivos)) {
          setObjetivos(objetivosRestaurados);
        }
        if (Array.isArray(parsed.turnos)) {
          const turnosLimpios = filtrarTurnosConObjetivosValidos(parsed.turnos, objetivosRestaurados);
          setTurnos(turnosLimpios);
        } else if (Array.isArray(parsed.objetivos)) {
          setTurnos((prev) => filtrarTurnosConObjetivosValidos(prev, objetivosRestaurados));
        }
        if (
          objetivoPlanillaId !== 'todos' &&
          !objetivosRestaurados.some((o) => String(o.id) === String(objetivoPlanillaId))
        ) {
          setObjetivoPlanillaId('todos');
        }
        if (parsed.tarifa && typeof parsed.tarifa === 'object' && !Array.isArray(parsed.tarifa)) {
          setTarifa(parsed.tarifa);
        }
        if (typeof parsed.tamanoFuente === 'string' && TAMANOS_FUENTE.some((t) => t.id === parsed.tamanoFuente)) {
          setTamanoFuente(parsed.tamanoFuente);
        }
        if (parsed.vistaApp === 'sencilla' || parsed.vistaApp === 'completa') {
          setVistaApp(parsed.vistaApp);
        }
        alert('Copia restaurada correctamente.');
      } catch {
        alert('El archivo seleccionado no es válido.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const porcentajeProgreso = Math.min(100, Math.round((resumen.horasBasicas / periodoSeleccionado.metaHoras) * 100));
  const nombreCompleto = `${perfil.nombre || ''} ${perfil.apellido || ''}`.trim();

  return (
    <div className="min-h-screen w-full bg-[#0B1320] text-slate-100 pb-28 font-sans max-w-md mx-auto border-x border-slate-800 overflow-x-hidden print:max-w-none print:border-0 print:pb-0 print:bg-white print:text-black">
      {/* HEADER CON FOTO MINI + NOMBRE Y SELECTOR DE PERÍODO */}
      <header className="px-3.5 pt-5 pb-3.5 flex flex-wrap justify-between items-center border-b border-slate-800/80 gap-2 print:hidden">
        <button
          type="button"
          onClick={() => setModalPerfilAbierto(true)}
          className="flex items-center gap-2.5 text-left group min-w-0 flex-1"
          title="Ver y editar mi perfil"
        >
          <div className="w-10 h-10 rounded-full bg-slate-800 border border-sky-400/50 overflow-hidden flex items-center justify-center shrink-0">
            {perfil.foto ? (
              <img src={perfil.foto} alt="Perfil" className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 text-sky-400" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight truncate group-hover:text-sky-300 transition">
              Hola, {perfil.nombre || 'Vigilador'}
            </h1>
            <p className="text-xs text-slate-300">Vigilancia · STAR</p>
          </div>
        </button>

        <div className="flex items-center gap-1 bg-sky-500/15 border border-sky-500/30 rounded-full px-1.5 py-1 shrink-0 max-w-full">
          <button
            onClick={() => setPeriodoSeleccionado((p) => moverPeriodo(p, -1))}
            className="p-1 text-sky-300 hover:bg-sky-500/20 rounded-full"
            title="Período anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs text-sky-200 font-semibold px-1 whitespace-nowrap">
            {periodoSeleccionado.etiqueta}
          </span>
          <button
            onClick={() => setPeriodoSeleccionado((p) => moverPeriodo(p, 1))}
            className="p-1 text-sky-300 hover:bg-sky-500/20 rounded-full"
            title="Período siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* BANNER DIRECTO DE INSTALACIÓN (SOLO SI AÚN NO ESTÁ INSTALADA) */}
      {!appInstalada && (
        <div className="mx-4 mt-3 bg-gradient-to-r from-sky-500/20 to-indigo-500/20 border border-sky-500/40 rounded-2xl p-3 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5 min-w-0 text-left">
            <div className="w-9 h-9 rounded-xl bg-sky-400/20 border border-sky-400/40 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-sky-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-100 truncate">Instalar App en el celular</p>
              <p className="text-[11px] text-slate-400 truncate">Acceso directo sin navegador</p>
            </div>
          </div>
          <button
            type="button"
            onClick={instalarAppDirecto}
            className="bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 shrink-0 shadow-md shadow-sky-500/20 transition"
          >
            <Download className="w-3.5 h-3.5" /> Instalar
          </button>
        </div>
      )}

      {/* CONTENIDO PRINCIPAL */}
      <main className="p-4 space-y-4">
        {pestana === 'inicio' && (
          <>
            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-3 text-left">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-300 font-medium">
                  Meta ({periodoSeleccionado.diasCiclo} días): <strong>{periodoSeleccionado.metaHoras} hs</strong>
                </span>
                <span className="text-sm font-bold text-sky-400">
                  {resumen.totalTrabajadas} / {periodoSeleccionado.metaHoras} hs
                </span>
              </div>

              <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden">
                <div
                  className="bg-sky-400 h-full transition-all duration-300"
                  style={{ width: `${porcentajeProgreso}%` }}
                />
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap justify-between gap-1 text-xs">
                  <span className="text-slate-300">
                    {resumen.horasFaltantes > 0
                      ? `Faltan ${resumen.horasFaltantes} hs para completar el básico`
                      : '¡Básico mensual completado!'}
                  </span>
                  {resumen.tieneExtras && (
                    <span className="text-amber-300 font-semibold">
                      +{resumen.totalHorasExtras} hs extras
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300">{infoCierre.texto}</p>
              </div>
            </div>

            {!esModoSencillo && (
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-[#131E32] p-2.5 rounded-xl border border-slate-800 text-center min-w-0">
                  <Sun className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                  <p className="text-xs text-slate-300 truncate">Diurnas</p>
                  <p className="text-base font-bold text-sky-300">{resumen.totalDiurnas} hs</p>
                </div>
                <div className="bg-[#131E32] p-2.5 rounded-xl border border-slate-800 text-center min-w-0">
                  <Moon className="w-4 h-4 text-indigo-300 mx-auto mb-1" />
                  <p className="text-xs text-slate-300 truncate">Nocturnas</p>
                  <p className="text-base font-bold text-indigo-300">{resumen.totalNocturnas} hs</p>
                </div>
                <div className="bg-[#131E32] p-2.5 rounded-xl border border-slate-800 text-center min-w-0">
                  <Clock className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                  <p className="text-xs text-slate-300 truncate">Extras</p>
                  <p className="text-base font-bold text-amber-300">{resumen.totalHorasExtras} hs</p>
                </div>
              </div>
            )}

            {resumen.tieneExtras && (
              <div className="bg-emerald-950/60 border border-emerald-700/40 p-4 rounded-2xl flex justify-between items-center text-left">
                <div>
                  <p className="text-xs text-emerald-300 font-medium">
                    Horas extras a cobrar ({resumen.totalHorasExtras} hs)
                  </p>
                  <p className="text-2xl font-extrabold text-emerald-400">
                    $ {resumen.desglosePlata.totalExtrasACobrar.toLocaleString('es-AR')}
                  </p>
                </div>
                <DollarSign className="w-8 h-8 text-emerald-400/80" />
              </div>
            )}

            <button
              onClick={() => abrirModalCargaEnFecha(hoyStr)}
              className="w-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition"
            >
              <Plus className="w-5 h-5" /> Fichar Turno / Cargar Jornada
            </button>

            <div className="space-y-2 pt-2">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-semibold text-slate-300">Últimos turnos</h2>
                <button onClick={() => setPestana('registro')} className="text-xs text-sky-400">
                  Ver calendario
                </button>
              </div>

              {turnosPeriodo.length === 0 ? (
                <p className="text-xs text-slate-300 bg-[#131E32] p-4 rounded-xl text-center">
                  {esModoSencillo
                    ? 'Todavía no cargaste turnos este mes.'
                    : 'Todavía no cargaste jornadas en este período.'}
                </p>
              ) : (
                turnosPeriodo.slice(0, 4).map((t) => {
                  const colorObj = objetivos.find((o) => String(o.id) === String(t.objetivoId))?.color || COLOR_OBJETIVO_DEFECTO;
                  return (
                    <div key={t.id} className="bg-[#131E32] p-3 rounded-xl border border-slate-800 flex justify-between items-center text-left gap-2">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-400 flex items-center gap-1.5 truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: colorObj }}
                          />
                          <span className="truncate">{t.fecha} · {t.objetivoNombre}</span>
                        </p>
                        <p className="text-sm font-semibold">
                          {t.horaIngreso} a {t.horaEgreso}
                          {t.esFrancoOFeriado && (
                            <span className="ml-2 text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded">
                              Franco / Feriado
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-sky-400 shrink-0">{t.totalHoras} hs</span>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {pestana === 'registro' && (
          <div className="space-y-3">
            <div className="flex justify-between items-center gap-2">
              <h2 className="text-base font-bold text-left truncate">
                {esModoSencillo ? `Calendario ${periodoSeleccionado.etiqueta}` : `Planilla ${periodoSeleccionado.etiqueta}`}
              </h2>
              {!esModoSencillo && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setVistaRegistro((v) => (v === 'calendario' ? 'lista' : 'calendario'))}
                    className="text-xs bg-slate-800 p-2 rounded-lg text-slate-300 hover:text-sky-400"
                    title={vistaRegistro === 'calendario' ? 'Ver como lista' : 'Ver como calendario'}
                  >
                    {vistaRegistro === 'calendario' ? (
                      <List className="w-4 h-4" />
                    ) : (
                      <CalendarDays className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={generandoDOCX}
                    onClick={descargarPlanillaDOCX}
                    className="text-xs bg-sky-500/20 border border-sky-500/30 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-sky-300 font-medium disabled:opacity-50"
                    title="Descargar planilla original completa y firmada (.docx)"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {generandoDOCX ? 'Armando...' : 'Descargar'}
                  </button>
                </div>
              )}
            </div>

            {!esModoSencillo && objetivosEnPeriodo.length > 1 && (
              <div className="bg-[#131E32] p-2.5 rounded-xl border border-slate-800 flex items-center justify-between gap-2 print:hidden">
                <label className="text-xs text-slate-300 shrink-0">Objetivo de planilla:</label>
                <select
                  value={objetivoPlanillaId}
                  onChange={(e) => setObjetivoPlanillaId(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 min-w-0 flex-1"
                >
                  <option value="todos">Todos los objetivos ({turnosPeriodo.length} turnos)</option>
                  {objetivosEnPeriodo.map((o) => (
                    <option key={o.id} value={o.id}>{o.nombre}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="print:hidden space-y-3">
              {esModoSencillo || vistaRegistro === 'calendario' ? (
                <CalendarioPeriodo
                  periodo={periodoSeleccionado}
                  turnos={esModoSencillo ? turnosPeriodo : turnosPlanilla}
                  objetivos={objetivos}
                  hoyStr={hoyStr}
                  modoSencillo={esModoSencillo}
                  onEditarTurno={iniciarEdicionTurno}
                  onEliminarTurno={eliminarTurno}
                  onCargarEnFecha={(fecha) => abrirModalCargaEnFecha(fecha)}
                />
              ) : turnosPlanilla.length === 0 ? (
                <p className="text-xs text-slate-300 bg-[#131E32] p-4 rounded-xl text-center">
                  No hay registros para este objetivo en el período.
                </p>
              ) : (
                turnosPlanilla.map((t) => {
                  const colorObj = objetivos.find((o) => String(o.id) === String(t.objetivoId))?.color;
                  return (
                    <TarjetaTurno
                      key={t.id}
                      turno={t}
                      colorObjetivo={colorObj}
                      mostrarFecha={true}
                      onEditar={iniciarEdicionTurno}
                      onEliminar={eliminarTurno}
                    />
                  );
                })
              )}
            </div>
          </div>
        )}

        {pestana === 'objetivos' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-left">Mis Objetivos / Puestos</h2>
            <form onSubmit={guardarObjetivo} className="bg-[#131E32] p-3.5 rounded-xl border border-slate-800 space-y-2.5">
              {editandoObjId && (
                <div className="flex justify-between items-center text-xs text-amber-300 bg-amber-500/10 px-2.5 py-1.5 rounded-lg border border-amber-500/30">
                  <span>Editando objetivo seleccionado</span>
                  <button type="button" onClick={cancelarEdicionObjetivo} className="underline font-semibold">
                    Cancelar
                  </button>
                </div>
              )}
              <input
                type="text"
                placeholder="Nombre del cliente (ej: Tanque 20 de Junio)"
                value={formObj.nombre}
                onChange={(e) => setFormObj({ ...formObj, nombre: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm"
                required
              />
              <input
                type="text"
                placeholder="Domicilio y localidad"
                value={formObj.direccion}
                onChange={(e) => setFormObj({ ...formObj, direccion: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm"
              />
              <div className="flex justify-between items-center bg-slate-900 p-2 rounded-lg border border-slate-700 gap-2">
                <span className="text-xs text-slate-400 truncate">
                  {formObj.coords ? `Punto: ${formObj.coords}` : 'Sin punto en mapa'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {formObj.coords && (
                    <button
                      type="button"
                      onClick={() => setFormObj({ ...formObj, coords: '' })}
                      className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded"
                      title="Borrar ubicación"
                    >
                      Quitar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMapaAbiertoPara('objetivo')}
                    className="text-xs bg-sky-500/20 text-sky-400 px-2.5 py-1 rounded flex items-center gap-1"
                  >
                    Mapa
                  </button>
                </div>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-700 space-y-2 text-left">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-400">Color en calendario</span>
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                    <span>Personalizado</span>
                    <input
                      type="color"
                      value={formObj.color || COLOR_OBJETIVO_DEFECTO}
                      onChange={(e) => setFormObj({ ...formObj, color: e.target.value })}
                      className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer p-0"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {PALETA_COLORES_OBJETIVO.map((c) => {
                    const activo = (formObj.color || '').toLowerCase() === c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setFormObj({ ...formObj, color: c.hex })}
                        title={c.nombre}
                        className={`w-7 h-7 rounded-full border-2 transition ${
                          activo ? 'border-white scale-110 ring-2 ring-sky-400/70' : 'border-slate-700 opacity-85 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>
              <button type="submit" className="w-full bg-sky-400 text-slate-950 font-bold py-2.5 rounded-lg text-sm">
                {editandoObjId ? 'Guardar Cambios del Objetivo' : '+ Guardar Objetivo'}
              </button>
            </form>

            <div className="space-y-2">
              {objetivos.map((o) => (
                <div
                  key={o.id}
                  className={`bg-[#131E32] p-3.5 rounded-xl border flex justify-between items-center gap-2 ${
                    editandoObjId === o.id ? 'border-amber-400/60' : 'border-slate-800'
                  }`}
                >
                  <div className="text-left min-w-0 flex items-start gap-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 mt-1 border border-white/20"
                      style={{ backgroundColor: o.color || COLOR_OBJETIVO_DEFECTO }}
                      title="Color asignado al objetivo"
                    />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm truncate">{o.nombre}</h3>
                      <p className="text-xs text-slate-400 truncate">{o.direccion}</p>
                      {o.coords && <p className="text-[11px] text-emerald-400 mt-0.5">GPS fijo: {o.coords}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => iniciarEdicionObjetivo(o)}
                      className="text-slate-400 hover:text-sky-400 p-1.5"
                      title="Editar objetivo"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => solicitarEliminarObjetivo(o)}
                      className="text-slate-400 hover:text-red-400 p-1.5"
                      title="Eliminar objetivo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {pestana === 'sueldo' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-left">Horas Extras y Valor Hora</h2>

            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-300">Meta del período</span>
                <span className="font-semibold text-slate-100 shrink-0">{periodoSeleccionado.metaHoras} hs</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-300">Horas Básicas cumplidas</span>
                <span className="text-slate-100 shrink-0">{resumen.horasBasicas} hs</span>
              </div>
              {!esModoSencillo && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-300">Horas Diurnas / Nocturnas</span>
                  <span className="text-slate-100 shrink-0">{resumen.totalDiurnas}h / {resumen.totalNocturnas}h</span>
                </div>
              )}

              {resumen.tieneExtras ? (
                <>
                  <div className="border-t border-slate-800 pt-2 flex justify-between gap-2">
                    <span className="text-slate-300">
                      Horas Extras ({resumen.totalHorasExtras} hs × $ {resumen.desglosePlata.valorHora.toLocaleString('es-AR')})
                    </span>
                    <span className="text-amber-300 font-semibold shrink-0">
                      $ {resumen.desglosePlata.totalExtrasACobrar.toLocaleString('es-AR')}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-slate-800 pt-2 font-bold text-base text-emerald-400">
                    <span>Total Extras a Cobrar</span>
                    <span className="shrink-0">$ {resumen.desglosePlata.totalExtrasACobrar.toLocaleString('es-AR')}</span>
                  </div>
                </>
              ) : (
                <div className="border-t border-slate-800 pt-2.5 text-xs text-slate-300 text-left">
                  {esModoSencillo
                    ? 'Todavía no tenés horas extras en este mes.'
                    : `Aún no tenés horas extras acumuladas en este período. El monto a cobrar aparecerá cuando superes las ${periodoSeleccionado.metaHoras} hs básicas o cargues un franco o feriado trabajado.`}
                </div>
              )}
            </div>

            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-3 text-left">
              <h3 className="text-sm font-bold text-sky-400">Valor de la Hora (Editable)</h3>
              <p className="text-xs text-slate-300">
                {esModoSencillo
                  ? 'Poné cuánto te pagan por hora para calcular tus extras.'
                  : 'Actualizá el valor de la hora para calcular el total de tus horas extras en forma directa.'}
              </p>

              <div>
                <label className="text-xs text-slate-300 block mb-1">Precio Hora Base ($)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={tarifa.valorHoraBasica === 0 || tarifa.valorHoraBasica === '' ? '' : tarifa.valorHoraBasica}
                  onChange={(e) => {
                    const limpio = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '');
                    setTarifa({ ...tarifa, valorHoraBasica: limpio === '' ? '' : Number(limpio) });
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm font-bold text-sky-300"
                />
              </div>
            </div>

            {/* VISTA DE LA APP (MODO SENCILLO / MODO COMPLETO) */}
            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-3 text-left">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-sky-400 shrink-0" />
                <h3 className="text-sm font-bold text-sky-400">Vista de la app</h3>
              </div>
              <p className="text-xs text-slate-300">
                {esModoSencillo
                  ? 'Estás viendo solo lo básico para el día a día.'
                  : 'Elegí si querés una vista sencilla diaria o ver todas las opciones.'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'sencilla', titulo: 'Sencilla', detalle: 'Solo lo diario y fácil' },
                  { id: 'completa', titulo: 'Completa', detalle: 'Planilla Word y más' }
                ].map((op) => {
                  const activo = vistaApp === op.id;
                  return (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => setVistaApp(op.id)}
                      aria-pressed={activo}
                      className={`py-2.5 px-3 rounded-xl border text-center transition flex flex-col items-center gap-0.5 min-w-0 ${
                        activo
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100 font-bold ring-1 ring-sky-400/50'
                          : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <span className="text-sm font-bold leading-tight">{op.titulo}</span>
                      <span className="text-[0.7rem] text-slate-300 leading-tight">{op.detalle}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TAMAÑO DE TEXTO (ACCESIBILIDAD) */}
            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-3 text-left">
              <div className="flex items-center gap-2">
                <Type className="w-4 h-4 text-sky-400 shrink-0" />
                <h3 className="text-sm font-bold text-sky-400">Tamaño de texto</h3>
              </div>
              <p className="text-xs text-slate-300">
                {esModoSencillo
                  ? 'Agrandá las letras para leer más fácil.'
                  : 'Elegí el tamaño de letra más cómodo para leer en turnos nocturnos.'}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {TAMANOS_FUENTE.map((op) => {
                  const activo = tamanoFuente === op.id;
                  return (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => setTamanoFuente(op.id)}
                      aria-pressed={activo}
                      className={`py-2.5 px-2 rounded-xl border text-center transition flex flex-col items-center gap-0.5 min-w-0 ${
                        activo
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100 font-bold ring-1 ring-sky-400/50'
                          : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <span className="text-sm font-extrabold leading-tight">{op.abreviado}</span>
                      <span className="text-xs leading-tight truncate max-w-full">{op.etiqueta}</span>
                      <span className="text-[0.65rem] text-slate-300">{op.porcentaje}%</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-2.5 text-left">
              <h3 className="text-sm font-bold text-slate-200">Copia de Seguridad</h3>
              <p className="text-xs text-slate-300">
                {esModoSencillo
                  ? 'Guardá una copia en tu celular o recuperá tus turnos si cambiás de teléfono.'
                  : 'Guardá una copia en tu celular para no perder tus turnos, puestos y perfil, o recuperalos desde un archivo guardado.'}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={exportarBackup}
                  className="bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" /> Guardar mis datos
                </button>
                <label className="bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 shrink-0" /> Recuperar datos
                  <input type="file" accept=".json" onChange={importarBackup} className="hidden" />
                </label>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL CARGAR / EDITAR JORNADA */}
      {modalCarga && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center p-3 print:hidden">
          <form onSubmit={guardarTurno} className="bg-[#131E32] w-full max-w-md rounded-2xl p-4 border border-slate-700 space-y-3 text-left max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-base">{editandoTurnoId ? 'Editar Jornada' : 'Cargar Jornada'}</h2>
              <button
                type="button"
                onClick={() => {
                  setModalCarga(false);
                  setEditandoTurnoId(null);
                }}
                className="text-slate-400 text-sm"
              >
                Cerrar
              </button>
            </div>

            <div>
              <label className="text-xs text-slate-400">Objetivo</label>
              <select
                value={nuevoTurno.objetivoId}
                onChange={(e) => cambiarObjetivoTurno(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm mt-1"
              >
                {objetivos.map((o) => (
                  <option key={o.id} value={o.id}>{o.nombre}</option>
                ))}
              </select>
            </div>

            <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-700 space-y-2">
              <div className="flex justify-between items-center gap-2">
                <span className="text-xs text-slate-300 truncate">
                  {nuevoTurno.gpsCapturado ? `Ubicación: ${nuevoTurno.gpsCapturado}` : 'Sin ubicación marcada'}
                </span>
                {nuevoTurno.gpsCapturado && (
                  <button
                    type="button"
                    onClick={() => setNuevoTurno((prev) => ({ ...prev, gpsCapturado: '' }))}
                    className="text-[11px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded shrink-0"
                  >
                    Quitar
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMapaAbiertoPara('turno')}
                  className="text-xs bg-emerald-500/20 text-emerald-400 py-1.5 px-2 rounded flex items-center justify-center gap-1 font-medium"
                >
                  Marcar en mapa
                </button>
                <button
                  type="button"
                  onClick={capturarGPS}
                  className="text-xs bg-sky-500/20 text-sky-400 py-1.5 px-2 rounded flex items-center justify-center gap-1 font-medium"
                >
                  <Navigation className="w-3.5 h-3.5" /> Mi GPS actual
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] text-slate-400 block">Atajos de turno (8 hs y 12 hs):</label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => aplicarTurnoRapido('06:00', '14:00')}
                  className="bg-slate-800 hover:bg-slate-700 text-xs py-1.5 rounded-lg text-sky-300 font-medium"
                >
                  06:00 – 14:00
                </button>
                <button
                  type="button"
                  onClick={() => aplicarTurnoRapido('14:00', '22:00')}
                  className="bg-slate-800 hover:bg-slate-700 text-xs py-1.5 rounded-lg text-amber-300 font-medium"
                >
                  14:00 – 22:00
                </button>
                <button
                  type="button"
                  onClick={() => aplicarTurnoRapido('22:00', '06:00')}
                  className="bg-slate-800 hover:bg-slate-700 text-xs py-1.5 rounded-lg text-indigo-300 font-medium"
                >
                  22:00 – 06:00
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => aplicarTurnoRapido('06:00', '18:00')}
                  className="bg-slate-800 hover:bg-slate-700 border border-sky-500/20 text-xs py-1.5 rounded-lg text-sky-200 font-medium"
                >
                  06:00 – 18:00 (12 hs)
                </button>
                <button
                  type="button"
                  onClick={() => aplicarTurnoRapido('18:00', '06:00')}
                  className="bg-slate-800 hover:bg-slate-700 border border-indigo-500/20 text-xs py-1.5 rounded-lg text-indigo-200 font-medium"
                >
                  18:00 – 06:00 (12 hs)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className="text-xs text-slate-300">Fecha</label>
                <input
                  type="date"
                  value={nuevoTurno.fecha}
                  onChange={(e) => setNuevoTurno({ ...nuevoTurno, fecha: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs mt-1 text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300">Ingreso</label>
                <input
                  type="time"
                  value={nuevoTurno.horaIngreso}
                  onChange={(e) => setNuevoTurno({ ...nuevoTurno, horaIngreso: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs mt-1 text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300">Egreso</label>
                <input
                  type="time"
                  value={nuevoTurno.horaEgreso}
                  onChange={(e) => setNuevoTurno({ ...nuevoTurno, horaEgreso: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs mt-1 text-slate-100"
                />
              </div>
            </div>

            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 grid grid-cols-3 text-center">
              <div>
                <p className="text-[11px] text-slate-400">Diurnas</p>
                <p className="text-sm font-bold text-sky-400">{vistaPreviaTurno.horasDiurnas} hs</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Nocturnas</p>
                <p className="text-sm font-bold text-indigo-400">{vistaPreviaTurno.horasNocturnas} hs</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Total Turno</p>
                <p className="text-sm font-bold text-emerald-400">{vistaPreviaTurno.totalHoras} hs</p>
              </div>
            </div>

            {nuevoTurno.horaIngreso === nuevoTurno.horaEgreso && (
              <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                Ingreso y egreso coinciden: se registrará una guardia de 24 hs.
              </p>
            )}

            {conflictoTurno && (
              <p className="text-[11px] text-red-300 bg-red-500/15 border border-red-500/40 rounded-lg px-2.5 py-2">
                Horario superpuesto con otro turno ya cargado el{' '}
                <strong>{conflictoTurno.fecha}</strong> ({conflictoTurno.horaIngreso} a{' '}
                {conflictoTurno.horaEgreso} · {conflictoTurno.objetivoNombre}). Cambiá el horario o editá el turno existente.
              </p>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={nuevoTurno.esFrancoOFeriado}
                onChange={(e) => setNuevoTurno({ ...nuevoTurno, esFrancoOFeriado: e.target.checked })}
                className="rounded"
              />
              Es Franco trabajado o Feriado Nacional
            </label>

            <input
              type="text"
              placeholder="Observaciones / Novedades del relevo..."
              value={nuevoTurno.observaciones}
              onChange={(e) => setNuevoTurno({ ...nuevoTurno, observaciones: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs"
            />

            <button
              type="submit"
              disabled={Boolean(conflictoTurno)}
              className="w-full bg-sky-400 hover:bg-sky-300 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 font-bold py-3 rounded-xl text-sm transition"
            >
              {editandoTurnoId ? 'Guardar Cambios' : 'Guardar Jornada'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN PARA ELIMINAR OBJETIVO EN CASCADA */}
      {objetivoAEliminar && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center p-4 print:hidden">
          <div className="bg-[#131E32] w-full max-w-md rounded-2xl p-5 border border-red-500/40 space-y-4 text-left">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-base text-slate-100">¿Eliminar objetivo?</h3>
                <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-1.5 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 inline-block"
                    style={{ backgroundColor: objetivoAEliminar.color }}
                  />
                  <strong className="truncate">{objetivoAEliminar.nombre}</strong>
                </p>
              </div>
            </div>

            <div className="bg-red-950/40 border border-red-500/30 rounded-xl p-3 space-y-1.5 text-xs text-red-200">
              {objetivoAEliminar.cantidadTurnos > 0 ? (
                <p className="font-semibold text-red-300">
                  Este objetivo tiene {objetivoAEliminar.cantidadTurnos}{' '}
                  {objetivoAEliminar.cantidadTurnos === 1 ? 'turno asociado' : 'turnos asociados'}.
                </p>
              ) : (
                <p className="font-semibold text-slate-300">
                  Este objetivo no tiene turnos asociados actualmente.
                </p>
              )}
              <p className="leading-relaxed">
                Si borrás este objetivo, se borrarán también todos los turnos anotados en ese lugar. Esta acción no se puede deshacer.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setObjetivoAEliminar(null)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 rounded-xl text-xs transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarEliminacionObjetivo}
                className="bg-red-500 hover:bg-red-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE AYUDA / DESCARGA DIRECTA APK PARA ANDROID GO Y OTROS NAVEGADORES */}
      {mostrarAyudaInstalar && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center p-4 print:hidden">
          <div className="bg-[#131E32] w-full max-w-md rounded-2xl p-4 border border-slate-700 space-y-3 text-left">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base text-sky-400">Cómo instalar la App</h3>
              <button
                type="button"
                onClick={() => setMostrarAyudaInstalar(false)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Cerrar
              </button>
            </div>

            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-2 text-xs text-slate-300">
              <p className="font-bold text-emerald-400">Android (Instalador directo .APK):</p>
              <p>Ideal para Redmi A3 / Android Go o si tu navegador no muestra la instalación automática:</p>
              <a
                href="/control-horas.apk"
                download="Control-Horas-STAR.apk"
                className="block w-full text-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-lg transition"
              >
                Descargar App para Android (.APK)
              </a>
            </div>

            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-1.5 text-xs text-slate-300">
              <p className="font-bold text-slate-200">Desde el navegador (Chrome, Brave o Samsung):</p>
              <p>1. Si abriste el link desde WhatsApp, tocá los <strong>3 puntos (⋮)</strong> y elegí <strong>"Abrir en Chrome"</strong> o <strong>"Abrir en Brave"</strong>.</p>
              <p>2. En el navegador, tocá los <strong>3 puntos (⋮)</strong> → <strong>"Instalar aplicación"</strong> o <strong>"Agregar a la pantalla principal"</strong>.</p>
            </div>

            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-1.5 text-xs text-slate-300">
              <p className="font-bold text-sky-400">En iPhone (Safari):</p>
              <p className="flex items-center gap-1 flex-wrap">
                1. Tocá el botón <strong>Compartir</strong> (<Share className="w-3.5 h-3.5 inline text-sky-400" />) en la barra inferior de Safari.
              </p>
              <p>2. Elegí <strong>"Agregar a inicio"</strong> y confirmá arriba a la derecha.</p>
            </div>

            <button
              type="button"
              onClick={() => setMostrarAyudaInstalar(false)}
              className="w-full bg-sky-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* PANTALLA DE BIENVENIDA (PRIMER INGRESO) O EDICIÓN DE PERFIL */}
      {(!perfil.configurado || modalPerfilAbierto) && (
        <ModalPerfil
          perfil={perfil}
          esBienvenida={!perfil.configurado}
          onGuardar={(datosPerfil) => {
            setPerfil(datosPerfil);
            setModalPerfilAbierto(false);
          }}
          onCerrar={() => setModalPerfilAbierto(false)}
        />
      )}

      {/* SELECTOR DE MAPA TÁCTIL */}
      {mapaAbiertoPara && (
        <SelectorMapa
          coordsIniciales={mapaAbiertoPara === 'turno' ? nuevoTurno.gpsCapturado : formObj.coords}
          onConfirmar={(coords) => {
            if (mapaAbiertoPara === 'turno') {
              setNuevoTurno((prev) => ({ ...prev, gpsCapturado: coords }));
            } else {
              setFormObj((prev) => ({ ...prev, coords }));
            }
            setMapaAbiertoPara(null);
          }}
          onCancelar={() => setMapaAbiertoPara(null)}
        />
      )}

      {/* BARRA DE NAVEGACIÓN INFERIOR */}
      <nav className="fixed bottom-0 left-0 right-0 w-full max-w-md mx-auto bg-[#0F172A] border-t border-slate-800 grid grid-cols-4 px-1 py-2 print:hidden">
        {[
          { id: 'inicio', label: 'Inicio', icon: Home },
          { id: 'registro', label: 'Registro', icon: Calendar },
          { id: 'objetivos', label: 'Objetivos', icon: MapPin },
          { id: 'sueldo', label: 'Sueldo', icon: DollarSign }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setPestana(id)}
            className={`flex flex-col items-center justify-center gap-1 px-1 text-xs min-w-0 ${
              pestana === id ? 'text-sky-300 font-semibold' : 'text-slate-300'
            }`}
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="truncate max-w-full leading-tight">{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}