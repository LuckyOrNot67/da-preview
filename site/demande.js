/* Page demande : le titre monte ligne par ligne, puis le texte, les étapes et le formulaire arrivent. */
(()=>{if(!window.gsap||!document.documentElement.classList.contains('mo'))return;
const $$=s=>[...document.querySelectorAll(s)];
gsap.timeline({defaults:{ease:'power3.out'}})
 .from($$('.dq-t .ln>span'),{yPercent:140,duration:1,stagger:.12,ease:'power4.out'},.1)
 .from($$('.dq-l,.dq-n li'),{y:24,opacity:0,duration:.7,stagger:.08},.5)
 .from('.dq-f',{y:60,opacity:0,duration:.9},.35);
})();

/* Sur téléphone : le formulaire se remplit étape par étape */
(()=>{const f=document.querySelector('.dq-f');if(!f||!matchMedia('(max-width:760px)').matches)return;
const $=s=>f.querySelector(s),fd=id=>{const x=f.querySelector('#'+id);return x&&x.closest('.fd')};
const S=[['Qui êtes-vous ?',[fd('name'),fd('company')]],['Comment vous joindre ?',[fd('email'),fd('phone')]],['Votre campagne',[fd('zones'),$('.dq-o')]],['Votre projet',[fd('message'),$('.ck'),$('[type=submit]'),$('[data-st]')]]];
const all=S.flatMap(s=>s[1]).filter(Boolean);f.classList.add('steps');
const head=document.createElement('div');head.className='stp-h';head.innerHTML='<p class="stp-n"></p><p class="stp-t"></p><span class="stp-b"><i></i></span>';f.prepend(head);
const nav=document.createElement('div');nav.className='stp-nav';nav.innerHTML='<button type="button" class="btn gh stp-p">Retour</button><button type="button" class="btn stp-x">Suivant</button>';f.append(nav);
const ok=x=>{const i=x.querySelector('input:not([type=radio]):not([type=checkbox]),textarea');if(!i||!i.required)return true;const v=i.value.trim(),e=x.querySelector('.er');
 const m=!v?'Ce champ est obligatoire.':(i.type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v))?'Vérifiez votre adresse e-mail.':'';if(e)e.textContent=m;i.setAttribute('aria-invalid',!!m);return !m};
let k=0;const show=n=>{k=n;all.forEach(x=>x.classList.toggle('stp-on',S[k][1].includes(x)));head.querySelector('.stp-n').textContent=`Étape ${k+1} sur ${S.length}`;head.querySelector('.stp-t').textContent=S[k][0];
 head.querySelector('.stp-b i').style.transform=`scaleX(${(k+1)/S.length})`;nav.querySelector('.stp-p').style.visibility=k?'visible':'hidden';nav.querySelector('.stp-x').hidden=k===S.length-1;const sb=f.querySelector('[type=submit]');if(k===S.length-1)nav.append(sb);else if(sb.parentNode===nav)f.insertBefore(sb,nav);
 const first=S[k][1][0]&&S[k][1][0].querySelector('input,textarea');if(first&&n)first.focus({preventScroll:true})};
nav.querySelector('.stp-x').addEventListener('click',()=>{if(S[k][1].filter(Boolean).every(ok))show(k+1)});
nav.querySelector('.stp-p').addEventListener('click',()=>show(k-1));
f.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&k<S.length-1){e.preventDefault();nav.querySelector('.stp-x').click()}});
show(0)})();
/* cette page garde ses propres animations : on coupe celles du reste du site */
document.documentElement.classList.remove('mo');
