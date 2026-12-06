import React, { useState, useEffect, useMemo } from 'react';
import {
  Home, Calendar, MapPin, DollarSign, Plus, Sun, Moon,
  Clock, Navigation, Trash2, Download, ChevronLeft, ChevronRight, Upload, Map
} from 'lucide-react';
import {
  obtenerPeriodoContable,
  moverPeriodo,
  desglosarTurno,
  calcularResumenPeriodo
} from './utils/calculosHoras';
import PlanillaImprimible from './components/PlanillaImprimible';
import SelectorMapa from './components/SelectorMapa';

const TARIFA_INICIAL = {
  valorHoraBasica: 2200,
  porcentajeNocturnidad: 20,
  adicionalesFijos: 70350,
  noRemunerativos: 0,
  porcentajeDescuentos: 17
};

const OBJETIVOS_INICIALES = [
  { id: '1', nombre: 'Depósito Norte', direccion: 'Av. Paraguay 1450, Salta', coords: '-24.8123, -65.4211' },
  { id: '2', nombre: 'Edificio Central', direccion: 'Belgrano 650, Salta', coords: '-24.7891, -65.4105' }
];

export default function App() {
  const [pestana, setPestana] = useState('inicio');
  const [modalCarga, setModalCarga] = useState(false);
  const [mapaAbiertoPara, setMapaAbiertoPara] = useState(null); // 'turno' | 'objetivo' | null

  const [turnos, setTurnos] = useState(() => {
    const guardados = localStorage.getItem('star_turnos');
    return guardados ? JSON.parse(guardados) : [];
  });

  const [objetivos, setObjetivos] = useState(() => {
    const guardados = localStorage.getItem('star_objetivos');
    return guardados ? JSON.parse(guardados) : OBJETIVOS_INICIALES;
  });

  const [tarifa, setTarifa] = useState(() => {
    const guardada = localStorage.getItem('star_tarifa');
    return guardada ? JSON.parse(guardada) : TARIFA_INICIAL;
  });

  useEffect(() => localStorage.setItem('star_turnos', JSON.stringify(turnos)), [turnos]);
  useEffect(() => localStorage.setItem('star_objetivos', JSON.stringify(objetivos)), [objetivos]);
  useEffect(() => localStorage.setItem('star_tarifa', JSON.stringify(tarifa)), [tarifa]);

  const hoyStr = new Date().toISOString().split('T')[0];
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState(() => obtenerPeriodoContable(hoyStr));

  const turnosPeriodo = useMemo(
    () =>
      turnos
        .filter((t) => obtenerPeriodoContable(t.fecha).idPeriodo === periodoSeleccionado.idPeriodo)
        .sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [turnos, periodoSeleccionado]
  );

  const resumen = useMemo(() => {
    const base = calcularResumenPeriodo(turnosPeriodo, periodoSeleccionado.metaHoras, tarifa);
    if (turnosPeriodo.length === 0) {
      return {
        ...base,
        desglosePlata: {
          montoBasico: 0,
          montoNocturnidad: 0,
          montoExtras50: 0,
          montoExtras100: 0,
          netoEstimado: 0
        }
      };
    }
    return base;
  }, [turnosPeriodo, periodoSeleccionado, tarifa]);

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
      () => alert('No se pudo obtener ubicación. Revisá los permisos en Safari.')
    );
  };

  const guardarTurno = (e) => {
    e.preventDefault();
    const objSeleccionado = objetivos.find((o) => o.id === nuevoTurno.objetivoId);
    const registro = {
      id: Date.now().toString(),
      ...nuevoTurno,
      objetivoNombre: objSeleccionado ? objSeleccionado.nombre : 'Sin especificar',
      objetivoDireccion: objSeleccionado ? objSeleccionado.direccion : '',
      ...vistaPreviaTurno
    };
    setTurnos([registro, ...turnos]);
    setPeriodoSeleccionado(obtenerPeriodoContable(nuevoTurno.fecha));
    setModalCarga(false);
  };

  const eliminarTurno = (id) => {
    if (confirm('¿Eliminar este registro?')) {
      setTurnos(turnos.filter((t) => t.id !== id));
    }
  };

  // Gestión de objetivos
  const [nuevoObj, setNuevoObj] = useState({ nombre: '', direccion: '', coords: '' });

  const agregarObjetivo = (e) => {
    e.preventDefault();
    if (!nuevoObj.nombre) return;
    const nuevo = { id: Date.now().toString(), ...nuevoObj };
    const actualizados = [...objetivos, nuevo];
    setObjetivos(actualizados);
    if (!nuevoTurno.objetivoId) {
      setNuevoTurno((prev) => ({
        ...prev,
        objetivoId: nuevo.id,
        gpsCapturado: nuevo.coords || prev.gpsCapturado
      }));
    }
    setNuevoObj({ nombre: '', direccion: '', coords: '' });
  };

  const eliminarObjetivo = (id) => {
    if (confirm('¿Eliminar este objetivo?')) {
      const restantes = objetivos.filter((o) => o.id !== id);
      setObjetivos(restantes);
      if (nuevoTurno.objetivoId === id) {
        setNuevoTurno((prev) => ({
          ...prev,
          objetivoId: restantes[0]?.id || '',
          gpsCapturado: restantes[0]?.coords || ''
        }));
      }
    }
  };

  // Respaldo y restauración JSON
  const exportarBackup = () => {
    const data = JSON.stringify({ turnos, objetivos, tarifa }, null, 2);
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
        if (parsed.turnos) setTurnos(parsed.turnos);
        if (parsed.objetivos) setObjetivos(parsed.objetivos);
        if (parsed.tarifa) setTarifa(parsed.tarifa);
        alert('Copia restaurada correctamente.');
      } catch {
        alert('El archivo seleccionado no es válido.');
      }
    };
    reader.readAsText(file);
  };

  const porcentajeProgreso = Math.min(100, Math.round((resumen.horasBasicas / periodoSeleccionado.metaHoras) * 100));

  return (
    <div className="min-h-screen bg-[#0B1320] text-slate-100 pb-24 font-sans max-w-md mx-auto border-x border-slate-800">
      {/* HEADER CON SELECTOR DE PERÍODO */}
      <header className="p-4 pt-6 flex justify-between items-center border-b border-slate-800/80 gap-2">
        <div className="text-left">
          <h1 className="text-xl font-bold tracking-tight">Hola, Marcelo</h1>
          <p className="text-xs text-slate-400">Vigilancia · STAR</p>
        </div>

        <div className="flex items-center gap-1 bg-sky-500/15 border border-sky-500/30 rounded-full px-1.5 py-1">
          <button
            onClick={() => setPeriodoSeleccionado((p) => moverPeriodo(p, -1))}
            className="p-1 text-sky-400 hover:bg-sky-500/20 rounded-full"
            title="Período anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs text-sky-300 font-semibold px-1 whitespace-nowrap">
            {periodoSeleccionado.etiqueta}
          </span>
          <button
            onClick={() => setPeriodoSeleccionado((p) => moverPeriodo(p, 1))}
            className="p-1 text-sky-400 hover:bg-sky-500/20 rounded-full"
            title="Período siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="p-4 space-y-4">
        {pestana === 'inicio' && (
          <>
            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-3">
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

              <div className="flex justify-between text-xs">
                <span className="text-slate-400">
                  {resumen.horasFaltantes > 0
                    ? `Faltan ${resumen.horasFaltantes} hs para completar el básico`
                    : '¡Básico mensual completado!'}
                </span>
                {(resumen.horasExtras50 + resumen.horasExtras100) > 0 && (
                  <span className="text-amber-400 font-semibold">
                    +{(resumen.horasExtras50 + resumen.horasExtras100).toFixed(1)} hs extras
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-[#131E32] p-3 rounded-xl border border-slate-800 text-center">
                <Sun className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                <p className="text-[11px] text-slate-400">Diurnas</p>
                <p className="text-base font-bold text-sky-400">{resumen.totalDiurnas} hs</p>
              </div>
              <div className="bg-[#131E32] p-3 rounded-xl border border-slate-800 text-center">
                <Moon className="w-4 h-4 text-indigo-400 mx-auto mb-1" />
                <p className="text-[11px] text-slate-400">Nocturnas</p>
                <p className="text-base font-bold text-indigo-400">{resumen.totalNocturnas} hs</p>
              </div>
              <div className="bg-[#131E32] p-3 rounded-xl border border-slate-800 text-center">
                <Clock className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                <p className="text-[11px] text-slate-400">Extras</p>
                <p className="text-base font-bold text-amber-400">
                  {(resumen.horasExtras50 + resumen.horasExtras100).toFixed(1)} hs
                </p>
              </div>
            </div>

            <div className="bg-emerald-950/60 border border-emerald-700/40 p-4 rounded-2xl flex justify-between items-center text-left">
              <div>
                <p className="text-xs text-emerald-300 font-medium">Neto estimado a cobrar</p>
                <p className="text-2xl font-extrabold text-emerald-400">
                  $ {resumen.desglosePlata.netoEstimado.toLocaleString('es-AR')}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-emerald-400/80" />
            </div>

            <button
              onClick={() => setModalCarga(true)}
              className="w-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition"
            >
              <Plus className="w-5 h-5" /> Fichar Turno / Cargar Jornada
            </button>

            <div className="space-y-2 pt-2">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-semibold text-slate-300">Últimos turnos</h2>
                <button onClick={() => setPestana('registro')} className="text-xs text-sky-400">
                  Ver todos
                </button>
              </div>

              {turnosPeriodo.length === 0 ? (
                <p className="text-xs text-slate-500 bg-[#131E32] p-4 rounded-xl text-center">
                  Todavía no cargaste jornadas en este período.
                </p>
              ) : (
                turnosPeriodo.slice(0, 4).map((t) => (
                  <div key={t.id} className="bg-[#131E32] p-3 rounded-xl border border-slate-800 flex justify-between items-center text-left">
                    <div>
                      <p className="text-xs text-slate-400">{t.fecha} · {t.objetivoNombre}</p>
                      <p className="text-sm font-semibold">
                        {t.horaIngreso} a {t.horaEgreso}
                        {t.esFrancoOFeriado && (
                          <span className="ml-2 text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded">
                            100% Franco/Fer
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-sky-400">{t.totalHoras} hs</span>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {pestana === 'registro' && (
          <div className="space-y-3">
            <PlanillaImprimible
              periodo={periodoSeleccionado}
              turnos={turnosPeriodo}
              objetivo={objetivos.find((o) => o.id === turnosPeriodo[0]?.objetivoId) || objetivos[0]}
              resumen={resumen}
              legajo=""
            />

            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold">Planilla {periodoSeleccionado.etiqueta}</h2>
              <button
                onClick={() => window.print()}
                className="text-xs bg-slate-800 px-3 py-1.5 rounded-lg flex items-center gap-1 text-sky-400"
              >
                <Download className="w-3.5 h-3.5" /> Imprimir / PDF
              </button>
            </div>

            {turnosPeriodo.length === 0 ? (
              <p className="text-xs text-slate-500 bg-[#131E32] p-4 rounded-xl text-center">
                No hay registros en este período.
              </p>
            ) : (
              turnosPeriodo.map((t) => (
                <div key={t.id} className="bg-[#131E32] p-3.5 rounded-xl border border-slate-800 space-y-1.5 text-left">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-bold text-sky-400">{t.fecha}</span>
                      <h3 className="text-sm font-semibold">{t.objetivoNombre}</h3>
                      <p className="text-xs text-slate-400">{t.horaIngreso} a {t.horaEgreso} ({t.totalHoras} hs)</p>
                    </div>
                    <button onClick={() => eliminarTurno(t.id)} className="text-slate-500 hover:text-red-400 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex gap-3 text-[11px] text-slate-300 pt-1 border-t border-slate-800/80">
                    <span>Diurnas: <strong>{t.horasDiurnas}h</strong></span>
                    <span>Nocturnas: <strong>{t.horasNocturnas}h</strong></span>
                    {t.gpsCapturado && <span className="text-emerald-400">GPS: {t.gpsCapturado}</span>}
                  </div>
                  {t.observaciones && <p className="text-xs text-slate-400 italic">"{t.observaciones}"</p>}
                </div>
              ))
            )}
          </div>
        )}

        {pestana === 'objetivos' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-left">Mis Objetivos / Puestos</h2>
            <form onSubmit={agregarObjetivo} className="bg-[#131E32] p-3.5 rounded-xl border border-slate-800 space-y-2.5">
              <input
                type="text"
                placeholder="Nombre del cliente (ej: Tanque 20 de Junio)"
                value={nuevoObj.nombre}
                onChange={(e) => setNuevoObj({ ...nuevoObj, nombre: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm"
                required
              />
              <input
                type="text"
                placeholder="Domicilio y localidad"
                value={nuevoObj.direccion}
                onChange={(e) => setNuevoObj({ ...nuevoObj, direccion: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm"
              />
              <div className="flex justify-between items-center bg-slate-900 p-2 rounded-lg border border-slate-700 gap-2">
                <span className="text-xs text-slate-400 truncate">
                  {nuevoObj.coords ? `Punto: ${nuevoObj.coords}` : 'Sin punto en mapa'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {nuevoObj.coords && (
                    <button
                      type="button"
                      onClick={() => setNuevoObj({ ...nuevoObj, coords: '' })}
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
              <button type="submit" className="w-full bg-sky-400 text-slate-950 font-bold py-2.5 rounded-lg text-sm">
                + Guardar Objetivo
              </button>
            </form>

            <div className="space-y-2">
              {objetivos.map((o) => (
                <div
                  key={o.id}
                  className="bg-[#131E32] p-3.5 rounded-xl border border-slate-800 flex justify-between items-center"
                >
                  <div className="text-left">
                    <h3 className="font-semibold text-sm">{o.nombre}</h3>
                    <p className="text-xs text-slate-400">{o.direccion}</p>
                    {o.coords && <p className="text-[11px] text-emerald-400 mt-0.5">GPS fijo: {o.coords}</p>}
                  </div>
                  <button
                    onClick={() => eliminarObjetivo(o.id)}
                    className="text-slate-500 hover:text-red-400 p-1.5"
                    title="Eliminar objetivo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {pestana === 'sueldo' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-left">Liquidación y Parámetros</h2>

            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Horas Básicas ({resumen.horasBasicas} hs)</span>
                <span>$ {resumen.desglosePlata.montoBasico.toLocaleString('es-AR')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Adic. Nocturnidad ({resumen.totalNocturnas} hs)</span>
                <span>$ {resumen.desglosePlata.montoNocturnidad.toLocaleString('es-AR')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Extras 50% ({resumen.horasExtras50} hs)</span>
                <span className="text-amber-400">$ {resumen.desglosePlata.montoExtras50.toLocaleString('es-AR')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Franco/Feriado 100% ({resumen.horasExtras100} hs)</span>
                <span className="text-amber-400">$ {resumen.desglosePlata.montoExtras100.toLocaleString('es-AR')}</span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-2 font-bold text-base text-emerald-400">
                <span>Neto Estimado</span>
                <span>$ {resumen.desglosePlata.netoEstimado.toLocaleString('es-AR')}</span>
              </div>
            </div>

            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-3 text-left">
              <h3 className="text-sm font-bold text-sky-400">Editar Valores de Convenio</h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Valor Hora Básica ($)</label>
                  <input
                    type="number"
                    value={tarifa.valorHoraBasica}
                    onChange={(e) => setTarifa({ ...tarifa, valorHoraBasica: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">% Nocturnidad</label>
                  <input
                    type="number"
                    value={tarifa.porcentajeNocturnidad}
                    onChange={(e) => setTarifa({ ...tarifa, porcentajeNocturnidad: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Adicionales Fijos ($)</label>
                  <input
                    type="number"
                    value={tarifa.adicionalesFijos}
                    onChange={(e) => setTarifa({ ...tarifa, adicionalesFijos: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">% Descuentos Ley</label>
                  <input
                    type="number"
                    value={tarifa.porcentajeDescuentos}
                    onChange={(e) => setTarifa({ ...tarifa, porcentajeDescuentos: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2"
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-2.5 text-left">
              <h3 className="text-sm font-bold text-slate-300">Copia de Seguridad</h3>
              <p className="text-xs text-slate-400">Guardá tus turnos en un archivo para no perderlos al cambiar de celular.</p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={exportarBackup}
                  className="bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-semibold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Exportar JSON
                </button>
                <label className="bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-semibold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Restaurar
                  <input type="file" accept=".json" onChange={importarBackup} className="hidden" />
                </label>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL CARGAR JORNADA */}
      {modalCarga && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center p-3">
          <form onSubmit={guardarTurno} className="bg-[#131E32] w-full max-w-md rounded-2xl p-4 border border-slate-700 space-y-3 text-left">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-base">Cargar Jornada</h2>
              <button type="button" onClick={() => setModalCarga(false)} className="text-slate-400 text-sm">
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

            {/* UBICACIÓN: MAPA MANUAL, GPS ACTUAL O QUITAR */}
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

            {/* ATAJOS DE TURNO REALES: 6-14, 14-22, 22-06 */}
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Atajos de turno habitual:</label>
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
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs text-slate-400">Fecha</label>
                <input
                  type="date"
                  value={nuevoTurno.fecha}
                  onChange={(e) => setNuevoTurno({ ...nuevoTurno, fecha: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs mt-1"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Ingreso</label>
                <input
                  type="time"
                  value={nuevoTurno.horaIngreso}
                  onChange={(e) => setNuevoTurno({ ...nuevoTurno, horaIngreso: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs mt-1"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Egreso</label>
                <input
                  type="time"
                  value={nuevoTurno.horaEgreso}
                  onChange={(e) => setNuevoTurno({ ...nuevoTurno, horaEgreso: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs mt-1"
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

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={nuevoTurno.esFrancoOFeriado}
                onChange={(e) => setNuevoTurno({ ...nuevoTurno, esFrancoOFeriado: e.target.checked })}
                className="rounded"
              />
              Es Franco trabajado o Feriado Nacional (paga al 100%)
            </label>

            <input
              type="text"
              placeholder="Observaciones / Novedades del relevo..."
              value={nuevoTurno.observaciones}
              onChange={(e) => setNuevoTurno({ ...nuevoTurno, observaciones: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs"
            />

            <button type="submit" className="w-full bg-sky-400 text-slate-950 font-bold py-3 rounded-xl text-sm">
              Guardar Jornada
            </button>
          </form>
        </div>
      )}

      {/* SELECTOR DE MAPA TÁCTIL */}
      {mapaAbiertoPara && (
        <SelectorMapa
          coordsIniciales={mapaAbiertoPara === 'turno' ? nuevoTurno.gpsCapturado : nuevoObj.coords}
          onConfirmar={(coords) => {
            if (mapaAbiertoPara === 'turno') {
              setNuevoTurno((prev) => ({ ...prev, gpsCapturado: coords }));
            } else {
              setNuevoObj((prev) => ({ ...prev, coords }));
            }
            setMapaAbiertoPara(null);
          }}
          onCancelar={() => setMapaAbiertoPara(null)}
        />
      )}

      {/* BARRA DE NAVEGACIÓN INFERIOR */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#0F172A] border-t border-slate-800 flex justify-around py-2.5">
        {[
          { id: 'inicio', label: 'Inicio', icon: Home },
          { id: 'registro', label: 'Registro', icon: Calendar },
          { id: 'objetivos', label: 'Objetivos', icon: MapPin },
          { id: 'sueldo', label: 'Sueldo', icon: DollarSign }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setPestana(id)}
            className={`flex flex-col items-center gap-1 text-xs ${
              pestana === id ? 'text-sky-400 font-semibold' : 'text-slate-400'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
