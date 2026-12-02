// Catálogo de motos Bajaj de Grupo UMA Colombia y referencias del comparador.
(() => {
  const uma = "https://grupouma.com/colombia/";
  const media = uma + "wp-content/uploads/sites/2/";
  const rows = [
    ["Boxer CT100 KS","boxer/boxer-ct100-ks","2024/11/grupo-uma-miniatura-boxer-ks-new",0.85,"#9cacc7"],
    ["Boxer CT100 KS Boxer Racing","boxer/boxer-ct100-ks-boxer-racing","2026/02/grupo-uma-miniatura-boxer-ks-boxer-rancing-mini",0.85,"#1e70cd"],
    ["Boxer CT100 ES","boxer/boxer-ct100-es","2024/11/grupo-uma-miniatura-boxer-es-new",0.86,"#9095a4"],
    ["Boxer CT100 ES Boxer Racing","boxer/boxer-ct100-es-boxer-racing","2026/02/grupo-uma-miniatura-boxer-es-boxer-rancing-mini",0.86,"#cb5349"],
    ["Boxer CT125 Sport","boxer/boxer-ct-125","2026/10/grupo-uma-mm-boxer-ct-125-plata-v2",0.9,"#b2b2bd"],
    ["Boxer 150X","boxer/boxer-150x","2024/11/grupouma-boxer-150x-azul-petroleo-menu",0.94,"#2f8b98"],
    ["Pulsar N125 Carburada","pulsar/pulsar-n125-carburada","2024/10/grupo-uma-pulsar-n-125-carburada-blanca-menu",0.92,"#e8eef2"],
    ["Pulsar N125 FI","pulsar/pulsar-n125-fi","2025/07/grupouma-pulsar-n125-cluster",0.92,"#9276da"],
    ["Pulsar NS 125","pulsar/pulsar-ns-125","2025/03/grupo-uma-pulsar-ns-125-negro-azul-menu",0.94,"#3273af"],
    ["Pulsar P150","pulsar/pulsar-p150","2025/03/grupo-uma-pulsar-p-150-gris-grafito-miniatura-mm",0.96,"#77838f"],
    ["Pulsar N160 Pro","pulsar/pulsar-n160-pro","2024/10/grupouma-pulsar-n160pro-cluster",0.98,"#ea695d"],
    ["Pulsar NS160 FI ABS 2027","pulsar/pulsar-ns-160-fi-abs-2027","2025/03/grupo-uma-pulsar-ns-160-negro-zafiro-miniatura-mm",0.98,"#719dd8"],
    ["Pulsar NS200 FI ABS SC","pulsar/pulsar-ns200-fi-abs-sc","2025/03/grupo-uma-pulsar-ns-200-fi-sc-miniatura-mm",1,"#568bf6"],
    ["Pulsar NS200 FI ABS DC","pulsar/pulsar-ns200-fi-abs-dc","2025/03/grupo-uma-pulsar-ns-200-fi-miniatura-mm",1,"#d14551"],
    ["Pulsar RS 200 FI ABS","pulsar/pulsar-rs-200","2024/10/rs-200-1",1.01,"#e4edf6"],
    ["Pulsar NS400Z","pulsar/pulsar-ns400z","2024/10/grupouma-pulsar-ns-400z-mini",1.06,"#d85d55"],
    ["Discover 125 Sport","discover/discover-125-sport","2024/11/grupo-uma-miniatura-discover-125",0.9,"#a84255"],
    ["Dominar 400 Touring","dominar/dominar-400-touring","2025/03/grupo-uma-miniatura-dominar-400-touring-rojo-merlot",1.1,"#8d3e55"],
    ["Dominar 400 Volcano","dominar/dominar-400-volcano","2025/09/grupo-uma-miniatura-dominar-volcano",1.11,"#a7845f"],
    ["Dominar 250",null,"2024/11/grupo-uma-comparador-dominar-250",1.05,"#5f83ad","comparador/dominar-250/"]
  ];
  const regular = [[450,700,1],[4500,5000,4],[9500,10000,8],[14500,15000,12],[19500,20000,16],[24500,25000,20],[29500,30000,24]];
  const regularLong = [...regular,[34500,35000,28],[39500,40000,32],[44500,45000,36],[49500,50000,40]];
  const touring = [[500,750],...Array.from({length:10},(_,i)=>[(i+1)*5000,(i+1)*5000+500])];
  const everyFour = "Luego, cada 4.500–5.000 km o cada 4 meses.";
  const everyThree = "Luego, cada 5.000–5.500 km o cada 3 meses.";
  const manuals = {
    "Boxer CT100 KS": [{version:"CBS 2026 · enlace de la ficha KS",file:"2026/04/MU-BOXER-CT-100-KS-CBS-2026.pdf"}],
    "Boxer CT100 KS Boxer Racing": [{version:"CT100 KS 2022 · cotejar con la edición Racing",url:"https://grupouma.com/wp-content/uploads/sites/2/2022/06/MU-CT-100-KS-2022.pdf"}],
    "Boxer CT100 ES": [{version:"CBS 2026",file:"2026/04/MU-BOXER-CT-100-ES-CBS-2026.pdf#page=31",windows:regular.map(([a,b])=>[a,b]),note:"El PDF incluye una tabla hasta 30.000 km y otra extendida. Confirma con el taller qué tabla corresponde a tu unidad."}],
    "Boxer CT100 ES Boxer Racing": [{version:"CT100 ES 2022 · cotejar con la edición Racing",file:"2022/06/MU-CT-100-ES-2022.pdf"}],
    "Boxer CT125 Sport": [{version:"CBS 2026",file:"2026/04/MU-BOXER-CT-125-SPORT-CBS-2026.pdf#page=31",windows:[[450,750,1],...regular.slice(1).map(([a,b],i)=>[a,b,(i+1)*3])],follow:everyThree,note:"La tabla también incluye un control a los 15 días."}],
    "Boxer 150X": [{version:"CBS 2026",file:"2026/04/MU-BOXER-150X-CBS-2026.pdf#page=29",windows:regular,follow:everyFour}],
    "Pulsar N125 Carburada": [{version:"2026",file:"2026/04/MU-PULSAR-N-125-CARBURADA-2026.pdf#page=45",windows:regular,follow:everyFour}],
    "Pulsar NS 125": [{version:"2026",file:"2026/04/MU-PULSAR-NS-125-2026.pdf#page=37",windows:regular,follow:everyFour}],
    "Pulsar NS200 FI ABS DC": [{version:"Doble canal 2026",file:"2025/03/MU-Pulsar-200-NS-FI-ABS-2026.pdf#page=51",windows:touring.slice(0,7).map(([a,b],i)=>[a,b,i===0?1:i*3]),follow:everyThree,note:"La tabla también incluye un control a los 15 días."}],
    "Pulsar RS 200 FI ABS": [{version:"FI, edición 2022 · confirmar año",file:"2022/06/MU-Pulsar-RS200-FI-2022.2.pdf"}],
    "Pulsar NS400Z": [{version:"2026",url:"https://grupouma.com/docs/manual/manual-pulsar-ns400z-2026.pdf#page=53",windows:regularLong,follow:everyFour}],
    "Discover 125 Sport": [{version:"Manual Discover 2026 · confirmar variante",file:"2026/04/MU-DISCOVER-2026.pdf"}],
    "Dominar 400 Touring": [{version:"Touring · edición publicada en 2025",file:"2025/09/manual-de-usuario-dominar-400-touring.pdf#page=40",windows:touring,follow:"Luego, cada 5.000–5.500 km."}],
    "Dominar 250": [{version:"Edición 2022",file:"2022/06/MU-Dominar-250-2022.2.pdf#page=41",windows:touring,follow:"Luego, cada 5.000–5.500 km."}]
  };
  window.JJD_CATALOG = rows.map(([name,slug,photo,wheelbase,color,alternate],i) => ({
    name, source:uma+(alternate || "motos/"+slug+"/"), photo:photo ? media+photo+".webp" : null, color,
    shape:{wheelbase,tankHeight:i<6?.30:i===14?.44:.37,fairing:i===14?2:i>=17?1:0,rearShock:i<6||i===16},
    manuals:(manuals[name]||[]).map(manual=>({...manual,url:manual.url||media+manual.file}))
  }));
  window.JJD_CATALOG.push({name:"Otro modelo o versión",color:"#aebbd0",shape:{wheelbase:1,tankHeight:.35,fairing:0,rearShock:false},manuals:[]});
})();