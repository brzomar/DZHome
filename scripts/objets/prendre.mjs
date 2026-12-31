import {mkdirSync,existsSync,writeFileSync} from 'node:fs';import {dirname,join} from 'node:path';
const ids=process.argv.slice(2);let i=0,tot=0;
await Promise.all(Array.from({length:8},async()=>{while(i<ids.length){const id=ids[i++];try{const f=await(await fetch('https://api.polyhaven.com/files/'+id)).json(),g=f.gltf['1k'].gltf;
for(const [n,v] of [[id+'.gltf',g],...Object.entries(g.include)]){const p=join('brut',id,n);if(existsSync(p))continue;mkdirSync(dirname(p),{recursive:true});const b=Buffer.from(await(await fetch(v.url)).arrayBuffer());tot+=b.length;writeFileSync(p,b)}}catch(e){console.log(id,e.message)}}}));console.log((tot/1e6).toFixed(0)+' Mo');
