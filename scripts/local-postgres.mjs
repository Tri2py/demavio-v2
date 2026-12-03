// Development-only real PostgreSQL, isolated to this workspace and loopback.
import EmbeddedPostgres from 'embedded-postgres';
import nextEnv from '@next/env';
const {loadEnvConfig}=nextEnv;
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
loadEnvConfig(process.cwd());
let connection=process.env.DATABASE_URL;
if(!connection){
 const password=randomBytes(32).toString('hex');
 connection=`postgresql://demavio:${password}@127.0.0.1:55432/demavio`;
 const file='.env.local';const text=existsSync(file)?readFileSync(file,'utf8'):'';
 writeFileSync(file,/^DATABASE_URL=.*$/m.test(text)?text.replace(/^DATABASE_URL=.*$/m,'DATABASE_URL='+connection):text+'\nDATABASE_URL='+connection+'\n');
}
const url=new URL(connection);
if(url.hostname!=='127.0.0.1'||url.port!=='55432'||url.username!=='demavio'||url.pathname!=='/demavio')throw new Error('DATABASE_URL points to another server. This helper only manages its own 127.0.0.1:55432/demavio cluster.');
const pg=new EmbeddedPostgres({databaseDir:'data/postgres',user:'demavio',password:decodeURIComponent(url.password),port:55432,persistent:true,authMethod:'scram-sha-256',initdbFlags:['--encoding=UTF8','--locale=C'],postgresFlags:['-h','127.0.0.1'],onLog:()=>{},onError:()=>{}});
if(!existsSync('data/postgres/PG_VERSION'))await pg.initialise();
await pg.start();
const client=pg.getPgClient();await client.connect();
try{if(!(await client.query("SELECT 1 FROM pg_database WHERE datname='demavio'")).rowCount)await client.query('CREATE DATABASE demavio');}finally{await client.end();}
console.log('Local PostgreSQL ready on 127.0.0.1:55432. Connection saved in .env.local. Keep this process running.');
let stopping=false;
const stop=async()=>{if(stopping)return;stopping=true;await pg.stop();process.exit(0);};
process.on('SIGINT',stop);process.on('SIGTERM',stop);
