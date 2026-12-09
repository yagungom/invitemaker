// 메이커 화면 동작: 편집, 미리보기, 사진·영상, 로그인, 저장, 요금제·결제, 참석 응답
{
const {T,PAL,PLANS,planOf,kWhen,E,pal,inv,shareOf,copy,bind,HERO,ytId,okUrl}=Invite;
const $=id=>document.getElementById(id);
const KEY='invite-maker-v3',MAXP=40;
const PRICE={basic:9900,premium:19900,meetup:2900,extend:3900};
const INFO={basic:'사진 15장 · 참석 응답 · 행사일 + 30일 · 로고 없음',premium:'사진 40장 · 영상 · 참석 응답과 엑셀 · 행사일 + 1년',meetup:'사진 5장 · 참석 응답 · 행사일 + 7일',extend:'지금 기간에서 180일 더 보여요'};
const NAME={basic:'베이직',premium:'프리미엄',meetup:'모임',extend:'기간 연장'};
const def=t=>Object.fromEntries(T[t].F.map(f=>[f[0],f[2]]));
const won=n=>n.toLocaleString('ko-KR')+'원';

// ── 상태 ──
let st={t:'wedding',pal:{},data:{},media:{},remote:{},owner:null};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&T[s.t])st={t:s.t,pal:s.pal||{},data:s.data||{},media:s.media||{},remote:s.remote||{},owner:s.owner||null}}catch(e){}
for(const k in T){
 st.data[k]={...def(k),...(st.data[k]||{})};
 if(!(st.pal[k]>=0&&st.pal[k]<PAL[k].length))st.pal[k]=0;
 const m=st.media[k]||{};
 st.media[k]={cover:m.cover==='photo'?'photo':'art',photos:(m.photos||[]).filter(p=>p&&okUrl(p.url)&&!p.url.startsWith('blob:')),video:m.video&&!m.video.local?m.video:null};
 st.remote[k]=st.remote[k]&&st.remote[k].id?st.remote[k]:null;
}
const persist=()=>{try{const o={t:st.t,pal:st.pal,data:st.data,remote:st.remote,owner:st.owner,media:{}};
 for(const k in st.media){const m=st.media[k];o.media[k]={cover:m.cover,photos:m.photos.filter(p=>!p.local).map(p=>({url:p.url})),video:m.video&&!m.video.local?{kind:m.video.kind,url:m.video.url,name:m.video.name}:null}}
 localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
const M=()=>st.media[st.t];
const R=()=>st.remote[st.t];
const plan=()=>{const r=R();return r&&PLANS[r.plan]?r.plan:planOf(st.t)};
const busy=()=>M().photos.some(p=>p.busy)||!!(M().video&&M().video.busy);
const note=t=>{$('mdMsg').textContent=t};
const pmsg=t=>{$('pubMsg').textContent=t};
let products=null;

// ── 미리보기 ──
const paintShare=()=>{const t=st.t,d=st.data[t],p=pal(t,st.pal[t]),[a,b]=shareOf(t,d),m=Invite.media(M());
 $('shT').textContent=a;$('shD').textContent=b;const th=$('shTh');th.style.cssText=Invite.vars(t,p);
 th.innerHTML=m.cover==='photo'?`<img src="${E(m.photos[0])}" alt="">`:HERO[t]()};
const render=top=>{const t=st.t,s=$('scr'),y=s.scrollTop,old=s.querySelector('.inv video,.inv .yt'),P=PLANS[plan()];
 s.innerHTML=inv(t,st.data[t],pal(t,st.pal[t]),M(),'preview',{rsvp:P.rsvp,branding:P.branding});
 const nu=s.querySelector('.inv video,.inv .yt');if(old&&nu&&old.outerHTML===nu.outerHTML)nu.replaceWith(old);
 s.scrollTop=top?0:y;paintShare()};
let tm=0;const later=()=>{clearTimeout(tm);tm=setTimeout(()=>render(),150)};

// ── 편집 패널 ──
const chips=()=>{$('types').innerHTML=Object.entries(T).map(([k,v])=>`<button class=chip type=button data-t=${k} aria-pressed=${k===st.t}>${v.n}</button>`).join('')};
const paintCover=()=>{const m=M();if(!m.photos.length)m.cover='art';
 $('cover').innerHTML=[['art','그림'],['photo','대표 사진']].map(([k,l])=>`<button type=button class=op data-c=${k} aria-pressed=${m.cover===k}${k==='photo'&&!m.photos.length?' disabled title="사진을 먼저 넣어 주세요"':''}>${l}</button>`).join('')};
const buildForm=()=>{const C=T[st.t],d=st.data[st.t];$('edT').textContent=`${C.n} 정보`;
 $('pal').innerHTML=PAL[st.t].map((p,i)=>`<button type=button class=sw data-i=${i} aria-pressed=${i===st.pal[st.t]}><i style="background:linear-gradient(135deg,${p[1]} 50%,${p[3]} 50%)"></i>${p[0]}</button>`).join('');
 $('form').innerHTML=C.F.map(([k,l,,f=''])=>{const id='f-'+k,v=E(d[k]),wide=/w|ta/.test(f)?' w':'';
  const el=f==='ta'?`<textarea id=${id} data-k=${k}>${v}</textarea>`:`<input id=${id} data-k=${k} type="${f.startsWith('dt')?'datetime-local':f==='d'?'date':'text'}" value="${v}">`;
  return `<div class="fld${wide}"><label for=${id}>${l}</label>${el}</div>`}).join('');
 $('rsP').hidden=!C.rsvp;$('rsSum').innerHTML='';$('rsTbl').hidden=true;$('csvR').hidden=true;$('rsMsg').textContent=''};
const paintMedia=()=>{const m=M(),P=PLANS[plan()];
 $('phCount').textContent=`${m.photos.length} / ${MAXP}`;
 $('mdPlan').textContent=P.photos?`지금 요금제(${P.n})에선 손님 화면에 사진이 ${P.photos}장까지 보여요.${P.video?'':' 영상은 프리미엄에서 보여요.'}`:`지금 요금제(${P.n})에선 손님 화면에 사진과 영상이 안 보여요. 넣어 두고 미리보기로 확인한 뒤, 결제하면 바로 보여요.`;
 $('thumbs').innerHTML=m.photos.map((p,i)=>`<div class="tb${p.busy?' busy':''}"><img src="${E(p.url)}" alt="사진 ${i+1}">${i===0?'<span class=cv>대표</span>':''}<div class=tbb>${i?`<button type=button data-a=first data-i=${i}>대표로</button>`:''}<button type=button data-a=del data-i=${i}>삭제</button></div></div>`).join('');
 const v=m.video;
 $('vInfo').innerHTML=v?`<span>${v.busy?'올리는 중: ':''}${v.kind==='yt'?'유튜브 영상':E(v.name||'영상 파일')}</span><button type=button class=btn data-vdel=1>영상 빼기</button>`:'<span class=hint style="margin:0">아직 영상이 없어요.</span>';
 paintCover()};

// ── 계정 ──
const paintAcct=()=>{const a=$('acct');
 if(!Store.online){a.innerHTML='';return}
 if(Store.user){a.innerHTML=`<span class=who></span><button class=btn type=button id=mineBtn>내 초대장</button><button class=btn type=button id=outBtn>로그아웃</button>`;a.querySelector('.who').textContent=`${Store.userName()}님`}
 else a.innerHTML=`${Store.providers.kakao?'<button class="btn kakao" type=button id=kakaoBtn>카카오로 시작하기</button>':''}<input id=emIn type=email placeholder="이메일 주소" aria-label="이메일 주소" autocomplete=email><button class=btn type=button id=emBtn>로그인 링크 받기</button><span class=hint id=acMsg style="margin:0;flex-basis:100%"></span>`};
$('acct').addEventListener('click',async e=>{const id=e.target.id;
 try{
  if(id==='kakaoBtn')await Store.signInKakao();
  if(id==='emBtn'){const em=$('emIn').value.trim();if(!/^\S+@\S+\.\S+$/.test(em)){$('acMsg').textContent='이메일 주소를 확인해 주세요.';return}await Store.signInEmail(em);$('acMsg').textContent=`${em} 로 로그인 링크를 보냈어요. 메일의 링크를 이 브라우저에서 열어 주세요.`}
  if(id==='outBtn')await Store.signOut();
  if(id==='mineBtn')openMine();
 }catch(err){const m=$('acMsg');if(m)m.textContent='로그인하지 못했어요. '+err.message;else pmsg(err.message)}});

// ── 요금제 ──
const offers=()=>{const t=st.t,p=plan();if(!R())return[];if(t==='funeral')return['extend'];
 const rank={free:0,memorial:0,basic:1,meetup:1,premium:2},up=(t==='meetup'?['meetup','premium']:['basic','premium']).filter(c=>rank[c]>rank[p]);
 if(p!=='free')up.push('extend');return up};
const priceOf=c=>{const f=code=>{const x=products&&products.find(q=>q.code===code);return x?x.price:PRICE[code]};
 const cur=Object.keys(NAME).find(k=>k!=='extend'&&k===plan());const full=f(c);return{full,pay:c!=='extend'&&cur?full-f(cur):full}};
const paintPlan=()=>{const r=R(),p=plan(),P=PLANS[p],box=$('planBox');
 let h=`<div class=pnow><b>${E(P.n)}</b>`;
 if(!r)h+=`<span>저장하면 ${st.t==='funeral'?'무료 부고가 만들어져요 (발인일 + 7일)':'무료 초대장이 만들어져요. 무료는 만든 날부터 3일만 보이고 사진·영상·참석 응답이 빠져요.'}</span>`;
 else h+=r.expired?`<span class=ex>${E(kWhen(r.expires_at))}에 기간이 끝났어요</span>`:`<span>${E(kWhen(r.expires_at))}까지 보여요 · ${E(P.days)}</span>`;
 h+='</div>';
 const list=r?offers():(st.t==='funeral'?[]:st.t==='meetup'?['meetup','premium']:['basic','premium']);
 if(list.length)h+=`<div class=offers>${list.map(c=>{const pr=priceOf(c);return `<div class=offer><h3>${NAME[c]}${c!=='extend'&&pr.pay!==pr.full?' 업그레이드':''}</h3><p class=pr>${won(pr.pay)}${pr.pay!==pr.full?`<s>${won(pr.full)}</s>`:''}</p><p>${INFO[c]}</p><button class="btn pri" type=button data-buy=${c}>결제하기</button></div>`}).join('')}</div>`;
 box.innerHTML=h;
 $('pvNote').textContent=`손님 화면 기준: ${P.n} 요금제${P.rsvp?'':' · 참석 응답 없음'}${P.photos?` · 사진 ${P.photos}장까지`:' · 사진·영상 안 보임'}${P.branding?' · 하단 로고 표시':''}`};
const paintLinks=()=>{const r=R();$('links').hidden=!r;$('save').textContent=r?'수정 내용 저장':'저장하고 링크 만들기';
 if(r){$('lkGuest').value=guestUrl(r.id);$('openGuest').href=guestUrl(r.id)}};
const guestUrl=id=>new URL('view.html?id='+encodeURIComponent(id),location.href).href;
const all=top=>{chips();buildForm();paintMedia();paintPlan();paintLinks();render(top)};
const setView=v=>{document.body.dataset.view=v;$('vPrev').setAttribute('aria-pressed',v==='preview');$('vEdit').setAttribute('aria-pressed',v==='edit')};

// ── 편집 이벤트 ──
$('types').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;st.t=b.dataset.t;persist();all(true);pmsg('');note('')});
$('pal').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;st.pal[st.t]=+b.dataset.i;persist();buildForm();render()});
$('cover').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b||b.disabled)return;M().cover=b.dataset.c;persist();paintCover();render(true)});
$('form').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;st.data[st.t][k]=e.target.value;persist();later()});
$('form').addEventListener('submit',e=>e.preventDefault());
$('reset').addEventListener('click',()=>{st.data[st.t]=def(st.t);persist();buildForm();render(true)});
$('clear').addEventListener('click',()=>{st.data[st.t]=Object.fromEntries(T[st.t].F.map(f=>[f[0],'']));persist();buildForm();render(true)});
$('vPrev').addEventListener('click',()=>setView('preview'));
$('vEdit').addEventListener('click',()=>setView('edit'));

