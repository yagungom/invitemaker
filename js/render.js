// 초대장 템플릿, 그림, 렌더링 (메이커와 손님 화면이 함께 씀)
{
const W7='일월화수목금토';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const PAL={
 wedding:[['로즈','#fffdfb','#2d2427','#c25a74','#f3e3e6','#ffffff'],['세이지','#fbfcf8','#22281f','#5f7a52','#e3e9dc','#ffffff'],['나이트','#1d1b22','#f3eef0','#e3a3b4','#38333f','#1d1b22']],
 dol:[['레몬','#fff8dc','#3a2e12','#e8791a','#ffe9a8','#2a1d05'],['민트','#eefaf4','#163a2c','#188a5c','#cfeee0','#ffffff'],['하늘','#eef5ff','#162544','#3a6be0','#d6e4fb','#ffffff']],
 seventy:[['잔칫상','#8e1b25','#fff4ea','#f3c36b','#a8333d','#5a0f16'],['청자','#f4f1e8','#1f2a24','#2f6b55','#e2dccb','#ffffff'],['자두','#fbf3f5','#341c26','#8c2f57','#efdbe3','#ffffff']],
 funeral:[['백색','#ffffff','#1b1b1b','#4a4a4a','#e8e8e8','#ffffff'],['흑색','#141414','#ececec','#bdbdbd','#2a2a2a','#141414'],['회색','#f2f2f0','#222222','#5b5b57','#dcdcd8','#ffffff']],
 meetup:[['블루','#ffffff','#121a33','#2251e0','#e3e9fb','#ffffff'],['그린','#f2f8f1','#14301b','#1f8a43','#d6ead6','#ffffff'],['오렌지','#fff5ee','#33190c','#c94a0e','#fbe0d0','#ffffff']]
};

const T={
 wedding:{n:'결혼식',f1:"'Gowun Batang',serif",f2:"'Gowun Batang',serif",kick:'결혼합니다',h:'초대합니다',gal:'갤러리',accH:'마음 전하실 곳',rsvp:1,
  F:[['a','신랑','김도윤'],['b','신부','박서연'],['pa','신랑 혼주','김정호 · 이미경의 장남'],['pb','신부 혼주','박성민 · 최윤희의 장녀'],['when','예식 일시','2027-04-17T13:00','dtw'],['venue','예식장','라온 웨딩홀'],['hall','층 · 홀','5층 그랜드볼룸'],['addr','주소','서울 강남구 테헤란로 123','w'],['msg','인사말','서로 다른 길을 걸어온 두 사람이\n이제 같은 길을 함께 걸으려 합니다.\n귀한 걸음 하시어 축복해 주시면\n더없는 기쁨으로 간직하겠습니다.','ta'],['acc1','신랑측 계좌','국민 123456-01-234567 김도윤','w'],['acc2','신부측 계좌','신한 110-123-456789 박서연','w']]},
 dol:{n:'돌잔치',f1:"'Jua',sans-serif",f2:"'Jua',sans-serif",kick:'첫 번째 생일에 초대합니다',h:'초대합니다',gal:'자라온 모습',accH:'마음 전하실 곳',rsvp:1,
  F:[['a','아기 이름','이서아'],['pa','부모','아빠 이준호 · 엄마 김하은'],['when','일시','2027-01-23T12:00','dtw'],['venue','장소','봄날 연회장'],['hall','층 · 홀','3층 별빛홀'],['addr','주소','경기 고양시 일산동구 중앙로 123','w'],['msg','인사말','저희 서아가 어느새 건강하게 자라\n첫 생일을 맞이했습니다.\n고마운 분들을 모시고 함께 축하하려 하니\n오셔서 서아를 축복해 주세요.','ta'],['acc1','계좌','우리 1002-123-456789 이준호','w']]},
 seventy:{n:'칠순',f1:"'Gowun Batang',serif",f2:"'Gowun Batang',serif",kick:'칠순 잔치에 모십니다',h:'모시는 글',gal:'함께한 시간',accH:'마음 전하실 곳',rsvp:1,
  F:[['a','주인공','최영자 여사'],['when','일시','2027-03-06T12:00','dt'],['pa','모시는 분','아들 최민수 · 딸 최은정 외 자녀 일동','w'],['venue','장소','한정식 소담'],['hall','층 · 룸','2층 연회실'],['addr','주소','경기 광명시 광명로 123','w'],['msg','모시는 글','평생 자식들 걱정만 하시던 어머니께서\n어느덧 칠순을 맞으셨습니다.\n작은 자리를 마련했으니 오셔서\n함께 축하해 주시면 감사하겠습니다.','ta'],['acc1','계좌','농협 302-1234-5678-91 최민수','w']]},
 funeral:{n:'부고',f1:"'Noto Serif KR',serif",f2:"'Noto Serif KR',serif",kick:'부고',h:'삼가 알려드립니다',gal:'추억하며',accH:'마음 전하실 곳',rsvp:0,
  F:[['a','고인','정만수'],['age','향년','84세'],['died','별세일','2026-12-06','d'],['out','발인','2026-12-08T07:00','dt'],['venue','장례식장','하늘숲 장례식장'],['hall','빈소','특2호실'],['addr','주소','경기 광명시 오리로 123','w'],['place','장지','용인 평온공원','w'],['pa','상주 (한 줄에 한 명)','아들 정상훈\n딸 정미영\n며느리 김수진\n사위 이동건','ta'],['msg','알리는 글','그동안 베풀어 주신 은혜에 깊이 감사드리며\n삼가 부고를 전해 드립니다.\n고인의 명복을 빌어 주시기 바랍니다.','ta'],['acc1','계좌','하나 123-456789-01234 정상훈','w']]},
 meetup:{n:'모임',f1:"'Do Hyeon',sans-serif",f2:"'IBM Plex Sans KR',sans-serif",kick:'모임 안내',h:'공지',gal:'사진',accH:'회비 입금 계좌',rsvp:1,
  F:[['a','모임 이름','84 동문회 송년 모임','w'],['when','일시','2026-12-18T19:00','dt'],['fee','회비','1인 3만원 (2차 별도)'],['venue','장소','청기와 숯불갈비'],['hall','자리','2층 단체석'],['pa','주최 · 문의','총무 김민석 010-1234-5678','w'],['addr','주소','경기 광명시 철산로 12','w'],['msg','공지 내용','한 해 동안 다들 고생 많았습니다.\n올해도 얼굴 보면서 한잔하고 마무리합시다.\n참석 여부는 아래에서 꼭 알려 주세요.','ta'],['acc1','계좌','카카오뱅크 3333-01-2345678 김민석','w']]}
};

const fmt=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(s||'');if(!m)return null;return{d:new Date(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)),has:!!m[4]}};
const kDate=p=>`${p.d.getFullYear()}년 ${p.d.getMonth()+1}월 ${p.d.getDate()}일 ${W7[p.d.getDay()]}요일`;
const kTime=p=>{let h=p.d.getHours();const mi=p.d.getMinutes(),ap=h<12?'오전':'오후';h=h%12||12;return `${ap} ${h}시${mi?` ${mi}분`:''}`};
const kFull=p=>p?kDate(p)+(p.has?' '+kTime(p):''):'';
const days=p=>{const a=new Date();a.setHours(0,0,0,0);const b=new Date(p.d);b.setHours(0,0,0,0);return Math.round((b-a)/864e5)};
const cal=p=>{const y=p.d.getFullYear(),mo=p.d.getMonth(),f=new Date(y,mo,1).getDay(),n=new Date(y,mo+1,0).getDate();let h=W7.split('').map(w=>`<b>${w}</b>`).join('');for(let i=0;i<f;i++)h+='<span></span>';for(let d=1;d<=n;d++)h+=`<span${d===p.d.getDate()?' class=on':''}>${d}</span>`;return `<p class=calh>${y}년 ${mo+1}월</p><div class=cal>${h}</div>`};
const vars=(t,p)=>`--ibg:${p[1]};--iink:${p[2]};--iacc:${p[3]};--isub:${p[4]};--ion:${p[5]};--if1:${T[t].f1};--if2:${T[t].f2}`;
const lines=s=>String(s||'').split('\n').map(l=>l.trim()).filter(Boolean);
const pal=(t,i)=>PAL[t][i>=0&&i<PAL[t].length?i:0];

