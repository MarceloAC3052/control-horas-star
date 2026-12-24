// src/utils/coloresObjetivos.js

export const PALETA_COLORES_OBJETIVO = [
  { nombre: 'Celeste', hex: '#38bdf8' },
  { nombre: 'Violeta', hex: '#a78bfa' },
  { nombre: 'Naranja', hex: '#fb923c' },
  { nombre: 'Rosa', hex: '#f472b6' },
  { nombre: 'Turquesa', hex: '#22d3ee' },
  { nombre: 'Coral', hex: '#fb7185' },
  { nombre: 'Índigo', hex: '#818cf8' },
  { nombre: 'Lima', hex: '#a3e635' }
];

export const COLOR_OBJETIVO_DEFECTO = PALETA_COLORES_OBJETIVO[0].hex;

export function esColorHexValido(color) {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim());
}

export function normalizarObjetivosConColor(listaObjetivos) {
  if (!Array.isArray(listaObjetivos)) return [];
  return listaObjetivos.map((obj, idx) => ({
    ...obj,
    color: esColorHexValido(obj?.color)
      ? obj.color.trim()
      : PALETA_COLORES_OBJETIVO[idx % PALETA_COLORES_OBJETIVO.length].hex
  }));
}

export function obtenerSiguienteColorObjetivo(listaObjetivos) {
  const usados = new Set(
    (listaObjetivos || [])
      .map((o) => (esColorHexValido(o?.color) ? o.color.toLowerCase() : null))
      .filter(Boolean)
  );
  const libre = PALETA_COLORES_OBJETIVO.find((c) => !usados.has(c.hex.toLowerCase()));
  return libre ? libre.hex : PALETA_COLORES_OBJETIVO[listaObjetivos.length % PALETA_COLORES_OBJETIVO.length].hex;
}