// ── 사진 ──
const canUpload=()=>Store.online&&!!Store.user;
$('phIn').addEventListener('change',async e=>{const files=[...e.target.files];e.target.value='';const t=st.t,m=M(),room=MAXP-m.photos.length;
 if(room<=0){note(`사진은 ${MAXP}장까지 넣을 수 있어요.`);return}
 note(files.length>room?`${MAXP}장까지만 들어가서 앞의 ${room}장만 넣었어요.`:canUpload()?'':Store.online?'로그인 전이라 사진은 이 화면에서만 보여요. 로그인하면 저장돼요.':'데모 모드라 사진은 이 화면에서만 보이고, 새로고침하면 사라져요.');
 for(const f of files.slice(0,room)){
  const blob=await Store.shrink(f);if(!blob){note('읽을 수 없는 사진이 있어요. JPG나 PNG로 넣어 주세요.');continue}
  const item={url:URL.createObjectURL(blob),local:true,busy:canUpload()};m.photos.push(item);
  if(st.t===t){paintMedia();render()}
  if(!item.busy)continue;
  try{const u=await Store.upload(blob,'jpg');URL.revokeObjectURL(item.url);item.url=u;item.local=false}
  catch(err){m.photos.splice(m.photos.indexOf(item),1);note('사진을 올리지 못했어요. '+err.message)}
  item.busy=false;persist();if(st.t===t){paintMedia();render()}
 }});