// 사진·영상 주소 검사: https 또는 이 화면에서 만든 blob만 허용
const okUrl=u=>typeof u==='string'&&/^(https:\/\/|blob:)/.test(u);
const ytId=u=>{const m=/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/.exec(u||'');return m?m[1]:null};
const media=m=>{m=m||{};const photos=(Array.isArray(m.photos)?m.photos:[]).map(x=>typeof x==='string'?x:x&&x.url).filter(okUrl).slice(0,30);
 let video=null;const v=m.video;
 if(v&&v.kind==='yt'){const id=ytId(v.url);if(id)video={kind:'yt',id}}else if(v&&okUrl(v.url))video={kind:'file',url:v.url};
 return{cover:m.cover==='photo'&&photos.length?'photo':'art',photos,video}};

const SV=b=>`<svg viewBox="0 0 320 220" aria-hidden="true"><rect width="320" height="220" fill="var(--isub)"/>${b}</svg>`;
const HERO={
 wedding:()=>{let l='';for(let i=0;i<15;i++){const a=-160+i*10,r=a*Math.PI/180,x=(160+100*Math.cos(r)).toFixed(1),y=(140+100*Math.sin(r)).toFixed(1);l+=`<ellipse cx="${x}" cy="${y}" rx="10" ry="4" transform="rotate(${a+90} ${x} ${y})" opacity="${(.35+.04*i).toFixed(2)}"/>`}
  return SV(`<g fill="var(--iacc)">${l}</g><circle cx="142" cy="140" r="34" fill="none" stroke="var(--iacc)" stroke-width="7"/><circle cx="178" cy="140" r="34" fill="none" stroke="var(--iink)" stroke-width="7" opacity=".85"/><polygon points="178,82 186,93 178,104 170,93" fill="var(--iacc)"/>`)},
 dol:()=>{let c='',s=7;for(let i=0;i<26;i++){s=s*16807%2147483647;const x=s%320;s=s*16807%2147483647;c+=`<circle cx="${x}" cy="${8+s%118}" r="${2+i%3}" fill="${i%2?'var(--iacc)':'var(--iink)'}" opacity=".45"/>`}
  return SV(`${c}<ellipse cx="160" cy="202" rx="112" ry="9" fill="var(--iink)" opacity=".12"/><rect x="70" y="140" width="180" height="60" rx="10" fill="var(--ibg)"/><rect x="70" y="140" width="180" height="14" rx="7" fill="var(--iacc)"/><rect x="100" y="98" width="120" height="46" rx="10" fill="var(--ibg)"/><rect x="100" y="98" width="120" height="12" rx="6" fill="var(--iacc)" opacity=".75"/><rect x="155" y="66" width="10" height="34" rx="3" fill="var(--iink)"/><path d="M160 40c8 10 8 18 0 24c-8-6-8-14 0-24z" fill="var(--iacc)"/>`)},
 seventy:()=>SV(`<circle cx="214" cy="84" r="42" fill="var(--iacc)"/><g fill="var(--ibg)" opacity=".7"><ellipse cx="80" cy="66" rx="36" ry="10"/><ellipse cx="102" cy="57" rx="22" ry="10"/><ellipse cx="262" cy="140" rx="30" ry="8"/></g><path d="M0 170Q60 96 120 150T230 128T320 150V220H0Z" fill="var(--iink)" opacity=".22"/><path d="M0 190Q70 130 150 176T320 166V220H0Z" fill="var(--iink)" opacity=".38"/><path d="M0 206Q90 176 180 200T320 196V220H0Z" fill="var(--ibg)"/>`),
 funeral:()=>{let o='',n='';for(let i=0;i<24;i++)o+=`<ellipse cx="160" cy="70" rx="6" ry="30" transform="rotate(${i*15} 160 104)"/>`;for(let i=0;i<16;i++)n+=`<ellipse cx="160" cy="84" rx="5" ry="18" transform="rotate(${i*22.5+11} 160 104)"/>`;
  return SV(`<path d="M160 136C158 170 150 196 146 222" fill="none" stroke="var(--iacc)" stroke-width="4"/><path d="M152 182c-22-4-36-16-40-30c18 2 34 12 40 30z" fill="var(--iacc)" opacity=".7"/><g fill="var(--ibg)" stroke="var(--iink)" stroke-width="1.2">${o}${n}</g><circle cx="160" cy="104" r="9" fill="var(--iacc)"/>`)},
 meetup:()=>{const m=`<rect x="0" y="26" width="72" height="84" rx="10" fill="var(--iacc)" stroke="var(--iink)" stroke-width="4"/><path d="M0 46h-14a12 12 0 0 0-12 12v22a12 12 0 0 0 12 12h14" fill="none" stroke="var(--iink)" stroke-width="6"/><g fill="var(--ibg)" opacity=".45"><circle cx="20" cy="60" r="4"/><circle cx="46" cy="80" r="3"/><circle cx="30" cy="94" r="5"/></g><rect x="-4" y="8" width="80" height="24" rx="12" fill="var(--ibg)" stroke="var(--iink)" stroke-width="4"/>`;
  return SV(`<ellipse cx="160" cy="208" rx="120" ry="8" fill="var(--iink)" opacity=".12"/><g transform="translate(96 84) rotate(14)">${m}</g><g transform="translate(224 84) scale(-1 1) rotate(14)">${m}</g><g stroke="var(--iacc)" stroke-width="5" stroke-linecap="round"><path d="M160 30v22"/><path d="M134 40l10 14"/><path d="M186 40l-10 14"/></g>`)}
};

