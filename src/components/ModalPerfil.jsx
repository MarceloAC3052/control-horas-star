import React, { useState } from 'react';
import { Camera, User, X, Check } from 'lucide-react';

export default function ModalPerfil({ perfil, esBienvenida = false, onGuardar, onCerrar }) {
  const [form, setForm] = useState({
    nombre: perfil?.nombre || '',
    apellido: perfil?.apellido || '',
    legajo: perfil?.legajo || '',
    fechaIngreso: perfil?.fechaIngreso || '',
    dni: perfil?.dni || '',
    celular: perfil?.celular || '',
    foto: perfil?.foto || ''
  });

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
        className="bg-[#131E32] w-full max-w-md rounded-2xl p-5 border border-slate-700 space-y-4 text-left my-auto"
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
