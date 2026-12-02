/* Panneau de réglages, détails au survol et animations du site. */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],R=document.documentElement,D=R.dataset,MO=R.classList.contains('mo');
/* réglages */
const SEC=[];
const COL=[['noir','Noir et blanc'],['violet','Violet'],['rouge','Rouge'],['orange','Orange'],['jaune','Jaune']],FONT=[['1','Condensée'],['2','Grasse'],['3','Éditoriale'],['4','Arrondie']];
/* texte qui roule au survol */
$$('.rl').forEach(r=>{r.innerHTML=`<span class="rli">${r.innerHTML}</span>`});
/* titres sur une ligne : la taille s'ajuste pour que le texte ne soit jamais coupé */
const fit=()=>{const y=$$('.fy .say');y.forEach(x=>x.style.minHeight='');if(y.length){const m=Math.max(...y.map(x=>x.offsetHeight));y.forEach(x=>x.style.minHeight=m+'px')}
  $$('.fit').forEach(h=>{h.style.fontSize='';if(innerWidth<=760||h.scrollWidth<=h.clientWidth)return;h.style.fontSize=parseFloat(getComputedStyle(h).fontSize)*h.clientWidth/h.scrollWidth*.995+'px'})};
fit();addEventListener('resize',fit);if(document.fonts)document.fonts.ready.then(fit);
/* concept : les volets s'ouvrent au clic sur téléphone ; sur ordinateur, la photo plein cadre change au défilement (plus bas) */
const nc=$('.nc'),wide=innerWidth>760;let showNc=null;
if(nc){const I=$$('.nc-i',nc),V=$$('.nc-v img',nc);let cur=-1;nc.classList.add('js');
  showNc=i=>{if(i===cur)return;cur=i;I.forEach((x,k)=>{x.classList.toggle('on',k===i);x.classList.toggle('past',k<i);$('.nc-t',x).setAttribute('aria-expanded',k===i)});V.forEach((x,k)=>{x.classList.toggle('on',k===i);x.classList.toggle('past',k<i)})};
  if(MO&&window.gsap){nc.classList.add('vb','vb2');const n=document.createElement('ol');n.className='vb-n';n.setAttribute('aria-hidden','true');n.innerHTML=I.map((x,k)=>`<li>${String(k+1).padStart(2,'0')}</li>`).join('');$('.nc-b',nc).append(n)}
  else I.forEach((x,i)=>$('.nc-t',x).addEventListener('click',()=>showNc(i)));
  showNc(0)}
if(!MO||!window.gsap)return;
gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});
const small=innerWidth<=760;matchMedia('(max-width:760px)').addEventListener('change',()=>location.reload());
/* scène sticky : le navigateur fixe la section, sans recalcul à chaque image. len = durée en % d'écran, extra = temps laissé à la section suivante pour passer par-dessus */
const stage=(el,len,extra=0)=>{const w=document.createElement('div');w.className='stk';el.before(w);w.append(el);w.style.height=`calc(100svh + ${len+extra}vh)`;return {w,st:{trigger:w,start:'top top',end:`+=${len}%`,scrub:true,invalidateOnRefresh:true}}};
const cover=(el,w,len,extra=100)=>gsap.fromTo(el,{scale:1},{scale:.95,ease:'none',transformOrigin:'center top',immediateRender:false,scrollTrigger:{trigger:w,start:()=>`top+=${innerHeight*len/100} top`,end:`+=${extra}%`,scrub:true}});
/* héros : le titre monte derrière la voiture, qui est là dès le début */
(()=>{const s=$('.h1g');if(!s)return;const T=gsap.timeline({defaults:{ease:'power3.out'}});
  T.from('.bar .logo',{y:-14,opacity:0,duration:.6}).from('.links a',{y:-14,opacity:0,duration:.5,stagger:.06},'-=.4').from('.acts>*',{opacity:0,duration:.7},'-=.4')
   .from($$('.ln>span',s),{yPercent:140,duration:1,stagger:.12,ease:'power4.out'},.15).from($('.art',s),{x:160,opacity:0,duration:1.3,ease:'power3.out'},.1).from($$('.foot p,.foot a',s),{y:24,opacity:0,duration:.7,stagger:.1},.6)})();