$('thumbs').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const m=M(),i=+b.dataset.i,[p]=m.photos.splice(i,1);
 if(b.dataset.a==='first')m.photos.unshift(p);else if(p&&p.local)URL.revokeObjectURL(p.url);
 persist();paintMedia();render()});

// ── 영상 ──
$('vk').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const yt=b.dataset.k==='yt';$('vYt').hidden=!yt;$('vFile').hidden=yt;
 $('vk').querySelectorAll('[data-k]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
$('vdIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const t=st.t,m=M();
 if(!/^video\/(mp4|webm|quicktime)$/.test(f.type)){note('MP4, WebM, MOV 영상만 넣을 수 있어요.');return}
 if(f.size>Store.MAX_VIDEO){note(`영상이 ${Math.round(f.size/1048576)}MB예요. 50MB 이하만 올릴 수 있으니, 긴 영상은 유튜브 링크로 넣어 주세요.`);return}
 if(m.video&&m.video.local)URL.revokeObjectURL(m.video.url);
 const v={kind:'file',url:URL.createObjectURL(f),name:f.name,local:true,busy:canUpload()};m.video=v;paintMedia();render();
 if(!v.busy){note(Store.online?'로그인 전이라 영상은 이 화면에서만 보여요.':'데모 모드라 영상은 이 화면에서만 보여요.');return}
 note('영상을 올리는 중이에요. 크기에 따라 1분 넘게 걸릴 수 있어요.');
 try{const ext=f.type==='video/webm'?'webm':f.type==='video/quicktime'?'mov':'mp4',u=await Store.upload(f,ext);if(m.video===v){URL.revokeObjectURL(v.url);v.url=u;v.local=false}note('영상을 올렸어요.')}
 catch(err){if(m.video===v)m.video=null;note('영상을 올리지 못했어요. '+err.message)}
 v.busy=false;persist();if(st.t===t){paintMedia();render()}});
