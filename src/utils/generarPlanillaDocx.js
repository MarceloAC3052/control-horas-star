// src/utils/generarPlanillaDocx.js
import { leerZip, armarZip } from './zipDocx';

const NS_W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const NS_WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const NS_PIC = 'http://schemas.openxmlformats.org/drawingml/2006/picture';
const NS_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';

function hijosPorTag(padre, ns, localName) {
  const res = [];
  for (let i = 0; i < padre.childNodes.length; i++) {
    const n = padre.childNodes[i];
    if (n.nodeType === 1 && n.namespaceURI === ns && n.localName === localName) {
      res.push(n);
    }
  }
  return res;
}

function decodificarDataUrlBase64(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.includes('base64,')) return null;
  const [cabecera, b64] = dataUrl.split('base64,');
  const ext = cabecera.includes('jpeg') || cabecera.includes('jpg') ? 'jpeg' : 'png';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return { ext, bytes };
}

function asegurarParrafoLimpio(doc, celda, alineacion = 'center') {
  let p = hijosPorTag(celda, NS_W, 'p')[0];
  if (!p) {
    p = doc.createElementNS(NS_W, 'w:p');
    celda.appendChild(p);
  }
  const pPr = hijosPorTag(p, NS_W, 'pPr')[0];
  // Eliminar runs existentes pero conservar pPr
  for (let i = p.childNodes.length - 1; i >= 0; i--) {
    const hijo = p.childNodes[i];
    if (hijo !== pPr) p.removeChild(hijo);
  }
  if (pPr && alineacion) {
    let jc = hijosPorTag(pPr, NS_W, 'jc')[0];
    if (!jc) {
      jc = doc.createElementNS(NS_W, 'w:jc');
      pPr.appendChild(jc);
    }
    jc.setAttributeNS(NS_W, 'w:val', alineacion);
  }
  return p;
}

function escribirTextoEnCelda(doc, celda, texto, { sz = '14', negrita = false, alineacion = 'center', font = 'Arial' } = {}) {
  const p = asegurarParrafoLimpio(doc, celda, alineacion);
  if (!texto) return;

  const r = doc.createElementNS(NS_W, 'w:r');
  const rPr = doc.createElementNS(NS_W, 'w:rPr');

  const rFonts = doc.createElementNS(NS_W, 'w:rFonts');
  rFonts.setAttributeNS(NS_W, 'w:ascii', font);
  rFonts.setAttributeNS(NS_W, 'w:hAnsi', font);
  rFonts.setAttributeNS(NS_W, 'w:cs', font);
  rPr.appendChild(rFonts);

  if (negrita) {
    rPr.appendChild(doc.createElementNS(NS_W, 'w:b'));
    rPr.appendChild(doc.createElementNS(NS_W, 'w:bCs'));
  }

  const wSz = doc.createElementNS(NS_W, 'w:sz');
  wSz.setAttributeNS(NS_W, 'w:val', sz);
  const wSzCs = doc.createElementNS(NS_W, 'w:szCs');
  wSzCs.setAttributeNS(NS_W, 'w:val', sz);
  rPr.appendChild(wSz);
  rPr.appendChild(wSzCs);

  const t = doc.createElementNS(NS_W, 'w:t');
  t.setAttribute('xml:space', 'preserve');
  t.textContent = String(texto);

  r.appendChild(rPr);
  r.appendChild(t);
  p.appendChild(r);
}

