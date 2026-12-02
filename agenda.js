(() => {
  if (location.protocol === "file:") return;
  const el = id => document.getElementById(id);
  const state = el("agenda-state"), dialog = el("auth"), open = el("auth-open");
  const form = el("reserve-form"), authStatus = el("auth-status"), select = el("slot");
  async function api(path, body) {
    const res = await fetch("/api/"+path,body===undefined ? {} : {
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw Object.assign(new Error(data.error),{status:res.status});
    return data;
  }
  const challengeIds = new Map(), widgets = new Map();
  let turnstileLoad;
  function turnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (!turnstileLoad) turnstileLoad = new Promise((resolve,reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.onload = () => window.turnstile.ready(() => resolve(window.turnstile));
      script.onerror = () => { script.remove();turnstileLoad=undefined;reject(new Error("Turnstile no disponible")); };
      document.head.append(script);
    });
    return turnstileLoad;
  }
  function clearCaptcha(id) {
    if (widgets.has(id)) {
      window.turnstile.remove(widgets.get(id));
      widgets.delete(id);
    }
    el(id).replaceChildren();
    challengeIds.delete(id);
  }
  async function captcha(id) {
    const box = el(id);
    clearCaptcha(id);
    const {challenge,prompt,sitekey} = await api("captcha");
    if (sitekey) {
      const widget = await turnstile();
      widgets.set(id,widget.render(box,{sitekey,action:id==="auth-captcha"?"profile":"reservation",language:"es",size:"flexible"}));
      return;
    }
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.id = id+"-answer";
    input.inputMode = "numeric";
    input.autocomplete = "off";
    input.maxLength = 3;
    input.required = true;
    label.htmlFor = input.id;
    label.textContent = "CAPTCHA local · "+prompt;
    box.append(label,input);
    challengeIds.set(id,challenge);
  }
  function answer(id) {
    if (widgets.has(id)) return {captchaToken:window.turnstile.getResponse(widgets.get(id))};
    return {challenge:challengeIds.get(id),answer:el(id+"-answer")?.value || ""};
  }
  const dates = new Intl.DateTimeFormat("es-CO",{weekday:"long",day:"numeric",month:"long",hour:"numeric",minute:"2-digit",timeZone:"America/Bogota"});
  async function refresh() {
    form.hidden = true;
    select.replaceChildren();
    clearCaptcha("reserve-captcha");
    open.hidden = true;
    const session = await api("session");
    if (!session.enabled) {
      state.textContent = "Agenda cerrada. CAPTCHA sin configurar en el servidor local.";
    } else if (!session.active) {
      state.textContent = "Inicia sesión o crea un perfil para ver los días y cupos de demostración.";
      open.hidden = false;
    } else {
      const {slots} = await api("slots");
      select.append(new Option(slots.length ? "Selecciona un cupo" : "Sin cupos disponibles",""));
      slots.forEach(slot=>select.append(new Option(dates.format(new Date(slot+"-05:00")),slot)));
      state.textContent = "Cupos simulados en hora de Bogotá. Una reserva aquí se guarda solamente en esta demo.";
      if(slots.length) await captcha("reserve-captcha");
      select.disabled = !slots.length;
      form.querySelector('[type="submit"]').disabled = !slots.length;
      form.hidden = false;
    }
  }
  function report(error, element=state) {
    element.textContent = error.status ? error.message : "No se pudo conectar con el servidor de la agenda.";
  }
  open.onclick = async () => {
    authStatus.textContent = "";
    dialog.showModal();
    try {await captcha("auth-captcha")} catch (error) {report(error,authStatus)}
  };
  dialog.addEventListener("close",() => {el("auth-password").value=""});
  el("auth-form").onsubmit = async event => {
    event.preventDefault();
    const button=event.submitter;
    const buttons=[...event.currentTarget.querySelectorAll("button")];
    if(!button || buttons.some(item=>item.disabled)) return;
    buttons.forEach(item=>{item.disabled=true});
    try {
      await api(button.value,{email:el("auth-email").value,password:el("auth-password").value,...answer("auth-captcha")});
      dialog.close();
      try {await refresh()} catch(error) {report(error)}
    } catch(error) {
      report(error,authStatus);
      try {await captcha("auth-captcha")} catch(retry) {report(retry,authStatus)}
    } finally {buttons.forEach(item=>{item.disabled=false})}
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (!el("booking-form").reportValidity()) return;
    const button = event.submitter;
    if(button.disabled) return;
    button.disabled = true;
    try {
      const booking = await api("reservations",{
        model:Number(el("model").value),km:el("km").valueAsNumber,channel:Number(el("contact").value),
        slot:select.value,...answer("reserve-captcha")
      });
      const message = "Reserva de demostración "+booking.id+" guardada: "+dates.format(new Date(booking.slot+"-05:00"))+". No genera una cita con el taller.";
      try {await refresh()} catch(error) {report(error)}
      state.textContent = message;
    } catch(error) {
      try {await refresh()} catch(retry) {report(retry)}
      report(error);
    } finally {button.disabled = select.disabled}
  };
  el("logout").onclick = async () => {
    try {await api("logout",{});await refresh()} catch(error) {report(error)}
  };
  refresh().catch(report);
})();