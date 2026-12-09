# 모바일 초대장 메이커

결혼식, 돌잔치, 칠순, 부고, 모임 안내를 폰 화면용 초대장으로 만들어 링크로 보내는 유료 웹 서비스입니다. 화면은 빌드 없는 정적 파일, 데이터·로그인·파일은 Supabase, 결제는 토스페이먼츠, 결제 승인은 Vercel 서버 함수 하나(`api/confirm.js`)로 돌아갑니다.

## 요금제

| | 무료 | 베이직 9,900원 | 프리미엄 19,900원 | 모임 2,900원 | 부고 (무료) |
|---|---|---|---|---|---|
| 손님 화면 사진 | 안 보임 | 15장 | 40장 | 5장 | 12장 |
| 영상 | 안 보임 | 안 보임 | 보임 | 안 보임 | 보임 |
| 참석 응답 | 없음 | 있음 | 있음 + CSV | 있음 | 없음 |
| 링크 유지 | 만든 날부터 3일 | 행사일 + 30일 | 행사일 + 1년 | 행사일 + 7일 | 발인일 + 7일 |
| 하단 로고 | 나옴 | 없음 | 없음 | 없음 | 없음 |

- 기간 연장 3,900원: 유료 요금제와 부고에서 180일 더. 이미 끝난 초대장도 오늘부터 180일 살아납니다.
- 베이직 → 프리미엄 업그레이드는 차액(10,000원)만 받습니다.
- 가격과 한도는 `supabase/schema.sql`의 `plans`, `products` 테이블이 기준입니다. 화면의 숫자(`js/render.js`의 `PLANS`, `js/maker.js`의 `PRICE`)는 표시용이니 바꿀 때 함께 고치세요.
- 무료 초대장에도 사진·영상을 넣고 미리보기로 볼 수 있습니다. 손님 화면에서만 빠지고, 결제하는 순간 바로 보입니다.

## 구조

```
index.html          메이커 (편집, 미리보기, 로그인, 저장·공유, 요금제·결제, 참석 응답)
view.html           손님이 여는 초대장 (기간이 끝나면 만료 안내)
pay.html            결제 후 돌아오는 화면 → /api/confirm 호출
api/confirm.js      결제 승인 서버 함수 (Vercel)
css/invite.css      초대장 본문 스타일
js/render.js        템플릿, 그림, 초대장 렌더링, 요금제 표시값
js/store.js         Supabase 연결, 로그인, 업로드, 결제창 호출
js/maker.js         메이커 화면 동작
js/config.js        공개 키 (Supabase URL·anon key, 토스 클라이언트 키)
supabase/schema.sql 테이블, 함수, 권한, 저장소 설정
```

보안 원칙
- 테이블은 RLS로 막고 `security definer` 함수로만 읽고 씁니다. 저장·주문은 로그인한 주인만 가능합니다.
- 손님 화면 내용은 DB 함수가 요금제 한도만큼 잘라서 내보냅니다. 화면 코드를 고쳐도 한도를 넘을 수 없습니다.
- 결제 금액은 DB의 주문 금액만 씁니다. 승인은 서버 함수가 비밀 키로 토스에 요청하고, 성공했을 때만 요금제를 바꿉니다. 같은 결제를 두 번 승인해도 한 번만 반영됩니다.

## 1. 서버 연결 (Supabase)

1. 지금은 가족 게임(wareureu)과 같은 Supabase 프로젝트를 함께 씁니다. 게임은 `private` 스키마와 함수 3개만 써서 겹치지 않습니다. 따로 쓰려면 새 프로젝트를 만들고 아래 3번 값을 바꾸면 됩니다.
2. **SQL Editor**에 `supabase/schema.sql`을 통째로 붙여 넣고 **Run**.
3. **Project Settings → API**의 Project URL과 Publishable(anon) 키를 `js/config.js`에 넣습니다. 이 키는 공개돼도 되는 키입니다.
4. **Authentication → URL Configuration**에서 Site URL을 배포 주소(예: `https://invitemaker.vercel.app`)로, Redirect URLs에 `https://invitemaker.vercel.app/**`를 추가합니다.

## 2. 로그인 (카카오 + 이메일)

이메일 로그인 링크는 기본으로 켜져 있습니다. (Supabase 기본 메일은 시간당 발송 수가 적으니 실서비스 전에 SMTP를 연결하세요.)

카카오 로그인:
1. [Kakao Developers](https://developers.kakao.com)에서 앱을 만들고 **카카오 로그인**을 켭니다.
2. Redirect URI에 `https://<프로젝트ID>.supabase.co/auth/v1/callback`을 넣습니다.
3. 동의 항목에서 닉네임을 켭니다. 이메일(`account_email`)은 비즈 앱에서만 받을 수 있으니, 없으면 빼 둡니다.
4. REST API 키와 Client Secret을 Supabase **Authentication → Providers → Kakao**에 넣고 켭니다. 이메일을 안 받는 경우 **Allow users without an email**을 켭니다.

## 3. 결제 (토스페이먼츠)

테스트 결제는 사업자 없이 바로 됩니다.
1. 토스페이먼츠에 이메일로 가입하고 개발자센터 **API 키** 메뉴에서 "API 개별 연동 키"를 확인합니다.
2. 클라이언트 키(`test_ck_…`)를 `js/config.js`의 `TOSS_CLIENT_KEY`에 넣습니다.
3. Vercel 프로젝트 **Settings → Environment Variables**에 세 개를 넣습니다. 절대 저장소에 올리지 마세요.
   - `TOSS_SECRET_KEY`: 시크릿 키 (`test_sk_…`)
   - `SUPABASE_URL`: Project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase **Project Settings → API Keys**의 Secret 키 (`sb_secret_…`). 예전 service_role 키는 곧 지원이 끝나요.
4. 다시 배포한 뒤 메이커에서 결제해 보면, 테스트 카드로 결제되고 요금제가 바뀝니다.

## 4. 배포

Vercel에서 이 저장소를 Import하면 정적 파일과 `api/confirm.js`가 함께 배포됩니다. 빌드 설정은 필요 없습니다.

## 실제로 돈을 받기 전에

- 사업자등록 → PG 가입과 구매안전서비스 이용확인증 → 통신판매업 신고 순서로 진행합니다. 토스페이먼츠에 바로신청 메뉴가 있습니다.
- 라이브 키 발급 후 `TOSS_CLIENT_KEY`(`live_ck_…`)와 `TOSS_SECRET_KEY`(`live_sk_…`)를 바꿉니다.
- 사이트 하단에 사업자 정보와 통신판매업 신고번호, 이용약관, 개인정보처리방침, 환불 규정 페이지가 있어야 합니다.

## 다음 단계

- 결제 웹훅: 손님이 결제 직후 창을 닫아 `pay.html`에 못 돌아온 경우를 서버에서 마무리
- 환불(결제 취소 API)과 관리자 화면
- 카톡 링크 미리보기를 초대장마다 다르게 (서버에서 OG 태그 생성) + 카카오톡 공유 API
- 업로드 용량 제한과 안 쓰는 파일 정리, 만료 전 알림(이메일·알림톡)
- 부고 근조화환 제휴 링크
