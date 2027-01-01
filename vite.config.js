import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

const preferLocalhost = () => ({
 name:'prefer-localhost',
 configureServer(server){
  server.middlewares.use((req,res,next)=>{
   const host=(req.headers.host||'').split(':')[0].toLowerCase();
   if(host==='127.0.0.1'||host==='[::1]'){
    const port=server.config.server.port||5173;
    res.writeHead(302,{Location:`http://localhost:${port}${req.url||'/'}`});
    res.end();
    return;
   }
   next();
  });
 }
});

export default defineConfig({
 plugins:[react(),preferLocalhost()],
 server:{host:'0.0.0.0',strictPort:true}
});