const lit=()=>{};/* la barre reste noire partout */
/* concept : scroll continu, chaque carte ralentit en arrivant, puis tout le paquet monte ensemble */
const sb=$('.sb');let sbW;const AN={};
/* concept sur ordinateur : on descend, la photo plein cadre arrive, puis chaque volet prend sa place au défilement */
if(nc&&nc.classList.contains('vb2')){const b=$('.nc-b',nc),S=stage(b,250),L=$$('.vb-n li',b);
  ScrollTrigger.create({...S.st,onUpdate:s=>{const i=Math.min(2,Math.floor(s.progress*3.25));showNc(i);L.forEach((x,k)=>x.classList.toggle('on',k===i))}})}
{const nh=$('.nc-h');if(nh){const big=$('.huge',nh),txt=big.textContent.trim();big.setAttribute('aria-label',txt);
  const L=small?['Des voitures','roulent déjà.',"Autant qu'elles",'parlent de vous.']:['Des voitures roulent déjà.',"Autant qu'elles parlent de vous."];
  big.innerHTML=L.map((l,k)=>`<span class="l l${k}" aria-hidden="true">${l.split(' ').map(w=>`<span class="w">${[...w].map(c=>`<span class="ch">${c}</span>`).join('')}</span>`).join(' ')}</span>`).join('');
  const S=stage(nh,110,0);AN.concept=[S.w,110];nh.classList.add('run');
  gsap.timeline({scrollTrigger:S.st}).fromTo($$('.ch',big),{yPercent:60,opacity:0},{yPercent:0,opacity:1,stagger:.02,duration:.35,ease:'power1.out'},0).to({}, {duration:.25});
  const drift={trigger:S.w,start:'top bottom',end:'bottom top',scrub:true,invalidateOnRefresh:true},dA=small?.03:.05,dB=small?.035:.06;
  $$('.l',big).forEach((l,k)=>{const s=k%2?-1:1;gsap.fromTo(l,{x:()=>s*innerWidth*dA},{x:()=>-s*innerWidth*dB,ease:'none',scrollTrigger:drift})})}}
$$('.tw').forEach(tw=>{const big=$('.huge',tw),txt=big.textContent.trim();big.setAttribute('aria-label',txt);
  const L=((small&&tw.dataset.lm)||tw.dataset.l).split('|');
  big.innerHTML=L.map((l,k)=>`<span class="l l${k}" aria-hidden="true">${l.split(' ').map(w=>`<span class="w">${[...w].map(c=>`<span class="ch">${c}</span>`).join('')}</span>`).join(' ')}</span>`).join('');
  const S=stage(tw,110,0);if(tw.id)AN[tw.id]=[S.w,110];tw.classList.add('run');
  gsap.timeline({scrollTrigger:S.st}).fromTo($$('.ch',big),{yPercent:60,opacity:0},{yPercent:0,opacity:1,stagger:.02,duration:.35,ease:'power1.out'},0).to({}, {duration:.25});
  const drift={trigger:S.w,start:'top bottom',end:'bottom top',scrub:true,invalidateOnRefresh:true},dA=small?.03:.05,dB=small?.035:.06;
  $$('.l',big).forEach((l,k)=>{const s=k%2?-1:1;gsap.fromTo(l,{x:()=>s*innerWidth*dA},{x:()=>-s*innerWidth*dB,ease:'none',scrollTrigger:drift})})});
