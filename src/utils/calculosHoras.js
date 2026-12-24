// src/utils/calculosHoras.js

export function obtenerFechaLocalISO(fecha = new Date()) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

export function obtenerPeriodoContable(fechaStr) {
  if (!fechaStr || typeof fechaStr !== 'string' || !fechaStr.includes('-')) {
    return obtenerPeriodoContable(obtenerFechaLocalISO());
  }
  const [anio, mes, dia] = fechaStr.split('-').map(Number);
  if (!anio || !mes || !dia) {
    return obtenerPeriodoContable(obtenerFechaLocalISO());
  }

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
    finAnio,
    finMes,
    etiqueta,
    diasCiclo: diasEnMesInicio,
    metaHoras
  };
}

export function moverPeriodo(periodoActual, deltaMeses) {
  const fechaBase = new Date(periodoActual.inicioAnio, periodoActual.inicioMes - 1 + deltaMeses, 1);
  return construirPeriodoDesdeInicio(fechaBase.getFullYear(), fechaBase.getMonth() + 1);
}

export function obtenerDiasParaCierre(periodo) {
  const finMes = periodo.finMes || (periodo.inicioMes === 12 ? 1 : periodo.inicioMes + 1);
  const finAnio = periodo.finAnio || (periodo.inicioMes === 12 ? periodo.inicioAnio + 1 : periodo.inicioAnio);

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const fechaInicio = new Date(periodo.inicioAnio, periodo.inicioMes - 1, 26);
  const fechaCierre = new Date(finAnio, finMes - 1, 25);

  if (hoy > fechaCierre) {
    return { estado: 'cerrado', dias: 0, texto: 'Período cerrado' };
  }
  if (hoy < fechaInicio) {
    const diff = Math.ceil((fechaCierre - fechaInicio) / (1000 * 60 * 60 * 24));
    return { estado: 'futuro', dias: diff, texto: `Faltan ${diff} días para el cierre` };
  }

  const diffDias = Math.ceil((fechaCierre - hoy) / (1000 * 60 * 60 * 24));
  if (diffDias === 0) {
    return { estado: 'hoy', dias: 0, texto: 'Cierra hoy (25)' };
  }
  if (diffDias === 1) {
    return { estado: 'activo', dias: 1, texto: 'Queda 1 día para el cierre' };
  }
  return { estado: 'activo', dias: diffDias, texto: `Quedan ${diffDias} días para el cierre` };
}

export function generarDiasDelPeriodo(periodo) {
  const finMes = periodo.finMes || (periodo.inicioMes === 12 ? 1 : periodo.inicioMes + 1);
  const finAnio = periodo.finAnio || (periodo.inicioMes === 12 ? periodo.inicioAnio + 1 : periodo.inicioAnio);
  const diasMesInicio = new Date(periodo.inicioAnio, periodo.inicioMes, 0).getDate();

  const dias = [];

  for (let d = 26; d <= diasMesInicio; d++) {
    const fecha = `${periodo.inicioAnio}-${String(periodo.inicioMes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const diaSemana = new Date(periodo.inicioAnio, periodo.inicioMes - 1, d).getDay();
    dias.push({ fecha, dia: d, mes: periodo.inicioMes, diaSemana });
  }

  for (let d = 1; d <= 25; d++) {
    const fecha = `${finAnio}-${String(finMes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const diaSemana = new Date(finAnio, finMes - 1, d).getDay();
    dias.push({ fecha, dia: d, mes: finMes, diaSemana });
  }

  return dias;
}

export function desglosarTurno(horaIngreso, horaEgreso) {
  if (!horaIngreso || !horaEgreso || !horaIngreso.includes(':') || !horaEgreso.includes(':')) {
    return { horasDiurnas: 0, horasNocturnas: 0, totalHoras: 0 };
  }
  const [hIn, mIn] = horaIngreso.split(':').map(Number);
  const [hOut, mOut] = horaEgreso.split(':').map(Number);
  if (Number.isNaN(hIn) || Number.isNaN(mIn) || Number.isNaN(hOut) || Number.isNaN(mOut)) {
    return { horasDiurnas: 0, horasNocturnas: 0, totalHoras: 0 };
  }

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
  const horasExtrasComunes = Math.max(0, Number((horasComunes - metaHoras).toFixed(2)));
  const horasFranco = Number(horasFrancoFeriado.toFixed(2));
  const totalHorasExtras = Number((horasExtrasComunes + horasFranco).toFixed(2));

  const valorHora = Number(tarifa?.valorHoraBasica) || 0;
  const totalExtrasACobrar = Math.round(totalHorasExtras * valorHora);

  return {
    totalDiurnas: Number(totalDiurnas.toFixed(2)),
    totalNocturnas: Number(totalNocturnas.toFixed(2)),
    totalTrabajadas,
    horasBasicas,
    horasFaltantes,
    horasExtrasComunes,
    horasFrancoFeriado: horasFranco,
    totalHorasExtras,
    tieneExtras: totalHorasExtras > 0,
    desglosePlata: {
      valorHora,
      totalExtrasACobrar
    }
  };
}

function obtenerRangoMinutosTurno(turno) {
  if (!turno?.fecha || !turno?.horaIngreso || !turno?.horaEgreso) return null;
  const [anio, mes, dia] = turno.fecha.split('-').map(Number);
  const [hIn, mIn] = turno.horaIngreso.split(':').map(Number);
  const [hOut, mOut] = turno.horaEgreso.split(':').map(Number);
  if ([anio, mes, dia, hIn, mIn, hOut, mOut].some(Number.isNaN)) return null;

  const baseMin = Math.floor(Date.UTC(anio, mes - 1, dia) / 60000);
  const inicioRel = hIn * 60 + mIn;
  let finRel = hOut * 60 + mOut;
  if (finRel <= inicioRel) {
    finRel += 24 * 60;
  }
  return { inicio: baseMin + inicioRel, fin: baseMin + finRel };
}

export function buscarSuperposicionTurno(turnoCandidato, turnosExistentes, excluirId = null) {
  const rangoNuevo = obtenerRangoMinutosTurno(turnoCandidato);
  if (!rangoNuevo) return null;

  return (
    turnosExistentes.find((t) => {
      if (excluirId && t.id === excluirId) return false;
      const rangoExistente = obtenerRangoMinutosTurno(t);
      if (!rangoExistente) return false;
      return rangoNuevo.inicio < rangoExistente.fin && rangoExistente.inicio < rangoNuevo.fin;
    }) || null
  );
}

export function filtrarTurnosConObjetivosValidos(listaTurnos, listaObjetivos) {
  if (!Array.isArray(listaTurnos) || !Array.isArray(listaObjetivos)) return [];
  const idsValidos = new Set(listaObjetivos.map((o) => String(o.id)));
  return listaTurnos.filter((t) => t && t.objetivoId && idsValidos.has(String(t.objetivoId)));
}
