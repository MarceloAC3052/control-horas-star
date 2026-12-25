import React from 'react';
import { Trash2, Pencil, Sun, Moon, MapPin } from 'lucide-react';

export default function TarjetaTurno({
  turno,
  colorObjetivo,
  mostrarFecha = false,
  modoSencillo = false,
  onEditar,
  onEliminar
}) {
  return (
    <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-2 text-left">
      <div className="flex justify-between items-start gap-2">
        <div className="min-w-0">
          {mostrarFecha && (
            <span className="text-xs font-bold text-sky-400 block mb-0.5">{turno.fecha}</span>
          )}
          <div className="flex items-center gap-2 flex-wrap">
            {colorObjetivo && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                style={{ backgroundColor: colorObjetivo }}
              />
            )}
            <h4 className="text-sm font-bold text-slate-100 truncate">{turno.objetivoNombre}</h4>
            {turno.esFrancoOFeriado && (
              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-semibold">
                Franco / Feriado
              </span>
            )}
          </div>
          <p className="text-xs text-sky-400 font-medium mt-0.5">
            {turno.horaIngreso} a {turno.horaEgreso} ({turno.totalHoras} hs)
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onEditar && (
            <button
              type="button"
              onClick={() => onEditar(turno)}
              className="text-slate-300 hover:text-sky-400 p-1"
              title="Editar jornada"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEliminar(turno.id)}
            className="text-slate-300 hover:text-red-400 p-1"
            title="Eliminar jornada"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!modoSencillo && (
        <div className="flex flex-wrap gap-3 text-[11px] text-slate-300 pt-1.5 border-t border-slate-800/80">
          <span className="flex items-center gap-1">
            <Sun className="w-3.5 h-3.5 text-amber-400" /> Diurnas: <strong>{turno.horasDiurnas}h</strong>
          </span>
          <span className="flex items-center gap-1">
            <Moon className="w-3.5 h-3.5 text-indigo-400" /> Nocturnas: <strong>{turno.horasNocturnas}h</strong>
          </span>
          {turno.gpsCapturado && (
            <span className="flex items-center gap-1 text-emerald-400">
              <MapPin className="w-3.5 h-3.5" /> {turno.gpsCapturado}
            </span>
          )}
        </div>
      )}

      {turno.observaciones && (
        <p className="text-xs text-slate-200 italic bg-slate-950/60 p-2 rounded-lg">
          "{turno.observaciones}"
        </p>
      )}
    </div>
  );
}
