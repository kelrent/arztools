import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { parseEnv } from 'node:util';
import { setTimeout as sleep } from 'node:timers/promises';
import net from 'node:net';
import http from 'node:http';

process.chdir(import.meta.dirname);
const root = path.resolve('..');
const file = path.resolve('config.env');
const windows = process.platform === 'win32';
const secret = () => randomBytes(24).toString('hex');
const services = new Map();
const log = console.log;
const marker = 'run/active';
const stop = 'run/stop';
for (const dir of ['data','logs','run','data/storage','data/backups','data/sessions']) fs.mkdirSync(dir,{recursive:true});
if (process.argv[2] === 'stop') {
  if (fs.existsSync(marker)) {
    fs.writeFileSync(stop,'stop');
    for (let i=0; i<240 && fs.existsSync(marker); i++) await sleep(250);
    if (fs.existsSync(marker)) throw Error('Stop timed out. Check local/logs.');
  }
  process.exit(0);
}
if (!fs.existsSync(file)) {
  fs.copyFileSync('config.example.env', file, fs.constants.COPYFILE_EXCL);
  fs.chmodSync(file, 0o600);
}
const cfg = parseEnv(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const keys = ['DB_PASSWORD','ROOT_PASSWORD','REDIS_PASSWORD','AUTH_SALT'];
const missing = keys.filter(key => !cfg[key]);
if (missing.length) {
  if (fs.existsSync('data/mysql')) {
    throw Error('Restore the original config.env before starting the existing database.');
  }
  for (const key of missing) cfg[key] = secret();
  fs.appendFileSync(file, '\n' + missing.map(key => key+'='+cfg[key]).join('\n') + '\n');
}
if (process.argv[2] === 'config') process.exit(0);
const dbNames = ['admins','auth','bot','leaders','tools'].map(n=>'arizona_'+n);
const bin = name => path.resolve('runtime/mysql/bin/'+name+'.exe');
const defaults = '--defaults-file='+path.resolve('run/client.ini');
const sql = input => execFileSync(bin('mysql'),[defaults,'-BN','--default-character-set=utf8mb4'],{input,encoding:'utf8'}).trim();

function start(name,program,args,env={},cwd=process.cwd()) {
  if (name==='vk') {
    const file='logs/vk.log';
    fs.appendFileSync(file, '\n[VK] Starting '+new Date().toISOString()+'\n');
    log('[VK] Starting Node + tsx');
    const child=spawn(program,args,{cwd,env:{...process.env,...env},stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
    services.set(name,child);
    for (const stream of [child.stdout,child.stderr]) {
      stream.setEncoding('utf8');
      stream.on('data',data=>fs.appendFileSync(file,data));
    }
    child.on('error',err=>log('[VK] Spawn failed:',err.code));
    child.on('message',msg=>{
      if (typeof msg==='string' && /^VK: [a-zA-Z0-9_ .-]{1,100}$/.test(msg)) log(msg);
    });
    return;
  }
  const fd=fs.openSync('logs/'+name+'.log','a');
  const child=spawn(program,args,{cwd,env:{...process.env,...env},stdio:['ignore',fd,fd],windowsHide:true});
  fs.closeSync(fd);
  services.set(name,child);
  child.on('error',err=>log(name,err.message));
}
async function ready(name,check) {
  for (let n=0;n<(name==='vk'?300:100);n++) {
    if(stopping || fs.existsSync(stop)) throw Error('Startup cancelled');
    const child=services.get(name);
    if (!child.pid || child.exitCode!==null || child.signalCode) break;
    try { if (await check()) { log('[OK]',name); return; } } catch {}
    await sleep(400);
  }
  if (name==='vk') {
    const child=services.get(name);
    const reason=!child.pid?'spawn failed':child.signalCode?'signal '+child.signalCode:
      child.exitCode!==null?'exit code '+child.exitCode:'timeout after 120 seconds';
    fs.appendFileSync('logs/vk.log','\n[VK] '+reason+'\n');
    throw Error('VK '+reason+'. Check local/logs/vk.log');
  }
  throw Error('Check logs/'+name+'.log');
}
async function free(port) {
  await new Promise((ok,fail)=>{
    const test=net.createServer();
    test.on('error',fail).listen(port,'127.0.0.1',()=>test.close(ok));
  });
}
function database() {
  const dir=path.resolve('data/mysql');
  const options=['--no-defaults','--basedir='+path.resolve('runtime/mysql'),'--datadir='+dir];
  if (!fs.existsSync(dir)) {
    execFileSync(bin('mysqld'),[...options,'--initialize-insecure'],{stdio:'inherit'});
    fs.writeFileSync('data/new','');
  }
  fs.writeFileSync('run/client.ini',`[client]\nhost=127.0.0.1\nuser=root\npassword=${cfg.ROOT_PASSWORD}\n`);
  if (fs.existsSync('data/new')) {
    fs.writeFileSync('run/init.sql',`ALTER USER 'root'@'localhost' IDENTIFIED BY '${cfg.ROOT_PASSWORD}';\n`);
    options.push('--init-file='+path.resolve('run/init.sql'));
  }
  start('mysql',bin('mysqld'),[...options,'--bind-address=127.0.0.1','--mysqlx=OFF','--console']);
}
function migrate() {
  fs.rmSync('data/new',{force:true});
  fs.rmSync('run/init.sql',{force:true});
  sql(`CREATE USER IF NOT EXISTS 'zeno'@'127.0.0.1' IDENTIFIED WITH mysql_native_password BY '${cfg.DB_PASSWORD}';`);
  for (const db of dbNames) {
    const schema=fs.readFileSync('../database_schema/'+db+'.sql','utf8');
    const names=[...schema.matchAll(/^CREATE TABLE \`([^\`]+)\`/gm)].map(m=>m[1]);
    if (!names.length) throw Error('Missing schema '+db);
    sql(`CREATE DATABASE IF NOT EXISTS ${db} CHARACTER SET utf8mb4;`);
    const tables=()=>sql('SHOW TABLES FROM '+db).split(/\s+/).filter(Boolean);
    if (!tables().length) sql('USE '+db+';\n'+schema);
    const have=tables();
    if (names.some(t=>!have.includes(t))) throw Error('Incomplete schema '+db+'; import stopped to preserve data');
    sql(`GRANT SELECT, INSERT, UPDATE, DELETE ON ${db}.* TO 'zeno'@'127.0.0.1';`);
    log(db,names.length);
  }
  sql(fs.readFileSync('seed.sql','utf8'));
  if (cfg.SWAG_ADDRESS) {
    if (!/^[\w.-]+:\d{1,5}$/.test(cfg.SWAG_ADDRESS)) throw Error('SWAG_ADDRESS must be host:port');
    sql(`UPDATE arizona_auth.servers SET address='${cfg.SWAG_ADDRESS}' WHERE number=1;`);
  }
}
function backup() {
  const dest='data/backups/'+new Date().toISOString().slice(0,10)+'.sql';
  if (fs.existsSync(dest)) return;
  execFileSync(bin('mysqldump'),[defaults,'--single-transaction','--result-file='+path.resolve(dest+'.tmp'),'--databases',...dbNames]);
  fs.renameSync(dest+'.tmp',dest);
}
async function vk() {
  if (!cfg.VK_GROUP_TOKEN) { log('VK disabled. Fill config.env for login.'); return; }
  if (!/^\d+$/.test(cfg.VK_GROUP_ID) || !/^\d+$/.test(cfg.VK_CHAT_ID)) throw Error('Set VK_GROUP_ID and VK_CHAT_ID');
  if (!cfg.OWNER_VK_ID) {
    if (!cfg.OWNER_SCREEN_NAME) throw Error('Set OWNER_VK_ID or OWNER_SCREEN_NAME in local/config.env');
    const params=new URLSearchParams({user_ids:cfg.OWNER_SCREEN_NAME,access_token:cfg.VK_GROUP_TOKEN,v:'5.199'});
    const res=await fetch('https://api.vk.com/method/users.get',{method:'POST',body:params,signal:AbortSignal.timeout(10000)});
    const user=(await res.json()).response?.[0];
    if (!user?.id) throw Error('Cannot resolve owner. Set OWNER_VK_ID manually.');
    cfg.OWNER_VK_ID=String(user.id);
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/^OWNER_VK_ID=.*$/m,'OWNER_VK_ID='+user.id));
    log('Owner VK ID:',user.id);
  }
  if (!/^[1-9]\d+$/.test(cfg.OWNER_VK_ID)) throw Error('Invalid OWNER_VK_ID');
}
async function startBot() {
  if (!cfg.VK_GROUP_TOKEN) return;
  const dsn = name=>'mysql://zeno:'+cfg.DB_PASSWORD+'@127.0.0.1:3306/arizona_'+name;
  const peer=Number(cfg.VK_CHAT_ID);
  if (!Number.isSafeInteger(peer) || peer<=2000000000) throw Error('VK_CHAT_ID must be the full peer ID');
  fs.rmSync('run/vk-ready',{force:true});
  // Run the bot directly so the launcher owns its PID and receives its output.
  const boot = `
    const status = text => {
      console.log('VK: '+text);
      if (process.send) process.send('VK: '+text);
    };
    (async () => {
      status('Loading tsx');
      await import('tsx');
      status('Loading bot and database modules');
      await import('./src/zeno.ts');
      status('Ready');
    })().catch(err=>{
      const code=err.cause?.code || err.code || err.cause?.name || err.name;
      if (['admins','auth','leaders','tools','Prisma','redis'].includes(err.service)) status('Connection failed '+err.service);
      status('Failed '+String(code).replace(/[^a-zA-Z0-9_]/g,'').slice(0,40));
      console.error(err.stack || err.name);
      process.exitCode=1;
      setTimeout(()=>process.exit(1),250).unref();
    });
  `;
  start('vk',process.execPath,['-e',boot],{
    NODE_ENV:'production', ZENO_LOCAL:'1', OWNER_VK_ID:cfg.OWNER_VK_ID, VK_GROUP_TOKEN:cfg.VK_GROUP_TOKEN,
    MAIN_GROUP_ID:'-'+cfg.VK_GROUP_ID, VK_CHAT_ADMINS:String(peer), SITES_DIR:root,
    DB_DSN_ADMINS:dsn('admins'),DB_DSN_AUTH:dsn('auth'),DB_DSN_TOOLS:dsn('tools'),DB_DSN_VKBOT:dsn('bot'),
    DB_DSN_LEADERS:dsn('leaders'),DB_DSN_REDIS:'redis://:'+cfg.REDIS_PASSWORD+'@127.0.0.1:6379'
  },path.resolve('../bots/vk-bot'));
  await ready('vk',()=>fs.existsSync('run/vk-ready'));
}
async function sites() {
  const {ROOT_PASSWORD,...web}=cfg;
  fs.writeFileSync('run/admin.env', ['DB_HOST','DB_USER','DB_NAME','DB_PASSWORD','SITE_DOMAIN','APP_ENV','VK_GROUP_ID']
    .map(key=>key+'='+cfg[key]).join('\n'),{mode:0o600});
  for (const [site,port,host,url,expected] of [
    ['api',8083,'127.0.0.1','/statistics','users_count'],
    ['admin',8081,'admin.zeno.localhost','/login.php','Zeno Tools'],
    ['auth',8082,'auth.zeno.localhost','/login/','Zeno Tools']
  ]) {
    const cwd=path.resolve('../'+site+'.arztools.tech');
    start(site,windows?path.resolve('runtime/php/php.exe'):'php8.4',
      ['-d','display_errors=0','-d','session.save_path='+path.resolve('data/sessions'),'-S','127.0.0.1:'+port,path.resolve('router.php')],
      {...web,ZENO_SITE:site,ZENO_ENV:path.resolve('run/admin.env')},cwd);
    const address='http://'+host+':'+port;
    await ready(site,()=>new Promise((resolve,reject)=>{
      const req=http.get({hostname:'127.0.0.1',port,path:url,headers:{Host:host+':'+port}},res=>{
        let body='';
        res.on('data',chunk=>body+=chunk);
        res.on('end',()=>resolve(res.statusCode===200 && body.includes(expected)));
      });
      req.on('error',reject);
      req.setTimeout(3000,()=>req.destroy());
    }));
    log(address);
  }
  start('landing',process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3000'],{NEXT_TELEMETRY_DISABLED:'1',VK_GROUP_ID:cfg.VK_GROUP_ID},path.resolve('../arztools.tech'));
  await ready('landing',async()=> (await (await fetch('http://127.0.0.1:3000/',{signal:AbortSignal.timeout(6000)})).text()).includes('Zeno Tools'));
  log('http://127.0.0.1:3000');
}

if (fs.existsSync(marker)) {
  const pid=Number(fs.readFileSync(marker,'utf8'));
  try { process.kill(pid,0); throw Error('Zeno Tools is already running'); }
  catch (err) {
    if (err.code!=='ESRCH') throw err;
    fs.unlinkSync(marker);
  }
}
fs.writeFileSync(marker,String(process.pid),{flag:'wx'});
fs.rmSync(stop,{force:true});
let stopping=false;
process.on('SIGINT',()=>stopping=true);
process.on('SIGTERM',()=>stopping=true);
try {
  for (const port of [3000,8081,8082,8083,...(windows?[3306,6379]:[])]) await free(port);
  if (windows) {
    for (const key of keys)
      if (!/^[a-f0-9]{48}$/.test(cfg[key])) throw Error('Invalid generated key '+key);
    database();
    await ready('mysql',()=>sql('select 1')==='1');
    migrate();
    backup();
    const redis=path.resolve('runtime/redis/redis-server.exe');
    fs.writeFileSync('run/redis.conf','bind 127.0.0.1\nport 6379\nrequirepass '+cfg.REDIS_PASSWORD+'\n');
    start('redis',redis,['../run/redis.conf'],{},path.resolve('data'));
    await ready('redis',()=>execFileSync(path.resolve('runtime/redis/redis-cli.exe'),['ping'],
      {env:{...process.env,REDISCLI_AUTH:cfg.REDIS_PASSWORD},encoding:'utf8'}).trim()==='PONG');
  }
  await vk();
  await sites();
  await startBot();
  while (!stopping && !fs.existsSync(stop)) {
    for (const [name,child] of services) if (child.exitCode!==null || child.signalCode) throw Error(name+' stopped. See logs.');
    await sleep(500);
  }
} finally {
  for (const [name,child] of [...services].reverse()) {
    if (child.exitCode!==null || !child.pid) continue;
    if (name==='mysql') {
      try { execFileSync(bin('mysqladmin'),[defaults,'shutdown']); } catch { log('Check MySQL shutdown'); }
    } else if (name==='redis') {
      try { execFileSync(path.resolve('runtime/redis/redis-cli.exe'),['shutdown','save'],{env:{...process.env,REDISCLI_AUTH:cfg.REDIS_PASSWORD}}); } catch { child.kill(); }
    } else child.kill();
  }
  for (const name of [stop,marker,'run/client.ini','run/redis.conf','run/admin.env','run/vk-ready']) fs.rmSync(name,{force:true});
}
