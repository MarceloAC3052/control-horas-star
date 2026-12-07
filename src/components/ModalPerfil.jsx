import React, { useEffect, useRef, useState } from 'react';
import { Camera, User, X, Check, RotateCcw } from 'lucide-react';

export default function ModalPerfil({ perfil, esBienvenida = false, onGuardar, onCerrar }) {
  const [form, setForm] = useState({
    nombre: perfil?.nombre || '',
    apellido: perfil?.apellido || '',
    legajo: perfil?.legajo || '',
    fechaIngreso: perfil?.fechaIngreso || '',
    dni: perfil?.dni || '',
    celular: perfil?.celular || '',
    foto: perfil?.foto || '',
    firma: perfil?.firma || ''
  });

  const canvasFirmaRef = useRef(null);
  const dibujandoRef = useRef(false);
  const firmaInicialRef = useRef(perfil?.firma || '');

  useEffect(() => {
    const canvas = canvasFirmaRef.current;
    const firmaGuardada = firmaInicialRef.current;
    if (!canvas || !firmaGuardada) return;

    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = firmaGuardada;
  }, []);

  const obtenerPosicionCanvas = (e) => {
    const canvas = canvasFirmaRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height)
    };
  };

  const iniciarTrazo = (e) => {
    const canvas = canvasFirmaRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(e.pointerId);
    const ctx = canvas.getContext('2d');
    const { x, y } = obtenerPosicionCanvas(e);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    dibujandoRef.current = true;
  };

  const moverTrazo = (e) => {
    if (!dibujandoRef.current) return;
    const canvas = canvasFirmaRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { x, y } = obtenerPosicionCanvas(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finalizarTrazo = () => {
    if (!dibujandoRef.current) return;
    dibujandoRef.current = false;
    const canvas = canvasFirmaRef.current;
    if (!canvas) return;
    setForm((prev) => ({ ...prev, firma: canvas.toDataURL('image/png') }));
  };

  const limpiarFirma = () => {
    const canvas = canvasFirmaRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setForm((prev) => ({ ...prev, firma: '' }));
  };

  // Comprime la imagen a 200x200 px para guardarla liviana en localStorage
  const manejarFoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setForm((prev) => ({ ...prev, foto: dataUrl }));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    onGuardar({
      ...form,
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      legajo: form.legajo.trim(),
      dni: form.dni.trim(),
      celular: form.celular.trim(),
      configurado: true
    });
  };

  return (
    <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-[#131E32] w-full max-w-md rounded-2xl p-5 border border-slate-700 space-y-4 text-left my-auto max-h-[92vh] overflow-y-auto"
      >
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              {esBienvenida ? 'Bienvenido a Control STAR' : 'Mi Perfil de Vigilador'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {esBienvenida
                ? 'Completá tus datos para personalizar tu planilla y horas.'
                : 'Tus datos se guardan solo en este dispositivo.'}
            </p>
          </div>
          {!esBienvenida && (
            <button type="button" onClick={onCerrar} className="text-slate-400 hover:text-slate-200 p-1">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* FOTO DE PERFIL */}
        <div className="flex flex-col items-center gap-2 pt-1">
          <label className="relative cursor-pointer group">
            <div className="w-20 h-20 rounded-full bg-slate-800 border-2 border-sky-400/60 overflow-hidden flex items-center justify-center">
              {form.foto ? (
                <img src={form.foto} alt="Foto perfil" className="w-full h-full object-cover" />
              ) : (
                <User className="w-9 h-9 text-slate-400" />
              )}
            </div>
            <div className="absolute bottom-0 right-0 bg-sky-400 text-slate-950 p-1.5 rounded-full shadow-md">
              <Camera className="w-3.5 h-3.5" />
            </div>
            <input type="file" accept="image/*" onChange={manejarFoto} className="hidden" />
          </label>
          <span className="text-[11px] text-slate-400">Tocá para cargar o cambiar foto</span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Nombre *</label>
            <input
              type="text"
              required
              placeholder="Ej: Marcelo"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Apellido</label>
            <input
              type="text"
              placeholder="Ej: Condori"
              value={form.apellido}
              onChange={(e) => setForm({ ...form, apellido: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">N.º de Legajo</label>
            <input
              type="text"
              placeholder="Ej: 1045"
              value={form.legajo}
              onChange={(e) => setForm({ ...form, legajo: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">DNI</label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="Ej: 33.123.456"
              value={form.dni}
              onChange={(e) => setForm({ ...form, dni: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Fecha de ingreso</label>
            <input
              type="date"
              value={form.fechaIngreso}
              onChange={(e) => setForm({ ...form, fechaIngreso: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">N.º de Celular</label>
            <input
              type="tel"
              placeholder="Ej: 3875123456"
              value={form.celular}
              onChange={(e) => setForm({ ...form, celular: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100"
            />
          </div>
        </div>

        {/* FIRMA DEL OPERARIO PARA LA PLANILLA PDF */}
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between items-center">
            <label className="text-slate-400">Mi firma (sale en la planilla)</label>
            <button
              type="button"
              onClick={limpiarFirma}
              className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Borrar firma
            </button>
          </div>
          <div className="relative bg-white rounded-xl border border-slate-600 overflow-hidden">
            {!form.firma && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-slate-400">
                Dibujá tu firma con el dedo acá
              </span>
            )}
            <canvas
              ref={canvasFirmaRef}
              width={360}
              height={100}
              onPointerDown={iniciarTrazo}
              onPointerMove={moverTrazo}
              onPointerUp={finalizarTrazo}
              onPointerCancel={finalizarTrazo}
              onPointerLeave={finalizarTrazo}
              className="w-full h-24 touch-none cursor-crosshair block"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" /> {esBienvenida ? 'Comenzar a usar la App' : 'Guardar Cambios'}
        </button>
      </form>
    </div>
  );
}
