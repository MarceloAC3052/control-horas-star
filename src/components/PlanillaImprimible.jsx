import React from 'react';

function LogoSTAR() {
  return (
    <div className="inline-flex flex-col items-center leading-none select-none">
      <svg viewBox="0 0 180 44" className="w-28 h-7" aria-label="STAR">
        <defs>
          <pattern id="star-stripes" width="180" height="4" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="180" height="2" fill="#111111" />
            <rect x="0" y="2" width="180" height="2" fill="#ffffff" />
          </pattern>
          <mask id="star-cutout">
            <rect x="0" y="0" width="180" height="44" fill="white" />
            <polygon
              points="93,12 95.3,18.4 102,18.6 96.7,22.6 98.6,29 93,25.2 87.4,29 89.3,22.6 84,18.6 90.7,18.4"
              fill="black"
            />
          </mask>
        </defs>
        <g mask="url(#star-cutout)">
          <text
            x="90"
            y="38"
            textAnchor="middle"
            fontFamily="Arial Black, Impact, sans-serif"
            fontWeight="900"
            fontSize="42"
            letterSpacing="2"
            fill="#111111"
          >
            STAR
          </text>
          <rect x="0" y="27" width="180" height="17" fill="url(#star-stripes)" opacity="0.85" />
        </g>
        <polygon
          points="93,12 95.3,18.4 102,18.6 96.7,22.6 98.6,29 93,25.2 87.4,29 89.3,22.6 84,18.6 90.7,18.4"
          fill="#ffffff"
        />
      </svg>
      <span className="text-[7px] font-extrabold tracking-[0.14em] text-black mt-0.5">
        SERVICIOS EMPRESARIOS
      </span>
    </div>
  );
}

function CeldaFirma({ activa, firmaOperario }) {
  return (
    <td className="border border-black px-0.5 py-0 align-middle">
      {activa && firmaOperario ? (
        <img
          src={firmaOperario}
          alt="Firma"
          className="h-3 max-w-[44px] mx-auto object-contain block"
        />
      ) : null}
    </td>
  );
}

