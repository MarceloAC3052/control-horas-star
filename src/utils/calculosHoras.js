// src/utils/calculosHoras.js

export function obtenerPeriodoContable(fechaStr) {
  const [anio, mes, dia] = fechaStr.split('-').map(Number);

  let inicioMes = mes;
  let inicioAnio = anio;

  if (dia < 26) {
    inicioMes = mes === 1 ? 12 : mes - 1;
    inicioAnio = mes === 1 ? anio - 1 : anio;
  }

  return construirPeriodoDesdeInicio(inicioAnio, inicioMes);
}

export function construirPeriodoDesdeInicio(inicioAnio, inicioMes) {
  const finMes = inicioMes === 12 ? 1 : inicioMes + 1;
  const finAnio = inicioMes === 12 ? inicioAnio + 1 : inicioAnio;

  const diasEnMesInicio = new Date(inicioAnio, inicioMes, 0).getDate();

  let metaHoras = 208;
  if (diasEnMesInicio === 31) metaHoras = 216;
  else if (diasEnMesInicio < 30) metaHoras = 200;

  const nombresMes = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const idPeriodo = `${inicioAnio}-${String(inicioMes).padStart(2, '0')}`;
  const etiqueta = `26 ${nombresMes[inicioMes - 1]} – 25 ${nombresMes[finMes - 1]}`;

  return {
    idPeriodo,
    inicioAnio,
    inicioMes,
    etiqueta,
    diasCiclo: diasEnMesInicio,
    metaHoras
  };
}

export function moverPeriodo(periodoActual, deltaMeses) {
  const fechaBase = new Date(periodoActual.inicioAnio, periodoActual.inicioMes - 1 + deltaMeses, 1);
  return construirPeriodoDesdeInicio(fechaBase.getFullYear(), fechaBase.getMonth() + 1);
}

export function desglosarTurno(horaIngreso, horaEgreso) {
  const [hIn, mIn] = horaIngreso.split(':').map(Number);
  const [hOut, mOut] = horaEgreso.split(':').map(Number);

  let inicioMin = hIn * 60 + mIn;
  let finMin = hOut * 60 + mOut;

  if (finMin <= inicioMin) {
    finMin += 24 * 60;
  }

  let minDiurnos = 0;
  let minNocturnos = 0;

  for (let m = inicioMin; m < finMin; m++) {
    const minutoDelDia = m % (24 * 60);
    if (minutoDelDia >= 360 && minutoDelDia < 1260) {
      minDiurnos++;
    } else {
      minNocturnos++;
    }
  }

  const horasDiurnas = Number((minDiurnos / 60).toFixed(2));
  const horasNocturnas = Number((minNocturnos / 60).toFixed(2));
  const totalHoras = Number(((finMin - inicioMin) / 60).toFixed(2));

  return {
    horasDiurnas,
    horasNocturnas,
    totalHoras
  };
}

export function calcularResumenPeriodo(turnosDelPeriodo, metaHoras, tarifa) {
  let totalDiurnas = 0;
  let totalNocturnas = 0;
  let horasFrancoFeriado = 0;

  turnosDelPeriodo.forEach((turno) => {
    totalDiurnas += turno.horasDiurnas;
    totalNocturnas += turno.horasNocturnas;
    if (turno.esFrancoOFeriado) {
      horasFrancoFeriado += turno.totalHoras;
    }
  });

  const totalTrabajadas = Number((totalDiurnas + totalNocturnas).toFixed(2));
  const horasComunes = Math.max(0, totalTrabajadas - horasFrancoFeriado);
  const horasBasicas = Math.min(horasComunes, metaHoras);
  const horasFaltantes = Math.max(0, Number((metaHoras - horasComunes).toFixed(2)));
  const horasExtras50 = Math.max(0, Number((horasComunes - metaHoras).toFixed(2)));

  const montoBasico = horasBasicas * tarifa.valorHoraBasica;
  const montoNocturnidad = totalNocturnas * (tarifa.valorHoraBasica * (tarifa.porcentajeNocturnidad / 100));
  const montoExtras50 = horasExtras50 * (tarifa.valorHoraBasica * 1.5);
  const montoExtras100 = horasFrancoFeriado * (tarifa.valorHoraBasica * 2);

  const subtotalBruto = montoBasico + montoNocturnidad + montoExtras50 + montoExtras100 + tarifa.adicionalesFijos;
  const descuentos = subtotalBruto * (tarifa.porcentajeDescuentos / 100);
  const netoEstimado = Math.round(subtotalBruto - descuentos + tarifa.noRemunerativos);

  return {
    totalDiurnas: Number(totalDiurnas.toFixed(2)),
    totalNocturnas: Number(totalNocturnas.toFixed(2)),
    totalTrabajadas,
    horasBasicas,
    horasFaltantes,
    horasExtras50,
    horasExtras100: Number(horasFrancoFeriado.toFixed(2)),
    desglosePlata: {
      montoBasico: Math.round(montoBasico),
      montoNocturnidad: Math.round(montoNocturnidad),
      montoExtras50: Math.round(montoExtras50),
      montoExtras100: Math.round(montoExtras100),
      netoEstimado
    }
  };
}
