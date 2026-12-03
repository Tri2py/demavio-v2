import nextEnv from '@next/env';
import {cpSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
nextEnv.loadEnvConfig(process.cwd());
// Keep uploads on the persistent workspace volume after the standalone server changes cwd.
process.env.MEDIA_ROOT ||= resolve('public/media');
if(!existsSync('.next/standalone/server.js'))throw new Error('Run npm run build first.');
cpSync('public','.next/standalone/public',{recursive:true});
cpSync('.next/static','.next/standalone/.next/static',{recursive:true});
process.env.HOSTNAME=process.argv.includes('--host')?'0.0.0.0':'127.0.0.1';
process.env.PORT=process.env.PORT||'3001';
await import('../.next/standalone/server.js');