$$('.sv').forEach(sv=>gsap.from($$('.sv-l,.sv-i,.sv-f',sv),{y:40,opacity:0,duration:.8,stagger:.1,ease:'power3.out',scrollTrigger:{trigger:sv,start:'top 78%'}}));
$$('.dfm').forEach(d=>{gsap.from($$('.dfm-h>*',d),{y:30,opacity:0,duration:.7,stagger:.08,ease:'power3.out',scrollTrigger:{trigger:d,start:'top 80%'}});gsap.from($$('.dfm-c',d),{y:60,opacity:0,duration:.9,stagger:.12,ease:'power3.out',scrollTrigger:{trigger:$('.dfm-g',d),start:'top 85%'}})});
$$('.tt').forEach(t=>{const ab=!!t.closest('.ab,.pr');[...t.children].forEach(l=>{l.innerHTML=ab?l.textContent.split(' ').map(w=>`<span class="wd">${w}</span>`).join(' '):`<span class="mk"><span>${l.innerHTML}</span></span>`})});
const enter=(trigger,els,o={})=>els.length&&gsap.fromTo(els,{y:o.y||40,opacity:0,scale:o.s||1},{y:0,opacity:1,scale:1,duration:o.d||.9,stagger:o.st||.09,ease:'power3.out',scrollTrigger:{trigger,start:o.start||'top 80%'}});
$$('.pr,.ob,.su,.fq,.ab').forEach(sec=>{
  const head=[...$$('.ey',sec).slice(0,1)],lines=$$('.tt .mk>span',sec),txt=$$('.pr-p,.hd .cp-p,.pr-a',sec),cards=$$('.g3>.cd,.g4>.cd,.su-b>.cd,.su-r>.cd,.qa',sec),ph=$$('.phx',sec);
  const isPr=sec.classList.contains('pr'),t=gsap.timeline({scrollTrigger:isPr?{trigger:$('.tt',sec),start:'top 88%',end:'top 30%',scrub:1}:{trigger:$('.tt',sec)||sec,start:'top 72%',end:'top 32%',scrub:.6}});
  t.from(head,{opacity:0,y:14,duration:.5,ease:'power2.out'},0)
   .from(lines,{yPercent:140,duration:1,stagger:.12,ease:'power4.out'},.05)
   .from(txt,{opacity:0,y:24,duration:.8,stagger:.15,ease:'power3.out'},isPr?1.1:.35);
  if(ph.length)t.fromTo(ph,{clipPath:'inset(10% 6% 10% 6% round 24px)'},{clipPath:'inset(0% 0% 0% 0% round 24px)',duration:1.2,ease:'power3.inOut'},.3).from($$('img',ph[0].parentNode).filter(i=>ph.includes(i.parentNode)),{scale:1.12,duration:1.5,ease:'power3.out'},.3);
  if(sec.classList.contains('su')){t.from(cards,{opacity:0,x:-60,duration:.9,stagger:.1,ease:'power3.out'},.45);if(!small&&ph.length)t.from(ph,{x:80,duration:1.2,ease:'power3.out'},.3)}
  else if(sec.classList.contains('ab')||isPr){t.fromTo($$('.wd',sec),{opacity:0,y:24,filter:'blur(10px)'},{opacity:1,y:0,filter:'blur(0px)',duration:.8,stagger:.06,ease:'power2.out'},0)}
  else if(sec.classList.contains('fq')){t.from(cards,{opacity:0,y:30,scale:.96,duration:.6,stagger:.06,ease:'power2.out'},.4)}
  else t.from(cards,{opacity:0,y:50,duration:.9,stagger:.09,ease:'power3.out'},.5);
});
/* dispositif : sur ordinateur, chaque écran (message, véhicules, zones) glisse vers la gauche au défilement */
{const cs=$('.cs');if(cs){const P=$$('.cp',cs),S=stage(cs,360);cs.classList.add('run');P.forEach(p=>$$('.ey,.tt,.cp-p,.cp-li>li,.cp-st>.cd,.phx,.nt',p).filter(x=>!x.parentElement.closest('.cd')).forEach((x,k)=>{x.classList.add('it');x.style.setProperty('--k',k)}));let cur=-1;
  const show=i=>{if(i===cur)return;cur=i;P.forEach((p,k)=>{p.classList.toggle('on',k===i);p.classList.toggle('past',k<i)})};let armed=false;
  /* le premier volet n'entre que lorsque la section est presque en place, pour qu'on voie son arrivée */
  ScrollTrigger.create({trigger:S.w,start:small?'top 72%':'top 48%',onEnter:()=>{armed=true;show(Math.max(0,cur))},onLeaveBack:()=>{armed=false;show(-1)}});
  ScrollTrigger.create({...S.st,snap:{snapTo:[0,.47,1],directional:false,duration:{min:.25,max:.6},delay:.12,ease:'power1.inOut'},onUpdate:s=>{if(armed)show(Math.min(P.length-1,Math.floor(s.progress*3.1)))}})}
 else if(cs)$$('.cp',cs).forEach(p=>gsap.from(p.children,{y:36,opacity:0,duration:.8,stagger:.08,ease:'power3.out',scrollTrigger:{trigger:p,start:'top 82%'}}))}
