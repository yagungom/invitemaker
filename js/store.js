// 서버(Supabase) 연결과 사진·영상 처리. config.js가 비어 있으면 데모 모드로 동작
{
const C=window.INVITE_CONFIG||{};
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
const BUCKET='invite-media';
const S={online:false,sb:null,MAX_VIDEO:50*1024*1024};

S.ready=(async()=>{
 if(!C.SUPABASE_URL||!C.SUPABASE_ANON_KEY)return false;
 try{
  if(!window.supabase)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB;s.onload=ok;s.onerror=()=>no(new Error('Supabase 라이브러리를 불러오지 못했어요'));document.head.appendChild(s)});
  S.sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{auth:{persistSession:false}});
  S.online=true;return true;
 }catch(e){console.warn(e);return false}
})();

const rpc=async(fn,args)=>{const{data,error}=await S.sb.rpc(fn,args);if(error)throw new Error(error.message);return data};
S.create=(type,content)=>rpc('create_invitation',{p_type:type,p_content:content});
S.update=(id,token,type,content)=>rpc('update_invitation',{p_id:id,p_token:token,p_type:type,p_content:content});
S.get=id=>rpc('get_invitation',{p_id:id});
S.rsvp=(id,r)=>rpc('add_rsvp',{p_id:id,p_name:r.name,p_attending:r.attending,p_party:r.party,p_message:r.message||null});
S.list=(id,token)=>rpc('list_rsvps',{p_id:id,p_token:token});

const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));
S.upload=async(blob,ext)=>{
 const path=`m/${uid()}.${ext}`;
 const{error}=await S.sb.storage.from(BUCKET).upload(path,blob,{contentType:blob.type||undefined,cacheControl:'31536000',upsert:false});
 if(error)throw new Error(error.message);
 return S.sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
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
