// Editar aquí los datos comerciales y el contenido multimedia.
window.JJD = {
  banner: {
    title: "Tu moto.",
    accent: "En mejores manos.",
    copy: "Planifica el mantenimiento según tu modelo y kilometraje, consulta el plan y coordina la visita con el taller.",
    image: "assets/moto-taller.jpg",
    credit: "Imagen ilustrativa"
  },
  contacts: [
    { name: "Sede Dos", number: "573213700844", address: "Carrera 80 #42C-19 Sur, Bogotá", placeId:"ChIJ8f_ZEAOZP44R005O61R6Utw", query:"JJD MOTOS CENTRO DE SERVICIO AUTORIZADO BAJAJ, Carrera 80 #42C-19 Sur, Bogotá", alternative:"https://www.waze.com/live-map/directions?to=place.ChIJ8f_ZEAOZP44R005O61R6Utw" },
    { name: "Atención Digital", number: "573223051696", address: "Transversal 78J #49B-38 Sur, Catalina II, Bogotá", note: "WhatsApp confirma el número. El mapa busca la dirección de referencia en Catalina II. Confirma con el taller el punto de atención antes de desplazarte.", query:"Transversal 78J #49B-38 Sur, Catalina II, Bogotá, Colombia", alternative:"https://www.waze.com/live-map/directions?q=Transversal%2078J%20%2349B-38%20Sur%20Bogot%C3%A1" }
  ],
  chatContact: 1,
  socials: [
    { name: "Instagram", url: "https://www.instagram.com/jjsmotosservice/" },
    { name: "Facebook", url: "https://www.facebook.com/JjsmotosPuntoBajaj/" }
  ],
  models: window.JJD_CATALOG,
  components: [
    { name: "Motor", at: [0,0.78,0], text: "Consulta aceite, filtro y posibles fugas según el modelo." },
    { name: "Freno delantero", at: [1.48,0.55,0.14], text: "Consulta desgaste de pastillas o bandas y estado del sistema de frenos." },
    { name: "Transmisión", at: [-1.12,0.56,0.18], text: "Consulta ajuste, lubricación y desgaste de cadena, piñón y corona según el modelo." }
  ],
  parts: [
    { name: "Aceite y filtros", copy: "Consulta la referencia y especificación para tu motor." },
    { name: "Frenos", copy: "Consulta pastillas o bandas según el sistema de tu moto." },
    { name: "Kit de arrastre", copy: "Consulta cadena, piñón y corona para tu modelo." }
  ],
  // Ejemplos de formato: {type:"image",src:"assets/fachada.jpg",title:"Fachada",alt:"Descripción"}.
  // Videos locales o directos: {type:"video",src:"assets/taller.mp4",title:"Recorrido",poster:"assets/portada.jpg"}.
  media: [
    {type:"image",src:"assets/rotulo-fachada.png",title:"Rótulo de fachada",alt:"Letrero de Grupo UMA, JJS Motos y Bajaj",copy:"Recorte de la fotografía de fachada aportada desde Google Maps."},
    {type:"image",src:"assets/escudo-whatsapp.png",title:"Avatar de WhatsApp",alt:"Escudo JJS Motos",copy:"Recorte del perfil de Atención Digital."},
    {type:"image",src:"assets/marca-360.png",title:"JJD Motos 360°",alt:"Identidad gráfica JJD Motos 360°",copy:"Recorte del banner del perfil Sede Dos."}
  ]
};