$('ytSet').addEventListener('click',()=>{const u=$('ytIn').value.trim();if(!ytId(u)){note('유튜브 영상 주소를 확인해 주세요. 예: https://youtu.be/영상ID');return}
 const m=M();if(m.video&&m.video.local)URL.revokeObjectURL(m.video.url);m.video={kind:'yt',url:u};$('ytIn').value='';persist();paintMedia();render();note('유튜브 영상을 넣었어요.')});
$('vInfo').addEventListener('click',e=>{if(!e.target.closest('[data-vdel]'))return;const m=M();if(m.video&&m.video.local)URL.revokeObjectURL(m.video.url);m.video=null;persist();paintMedia();render();note('')});

// ── 저장 ──
const content=()=>{const m=M();return{pal:st.pal[st.t],fields:st.data[st.t],media:{cover:m.cover,photos:m.photos.filter(p=>!p.local&&!p.busy).map(p=>p.url),video:m.video&&!m.video.local&&!m.video.busy?{kind:m.video.kind,url:m.video.url}:null}}};
const keep=r=>({id:r.id,plan:r.plan,expires_at:r.expires_at,expired:!!r.expired});
const needLogin=()=>{if(!Store.online){pmsg('아직 서버(Supabase)가 연결되지 않아 저장할 수 없어요. README의 "서버 연결" 순서대로 js/config.js를 채우면 돼요.');return true}
 if(!Store.user){pmsg('위쪽에서 로그인하면 저장하고 링크를 만들 수 있어요.');$('acct').scrollIntoView({behavior:'smooth',block:'center'});return true}return false};
