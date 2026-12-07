// src/utils/zipDocx.js
// Lector y escritor ZIP compatible con navegadores modernos (Chrome, Safari iOS 16.4+, Firefox) y Node 18+

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function transformarStream(bytes, streamInstance) {
  const writer = streamInstance.writable.getWriter();
  const lectura = new Response(streamInstance.readable).arrayBuffer();
  await writer.write(bytes);
  await writer.close();
  return new Uint8Array(await lectura);
}

async function descomprimirDeflateRaw(bytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Tu navegador no soporta DecompressionStream para abrir archivos .docx');
  }
  return transformarStream(bytes, new DecompressionStream('deflate-raw'));
}

async function comprimirDeflateRaw(bytes) {
  if (typeof CompressionStream === 'undefined') {
    return { metodo: 0, datos: bytes };
  }
  const comprimido = await transformarStream(bytes, new CompressionStream('deflate-raw'));
  return { metodo: 8, datos: comprimido };
}

export async function leerZip(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8');

  // Buscar End of Central Directory (0x06054b50)
  const minPos = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minPos; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Archivo ZIP/DOCX inválido (no se encontró EOCD).');
  }

  const totalEntradas = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);

  const archivos = new Map();

  for (let i = 0; i < totalEntradas; i++) {
    if (view.getUint32(cdOffset, true) !== 0x02014b50) {
      throw new Error('Cabecera de directorio central inválida en DOCX.');
    }
    const metodo = view.getUint16(cdOffset + 10, true);
    const tamComprimido = view.getUint32(cdOffset + 20, true);
    const lenNombre = view.getUint16(cdOffset + 28, true);
    const lenExtraCD = view.getUint16(cdOffset + 30, true);
    const lenComentario = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const nombre = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + lenNombre));
    cdOffset += 46 + lenNombre + lenExtraCD + lenComentario;

    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) {
      throw new Error(`Cabecera local inválida para ${nombre}`);
    }
    const lenNombreLocal = view.getUint16(localHeaderOffset + 26, true);
    const lenExtraLocal = view.getUint16(localHeaderOffset + 28, true);
    const inicioDatos = localHeaderOffset + 30 + lenNombreLocal + lenExtraLocal;
    const payload = bytes.subarray(inicioDatos, inicioDatos + tamComprimido);

    if (metodo === 0) {
      archivos.set(nombre, new Uint8Array(payload));
    } else if (metodo === 8) {
      archivos.set(nombre, await descomprimirDeflateRaw(payload));
    } else {
      throw new Error(`Método de compresión no soportado (${metodo}) en ${nombre}`);
    }
  }

  return archivos;
}

export async function armarZip(archivosMap) {
  const encoder = new TextEncoder();
  const partesLocales = [];
  const partesCentrales = [];
  let offsetActual = 0;

  for (const [nombre, contenido] of archivosMap.entries()) {
    const raw = contenido instanceof Uint8Array ? contenido : encoder.encode(String(contenido));
    const nombreBytes = encoder.encode(nombre);
    const crc = crc32(raw);
    const { metodo, datos } = await comprimirDeflateRaw(raw);

    // Local file header (30 bytes + nombre)
    const local = new Uint8Array(30 + nombreBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, metodo, true);
    lv.setUint16(10, 0, true); // time
    lv.setUint16(12, 0x5421, true); // date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, datos.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, nombreBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nombreBytes, 30);

    partesLocales.push(local, datos);

    // Central directory header (46 bytes + nombre)
    const central = new Uint8Array(46 + nombreBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true); // UTF-8
    cv.setUint16(10, metodo, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, datos.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, nombreBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offsetActual, true);
    central.set(nombreBytes, 46);

    partesCentrales.push(central);
    offsetActual += local.length + datos.length;
  }

  let tamCD = 0;
  for (const c of partesCentrales) tamCD += c.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, archivosMap.size, true);
  ev.setUint16(10, archivosMap.size, true);
  ev.setUint32(12, tamCD, true);
  ev.setUint32(16, offsetActual, true);
  ev.setUint16(20, 0, true);

  const totalBytes = offsetActual + tamCD + eocd.length;
  const resultado = new Uint8Array(totalBytes);
  let cursor = 0;

  for (const p of partesLocales) {
    resultado.set(p, cursor);
    cursor += p.length;
  }
  for (const c of partesCentrales) {
    resultado.set(c, cursor);
    cursor += c.length;
  }
  resultado.set(eocd, cursor);

  return resultado;
}
