/* Espace conducteur : mises en scène propres à la page (photo, téléphones, formats, frise). */
(()=>{if(!window.gsap||!window.ScrollTrigger||!document.documentElement.classList.contains('mo'))return;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],small=innerWidth<=760;
const on=(trigger,start='top 78%')=>({trigger,start});
/* mêmes outils que l'accueil : titres mot par mot ou derrière un masque, animations liées au défilement */
const words=h=>{h.setAttribute('aria-label',h.textContent.trim());h.innerHTML=h.textContent.trim().split(' ').map(w=>`<span class="wd" aria-hidden="true">${w}</span>`).join(' ');return $$('.wd',h)};
const mask=els=>els.map(l=>{l.innerHTML=`<span class="mk"><span>${l.innerHTML}</span></span>`;return $('.mk>span',l)});
/* l'animation se termine juste avant que la section soit centrée à l'écran, quelle que soit sa hauteur */
const span=(sec,h)=>{const K=[...sec.children].filter(k=>k.offsetHeight).map(k=>k.getBoundingClientRect()),t=Math.min(...K.map(r=>r.top)),b=Math.max(...K.map(r=>r.bottom));return Math.max(0,(innerHeight-(b-t))/2)+(h.getBoundingClientRect().top-t)};
const scrubT=(h,sec)=>gsap.timeline({scrollTrigger:{trigger:h,start:()=>`top ${Math.round(Math.min(innerHeight*.92,span(sec,h)+innerHeight*.5))}px`,end:()=>`top ${Math.round(span(sec,h)+60)}px`,scrub:.8}});
const blurIn=(t,W,at=0)=>t.fromTo(W,{opacity:0,y:24,filter:'blur(10px)'},{opacity:1,y:0,filter:'blur(0px)',duration:.8,stagger:.06,ease:'power2.out'},at);
/* haut de page : la photo s'ouvre, le titre monte ligne par ligne, puis les trois atouts */
gsap.timeline({defaults:{ease:'power3.out'}})
 .fromTo('.dv-hc',{clipPath:'inset(6% 4% 6% 4% round 28px)'},{clipPath:'inset(0% 0% 0% 0% round 28px)',duration:1.3,ease:'power3.inOut'},0)
 .from('.dv-hc img',{scale:1.15,duration:1.8},0)
 .from($$('.dv-ht .ln>span'),{yPercent:140,duration:1,stagger:.1,ease:'power4.out'},.35)
 .from($$('.dv-ht>p,.dv-ha'),{y:20,opacity:0,duration:.7,stagger:.1},.75)
 .from($$('.dv-hb li'),{y:24,opacity:0,duration:.7,stagger:.08},.9);
gsap.to('.dv-hc img',{yPercent:8,ease:'none',scrollTrigger:{trigger:'.dv-h',start:'top top',end:'bottom top',scrub:true}});
/* application : le titre arrive mot par mot, les fonctions glissent, puis les téléphones s'ouvrent en éventail, au rythme du défilement */
{const ph=$('.dv-ph'),h=$('.dv-app h2');if(ph&&h){const P=$$('.ipn',ph),W=$$('.phw',ph),t=scrubT(h,$('.dv-app'));
 blurIn(t,words(h)).from($$('.dv-af li'),{x:-40,opacity:0,duration:.7,stagger:.12,ease:'power3.out'},.5)
  .fromTo(P[1],{y:140,opacity:0},{y:0,opacity:1,duration:1,ease:'power3.out'},.2)
  .fromTo(P[0],{x:'60%',rotate:0,scale:.9,opacity:0},{x:0,rotate:-6,scale:1,opacity:1,duration:1,ease:'power3.out'},.7)
  .fromTo(P[2],{x:'-60%',rotate:0,scale:.9,opacity:0},{x:0,rotate:6,scale:1,opacity:1,duration:1,ease:'power3.out'},.7);
 if(!small)W.forEach((w,i)=>gsap.fromTo(w,{y:[40,0,60][i]},{y:[-40,-20,-60][i],ease:'none',scrollTrigger:{trigger:'.dv-app',start:'top bottom',end:'bottom top',scrub:true}}))}}
/* formats : le titre se dévoile, puis chaque ligne arrive, la voiture entre par la gauche et le montant compte jusqu'à sa valeur */
{const h=$('.dv-fm h2');if(h){const t=scrubT(h,$('.dv-fm'));t.from(mask([h]),{yPercent:140,duration:1,ease:'power4.out'},0);
 $$('.dv-fc').forEach((c,i)=>{const at=.5+i*.55;t.from(c,{opacity:0,y:50,duration:.8,ease:'power3.out'},at).from($('img',c),{x:-120,opacity:0,duration:1,ease:'power3.out'},at+.1).from($$('.dv-fi>*',c),{x:30,opacity:0,duration:.7,stagger:.07,ease:'power3.out'},at+.2);
  $$('.n',c).forEach(n=>{const v=+n.dataset.v,o={v:0};t.to(o,{v,duration:.8,ease:'power2.out',onUpdate:()=>n.textContent=Math.round(o.v)},at+.3)})})}}
/* étapes : l'app réelle tourne dans l'iPhone ; le défilement la pilote (inscription, campagnes, fiche, participation, accueil) */
{const sec=$('.dv-sy');if(sec){const T=$$('.sy-t',sec),Dd=$$('.sy-d li',sec),n=T.length,len=small?300:360,scr=$('.sy-i .iph-scr',sec),box=$('.iph-fr',sec),fr=$('iframe',sec);
 const w=document.createElement('div');w.className='dv-tlw';w.style.height=`calc(100svh + ${len}vh)`;sec.before(w);w.append(sec);sec.classList.add('pin');
 const HASH=['#/','#/campagnes','#/campagne/studio-nord','#/profil'],TONE=['dk','lt','dk','lt'];
 let W=null,ready=false,P=0,cur=-1,sheet=false;
 const fit=()=>{const r=box.getBoundingClientRect();if(r.width)fr.style.transform=`scale(${r.width/390})`};addEventListener('resize',fit);
 const q=(s,all)=>{const d=W.document;const l=[...d.querySelectorAll(s)].filter(e=>e.offsetParent!==null);return all?l:l.pop()};
 const apply=()=>{const ph=Math.min(n-1,Math.floor(P*n)),lp=Math.min(1,P*n-ph);
  if(ph!==cur){cur=ph;T.forEach((x,k)=>x.classList.toggle('on',k===ph));Dd.forEach((x,k)=>x.classList.toggle('on',k<=ph));scr.classList.toggle('dk',TONE[ph]==='dk');scr.classList.toggle('lt',TONE[ph]==='lt')}
  if(!ready)return;
  try{if(W.location.hash!==HASH[ph])W.location.hash=HASH[ph]
  }catch(e){}};
 fr.addEventListener('load',()=>{W=fr.contentWindow;fit();
  const start=()=>{const d=W.document,demo=[...d.querySelectorAll('button,a')].find(b=>/profil d.exemple/i.test(b.textContent));if(demo)demo.click();
   setTimeout(()=>{ready=true;cur=-1;apply();scr.classList.add('live')},700)};
  setTimeout(start,400)});
 const load=()=>{if(!fr.src)fr.src='../application/index.html'};
 ScrollTrigger.create({trigger:w,start:'top 250%',onEnter:load,onEnterBack:load});
 {const t=gsap.timeline({scrollTrigger:{trigger:w,start:'top 75%',end:'top 5%',scrub:.8}});blurIn(t,words($('h2',sec))).from($('.sy-i',sec),{y:120,opacity:0,duration:1,ease:'power3.out'},.4)}
 apply();
 ScrollTrigger.create({trigger:w,start:'top top',end:`+=${len}%`,onUpdate:s=>{P=s.progress;apply()}})}}
/* vie privée : le titre monte derrière un masque, les trois points arrivent de la droite */
{const h=$('.dv-pvt');if(h){const t=scrubT(h,$('.dv-pv'));t.from(mask([...h.children]),{yPercent:140,duration:1,stagger:.15,ease:'power4.out'},0).from($$('.dv-pv li'),{x:60,opacity:0,duration:.8,stagger:.14,ease:'power3.out'},.4)}}
/* questions : titre mot par mot, puis les questions en cascade */
{const h=$('.dv-fq h2');if(h){const t=scrubT(h,$('.dv-fq'));blurIn(t,words(h)).from($$('.dv-fq .qa'),{opacity:0,y:30,scale:.96,duration:.6,stagger:.08,ease:'power2.out'},.4)}}
/* inscription : le titre et le texte, puis les champs un par un */
{const jn=$('.cta.jn');if(jn){const t=gsap.timeline({scrollTrigger:{trigger:jn,start:'top 80%',end:'top 22%',scrub:.8}});t.from($$('.jnh>*',jn),{y:40,opacity:0,duration:.8,stagger:.15,ease:'power3.out'},0).from($$('.fm .fd,.fm .btn',jn),{y:24,opacity:0,duration:.5,stagger:.06,ease:'power2.out'},.3)}}
})();
