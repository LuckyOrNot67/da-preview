/* Menu mobile : deux traits qui deviennent une croix ; la page de menu se déroule depuis le haut, les liens arrivent l'un après l'autre, deux boutons en bas. */
(()=>{
const old=document.querySelector('[data-menu]'),sn=document.querySelector('[data-sheet]');if(!old||!sn)return;
const mb=old.cloneNode(false);old.replaceWith(mb);
mb.classList.add('burg');mb.setAttribute('aria-label','Ouvrir le menu');mb.innerHTML='<i></i><i></i>';
sn.classList.add('sh2');const A=[...sn.querySelectorAll('a')],cta=A.slice(-2),nav=A.slice(0,-2);
const base=(document.currentScript&&document.currentScript.src||'').replace(/menu\.js.*$/,'');
const top=document.createElement('nav');top.className='sh-nav';nav.forEach((a,i)=>{a.style.setProperty('--i',i);top.append(a)});
const fig=document.createElement('figure');fig.className='sh-car';fig.innerHTML=`<img src="${base}img/hero.webp" alt="" width="2600" height="1188">`;fig.style.setProperty('--i',nav.length);
const bt=document.createElement('div');bt.className='sh-cta';cta.forEach((a,i)=>{a.classList.add('btn');if(i)a.classList.add('gh');bt.append(a)});bt.style.setProperty('--i',nav.length+1);
sn.replaceChildren(top,fig,bt);
const set=o=>{sn.classList.toggle('open',o);mb.classList.toggle('x',o);mb.setAttribute('aria-expanded',o);mb.setAttribute('aria-label',o?'Fermer le menu':'Ouvrir le menu');sn.inert=!o};
sn.inert=true;['touchmove','wheel'].forEach(t=>sn.addEventListener(t,e=>e.preventDefault(),{passive:false}));
mb.addEventListener('click',()=>set(!sn.classList.contains('open')));
sn.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&sn.classList.contains('open')){set(false);mb.focus()}});
addEventListener('resize',()=>{if(innerWidth>1000&&sn.classList.contains('open'))set(false)});
})();
