import assert from "node:assert/strict";
import {Readable} from "node:stream";
import {test} from "node:test";

process.env.JJD_DB = ":memory:";
process.env.JJD_PORT = "18789";
const base = "http://127.0.0.1:18789";
let scenario = 0;
async function createClient(mode) {
  process.env.JJD_CAPTCHA = mode;
  const {handleRequest} = await import("./server.mjs?test="+(++scenario));
  let cookie = "";
  return async (url, body, expected=200, origin=base) => {
    const req = Readable.from(body===undefined?[]:[Buffer.from(JSON.stringify(body))]);
    Object.assign(req,{url,method:body===undefined?"GET":"POST",headers:{
      host:new URL(base).host,origin,cookie,"content-type":"application/json"
    }});
    const headers = {};
    const res = {
      setHeader(key,value) {headers[key.toLowerCase()]=value},
      writeHead(status,fields) {this.status=status;this.headersSent=true;Object.assign(headers,fields)},
      end(raw) {this.raw=raw}
    };
    await handleRequest(req,res);
    assert.equal(res.status,expected,String(res.raw));
    if (headers["set-cookie"]) {
      assert.match(headers["set-cookie"],/HttpOnly; SameSite=Strict/);
      cookie=headers["set-cookie"].split(";")[0];
    }
    return /\/api\/|404/.test(url) || expected===404 ? JSON.parse(res.raw) : res.raw;
  };
}
const user = {email:"test@example.invalid",password:"Contraseña-Solo-De-Prueba"};
test("la agenda se cierra sin CAPTCHA configurado",async () => {
  const req=await createClient("");
  assert.equal((await req("/api/session")).enabled,false);
  await req("/api/captcha",undefined,503);
  await req("/api/slots",undefined,503);
  await req("/api/reservations",{},503);
  assert.match(String(await req("/")),/JJD Motos/);
  await req("/server.mjs",undefined,404);
});
test("perfil y cupos protegidos, reto de un uso y reserva única",async () => {
  const req=await createClient("local-demo");
  const captcha=async () => {
    const {challenge,prompt}=await req("/api/captcha");
    const [a,b]=prompt.match(/\d+/g).map(Number);
    return {challenge,answer:String(a+b)};
  };
  await req("/api/slots",undefined,401);
  await req("/api/reservations",{},401);
  await req("/api/register",user,400);
  const first=await captcha();
  await req("/api/register",{...user,...first},403,"http://other.invalid");
  await req("/api/register",{...user,...first});
  await req("/api/login",{...user,...first},400);
  const {slots}=await req("/api/slots");
  assert.ok(slots.length>0);
  const booking={model:1,km:80,channel:0,slot:slots[0]};
  await req("/api/reservations",booking,400);
  const saved=await req("/api/reservations",{...booking,...await captcha()},201);
  assert.equal(saved.demo,true);
  assert.ok(!(await req("/api/slots")).slots.includes(slots[0]));
  await req("/api/reservations",{...booking,...await captcha()},409);
  await req("/api/logout",{});
  await req("/api/slots",undefined,401);
  await req("/api/login",{...user,...await captcha()});
  assert.equal((await req("/api/session")).active,true);
});
test("Turnstile comprueba respuesta, dominio y acción del servidor",async t => {
  process.env.JJD_TURNSTILE_SITE_KEY="public-fixture";
  process.env.JJD_TURNSTILE_SECRET="private-fixture";
  process.env.JJD_TURNSTILE_HOST="localhost";
  const req=await createClient("turnstile");
  assert.deepEqual(await req("/api/captcha"),{sitekey:"public-fixture"});
  t.mock.method(globalThis,"fetch",async (url,options) => {
    assert.match(url,/siteverify$/);
    const payload=JSON.parse(options.body);
    assert.equal(payload.secret,"private-fixture");
    return Response.json({success:true,hostname:payload.response==="wrong-host"?"unexpected":"localhost",action:"profile"});
  });
  await req("/api/register",{...user,captchaToken:"wrong-host"},400);
  await req("/api/register",{...user,captchaToken:"valid-token"});
  await req("/api/login",{...user,captchaToken:"valid-token"},400);
  const {slots}=await req("/api/slots");
  await req("/api/reservations",{model:0,km:0,channel:0,slot:slots[0],captchaToken:"wrong-action"},400);
});