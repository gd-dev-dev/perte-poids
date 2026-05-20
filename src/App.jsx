import { useState, useEffect, useRef } from "react";

const SK = "wt-v5";
const API = "https://api.anthropic.com/v1/messages";
const HEADERS = {
  "Content-Type": "application/json",
  "x-api-key": process.env.REACT_APP_ANTHROPIC_KEY || "",
  "anthropic-version": "2023-06-01",
  "anthropic-dangerous-direct-browser-access": "true",
};

// ── Utilitaires ────────────────────────────────────────────────────
function bmrCalc(w, h, age, sex) {
  const b = sex === "female" ? 655 + 9.563*w + 1.85*h - 4.676*age : 66 + 13.75*w + 5.003*h - 6.755*age;
  return Math.round(b * 1.2);
}
function targetCalc(b) { return Math.round(b - 400); }
function today() { return new Date().toISOString().split("T")[0]; }
function fd(d) { try { return new Date(d+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"}); } catch { return d; } }
function fdS(d) { try { return new Date(d+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short"}); } catch { return d; } }
function daysBetween(a,b) { return Math.floor((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/86400000); }
function callAI(prompt, max=800) {
  return fetch(API, { method:"POST", headers:HEADERS, body:JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:max, messages:[{role:"user",content:prompt}] }) })
    .then(r=>r.json()).then(r=>(r.content||[]).find(c=>c.type==="text")?.text||"");
}
function callAIVision(b64, mime, prompt, max=1000) {
  return fetch(API, { method:"POST", headers:HEADERS, body:JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:max, messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:mime,data:b64}},{type:"text",text:prompt}]}] }) })
    .then(r=>r.json()).then(r=>(r.content||[]).find(c=>c.type==="text")?.text||"");
}
function parseJSON(txt) { return JSON.parse(txt.replace(/```json|```/g,"").trim()); }

const C = {
  bg:"#0d0c0a", card:"#161310", card2:"#1c1814",
  border:"#2a2018", border2:"#3a2e22",
  gold:"#d6a15e", green:"#7dc47d", blue:"#7ab8d4",
  red:"#e06060", orange:"#d4904a", purple:"#b48fd4",
  text:"#f0ebe4", muted:"#7a6a58", faint:"#3a3028",
};
const inp = { width:"100%", background:C.card, border:`1px solid ${C.border2}`, color:C.text, borderRadius:8, padding:"9px 11px", fontSize:"0.88rem", outline:"none", boxSizing:"border-box" };

function Lbl({children,color}) { return <div style={{fontSize:"0.58rem",color:color||C.muted,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:4}}>{children}</div>; }
function Card({children,style,highlight,accent,onClick}) {
  const brd = accent ? `1px solid ${accent}44` : `1px solid ${highlight?C.gold+"33":C.border}`;
  return <div onClick={onClick} style={{background:highlight?C.card2:C.card,border:brd,borderRadius:12,padding:"12px 13px",...style}}>{children}</div>;
}
function Btn({children,onClick,disabled,color,small,full,style}) {
  const bg = disabled?C.faint:(color==="gold"?C.gold:color==="green"?C.green:color==="red"?C.red:color==="blue"?C.blue:C.card2);
  const fc = disabled?C.faint:(["gold","green","red","blue"].includes(color))?C.bg:C.gold;
  return <button onClick={onClick} disabled={disabled} style={{ background:bg,color:fc,border:`1px solid ${disabled?C.faint:color==="gold"?C.gold:color==="green"?C.green:color==="blue"?C.blue:C.border2}`, borderRadius:8,padding:small?"6px 11px":"10px 15px",cursor:disabled?"not-allowed":"pointer",fontSize:small?"0.71rem":"0.84rem",fontWeight:"bold",width:full?"100%":undefined,fontFamily:"Georgia,serif",opacity:disabled?0.5:1,...style }}>{children}</button>;
}
function MacroBadge({p,g,l}) {
  if(!p&&!g&&!l) return null;
  return (
    <div style={{display:"flex",gap:5,marginTop:4,flexWrap:"wrap"}}>
      {p>0&&<span style={{fontSize:"0.6rem",background:"#1a2a1a",color:C.green,borderRadius:4,padding:"2px 6px"}}>🥩 P {p}g</span>}
      {g>0&&<span style={{fontSize:"0.6rem",background:"#1a1a2a",color:C.blue,borderRadius:4,padding:"2px 6px"}}>🌾 G {g}g</span>}
      {l>0&&<span style={{fontSize:"0.6rem",background:"#2a1a0a",color:C.gold,borderRadius:4,padding:"2px 6px"}}>🫒 L {l}g</span>}
    </div>
  );
}

