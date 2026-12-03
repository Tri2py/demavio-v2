import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
const directory=resolve('deploy/private');
mkdirSync(directory,{recursive:true});
const target=resolve(directory,'demavio.sqlite');
if(existsSync(target))throw new Error('Export already exists. Move it to a safe backup location before exporting again.');
const source=new DatabaseSync(resolve(process.env.DEMAVIO_DB || 'data/demavio.sqlite'),{readOnly:true});
try{source.prepare('VACUUM INTO ?').run(target);}finally{source.close();}
console.log('Consistent database snapshot exported to deploy/private/demavio.sqlite. Transfer privately; never commit it.');
