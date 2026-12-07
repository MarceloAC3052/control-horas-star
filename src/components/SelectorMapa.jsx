import React, { useEffect, useRef, useState } from 'react';

export default function SelectorMapa({ coordsIniciales, onConfirmar, onCancelar }) {
  const mapaRef = useRef(null);
  const instanciaMapa = useRef(null);
  const coordsInicialesRef = useRef(coordsIniciales);
  const [puntoTemporal, setPuntoTemporal] = useState(coordsIniciales || '-24.78590, -65.41170');

  useEffect(() => {
    if (!window.L || instanciaMapa.current) return;

    const iniciales = coordsInicialesRef.current;
    let lat = -24.7859;
    let lng = -65.4117;
    if (iniciales && iniciales.includes(',')) {
      const partes = iniciales.split(',').map((n) => parseFloat(n.trim()));
      if (!isNaN(partes[0]) && !isNaN(partes[1])) {
        lat = partes[0];
        lng = partes[1];
      }
    }

    const map = window.L.map(mapaRef.current).setView([lat, lng], 15);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(map);

    const marker = window.L.marker([lat, lng]).addTo(map);

    map.on('click', (e) => {
      const { lat: newLat, lng: newLng } = e.latlng;
      marker.setLatLng([newLat, newLng]);
      setPuntoTemporal(`${newLat.toFixed(5)}, ${newLng.toFixed(5)}`);
    });

    instanciaMapa.current = map;

    return () => {
      map.remove();
      instanciaMapa.current = null;
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-black/85 z-[60] flex flex-col justify-center p-4">
      <div className="bg-[#131E32] rounded-2xl border border-slate-700 overflow-hidden max-w-md w-full mx-auto">
        <div className="p-3 flex justify-between items-center border-b border-slate-800 gap-2">
          <span className="text-xs font-bold text-sky-400">Tocá el punto exacto</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCancelar}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold px-2.5 py-1.5 rounded-lg"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => onConfirmar(puntoTemporal)}
              className="bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg"
            >
              Confirmar
            </button>
          </div>
        </div>
        <div ref={mapaRef} className="w-full h-80 z-10" />
      </div>
    </div>
  );
}
