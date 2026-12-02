import http from "node:http";
import {randomBytes, randomInt, scrypt, timingSafeEqual, createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {readFile, mkdir} from "node:fs/promises";
import {promisify} from "node:util";
import {fileURLToPath,pathToFileURL} from "node:url";
import vm from "node:vm";

const port = Number(process.env.JJD_PORT || 8787);
const origin = "http://127.0.0.1:" + port;
const derive = promisify(scrypt);
const hash = value => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(32).toString("hex");
const {JJD_CAPTCHA,JJD_TURNSTILE_SITE_KEY,JJD_TURNSTILE_SECRET,JJD_TURNSTILE_HOST} = process.env;
const captchaMode = JJD_CAPTCHA==="local-demo" ? "local-demo" :
  JJD_CAPTCHA==="turnstile" && JJD_TURNSTILE_SITE_KEY && JJD_TURNSTILE_SECRET && JJD_TURNSTILE_HOST ? "turnstile" : null;
const enabled = !!captchaMode;
const redeemed = new Map();
const sandbox = {window:{}};
for (const file of ["catalogo.js","config.js"]) vm.runInNewContext(await readFile(new URL(file, import.meta.url), "utf8"),sandbox);
const models = sandbox.window.JJD.models;
const channels = sandbox.window.JJD.contacts;
const dataDir = new URL(".local/",import.meta.url);
if (!process.env.JJD_DB) await mkdir(dataDir,{recursive:true});
const db = new DatabaseSync(process.env.JJD_DB || fileURLToPath(new URL("agenda.sqlite",dataDir)));
db.exec(`
  PRAGMA journal_mode=WAL;
  PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, password TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id), until INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS reservations(id INTEGER PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id), slot TEXT UNIQUE NOT NULL, model TEXT NOT NULL, km INTEGER NOT NULL, channel TEXT NOT NULL);
`);
const challenges = new Map();
const limits = new Map();
const bogusSalt = token();
const cookieName = "jjd_sid";
const dateFormat = new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Bogota"});
const types = {html:"text/html; charset=utf-8",js:"text/javascript; charset=utf-8",css:"text/css; charset=utf-8",png:"image/png",jpg:"image/jpeg",webp:"image/webp",mp4:"video/mp4",webm:"video/webm"};
const namedFiles = new Set(["index.html","app.js","agenda.js","catalogo.js","config.js","moto.js","styles.css"]);
function fail(status,message) { throw Object.assign(new Error(message),{status}); }
function json(res,status,body) {
  res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) fail(415,"Formato de solicitud incorrecto.");
  const chunks=[];
  let bytes=0;
  for await (const chunk of req) {
    bytes+=chunk.length;
    if (bytes>4096) fail(413,"Solicitud demasiado grande.");
    chunks.push(chunk);
  }
  try {
    const value=JSON.parse(Buffer.concat(chunks));
    if (value && typeof value==="object" && !Array.isArray(value)) return value;
  } catch {}
  fail(400,"Solicitud inválida.");
}
function slots() {
  const today = new Date(dateFormat.format(new Date())+"T12:00:00Z");
  const result=[];
  const booked=new Set(db.prepare("SELECT slot FROM reservations").all().map(row=>row.slot));
  for(let day=1;day<=14;day++) {
    const date=new Date(today);
    date.setUTCDate(date.getUTCDate()+day);
    if (date.getUTCDay()===0) continue;
    for (const time of ["09:00","11:00","14:00"]) {
      const slot=date.toISOString().slice(0,10)+"T"+time;
      if (!booked.has(slot)) result.push(slot);
    }
  }
  return result;
}
function limit(key,max,ms) {
  const now=Date.now();
  if (limits.size>512) for (const [id,state] of limits) if(state.until<=now) limits.delete(id);
  const prev=limits.get(key);
  const state=prev && prev.until>now ? prev : {count:0,until:now+ms};
  if(state.count>=max) fail(429,"Demasiados intentos. Intenta de nuevo más tarde.");
  state.count++;
  limits.set(key,state);
}
function setSession(res,value,maxAge) {
  res.setHeader("Set-Cookie",cookieName+"="+value+"; Path=/api; Max-Age="+maxAge+"; HttpOnly; SameSite=Strict");
}
async function verifyCaptcha(body,action) {
  if (!enabled) fail(503,"Configura el CAPTCHA para abrir la agenda.");
  if (captchaMode==="turnstile") {
    const {captchaToken} = body;
    if (typeof captchaToken!=="string" || !captchaToken || captchaToken.length>2048) fail(400,"Completa el CAPTCHA.");
    const key=hash(captchaToken), now=Date.now();
    for(const [id,expiry] of redeemed) if (expiry<=now) redeemed.delete(id);
    if (redeemed.has(key)) fail(400,"El CAPTCHA ya se utilizó.");
    // Reservar el token antes de consultar al proveedor evita validaciones simultáneas.
    redeemed.set(key,now+300_000);
    const result=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{
      method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(6000),
      body:JSON.stringify({secret:JJD_TURNSTILE_SECRET,response:captchaToken})
    }).then(res=>res.ok ? res.json() : null).catch(()=>null);
    if (!result) fail(503,"No se pudo verificar el CAPTCHA. Intenta de nuevo.");
    if (!result.success || result.action!==action || result.hostname!==JJD_TURNSTILE_HOST)
      fail(400,"CAPTCHA incorrecto o vencido.");
    return;
  }
  const id=typeof body.challenge==="string" ? body.challenge : "";
  const challenge=challenges.get(id);
  if (challenge) challenges.delete(id);
  if (!challenge || challenge.until<Date.now() || typeof body.answer!=="string" ||
      !timingSafeEqual(Buffer.from(hash(body.answer.trim())),Buffer.from(challenge.answer))) fail(400,"CAPTCHA incorrecto o vencido.");
}
async function api(req,res,path) {
  const method=req.method;
  const sid=req.headers.cookie?.match(/(?:^|;\s*)jjd_sid=([a-f0-9]{64})(?:;|$)/)?.[1];
  const session=sid && db.prepare("SELECT user FROM sessions WHERE token=? AND until>?").get(hash(sid),Date.now());
  if (method==="POST" && req.headers.origin!==origin) fail(403,"Origen no permitido.");
  if (method==="GET" && path==="/api/session") return json(res,200,{active:!!session,enabled,demo:true});
  if (!enabled) fail(503,"Agenda cerrada. CAPTCHA sin configurar.");
  if (method==="GET" && path==="/api/captcha") {
    limit("captcha",45,60_000);
    for(const [key,value] of challenges) if(value.until<=Date.now()) challenges.delete(key);
    if(challenges.size>=240) fail(429,"Hay demasiados retos activos.");
    if(captchaMode==="turnstile") return json(res,200,{sitekey:JJD_TURNSTILE_SITE_KEY});
    const challenge=token();
    const a=randomInt(6,41), b=randomInt(5,34);
    challenges.set(challenge,{answer:hash(String(a+b)),until:Date.now()+180_000});
    return json(res,200,{challenge,prompt:"¿Cuánto es "+a+" + "+b+"?"});
  }
  if (method==="POST" && ["/api/register","/api/login"].includes(path)) {
    limit("auth",18,60_000);
    const body=await readBody(req);
    await verifyCaptcha(body,"profile");
    const email=typeof body.email==="string" ? body.email.trim().toLowerCase() : "";
    const password=body.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof password!=="string"||password.length<12||password.length>128)
      fail(400,"Ingresa un correo válido y una contraseña de 12 a 128 caracteres.");
    let user=db.prepare("SELECT * FROM users WHERE email=?").get(email);
    if (path==="/api/register") {
      const salt=token();
      const derived=await derive(password,salt,64);
      const row=db.prepare("INSERT OR IGNORE INTO users(email,salt,password) VALUES(?,?,?)").run(email,salt,derived.toString("hex"));
      if (!row.changes) fail(409,"No se pudo crear el perfil. Si ya tienes cuenta, inicia sesión.");
      user={id:row.lastInsertRowid};
    } else {
      const derived=await derive(password,user?.salt||bogusSalt,64);
      if (!user || !timingSafeEqual(derived,Buffer.from(user.password,"hex"))) fail(401,"Credenciales incorrectas.");
    }
    const next=token();
    db.prepare("DELETE FROM sessions WHERE until<=? OR token=?").run(Date.now(),sid?hash(sid):"");
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(hash(next),user.id,Date.now()+28_800_000);
    setSession(res,next,28800);
    return json(res,200,{active:true});
  }
  if (!session) fail(401,"Inicia sesión para acceder a la agenda.");
  if (method==="POST" && path==="/api/logout") {
    db.prepare("DELETE FROM sessions WHERE token=?").run(hash(sid));
    setSession(res,"",0);
    return json(res,200,{active:false});
  }
  if (method==="GET" && path==="/api/slots") return json(res,200,{slots:slots()});
  if (method==="POST" && path==="/api/reservations") {
    limit("booking:"+session.user,8,60_000);
    const body=await readBody(req);
    await verifyCaptcha(body,"reservation");
    const model=Number.isInteger(body.model) && models[body.model];
    const channel=Number.isInteger(body.channel) && channels[body.channel];
    if (!model||!channel||!Number.isInteger(body.km)||body.km<0||body.km>999999||typeof body.slot!=="string")
      fail(400,"Revisa modelo, kilometraje y canal.");
    if (!slots().includes(body.slot)) fail(409,"Ese cupo ya no está disponible.");
    const booking=db.prepare("INSERT OR IGNORE INTO reservations(user,slot,model,km,channel) VALUES(?,?,?,?,?)").run(session.user,body.slot,model.name,body.km,channel.name);
    if (!booking.changes) fail(409,"Otro perfil tomó ese cupo.");
    return json(res,201,{id:Number(booking.lastInsertRowid),slot:body.slot,demo:true});
  }
  fail(404,"Ruta inexistente.");
}
export async function handleRequest(req,res) {
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("X-Frame-Options","DENY");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' https://challenges.cloudflare.com; img-src 'self' https://grupouma.com; frame-src https://maps.google.com https://www.google.com https://challenges.cloudflare.com; media-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  try {
    if(req.headers.host!==new URL(origin).host) fail(421,"Host local requerido.");
    const path=new URL(req.url,origin).pathname;
    if (path.startsWith("/api/")) return await api(req,res,path);
    const file=path==="/"?"index.html":path.slice(1);
    if (req.method!=="GET"||!namedFiles.has(file)&&!/^assets\/[a-z0-9-]+\.(jpg|png|webp|mp4|webm)$/.test(file)) fail(404,"Archivo inexistente.");
    const bytes=await readFile(new URL(file,import.meta.url)).catch(()=>fail(404,"Archivo inexistente."));
    res.writeHead(200,{"Content-Type":types[file.split(".").pop()]});
    res.end(bytes);
  } catch(error) {
    if (!error.status) console.error(error);
    if (!res.headersSent) json(res,error.status||500,{error:error.status?error.message:"Error interno de la agenda."});
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  http.createServer(handleRequest).listen(port,"127.0.0.1",()=>console.log("JJD Motos: "+origin+" (CAPTCHA "+(captchaMode || "desactivado")+")"));
}
