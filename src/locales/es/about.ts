export default {
  title: 'Acerca de SVGDO',
  subtitle: 'Dibuja vectores, ajusta trazados y edita el código SVG en el navegador.',
  intent: {
    title: 'Empieza con un trazado',
    desc: 'Abre un SVG o crea un lienzo en blanco. Arrastra un punto cuadrado para mover el ancla o un tirador redondo para ajustar la curva. Prueba ambos en el ala del colibrí.',
  },
  process: {
    title: 'Alterna entre el lienzo y el código',
    desc: 'La vista dividida sincroniza el dibujo y el código. Mientras escribes una etiqueta XML, el lienzo conserva la última vista previa válida.',
  },
  tech: {
    title: 'Cómo funciona',
    desc: 'SVGDO usa el DOM de SVG para editar y Canvas para exportar imágenes de mapa de bits.',
  },
  features: {
    privacy: 'Edición local',
    privacyDesc:
      'Tu trabajo se mantiene en esta pestaña. Antes de cerrarla o recargarla, guarda un SVG para poder seguir editando sus trazados y capas.',
    performance: 'Trazados y capas',
    performanceDesc:
      'Bloquea el fondo y ajusta cada capa por separado. Convierte las formas básicas en trazados para mover sus puntos.',
    design: 'Formatos de salida',
    designDesc: 'Guarda en SVG, PNG, WebP o JPEG. También puedes copiar JSX o un URI de datos para CSS.',
  },
  contact: {
    title: 'Contacto',
    desc: 'Para informar de un error, indica el dispositivo, el navegador y los pasos para reproducirlo.',
  },
}