/* questions : une seule ouverte à la fois */
$$('.qa').forEach(q=>$('.qq',q).addEventListener('click',()=>{const o=!q.classList.contains('open');$$('.qa.open').forEach(x=>{x.classList.remove('open');$('.qq',x).setAttribute('aria-expanded','false')});if(o){q.classList.add('open');$('.qq',q).setAttribute('aria-expanded','true')}}));
if(sb){const big=$('.big',sb),txt=big.textContent.trim();big.classList.remove('fit');big.style.fontSize='';big.setAttribute('aria-label',txt);
  const W=txt.split(' '),L=small?[W.slice(0,2).join(' '),W.slice(2,3).join(' '),W.slice(3).join(' ')]:[W.slice(0,2).join(' '),W.slice(2).join(' ')];
  big.innerHTML=L.map((l,k)=>`<span class="l l${k}" aria-hidden="true">${l.split(' ').map(w=>`<span class="w">${[...w].map(c=>`<span class="ch">${c}</span>`).join('')}</span>`).join(' ')}</span>`).join('');
  const S=stage(sb,120,100);sbW=S.w;AN.formats=[S.w,120];sb.classList.add('run');const ch=$$('.ch',big);
  const t=gsap.timeline({scrollTrigger:S.st});
  t.fromTo($$('.w',big),{yPercent:140},{yPercent:0,stagger:.07,duration:.45,ease:'power3.out'},0).to({}, {duration:.3});
  const drift={trigger:S.w,start:'top bottom',end:'bottom top',scrub:true,invalidateOnRefresh:true};
  const dA=small?.015:.03,dB=small?.02:.035;gsap.fromTo($('.l0',big),{x:()=>innerWidth*dA},{x:()=>-innerWidth*dB,ease:'none',scrollTrigger:drift});
  $$('.l',big).forEach((l,k)=>{if(!k)return;const s=k%2?-1:1;gsap.fromTo(l,{x:()=>s*innerWidth*dA},{x:()=>-s*innerWidth*dB,ease:'none',scrollTrigger:drift})});
  sb.classList.add('card');cover(sb,S.w,120,100);
  gsap.fromTo(sb,{opacity:1},{opacity:.3,ease:'none',immediateRender:false,scrollTrigger:{trigger:S.w,start:()=>`top+=${innerHeight*1.2} top`,end:'+=100%',scrub:true}})}
/* formats : le nom en grand, puis il remonte et la fiche et les photos arrivent */
/* formats : une photo principale par format, on passe à la suivante avec les flèches, au clavier ou en glissant */
$$('.fy .gal').forEach(g=>{const F=$$('figure',g);let i=0;g.classList.add('car');
  const nav=document.createElement('div');nav.className='car-n';nav.innerHTML=`<button class="car-b" data-d="-1" aria-label="Photo précédente">‹</button><span class="car-d">${F.map(()=>'<i></i>').join('')}</span><button class="car-b" data-d="1" aria-label="Photo suivante">›</button>`;g.append(nav);
  const D2=$$('.car-d i',nav),go=k=>{i=(k+F.length)%F.length;F.forEach((x,n)=>x.classList.toggle('on',n===i));D2.forEach((x,n)=>x.classList.toggle('on',n===i))};
  nav.addEventListener('click',e=>{const b=e.target.closest('.car-b');if(b)go(i+ +b.dataset.d)});
  g.tabIndex=0;g.setAttribute('aria-label','Photos du format, flèches gauche et droite pour changer');g.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
  let x0=null;g.addEventListener('pointerdown',e=>{x0=e.clientX});g.addEventListener('pointerup',e=>{if(x0!=null&&Math.abs(e.clientX-x0)>40)go(i+(e.clientX<x0?1:-1));x0=null});
  go(0)});