// ─── SETUP ────────────────────────────────────────────────────────
function Setup({onSave,existing}) {
  const def = existing ? {...existing,startWeight:String(existing.startWeight),goalWeight:String(existing.goalWeight),height:String(existing.height),age:String(existing.age)}
    : {name:"",age:"",height:"",startWeight:"",goalWeight:"",sex:"female",startDate:today()};
  const [f,setF]=useState(def);
  const [err,setErr]=useState("");
  const [saving,setSaving]=useState(false);
  const set=(k,v)=>setF(p=>({...p,[k]:v}));
  const ok=f.age&&f.height&&f.startWeight&&f.goalWeight&&+f.age>0&&+f.height>0&&+f.startWeight>0&&+f.goalWeight>0&&f.startDate;
  const B=ok?bmrCalc(+f.startWeight,+f.height,+f.age,f.sex):null;
  const T=B?targetCalc(B):null;
  const imc=f.height&&f.startWeight?(+f.startWeight/Math.pow(+f.height/100,2)).toFixed(1):null;
  async function go() {
    if(!ok){setErr("Remplis tous les champs *");return;}
    setSaving(true);setErr("");
    await onSave({...f,age:+f.age,height:+f.height,startWeight:+f.startWeight,goalWeight:+f.goalWeight});
    setSaving(false);
  }
  return (
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",alignItems:"center",justifyContent:"center",padding:"20px 16px"}}>
      <div style={{width:"100%",maxWidth:420}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{fontSize:"2rem",marginBottom:6}}>🌿</div>
          <div style={{fontSize:"1.35rem",fontWeight:"bold",color:C.text,fontFamily:"Georgia,serif"}}>{existing?"Modifier mon profil":"Mon programme minceur"}</div>
          <div style={{fontSize:"0.74rem",color:C.muted,marginTop:5}}>Les champs * sont obligatoires</div>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:11}}>
          <div style={{display:"flex",gap:8}}>
            {[["female","👩 Femme"],["male","👨 Homme"]].map(([s,l])=>(
              <button key={s} onClick={()=>set("sex",s)} style={{flex:1,padding:"10px",borderRadius:8,cursor:"pointer",fontSize:"0.84rem",fontFamily:"Georgia,serif",border:`2px solid ${f.sex===s?C.gold:C.border}`,background:f.sex===s?"#1e1508":C.card,color:f.sex===s?C.gold:C.muted}}>{l}</button>
            ))}
          </div>
          {[["Prénom (optionnel)","name","text","Gwenaëlle",""],["Âge *","age","number","35","ans"],["Taille *","height","number","165","cm"],["Poids de départ *","startWeight","number","72","kg"],["Poids visé *","goalWeight","number","62","kg"]].map(([l,k,t,ph,su])=>(
            <div key={k}>
              <Lbl>{l}</Lbl>
              <div style={{position:"relative"}}>
                <input type={t} value={f[k]} onChange={e=>set(k,e.target.value)} placeholder={ph} style={{...inp,paddingRight:su?38:11}} min={t==="number"?"1":undefined}/>
                {su&&<span style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",color:C.muted,fontSize:"0.76rem"}}>{su}</span>}
              </div>
            </div>
          ))}
          <div>
            <Lbl>Date de démarrage *</Lbl>
            <input type="date" value={f.startDate} max={today()} onChange={e=>set("startDate",e.target.value)} style={inp}/>
          </div>
          {imc&&B&&<div style={{background:C.bg,borderRadius:8,padding:"9px 12px",fontSize:"0.75rem",color:C.muted,border:`1px solid ${C.border}`,lineHeight:1.8}}>
            IMC : <b style={{color:C.gold}}>{imc}</b> · Métabolisme : <b style={{color:C.gold}}>{B} kcal/j</b> · Cible perte douce : <b style={{color:C.green}}>{T} kcal/j</b>
          </div>}
          {err&&<div style={{background:"#3a0a0a",borderRadius:8,padding:"9px 12px",fontSize:"0.77rem",color:"#fca5a5",border:"1px solid #7f1d1d"}}>{err}</div>}
          <Btn onClick={go} disabled={saving} color="gold" full>{saving?"Enregistrement…":existing?"Sauvegarder →":"Démarrer mon programme →"}</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── TIPS ─────────────────────────────────────────────────────────
const TIPS=[
  {bad:"Pain blanc",good:"Pain complet ou seigle",icon:"🍞"},
  {bad:"Riz blanc",good:"Riz complet / quinoa / lentilles",icon:"🍚"},
  {bad:"Sodas & jus de fruits",good:"Eau pétillante + citron",icon:"🥤"},
  {bad:"Fromage gras",good:"Fromage blanc 0% ou skyr",icon:"🧀"},
  {bad:"Chips & snacks salés",good:"Carottes + houmous",icon:"🍿"},
  {bad:"Vinaigrette commerce",good:"Huile d'olive + vinaigre maison",icon:"🥗"},
  {bad:"Charcuterie (saucisson)",good:"Jambon blanc ou œufs durs",icon:"🥚"},
  {bad:"Biscuits / viennoiseries",good:"Banane + beurre d'amande",icon:"🍌"},
  {bad:"Crème fraîche épaisse",good:"Yaourt grec 0%",icon:"🥛"},
  {bad:"Pâtes blanches",good:"Pâtes complètes ou konjac",icon:"🍝"},
];

function Tips({B,onClose}) {
  const T=targetCalc(B);
  return (
    <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"Georgia,serif"}}>
      <div style={{background:C.card,borderBottom:`1px solid ${C.border}`,padding:"13px 16px",display:"flex",alignItems:"center",gap:12,position:"sticky",top:0,zIndex:10}}>
        <button onClick={onClose} style={{background:"transparent",border:"none",color:C.gold,fontSize:"1.2rem",cursor:"pointer",padding:0}}>←</button>
        <div><div style={{fontSize:"0.58rem",color:C.gold,textTransform:"uppercase",letterSpacing:"0.15em"}}>Nutrition</div><div style={{fontSize:"1.05rem",fontWeight:"bold"}}>Conseils & substitutions</div></div>
      </div>
      <div style={{maxWidth:480,margin:"0 auto",padding:"14px 13px 60px"}}>
        <Card style={{marginBottom:12}} highlight>
          <Lbl>Objectif calorique pour une perte durable</Lbl>
          <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:7}}><span style={{fontSize:"1.9rem",fontWeight:"bold",color:C.green}}>{T}</span><span style={{color:C.muted,fontSize:"0.78rem"}}>kcal / jour</span></div>
          <div style={{fontSize:"0.76rem",color:C.muted,lineHeight:1.6}}>Déficit ~400 kcal/j → perte de <b style={{color:C.gold}}>~500g/semaine</b>. Rythme idéal : perte visible sans faim extrême, sans effet yoyo, sans perdre du muscle.</div>
          <div style={{marginTop:10,display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:7}}>
            {[["🔥","Métabolisme",`${B} kcal`],["🎯","Cible douce",`${T} kcal`],["⚡","Déficit/j","~400 kcal"]].map(([ic,l,v])=>(
              <div key={l} style={{background:C.bg,borderRadius:8,padding:"9px 7px",textAlign:"center"}}>
                <div style={{fontSize:"1.1rem"}}>{ic}</div>
                <div style={{fontSize:"0.56rem",color:C.muted,marginTop:3,lineHeight:1.3}}>{l}</div>
                <div style={{fontSize:"0.8rem",fontWeight:"bold",color:C.gold,marginTop:2}}>{v}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card style={{marginBottom:12}}>
          <Lbl>Les macros — comprendre et équilibrer</Lbl>
          {[["🥩","Protéines","1,6g/kg de poids corporel par jour","Cale, préserve le muscle, coûte des calories à digérer","Œufs, poulet, poisson, légumineuses, skyr",C.green],
            ["🌾","Glucides","40% de tes calories","Énergie principale — choisis complexes et fibres","Légumes, légumineuses, céréales complètes",C.blue],
            ["🫒","Lipides","30% de tes calories","Hormones, satiété, vitamines A/D/E/K","Huile d'olive, avocat, noix, poisson gras",C.gold]
          ].map(([ic,n,obj,role,src,co])=>(
            <div key={n} style={{padding:"10px 0",borderBottom:`1px solid ${C.border}`}}>
              <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:4}}>
                <span style={{fontSize:"1rem"}}>{ic}</span>
                <span style={{fontSize:"0.82rem",fontWeight:"bold",color:co}}>{n}</span>
                <span style={{fontSize:"0.62rem",color:C.muted,marginLeft:"auto"}}>{obj}</span>
              </div>
              <div style={{fontSize:"0.72rem",color:"#a09080",lineHeight:1.5,marginLeft:24}}>{role}</div>
              <div style={{fontSize:"0.68rem",color:C.muted,lineHeight:1.4,marginLeft:24,marginTop:2}}>Sources : {src}</div>
            </div>
          ))}
        </Card>
        <Card style={{marginBottom:12}}>
          <Lbl>Les 5 règles d'or</Lbl>
          {[["💧","2L d'eau/jour minimum — souvent la faim, c'est de la soif"],["🥦","Moitié de l'assiette = légumes à chaque repas"],["🥩","Protéines à chaque repas pour caler"],["🚫","Sucres ajoutés 6j/7 — 1 jour de kiff autorisé"],["🌙","Stop de manger 2h avant de dormir"]].map(([ic,t])=>(
            <div key={t} style={{display:"flex",gap:9,padding:"8px 0",borderBottom:`1px solid ${C.border}`,alignItems:"flex-start"}}>
              <span style={{fontSize:"0.95rem",flexShrink:0,marginTop:1}}>{ic}</span>
              <span style={{fontSize:"0.77rem",color:"#b0a090",lineHeight:1.5}}>{t}</span>
            </div>
          ))}
        </Card>
        <Lbl>Substitutions maligne</Lbl>
        <div style={{display:"flex",flexDirection:"column",gap:7,marginTop:4}}>
          {TIPS.map(t=>(
            <div key={t.bad} style={{background:C.card,borderRadius:9,padding:"10px 12px",border:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:9}}>
              <span style={{fontSize:"1.1rem"}}>{t.icon}</span>
              <div style={{flex:1}}>
                <span style={{fontSize:"0.75rem",color:C.red,textDecoration:"line-through"}}>{t.bad}</span>
                <span style={{fontSize:"0.68rem",color:C.faint}}> → </span>
                <span style={{fontSize:"0.75rem",color:C.green,fontWeight:"bold"}}>{t.good}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── COACH IA ─────────────────────────────────────────────────────
function Coach({data,B,T,onClose}) {
  const [msg,setMsg]=useState("");
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    (async()=>{
      try {
        const logs=data.logs||{};
        // Agrège les 7 derniers jours avec macros
        const last7=Array.from({length:7},(_,i)=>{
          const d=new Date(); d.setDate(d.getDate()-i); return d.toISOString().split("T")[0];
        }).reverse();

        const dailySummary = last7.map(d=>{
          const entries=logs[d]||[];
          const cals=entries.reduce((s,e)=>s+(Number(e.calories)||0),0);
          const prot=entries.reduce((s,e)=>s+(Number(e.macros?.p)||0),0);
          const gluc=entries.reduce((s,e)=>s+(Number(e.macros?.g)||0),0);
          const lip=entries.reduce((s,e)=>s+(Number(e.macros?.l)||0),0);
          const foods=entries.flatMap(e=>(e.items||[]).map(i=>i.name)).join(", ");
          const mealTypes=[...new Set(entries.map(e=>e.mealType||""))].filter(Boolean);
          return `${d}: ${cals}kcal | P:${prot}g G:${gluc}g L:${lip}g | repas:[${mealTypes.join(",")}] | aliments:[${foods||"rien"}]`;
        }).join("\n");

        const weights=Object.entries(data.weightLog||{}).sort().slice(-7).map(([d,w])=>`${d}:${w}kg`).join(", ")||"aucune pesée";
        const waterToday=data.water?.[today()]||0;
        const waterMl=(waterToday*250);

        const prompt=`Tu es une diététicienne-coach experte, bienveillante mais directe, qui tutoie et parle naturellement en français. Tu analyses les vraies données nutritionnelles de cette personne et tu donnes un coaching personnalisé, précis et actionnable — pas du blabla générique.

PROFIL :
- ${data.sex==="female"?"Femme":"Homme"}, ${data.age} ans, ${data.height}cm
- Poids départ : ${data.startWeight}kg → Objectif : ${data.goalWeight}kg (à perdre : ${(data.startWeight-data.goalWeight).toFixed(1)}kg)
- Poids théorique actuel : ${data.theoW||"?"}kg
- Métabolisme de base : ${B} kcal/j | Cible perte douce : ${T} kcal/j
- Protéines idéales/jour : ${Math.round((data.weightLog?.[today()]||data.startWeight)*1.6)}g

DONNÉES DES 7 DERNIERS JOURS :
${dailySummary}

PESÉES RÉCENTES : ${weights}
EAU aujourd'hui : ${waterMl}ml (objectif : 2000ml)

ANALYSE ET COACHING (structure ta réponse ainsi, max 250 mots) :
1. **Ce qui va bien cette semaine** (1-2 points positifs sincères)
2. **Ce qui freine ta progression** (sois précise, cite les données réelles)
3. **Tes carences nutritionnelles détectées** (protéines ? fibres ? lipides sains ?)
4. **1 conseil concret pour aujourd'hui** (très actionnable, ex: "Ce soir mange X à la place de Y")
5. **1 idée de repas adapté à ton profil** pour demain

Utilise les emojis avec parcimonie. Sois comme une vraie coach, pas un chatbot.`;

        const txt = await callAI(prompt, 800);
        setMsg(txt);
      } catch(e) {
        setMsg("Impossible de contacter le coach. Vérifie ta connexion.");
      }
      setLoading(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  return (
    <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"Georgia,serif"}}>
      <div style={{background:C.card,borderBottom:`1px solid ${C.border}`,padding:"13px 16px",display:"flex",alignItems:"center",gap:12,position:"sticky",top:0,zIndex:10}}>
        <button onClick={onClose} style={{background:"transparent",border:"none",color:C.gold,fontSize:"1.2rem",cursor:"pointer",padding:0}}>←</button>
        <div><div style={{fontSize:"0.58rem",color:C.purple,textTransform:"uppercase",letterSpacing:"0.15em"}}>Diététicienne IA</div><div style={{fontSize:"1.05rem",fontWeight:"bold"}}>Ton coaching personnalisé</div></div>
      </div>
      <div style={{maxWidth:480,margin:"0 auto",padding:"16px 13px 60px"}}>
        <Card highlight accent={C.purple}>
          {loading?(
            <div style={{textAlign:"center",padding:"32px 0",color:C.muted}}>
              <div style={{fontSize:"1.6rem",marginBottom:12}}>🧠</div>
              <div style={{fontSize:"0.82rem",marginBottom:6}}>Ta diététicienne analyse tes données…</div>
              <div style={{fontSize:"0.7rem",color:C.faint}}>macros · pesées · hydratation · tendances</div>
            </div>
          ):(
            <div>
              <div style={{fontSize:"0.7rem",color:C.purple,marginBottom:12,display:"flex",alignItems:"center",gap:6}}>
                <span>🌿</span> Coaching du {fd(today())}
              </div>
              <div style={{fontSize:"0.86rem",lineHeight:1.8,color:"#d0c8be",whiteSpace:"pre-wrap"}}>{msg}</div>
            </div>
          )}
        </Card>
        {!loading&&<div style={{marginTop:10,fontSize:"0.68rem",color:C.faint,textAlign:"center"}}>
          Basé sur tes vraies données des 7 derniers jours · Reviens chaque jour pour un coaching actualisé
        </div>}
      </div>
    </div>
  );
}

// ─── GRAPHIQUE POIDS ──────────────────────────────────────────────
function WeightChart({data}) {
  const wl=data.weightLog||{};
  const entries=Object.entries(wl).sort().slice(-21);
  if(entries.length<1) return (
    <Card style={{marginBottom:10,textAlign:"center"}}>
      <div style={{fontSize:"0.72rem",color:C.muted,padding:"10px 0"}}>Enregistre ton poids chaque matin — la courbe de progression apparaîtra ici 📈</div>
    </Card>
  );
  const vals=entries.map(([,w])=>Number(w));
  const min=Math.min(...vals,data.goalWeight)-1;
  const max=Math.max(...vals,data.startWeight)+1;
  const W=320,H=100,pad={l:32,r:10,t:12,b:22};
  const iw=W-pad.l-pad.r,ih=H-pad.t-pad.b;
  const px=i=>pad.l+i*(iw/Math.max(entries.length-1,1));
  const py=v=>pad.t+ih-((v-min)/(max-min))*ih;
  const pts=entries.map(([,w],i)=>`${px(i)},${py(Number(w))}`).join(" ");
  const gY=py(data.goalWeight);
  const startY=py(data.startWeight);
  // Trend line
  const n=entries.length;
  const xs=entries.map((_,i)=>i), ys=entries.map(([,w])=>Number(w));
  const mx=xs.reduce((a,b)=>a+b,0)/n, my=ys.reduce((a,b)=>a+b,0)/n;
  const slope=xs.reduce((s,x,i)=>s+(x-mx)*(ys[i]-my),0)/xs.reduce((s,x)=>s+(x-mx)**2,0)||0;
  const inter=my-slope*mx;
  const trendPts=n>2?`${px(0)},${py(inter)} ${px(n-1)},${py(slope*(n-1)+inter)}`:"";
  const last=vals[vals.length-1];
  const lost=(data.startWeight-last).toFixed(1);
  return (
    <Card style={{marginBottom:10}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
        <Lbl>Courbe de poids · {entries.length} pesées</Lbl>
        <div style={{textAlign:"right"}}>
          <span style={{fontSize:"0.82rem",fontWeight:"bold",color:Number(lost)>0?C.green:C.red}}>{Number(lost)>0?`−${lost}kg perdu`:Number(lost)<0?`+${Math.abs(Number(lost))}kg`:""}</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",height:"auto"}}>
        {/* Zone objectif */}
        <rect x={pad.l} y={gY-1} width={iw} height={2} fill={C.green} opacity="0.15"/>
        <line x1={pad.l} y1={gY} x2={W-pad.r} y2={gY} stroke={C.green} strokeWidth="1" strokeDasharray="4,3" opacity="0.5"/>
        <text x={pad.l+2} y={gY-3} fill={C.green} fontSize="7" opacity="0.7">🎯 {data.goalWeight}kg</text>
        {/* Poids de départ */}
        <line x1={pad.l} y1={startY} x2={W-pad.r} y2={startY} stroke={C.muted} strokeWidth="1" strokeDasharray="2,4" opacity="0.3"/>
        {/* Trend */}
        {trendPts&&<polyline points={trendPts} fill="none" stroke={C.orange} strokeWidth="1.5" strokeDasharray="5,3" opacity="0.6"/>}
        {/* Courbe */}
        <polyline points={pts} fill="none" stroke={C.gold} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
        {/* Points */}
        {entries.map(([d,w],i)=>(
          <g key={d}>
            <circle cx={px(i)} cy={py(Number(w))} r={i===entries.length-1?4:2.5} fill={i===entries.length-1?C.gold:"#8a6a3a"} stroke={C.bg} strokeWidth="1"/>
            {i===entries.length-1&&<text x={px(i)} y={py(Number(w))-7} fill={C.gold} fontSize="8" textAnchor="middle" fontWeight="bold">{w}kg</text>}
          </g>
        ))}
        {/* Axes */}
        {[min,my.toFixed(1),max].map((v,i)=><text key={i} x={pad.l-3} y={py(Number(v))+3} fill={C.muted} fontSize="7" textAnchor="end">{Number(v).toFixed(0)}</text>)}
        <text x={pad.l} y={H-4} fill={C.muted} fontSize="7">{fdS(entries[0][0])}</text>
        <text x={W-pad.r} y={H-4} fill={C.muted} fontSize="7" textAnchor="end">{fdS(entries[entries.length-1][0])}</text>
      </svg>
      {slope<0&&<div style={{fontSize:"0.68rem",color:C.green,marginTop:4}}>📉 Tendance : −{Math.abs(slope*7).toFixed(2)}kg/semaine</div>}
      {slope>0&&<div style={{fontSize:"0.68rem",color:C.orange,marginTop:4}}>📈 Tendance : +{(slope*7).toFixed(2)}kg/semaine · le coach peut t'aider</div>}
    </Card>
  );
}

// ─── BILAN HEBDO ──────────────────────────────────────────────────
function Weekly({data,B,T,onClose}) {
  const logs=data.logs||{};
  const last7=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return d.toISOString().split("T")[0];}).reverse();
  const rows=last7.map(d=>{
    const entries=logs[d]||[];
    const c=entries.reduce((s,e)=>s+(Number(e.calories)||0),0);
    const p=entries.reduce((s,e)=>s+(Number(e.macros?.p)||0),0);
    const g=entries.reduce((s,e)=>s+(Number(e.macros?.g)||0),0);
    const l=entries.reduce((s,e)=>s+(Number(e.macros?.l)||0),0);
    const water=data.water?.[d]||0;
    return {d,c,p,g,l,water,ok:c>0&&c<=T};
  });
  const tracked=rows.filter(r=>r.c>0);
  const avgC=tracked.length>0?Math.round(tracked.reduce((s,r)=>s+r.c,0)/tracked.length):0;
  const avgP=tracked.length>0?Math.round(tracked.reduce((s,r)=>s+r.p,0)/tracked.length):0;
  const avgG=tracked.length>0?Math.round(tracked.reduce((s,r)=>s+r.g,0)/tracked.length):0;
  const avgL=tracked.length>0?Math.round(tracked.reduce((s,r)=>s+r.l,0)/tracked.length):0;
  const protTarget=Math.round((data.startWeight||70)*1.6);
  const okDays=rows.filter(r=>r.ok).length;
  return (
    <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"Georgia,serif"}}>
      <div style={{background:C.card,borderBottom:`1px solid ${C.border}`,padding:"13px 16px",display:"flex",alignItems:"center",gap:12,position:"sticky",top:0,zIndex:10}}>
        <button onClick={onClose} style={{background:"transparent",border:"none",color:C.gold,fontSize:"1.2rem",cursor:"pointer",padding:0}}>←</button>
        <div><div style={{fontSize:"0.58rem",color:C.blue,textTransform:"uppercase",letterSpacing:"0.15em"}}>Analyse</div><div style={{fontSize:"1.05rem",fontWeight:"bold"}}>Bilan de la semaine</div></div>
      </div>
      <div style={{maxWidth:480,margin:"0 auto",padding:"14px 13px 60px"}}>
        {/* KPIs */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10}}>
          <Card><Lbl>Moy. calories</Lbl><div style={{fontSize:"1.1rem",fontWeight:"bold",color:avgC&&avgC<=T?C.green:avgC>0?C.red:C.muted}}>{avgC||"—"} {avgC>0?"kcal":""}</div></Card>
          <Card><Lbl>Jours dans la cible</Lbl><div style={{fontSize:"1.1rem",fontWeight:"bold",color:okDays>=5?C.green:okDays>=3?C.gold:C.red}}>{okDays}/7 jours</div></Card>
        </div>
        {/* Macros moyennes */}
        {tracked.length>0&&<Card style={{marginBottom:10}}>
          <Lbl>Macros moyennes sur la semaine</Lbl>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginTop:4}}>
            {[[C.green,"🥩","Protéines",`${avgP}g`,`objectif ${protTarget}g`,avgP>=protTarget*0.8],
              [C.blue,"🌾","Glucides",`${avgG}g`,"40% des cal.",null],
              [C.gold,"🫒","Lipides",`${avgL}g`,"30% des cal.",null]
            ].map(([co,ic,n,v,sub,good])=>(
              <div key={n} style={{background:C.bg,borderRadius:8,padding:"9px 8px",textAlign:"center",border:`1px solid ${good===false?C.red+"44":C.border}`}}>
                <div style={{fontSize:"1rem"}}>{ic}</div>
                <div style={{fontSize:"0.55rem",color:C.muted,margin:"3px 0"}}>{n}</div>
                <div style={{fontSize:"0.88rem",fontWeight:"bold",color:good===false?C.red:co}}>{v}</div>
                <div style={{fontSize:"0.55rem",color:good===false?C.red:C.faint,marginTop:2}}>{sub}</div>
              </div>
            ))}
          </div>
          {avgP<protTarget*0.8&&<div style={{marginTop:8,fontSize:"0.72rem",color:C.orange,background:"#1e1200",borderRadius:7,padding:"6px 10px"}}>⚠️ Protéines insuffisantes — risque de perdre du muscle. Ajoute œufs, poulet, skyr à chaque repas.</div>}
        </Card>}
        {/* Jour par jour */}
        <Card style={{marginBottom:10}}>
          <Lbl>Jour par jour</Lbl>
          {rows.map(r=>(
            <div key={r.d} style={{display:"flex",alignItems:"center",gap:7,padding:"6px 0",borderBottom:`1px solid ${C.border}`}}>
              <div style={{width:52,fontSize:"0.68rem",color:C.muted,flexShrink:0}}>{fdS(r.d)}</div>
              <div style={{flex:1,height:5,background:C.bg,borderRadius:3,overflow:"hidden"}}>
                {r.c>0&&<div style={{height:"100%",borderRadius:3,width:`${Math.min(100,(r.c/(T*1.4))*100)}%`,background:r.c<=T?C.green:C.red,transition:"width 0.5s"}}/>}
              </div>
              <div style={{width:62,fontSize:"0.7rem",color:r.c===0?C.faint:r.c<=T?C.green:C.red,textAlign:"right",flexShrink:0}}>{r.c===0?"—":`${r.c} kcal`}</div>
              <div style={{width:20,fontSize:"0.75rem",textAlign:"center"}}>{r.water>=8?"💧":r.water>=5?"🫗":""}</div>
            </div>
          ))}
        </Card>
        {tracked.length===0&&<div style={{textAlign:"center",padding:"20px",color:C.faint,fontSize:"0.8rem"}}>Commence à logger tes repas pour voir ton bilan 🌿</div>}
      </div>
    </div>
  );
}

