// 서버(Supabase) 연결, 로그인, 업로드, 결제 요청. config.js가 비어 있으면 데모 모드로 동작
{
const C=window.INVITE_CONFIG||{};
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
const TOSS='https://js.tosspayments.com/v2/standard';
const BUCKET='invite-media';
const S={online:false,schemaOk:false,providers:{},sb:null,user:null,MAX_VIDEO:50*1024*1024,canPay:!!C.TOSS_CLIENT_KEY};
const subs=[];
S.onAuth=fn=>{subs.push(fn)};
const emit=()=>subs.forEach(fn=>{try{fn(S.user)}catch(e){console.error(e)}});

const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error(src+' 를 불러오지 못했어요'));document.head.appendChild(s)});

S.ready=(async()=>{
 if(!C.SUPABASE_URL||!C.SUPABASE_ANON_KEY)return false;
 try{
  if(!window.supabase)await load(LIB);
  S.sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{auth:{persistSession:true,detectSessionInUrl:true}});
  const{data}=await S.sb.auth.getSession();
  S.user=data&&data.session?data.session.user:null;
  S.sb.auth.onAuthStateChange((_e,session)=>{const u=session?session.user:null;if((u&&u.id)!==(S.user&&S.user.id)){S.user=u;emit()}});
  // 켜져 있는 로그인 방식 확인 (카카오를 아직 안 켰으면 버튼을 숨김)
  try{const r=await fetch(C.SUPABASE_URL.replace(/\/$/,'')+'/auth/v1/settings',{headers:{apikey:C.SUPABASE_ANON_KEY}});const j=await r.json();S.providers=j.external||{}}catch(e){S.providers={email:true}}
  // DB 설정(schema.sql)을 실행했는지 확인
  const chk=await S.sb.rpc('list_products');S.schemaOk=!chk.error;if(chk.error)console.warn('schema check:',chk.error.message);
  S.online=true;return true;
 }catch(e){console.warn(e);return false}
})();

// 로그인: 카카오(권장) 또는 이메일 링크
const back=()=>location.href.split('#')[0];
S.signInKakao=async()=>{const{error}=await S.sb.auth.signInWithOAuth({provider:'kakao',options:{redirectTo:back()}});if(error)throw new Error(error.message)};
S.signInEmail=async email=>{const{error}=await S.sb.auth.signInWithOtp({email,options:{emailRedirectTo:back()}});if(error)throw new Error(error.message)};
S.signOut=async()=>{await S.sb.auth.signOut();S.user=null;emit()};
S.userName=u=>{u=u||S.user;if(!u)return'';const m=u.user_metadata||{};return m.name||m.full_name||m.nickname||m.preferred_username||u.email||'카카오 사용자'};

const rpc=async(fn,args)=>{const{data,error}=await S.sb.rpc(fn,args||{});if(error)throw new Error(error.message);return data};
S.get=id=>rpc('get_invitation',{p_id:id});
S.rsvp=(id,r)=>rpc('add_rsvp',{p_id:id,p_name:r.name,p_attending:r.attending,p_party:r.party,p_message:r.message||null});
S.save=(id,type,content)=>rpc('save_invitation',{p_id:id||null,p_type:type,p_content:content});
S.mine=()=>rpc('my_invitations');
S.list=id=>rpc('list_rsvps',{p_id:id});
S.products=()=>rpc('list_products');
S.createOrder=(invId,product)=>rpc('create_order',{p_invitation_id:invId,p_product:product});

const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));
S.upload=async(blob,ext)=>{
 if(!S.user)throw new Error('로그인해야 올릴 수 있어요');
 const path=`${S.user.id}/${uid()}.${ext}`;
 const{error}=await S.sb.storage.from(BUCKET).upload(path,blob,{contentType:blob.type||undefined,cacheControl:'31536000',upsert:false});
 if(error)throw new Error(error.message);
 return S.sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
};

// 토스페이먼츠 결제창 열기. 결과는 pay.html 로 돌아옴
S.pay=async order=>{
 if(!C.TOSS_CLIENT_KEY)throw new Error('결제 키(TOSS_CLIENT_KEY)가 설정되지 않았어요');
 if(!window.TossPayments)await load(TOSS);
 const back=new URL('pay.html',location.href).href;
 const payment=window.TossPayments(C.TOSS_CLIENT_KEY).payment({customerKey:order.customer_key});
 await payment.requestPayment({method:'CARD',amount:{currency:'KRW',value:order.amount},orderId:order.order_id,orderName:order.order_name,
  successUrl:back,failUrl:back,customerEmail:(S.user&&S.user.email)||null,customerName:S.userName()||null,
  card:{useEscrow:false,flowMode:'DEFAULT',useCardPoint:false,useAppCardOnly:false}});
};

// 사진을 긴 변 1600px JPEG로 줄임. 읽을 수 없는 형식이면 null
S.shrink=async(file,max=1600,q=.85)=>{
 let bmp;try{bmp=await createImageBitmap(file)}catch(e){return null}
 const s=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
 c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);
 c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
 return await new Promise(r=>c.toBlob(r,'image/jpeg',q));
};

window.Store=S;
}
