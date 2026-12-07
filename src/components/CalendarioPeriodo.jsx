import React, { useState, useMemo } from 'react';
import { Plus, Calendar as CalendarIcon } from 'lucide-react';
import { generarDiasDelPeriodo, obtenerFechaLocalISO } from '../utils/calculosHoras';
import TarjetaTurno from './TarjetaTurno';

const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const NOMBRES_MES_CORTO = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export default function CalendarioPeriodo({
  periodo,
  turnos,
  hoyStr: hoyStrProp,
  onEditarTurno,
  onEliminarTurno,
  onCargarEnFecha
}) {
  const diasCiclo = useMemo(() => generarDiasDelPeriodo(periodo), [periodo]);
  const [hoyLocal] = useState(() => obtenerFechaLocalISO());
  const hoyStr = hoyStrProp || hoyLocal;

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
      <div className="bg-[#131E32] p-3.5 rounded-2xl border border-slate-800 space-y-2.5">
        <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-slate-400 pb-1 border-b border-slate-800/80">
          {DIAS_SEMANA.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: offsetInicial }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-11" />
          ))}

          {diasCiclo.map((item) => {
            const turnosDia = turnos.filter((t) => t.fecha === item.fecha);
            const trabajado = turnosDia.length > 0;
            const tieneFranco = turnosDia.some((t) => t.esFrancoOFeriado);
            const esHoy = item.fecha === hoyStr;
            const seleccionado = item.fecha === fechaActiva;

            let estiloBase = 'bg-slate-900/70 text-slate-300 border-slate-800';
            if (trabajado && tieneFranco) {
              estiloBase = 'bg-amber-500/20 text-amber-200 border-amber-500/50 font-bold';
            } else if (trabajado) {
              estiloBase = 'bg-sky-500/20 text-sky-200 border-sky-500/50 font-bold';
            }

            return (
              <button
                key={item.fecha}
                type="button"
                onClick={() => setFechaSeleccionada(item.fecha)}
                className={`h-11 rounded-xl border flex flex-col items-center justify-center relative transition ${estiloBase} ${
                  seleccionado ? 'ring-2 ring-sky-400 scale-[1.03]' : ''
                }`}
              >
                <span className="text-xs leading-none">
                  {item.dia === 26 || item.dia === 1 ? (
                    <span className="text-[10px] font-bold">
                      {item.dia} <span className="text-[8px] opacity-75">{NOMBRES_MES_CORTO[item.mes - 1]}</span>
                    </span>
                  ) : (
                    item.dia
                  )}
                </span>

                {/* Indicador inferior de turno o día actual */}
                <div className="flex items-center gap-0.5 mt-1 h-1.5">
                  {trabajado && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        tieneFranco ? 'bg-amber-400' : 'bg-sky-400'
                      }`}
                    />
                  )}
                  {esHoy && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* LEYENDA RÁPIDA */}
        <div className="flex justify-center gap-4 pt-1.5 border-t border-slate-800/80 text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" /> Trabajado
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Franco / Feriado
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" /> Hoy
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
            <p className="text-xs text-slate-400">Día libre / Franco sin turnos cargados.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {turnosDelDiaSeleccionado.map((t) => (
              <TarjetaTurno
                key={t.id}
                turno={t}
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
