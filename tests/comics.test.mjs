import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {handleComics} from '../server/comics.mjs';

class MemoryR2 {
  objects=new Map();
  async put(key,body,options={}) {
    const previous=this.objects.get(key),condition=options.onlyIf;
    if(condition?.etagMatches && previous?.etag!==condition.etagMatches)return null;
    if(condition?.etagDoesNotMatch==='*'&&previous)return null;
    const data=typeof body==='string'?Buffer.from(body):Buffer.from(body);
    const etag=createHash('sha256').update(data).digest('hex');
    this.objects.set(key,{data,etag,httpEtag:`"${etag}"`,size:data.length,httpMetadata:options.httpMetadata||{},customMetadata:options.customMetadata||{}});
    return this.head(key);
  }
  async head(key){const object=this.objects.get(key);return object?{...object}:null;}
  async get(key){const object=this.objects.get(key);return object?{...object,body:object.data,text:async()=>object.data.toString('utf8')}:null;}
}
const origin='https://sana-history.example';
const secret='test-only-not-production-'.repeat(3);
function environment(){return {COMICS:new MemoryR2(),COMICS_ADMIN_TOKEN:secret};}
function request(path,method='GET',body,headers={}){
  return new Request(origin+path,{method,headers:{...(method!=='GET'&&method!=='HEAD'?{origin}:{}),...headers},...(body!==undefined?{body:typeof body==='object'&&!ArrayBuffer.isView(body)?JSON.stringify(body):body}:{})});
}
async function login(env){const r=await handleComics(request('/api/comics/session','POST',{token:secret}),env);assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];}
const png=Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);
const pdf=Buffer.from('%PDF-1.7\n% Test PDF fixture\n');
async function upload(env,cookie,body=png){const response=await handleComics(request('/api/comics/upload?name=page-01.png','POST',body,{cookie}),env);assert.equal(response.status,201);return response.json();}
function metadata(page,extra={}){return {title:{kk:'Хандық',ru:'Ханство',en:'Khanate'},synopsis:{kk:'Сипаттама'},notes:{kk:'Дерек пен көркем реконструкция'},status:'draft',pages:[{key:page.key,name:'Page 1'}],...extra};}

