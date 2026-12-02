(() => {
  const data = window.JJD;
  const el = id => document.getElementById(id);

  const wa = (number, message) => "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
  const contact = data.contacts[data.chatContact];
  const profileKey = "jjd-motos-demo";

  const option = (label, value) => new Option(label, value);
  function node(tag, content) {
    const result = document.createElement(tag);
    if (content) result.textContent = content;
    return result;
  }
  function link(label, url) {
    const result = node("a",label);
    result.href = url;
    result.target = "_blank";
    result.rel = "noopener noreferrer";
    return result;
  }
  function card(title, copy) {
    const result = node("article");
    result.append(node("h3",title),node("p",copy));
    return result;
  }

  const title = el("hero-title");
  title.replaceChildren(document.createTextNode(data.banner.title),node("br"),node("em",data.banner.accent));
  el("hero-copy").textContent = data.banner.copy;
  el("hero-credit").textContent = data.banner.credit;
  el("hero-credit").hidden = !data.banner.image;
  if (data.banner.image) document.body.style.setProperty("--hero-image","url("+JSON.stringify(data.banner.image)+")");
  el("chat").href = wa(contact.number,"Hola, quisiera hablar con el equipo de JJD Motos.");
  data.socials.forEach(item => {
    for (const id of ["header-social","socials"]) el(id).append(link(item.name,item.url));
  });
  const desktop = matchMedia("(min-width: 1031px)");
  const menu = el("menu");
  function setMenu() {menu.open = desktop.matches}
  desktop.addEventListener("change",setMenu);
  setMenu();
  menu.querySelectorAll("a").forEach(item => item.addEventListener("click",() => {
    if (!desktop.matches) menu.open = false;
  }));
  menu.addEventListener("keydown",event => {
    if (event.key === "Escape" && !desktop.matches && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  const header = document.querySelector(".top");
  const refreshOffset = () => document.documentElement.style.setProperty("--header-height",header.offsetHeight+"px");
  new ResizeObserver(refreshOffset).observe(header);
  refreshOffset();
  for (const id of ["model","viewer-model","saved-model"]) {
    if (id !== "viewer-model") el(id).append(option("Selecciona un modelo",""));
    data.models.forEach((model,i) => el(id).append(option(model.name,i)));
  }
  data.contacts.forEach((entry,i) => {
    el("contact").append(option(entry.name,i));
    const article = card(entry.name,entry.address);
    article.className = "panel";
    if (entry.note) article.append(node("p",entry.note));
    const iframe = node("iframe");
    iframe.title = "Mapa de "+entry.name;
    iframe.referrerPolicy = "no-referrer";
    const query = encodeURIComponent(entry.query);
    iframe.src = "https://maps.google.com/maps?q="+query+"&output=embed";
    const maps = "https://www.google.com/maps/search/?api=1&query="+query+(entry.placeId?"&query_place_id="+entry.placeId:"");
    const links = node("div");
    links.className = "map-links";
    const phone = entry.number.replace(/^(57)(\d{3})(\d{3})(\d{4})$/,"+$1 $2 $3 $4");
    links.append(link("Google Maps",maps),link("Waze",entry.alternative),
      link("WhatsApp "+phone,wa(entry.number,"Hola, quisiera confirmar el punto de atención y el horario.")));
    article.classList.add("map-panel");
    article.append(iframe,links);
    el("locations").append(article);
  });
  el("contact").value = String(data.chatContact);
  data.parts.forEach(part => {
    const article = card(part.name,part.copy);
    article.append(link("Consultar por WhatsApp",wa(contact.number,"Hola, quisiera consultar precio, compatibilidad y disponibilidad de "+part.name+" para mi moto.")));
    el("parts").append(article);
  });
  for (const item of data.media) {
    if (!["image","video"].includes(item.type)) continue;
    const article = card(item.title,item.copy);
    article.querySelector("p").hidden = !item.copy;
    const asset = node(item.type === "image" ? "img" : "video");
    asset.src = item.src;
    if (item.type === "image") {
      asset.alt = item.alt || "";
      asset.loading = "lazy";
      article.append(asset);
    } else {
      asset.controls = true;
      asset.preload = "none";
      if (item.poster) asset.poster = item.poster;
      article.append(asset,link("Abrir video",item.src));
    }
    el("media-items").append(article);
    el("media").hidden = false;
  }



  function invalidate() {
    el("estimate-result").hidden = true;
    el("send").removeAttribute("href");
    el("estimate-status").textContent = "Selecciona el modelo y el kilometraje para consultar la referencia de mantenimiento.";
  }
  const booking = el("booking-form");
  booking.addEventListener("input",invalidate);
  booking.addEventListener("submit",event => {
    event.preventDefault();
    const model = data.models[el("model").value];
    const km = el("km").valueAsNumber;
    const channel = data.contacts[el("contact").value];
    if (!model || !channel || !Number.isInteger(km)) return;
    const summary = el("manual-summary");
    summary.replaceChildren();
    if (!model.manuals.length) summary.append(node("p","Programa para esta versión pendiente de verificación. Lleva el manual o consulta el año y la versión con el taller."));
    const formatKm = number => new Intl.NumberFormat("es-CO").format(number);
    for (const manual of model.manuals) {
      summary.append(link("Manual Grupo UMA · "+manual.version,manual.url));
      if (!manual.windows) {
        summary.append(node("p","Tabla sin transcribir o pendiente de cotejo para esta versión. Consulta el PDF con el taller."));
        continue;
      }
      if (manual.note) summary.append(node("p",manual.note));
      const upcoming = manual.windows.find(([,end]) => km <= end);
      if (upcoming) {
        const [start,end,months] = upcoming;
        summary.append(node("p","Referencia por kilometraje: "+formatKm(start)+"–"+formatKm(end)+" km"+(months ? " / mes "+months : "")+". Confirma revisión previa y antigüedad."));
      } else {
        summary.append(node("p",manual.follow || "Confirma el próximo intervalo en el manual con tu historial."));
      }
      const details = node("details");
      const list = node("ol");
      manual.windows.forEach(([start,end,months]) => list.append(node("li",formatKm(start)+"–"+formatKm(end)+" km"+(months ? " / mes "+months : ""))));
      details.append(node("summary","Ver intervalos del manual"),list);
      if (manual.follow) details.append(node("p",manual.follow));
      summary.append(details);
    }
    el("estimate-lines").replaceChildren(...["Repuestos y consumibles","Mano de obra"].map(label => {
      const row = node("tr");
      const header = node("th",label);
      header.scope = "row";
      row.append(header,node("td","Por cotizar"));
      return row;
    }));
    el("total").textContent = "Por cotizar";
    el("estimate-status").textContent = model.name+" · "+formatKm(km)+" km";
    const request = ["Hola, quisiera cotizar mantenimiento para "+model.name+" con "+km+" km.",
      "¿Me ayudan con el valor de repuestos, mano de obra y alcance? Si cambia el alcance, por favor consúltenme antes de realizar el trabajo."
    ].join("\n");
    el("send").href = wa(channel.number,request);
    el("estimate-result").hidden = false;
  });

  function clearComponent() {
    el("component-info").textContent = "";
    el("components").querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed","false"));
  }
  requestAnimationFrame(() => {
    try {
      const viewer = window.createMotoViewer(el("moto"));
      const updateModel = () => {
        const model = data.models[el("viewer-model").value];
        viewer.setModel(model);
        viewer.reset();
        clearComponent();
        el("moto").setAttribute("aria-label","Ilustración tridimensional de referencia para "+model.name);
        el("explode").setAttribute("aria-pressed","false");
        el("official-reference").hidden = !model.source;
        const photo = el("official-photo");
        photo.hidden = !model.photo;
        el("official-source").textContent = model.photo ? "Foto de referencia · Grupo UMA Colombia" : "Ficha de referencia · Grupo UMA Colombia";
        if (model.source) el("official-source").href = model.source;
        if (model.photo) {
          photo.onerror = () => {
            photo.hidden = true;
            el("official-source").textContent = "Ver foto en la ficha de Grupo UMA Colombia";
          };
          photo.alt = "Foto de referencia de "+model.name;
          photo.src = model.photo;
        } else photo.removeAttribute("src");
      };
      updateModel();
      el("viewer-model").addEventListener("change",updateModel);
      el("left").onclick = () => viewer.turn(-.28);
      el("right").onclick = () => viewer.turn(.28);
      el("out").onclick = () => viewer.zoom(.82);
      el("in").onclick = () => viewer.zoom(1.22);
      el("reset").onclick = () => {viewer.reset();clearComponent();el("explode").setAttribute("aria-pressed","false")};
      el("explode").onclick = event => {
        const button = event.currentTarget;
        const active = button.getAttribute("aria-pressed") !== "true";
        button.setAttribute("aria-pressed",String(active));
        viewer.explode(active);
        clearComponent();
      };
      data.components.forEach(component => {
        const button = node("button",component.name);
        button.setAttribute("aria-pressed","false");
        button.onclick = () => {
          clearComponent();
          viewer.explode(false);
          el("explode").setAttribute("aria-pressed","false");
          viewer.look(component.at);
          button.setAttribute("aria-pressed","true");
          el("component-info").textContent = component.text;
        };
        el("components").append(button);
      });
      el("viewer-loading").hidden = true;
    } catch {
      el("viewer-loading").textContent = "El visor 3D no está disponible en este navegador.";
      ["left","right","out","in","reset","explode"].forEach(id => {el(id).disabled = true});
    }
  });
  el("use-model").onclick = () => {
    el("model").value = el("viewer-model").value;
    invalidate();
  };

  el("help-open").onclick = () => el("help").showModal();
  el("help-agenda").onclick = () => el("help").close();
  el("profile-open").onclick = () => {
    el("profile-form").reset();
    el("profile-status").textContent = "";
    try {
      const stored = JSON.parse(localStorage.getItem(profileKey));
      if (stored && data.models.some(model => model.name === stored.model)) {
        el("saved-model").value = String(data.models.findIndex(model => model.name === stored.model));
        el("saved-km").value = stored.km;
      }
    } catch {
      el("profile-status").textContent = "No se pudo recuperar el perfil.";
    }
    el("profile").showModal();
  };
  el("profile-form").onsubmit = event => {
    event.preventDefault();
    const index = el("saved-model").value;
    const km = el("saved-km").valueAsNumber;
    try {
      localStorage.setItem(profileKey, JSON.stringify({model:data.models[index].name,km}));
      el("profile-status").textContent = "Perfil guardado. Ya cargamos los datos en la solicitud.";
      el("model").value = index;
      el("km").value = km;
      invalidate();
    } catch {
      el("profile-status").textContent = "El navegador no pudo guardar el perfil.";
    }
  };
  el("profile-clear").onclick = () => {
    try {
      localStorage.removeItem(profileKey);
      el("profile-form").reset();
      el("profile-status").textContent = "Perfil local borrado.";
    } catch {
      el("profile-status").textContent = "El navegador no pudo borrar el perfil.";
    }
  };
})();