const f=$('.fst');if(f){const A=$$('.fy',f),len=A.length*(small?248:280)+(small?40:90),{w,st}=stage(f,len,0),t=gsap.timeline({scrollTrigger:st});
  if(sbW)w.classList.add('over');
  A.forEach((a,i)=>{const b=i*3.5,m=$('.mega',a),inf=$('.inf',a),g=$$('.gal',a),parts=[$('.say',inf),...$$('dl>*',inf),...$$('.zs li',inf),$('.sur',inf)].filter(Boolean);
   const dir=small?0:(i%2?-1:1),gi=$$('.gal img',a);gsap.set(parts,{opacity:0,x:-dir*40,y:small?24:0});gsap.set(m,{y:()=>(innerHeight-74-m.offsetHeight)/2});
   if(i){t.fromTo(a,{yPercent:102},{yPercent:0,duration:1,ease:'none'},b-1).to(A[i-1],{scale:.95,yPercent:-3,duration:1,ease:'none'},b-1)}
   t.to(m,{y:0,scale:small?.6:.48,duration:.7,ease:'power1.inOut'},b+.3)
    .fromTo(g,{x:()=>dir*innerWidth*.1,y:()=>small?innerHeight*.3:0,opacity:0,clipPath:'inset(12% 12% 12% 12% round 22px)'},{x:0,y:0,opacity:1,clipPath:'inset(0% 0% 0% 0% round 22px)',duration:.8,ease:'power3.out'},b+1)
    .fromTo(gi,{scale:1.18},{scale:1,duration:.9,ease:'power2.out'},b+1)
    .to(parts,{opacity:1,x:0,y:0,stagger:.04,duration:.4,ease:'power2.out'},b+1.25);});t.to({}, {duration:.95});

  /* le menu suit les pages blanches : Classique, puis Complet */
}
/* page conducteur : la photo part d'une carte et s'ouvre sur tout l'écran, uniquement en transform */
const dh=$('.dh'),rd=$('.rd');let dhW,rdW;
if(dh&&!small){const fg=$('.dhi',dh),tx=$('.dht',dh),t2=$('.dh2',dh),len=170,S=stage(dh,len,100),t=gsap.timeline({scrollTrigger:S.st});dhW=S.w;dhW.style.marginTop=-$('.bar').offsetHeight+'px';
  const B=()=>{const W=dh.offsetWidth,H=dh.offsetHeight,G=parseFloat(getComputedStyle(dh).paddingLeft),e=$('h1',dh),y=tx.offsetTop+e.offsetTop+e.offsetHeight+14,h=H-y-22,w=Math.min(h*W/H,W*.6);return {x:W-G-w,y,s:w/W}};
  gsap.set(fg,{transformOrigin:'0 0'});gsap.from($('h1',dh),{y:40,opacity:0,duration:.9,ease:'power3.out'});gsap.from(fg,{opacity:0,duration:.9});
  t.fromTo(fg,{x:()=>B().x,y:()=>B().y,scale:()=>B().s,borderRadius:()=>24/B().s},{x:0,y:0,scale:1,borderRadius:0,duration:1,ease:'power2.inOut'},0).to(tx,{y:-60,opacity:0,duration:.4,ease:'none'},0).fromTo(t2,{opacity:0},{opacity:1,duration:.3,ease:'none'},.75).to({}, {duration:.3});
  cover(dh,S.w,len)}
