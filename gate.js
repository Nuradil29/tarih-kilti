'use strict';
(async()=>{
 const host=document.createElement('div');host.id='accountPortal';host.style.cssText='position:fixed;inset:0;z-index:99999;background:#eef5fb;overflow:auto';document.body.append(host);
 const message=document.createElement('p');message.style.cssText='padding:30px;font:18px Arial';message.textContent='Аккаунттар серверіне қосылуда…';host.append(message);
 const retry=document.createElement('button');retry.textContent='Қайта тексеру';retry.onclick=()=>location.reload();
 const sync=document.createElement('div');sync.setAttribute('role','status');sync.style.cssText='position:fixed;bottom:10px;left:10px;right:10px;z-index:99998;background:#fff3d8;padding:12px;border:1px solid #b57b24;display:none';document.body.append(sync);
 const security=document.createElement('button');security.className='btn';security.style.cssText='position:fixed;top:12px;left:12px;z-index:99998;background:#fff3d8;border:2px solid #b57b24;display:none;max-width:90vw';security.onclick=()=>showPortal();document.body.append(security);
 function notifySecurity(n){security.textContent='Қауіпсіздік: '+n+' жаңа хабарлама · Ашу';security.style.display=n>0?'block':'none';}
 let config,backend,frame,token=sessionStorage.getItem('history-token')||'',started=false,loading=false,user,pending=null,timer;
 try{
 config=await fetch('./config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Сервер баптауы оқылмады.');return r.json()});
 if(!config.accountServer)throw Error('Аккаунттар серверінің жариялануы күтілуде. Жариялау расталғаннан кейін осы жерден тіркеле аласыз.');
 backend=new URL(config.accountServer);if(backend.protocol!=='https:')throw Error('Сервер мекенжайы қате.');
 }catch(e){message.textContent=e.message;host.append(retry);return;}
 async function api(data){const r=await fetch(backend.origin+'/_api/accounts',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({json:data})});const body=await r.json();const result=body.json;if(!r.ok)throw Error(result?.error||'Сервермен байланыс үзілді');return result;}
 function showPortal(){host.style.display='block';if(frame)frame.remove();frame=document.createElement('iframe');frame.title='Тіркелу және аккаунттар';frame.src=backend.origin;frame.style.cssText='border:0;width:100%;height:100%;min-height:100vh';host.replaceChildren(frame);}
 async function flush(){if(!pending)return;const snapshot=pending;try{await api({action:'progress',progress:snapshot});if(pending===snapshot){pending=null;localStorage.removeItem('history-dirty-'+user.id);}sync.style.display='none';}catch(e){sync.textContent='Нәтиже осы браузерде сақталды, серверге жіберілмеді: '+e.message+' ';const b=document.createElement('button');b.textContent='Қайта жіберу';b.onclick=flush;sync.append(b);sync.style.display='block';}}
 window.queueProgress=s=>{pending=JSON.parse(JSON.stringify(s));try{localStorage.setItem('history-dirty-'+user.id,'1')}catch{}clearTimeout(timer);timer=setTimeout(flush,1000)};
 async function boot(u){if(started||loading){if(user.id!==u.id){location.reload();return;}if(started)host.style.display='none';return;}
 user=u;window.historyUser=u;if(!frame)showPortal();
 const key='qazaq-history-8-sample-v1-'+u.id;
 try{if(u.progress&&!localStorage.getItem('history-dirty-'+u.id))localStorage.setItem(key,JSON.stringify(u.progress));}catch{}
 loading=true;message.setAttribute('role','status');message.textContent='Тапсырмалар жүктелуде…';message.style.cssText='position:absolute;inset:0;margin:0;padding:32px;background:#eef5fb;display:grid;place-content:center;gap:16px;font:20px Arial';host.append(message);const slowTimer=setTimeout(()=>{message.textContent='Желі баяу. Тапсырмалар жүктеліп жатыр…';message.append(retry)},20000);
 const script=document.createElement('script');script.src='./app.js?v=fast2';script.onload=()=>{clearTimeout(slowTimer);loading=false;message.remove();started=true;host.style.display='none';if(user.role==='admin')api({action:'alerts'}).then(d=>notifySecurity(d.alerts.filter(a=>!a.readBy).length)).catch(()=>{});document.querySelector('.shell').style.display='';const b=document.createElement('button');b.className='btn';b.textContent='Аккаунт';b.onclick=showPortal;document.querySelector('.topbar').append(b);if(localStorage.getItem('history-dirty-'+u.id)){const s=localStorage.getItem(key);if(s){pending=JSON.parse(s);flush();}}};
 script.onerror=()=>{clearTimeout(slowTimer);loading=false;message.textContent='Тесттер жүктелмеді. Қайта тексеріңіз.';host.replaceChildren(message,retry);};document.body.append(script);}
 window.addEventListener('message',async e=>{if(e.origin!==backend.origin||e.source!==frame?.contentWindow)return;
 if(e.data?.type==='history-security'){if(user?.role==='admin')notifySecurity(Number(e.data.unread)||0);return;}
 if(e.data?.type==='history-logout'){sessionStorage.removeItem('history-token');location.reload();return;}
 if(e.data?.type!=='history-auth'||typeof e.data.token!=='string')return;
 token=e.data.token;sessionStorage.setItem('history-token',token);
 try{const me=await api({action:'me'});await boot(me.user);}catch(err){message.textContent=err.message;host.replaceChildren(message,retry);}
 });
 if(token){try{const me=await api({action:'me'});await boot(me.user);}catch{sessionStorage.removeItem('history-token');showPortal();}}else showPortal();
})();