// 요금제 (화면 표시용. 실제 한도는 DB의 plans 테이블이 기준)
const PLANS={
 free:{n:'무료',photos:0,video:false,rsvp:false,branding:true,days:'만든 날부터 3일'},
 basic:{n:'베이직',photos:15,video:false,rsvp:true,branding:false,days:'행사일 + 30일'},
 premium:{n:'프리미엄',photos:40,video:true,rsvp:true,branding:false,days:'행사일 + 1년'},
 meetup:{n:'모임',photos:5,video:false,rsvp:true,branding:false,days:'행사일 + 7일'},
 memorial:{n:'부고 무료',photos:12,video:true,rsvp:false,branding:false,days:'발인일 + 7일'}
};
const planOf=t=>t==='funeral'?'memorial':'free';
const kWhen=s=>{const d=new Date(s);if(isNaN(d))return'';const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${p(d.getHours())}:${p(d.getMinutes())}`};

// t: 종류, d: 입력값, p: 팔레트, m: 사진·영상, mode: 'preview' | 'live', opt: {rsvp, branding}
const inv=(t,d,p,m,mode,opt={})=>{
 const C=T[t],M=media(m),w=fmt(d.when),x=[];
 const nm=t==='wedding'?`${E(d.a)}<i> &amp; </i>${E(d.b)}`:t==='funeral'?(d.a?`故 ${E(d.a)}`:''):E(d.a);
 const sub=t==='dol'?'첫 생일 잔치':t==='seventy'?'칠순 잔치':t==='funeral'&&d.age?`향년 ${E(d.age)}`:'';
 const dd=fmt(d.died);
 const wh=t==='funeral'?(dd?`${kDate(dd)} 별세`:''):`${kFull(w)}<br>${E(d.venue)} ${E(d.hall)}`;
 const top=M.cover==='photo'?`<img class=cph src="${E(M.photos[0])}" alt="">`:HERO[t]();
 x.push(`<header class=cov>${top}<p class=kick>${C.kick}</p><h2 class=nm>${nm}</h2>${sub?`<p class=sub>${sub}</p>`:''}<p class=wh>${wh}</p></header>`);
 let ppl='';
 if(t==='wedding')ppl=`<p class=ppl>${E(d.pa)} <b>${E(d.a)}</b><br>${E(d.pb)} <b>${E(d.b)}</b></p>`;
 else if(t==='funeral')ppl=lines(d.pa).length?`<dl class=mo>${lines(d.pa).map(l=>{const i=l.indexOf(' ');return i>0?`<dt>${E(l.slice(0,i))}</dt><dd>${E(l.slice(i+1))}</dd>`:`<dt>상주</dt><dd>${E(l)}</dd>`}).join('')}</dl>`:'';
 else if(d.pa)ppl=`<p class=ppl>${E(d.pa)}</p>`;
 x.push(`<section><h3>${C.h}</h3><p class=msg>${E(d.msg)}</p>${ppl}</section>`);
 if(M.photos.length)x.push(`<section><h3>${C.gal}</h3><div class=gal>${M.photos.map((u,i)=>`<button type=button class=gi data-g=${i} aria-label="사진 ${i+1} 크게 보기"><img src="${E(u)}" alt="" loading=lazy></button>`).join('')}</div></section>`);
 if(M.video)x.push(`<section><h3>영상</h3>${M.video.kind==='yt'?`<div class=yt><iframe src="https://www.youtube-nocookie.com/embed/${M.video.id}" title="영상" loading=lazy allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`:`<video src="${E(M.video.url)}" controls playsinline preload=metadata></video>`}</section>`);
 if(t==='funeral'){const o=fmt(d.out);x.push(`<section><h3>장례 일정</h3><dl class=sch><dt>별세</dt><dd>${dd?kDate(dd):''}</dd><dt>빈소</dt><dd>${E(d.venue)} ${E(d.hall)}</dd><dt>발인</dt><dd>${o?kFull(o):''}</dd><dt>장지</dt><dd>${E(d.place)}</dd></dl></section>`)}
 else if(w){const n=days(w);x.push(`<section><h3>${t==='meetup'?'일시와 회비':'날짜'}</h3><p class=big>${kFull(w)}</p>${cal(w)}<p class=dd>${n>0?`${C.n}까지 <b>${n}일</b> 남았어요`:n===0?'<b>오늘</b>이에요':'이미 지난 날짜예요'}</p>${t==='meetup'&&d.fee?`<p class=fee>회비 <b>${E(d.fee)}</b></p>`:''}</section>`)}
 const q=encodeURIComponent(d.addr||d.venue||'');
 x.push(`<section><h3>${t==='funeral'?'빈소 오시는 길':'오시는 길'}</h3><p class=big>${E(d.venue)}</p><p>${E(d.hall)}</p><p class=addr>${E(d.addr)}</p><div class=maps><a href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">네이버 지도</a><a href="https://map.kakao.com/?q=${q}" target="_blank" rel="noopener">카카오맵</a></div></section>`);
 const ac=[d.acc1&&[t==='wedding'?'신랑측':'',d.acc1],d.acc2&&['신부측',d.acc2]].filter(Boolean);
 if(ac.length)x.push(`<section><h3>${C.accH}</h3>${ac.map(([l,v])=>`<div class=ac>${l?`<span class=al>${l}</span>`:''}<span class=av>${E(v)}</span><button type=button data-copy="${E(v)}">복사</button></div>`).join('')}<p class=cmsg aria-live=polite></p></section>`);
 const canRsvp=opt.rsvp!==false;
 if(C.rsvp&&!canRsvp&&mode==='preview')x.push(`<section><h3>참석 여부</h3><p class=lock>참석 응답은 베이직 요금제부터 받을 수 있어요.<br>무료 요금제에선 손님 화면에 이 칸이 나오지 않아요.</p></section>`);
 if(C.rsvp&&canRsvp)x.push(`<section><h3>참석 여부</h3><p>${t==='meetup'?'자리 예약을 위해 알려 주세요.':'식사 준비를 위해 미리 알려 주시면 감사하겠습니다.'}</p><div class=rs><input name=rn placeholder="이름" aria-label="이름" maxlength=20><select name=rc aria-label="인원">${[1,2,3,4,5,6,7,8].map(n=>`<option value=${n}>${n}명</option>`).join('')}</select><input name=rm placeholder="남기실 말씀 (선택)" aria-label="남기실 말씀" maxlength=200><div class=rb><button type=button data-rsvp=1>참석</button><button type=button data-rsvp=0>불참</button></div></div><p class=rmsg aria-live=polite></p></section>`);
 if(opt.branding!==false)x.push(`<p class=ft>모바일 초대장 메이커로 무료로 만들었어요</p>`);
 return `<div class="inv t-${t}" style="${vars(t,p)}">${x.join('')}</div>`;
};

