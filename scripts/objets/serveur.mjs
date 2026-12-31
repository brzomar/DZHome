import http from 'node:http';import{readFile}from'node:fs/promises';import{extname}from'node:path';
const T={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.jpg':'image/jpeg','.png':'image/png'};
export const servir=()=>new Promise(r=>{const s=http.createServer(async(q,a)=>{try{const b=await readFile('.'+decodeURIComponent(q.url.split('?')[0]));a.setHeader('content-type',T[extname(q.url.split('?')[0])]??'application/octet-stream');a.end(b)}catch{a.statusCode=404;a.end()}}).listen(0,()=>r({url:'http://localhost:'+s.address().port,fin:()=>s.close()}))});
