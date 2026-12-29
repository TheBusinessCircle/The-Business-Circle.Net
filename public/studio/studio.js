"use strict";
const $ = selector => document.querySelector(selector);
const form = $("#editor"), host = $("#card"), rows = $("#links");
const themes = [["Forest","#103d32","#c9f797"],["Midnight","#141d42","#abcfff"],["Plum","#47223d","#ffb9cb"],["Cobalt","#183dad","#e7edff"],["Ink","#171717","#ffe788"]];
let theme = 0;
const styles = `
*{box-sizing:border-box}article{position:relative;isolation:isolate;overflow:hidden;max-width:390px;margin:auto;padding:38px 21px 24px;background:var(--dark);color:white;border-radius:26px;text-align:center;overflow-wrap:anywhere;font:16px Arial,sans-serif;box-shadow:0 14px 26px #1528221a}
article:before{content:"";position:absolute;z-index:-1;border-radius:100%;width:260px;height:260px;right:-55px;top:-188px;box-shadow:0 0 0 20px,0 0 0 40px var(--dark),0 0 0 60px,0 0 0 80px var(--dark),0 0 0 100px;color:var(--light);opacity:.19}
article b{display:grid;place-items:center;margin:auto;width:88px;height:88px;border-radius:50%;background:var(--light);color:var(--dark);font-size:29px;letter-spacing:-1px}article h2{font-size:31px;letter-spacing:-1px;margin:18px 0 6px}article strong{color:var(--light)}article p{line-height:1.45;color:white;margin:12px 0 24px}article a{display:flex;justify-content:space-between;gap:10px;text-align:left;padding:16px 18px;border-radius:15px;background:#ffffff14;border:1px solid #ffffff32;margin-top:10px;text-decoration:none;color:white;font:bold 15px Arial,sans-serif}article a:after{content:"↗"}article a:hover{text-decoration:underline}article .save{background:var(--light);color:var(--dark)}article .save:after{content:"↓"}
`;
const sheet=document.createElement("style");sheet.textContent=styles;document.head.append(sheet);
function safeURL(raw){
 if(!/^https?:\/\//i.test(raw))return "";
 try{const u=new URL(raw);return u.hostname&&!u.username&&!u.password?u.href:""}catch{return ""}
}
function render(){
 const data=new FormData(form), val=k=>String(data.get(k)||"").trim();
 const name=val("person"),company=val("company"),email=val("email"),phone=val("phone");
 const card=document.createElement("article");
 card.style.setProperty("--dark",themes[theme][1]);card.style.setProperty("--light",themes[theme][2]);
 function add(tag,str){const el=document.createElement(tag);el.textContent=str;card.append(el);return el}
 add("b",name.split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]).join("").toUpperCase()||"CC");
 add("h2",name||"Your name");if(company)add("strong",company);if(val("bio"))add("p",val("bio"));
 const escapeV=s=>s.replace(/[\\;,]/g,ch=>"\\"+ch).replace(/[\r\n]/g," ");
 const lines=["BEGIN:VCARD","VERSION:3.0","FN:"+escapeV(name),"N:;"+escapeV(name)+";;;"];
 if(company)lines.push("ORG:"+escapeV(company));
 const save=add("a","Save contact");save.className="save";save.download="circle-card.vcf";
 if(email&&form.elements.email.validity.valid){lines.push("EMAIL:"+escapeV(email));add("a","Email me").href="mailto:"+encodeURIComponent(email).replace("%40","@")}
 if(phone&&form.elements.phone.validity.valid){lines.push("TEL:"+phone);add("a","Call me").href="tel:"+phone.replace(/[^+0-9]/g,"")}
 for(const row of rows.children){
 const [label,input]=row.children,url=safeURL(input.value.trim());
 input.setCustomValidity(url?"":"Enter a full https:// or http:// address without login details.");
 if(url){const a=add("a",label.value.trim()||new URL(url).hostname);a.href=url;a.target="_blank";a.rel="noopener noreferrer";lines.push("URL:"+escapeV(url))}
 }
 save.href="data:text/vcard;charset=utf-8,"+encodeURIComponent([...lines,"END:VCARD",""].join("\r\n"));
 host.replaceChildren(card);
 form.elements.person.setCustomValidity(name?"":"Enter a name.");
}
function addLink(label="",url=""){
 const row=document.createElement("div");row.className="link";
 row.innerHTML='<input aria-label="Link title" maxlength="50" placeholder="Link title"><input type="url" required aria-label="Link address" placeholder="https://" maxlength="1024"><button type="button" aria-label="Remove link">×</button>';
 row.children[0].value=label;row.children[1].value=url;row.lastChild.onclick=()=>{row.remove();render()};rows.append(row);render();return row
}
$(".add").onclick=()=>addLink().firstChild.focus();
themes.forEach(([label,dark],i)=>{const btn=document.createElement("button");btn.type="button";btn.style.background=dark;btn.setAttribute("aria-label",label);btn.setAttribute("aria-pressed",String(!i));btn.onclick=()=>{theme=i;for(const b of $("#colours").children)b.setAttribute("aria-pressed",String(b===btn));render()};$("#colours").append(btn)});
const tabs=[...document.querySelectorAll(".tabs button")];
const samples=[["Alex Morgan","Fieldwork Studio","Independent garden designer in Bristol.","View portfolio","Book a consultation"],["Sam Ellis","Slow Sundays","Food, film and life on the coast.","Latest video","My newsletter"]];
let edited=false;
function preset(i){
 if(edited&&!confirm("Replace your details and links with this example?"))return;
 tabs.forEach((btn,j)=>btn.setAttribute("aria-pressed",String(i===j)));
 const [name,company,bio,one,two]=samples[i];form.reset();form.elements.person.value=name;form.elements.company.value=company;form.elements.bio.value=bio;
 rows.replaceChildren();addLink(one,"https://example.com/work");addLink(two,"https://example.com/contact");$("#colours").children[i?2:0].click();edited=false
}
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
$("#join").onclick=()=>{try{sessionStorage.removeItem("cc-studio");if(edited)sessionStorage.setItem("cc-studio",JSON.stringify({name:form.elements.person.value,company:form.elements.company.value,email:form.elements.email.value,expires:Date.now()+600000}))}catch{}};