// 기간이 끝난 초대장
const expired=(t,expiresAt,makerUrl)=>{const p=PAL[t]?PAL[t][0]:PAL.wedding[0],tt=T[t]?t:'wedding';
 return `<div class="inv t-${tt}" style="${vars(tt,p)}"><header class=cov>${HERO[tt]()}<p class=kick>기간이 끝난 초대장이에요</p><h2 class=nm>${E(T[tt].n)} 초대장</h2><p class=wh>${E(kWhen(expiresAt))}까지 볼 수 있었어요.</p></header><section><p>보낸 분께 다시 받아 보세요.</p><p class=addr>보낸 분이라면 메이커에서 기간을 연장할 수 있어요.</p><div class=maps><a href="${E(makerUrl)}">메이커로 가기</a></div></section></div>`};

const shareOf=(t,d)=>{const w=fmt(d.when),o=fmt(d.out),wf=w?kFull(w):'';
 if(t==='wedding')return[`${d.a} ♥ ${d.b} 결혼합니다`,`${wf}\n${d.venue} ${d.hall}`];
 if(t==='dol')return[`${d.a}의 첫 생일 잔치에 초대합니다`,`${wf}\n${d.venue} ${d.hall}`];
 if(t==='seventy')return[`${d.a} 칠순 잔치에 모십니다`,`${wf}\n${d.venue} ${d.hall}`];
 if(t==='funeral')return[`[부고] 故 ${d.a}님께서 별세하셨기에 삼가 알려드립니다`,`빈소 ${d.venue} ${d.hall}\n발인 ${o?kFull(o):''}`];
 return[`[${d.a}] 안내`,`${wf}\n${d.venue} · 회비 ${d.fee}`];
};

