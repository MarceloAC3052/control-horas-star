import React from 'react';

export default function PlanillaImprimible({
  periodo,
  turnos,
  objetivo,
  resumen,
  operario = '',
  legajo = '',
  modoExportacion = false
}) {
  const diasCiclo = [];
  const totalDiasMesInicio = periodo.diasCiclo;

  for (let d = 26; d <= totalDiasMesInicio; d++) {
    diasCiclo.push({ dia: d, mes: periodo.inicioMes, anio: periodo.inicioAnio });
  }
  const finMes = periodo.inicioMes === 12 ? 1 : periodo.inicioMes + 1;
  const finAnio = periodo.inicioMes === 12 ? periodo.inicioAnio + 1 : periodo.inicioAnio;
  for (let d = 1; d <= 25; d++) {
    diasCiclo.push({ dia: d, mes: finMes, anio: finAnio });
  }

  const obtenerFilaDia = ({ dia, mes, anio }) => {
    const fechaISO = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    const turnosDia = turnos.filter((t) => t.fecha === fechaISO);

    const fila = {
      mananaIn: '', mananaOut: '',
      tardeIn: '', tardeOut: '',
      nocheIn: '', nocheOut: '',
      diurnas: 0,
      nocturnas: 0
    };

    turnosDia.forEach((t) => {
      const horaIn = Number(t.horaIngreso.split(':')[0]);
      if (horaIn >= 6 && horaIn < 13) {
        fila.mananaIn = t.horaIngreso;
        fila.mananaOut = t.horaEgreso;
      } else if (horaIn >= 13 && horaIn < 19) {
        fila.tardeIn = t.horaIngreso;
        fila.tardeOut = t.horaEgreso;
      } else {
        fila.nocheIn = t.horaIngreso;
        fila.nocheOut = t.horaEgreso;
      }
      fila.diurnas += t.horasDiurnas;
      fila.nocturnas += t.horasNocturnas;
    });

    return fila;
  };

  return (
    <div
      id="planilla-star-print"
      className={`${
        modoExportacion ? 'block w-[1040px]' : 'hidden print:block w-full'
      } bg-white text-black p-3 font-sans text-[9px] leading-tight`}
    >
      {/* ENCABEZADO SUPERIOR */}
      <table className="w-full border-collapse border border-black mb-1">
        <tbody>
          <tr>
            <td className="border border-black p-1.5 w-1/4 text-center align-middle">
              <div className="font-black text-base tracking-widest">STAR</div>
              <div className="text-[7px] font-bold tracking-wider">SERVICIOS EMPRESARIOS</div>
            </td>
            <td className="border border-black p-1.5 w-2/4 text-center align-middle font-bold text-xs">
              PLANILLA DE ASISTENCIA SERVICIOS DE VIGILANCIA
            </td>
            <td className="border border-black p-1.5 w-1/4 text-right align-top text-[8px]">
              <div>Rev. 7</div>
              <div>Fecha: 19-11-2024</div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* DATOS DEL OPERARIO Y CLIENTE */}
      <table className="w-full border-collapse border border-black mb-1 text-[8.5px]">
        <tbody>
          <tr>
            <td className="border border-black px-1.5 py-1 w-1/3">
              <strong>MES:</strong> {periodo.etiqueta}
            </td>
            <td className="border border-black px-1.5 py-1 w-2/3">
              <strong>CLIENTE:</strong> {objetivo?.nombre || 'Todos los objetivos'}
            </td>
          </tr>
          <tr>
            <td className="border border-black px-1.5 py-1">
              <strong>OPERARIO:</strong> {operario}
            </td>
            <td className="border border-black px-1.5 py-1">
              <strong>DOMICILIO:</strong> {objetivo?.direccion || ''}
            </td>
          </tr>
          <tr>
            <td className="border border-black px-1.5 py-1">
              <strong>LEGAJO:</strong> {legajo}
            </td>
            <td className="border border-black px-1.5 py-1">
              <strong>LOCALIDAD/PCIA.:</strong> Salta Capital, Salta
            </td>
          </tr>
        </tbody>
      </table>

      {/* GRILLA DE HORARIOS 26 AL 25 */}
      <table className="w-full border-collapse border border-black text-center text-[8px]">
        <thead>
          <tr className="bg-gray-100 font-bold">
            <th rowSpan={2} className="border border-black w-7">Día</th>
            <th colSpan={4} className="border border-black">TURNO MAÑANA</th>
            <th colSpan={4} className="border border-black">TURNO TARDE</th>
            <th rowSpan={2} className="border border-black w-14">Total Horas<br />DIURNAS<br /><span className="text-[7px] font-normal">06:00 a 21:00</span></th>
            <th colSpan={4} className="border border-black">TURNO NOCHE</th>
            <th rowSpan={2} className="border border-black w-14">Total Horas<br />NOCTURNAS<br /><span className="text-[7px] font-normal">21:00 a 06:00</span></th>
          </tr>
          <tr className="bg-gray-100 text-[7px]">
            <th className="border border-black">Hs Ingreso</th>
            <th className="border border-black">Firma Operario</th>
            <th className="border border-black">Hs Egreso</th>
            <th className="border border-black">Firma Operario</th>
            <th className="border border-black">Hs Ingreso</th>
            <th className="border border-black">Firma Operario</th>
            <th className="border border-black">Hs Egreso</th>
            <th className="border border-black">Firma Operario</th>
            <th className="border border-black">Hs Ingreso</th>
            <th className="border border-black">Firma Operario</th>
            <th className="border border-black">Hs Egreso</th>
            <th className="border border-black">Firma Operario</th>
          </tr>
        </thead>
        <tbody>
          {diasCiclo.map((item) => {
            const f = obtenerFilaDia(item);
            return (
              <tr key={`${item.anio}-${item.mes}-${item.dia}`} className="h-[14px]">
                <td className="border border-black font-bold bg-gray-50">
                  {String(item.dia).padStart(2, '0')}
                </td>
                <td className="border border-black">{f.mananaIn}</td>
                <td className="border border-black"></td>
                <td className="border border-black">{f.mananaOut}</td>
                <td className="border border-black"></td>
                <td className="border border-black">{f.tardeIn}</td>
                <td className="border border-black"></td>
                <td className="border border-black">{f.tardeOut}</td>
                <td className="border border-black"></td>
                <td className="border border-black font-semibold">
                  {f.diurnas > 0 ? Number(f.diurnas.toFixed(2)) : ''}
                </td>
                <td className="border border-black">{f.nocheIn}</td>
                <td className="border border-black"></td>
                <td className="border border-black">{f.nocheOut}</td>
                <td className="border border-black"></td>
                <td className="border border-black font-semibold">
                  {f.nocturnas > 0 ? Number(f.nocturnas.toFixed(2)) : ''}
                </td>
              </tr>
            );
          })}

          <tr className="font-bold bg-gray-100 h-5">
            <td colSpan={9} className="border border-black text-right pr-2">TOTAL</td>
            <td className="border border-black">{resumen.totalDiurnas}</td>
            <td colSpan={4} className="border border-black text-right pr-2">TOTAL</td>
            <td className="border border-black">{resumen.totalNocturnas}</td>
          </tr>
        </tbody>
      </table>

      {/* PIE CON OBSERVACIONES, FIRMAS Y TOTAL GENERAL */}
      <table className="w-full border-collapse border border-black mt-1 text-[8px]">
        <tbody>
          <tr>
            <td className="border border-black p-1.5 w-1/2 align-top h-12">
              <strong>OBSERVACIONES DEL SUPERVISOR:</strong>
            </td>
            <td className="border border-black p-1.5 w-1/6 text-center align-bottom">
              <div className="border-t border-black pt-0.5 font-bold">FIRMA CLIENTE</div>
            </td>
            <td className="border border-black p-1.5 w-1/6 text-center align-bottom">
              <div className="border-t border-black pt-0.5 font-bold">FIRMA SUPERVISOR</div>
            </td>
            <td className="border border-black p-1.5 w-1/6 text-center align-middle bg-gray-100">
              <div className="font-bold text-[8px]">TOTAL GENERAL</div>
              <div className="text-sm font-black mt-0.5">{resumen.totalTrabajadas} hs</div>
            </td>
          </tr>
        </tbody>
      </table>

      <div className="flex justify-between text-[7.5px] text-gray-600 mt-1 px-1">
        <span>Elaboró: Soledad Montoya</span>
        <span>Aprobó: Equipo de Calidad</span>
      </div>
    </div>
  );
}
