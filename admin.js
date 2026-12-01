(()=>{
const B=window.BC;const loginmsgEarly=document.getElementById('loginmsg');if(!B||!B.db){if(loginmsgEarly)loginmsgEarly.textContent='Verbindung wird initialisiert oder Supabase-Script wurde blockiert. Seite neu laden.';const lb=document.getElementById('loginbtn');if(lb)lb.onclick=()=>{if(loginmsgEarly)loginmsgEarly.textContent='Keine Supabase-Verbindung: Bitte Seite neu laden (Cmd+Shift+R) oder CDN/Config prüfen.';};return;}
const login=document.getElementById('login'),admin=document.getElementById('admin'),email=document.getElementById('email'),pw=document.getElementById('pw'),loginmsg=document.getElementById('loginmsg'),logout=document.getElementById('logoutbtn');
let gating=false;
function status(t){const e=document.getElementById('adminstatus');if(e)e.textContent=t;}
async function save(message){try{await B.save();status(message+' ✓');}catch(e){status('Speichern fehlgeschlagen: '+(e.message||e));throw e;}}
async function gate(){if(gating)return;gating=true;try{const {data:{session}}=await B.db.auth.getSession();if(session){const {data:ok,error}=await B.db.rpc('is_baudicht_admin');if(!error&&ok){login.classList.add('hidden');admin.classList.remove('hidden');logout.classList.remove('hidden');loginmsg.textContent='';try{await B.load();if(!Array.isArray(B.data.matches)||B.data.matches.length!==48)B.data.matches=B.makeFixtures(B.data.teams);draw();}catch(loadErr){status('Admin angemeldet, Datenladen fehlgeschlagen: '+(loadErr.message||loadErr));}return;}loginmsg.textContent=error?'Admin-Check: '+error.message:'Nicht als Admin freigeschaltet.';}else loginmsg.textContent='Bitte anmelden.';login.classList.remove('hidden');admin.classList.add('hidden');}catch(e){loginmsg.textContent=e.message;}finally{gating=false;}}
function participant(m,s){let v=m[s];return typeof v==='string'?v:(B.data.teams[v]||'—');}
function row(m,i,r){const ko=r!=='matches';return '<div class="adminrow">'+(r==='matches'?'<small style=\"grid-column:1/-1;text-align:center;color:#aaa\">Spiel '+(i+1)+' · '+B.timeLabel(i)+' Uhr</small>':'')+'<span>'+B.esc(participant(m,'h'))+'</span><input type="number" min="0" data-round="'+r+'" data-i="'+i+'" data-side="hs" value="'+(m.hs??'')+'"><input type="number" min="0" data-round="'+r+'" data-i="'+i+'" data-side="as" value="'+(m.as??'')+'"><span>'+B.esc(participant(m,'a'))+'</span>'+(ko&&m.hs!=null&&m.as!=null&&m.hs===m.as?'<select class="winnerpick" data-round="'+r+'" data-i="'+i+'"><option value="">Sieger bei Gleichstand wählen</option><option value="h">Heimteam</option><option value="a">Auswärtsteam</option></select>':'')+'</div>';}
function rounds(p){let labels={playin:'Playoff (9–24)',r16:'Achtelfinale',qf:'Viertelfinale',sf:'Halbfinale',third:'Spiel um Platz 3',f:'Finale'};return ['playin','r16','qf','sf','third','f'].map(k=>'<section class="admin-round"><h3>'+labels[k]+'</h3>'+((p[k]||[]).map((m,i)=>row(m,i,k)).join('')||'<p>Runde leer</p>')+'</section>').join('');}
function draw(){if(B.syncPlayoffs)B.syncPlayoffs();const d=B.data;if(!Array.isArray(d.matches)||d.matches.length!==48)d.matches=B.makeFixtures(d.teams);if(!Array.isArray(d.matches)||d.matches.length!==48){d.matches=B.makeFixtures(d.teams);B.data=d;}document.getElementById('teams').value=d.teams.join('\n');drawLogoControls();document.getElementById('adminmatches').innerHTML='<h3>Ligaspiele</h3><p>Start 08:30 · 8 Minuten Spielzeit + 2 Minuten Wechsel · Ligaspiele bis ca. 16:28</p>'+d.matches.map((m,i)=>row(m,i,'matches')).join('')+'<h3>KO-Zeitplan (ein Spielfeld)</h3><p>Playoffs: '+B.timeLabel(48)+'–'+B.timeLabel(56)+' · Achtelfinale: '+B.timeLabel(56)+'–'+B.timeLabel(64)+' · Viertelfinale: '+B.timeLabel(64)+'–'+B.timeLabel(68)+' · Halbfinale: '+B.timeLabel(68)+'–'+B.timeLabel(70)+' · Spiel um Platz 3: '+B.timeLabel(70)+'–'+B.timeLabel(71)+' · Finale: '+B.timeLabel(71)+'–'+B.timeLabel(72)+'</p>'+rounds(d.playoffs||{});document.querySelectorAll('#adminmatches .winnerpick').forEach(x=>{x.value=d.playoffs[x.dataset.round]?.[+x.dataset.i]?.winnerOverride||'';x.onchange=async()=>{let m=d.playoffs[x.dataset.round]?.[+x.dataset.i];if(!m)return;m.winnerOverride=x.value||null;await save('Siegerwahl gespeichert');draw();};});document.querySelectorAll('#adminmatches input[type=number]').forEach(x=>{x.onchange=async()=>{let arr=x.dataset.round==='matches'?d.matches:d.playoffs[x.dataset.round],m=arr?.[+x.dataset.i];if(!m)return;m[x.dataset.side]=x.value===''?null:Number(x.value);await save('Resultat gespeichert');};});}
function drawLogoControls(){const el=document.getElementById('teamlogo-controls');if(!el)return;el.innerHTML=B.data.teams.map((t,i)=>'<div class="logo-upload-row"><span>'+ (i+1)+'. '+B.esc(t)+'</span>'+(B.data.teamLogos&&B.data.teamLogos[i]?'<img class="team-logo-preview" src="'+B.esc(B.data.teamLogos[i])+'">':'')+'<input type="file" accept="image/png,image/jpeg,image/webp" data-logo-index="'+i+'"></div>').join('');el.querySelectorAll('input[type=file]').forEach(inp=>inp.onchange=async()=>{const file=inp.files&&inp.files[0];if(!file)return;if(file.size>5*1024*1024){status('Logo zu gross (max. 5 MB)');inp.value='';return;}const idx=Number(inp.dataset.logoIndex);try{status('Logo wird verarbeitet…');const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Datei konnte nicht gelesen werden'));reader.onload=()=>{const im=new Image();im.onerror=()=>reject(new Error('Bild konnte nicht verarbeitet werden'));im.onload=()=>{const canvas=document.createElement('canvas'),max=160,scale=Math.min(1,max/Math.max(im.width,im.height));canvas.width=Math.round(im.width*scale);canvas.height=Math.round(im.height*scale);canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',0.55));};im.src=reader.result;};reader.readAsDataURL(file);});if(dataUrl.length>80000)throw new Error('Logo zu gross nach Komprimierung. Bitte kleineres Bild verwenden.');B.data.teamLogos=B.data.teamLogos||Array(24).fill(null);B.data.teamLogos[idx]=dataUrl;await B.save();status('Logo für '+B.data.teams[idx]+' gespeichert ✓');draw();}catch(e){status('Logo-Fehler: '+(e.message||e));console.error(e);}});}
window.__baudichtAdminGate=gate;window.__baudichtAdminDraw=draw;window.__adminLoginFallback=async()=>{const msg=document.getElementById('loginmsg'),em=document.getElementById('email'),pwf=document.getElementById('pw'),btn=document.getElementById('loginbtn');try{if(msg)msg.textContent='Login-Fallback wird ausgeführt…';if(!B||!B.db)throw new Error('Supabase-Verbindung fehlt; app.js oder CDN lädt nicht.');if(!em.value.trim()||!pwf.value)throw new Error('E-Mail und Passwort eingeben.');const {error}=await B.db.auth.signInWithPassword({email:em.value.trim(),password:pwf.value});if(error)throw error;const {data:ok,error:ae}=await B.db.rpc('is_baudicht_admin');if(ae)throw ae;if(!ok)throw new Error('Admin-Berechtigung fehlt.');document.getElementById('login').classList.add('hidden');document.getElementById('admin').classList.remove('hidden');document.getElementById('logoutbtn').classList.remove('hidden');await B.load();draw();status('Login erfolgreich');}catch(e){if(msg)msg.textContent='Login-Fallback: '+(e.message||String(e));console.error(e);}};const loginbtn=document.getElementById('loginbtn');if(loginbtn){loginbtn.type='button';loginbtn.onclick=window.__adminLoginFallback;}
const reset=document.getElementById('resetbtn');if(reset)reset.onclick=async()=>{if(!email.value.trim()){loginmsg.textContent='E-Mail eingeben';return;}const {error}=await B.db.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:location.origin+'/baudicht-cup/admin.html'});loginmsg.textContent=error?error.message:'Reset-Mail angefordert.';};
logout.onclick=async()=>{await B.db.auth.signOut();gate();};
document.getElementById('refresh').onclick=async()=>{await B.load();draw();status('Daten aus Datenbank geladen.');};
document.getElementById('advanceko').onclick=async()=>{await save('KO-Daten gespeichert');draw();};
document.getElementById('resetresults').onclick=async()=>{if(!confirm('Alle Resultate löschen?'))return;try{B.data.matches.forEach(m=>{m.hs=null;m.as=null;});Object.values(B.data.playoffs||{}).forEach(arr=>Array.isArray(arr)&&arr.forEach(m=>{m.hs=null;m.as=null;m.winnerOverride=null;}));await save('Ergebnisse zurückgesetzt');draw();}catch(e){status('Zurücksetzen fehlgeschlagen: '+e.message);console.error(e);}};
document.getElementById('saveteams').onclick=async()=>{const field=document.getElementById('teams');const names=field.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(names.length!==24){status('Es wurden '+names.length+' Namen erkannt. Bitte exakt 24 Zeilen ausfüllen.');return;}const previous=B.data.teams.slice();try{status('Speichere 24 Mannschaften…');B.data.teams=names;await B.save();draw();status('✓ Mannschaftsnamen gespeichert.');}catch(e){B.data.teams=previous;draw();status('FEHLER beim Speichern: '+(e.message||e));console.error(e);}};
document.getElementById('newfixtures').onclick=async()=>{
 try{
  status('Spielplan wird optimiert…');
  const teams=B.data.teams, base=B.makeFixtures(teams);
  if(!base||base.length!==48)throw new Error('Es konnten nicht 48 Spiele erzeugt werden.');
  const target=teams.findIndex(t=>String(t).trim().toUpperCase()==='EISENFLCHTER EMRULI');
  let best=base.slice(),bestScore=Infinity;
  const score=arr=>{
   const pos=Array.from({length:24},()=>[]);
   arr.forEach((m,i)=>{pos[m.h].push(i);pos[m.a].push(i);});
   let s=0;
   pos.forEach((p,idx)=>{p.sort((a,b)=>a-b);for(let j=1;j<p.length;j++){
    const gap=p[j]-p[j-1];s+=Math.pow(gap-12,2);
    if(gap<5)s+=Math.pow(5-gap,2)*18;
    if(gap>18)s+=Math.pow(gap-18,2)*12;
   }});
   if(target>=0){
    const p=pos[target].sort((a,b)=>a-b);
    if(p[0]<18)s+=(18-p[0])*1200; // Zielteam startet frühestens ungefähr 11:30
    for(let j=1;j<p.length;j++){
     const gap=p[j]-p[j-1];
     s+=Math.pow(gap-12,2)*3; // auch für dieses Team möglichst ausgeglichene Abstände
     if(gap<6)s+=(6-gap)*300;
     if(gap>18)s+=(gap-18)*250;
    }
   }
   return s;
  };
  for(let trial=0;trial<12;trial++){
   let cur=base.slice().sort(()=>Math.random()-.5),cs=score(cur);
   if(cs<bestScore){best=cur.slice();bestScore=cs;}
   for(let it=0;it<1800;it++){
    const a=Math.floor(Math.random()*48),b=Math.floor(Math.random()*48);
    if(a===b)continue;
    const cand=cur.slice();[cand[a],cand[b]]=[cand[b],cand[a]];
    const ns=score(cand),temp=5+(1-it/1800)*30;
    if(ns<cs||Math.random()<Math.exp((cs-ns)/temp)){cur=cand;cs=ns;}
    if(cs<bestScore){best=cur.slice();bestScore=cs;}
   }
  }
  B.data.matches=best.map(m=>({...m,hs:null,as:null}));
  B.data.playoffs={};
  await B.save();
  status('Spielplan optimiert und gespeichert ✓'+(target>=0?' · Eisenflächter Emruli später eingeplant':''));
  draw();
 }catch(e){status('Fehler: '+(e.message||e));console.error(e);}
};})();
