
// x-connector: 親要素の中に矢印付きの線を描く
document.querySelectorAll('x-connector').forEach(c=>{
  const p=c.parentElement, ns='http://www.w3.org/2000/svg';
  const [x1,y1,x2,y2]=['x1','y1','x2','y2'].map(k=>+c.getAttribute(k));
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('style','position:absolute;left:0;top:0;overflow:visible;pointer-events:none');
  svg.setAttribute('width',p.offsetWidth||1);svg.setAttribute('height',p.offsetHeight||1);
  const a=Math.atan2(y2-y1,x2-x1),L=14;
  svg.innerHTML=`<line x1="${x1}" y1="${y1}" x2="${x2-Math.cos(a)*L}" y2="${y2-Math.sin(a)*L}" stroke="#5A6068" stroke-width="3"/>
  <path d="M ${x2} ${y2} L ${x2-L*Math.cos(a-0.45)} ${y2-L*Math.sin(a-0.45)} L ${x2-L*Math.cos(a+0.45)} ${y2-L*Math.sin(a+0.45)} Z" fill="#5A6068"/>`;
  p.appendChild(svg);
});
// ページ番号
document.querySelectorAll('section').forEach((s,i)=>{const n=s.querySelector('.pno');if(n&&document.body.classList.contains('deckpage'))n.style.setProperty('--n',i+1)});
// 画面幅に合わせて縮小
function fit(){document.querySelectorAll('.wrap').forEach(w=>{const k=Math.min(window.innerWidth*0.96/1920,(window.innerHeight-20)/1080*1.0);w.style.width=1920*k+'px';w.style.height=1080*k+'px';w.firstElementChild.style.transform=`scale(${k})`})}
if(document.querySelector('.wrap')){fit();addEventListener('resize',fit)}else{document.body.classList.add('single')}
// キー操作：←→/PageUp/PageDown で前後、N で読み上げ原稿の表示切り替え、F で全画面
let cur=0;const ws=[...document.querySelectorAll('.wrap')];
function go(i){if(!ws.length)return;cur=Math.max(0,Math.min(ws.length-1,i));ws[cur].scrollIntoView({block:'center'})}
addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){e.preventDefault();go(cur+1)}
 else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(cur-1)}
 else if(e.key==='n'||e.key==='N')document.body.classList.toggle('notes')
 else if(e.key==='f'||e.key==='F')document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen()});
addEventListener('scroll',()=>{let best=0,bd=1e9;ws.forEach((w,i)=>{const d=Math.abs(w.getBoundingClientRect().top+w.offsetHeight/2-innerHeight/2);if(d<bd){bd=d;best=i}});cur=best},{passive:true});