/* les six étapes : toute la liste est visible, le point descend la ligne et allume chaque étape */
if(rd&&!small){const tr=$('.rt',rd),L=$$('li',tr),dot=$('.rdd',tr),len=L.length*35,S=stage(rd,len,100),t=gsap.timeline({scrollTrigger:S.st}),Y=l=>l.offsetTop+l.offsetHeight/2-8;rdW=S.w;S.w.classList.add('over');
  gsap.set(L.slice(1),{opacity:.3});
  t.fromTo(dot,{y:()=>Y(L[0])},{y:()=>Y(L[L.length-1]),duration:1,ease:'none'},0);
  L.slice(1).forEach((l,i)=>t.to(l,{opacity:1,duration:.05},(i+1)/(L.length-1)-.05));t.to({}, {duration:.12});
  cover(rd,S.w,len)}
if(dh){lit(dhW||dh,-1,rdW||rd,'top 60px');lit('.sim','top 60px','.sim','bottom 60px')}
/* expertise : les quatre étapes arrivent l'une après l'autre ; la section reste en place pendant que la suivante passe par-dessus */
const nx=$('.nx');if(nx){const C=$$('.nx-c',nx);
  const chars=el=>{el.innerHTML=el.innerHTML.split('<br>').map(l=>`<span class="l">${l.split(' ').map(w=>`<span class="w">${[...w].map(c=>`<span class="ch">${c}</span>`).join('')}</span>`).join(' ')}</span>`).join('');return $$('.ch',el)};
  const ST=C.map(c=>({w:$('h3',c).textContent.trim().split(' ')[0],n:$('h3',c).textContent.trim(),s:($('.nx-s',c)||{}).textContent||''})),pad=i=>String(i+1).padStart(2,'0');
  /* Mots qui défilent : « Notre expertise » en grand, puis chaque étape prend sa place, à la même taille */
  /* Repères sur la voiture : la voiture du haut de page, chaque service s'allume à son endroit */
  /* Phrase manifeste : une seule idée, en grand, puis la liste de ce qu'on prend en charge */
  {nx.classList.add('xm');const box=document.createElement('div');box.className='xm-b';
   const L=small?['Vous apportez',"l'objectif.",'On construit','le reste.']:["Vous apportez l'objectif.",'On construit le reste.'];
   box.innerHTML=`<h2 class="xm-t" aria-label="Vous apportez l'objectif. On construit le reste.">${L.map((l,k)=>`<span class="l l${k}" aria-hidden="true">${l.split(' ').map(w=>`<span class="w">${[...w].map(c=>`<span class="ch">${c}</span>`).join('')}</span>`).join(' ')}</span>`).join('')}</h2><p class="xm-s"><span>Une seule campagne.</span><span>Plusieurs métiers coordonnés.</span></p>`;
   nx.append(box);const S=stage(box,110,0);AN.expertise=[S.w,110];const sub=$$('.xm-s>*',box);
   gsap.timeline({scrollTrigger:S.st}).fromTo($$('.ch',box),{yPercent:60,opacity:0},{yPercent:0,opacity:1,stagger:.015,duration:.35,ease:'power1.out'},0).fromTo(sub,{y:14,opacity:0},{y:0,opacity:1,stagger:.04,duration:.3,ease:'power2.out'},.55).to({}, {duration:.3});
   const drift={trigger:S.w,start:'top bottom',end:'bottom top',scrub:true,invalidateOnRefresh:true},dA=small?.03:.05,dB=small?.035:.06;
   $$('.xm-t .l',box).forEach((l,k)=>{const s=k%2?-1:1;gsap.fromTo(l,{x:()=>s*innerWidth*dA},{x:()=>-s*innerWidth*dB,ease:'none',scrollTrigger:drift})})}
}
/* application : uniquement des transformations et de l'opacité. L'étape active est en grand avec son exemple, les précédentes rétrécissent au-dessus */
const ax=$(`[data-sec=app]>[data-v="${D.app}"]`);if(ax){const st=$('.stg',ax),li=$$('.ro li',st),ps=$$('.ps',st),tp=$('.tap',st),spl=$('.spl',st),ttl=$('.ttl',st),n=ps.length,S=stage(st,n*90),t=gsap.timeline({scrollTrigger:S.st}),H=()=>small?0:$('b',li[0]).offsetHeight*.5+6;
  gsap.set(ps,{xPercent:i=>i?100:0});gsap.set(li,{opacity:0,y:small?0:40});
  /* l'application s'ouvre sur son logo, puis le titre laisse toute la place au parcours */
  t.to($('s',spl),{scaleX:1,duration:.85,ease:'none'},0).to(spl,{opacity:0,duration:.2},.85).to(ttl,{opacity:0,y:-50,duration:.25,ease:'power1.in'},.85).to(li[0],{opacity:1,y:0,duration:.3},1.12);
  for(let i=1;i<n;i++){const o=i+1.1;t.fromTo(tp,{opacity:0,scale:1.5},{opacity:1,scale:1,duration:.12},o-.16).to(tp,{opacity:0,scale:.7,duration:.1},o-.03).to(ps[i-1],{xPercent:-28,opacity:.35,duration:.45,ease:'power2.inOut'},o).to(ps[i],{xPercent:0,duration:.45,ease:'power2.inOut'},o);
   if(small)t.to(li[i-1],{opacity:0,duration:.2},o).to(li[i],{opacity:1,duration:.3},o+.1);
   else t.fromTo(li[i],{y:()=>(i-1)*H()+40,opacity:0},{y:()=>i*H(),opacity:1,duration:.3},o+.1).to($('.det',li[i-1]),{opacity:0,duration:.2},o).to($('b',li[i-1]),{scale:.5,opacity:.5,duration:.3},o+.05)}
  t.to({}, {duration:.4});
  if(D.app==='1')lit(S.w,'top 60px',S.w,'bottom 60px')}
