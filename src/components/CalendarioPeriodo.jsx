import React, { useState, useMemo } from 'react';
import { Plus, Calendar as CalendarIcon } from 'lucide-react';
import { generarDiasDelPeriodo, obtenerFechaLocalISO } from '../utils/calculosHoras';
import { COLOR_OBJETIVO_DEFECTO } from '../utils/coloresObjetivos';
import TarjetaTurno from './TarjetaTurno';

const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const NOMBRES_MES_CORTO = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export default function CalendarioPeriodo({
  periodo,
  turnos,
  objetivos = [],
  hoyStr: hoyStrProp,
  modoSencillo = false,
  onEditarTurno,
  onEliminarTurno,
  onCargarEnFecha
}) {
  const diasCiclo = useMemo(() => generarDiasDelPeriodo(periodo), [periodo]);
  const [hoyLocal] = useState(() => obtenerFechaLocalISO());
  const hoyStr = hoyStrProp || hoyLocal;

  const mapaColoresObjetivo = useMemo(() => {
    const mapa = new Map();
    objetivos.forEach((o) => {
      mapa.set(String(o.id), o.color || COLOR_OBJETIVO_DEFECTO);
    });
    return mapa;
  }, [objetivos]);

  const [fechaSeleccionada, setFechaSeleccionada] = useState(() => {
    if (diasCiclo.some((d) => d.fecha === hoyStr)) return hoyStr;
    if (turnos.length > 0) return turnos[0].fecha;
    return diasCiclo[0]?.fecha || hoyStr;
  });

  // Si cambia el período, deriva automáticamente un día válido dentro del ciclo sin usar setState en useEffect
  const fechaActiva = useMemo(() => {
    if (diasCiclo.some((d) => d.fecha === fechaSeleccionada)) return fechaSeleccionada;
    if (diasCiclo.some((d) => d.fecha === hoyStr)) return hoyStr;
    if (turnos.length > 0 && diasCiclo.some((d) => d.fecha === turnos[0].fecha)) return turnos[0].fecha;
    return diasCiclo[0]?.fecha || hoyStr;
  }, [diasCiclo, fechaSeleccionada, hoyStr, turnos]);

  // Celdas vacías iniciales para alinear el día 26 con su día real de la semana (Lunes = 0 ... Domingo = 6)
  const offsetInicial = useMemo(() => {
    if (diasCiclo.length === 0) return 0;
    const jsDay = diasCiclo[0].diaSemana; // 0 = Domingo, 1 = Lunes...
    return jsDay === 0 ? 6 : jsDay - 1;
  }, [diasCiclo]);

  const turnosDelDiaSeleccionado = useMemo(
    () => turnos.filter((t) => t.fecha === fechaActiva),
    [turnos, fechaActiva]
  );

  const infoDiaSeleccionado = diasCiclo.find((d) => d.fecha === fechaActiva);

  return (
    <div className="space-y-3">
      {/* GRILLA DEL CALENDARIO (26 AL 25) */}
      <div className="bg-[#131E32] p-2.5 sm:p-3.5 rounded-2xl border border-slate-800 space-y-2.5">
        <div className="grid grid-cols-7 text-center text-xs font-semibold text-slate-200 pb-1 border-b border-slate-800/80">
          {DIAS_SEMANA.map((d) => (
            <span key={d} className="truncate">{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {Array.from({ length: offsetInicial }).map((_, idx) => (
            <div key={`empty-${idx}`} className="min-h-[2.75rem]" />
          ))}

          {diasCiclo.map((item) => {
            const turnosDia = turnos.filter((t) => t.fecha === item.fecha);
            const trabajado = turnosDia.length > 0;
            const tieneFranco = turnosDia.some((t) => t.esFrancoOFeriado);
            const esHoy = item.fecha === hoyStr;
            const seleccionado = item.fecha === fechaActiva;

            const coloresDia = [];
            turnosDia.forEach((t) => {
              const colorObj = mapaColoresObjetivo.get(String(t.objetivoId)) || COLOR_OBJETIVO_DEFECTO;
              if (!coloresDia.includes(colorObj)) {
                coloresDia.push(colorObj);
              }
            });

            let estiloDinamico;
            if (trabajado && coloresDia.length === 1) {
              estiloDinamico = {
                backgroundColor: `${coloresDia[0]}26`,
                borderColor: `${coloresDia[0]}8c`
              };
            } else if (trabajado && coloresDia.length > 1) {
              estiloDinamico = {
                background: `linear-gradient(135deg, ${coloresDia[0]}33 50%, ${coloresDia[1]}33 50%)`,
                borderColor: `${coloresDia[0]}8c`
              };
            }

            const claseBase = trabajado
              ? 'text-white font-bold'
              : 'bg-slate-900/90 text-slate-100 border-slate-700/80 font-medium';

            return (
              <button
                key={item.fecha}
                type="button"
                onClick={() => setFechaSeleccionada(item.fecha)}
                style={estiloDinamico}
                className={`min-h-[2.75rem] py-1 px-0.5 min-w-0 rounded-xl border flex flex-col items-center justify-center relative transition ${claseBase} ${
                  seleccionado ? 'ring-2 ring-sky-400 scale-[1.03]' : ''
                }`}
              >
                <span className="text-xs leading-none">
                  {item.dia === 26 || item.dia === 1 ? (
                    <span className="flex flex-col items-center leading-none">
                      <span className="text-[0.7rem] font-bold">{item.dia}</span>
                      <span className="text-[0.55rem] text-slate-200">{NOMBRES_MES_CORTO[item.mes - 1]}</span>
                    </span>
                  ) : (
                    item.dia
                  )}
                </span>

                {/* Indicadores inferiores: colores por objetivo + Franco/Feriado + Hoy */}
                <div className="flex flex-wrap items-center justify-center gap-0.5 mt-1 min-h-[0.375rem] max-w-full px-0.5">
                  {coloresDia.map((colorHex) => (
                    <span
                      key={colorHex}
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: colorHex }}
                    />
                  ))}
                  {tieneFranco && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                  {esHoy && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* LEYENDA DINÁMICA POR OBJETIVO + FRANCO/FERIADO + HOY */}
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 pt-2 border-t border-slate-800/80 text-[0.7rem] text-slate-200">
          {objetivos.map((o) => (
            <span key={o.id} className="flex items-center gap-1 max-w-[9.5rem]">
              <span
                className="w-2 h-2 rounded-full shrink-0 inline-block"
                style={{ backgroundColor: o.color || COLOR_OBJETIVO_DEFECTO }}
              />
              <span className="truncate">{o.nombre}</span>
            </span>
          ))}
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block shrink-0" /> Franco / Feriado
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block shrink-0" /> Hoy
          </span>
        </div>
      </div>

      {/* TARJETA DE DETALLES DEL DÍA SELECCIONADO */}
      <div className="bg-[#131E32] p-4 rounded-2xl border border-slate-800 space-y-3 text-left">
        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-sky-400" />
            <span className="text-sm font-bold text-slate-100">
              {infoDiaSeleccionado
                ? `${infoDiaSeleccionado.dia} de ${NOMBRES_MES_CORTO[infoDiaSeleccionado.mes - 1]} (${fechaActiva})`
                : fechaActiva}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCargarEnFecha(fechaActiva)}
            className="text-xs bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 px-2.5 py-1 rounded-lg flex items-center gap-1 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Cargar
          </button>
        </div>

        {turnosDelDiaSeleccionado.length === 0 ? (
          <div className="py-4 text-center space-y-2">
            <p className="text-xs text-slate-300">
              {modoSencillo ? 'Sin turnos cargados este día.' : 'Día libre / Franco sin turnos cargados.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {turnosDelDiaSeleccionado.map((t) => (
              <TarjetaTurno
                key={t.id}
                turno={t}
                colorObjetivo={mapaColoresObjetivo.get(String(t.objetivoId)) || COLOR_OBJETIVO_DEFECTO}
                modoSencillo={modoSencillo}
                onEditar={onEditarTurno}
                onEliminar={onEliminarTurno}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