const copy=async(txt,el,ok)=>{try{await navigator.clipboard.writeText(txt);if(el)el.textContent=ok}catch(e){if(el)el.textContent='이 화면에서는 복사가 막혀 있어요. 길게 눌러 직접 복사해 주세요.'}};

// 사진 크게 보기
const lightbox=(root,urls,start)=>{
 let i=start;const box=document.createElement('div');box.className='lbx';box.setAttribute('role','dialog');box.setAttribute('aria-label','사진 크게 보기');
 box.innerHTML=`<img alt=""><p class=lbi></p><button type=button class=lbp aria-label="이전 사진">‹</button><button type=button class=lbn aria-label="다음 사진">›</button><button type=button class=lbc>닫기</button>`;
 const img=box.querySelector('img'),info=box.querySelector('.lbi');
 const show=()=>{i=(i+urls.length)%urls.length;img.src=urls[i];info.textContent=`${i+1} / ${urls.length}`};
 const close=()=>{box.remove();document.removeEventListener('keydown',key)};
 const key=e=>{if(e.key==='Escape')close();if(e.key==='ArrowLeft'){i--;show()}if(e.key==='ArrowRight'){i++;show()}};
 let sx=null;
 box.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
 box.addEventListener('touchend',e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>40){i+=dx<0?1:-1;show()}});
 box.addEventListener('click',e=>{if(e.target.closest('.lbp')){i--;show()}else if(e.target.closest('.lbn')){i++;show()}else if(e.target.closest('.lbc')||e.target===box)close()});
 document.addEventListener('keydown',key);root.appendChild(box);show();box.querySelector('.lbc').focus();
};