/* pages de texte : la barre arrive, le titre monte ligne par ligne, puis chaque partie se dévoile au défilement */
{const lg=$('.lgl');if(lg){gsap.timeline({defaults:{ease:'power3.out'}})
  .from('.bar .logo',{y:-14,opacity:0,duration:.6}).from('.links a',{y:-14,opacity:0,duration:.5,stagger:.06},'-=.4').from('.acts>*',{opacity:0,duration:.7},'-=.4')
  .from($$('.lgl-t .ln>span',lg),{yPercent:140,duration:1,stagger:.12,ease:'power4.out'},.15).from($$('.lgl-h>p,.nf-a',lg),{y:24,opacity:0,duration:.7,stagger:.1},.55);
 $$('section',lg).forEach(s=>{const h=$('h2',s);if(!h)return;h.innerHTML=`<span class="mk"><span>${h.innerHTML}</span></span>`;
  gsap.timeline({scrollTrigger:{trigger:s,start:'top 92%',end:'top 58%',scrub:.6}}).from($('.mk>span',h),{yPercent:140,duration:1,ease:'power4.out'},0).from([...s.children].filter(k=>k!==h),{y:24,opacity:0,duration:.8,stagger:.1,ease:'power3.out'},.3)})}}
/* bloc final : sticky jusqu'au bout, le footer vient se poser dessus sans le cacher entièrement */
const jw=$('.jnw,.lgl-m'),sj=()=>{if(!jw)return;/* pages de texte : la fin du texte se fige au-dessus de la place que prendra le pied de page, qui monte sans la cacher */const x=jw.classList.contains('lgl-m')?Math.min(innerHeight*.6,($('footer')||{offsetHeight:0}).offsetHeight):0;jw.style.top=Math.min(0,innerHeight-jw.offsetHeight-x)+'px'};sj();addEventListener('resize',sj);
if($('.endw .cta'))gsap.to('.endw .cta',{scale:.95,ease:'none',scrollTrigger:{trigger:'footer',start:'top bottom',end:'max',scrub:true}});
{const ct=$('.cta:not(.jn)');if(ct&&$('.tt',ct)){gsap.timeline({scrollTrigger:{trigger:ct,start:'top 70%',end:'top 22%',scrub:.6}}).from($$('.tt .mk>span',ct),{yPercent:140,duration:1,stagger:.14,ease:'power4.out'},0).from($$(':scope>p,.ct2>*',ct),{y:24,opacity:0,duration:.7,stagger:.08,ease:'power3.out'},.4)}}
/* haut de page : la voiture glisse un peu quand on quitte l'écran */
if($('.h1g .art img')&&!small)gsap.to('.h1g .art img',{xPercent:-7,ease:'none',scrollTrigger:{trigger:'.h1g',start:'top top',end:'bottom top',scrub:true}});
$$('.sb .big,.sb .eye,.ft').forEach(x=>gsap.from(x,{y:30,opacity:0,duration:.7,ease:'power3.out',scrollTrigger:{trigger:x,start:'top 88%'}}));
const anY=h=>{if(!h)return null;const a=AN[h];if(a)return a[0].getBoundingClientRect().top+scrollY+innerHeight*a[1]/100*.92;
  let el=document.getElementById(h);if(!el)return null;if(el.dataset.sec&&el.firstElementChild)el=el.firstElementChild;
  const box=el.closest('.dv-tlw,.stk'),bar=($('.bar')||{offsetHeight:0}).offsetHeight,room=innerHeight-bar;
  if(box)return Math.max(0,box.getBoundingClientRect().top+scrollY);
  /* on centre le contenu visible de la section (sans les transformations d'animation), pas sa boîte */
  const K=[...el.children].filter(k=>k.offsetHeight&&getComputedStyle(k).display!=='none');
  const pos=k=>{const r=k.getBoundingClientRect(),m=new DOMMatrixReadOnly(getComputedStyle(k).transform);return [r.top-m.m42,r.top-m.m42+k.offsetHeight]};
  let t,bt;if(K.length){const P=K.map(pos);t=Math.min(...P.map(p=>p[0]));bt=Math.max(...P.map(p=>p[1]))}else{const r=el.getBoundingClientRect();t=r.top;bt=r.bottom}
  const ch=bt-t;return Math.max(0,t+scrollY-bar-(ch<room?(room-ch)/2:16))};