function insertarFirmaEnCelda(doc, celda, rIdFirma, idUnico) {
  const p = asegurarParrafoLimpio(doc, celda, 'center');
  const cx = '504000'; // ~1.4 cm (proporción 3.6:1 del canvas 360x100)
  const cy = '140000'; // ~0.39 cm

  const r = doc.createElementNS(NS_W, 'w:r');
  const drawing = doc.createElementNS(NS_W, 'w:drawing');
  const inline = doc.createElementNS(NS_WP, 'wp:inline');
  inline.setAttribute('distT', '0');
  inline.setAttribute('distB', '0');
  inline.setAttribute('distL', '0');
  inline.setAttribute('distR', '0');

  const extent = doc.createElementNS(NS_WP, 'wp:extent');
  extent.setAttribute('cx', cx);
  extent.setAttribute('cy', cy);
  inline.appendChild(extent);

  const effectExtent = doc.createElementNS(NS_WP, 'wp:effectExtent');
  effectExtent.setAttribute('l', '0');
  effectExtent.setAttribute('t', '0');
  effectExtent.setAttribute('r', '0');
  effectExtent.setAttribute('b', '0');
  inline.appendChild(effectExtent);

  const docPr = doc.createElementNS(NS_WP, 'wp:docPr');
  docPr.setAttribute('id', String(idUnico));
  docPr.setAttribute('name', `Firma${idUnico}`);
  inline.appendChild(docPr);

  const cNvGraphicFramePr = doc.createElementNS(NS_WP, 'wp:cNvGraphicFramePr');
  const locks = doc.createElementNS(NS_A, 'a:graphicFrameLocks');
  locks.setAttribute('noChangeAspect', '1');
  cNvGraphicFramePr.appendChild(locks);
  inline.appendChild(cNvGraphicFramePr);

  const graphic = doc.createElementNS(NS_A, 'a:graphic');
  const graphicData = doc.createElementNS(NS_A, 'a:graphicData');
  graphicData.setAttribute('uri', 'http://schemas.openxmlformats.org/drawingml/2006/picture');

  const pic = doc.createElementNS(NS_PIC, 'pic:pic');

  const nvPicPr = doc.createElementNS(NS_PIC, 'pic:nvPicPr');
  const cNvPr = doc.createElementNS(NS_PIC, 'pic:cNvPr');
  cNvPr.setAttribute('id', String(idUnico));
  cNvPr.setAttribute('name', `Firma${idUnico}`);
  const cNvPicPr = doc.createElementNS(NS_PIC, 'pic:cNvPicPr');
  const picLocks = doc.createElementNS(NS_A, 'a:picLocks');
  picLocks.setAttribute('noChangeAspect', '1');
  picLocks.setAttribute('noChangeArrowheads', '1');
  cNvPicPr.appendChild(picLocks);
  nvPicPr.appendChild(cNvPr);
  nvPicPr.appendChild(cNvPicPr);
  pic.appendChild(nvPicPr);

  const blipFill = doc.createElementNS(NS_PIC, 'pic:blipFill');
  const blip = doc.createElementNS(NS_A, 'a:blip');
  blip.setAttributeNS(NS_R, 'r:embed', rIdFirma);
  const stretch = doc.createElementNS(NS_A, 'a:stretch');
  stretch.appendChild(doc.createElementNS(NS_A, 'a:fillRect'));
  blipFill.appendChild(blip);
  blipFill.appendChild(stretch);
  pic.appendChild(blipFill);

  const spPr = doc.createElementNS(NS_PIC, 'pic:spPr');
  spPr.setAttribute('bwMode', 'auto');
  const xfrm = doc.createElementNS(NS_A, 'a:xfrm');
  const off = doc.createElementNS(NS_A, 'a:off');
  off.setAttribute('x', '0');
  off.setAttribute('y', '0');
  const ext = doc.createElementNS(NS_A, 'a:ext');
  ext.setAttribute('cx', cx);
  ext.setAttribute('cy', cy);
  xfrm.appendChild(off);
  xfrm.appendChild(ext);
  const prstGeom = doc.createElementNS(NS_A, 'a:prstGeom');
  prstGeom.setAttribute('prst', 'rect');
  prstGeom.appendChild(doc.createElementNS(NS_A, 'a:avLst'));
  spPr.appendChild(xfrm);
  spPr.appendChild(prstGeom);
  spPr.appendChild(doc.createElementNS(NS_A, 'a:noFill'));
  pic.appendChild(spPr);

  graphicData.appendChild(pic);
  graphic.appendChild(graphicData);
  inline.appendChild(graphic);
  drawing.appendChild(inline);
  r.appendChild(drawing);
  p.appendChild(r);
}