// ─── APP PRINCIPALE ───────────────────────────────────────────────
export default function App() {
  const [screen,setScreen]=useState("loading");
  const [data,setData]=useState(null);
  const [selDate,setSelDate]=useState(today());
  const [analyzing,setAnalyzing]=useState(false);
  const [quickInput,setQuickInput]=useState("");
  const [manualCals,setManualCals]=useState("");
  const [labelFood,setLabelFood]=useState(""); const [labelK,setLabelK]=useState(""); const [labelG,setLabelG]=useState("");
  const [toast,setToast]=useState(null);
  const [mealType,setMealType]=useState("déjeuner");
  const [newWeight,setNewWeight]=useState(""); const [weightDate,setWeightDate]=useState(today());
  const [addMode,setAddMode]=useState("text");
  const photoRef=useRef(); const galleryRef=useRef();

  useEffect(()=>{
    try { const raw=localStorage.getItem(SK); if(raw){setData(JSON.parse(raw));setScreen("dashboard");}else setScreen("setup"); }
    catch { setScreen("setup"); }
  },[]);

  function save(nd){ setData(nd); try{localStorage.setItem(SK,JSON.stringify(nd));}catch(e){} }
  function toast_(msg,type="ok"){ setToast({msg,type}); setTimeout(()=>setToast(null),3200); }

  function onSetup(p) {
    save({...p,logs:data?.logs||{},water:data?.water||{},weightLog:data?.weightLog||{},startDate:p.startDate||data?.startDate||today()});
    setScreen("dashboard");
  }

  // ── Stats ──────────────────────────────────────────────────────
  function getStats() {
    if(!data) return null;
    const B=bmrCalc(data.startWeight,data.height,data.age,data.sex);
    const T=targetCalc(B);
    const logs=data.logs||{};
    const days=Object.keys(logs).filter(d=>(logs[d]||[]).length>0);
    const hasLogs=days.length>0;
    const avgCals=hasLogs?days.reduce((s,d)=>s+calsFor(d),0)/days.length:T;
    const deficit=B-avgCals;
    const kgPerDay=deficit>0?deficit/7700:0;
    const kgToLose=data.startWeight-data.goalWeight;
    const daysNeeded=kgToLose>0&&kgPerDay>0?Math.ceil(kgToLose/kgPerDay):null;
    const goalDate=daysNeeded?new Date(new Date(data.startDate+"T12:00:00").getTime()+daysNeeded*86400000).toISOString().split("T")[0]:null;
    const daysSince=Math.max(0,daysBetween(data.startDate,today()));
    const theoW=Math.max(data.goalWeight,data.startWeight-kgPerDay*daysSince).toFixed(1);
    const waterToday=data.water?.[today()]||0;
    let score=5;
    const todayCals=calsFor(today());
    if(todayCals>0&&todayCals<=T) score+=2; else if(todayCals>0&&todayCals<=B) score+=1; else if(todayCals>B) score-=1;
    if(waterToday>=8) score+=2; else if(waterToday>=5) score+=1;
    const todayLog=logs[today()]||[];
    if([...new Set(todayLog.map(e=>e.mealType||""))].filter(Boolean).length>=2) score+=1;
    return {B,T,avgCals:Math.round(avgCals),daysTracked:days.length,theoW,goalDate,hasLogs,score:Math.max(0,Math.min(10,score))};
  }

  function calsFor(d){ return (data?.logs?.[d]||[]).reduce((s,e)=>s+(Number(e.calories)||0),0); }
  function macrosFor(d){ return (data?.logs?.[d]||[]).reduce((acc,e)=>({p:acc.p+(Number(e.macros?.p)||0),g:acc.g+(Number(e.macros?.g)||0),l:acc.l+(Number(e.macros?.l)||0)}),{p:0,g:0,l:0}); }

  const MACRO_PROMPT = (context) => `Tu es nutritionniste expert. ${context}
Réponds UNIQUEMENT en JSON valide sans backticks :
{"items":[{"name":"nom en français","quantity":"Xg ou X portion","calories":0}],"total_calories":0,"macros":{"p":0,"g":0,"l":0},"confidence":"haute","note":"conseil nutritionnel court"}
Macros = protéines(p), glucides(g), lipides(l) en grammes. Sois précis.`;

  // ── Analyse texte libre ────────────────────────────────────────
  async function parseText() {
    if(!quickInput.trim()) return;
    setAnalyzing(true);
    try {
      const txt=await callAI(MACRO_PROMPT(`L'utilisateur a mangé : "${quickInput}". Identifie et calcule.`),800);
      const p=parseJSON(txt);
      addEntry({type:"text",items:p.items||[],calories:Number(p.total_calories)||0,macros:p.macros||{p:0,g:0,l:0},confidence:p.confidence||"moyenne",note:p.note||""});
      setQuickInput("");
    } catch { toast_("Erreur analyse. Réessaie.","error"); }
    setAnalyzing(false);
  }

  // ── Analyse photo ──────────────────────────────────────────────
  async function analyzePhoto(file) {
    if(!file) return;
    setAnalyzing(true);
    try {
      const b64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(",")[1]);r.onerror=()=>rej();r.readAsDataURL(file);});
      const txt=await callAIVision(b64,file.type||"image/jpeg",
        MACRO_PROMPT("Analyse cette photo de repas. Identifie chaque aliment visible, estime les portions."),1000);
      const p=parseJSON(txt);
      addEntry({type:"photo",items:p.items||[],calories:Number(p.total_calories)||0,macros:p.macros||{p:0,g:0,l:0},confidence:p.confidence||"moyenne",note:p.note||"",preview:URL.createObjectURL(file)});
    } catch { toast_("Erreur analyse photo.","error"); }
    setAnalyzing(false);
  }

  // ── Label ──────────────────────────────────────────────────────
  function addLabelEntry() {
    if(!labelFood||!labelK||!labelG) return;
    const c=Math.round(Number(labelK)*Number(labelG)/100);
    // Estimation macros approximative selon kcal (rough split)
    addEntry({type:"label",items:[{name:labelFood,quantity:`${labelG}g`,calories:c}],calories:c,macros:{p:0,g:0,l:0},confidence:"haute",note:`${labelK} kcal/100g × ${labelG}g`});
    setLabelFood(""); setLabelK(""); setLabelG("");
  }

  // ── Direct ─────────────────────────────────────────────────────
  function addDirectCals() {
    const c=parseInt(manualCals);
    if(!c||c<=0) return;
    addEntry({type:"direct",items:[{name:"Ajout direct",quantity:"—",calories:c}],calories:c,macros:{p:0,g:0,l:0},confidence:"manuelle",note:""});
    setManualCals("");
  }

  function addEntry(entry) {
    const nd={...data,logs:{...(data.logs||{})}};
    if(!nd.logs[selDate]) nd.logs[selDate]=[];
    nd.logs[selDate]=[...nd.logs[selDate],{id:Date.now(),time:new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}),mealType,...entry}];
    save(nd);
    toast_(`+${entry.calories} kcal · ${mealType} ✓`);
  }

  function delEntry(id) {
    const nd={...data,logs:{...(data.logs||{})}};
    nd.logs[selDate]=(nd.logs[selDate]||[]).filter(e=>e.id!==id);
    save(nd); toast_("Repas supprimé");
  }

  function addWaterML(ml) {
    const nd={...data,water:{...(data.water||{})}};
    const verres=Math.round(ml/250);
    nd.water[today()]=Math.max(0,(nd.water[today()]||0)+verres);
    save(nd);
  }

  function addWeight() {
    const w=parseFloat(newWeight);
    if(!w||w<20||w>300) return;
    const nd={...data,weightLog:{...(data.weightLog||{})}};
    nd.weightLog[weightDate]=w;
    save(nd); setNewWeight("");
    toast_(`Poids enregistré : ${w}kg (${weightDate===today()?"aujourd'hui":fd(weightDate)}) ✓`);
  }

  // ── Render ─────────────────────────────────────────────────────
  if(screen==="loading") return <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:C.bg,color:C.gold,fontFamily:"Georgia,serif"}}>Chargement…</div>;
  if(screen==="setup") return <Setup onSave={onSetup} existing={data}/>;

  const st=getStats();
  const B=st?.B||0; const T=st?.T||0;
  const todayCals=calsFor(selDate);
  const todayMacros=macrosFor(selDate);
  const deficit=B-todayCals;
  const overTarget=todayCals>T;
  const overBMR=todayCals>B;
  const isToday=selDate===today();
  const log=data?.logs?.[selDate]||[];
  const waterToday=data?.water?.[today()]||0;
  const waterMl=waterToday*250;
  const scoreColor=st?.score>=8?C.green:st?.score>=5?C.gold:C.red;
  const protTarget=Math.round((data.startWeight||70)*1.6);

  if(screen==="tips") return <Tips B={B} onClose={()=>setScreen("dashboard")}/>;
  if(screen==="coach") return <Coach data={{...data,theoW:st?.theoW}} B={B} T={T} onClose={()=>setScreen("dashboard")}/>;
  if(screen==="weekly") return <Weekly data={data} B={B} T={T} onClose={()=>setScreen("dashboard")}/>;

  return (
    <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"Georgia,serif"}}>

      {toast&&<div style={{position:"fixed",top:12,left:12,right:12,zIndex:9999,textAlign:"center",background:toast.type==="error"?"#7f1d1d":"#143818",color:toast.type==="error"?"#fca5a5":"#86efac",padding:"10px 14px",borderRadius:10,fontSize:"0.82rem",boxShadow:"0 4px 20px rgba(0,0,0,0.7)"}}>{toast.msg}</div>}

      {/* Header */}
      <div style={{background:C.card,borderBottom:`1px solid ${C.border}`,padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:100}}>
        <div>
          <div style={{fontSize:"0.55rem",letterSpacing:"0.2em",color:C.gold,textTransform:"uppercase"}}>Mon programme</div>
          <div style={{fontSize:"1.1rem",fontWeight:"bold"}}>Équilibre 🌿{data.name?` · ${data.name}`:""}</div>
        </div>
        <div style={{display:"flex",gap:5}}>
          <button onClick={()=>setScreen("coach")} style={{background:"#120e1e",border:`1px solid ${C.purple}44`,color:C.purple,borderRadius:7,padding:"6px 8px",cursor:"pointer",fontSize:"0.64rem"}}>🧠 Coach</button>
          <button onClick={()=>setScreen("weekly")} style={{background:"#0e0e1e",border:`1px solid ${C.blue}44`,color:C.blue,borderRadius:7,padding:"6px 8px",cursor:"pointer",fontSize:"0.64rem"}}>📊 Semaine</button>
          <button onClick={()=>setScreen("tips")} style={{background:"#1a1408",border:`1px solid ${C.gold}44`,color:C.gold,borderRadius:7,padding:"6px 8px",cursor:"pointer",fontSize:"0.64rem"}}>💡 Tips</button>
          <button onClick={()=>setScreen("setup")} style={{background:"transparent",border:`1px solid ${C.border2}`,color:C.muted,borderRadius:7,padding:"6px 8px",cursor:"pointer",fontSize:"0.64rem"}}>⚙</button>
        </div>
      </div>

      <div style={{maxWidth:480,margin:"0 auto",padding:"0 0 80px"}}>

        {/* Stats 4 cases */}
        <div style={{padding:"10px 11px 0",display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          <Card><Lbl>Poids départ</Lbl><div style={{fontSize:"1.1rem",fontWeight:"bold",color:C.muted}}>{data.startWeight} kg</div></Card>
          <Card highlight><Lbl>Poids théorique actuel</Lbl><div style={{fontSize:"1.1rem",fontWeight:"bold",color:C.gold}}>{st?.theoW} kg</div></Card>
          <Card><Lbl>Poids visé</Lbl><div style={{fontSize:"1.1rem",fontWeight:"bold",color:C.green}}>{data.goalWeight} kg</div></Card>
          <Card>
            <Lbl>Objectif atteint le</Lbl>
            <div style={{fontSize:"0.78rem",fontWeight:"bold",color:C.blue,lineHeight:1.2}}>{st?.goalDate?fd(st.goalDate):"—"}</div>
            {st?.goalDate&&<div style={{fontSize:"0.54rem",color:st?.hasLogs?"#4a7a4a":C.faint,marginTop:3}}>{st?.hasLogs?"● moyenne réelle":"● estimation cible"}</div>}
          </Card>
        </div>

        {/* Score + hydratation */}
        <div style={{padding:"8px 11px 0",display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          <Card>
            <Lbl>Score du jour</Lbl>
            <div style={{display:"flex",alignItems:"baseline",gap:4}}>
              <span style={{fontSize:"1.8rem",fontWeight:"bold",color:scoreColor}}>{st?.score}</span>
              <span style={{color:C.faint,fontSize:"0.8rem"}}>/10</span>
            </div>
            <div style={{fontSize:"0.6rem",color:C.muted,marginTop:2}}>{st?.score>=8?"🏆 Excellent !":st?.score>=6?"✅ Bien !":st?.score>=4?"📈 Continue !":"💪 On y va !"}</div>
          </Card>
          <Card>
            <Lbl>Hydratation — {waterMl}ml / 2000ml</Lbl>
            <div style={{display:"flex",gap:3,flexWrap:"wrap",marginBottom:6}}>
              {Array.from({length:8},(_,i)=>(
                <div key={i} style={{width:13,height:13,borderRadius:"50%",background:i<waterToday?"#4a9fd4":C.faint,border:`1px solid ${i<waterToday?"#7ab8d4":C.border}`}}/>
              ))}
            </div>
            {/* Boutons par 250ml */}
            <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
              {[250,500].map(ml=>(
                <button key={ml} onClick={()=>addWaterML(ml)} style={{background:"#0e1a22",border:`1px solid ${C.blue}44`,color:C.blue,borderRadius:6,padding:"4px 8px",cursor:"pointer",fontSize:"0.64rem",fontFamily:"Georgia,serif"}}>+{ml}ml</button>
              ))}
              {waterToday>0&&<button onClick={()=>{const nd={...data,water:{...(data.water||{})}};nd.water[today()]=Math.max(0,(nd.water[today()]||0)-1);save(nd);}} style={{background:C.bg,border:`1px solid ${C.border}`,color:C.muted,borderRadius:6,padding:"4px 6px",cursor:"pointer",fontSize:"0.6rem"}}>-</button>}
            </div>
          </Card>
        </div>

        {/* Alerte */}
        {overTarget&&isToday&&(
          <div style={{margin:"8px 11px 0",background:overBMR?"#1e0808":"#1a1200",borderRadius:10,padding:"10px 13px",border:`1px solid ${overBMR?C.red:C.orange}44`}}>
            <div style={{fontSize:"0.77rem",color:overBMR?C.red:C.orange,fontWeight:"bold",marginBottom:3}}>{overBMR?"🚨 Métabolisme dépassé !":"⚠️ Cible perte de poids dépassée"}</div>
            <div style={{fontSize:"0.71rem",color:C.muted,lineHeight:1.5}}>{overBMR?`+${todayCals-B} kcal de trop. Ce soir : soupe de légumes ou rien de solide.`:`Il reste ${T-todayCals>0?T-todayCals:0} kcal. Privilégie protéines + légumes ce soir.`}</div>
          </div>
        )}
        {!overTarget&&isToday&&todayCals>0&&(
          <div style={{margin:"8px 11px 0",background:"#0e1a0e",borderRadius:10,padding:"8px 13px",border:`1px solid ${C.green}22`}}>
            <div style={{fontSize:"0.71rem",color:C.green,lineHeight:1.5}}>✅ Dans la cible — <b>{T-todayCals} kcal</b> restantes.{T-todayCals<300?" Reste vigilante !":" Tu gères 🌿"}</div>
          </div>
        )}

        {/* Bilan calories + macros */}
        <div style={{margin:"8px 11px 0",background:C.card,borderRadius:12,padding:"12px 13px",border:`1px solid ${C.border}`}}>
          <div style={{fontSize:"0.58rem",color:C.muted,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:9}}>Bilan {isToday?"du jour":fd(selDate)}</div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <div>
              <span style={{fontSize:"1.9rem",fontWeight:"bold",color:overBMR?C.red:overTarget?C.orange:C.text}}>{todayCals}</span>
              <span style={{fontSize:"0.7rem",color:C.muted,marginLeft:5}}>kcal</span>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontSize:"1.2rem",fontWeight:"bold",color:deficit>=0?C.green:C.red}}>{deficit>=0?"−":"+"}{Math.abs(deficit)}</div>
              <div style={{fontSize:"0.62rem",color:C.muted}}>{deficit>=0?"déficit 🔥":"excédent ⚠️"}</div>
            </div>
          </div>
          {/* Barre */}
          <div style={{position:"relative",height:9,background:C.bg,borderRadius:5,overflow:"hidden",border:`1px solid ${C.border}`,marginBottom:4}}>
            <div style={{height:"100%",borderRadius:5,width:`${Math.min(100,B>0?(todayCals/B)*100:0)}%`,background:overBMR?C.red:overTarget?C.orange:C.green,transition:"width 0.5s"}}/>
            <div style={{position:"absolute",top:0,bottom:0,left:`${Math.min(99,(T/B)*100)}%`,width:2,background:C.green,opacity:0.8}}/>
          </div>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:"0.58rem",color:C.faint,marginBottom:8}}>
            <span>0</span><span style={{color:C.green}}>🎯 Cible : {T}</span><span>Max : {B}</span>
          </div>
          {/* Macros du jour */}
          {(todayMacros.p>0||todayMacros.g>0||todayMacros.l>0)&&(
            <div>
              <div style={{fontSize:"0.58rem",color:C.muted,marginBottom:5}}>MACROS DU JOUR</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6}}>
                {[[C.green,"🥩","Protéines",todayMacros.p,`${protTarget}g`,todayMacros.p<protTarget*0.7],
                  [C.blue,"🌾","Glucides",todayMacros.g,null,false],
                  [C.gold,"🫒","Lipides",todayMacros.l,null,false]
                ].map(([co,ic,n,v,tgt,warn])=>(
                  <div key={n} style={{background:C.bg,borderRadius:7,padding:"7px",textAlign:"center",border:`1px solid ${warn?C.red+"44":C.border}`}}>
                    <div style={{fontSize:"0.85rem"}}>{ic}</div>
                    <div style={{fontSize:"0.55rem",color:C.muted,margin:"2px 0"}}>{n}</div>
                    <div style={{fontSize:"0.85rem",fontWeight:"bold",color:warn?C.red:co}}>{v}g</div>
                    {tgt&&<div style={{fontSize:"0.52rem",color:warn?C.red:C.faint}}>/{tgt}</div>}
                  </div>
                ))}
              </div>
              {todayMacros.p<protTarget*0.7&&isToday&&<div style={{marginTop:6,fontSize:"0.68rem",color:C.orange}}>💪 Protéines faibles — ajoute œufs, poulet ou légumineuses</div>}
            </div>
          )}
        </div>

        {/* Métabolisme */}
        <div style={{margin:"8px 11px 0",background:C.card,borderRadius:12,padding:"11px 13px",border:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div><Lbl>Métabolisme base · sédentaire</Lbl><span style={{fontSize:"1.3rem",fontWeight:"bold",color:C.gold}}>{B}</span><span style={{fontSize:"0.7rem",color:C.muted,marginLeft:4}}>kcal/j</span></div>
          <div style={{textAlign:"right"}}><Lbl>Moy. réelle ({st?.daysTracked}j)</Lbl><span style={{fontSize:"1rem",color:C.text}}>{st?.avgCals} kcal</span></div>
        </div>

        {/* Pesée */}
        <div style={{margin:"8px 11px 0",background:C.card,borderRadius:12,padding:"11px 13px",border:`1px solid ${C.border}`}}>
          <Lbl>Enregistrer mon poids</Lbl>
          <div style={{display:"flex",gap:7,alignItems:"flex-end",marginBottom:8}}>
            <div style={{flex:1}}>
              <div style={{fontSize:"0.56rem",color:C.faint,marginBottom:3}}>Date</div>
              <input type="date" value={weightDate} max={today()} onChange={e=>setWeightDate(e.target.value)} style={{...inp,color:weightDate===today()?C.text:C.gold,fontWeight:weightDate===today()?"normal":"bold"}}/>
            </div>
            <div style={{width:88}}>
              <div style={{fontSize:"0.56rem",color:C.faint,marginBottom:3}}>Poids</div>
              <div style={{position:"relative"}}>
                <input type="number" value={newWeight} onChange={e=>setNewWeight(e.target.value)} placeholder={String(data.startWeight)} step="0.1" style={{...inp,paddingRight:26}}/>
                <span style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",color:C.muted,fontSize:"0.7rem"}}>kg</span>
              </div>
            </div>
            <div><Btn onClick={addWeight} disabled={!newWeight} color="gold" small>✓</Btn></div>
          </div>
          {Object.keys(data.weightLog||{}).length>0&&(
            <div style={{borderTop:`1px solid ${C.border}`,paddingTop:8}}>
              <div style={{fontSize:"0.56rem",color:C.faint,marginBottom:5}}>Dernières pesées</div>
              {Object.entries(data.weightLog||{}).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,5).map(([d,w])=>(
                <div key={d} style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:"0.74rem",padding:"3px 0"}}>
                  <span style={{color:C.muted}}>{d===today()?"Aujourd'hui":fdS(d)}</span>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <span style={{color:C.gold,fontWeight:"bold"}}>{w} kg</span>
                    <span style={{fontSize:"0.66rem",color:Number(w)<data.startWeight?C.green:C.red}}>{Number(w)<data.startWeight?`−${(data.startWeight-Number(w)).toFixed(1)}kg`:Number(w)>data.startWeight?`+${(Number(w)-data.startWeight).toFixed(1)}kg`:"="}</span>
                    <button onClick={()=>{const nd={...data,weightLog:{...(data.weightLog||{})}};delete nd.weightLog[d];save(nd);}} style={{background:"transparent",border:"none",color:C.faint,cursor:"pointer",fontSize:"0.7rem",padding:"0 2px"}}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Courbe */}
        <div style={{margin:"8px 11px 0"}}><WeightChart data={data}/></div>

        {/* Sélecteur date */}
        <div style={{margin:"8px 11px 0",background:C.card,borderRadius:12,padding:"11px 13px",border:`1px solid ${isToday?C.border:C.gold+"44"}`}}>
          <Lbl>Repas enregistré pour le</Lbl>
          <div style={{display:"flex",gap:7,alignItems:"center",marginBottom:isToday?0:7}}>
            <input type="date" value={selDate} max={today()} onChange={e=>setSelDate(e.target.value)} style={{...inp,flex:1,color:isToday?C.text:C.gold,fontWeight:isToday?"normal":"bold"}}/>
            {!isToday&&<Btn onClick={()=>setSelDate(today())} small>← Auj.</Btn>}
          </div>
          {!isToday&&<div style={{fontSize:"0.7rem",color:C.orange,background:"#1e1200",borderRadius:7,padding:"5px 9px",border:`1px solid ${C.orange}33`}}>⚠️ Rattrapage — ajout sur le {fd(selDate)}</div>}
        </div>

        {/* Type repas */}
        <div style={{margin:"8px 11px 0",display:"flex",gap:5}}>
          {[["petit-déjeuner","🌅","matin"],["déjeuner","☀️","midi"],["dîner","🌙","soir"],["snack","🍎","snack"]].map(([m,ic,l])=>(
            <button key={m} onClick={()=>setMealType(m)} style={{flex:1,padding:"7px 3px",borderRadius:8,fontSize:"0.6rem",cursor:"pointer",border:`1px solid ${mealType===m?C.gold:C.border}`,background:mealType===m?"#1e1508":C.card,color:mealType===m?C.gold:C.muted,fontFamily:"Georgia,serif"}}>{ic} {l}</button>
          ))}
        </div>

        {/* Ajouter repas */}
        <div style={{margin:"8px 11px 0",background:C.card,borderRadius:12,padding:"12px 13px",border:`1px solid ${C.border}`}}>
          <Lbl>Ajouter un repas</Lbl>
          {/* Onglets */}
          <div style={{display:"flex",gap:5,marginBottom:11}}>
            {[["text","✏️ Texte"],["label","🏷️ Étiquette"],["direct","🔢 Direct"],["photo","📸 Photo"]].map(([m,l])=>(
              <button key={m} onClick={()=>setAddMode(m)} style={{flex:1,padding:"6px 3px",borderRadius:7,fontSize:"0.58rem",cursor:"pointer",border:`1px solid ${addMode===m?C.gold:C.border}`,background:addMode===m?"#1e1508":C.bg,color:addMode===m?C.gold:C.muted,fontFamily:"Georgia,serif"}}>{l}</button>
            ))}
          </div>

          {addMode==="text"&&(
            <div>
              <Lbl>Ce que tu as mangé — je calcule calories + macros</Lbl>
              <div style={{display:"flex",gap:7}}>
                <input value={quickInput} onChange={e=>setQuickInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!analyzing)parseText();}} placeholder="ex : poulet grillé 200g, riz complet 80g, brocolis…" style={{...inp,flex:1}} disabled={analyzing}/>
                <Btn onClick={parseText} disabled={analyzing||!quickInput.trim()} color="gold">{analyzing?"⏳":"OK"}</Btn>
              </div>
              <div style={{fontSize:"0.64rem",color:C.faint,marginTop:5}}>Je retourne les calories ET les macros (protéines / glucides / lipides)</div>
            </div>
          )}

          {addMode==="label"&&(
            <div>
              <Lbl>Kcal/100g × grammes = calories exactes</Lbl>
              <div style={{display:"flex",gap:6,marginBottom:6}}>
                <div style={{flex:2}}><div style={{fontSize:"0.56rem",color:C.faint,marginBottom:3}}>Aliment</div><input value={labelFood} onChange={e=>setLabelFood(e.target.value)} placeholder="yaourt grec" style={inp}/></div>
                <div style={{width:70}}><div style={{fontSize:"0.56rem",color:C.faint,marginBottom:3}}>kcal/100g</div><input type="number" value={labelK} onChange={e=>setLabelK(e.target.value)} placeholder="97" style={inp} min="0"/></div>
                <div style={{width:65}}><div style={{fontSize:"0.56rem",color:C.faint,marginBottom:3}}>grammes</div><input type="number" value={labelG} onChange={e=>setLabelG(e.target.value)} placeholder="150" style={inp} min="0"/></div>
              </div>
              {labelFood&&labelK&&labelG&&<div style={{fontSize:"0.74rem",color:C.green,marginBottom:7,textAlign:"right"}}>= <b>{Math.round(Number(labelK)*Number(labelG)/100)} kcal</b> pour {labelG}g</div>}
              <Btn onClick={addLabelEntry} disabled={!labelFood||!labelK||!labelG} color="gold" full>Ajouter</Btn>
            </div>
          )}

          {addMode==="direct"&&(
            <div>
              <Lbl>Je connais le nombre de calories</Lbl>
              <div style={{display:"flex",gap:7}}>
                <input type="number" value={manualCals} onChange={e=>setManualCals(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")addDirectCals();}} placeholder="ex : 350 kcal" style={{...inp,flex:1}} min="0"/>
                <Btn onClick={addDirectCals} disabled={!manualCals} color="gold">Ajouter</Btn>
              </div>
            </div>
          )}

          {addMode==="photo"&&(
            <div>
              <Lbl>Photo du repas — analyse IA calories + macros</Lbl>
              <div style={{display:"flex",gap:7}}>
                <button onClick={()=>photoRef.current?.click()} disabled={analyzing} style={{flex:1,padding:"12px 8px",borderRadius:9,cursor:analyzing?"not-allowed":"pointer",background:analyzing?C.bg:"#1e1508",border:`2px dashed ${analyzing?C.border:C.gold+"55"}`,color:analyzing?C.faint:C.gold,fontSize:"0.8rem",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>📷 Appareil</button>
                <button onClick={()=>galleryRef.current?.click()} disabled={analyzing} style={{flex:1,padding:"12px 8px",borderRadius:9,cursor:analyzing?"not-allowed":"pointer",background:analyzing?C.bg:"#0e1a1e",border:`2px dashed ${analyzing?C.border:C.blue+"55"}`,color:analyzing?C.faint:C.blue,fontSize:"0.8rem",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>🖼 Galerie</button>
              </div>
              {analyzing&&<div style={{marginTop:8,textAlign:"center",fontSize:"0.74rem",color:C.muted}}>⏳ Analyse IA calories + macros…</div>}
            </div>
          )}

          <input ref={photoRef} type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={e=>{if(e.target.files[0])analyzePhoto(e.target.files[0]);e.target.value="";}}/>
          <input ref={galleryRef} type="file" accept="image/*" style={{display:"none"}} onChange={e=>{if(e.target.files[0])analyzePhoto(e.target.files[0]);e.target.value="";}}/>
        </div>

        {/* Journal */}
        <div style={{margin:"8px 11px 0"}}>
          <Lbl>{isToday?"Journal d'aujourd'hui":fd(selDate)} · {log.length} repas · {todayCals} kcal</Lbl>
          {log.length===0?(
            <div style={{textAlign:"center",padding:"22px",color:C.faint,fontSize:"0.78rem"}}>Aucun repas enregistré</div>
          ):log.map(entry=>(
            <div key={entry.id} style={{background:C.card,borderRadius:10,padding:"10px 12px",marginBottom:7,border:`1px solid ${C.border}`,position:"relative"}}>
              <button onClick={()=>delEntry(entry.id)} style={{position:"absolute",top:7,right:7,background:"transparent",border:"none",color:C.faint,cursor:"pointer",fontSize:"0.78rem",padding:"2px 5px"}}>✕</button>
              <div style={{display:"flex",gap:9,paddingRight:22}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:5,flexWrap:"wrap"}}>
                    <span style={{fontSize:"0.64rem",color:C.muted}}>{entry.time}</span>
                    <span style={{fontSize:"0.58rem",padding:"2px 6px",borderRadius:20,background:entry.mealType==="dîner"?"#0e0e1e":entry.mealType==="déjeuner"?"#0e1a0e":entry.mealType==="petit-déjeuner"?"#1e1508":"#1a0e1a",color:entry.mealType==="dîner"?C.blue:entry.mealType==="déjeuner"?C.green:entry.mealType==="petit-déjeuner"?C.gold:"#c0a0e0"}}>
                      {entry.mealType==="petit-déjeuner"?"🌅":entry.mealType==="déjeuner"?"☀️":entry.mealType==="dîner"?"🌙":"🍎"} {entry.mealType}
                    </span>
                    <span style={{fontSize:"0.58rem",padding:"2px 6px",borderRadius:20,background:entry.type==="photo"?"#2a1a0a":entry.type==="text"?"#0a1e26":entry.type==="label"?"#0a1a0e":"#1a0a28",color:entry.type==="photo"?C.gold:entry.type==="text"?"#80c0d0":entry.type==="label"?C.green:"#c0b0f0"}}>
                      {entry.type==="photo"?"📸":entry.type==="text"?"✏️":entry.type==="label"?"🏷️":"🔢"} {entry.type}
                    </span>
                    {entry.confidence!=="manuelle"&&<span style={{fontSize:"0.56rem",color:entry.confidence==="haute"?C.green:entry.confidence==="moyenne"?C.gold:C.red}}>● {entry.confidence}</span>}
                  </div>
                  {(entry.items||[]).map((it,i)=>(
                    <div key={i} style={{fontSize:"0.76rem",color:"#9a8a78",marginBottom:2}}>• {it.name} <span style={{color:"#b8a890"}}>({it.quantity})</span> — {it.calories} kcal</div>
                  ))}
                  <MacroBadge p={entry.macros?.p} g={entry.macros?.g} l={entry.macros?.l}/>
                  {entry.note&&<div style={{fontSize:"0.65rem",color:C.faint,marginTop:4,fontStyle:"italic"}}>{entry.note}</div>}
                </div>
                <div style={{textAlign:"right",minWidth:50}}>
                  {entry.preview&&<img src={entry.preview} alt="" style={{width:42,height:42,objectFit:"cover",borderRadius:6,marginBottom:4,display:"block"}}/>}
                  <div style={{fontSize:"1rem",fontWeight:"bold",color:C.gold}}>{entry.calories}</div>
                  <div style={{fontSize:"0.58rem",color:C.muted}}>kcal</div>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
