# 방재실 AI 민원 도우미 운영

## 기업 제안서 이메일 신청

접수 결과는 저장 직후에 표시한다. PDF 전송은 브라우저를 닫아도 서버에서 계속되며, 관리자는 신청 내역에서 최종 결과를 확인할 수 있다.

홈페이지의 방재실 AI 카드(한국어·영어)와 `/fire-safety-ai/`의 17개 언어 페이지에서 제안서 신청 창을 연다. 화면 언어에 맞춰 신청 양식, 메일 제목과 본문, PDF를 제공한다. **AI 민원 리드 관리 → PDF 제안서 신청 내역**에서 신청 언어와 발송 상태를 확인한다. 기존 시연 관리자 허용 목록을 사용하며, 시연 예약과 제안서 신청은 별도로 집계한다.

- 발신과 답장 수신에는 Gmail 계정 `bigplanner.mkt@gmail.com`을 사용한다. Google 계정에서 이 서비스 전용 앱 비밀번호를 발급하여 Supabase Edge Function Secrets의 `GMAIL_APP_PASSWORD`에만 저장한다. 계정 기본 비밀번호와 프런트엔드 환경 변수는 사용하지 않는다.
- 비공개 Storage의 `fire-safety-proposals` 버킷에 17개 언어의 PDF를 보관한다. 한국어 원본은 `proposal-v1.pdf`다. 파일을 교체할 때는 새 파일을 올리고 [언어별 파일 목록](../supabase/functions/fire-safety-proposal/localized.ts)의 경로와 SHA-256을 함께 갱신한다. 이전 버전의 발송 대기 건이 해소된 뒤 변경한다. 홈페이지와 공개 저장소에는 원본을 올리지 않는다.
- [데이터베이스 설정](../supabase/sql/fire_safety_proposal_requests.sql)은 먼저 적용하고 [신청 언어 설정](../supabase/sql/fire_safety_proposal_locales.sql)을 적용한 후에 발송 함수를 배포한다. 이전 양식에서 언어가 누락된 신청은 한국어로 처리한다. 발송을 재시도할 때에도 신청 당시 저장한 언어를 사용한다. 예약 작업에는 Vault의 `fire_safety_proposal_anon`에 저장된 해당 프로젝트의 공개 anon JWT가 필요하다. 다른 프로젝트에 이식할 때에는 예약 작업의 대상 URL도 변경한다.
- 정상 접수 시 즉시 발송하며, 발송 완료는 Gmail이 SMTP 발송을 수락했다는 의미다. 반송 기록은 발신 계정에서 확인한다. 앱 비밀번호가 없거나 인증이 거부된 경우 접수 상태를 유지한다. 예약 작업이 5분마다 대기 건을 한 건씩 확인하며, 7일이 지나면 미발송 신청을 실패로 표시한다. 발송 전 일시적 장애는 같은 메일 ID로 최대 6회 시도한다. 발송 결과가 불확실한 연결 중단 시 중복 발송을 피하기 위해 자동 재전송을 중단한다. 신청 정보는 접수 후 90일 이내에 자동 삭제한다.
- `node --import tsx --test tests/fire-safety-proposal.test.mjs`로 모의 발송을 검증한다. 원본 파일 경로를 `PROPOSAL_PDF` 환경 변수로 지정하면 첨부 원본 비교도 수행한다. `PROPOSAL_DIR`에 `Bigplanner-Proposal-<언어 코드>.pdf` 파일 17개가 있는 폴더 경로를 지정하면 각 언어의 첨부와 재시도까지 검증한다. 로컬 빌드와 미리보기 서버를 실행한 뒤 `node tests/fire-safety-proposal-ui.test.mjs`와 `node tests/fire-safety-proposal-locales-ui.test.mjs`로 신청 창을 검사한다.

## 시연 신청 및 다국어 페이지

회사 홈페이지의 BIG Management에서 방재실 페이지로 이동한다. 고객 페이지는 `/fire-safety-ai/`이며, `npm run build`가 페이지 본문과 신청 폼을 포함한 정적 HTML을 생성한다. 메인 브랜치의 GitHub Pages 배포에 함께 반영된다.

별도 서브도메인을 운영할 때는 그 호스트의 HTTPS와 정적 호스팅을 설정하고, `/` 요청을 홈페이지 빌드의 `/fire-safety-ai/index.html`에 연결한다. `/assets/`와 `/images/`는 같은 빌드의 파일을 제공한다. GitHub Actions 저장소 변수 `VITE_FIRE_SAFETY_SUBDOMAIN`에 서브도메인 이름만 설정해 다시 빌드하면 해당 호스트의 루트에서도 제품 화면이 유지되고 서비스 버튼과 대표 주소가 함께 바뀐다. 변수가 비어 있으면 홈페이지 서비스 버튼, 관리자 링크, 검색엔진 대표 주소는 모두 회사 도메인의 `/fire-safety-ai/`를 사용한다.

신청 폼은 기존 `fire_safety_demo_requests` 테이블을 사용한다. `/admin/fire-safety-leads`에서 신청을 확인하고, `/admin/fire-safety-demos`에서 일정 상태와 메모를 관리한다. 데모 신청 데이터에 대한 접근은 `fire_safety_demo_admins` 허용 목록으로 제어한다. 기존 데이터베이스의 테이블 정의와 보관 기간 정책은 [SQL 원본](../supabase/sql/fire_safety_demo_requests.sql)에서 확인할 수 있다.

`npm run test:fire-safety`는 입력 검증과 신청 데이터 형식을 검사한다. 로컬 미리보기를 띄우고 `FIRE_SAFETY_TEST_URL`을 해당 서버 주소로 설정한 뒤 `npm run test:fire-safety:ui`를 실행하면 화면·신청·재시도 동작을 확인할 수 있다. 브라우저 테스트의 신청 요청은 모의 응답을 사용한다.