function agruparTurnosPorFila(periodo, turnos) {
  const finMes = periodo.finMes || (periodo.inicioMes === 12 ? 1 : periodo.inicioMes + 1);
  const finAnio = periodo.finAnio || (periodo.inicioMes === 12 ? periodo.inicioAnio + 1 : periodo.inicioAnio);

  const mapaFilas = new Map();

  turnos.forEach((t) => {
    const [anio, mes, dia] = t.fecha.split('-').map(Number);
    let rowIndex = -1;
    if (anio === periodo.inicioAnio && mes === periodo.inicioMes && dia >= 26 && dia <= periodo.diasCiclo) {
      rowIndex = 8 + (dia - 26);
    } else if (anio === finAnio && mes === finMes && dia >= 1 && dia <= 25) {
      rowIndex = 14 + (dia - 1);
    }
    if (rowIndex === -1) return;

    const actual = mapaFilas.get(rowIndex) || {
      mananaIn: '', mananaOut: '',
      tardeIn: '', tardeOut: '',
      nocheIn: '', nocheOut: '',
      diurnas: 0,
      nocturnas: 0,
      observaciones: []
    };

    const horaIn = Number(t.horaIngreso.split(':')[0]);
    if (horaIn >= 6 && horaIn < 13) {
      actual.mananaIn = t.horaIngreso;
      actual.mananaOut = t.horaEgreso;
    } else if (horaIn >= 13 && horaIn < 18) {
      actual.tardeIn = t.horaIngreso;
      actual.tardeOut = t.horaEgreso;
    } else {
      actual.nocheIn = t.horaIngreso;
      actual.nocheOut = t.horaEgreso;
    }

    actual.diurnas += t.horasDiurnas;
    actual.nocturnas += t.horasNocturnas;
    if (t.esFrancoOFeriado) actual.observaciones.push('Franco / Feriado');
    if (t.observaciones) actual.observaciones.push(t.observaciones);

    mapaFilas.set(rowIndex, actual);
  });

  return mapaFilas;
}