test('unconfigured library is honest and admin fails closed',async()=>{
  const list=await handleComics(request('/api/comics'),{});assert.deepEqual(await list.json(),{configured:false,issues:[],planned:15});
  const status=await handleComics(request('/api/comics/session'),{});assert.equal((await status.json()).authenticated,false);
  const loginResponse=await handleComics(request('/api/comics/session','POST',{token:secret}),{});assert.equal(loginResponse.status,503);
  assert.equal(await handleComics(request('/unrelated'),{}),null);
});
test('authentication requires same origin, correct secret, signed cookie and secure attributes',async()=>{
  const env=environment();
  const cross=await handleComics(request('/api/comics/session','POST',{token:secret},{origin:'https://attacker.example'}),env);assert.equal(cross.status,403);
  const invalid=await handleComics(request('/api/comics/session','POST',{token:'wrong'}),env);assert.equal(invalid.status,401);
  const valid=await handleComics(request('/api/comics/session','POST',{token:secret}),env);const cookie=valid.headers.get('set-cookie');
  assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=Strict/);assert.ok(!cookie.includes(secret));
  const session=await handleComics(request('/api/comics/session','GET',undefined,{cookie:cookie.split(';')[0]}),env);assert.equal((await session.json()).authenticated,true);
  const forged=await handleComics(request('/api/comics/session','GET',undefined,{cookie:'sana_comics_admin=9999999999999.fake.signature'}),env);assert.equal((await forged.json()).authenticated,false);
  const logout=await handleComics(request('/api/comics/session','DELETE',undefined,{cookie}),env);assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
});
test('upload authorization, signature and size checks reject unsafe input',async()=>{
  const env=environment(),cookie=await login(env);
  assert.equal((await handleComics(request('/api/comics/upload','POST',png),env)).status,401);
  assert.equal((await handleComics(request('/api/comics/upload','POST','<svg onload="alert(1)"></svg>',{cookie,'content-type':'image/png'}),env)).status,415);
  assert.equal((await handleComics(request('/api/comics/upload','POST',png,{cookie,'content-length':String(21*1024*1024)}),env)).status,413);
  assert.equal((await handleComics(request('/api/comics/upload','POST',png,{cookie,origin:'https://attacker.example'}),env)).status,403);
  assert.equal(env.COMICS.objects.size,0);
});
test('JSON API accepts only object payloads and releases body stream locks',async()=>{
  const env=environment(),cookie=await login(env);
  for(const body of ['null','[]','"text"','42','true','{broken']) {
    for(const [path,method] of [['/api/comics/session','POST'],['/api/comics/1','PUT']]) {
      const req=request(path,method,body,{cookie});
      const result=await handleComics(req,env);assert.equal(result.status,400,`${method} ${path}: ${body}`);
      assert.equal(req.body.locked,false);
    }
  }
  const stream=new ReadableStream({start(controller){controller.enqueue(new Uint8Array(21*1024*1024));controller.close();}});
  const oversized=new Request(origin+'/api/comics/upload',{method:'POST',headers:{origin,cookie},body:stream,duplex:'half'});
  assert.equal((await handleComics(oversized,env)).status,413);assert.equal(oversized.body.locked,false);
});
test('draft metadata and files are private until published, and unpublish hides both',async()=>{
  const env=environment(),cookie=await login(env),page=await upload(env,cookie);
  assert.equal((await handleComics(request(page.url),env)).status,404);
  const privatePreview=await handleComics(request(page.url,'GET',undefined,{cookie}),env);assert.equal(privatePreview.status,200);assert.match(privatePreview.headers.get('cache-control'),/no-store/);
  let save=await handleComics(request('/api/comics/1','PUT',metadata(page),{cookie}),env);assert.equal(save.status,200);let issue=(await save.json()).issue;
  let list=await handleComics(request('/api/comics'),env);assert.equal((await list.json()).issues.length,0);
  assert.equal((await handleComics(request('/api/comics?admin=1'),env)).status,401);
  list=await handleComics(request('/api/comics?admin=1','GET',undefined,{cookie}),env);assert.equal((await list.json()).issues.length,1);
  save=await handleComics(request('/api/comics/1','PUT',metadata(page,{revision:issue.revision,status:'published'}),{cookie}),env);assert.equal(save.status,200);issue=(await save.json()).issue;
  list=await handleComics(request('/api/comics'),env);assert.equal((await list.json()).issues.length,1);
  const image=await handleComics(request(page.url),env);assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await image.arrayBuffer()),png);
  assert.equal((await handleComics(request('/api/comics/1','PUT',metadata(page,{revision:issue.revision,status:'draft'}),{cookie}),env)).status,200);
  assert.equal((await handleComics(request(page.url),env)).status,404);
});
test('invalid numbering, missing media, mixed PDFs and duplicate pages are rejected',async()=>{
  const env=environment(),cookie=await login(env),page=await upload(env,cookie),pdfPage=await upload(env,cookie,pdf);
  assert.equal((await handleComics(request('/api/comics/16','PUT',metadata(page),{cookie}),env)).status,400);
  assert.equal((await handleComics(request('/api/comics/1','PUT',metadata(page,{pages:[{key:'../../secret'}]}),{cookie}),env)).status,400);
  assert.equal((await handleComics(request('/api/comics/1','PUT',metadata(page,{pages:[{key:page.key},{key:pdfPage.key}]}),{cookie}),env)).status,400);
  assert.equal((await handleComics(request('/api/comics/1','PUT',metadata(page,{pages:[{key:page.key},{key:page.key}]}),{cookie}),env)).status,400);
  assert.equal((await handleComics(request('/api/comics/1','PUT',metadata(pdfPage,{cover:{key:pdfPage.key}}),{cookie}),env)).status,400);
  assert.equal((await handleComics(request('/api/comics/1','PUT',metadata(page),{cookie:'tampered'}),env)).status,401);
});
test('concurrent saves preserve separate issues and reject stale same-issue edits',async()=>{
  const env=environment(),cookie=await login(env),page=await upload(env,cookie);
  const responses=await Promise.all([1,2].map(n=>handleComics(request('/api/comics/'+n,'PUT',metadata(page),{cookie}),env)));assert.ok(responses.every(r=>r.status===200));
  const first=(await responses[0].json()).issue;
  const edits=await Promise.all(['A','B'].map(name=>handleComics(request('/api/comics/1','PUT',metadata(page,{revision:first.revision,title:{kk:name}}),{cookie}),env)));
  assert.deepEqual(edits.map(r=>r.status).sort(),[200,409]);
  const list=await handleComics(request('/api/comics?admin=1','GET',undefined,{cookie}),env);assert.equal((await list.json()).issues.length,2);
});
