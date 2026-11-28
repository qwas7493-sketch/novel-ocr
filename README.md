# Novel OCR Test v0.1

정식 Novel OCR 개발 전 Google Cloud Vision DOCUMENT_TEXT_DETECTION 기술 검증용. 기존 Novel Reader와 별도 저장소/서비스로 배포. 번역하지 않음.

## Render 배포
1. 새 GitHub 저장소 `novel-ocr`를 생성하고 ZIP을 풀어 루트에 파일을 업로드합니다.
2. Render > New > Web Service > 해당 저장소 연결. Python, Free, Build Command `pip install -r requirements.txt`, Start Command `python app.py`.
3. Environment에서 `APP_PASSWORD`(직접 정한 강한 비밀번호), `VISION_MONTHLY_LIMIT`(20)을 등록합니다. `GOOGLE_VISION_API_KEY`는 발급 후 등록합니다. 키 없이도 UI를 확인할 수 있습니다.
4. 배포 URL에서 로그인합니다. API 키 설정 후 이미지 업로드, 사각형 지정, 전처리 선택, OCR 실행. 동일 이미지의 전처리를 변경해 다시 실행하면 각 1회 요청입니다.

## 주의
- 이미지는 선택한 영역만 서버를 거쳐 Google로 전송됩니다. 서버는 이미지와 원문을 파일로 저장하지 않습니다. API 키는 브라우저로 전달하지 않습니다.
- 로컬 SQLite 집계는 단일 프로세스 동시 실행 방지용이며 Render 무료 서비스의 임시 디스크에서는 재시작/재배포 시 소실될 수 있습니다. 다른 앱 사용량/실제 청구와 연동되지 않습니다. 무료 보장 또는 결제 차단 기능이 아닙니다. 기본 20회는 테스트 세션을 제한하기 위한 값입니다. Google 콘솔에서 실제 사용량을 직접 확인하세요.
- 테스트 버전은 원본 Vision 텍스트 및 문자 좌표를 표시합니다. 일본어 세로쓰기 순서, 후리가나와 본문 연결, 문단 복원은 구현하지 않고 검증합니다. 좌표 색상은 신뢰도 0.75 기준이며 정확도 자체를 의미하지 않습니다.
- 이미지 최대 2500만 픽셀, 전송 미리보기 최대 변 3000px, 서버 요청 12MB. JPEG 대체 인코딩이 발생할 수 있습니다.
- 테스트 버전은 단일 이미지/영역, 자동 저장 미지원. PDF/ZIP, 다단/홀짝, 프리셋, 교정 사전, PWA 설치, Reader 호환 JSON은 정식 버전 범위입니다. 진단 JSON은 Reader용이 아닙니다.
- 서버 재시작 시 로그인 세션도 만료됩니다. 비밀번호 및 키를 GitHub에 올리지 마세요.

## 최초 설치 및 자동 업데이트
- 최초 설치 ZIP은 압축을 풀어 저장소 루트에 파일을 올립니다. ZIP 자체를 올리는 방식이 아닙니다.
- `.github/workflows/apply-update.yml`이 GitHub에 있는지 확인합니다. 웹 업로드에서 숨김 폴더가 빠지면 Add file > Create new file에서 해당 경로를 입력하고 제공된 YAML 내용을 붙여넣어 커밋합니다.
- 기본 브랜치는 `main`입니다. Settings > Actions > General에서 Actions 실행 및 저장소 쓰기 권한을 허용합니다(조직 정책에 따라 다를 수 있습니다).
- 이후에는 `novel-ocr-v0.2-update.zip`처럼 버전이 더 높은 업데이트 ZIP을 저장소 루트에 그대로 업로드합니다. Actions가 허용된 앱 파일만 검사하고 적용하여 커밋합니다.
- Render는 main 브랜치에 연결하고 Auto-Deploy를 On Commit으로 설정합니다. ZIP 커밋과 소스 반영 커밋 때문에 배포가 두 번 시작될 수 있습니다. Actions와 Render Events에서 성공 여부를 확인합니다.
- 현재 테스트 버전은 작업 자동 저장/PWA를 지원하지 않습니다. Render 무료 임시 디스크의 사용량 기록은 재배포 시 소실될 수 있습니다.