export async function generarPlanillaDocxBlob({
  periodo,
  turnos,
  objetivo,
  resumen,
  operario = '',
  legajo = '',
  localidad = 'Salta Capital, Salta',
  firma = '',
  plantillaUrl = '/PlanillaDeAsistencias26al25.docx',
  plantillaBuffer = null
}) {
  let buffer = plantillaBuffer;
  if (!buffer) {
    const resp = await fetch(plantillaUrl);
    if (!resp.ok) {
      throw new Error('No se pudo cargar la plantilla original PlanillaDeAsistencias26al25.docx');
    }
    buffer = await resp.arrayBuffer();
  }

  const archivos = await leerZip(buffer);
  const decoder = new TextDecoder('utf-8');
  const encoder = new TextEncoder();
  const parser = new DOMParser();
  const serializer = new XMLSerializer();

  const docXml = decoder.decode(archivos.get('word/document.xml'));
  const doc = parser.parseFromString(docXml, 'application/xml');

  const tabla = doc.getElementsByTagNameNS(NS_W, 'tbl')[0];
  if (!tabla) {
    throw new Error('La plantilla Word no contiene la tabla esperada.');
  }
  const filas = hijosPorTag(tabla, NS_W, 'tr');

  // Encabezado: MES / CLIENTE / OPERARIO / DOMICILIO / LEGAJO / LOCALIDAD
  const celdasFila1 = hijosPorTag(filas[1], NS_W, 'tc');
  escribirTextoEnCelda(doc, celdasFila1[1], periodo.etiqueta, { sz: '16', negrita: true });
  escribirTextoEnCelda(doc, celdasFila1[3], objetivo?.nombre || 'Todos los objetivos', { sz: '16', negrita: true });

  const celdasFila2 = hijosPorTag(filas[2], NS_W, 'tc');
  escribirTextoEnCelda(doc, celdasFila2[1], operario, { sz: '16' });
  escribirTextoEnCelda(doc, celdasFila2[3], objetivo?.direccion || '', { sz: '15' });

  const celdasFila3 = hijosPorTag(filas[3], NS_W, 'tc');
  escribirTextoEnCelda(doc, celdasFila3[1], legajo, { sz: '16' });
  escribirTextoEnCelda(doc, celdasFila3[3], localidad, { sz: '15' });

  // Preparar firma si existe en perfil
  const firmaDecodificada = decodificarDataUrlBase64(firma);
  const rIdFirma = 'rIdFirmaOperario';
  if (firmaDecodificada) {
    const nombreMedia = `media/firma_operario.${firmaDecodificada.ext}`;
    archivos.set(`word/${nombreMedia}`, firmaDecodificada.bytes);

    const relsXml = decoder.decode(archivos.get('word/_rels/document.xml.rels'));
    const relsDoc = parser.parseFromString(relsXml, 'application/xml');
    const rootRels = relsDoc.documentElement;

    const rel = relsDoc.createElementNS(NS_REL, 'Relationship');
    rel.setAttribute('Id', rIdFirma);
    rel.setAttribute('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image');
    rel.setAttribute('Target', nombreMedia);
    rootRels.appendChild(rel);

    archivos.set('word/_rels/document.xml.rels', encoder.encode(serializer.serializeToString(relsDoc)));
  }

  // Llenar filas 8..38 (días 26 al 25)
  const mapaFilas = agruparTurnosPorFila(periodo, turnos);
  let idDibujo = 100;

  for (const [rowIdx, datos] of mapaFilas.entries()) {
    const fila = filas[rowIdx];
    if (!fila) continue;
    const celdas = hijosPorTag(fila, NS_W, 'tc');

    // Mañana
    if (datos.mananaIn) {
      escribirTextoEnCelda(doc, celdas[1], datos.mananaIn, { sz: '14' });
      if (firmaDecodificada) insertarFirmaEnCelda(doc, celdas[2], rIdFirma, idDibujo++);
      escribirTextoEnCelda(doc, celdas[3], datos.mananaOut, { sz: '14' });
      if (firmaDecodificada) insertarFirmaEnCelda(doc, celdas[4], rIdFirma, idDibujo++);
    }

    // Tarde
    if (datos.tardeIn) {
      escribirTextoEnCelda(doc, celdas[5], datos.tardeIn, { sz: '14' });
      if (firmaDecodificada) insertarFirmaEnCelda(doc, celdas[6], rIdFirma, idDibujo++);
      escribirTextoEnCelda(doc, celdas[7], datos.tardeOut, { sz: '14' });
      if (firmaDecodificada) insertarFirmaEnCelda(doc, celdas[8], rIdFirma, idDibujo++);
    }

    // Total Diurnas del día
    if (datos.diurnas > 0) {
      escribirTextoEnCelda(doc, celdas[9], String(Number(datos.diurnas.toFixed(2))), { sz: '14', negrita: true });
    }

    // Noche
    if (datos.nocheIn) {
      escribirTextoEnCelda(doc, celdas[10], datos.nocheIn, { sz: '14' });
      if (firmaDecodificada) insertarFirmaEnCelda(doc, celdas[11], rIdFirma, idDibujo++);
      escribirTextoEnCelda(doc, celdas[12], datos.nocheOut, { sz: '14' });
      if (firmaDecodificada) insertarFirmaEnCelda(doc, celdas[13], rIdFirma, idDibujo++);
    }

    // Total Nocturnas del día
    if (datos.nocturnas > 0) {
      escribirTextoEnCelda(doc, celdas[14], String(Number(datos.nocturnas.toFixed(2))), { sz: '14', negrita: true });
    }

    // Observaciones
    if (datos.observaciones.length > 0) {
      escribirTextoEnCelda(doc, celdas[15], datos.observaciones.join(' · '), { sz: '12', alineacion: 'left' });
    }
  }

  // Fila 39: TOTAL Diurnas y TOTAL Nocturnas
  const celdasTotal = hijosPorTag(filas[39], NS_W, 'tc');
  escribirTextoEnCelda(doc, celdasTotal[1], String(resumen.totalDiurnas), { sz: '16', negrita: true });
  escribirTextoEnCelda(doc, celdasTotal[3], String(resumen.totalNocturnas), { sz: '16', negrita: true });

  // Fila 41: TOTAL GENERAL
  const celdasTotalGral = hijosPorTag(filas[41], NS_W, 'tc');
  escribirTextoEnCelda(doc, celdasTotalGral[2], `${resumen.totalTrabajadas} hs`, { sz: '18', negrita: true });

  archivos.set('word/document.xml', encoder.encode(serializer.serializeToString(doc)));

  const zipBytes = await armarZip(archivos);
  return new Blob([zipBytes], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
}