const saveNow=async()=>{const t=st.t,r=R(),x=await Store.save(r&&r.id,t,content());st.remote[t]=keep(x);st.owner=Store.user.id;persist();paintPlan();paintLinks();paintMedia();render();return x};
$('save').addEventListener('click',async()=>{if(needLogin())return;
 if(busy()){pmsg('사진이나 영상을 올리는 중이에요. 끝나면 다시 눌러 주세요.');return}
 const had=!!R(),b=$('save');b.disabled=true;pmsg('저장하는 중이에요…');
 try{await saveNow();pmsg(had?'수정한 내용을 저장했어요. 손님 링크는 그대로예요.':'링크를 만들었어요. 손님에게 보내 주세요.')}
 catch(err){pmsg('저장하지 못했어요. '+err.message)}
 b.disabled=false});
$('newInv').addEventListener('click',()=>{st.remote[st.t]=null;persist();paintPlan();paintLinks();paintMedia();render();pmsg('다음에 저장하면 새 초대장과 새 링크가 만들어져요. 이전 초대장은 "내 초대장"에서 다시 열 수 있어요.')});
const shareText=()=>{const [a,b]=shareOf(st.t,st.data[st.t]),r=R();return `${a}\n${b}${r?'\n'+guestUrl(r.id):''}`};
$('cpTxt').addEventListener('click',()=>copy(shareText(),$('pubMsg'),'공유 문구를 복사했어요.'));
$('cpGuest').addEventListener('click',()=>copy($('lkGuest').value,$('pubMsg'),'손님용 링크를 복사했어요.'));
$('shareBtn').addEventListener('click',async()=>{const r=R();if(!r)return;const [a]=shareOf(st.t,st.data[st.t]);
 if(navigator.share){try{await navigator.share({title:a,text:a,url:guestUrl(r.id)});return}catch(err){if(err.name==='AbortError')return}}
 copy(shareText(),$('pubMsg'),'공유 문구와 링크를 복사했어요. 카톡 대화방에 붙여 넣으세요.')});

// ── 결제 ──
$('planBox').addEventListener('click',async e=>{const b=e.target.closest('[data-buy]');if(!b)return;const code=b.dataset.buy;
 if(needLogin())return;
 if(!Store.canPay){pmsg('결제 키가 아직 설정되지 않았어요. README의 "결제 설정"을 따라 js/config.js에 TOSS_CLIENT_KEY를 넣어 주세요.');return}
 if(busy()){pmsg('사진이나 영상을 올리는 중이에요. 끝나면 다시 눌러 주세요.');return}
 b.disabled=true;pmsg('결제를 준비하는 중이에요…');
 try{await saveNow();const o=await Store.createOrder(R().id,code);
  try{sessionStorage.setItem('invite-pay',JSON.stringify({t:st.t,id:R().id}))}catch(_){}
  await Store.pay(o);
 }catch(err){pmsg(err&&err.code==='USER_CANCEL'?'결제를 취소했어요.':'결제를 시작하지 못했어요. '+(err.message||err))}
 b.disabled=false});

// ── 내 초대장 ──
const openMine=async()=>{$('ov').hidden=false;$('mineList').innerHTML='';$('mineMsg').textContent='불러오는 중이에요…';
 try{const list=await Store.mine()||[];
  $('mineMsg').textContent=list.length?'':'아직 저장한 초대장이 없어요.';
  $('mineList').innerHTML=list.map((x,i)=>{const P=PLANS[x.plan]||PLANS.free,title=shareOf(x.type,(x.content&&x.content.fields)||{})[0];
   return `<div class=mi><div><b>${E(title)}</b><span>${E(T[x.type]?T[x.type].n:x.type)} · ${E(P.n)} · ${x.expired?'기간 끝남':E(kWhen(x.expires_at))+'까지'}</span></div><button class=btn type=button data-open=${i}>열기</button></div>`}).join('');
  $('mineList').onclick=e=>{const b=e.target.closest('[data-open]');if(!b)return;const x=list[+b.dataset.open];if(!T[x.type])return;const t=x.type,c=x.content||{},mm=c.media||{};
   st.t=t;st.data[t]={...def(t),...(c.fields||{})};st.pal[t]=PAL[t][c.pal]?c.pal:0;
   st.media[t]={cover:mm.cover==='photo'?'photo':'art',photos:(mm.photos||[]).filter(okUrl).map(url=>({url})),video:mm.video||null};
   st.remote[t]=keep(x);st.owner=Store.user.id;persist();all(true);$('ov').hidden=true;pmsg('"내 초대장"에서 불러왔어요.')};
 }catch(err){$('mineMsg').textContent='불러오지 못했어요. '+err.message}};