export default function PlanillaImprimible({
  periodo,
  turnos,
  objetivo,
  resumen,
  operario = '',
  legajo = '',
  firma = '',
  firmaOperario = '',
  modoExportacion = false
}) {
  const firmaActiva = firmaOperario || firma;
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
      nocturnas: 0,
      observaciones: []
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
      if (t.esFrancoOFeriado) fila.observaciones.push('Franco/Fer 100%');
      if (t.observaciones) fila.observaciones.push(t.observaciones);
    });

    return {
      ...fila,
      observacionesTexto: fila.observaciones.join(' · ')
    };
  };

  return (
    <div
      id="planilla-star-print"
      className={`${
        modoExportacion ? 'block w-[1060px]' : 'hidden print:block w-full'
      } bg-white text-black p-2.5 font-sans text-[8.5px] leading-tight`}
    >
      <table className="w-full border-collapse border border-black text-center table-fixed">
        <colgroup>
          <col className="w-[26px]" />
          <col className="w-[46px]" />
          <col className="w-[50px]" />
          <col className="w-[46px]" />
          <col className="w-[50px]" />
          <col className="w-[46px]" />
          <col className="w-[50px]" />
          <col className="w-[46px]" />
          <col className="w-[50px]" />
          <col className="w-[54px]" />
          <col className="w-[46px]" />
          <col className="w-[50px]" />
          <col className="w-[46px]" />
          <col className="w-[50px]" />
          <col className="w-[56px]" />
          <col className="w-[140px]" />
        </colgroup>

        <tbody>
          {/* ENCABEZADO ORIGINAL STAR */}
          <tr>
            <td colSpan={3} className="border border-black p-1 text-center align-middle">
              <LogoSTAR />
            </td>
            <td colSpan={12} className="border border-black p-1.5 text-center align-middle font-bold text-xs tracking-wide">
              PLANILLA DE ASISTENCIA SERVICIOS DE VIGILANCIA
            </td>
            <td colSpan={1} className="border border-black p-1 text-center align-middle text-[8px] font-semibold">
              Rev. 7
            </td>
          </tr>

          {/* DATOS DEL MES, OPERARIO Y CLIENTE */}
          <tr className="text-left text-[8.5px]">
            <td colSpan={2} className="border border-black px-1.5 py-0.5 font-bold bg-gray-50">MES:</td>
            <td colSpan={6} className="border border-black px-1.5 py-0.5">{periodo.etiqueta}</td>
            <td colSpan={2} className="border border-black px-1.5 py-0.5 font-bold bg-gray-50">CLIENTE:</td>
            <td colSpan={6} className="border border-black px-1.5 py-0.5">{objetivo?.nombre || 'Todos los objetivos'}</td>
          </tr>
          <tr className="text-left text-[8.5px]">
            <td colSpan={2} className="border border-black px-1.5 py-0.5 font-bold bg-gray-50">OPERARIO:</td>
            <td colSpan={6} className="border border-black px-1.5 py-0.5">{operario}</td>
            <td colSpan={2} className="border border-black px-1.5 py-0.5 font-bold bg-gray-50">DOMICILIO:</td>
            <td colSpan={6} className="border border-black px-1.5 py-0.5">{objetivo?.direccion || ''}</td>
          </tr>
          <tr className="text-left text-[8.5px]">
            <td colSpan={2} className="border border-black px-1.5 py-0.5 font-bold bg-gray-50">LEGAJO:</td>
            <td colSpan={6} className="border border-black px-1.5 py-0.5">{legajo}</td>
            <td colSpan={2} className="border border-black px-1.5 py-0.5 font-bold bg-gray-50">LOCALIDAD/PCIA.:</td>
            <td colSpan={6} className="border border-black px-1.5 py-0.5">Salta Capital, Salta</td>
          </tr>

          <tr>
            <td colSpan={16} className="border border-black h-2 bg-white" />
          </tr>

          {/* CABECERA DE LA GRILLA DE 16 COLUMNAS */}
          <tr className="bg-gray-100 font-bold text-[8px]">
            <th className="border border-black" />
            <th colSpan={4} className="border border-black py-0.5">TURNO MAÑANA</th>
            <th colSpan={4} className="border border-black py-0.5">TURNO TARDE</th>
            <th className="border border-black" />
            <th colSpan={4} className="border border-black py-0.5">TURNO NOCHE</th>
            <th className="border border-black" />
            <th className="border border-black" />
          </tr>

          <tr className="bg-gray-100 font-bold text-[7.5px]">
            <th className="border border-black" />
            <th colSpan={8} className="border border-black py-0.5 font-semibold">06:00 a 21:00</th>
            <th rowSpan={2} className="border border-black px-0.5 leading-tight">
              Total Horas<br />DIURNAS
            </th>
            <th colSpan={4} className="border border-black py-0.5 font-semibold">21:00 a 06:00</th>
            <th rowSpan={2} className="border border-black px-0.5 leading-tight">
              Total Horas<br />NOCTURNAS
            </th>
            <th rowSpan={2} className="border border-black px-1 leading-tight">
              OBSERVACIONES<br />DEL SUPERVISOR
            </th>
          </tr>

          <tr className="bg-gray-100 text-[7px] font-bold">
            <th className="border border-black py-0.5">Día</th>
            <th className="border border-black py-0.5">Hs Ingreso</th>
            <th className="border border-black py-0.5">Firma Operario</th>
            <th className="border border-black py-0.5">Hs Egreso</th>
            <th className="border border-black py-0.5">Firma Operario</th>
            <th className="border border-black py-0.5">Hs Ingreso</th>
            <th className="border border-black py-0.5">Firma Operario</th>
            <th className="border border-black py-0.5">Hs Egreso</th>
            <th className="border border-black py-0.5">Firma Operario</th>
            <th className="border border-black py-0.5">Hs Ingreso</th>
            <th className="border border-black py-0.5">Firma Operario</th>
            <th className="border border-black py-0.5">Hs Egreso</th>
            <th className="border border-black py-0.5">Firma Operario</th>
          </tr>

          {/* FILAS DEL CICLO (26 AL 25) */}
          {diasCiclo.map((item) => {
            const f = obtenerFilaDia(item);
            return (
              <tr key={`${item.anio}-${item.mes}-${item.dia}`} className="h-[15px] text-[8px]">
                <td className="border border-black font-bold bg-gray-50">
                  {String(item.dia).padStart(2, '0')}
                </td>

                <td className="border border-black">{f.mananaIn}</td>
                <CeldaFirma activa={Boolean(f.mananaIn)} firmaOperario={firmaActiva} />
                <td className="border border-black">{f.mananaOut}</td>
                <CeldaFirma activa={Boolean(f.mananaOut)} firmaOperario={firmaActiva} />

                <td className="border border-black">{f.tardeIn}</td>
                <CeldaFirma activa={Boolean(f.tardeIn)} firmaOperario={firmaActiva} />
                <td className="border border-black">{f.tardeOut}</td>
                <CeldaFirma activa={Boolean(f.tardeOut)} firmaOperario={firmaActiva} />

                <td className="border border-black font-semibold">
                  {f.diurnas > 0 ? Number(f.diurnas.toFixed(2)) : ''}
                </td>

                <td className="border border-black">{f.nocheIn}</td>
                <CeldaFirma activa={Boolean(f.nocheIn)} firmaOperario={firmaActiva} />
                <td className="border border-black">{f.nocheOut}</td>
                <CeldaFirma activa={Boolean(f.nocheOut)} firmaOperario={firmaActiva} />

                <td className="border border-black font-semibold">
                  {f.nocturnas > 0 ? Number(f.nocturnas.toFixed(2)) : ''}
                </td>

                <td className="border border-black text-left px-1 text-[7px] truncate">
                  {f.observacionesTexto}
                </td>
              </tr>
            );
          })}

          {/* TOTALES DIURNAS Y NOCTURNAS */}
          <tr className="font-bold bg-gray-100 h-5 text-[8.5px]">
            <td colSpan={9} className="border border-black text-right pr-2">TOTAL</td>
            <td className="border border-black">{resumen.totalDiurnas}</td>
            <td colSpan={4} className="border border-black text-right pr-2">TOTAL</td>
            <td className="border border-black">{resumen.totalNocturnas}</td>
            <td className="border border-black" />
          </tr>

          <tr>
            <td colSpan={16} className="border border-black h-2 bg-white" />
          </tr>

          {/* TOTAL GENERAL */}
          <tr className="text-[8.5px]">
            <td colSpan={11} className="border border-black" />
            <td colSpan={2} className="border border-black font-bold bg-gray-100 py-1">
              TOTAL GENERAL
            </td>
            <td colSpan={2} className="border border-black font-black bg-gray-50 py-1 text-[9.5px]">
              {resumen.totalTrabajadas} hs
            </td>
            <td className="border border-black" />
          </tr>

          {/* FIRMAS CLIENTE Y SUPERVISOR */}
          <tr className="text-[8px]">
            <td colSpan={2} className="border border-black" />
            <td colSpan={3} className="border border-black pt-6 pb-1 px-2 align-bottom">
              <div className="border-t border-black pt-0.5 font-bold">FIRMA CLIENTE</div>
            </td>
            <td colSpan={2} className="border border-black" />
            <td colSpan={3} className="border border-black pt-6 pb-1 px-2 align-bottom">
              <div className="border-t border-black pt-0.5 font-bold">FIRMA SUPERVISOR</div>
            </td>
            <td colSpan={6} className="border border-black" />
          </tr>

          {/* PIE DEL FORMULARIO ORIGINAL */}
          <tr className="text-[7.5px] text-gray-700 text-left">
            <td colSpan={5} className="border border-black px-1.5 py-0.5">
              Elaboró: Soledad Montoya
            </td>
            <td colSpan={6} className="border border-black px-1.5 py-0.5">
              Aprobó: Equipo de Calidad
            </td>
            <td colSpan={5} className="border border-black px-1.5 py-0.5">
              Fecha: 19-11-2024
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
