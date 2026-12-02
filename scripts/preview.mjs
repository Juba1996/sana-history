// Portable local preview for hosts where workerd cannot start. Never uses production R2.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {Readable} from 'node:stream';
import {fileURLToPath} from 'node:url';
import worker from '../server/worker.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const storage=path.join(root,'.local-preview/comics');
await fs.mkdir(storage,{recursive:true});
const etag=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
class LocalR2 {
  constructor(){this.locks=new Map();}
  filename(key){return path.join(storage,etag(Buffer.from(key)));}
  async get(key){
    const file=this.filename(key);
    try{
      const meta=JSON.parse(await fs.readFile(file+'.json','utf8'));
      const bytes=await fs.readFile(file+'.bin');
      return {...meta,size:bytes.length,etag:etag(bytes),httpEtag:'"'+etag(bytes)+'"',body:Readable.toWeb(Readable.from([bytes])),text:async()=>bytes.toString('utf8'),json:async()=>JSON.parse(bytes.toString('utf8')),arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
    }catch(e){if(e.code==='ENOENT')return null;throw e;}
  }
  async head(key){return this.get(key);}
  async put(key,value,options={}){
    const before=this.locks.get(key)||Promise.resolve();
    let release;const held=new Promise(resolve=>{release=resolve;});this.locks.set(key,held);
    await before;
    try{
      const current=await this.get(key);
      if(options.onlyIf?.etagMatches&&current?.etag!==options.onlyIf.etagMatches)return null;
      if(options.onlyIf?.etagDoesNotMatch==='*'&&current)return null;
      const bytes=typeof value==='string'?Buffer.from(value):Buffer.from(await new Response(value).arrayBuffer());
      const file=this.filename(key);
      await fs.writeFile(file+'.bin',bytes);
      await fs.writeFile(file+'.json',JSON.stringify({httpMetadata:options.httpMetadata||{},customMetadata:options.customMetadata||{}}));
      return {etag:etag(bytes),size:bytes.length};
    }finally{release();if(this.locks.get(key)===held)this.locks.delete(key);}
  }
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.wasm':'application/wasm','.mp3':'audio/mpeg','.mp4':'video/mp4','.json':'application/json','.txt':'text/plain; charset=utf-8'};
const limiter=count=>{const hits=new Map();return {async limit({key}){const minute=Math.floor(Date.now()/60000),id=key+minute,n=(hits.get(id)||0)+1;hits.set(id,n);if(hits.size>10000)hits.clear();return {success:n<=count};}};};
const env={COMICS:new LocalR2(),AI_RATE_LIMITER:limiter(12),ADMIN_RATE_LIMITER:limiter(10),ASSETS:{async fetch(request){
  let pathname;try{pathname=decodeURIComponent(new URL(request.url).pathname);}catch{return new Response('Bad request',{status:400});}
  const relative=pathname==='/'?'index.html':pathname.replace(/^\//,'');
  const file=path.resolve(root,'dist',relative);
  if(!file.startsWith(path.join(root,'dist')+path.sep)||relative==='_headers')return new Response('Not found',{status:404});
  const bytes=await fs.readFile(file).catch(()=>null);if(!bytes)return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:bytes,{headers:{'content-type':types[path.extname(file)]||'application/octet-stream','cross-origin-opener-policy':'same-origin','cross-origin-embedder-policy':'credentialless','cache-control':'no-store'}});
}}};
try{for(const line of (await fs.readFile(path.join(root,'.dev.vars'),'utf8')).split(/\r?\n/)){const m=line.trim().match(/^([A-Z_]+)\s*=\s*"?([^"\r\n]*)"?$/);if(m&&['COMICS_ADMIN_TOKEN','GEMINI_API_KEY','GEMINI_MODEL'].includes(m[1]))env[m[1]]=m[2];}}catch(e){if(e.code!=='ENOENT')throw e;}
const server=http.createServer(async(req,res)=>{
  try{
    const request=new Request('http://127.0.0.1:8787'+req.url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:Readable.toWeb(req),duplex:'half'});
    const response=await worker.fetch(request,env);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    if(response.body)Readable.fromWeb(response.body).pipe(res);else res.end();
  }catch{res.writeHead(500);res.end('Local preview error');}
});
server.listen(8787,'127.0.0.1',()=>console.log('Local preview: http://127.0.0.1:8787 (local files only; no production resources)'));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
