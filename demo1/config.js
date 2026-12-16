/* Seller settings. This is the only file you need to edit to make the page yours. */
window.STORE_CONFIG = {
  // Your shop name, shown in the header, the footer and the browser tab.
  brand: 'Canciones Infinitas',

  // Where orders are sent. Fill in at least one.
  //   orderEmail: the address that receives order requests.
  //   whatsapp:   your number with country code, digits only, e.g. '15551234567'.
  // While both are empty, buyers can only copy their order as text.
  orderEmail: 'merblasa@gmail.com',
  whatsapp: '34619776772',

  currency: '€',

  // Song packages. `featured: true` highlights one card.
  packages: [
    {
      id: 'essential',
      name: 'Essential',
      price: 9.9,
      tagline: 'Un detalle musical breve y emocionante.',
      items: [
        'Canción personalizada de 45–60 segundos',
        'Letra basada en la historia del cliente',
        'Descarga en MP3',
        'Enlace privado para compartir',
        '1 versión inicial',
        'Sin revisiones incluidas',
      ],
      note: 'Formato corto, ideal para un detalle especial o para probar la experiencia.',
    },
    {
      id: 'signature',
      name: 'Signature',
      price: 29.9,
      featured: true,
      tagline: 'La forma más completa de regalar una canción personalizada.',
      items: [
        'Canción personalizada completa de aproximadamente 2–3 minutos',
        'Letra escrita a partir de la historia del cliente',
        'Descarga en MP3',
        'Hoja con la letra en PDF',
        'Enlace privado para compartir',
        'Página de regalo con dedicatoria',
        'Tarjeta QR imprimible',
        '1 revisión incluida',
      ],
      includes: ['qr'],
    },
    {
      id: 'deluxe',
      name: 'Deluxe',
      price: 59.9,
      tagline: 'Para bodas, aniversarios y momentos únicos.',
      items: [
        'Todo lo incluido en Signature',
        'Canción completa de 3–4 minutos',
        '2 versiones musicales para elegir',
        'Vídeo con fotos y presentación personalizada',
        'Mensaje de voz antes de la canción',
        'Entrega programada para el día y hora elegidos',
        'Archivo WAV de alta calidad',
        'Hasta 3 revisiones',
      ],
      includes: ['qr', 'slideshow', 'wav'],
    },
  ],

  // Bigger projects, shown as two wide cards under the packages.
  specials: [
    {
      id: 'tribute',
      name: 'Homenaje familiar o de grupo',
      price: 129,
      from: true,
      icon: 'group',
      tagline: 'Para bodas, jubilaciones, reuniones familiares y homenajes.',
      items: [
        'Canción creada a partir de los recuerdos de varias personas',
        'Página privada para compartir',
        'MP3 y letra en PDF',
        'Opción de incluir varios nombres y dedicatorias',
        'Hasta 5 colaboradores incluidos',
      ],
      note: 'Cada colaborador adicional: +10 €.',
    },
    {
      id: 'jingle',
      name: 'Jingle para negocio',
      price: 249,
      from: true,
      icon: 'biz',
      tagline: 'Para tiendas, marcas, podcasts, creadores y pequeños negocios.',
      items: [
        'Jingle de 15–30 segundos',
        'Tres versiones o cortes',
        'Entrega en MP3 y WAV',
        'Licencia de uso comercial por escrito',
        'Una ronda de cambios',
      ],
      note: 'El precio final depende de la duración, el número de versiones y el uso comercial.',
    },
  ],

  // Extras a buyer can add in the order form. `id` links to `includes` above.
  addons: [
    { id: 'version', name: 'Versión adicional', price: 5.9 },
    { id: 'slideshow', name: 'Vídeo con fotos', price: 19.9 },
    { id: 'instrumental', name: 'Versión instrumental o karaoke', price: 9.9 },
    { id: 'wav', name: 'Archivo WAV', price: 9.9 },
    { id: 'verse', name: 'Estrofa adicional', price: 7.9 },
    { id: 'qr', name: 'Tarjeta QR imprimible', price: 5.9 },
    { id: 'express', name: 'Entrega exprés en 24 horas', price: 9.9 },
  ],

  // Choices in the order form.
  occasions: ['Birthday', 'Anniversary', 'Love song', 'Wedding', 'Proposal', 'For Mom', 'For Dad', 'Friendship', 'Graduation', 'New baby',
    'Retirement', 'Thank you', 'Get well soon', 'In memory', 'For a pet', 'Team or office', 'Just because', 'Something else'],
  sounds: ['Surprise me', 'Warm acoustic', 'Feel-good pop', 'R&B and soul', 'Country', 'Rock anthem', 'Latin (bachata, cumbia, merengue, vallenato)', 'Orchestral'],
};
