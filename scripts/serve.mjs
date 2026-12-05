import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root=resolve('dist');
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain','.md':'text/plain','.ogg':'audio/ogg','.webp':'image/webp'};
export function serve(port=4173){
  const server=createServer(async(req,res)=>{
    const u=new URL(req.url,'http://local');
    if(u.pathname==='/game_b'||u.pathname==='/'){res.writeHead(302,{Location:'/game_b/'}).end();return;}
    if(!u.pathname.startsWith('/game_b/')){res.writeHead(404).end();return;}
    let file;
    try{file=resolve(root,decodeURIComponent(u.pathname.slice(8)||'index.html'));}catch{res.writeHead(400).end();return;}
    if(!file.startsWith(root+sep)){res.writeHead(404).end();return;}
    try {const bytes=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'}).end(bytes);}
    catch{res.writeHead(404).end();}
  });
  return new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'0.0.0.0',()=>ok(server));});
}
if(import.meta.url===new URL(process.argv[1],'file:').href){const port=Number(process.env.PORT||4173);await serve(port);console.log('Listening on port '+port+' at /game_b/');}