$('ovClose').addEventListener('click',()=>{$('ov').hidden=true});
$('ov').addEventListener('click',e=>{if(e.target===$('ov'))$('ov').hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('ov').hidden)$('ov').hidden=true});

// ── 참석 응답 ──
let rows=[];
const when=s=>{const d=new Date(s);return isNaN(d)?'':`${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
$('loadR').addEventListener('click',async()=>{const out=$('rsMsg'),r=R();
 if(!Store.online){out.textContent='서버를 연결하면 손님 응답이 여기에 모여요.';return}
 if(!Store.user){out.textContent='로그인하면 응답을 볼 수 있어요.';return}
 if(!r){out.textContent='먼저 저장하고 링크를 만들어 주세요.';return}
 if(!PLANS[plan()].rsvp){out.textContent='참석 응답은 베이직 요금제부터 받을 수 있어요.';return}
 out.textContent='불러오는 중이에요…';
 try{rows=await Store.list(r.id)||[];const yes=rows.filter(x=>x.attending),ppl=yes.reduce((s,x)=>s+(x.party_size||1),0);
  $('rsSum').innerHTML=`<div><b>${ppl}</b><span>참석 인원</span></div><div><b>${yes.length}</b><span>참석 응답</span></div><div><b>${rows.length-yes.length}</b><span>불참 응답</span></div>`;
  const tb=$('rsTbl');tb.hidden=!rows.length;$('csvR').hidden=!(rows.length&&plan()==='premium');
  tb.tBodies[0].innerHTML=rows.map(x=>`<tr><td data-l="이름">${E(x.name)}</td><td data-l="응답">${x.attending?'참석':'불참'}</td><td data-l="인원" class=num>${x.party_size}명</td><td data-l="남긴 말">${E(x.message||'')}</td><td data-l="시간" class=num>${when(x.created_at)}</td></tr>`).join('');
  out.textContent=rows.length?`응답 ${rows.length}건을 불러왔어요.`:'아직 응답이 없어요.'}
 catch(err){out.textContent='불러오지 못했어요. '+err.message}});
$('csvR').addEventListener('click',()=>{const q=s=>`"${String(s??'').replace(/"/g,'""')}"`;
 const csv='﻿'+[['이름','응답','인원','남긴 말','시간'],...rows.map(x=>[x.name,x.attending?'참석':'불참',x.party_size,x.message||'',when(x.created_at)])].map(r=>r.map(q).join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='참석응답.csv';document.body.appendChild(a);a.click();a.remove();
 $('rsMsg').textContent='CSV 파일을 받았어요. 엑셀에서 열 수 있어요.'});

// ── 시작 ──
all(true);
bind($('scr'),{mode:'preview'});
const sync=async()=>{if(!Store.user)return;
 if(st.owner&&st.owner!==Store.user.id){for(const k in st.remote)st.remote[k]=null;st.owner=Store.user.id;persist()}
 try{const list=await Store.mine()||[];for(const k in st.remote){const r=st.remote[k];if(!r)continue;const x=list.find(y=>y.id===r.id);st.remote[k]=x?keep(x):null}
  st.owner=Store.user.id;persist();paintPlan();paintLinks();paintMedia();render()}catch(e){console.warn(e)}};
Store.onAuth(()=>{paintAcct();sync()});
Store.ready.then(async on=>{
 const md=$('mode');md.dataset.on=on&&Store.schemaOk;
 md.textContent=on?(!Store.schemaOk?'서버는 연결됐지만 DB 설정(supabase/schema.sql)을 아직 실행하지 않았어요. Supabase SQL Editor에서 실행해 주세요.':Store.canPay?'서버 연결됨':'서버 연결됨 · 결제 키는 아직 없음'):'데모 모드: 서버 연결 전이라 사진·영상은 이 화면에서만 보이고, 로그인·저장·결제는 안 돼요.';
 paintAcct();
 if(!on)return;
 Store.products().then(p=>{products=p;paintPlan()}).catch(()=>{});
 await sync();
 try{const back=JSON.parse(sessionStorage.getItem('invite-pay')||'null');if(back){sessionStorage.removeItem('invite-pay');if(T[back.t]&&st.t!==back.t){st.t=back.t;persist();all(true)}}}catch(_){}
});
}
