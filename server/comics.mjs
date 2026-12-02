/** Comics API. Bind COMICS to R2 and set COMICS_ADMIN_TOKEN (32+ random chars).
 * GET /api/comics: published issues. GET ?admin=1: all issues, authenticated.
 * POST/DELETE /api/comics/session: sign in/out. GET: configuration/session status.
 * POST /api/comics/upload?name=...: authenticated raw file, <=20 MiB.
 * PUT /api/comics/1..15: authenticated JSON metadata, draft/published.
 * GET /api/comics/media/<UUID>.<extension>: published media, or admin preview.
 * Assets are immutable. Draft media requires an authenticated editor session.
 * No delete API: replacing an issue preserves previously uploaded files.
 */
const MAX_FILE = 20 * 1024 * 1024;
const MAX_JSON = 64 * 1024;
const COOKIE = 'sana_comics_admin';
const enc = new TextEncoder();
const mediaPattern = /^comics\/media\/[a-f0-9-]{36}\.(png|jpg|webp|pdf)$/;
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
const config = env => Boolean(env.COMICS && typeof env.COMICS_ADMIN_TOKEN === 'string' && env.COMICS_ADMIN_TOKEN.length >= 32);
const hex = buffer => [...new Uint8Array(buffer)].map(v=>v.toString(16).padStart(2,'0')).join('');
async function digest(value) { return hex(await crypto.subtle.digest('SHA-256',enc.encode(value))); }
function equal(a,b) { let d=a.length ^ b.length; for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0; }
async function sign(value,secret) { const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,enc.encode(value))); }
async function authorized(req,env) {
  if(!config(env))return false;
  const value=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
  const [expires,nonce,signature]=value.split('.');
  if(!/^\d{13}$/.test(expires||'') || !/^[a-f0-9-]{36}$/.test(nonce||'') || !/^[a-f0-9]{64}$/.test(signature||'') || Number(expires)<Date.now() || Number(expires)>Date.now()+9*3600000)return false;
  return equal(signature,await sign(expires+'.'+nonce,env.COMICS_ADMIN_TOKEN));
}
function sameOrigin(req) { return req.headers.get('origin')===new URL(req.url).origin; }
async function boundedBody(req,limit) {
  const declared=Number(req.headers.get('content-length'));
  if(declared>limit)throw Object.assign(new Error('too_large'),{status:413});
  if(!req.body)return new Uint8Array();
  const reader=req.body.getReader(),chunks=[];let length=0;
  try {
    while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>limit){await reader.cancel();throw Object.assign(new Error('too_large'),{status:413});}chunks.push(value);}
  } finally { reader.releaseLock(); }
  const out=new Uint8Array(length);let pos=0;for(const chunk of chunks){out.set(chunk,pos);pos+=chunk.length;}return out;
}
async function readJson(req) { try{const data=JSON.parse(new TextDecoder().decode(await boundedBody(req,MAX_JSON)));if(data===null||typeof data!=='object'||Array.isArray(data))throw new Error('invalid_json');return data;}catch(e){if(e.status)throw e;throw Object.assign(new Error('invalid_json'),{status:400});} }
function fileType(bytes) {
  if(bytes.length<12)return null;
  const starts=(...nums)=>nums.every((v,i)=>bytes[i]===v);
  if(starts(137,80,78,71,13,10,26,10))return {ext:'png',type:'image/png'};
  if(starts(255,216,255))return {ext:'jpg',type:'image/jpeg'};
  const ascii=new TextDecoder().decode(bytes.subarray(0,12));
  if(ascii.startsWith('RIFF')&&ascii.slice(8,12)==='WEBP')return {ext:'webp',type:'image/webp'};
  if(ascii.startsWith('%PDF-'))return {ext:'pdf',type:'application/pdf'};
  return null;
}
function issueKey(number){return `comics/issues/${String(number).padStart(2,'0')}.json`;}
async function loadIssue(bucket,number){const object=await bucket.get(issueKey(number));return object?JSON.parse(await object.text()):null;}
function languages(value,max){return Object.fromEntries(['kk','ru','en'].map(lang=>[lang,typeof value?.[lang]==='string'?value[lang].trim().slice(0,max):'']));}
function mediaPublic(item){return {...item,url:'/api/'+item.key};}
function publicIssue(issue){return {...issue,cover:issue.cover?mediaPublic(issue.cover):null,pages:issue.pages.map(mediaPublic)};}
async function validateMedia(bucket,value,allowPdf=true){
  if(!value || typeof value.key!=='string' || !mediaPattern.test(value.key))throw Object.assign(new Error('invalid_media'),{status:400});
  const object=await bucket.head(value.key);
  if(!object || !object.customMetadata?.verified)throw Object.assign(new Error('missing_media'),{status:400});
  const type=object.httpMetadata?.contentType;
  if(!['image/png','image/jpeg','image/webp',...(allowPdf?['application/pdf']:[])].includes(type))throw Object.assign(new Error('invalid_media'),{status:400});
  return {key:value.key,type,name:String(value.name||'').slice(0,160),bytes:object.size};
}
export async function handleComics(request,env) {
  const url=new URL(request.url), pathname=url.pathname;
  if(pathname!=='/api/comics'&&!pathname.startsWith('/api/comics/'))return null;
  try {
    if(!['GET','HEAD','POST','PUT','DELETE'].includes(request.method))return json({error:'method_not_allowed'},405);
    if(!['GET','HEAD'].includes(request.method)&&!sameOrigin(request))return json({error:'origin_not_allowed'},403);
    if(pathname==='/api/comics/session'&&request.method==='GET')return json({configured:config(env),authenticated:await authorized(request,env),maxFileBytes:MAX_FILE});
    if(pathname==='/api/comics/session'&&request.method==='DELETE')return json({ok:true},200,{'set-cookie':`${COOKIE}=; Path=/api/comics; Max-Age=0; HttpOnly; Secure; SameSite=Strict`});
    if(pathname==='/api/comics/session'&&request.method==='POST'){
      if(!config(env))return json({error:'not_configured'},503);
      const data=await readJson(request);
      if(typeof data.token!=='string'||data.token.length>1024||!equal(await digest(data.token),await digest(env.COMICS_ADMIN_TOKEN)))return json({error:'invalid_credentials'},401);
      const payload=`${Date.now()+8*3600000}.${crypto.randomUUID()}`;
      return json({authenticated:true},200,{'set-cookie':`${COOKIE}=${payload}.${await sign(payload,env.COMICS_ADMIN_TOKEN)}; Path=/api/comics; Max-Age=28800; HttpOnly; Secure; SameSite=Strict`});
    }
    if(pathname==='/api/comics'&&request.method==='GET'){
      if(!env.COMICS)return json({configured:false,issues:[],planned:15});
      const admin=url.searchParams.get('admin')==='1';
      if(admin&&!await authorized(request,env))return json({error:'unauthorized'},401);
      const issues=(await Promise.all(Array.from({length:15},(_,i)=>loadIssue(env.COMICS,i+1)))).filter(Boolean).filter(i=>admin||i.status==='published').map(publicIssue);
      return json({configured:config(env),issues,planned:15});
    }
    const media=pathname.match(/^\/api\/(comics\/media\/[a-f0-9-]{36}\.(?:png|jpg|webp|pdf))$/);
    if(media&&['GET','HEAD'].includes(request.method)){
      if(!env.COMICS)return json({error:'not_configured'},503);
      const editor=await authorized(request,env);
      if(!editor){
        const issues=await Promise.all(Array.from({length:15},(_,i)=>loadIssue(env.COMICS,i+1)));
        if(!issues.some(issue=>issue?.status==='published'&&(issue.cover?.key===media[1]||issue.pages.some(page=>page.key===media[1]))))return json({error:'not_found'},404);
      }
      const object=await env.COMICS.get(media[1]);if(!object)return json({error:'not_found'},404);
      return new Response(request.method==='HEAD'?null:object.body,{headers:{'content-type':object.httpMetadata.contentType,'content-length':String(object.size),'cache-control':'private, no-store','x-content-type-options':'nosniff','content-security-policy':"sandbox; default-src 'none'; style-src 'unsafe-inline'",'cross-origin-resource-policy':'same-origin','etag':object.httpEtag||''}});
    }
    if(pathname==='/api/comics/upload'&&request.method==='POST'){
      if(!config(env))return json({error:'not_configured'},503);
      if(!await authorized(request,env))return json({error:'unauthorized'},401);
      const bytes=await boundedBody(request,MAX_FILE),detected=fileType(bytes);
      if(!detected)return json({error:'unsupported_file'},415);
      const key=`comics/media/${crypto.randomUUID()}.${detected.ext}`;
      await env.COMICS.put(key,bytes,{httpMetadata:{contentType:detected.type},customMetadata:{verified:'signature-v1'}});
      return json(mediaPublic({key,type:detected.type,bytes:bytes.length,name:String(url.searchParams.get('name')||'').slice(0,160)}),201);
    }
    const issueRoute=pathname.match(/^\/api\/comics\/(\d{1,2})$/);
    if(issueRoute&&request.method==='PUT'){
      if(!config(env))return json({error:'not_configured'},503);
      if(!await authorized(request,env))return json({error:'unauthorized'},401);
      const number=Number(issueRoute[1]);if(number<1||number>15)return json({error:'invalid_issue_number'},400);
      const data=await readJson(request),title=languages(data.title,160),synopsis=languages(data.synopsis,1500),notes=languages(data.notes,6000);
      if(!title.kk||!['draft','published'].includes(data.status)||!Array.isArray(data.pages)||data.pages.length<1||data.pages.length>100)return json({error:'invalid_issue'},400);
      const pages=await Promise.all(data.pages.map(item=>validateMedia(env.COMICS,item))), cover=data.cover?await validateMedia(env.COMICS,data.cover,false):null;
      if(pages.some(p=>p.type==='application/pdf')&&pages.length!==1)return json({error:'pdf_must_be_only_file'},400);
      if(new Set(pages.map(p=>p.key)).size!==pages.length)return json({error:'duplicate_pages'},400);
      const previousObject=await env.COMICS.get(issueKey(number));
      const previous=previousObject?JSON.parse(await previousObject.text()):null;
      if(previous&&data.revision!==(previous.revision||previous.updatedAt))return json({error:'edit_conflict'},409);
      if(!previous&&data.revision)return json({error:'edit_conflict'},409);
      const issue={number,title,synopsis,notes,pages,cover,status:data.status,updatedAt:new Date().toISOString(),revision:crypto.randomUUID()};
      const saved=await env.COMICS.put(issueKey(number),JSON.stringify(issue),{httpMetadata:{contentType:'application/json'},onlyIf:previousObject?{etagMatches:previousObject.etag}:{etagDoesNotMatch:'*'}});
      if(!saved)return json({error:'edit_conflict'},409);
      return json({issue:publicIssue(issue)},200);
    }
    return json({error:'not_found'},404);
  } catch(error) {
    if(error.status)return json({error:error.message},error.status);
    console.error('Comics storage operation failed',error?.name||'Error');
    return json({error:'storage_error'},500);
  }
}