document.addEventListener('click',e=>{const a=e.target.closest('a[href*="#"]');if(!a)return;const u=new URL(a.href,location.href);if(u.pathname!==location.pathname)return;const y=anY(u.hash.slice(1));if(y==null)return;e.preventDefault();scrollTo({top:y,behavior:'instant'});history.replaceState(null,'',u.hash)});
/* téléphone : même écart partout, y compris autour des écrans fixes (on retire le vide déjà présent dans le volet ou la carte) */
const gp=()=>{if(!small)return;const G=innerHeight*.2,bar=$('.bar').offsetHeight,
  box=(root,L)=>{let mn=1e9,mx=0;L.filter(k=>k.offsetHeight).forEach(k=>{let y=0,e=k;while(e&&e!==root){y+=e.offsetTop;e=e.offsetParent}mn=Math.min(mn,y);mx=Math.max(mx,y+k.offsetHeight)});return [mn,root.offsetHeight-mx]};
  const pr=$('.pr'),c1=$('.cs .cp'),ob=$('.ob'),F=$$('.fst .fy');
  if(pr&&c1)pr.style.paddingBottom=Math.max(12,Math.round(G-(box(c1,$$('.it',c1))[0]-bar)))+'px';
  if(ob&&F.length){const f=F[F.length-1];ob.style.paddingTop=Math.max(12,Math.round(G-box(f,$$('*',f).filter(k=>!k.children.length))[1]))+'px'}};
gp();
addEventListener('load',()=>{sj();gp();ScrollTrigger.refresh();const y=anY(location.hash.slice(1));if(y!=null)setTimeout(()=>{scrollTo({top:anY(location.hash.slice(1)),behavior:'instant'})},60)});if(document.fonts)document.fonts.ready.then(()=>{sj();gp();ScrollTrigger.refresh()});
})();
