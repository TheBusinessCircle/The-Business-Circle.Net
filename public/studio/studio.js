"use strict";
const $ = selector => document.querySelector(selector);
const form = $("#editor"), host = $("#card"), rows = $("#links");
const themes = [["Forest","#103d32","#c9f797"],["Midnight","#141d42","#abcfff"],["Plum","#47223d","#ffb9cb"],["Cobalt","#183dad","#e7edff"],["Ink","#171717","#ffe788"]];
let revision=0;
let layout=0, theme = 0, portrait='', photoVersion=0, example=null;
const styles = `
article.editorial{text-align:left;padding-top:28px}article.editorial img,article.editorial b{margin:0;border-radius:20px}article.editorial h2{font-family:Georgia,serif;font-size:38px;font-weight:400}article.compact{padding:22px 16px}article.compact a{margin-top:6px;padding:12px;border-radius:30px}article.compact img,article.compact b{width:64px;height:64px;font-size:22px}article.compact h2{font-size:24px}article.compact p{margin:8px 0} @media(prefers-reduced-motion:no-preference){article a{transition:transform .2s ease}article a:hover{transform:translateY(-2px)}}
*{box-sizing:border-box}article{position:relative;isolation:isolate;overflow:hidden;max-width:390px;margin:auto;padding:38px 21px 24px;background:var(--dark);color:white;border-radius:26px;text-align:center;overflow-wrap:anywhere;font:16px Arial,sans-serif;box-shadow:0 14px 26px #1528221a}
article:before{content:"";position:absolute;z-index:-1;border-radius:100%;width:260px;height:260px;right:-55px;top:-188px;box-shadow:0 0 0 20px,0 0 0 40px var(--dark),0 0 0 60px,0 0 0 80px var(--dark),0 0 0 100px;color:var(--light);opacity:.19}
article img{display:block;object-fit:cover;width:96px;height:96px;margin:auto;border-radius:50%;border:3px solid var(--light)}article b{display:grid;place-items:center;margin:auto;width:88px;height:88px;border-radius:50%;background:var(--light);color:var(--dark);font-size:29px;letter-spacing:-1px}article h2{font-size:31px;letter-spacing:-1px;margin:18px 0 6px}article strong{color:var(--light)}article p{line-height:1.45;color:white;margin:12px 0 24px}article a{display:flex;justify-content:space-between;gap:10px;text-align:left;padding:16px 18px;border-radius:15px;background:#ffffff14;border:1px solid #ffffff32;margin-top:10px;text-decoration:none;color:white;font:bold 15px Arial,sans-serif}article a:after{content:"↗"}article a:hover{text-decoration:underline}article .save{background:var(--light);color:var(--dark)}article .save:after{content:"↓"}
`;
const sheet=document.createElement("style");sheet.textContent=styles;document.head.append(sheet);
function safeURL(raw){
 if(!/^https?:\/\//i.test(raw))return "";
 try{const u=new URL(raw);return u.hostname&&!u.username&&!u.password?u.href:""}catch{return ""}
}
function transferable(){
 const links=[];
 for(const row of rows.children){
  const label=row.children[0].value.trim(),url=safeURL(row.children[1].value.trim());
  if(url.startsWith("https://")&&url.length<=500&&label.length>=2&&new URL(url).hostname!=="example.com"&&!links.some(link=>link.url===url))links.push({label,url});
 }
 return links.slice(0,5)
}
function render(){
 const data=new FormData(form), val=k=>String(data.get(k)||"").trim();
 const name=val("person"),company=val("company"),email=val("email"),phone=val("phone");
 const card=document.createElement("article");
 card.className=["classic","editorial","compact"][layout];
 card.style.setProperty("--dark",themes[theme][1]);card.style.setProperty("--light",themes[theme][2]);
 function add(tag,str){const el=document.createElement(tag);el.textContent=str;card.append(el);return el}
 if(portrait){const photo=add("img","");photo.alt="";photo.src=portrait}else add("b",name.split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]).join("").toUpperCase()||"CC");
 add("h2",name||"Your name");if(company)add("strong",company);if(val("bio"))add("p",val("bio"));
 const escapeV=s=>s.replace(/[\\;,]/g,ch=>"\\"+ch).replace(/[\r\n]/g," ");
 const lines=["BEGIN:VCARD","VERSION:3.0","FN:"+escapeV(name),"N:;"+escapeV(name)+";;;"];
 if(company)lines.push("ORG:"+escapeV(company));
 const save=add("a","Save contact");save.className="save";save.download="circle-card.vcf";
 if(email&&form.elements.email.validity.valid){lines.push("EMAIL:"+escapeV(email));add("a","Email me").href="mailto:"+encodeURIComponent(email).replace("%40","@")}
 if(phone&&form.elements.phone.validity.valid){lines.push("TEL:"+phone);add("a","Call me").href="tel:"+phone.replace(/[^+0-9]/g,"")}
 for(const row of rows.children){row.children[2].disabled=!row.previousElementSibling;
 const [label,input]=row.children,url=safeURL(input.value.trim());
 input.setCustomValidity(url?"":"Enter a full https:// or http:// address without login details.");
 if(url){const a=add("a",label.value.trim()||new URL(url).hostname);a.href=url;a.target="_blank";a.rel="noopener noreferrer";lines.push("URL:"+escapeV(url))}
 }
 save.href="data:text/vcard;charset=utf-8,"+encodeURIComponent([...lines,"END:VCARD",""].join("\r\n"));
 host.replaceChildren(card);
 const count=transferable().length;
 $("#handoff").textContent=count+" of "+rows.children.length+" links ready for signup."+(count<rows.children.length?" Replace sample links and check titles and HTTPS addresses. Duplicate links are skipped.":"");
 form.elements.person.setCustomValidity(name?"":"Enter a name.");
}
function addLink(label="",url=""){
 const row=document.createElement("div");row.className="link";
 row.innerHTML='<input aria-label="Link title" maxlength="50" placeholder="Link title"><input type="url" required aria-label="Link address" placeholder="https://" maxlength="1024"><button type="button" aria-label="Move link up">↑</button><button type="button" aria-label="Remove link">×</button>';
 const grip=document.createElement("button");
 grip.type="button";grip.textContent="⠿";grip.className="grab";grip.setAttribute("aria-label","Drag link or move down");
 let moving=false,startY=0;
 grip.onpointerdown=e=>{if(e.button!==0)return;moving=false;startY=e.clientY;grip.setPointerCapture(e.pointerId)};
 grip.onpointermove=e=>{
  if(!grip.hasPointerCapture(e.pointerId)||Math.abs(e.clientY-startY)<6)return;
  moving=true;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest(".link");
  if(!target||target===row||target.parentElement!==rows)return;
  const box=target.getBoundingClientRect();
  rows.insertBefore(row,e.clientY<box.top+box.height/2?target:target.nextSibling);
  grip.setPointerCapture(e.pointerId);edited=true;render()
 };
 grip.onclick=e=>{if((!moving||!e.detail)&&row.nextElementSibling){rows.insertBefore(row.nextElementSibling,row);edited=true;render();grip.focus()}moving=false};
 row.insertBefore(grip,row.lastChild);
 row.children[0].value=label;row.children[1].value=url;row.children[2].onclick=()=>{if(row.previousElementSibling){rows.insertBefore(row,row.previousElementSibling);render();row.children[2].focus()}};row.lastChild.onclick=()=>{row.remove();render()};rows.append(row);render();return row
}
$(".add").onclick=()=>addLink().firstChild.focus();
themes.forEach(([label,dark],i)=>{const btn=document.createElement("button");btn.type="button";btn.style.background=dark;btn.setAttribute("aria-label",label);btn.setAttribute("aria-pressed",String(!i));btn.onclick=()=>{theme=i;for(const b of $("#colours").children)b.setAttribute("aria-pressed",String(b===btn));render()};$("#colours").append(btn)});
const layouts=[...document.querySelectorAll("#layouts button")];
layouts.forEach((btn,index)=>btn.onclick=()=>{layout=index;layouts.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));render()});
const tabs=[...document.querySelectorAll("#editor > .tabs button")];
const samples=[["Alex Morgan","Fieldwork Studio","Independent garden designer in Bristol.","View portfolio","Book a consultation"],["Sam Ellis","Slow Sundays","Food, film and life on the coast.","Latest video","My newsletter"]];
let edited=false;
function preset(i){
 if(edited&&!confirm("Replace your details and links with this example?"))return;
 tabs.forEach((btn,j)=>btn.setAttribute("aria-pressed",String(i===j)));
 example=samples[i];const [name,company,bio,one,two]=example;resetPhoto();form.reset();invalidateBio();form.elements.person.value=name;form.elements.company.value=company;form.elements.bio.value=bio;
 rows.replaceChildren();addLink(one,"https://example.com/work");addLink(two,"https://example.com/contact");$("#colours").children[i?2:0].click();edited=false
}
function resetPhoto(){
 photoVersion++;portrait="";$("#photo").value="";$("#remove").hidden=true;$("#photoStatus").textContent=""
}
$("#remove").onclick=()=>{resetPhoto();render()};
$("#photo").onchange=async()=>{
 const file=$("#photo").files[0];if(!file)return;
 const version=++photoVersion;
 try{
  if(file.size>6000000||!["image/png","image/jpeg","image/webp"].includes(file.type))throw Error();
  const img=await createImageBitmap(file);
  if(version!==photoVersion){img.close();return}
  const cvs=document.createElement("canvas");cvs.width=cvs.height=480;
  const size=Math.min(img.width,img.height);
  cvs.getContext("2d").drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,480,480);
  img.close();portrait=cvs.toDataURL("image/jpeg",.86);
  $("#photoStatus").textContent="Photo cropped locally. Included in your download.";$("#remove").hidden=false;edited=true;render()
 }catch{if(version===photoVersion)$("#photoStatus").textContent="Choose a valid PNG, JPEG or WebP up to 6 MB."}
};
$("#clear").onclick=()=>{
 if(edited&&!confirm("Clear your draft?"))return;
 example=null;form.reset();invalidateBio();resetPhoto();rows.replaceChildren();tabs.forEach(b=>b.setAttribute("aria-pressed","false"));edited=false;render();form.elements.person.focus()
};
$("#back").onclick=()=>{location.hash="editor";form.elements.person.focus()};
tabs.forEach((btn,i)=>btn.onclick=()=>preset(i));preset(0);
form.oninput=()=>{edited=true;render()};
rows.addEventListener("click",()=>{edited=true},true);
form.onsubmit=e=>{
 e.preventDefault();render();if(!form.reportValidity())return;
 if([...rows.children].some(row=>new URL(row.children[1].value).hostname==="example.com")){alert("Replace or remove the sample links before downloading.");return}
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contact card</title><style>body{background:#eef1ec;margin:6vh 12px}'+styles+'</style>'+host.innerHTML+'</html>';
 const a=document.createElement("a");a.download="my-circle-card.html";a.href=URL.createObjectURL(new Blob([html],{type:"text/html"}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
};
const source=new URLSearchParams(location.search);
const query=new URLSearchParams({source:"circle-card"});
for(const key of ["ref","soc"])if(/^[a-zA-Z0-9_-]{1,64}$/.test(source.get(key)||""))query.set(key,source.get(key));
$("#join").href="/register?"+query;
$("#join").onclick=()=>{
 try{
  sessionStorage.removeItem("cc-studio");sessionStorage.removeItem("cc-first-card");
  if(!edited)return;
  const own=(key,index)=>form.elements[key].value===example?.[index]?"":form.elements[key].value.trim();
  const expires=Date.now()+600000;
  const links=transferable();
  sessionStorage.setItem("cc-studio",JSON.stringify({name:own("person",0),company:own("company",1),email:form.elements.email.value,expires}));
  sessionStorage.setItem("cc-first-card",JSON.stringify({bio:own("bio",2),company:own("company",1),phone:form.elements.phone.value,links,portrait,expires}))
 }catch{}
};

function invalidateBio(){
 revision++;$("#suggestion").textContent="";$("#useBio").hidden=true;$("#suggest").disabled=false
}
$("#guide").oninput=invalidateBio;
$("#suggest").onclick=async()=>{
 const work=$("#work").value.trim(),audience=$("#audience").value.trim(),action=$("#action").value.trim();
 const output=$("#suggestion"),token=++revision;
 $("#useBio").hidden=true;
 if(!work){output.textContent="Add what you do first.";return}
 let bio=work+(audience?" for "+audience:"")+(action?". "+action:"");
 let model;
 $("#suggest").disabled=true;
 try{
  const local=globalThis.LanguageModel;
  if(local&&await local.availability()==="available"){
   if(token!==revision)return;
   output.textContent="Writing on this device…";
   const signal=AbortSignal.timeout(8000);
   model=await local.create({signal});
   const result=(await model.prompt("Draft one plain UK English bio under 140 characters using only the following facts. Return just the bio. "+JSON.stringify({work,audience,action}),{signal})).trim();
   if(result&&result.length<=140&&!/[\r\n]/.test(result))bio=result
  }
 }catch{/* A local template is available without a model. */}
 finally{model?.destroy?.();if(token===revision)$("#suggest").disabled=false}
 if(token!==revision)return;
 output.textContent=bio;$("#useBio").hidden=false
};
$("#useBio").onclick=()=>{form.elements.bio.value=$("#suggestion").textContent;edited=true;render();$("#guide").open=false;form.elements.bio.focus()};