// 초대장 안의 버튼 동작 연결. opt.mode: 'preview'면 응답을 저장하지 않음
const bind=(root,opt={})=>{
 root.addEventListener('click',async e=>{
  const c=e.target.closest('[data-copy]');
  if(c){copy(c.dataset.copy,c.closest('section').querySelector('.cmsg'),'계좌번호를 복사했어요.');return}
  const g=e.target.closest('[data-g]');
  if(g){const urls=[...root.querySelectorAll('.gi img')].map(im=>im.src);lightbox(root,urls,+g.dataset.g);return}
  const r=e.target.closest('[data-rsvp]');
  if(!r)return;
  const sec=r.closest('section'),out=sec.querySelector('.rmsg'),name=sec.querySelector('[name=rn]').value.trim();
  if(!name){out.textContent='이름을 적어 주세요.';sec.querySelector('[name=rn]').focus();return}
  const yes=r.dataset.rsvp==='1',payload={name,attending:yes,party:+sec.querySelector('[name=rc]').value||1,message:sec.querySelector('[name=rm]').value.trim()};
  if(opt.mode!=='live'||!opt.onRsvp){out.textContent=`미리보기라 저장되지 않아요. 손님용 링크에서 누르면 실제로 전달돼요.`;return}
  sec.querySelectorAll('[data-rsvp]').forEach(b=>b.disabled=true);out.textContent='보내는 중이에요…';
  try{const ok=await opt.onRsvp(payload);out.textContent=ok?`${name}님의 ${yes?'참석':'불참'} 소식이 전달됐어요. 감사합니다.`:'초대장을 찾지 못해 전달하지 못했어요.'}
  catch(err){out.textContent='전달하지 못했어요. 잠시 후 다시 눌러 주세요.'}
  sec.querySelectorAll('[data-rsvp]').forEach(b=>b.disabled=false);
 });
};

window.Invite={T,PAL,PLANS,planOf,kWhen,E,fmt,kFull,vars,pal,media,ytId,okUrl,HERO,inv,expired,shareOf,copy,bind};
}
