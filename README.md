# Novel OCR Test v0.12

GitHub Pages update package. Upload `novel-ocr-v0.12-update.zip` without extracting. Existing workflow applies it.

- Existing PP-OCRv6 Small model cache (`novel-ocr-models-ppocrv6-small-1`) and model asset URLs unchanged. No automatic model download.
- 1–4× recognition scaling, capped at 4096 pixels per side and 8 megapixels. Preprocess before enlargement. Actual dimensions displayed.
- Original/processed preview toggle, improved experimental light-background normalization, numeric crop adjustment.
- Up to six successful OCR results for the current image in memory, with settings and side-by-side comparison. No automatic extra OCR calls.
- Limited rule-based warnings for selected missing small kana/long-vowel marks, similar kanji and unbalanced quotation marks. No automatic text changes; not a full Japanese grammar or punctuation checker.
- Existing PaddleOCR JSON import, text reordering, Google Vision option and Novel Reader export retained. Google Vision requires active billing and has only local request guard.

Validation: JavaScript syntax, desktop Chromium DOM test with original image (upload, 2× scale, background processing, preview toggle, crop coordinates, warning output). Real PaddleOCR inference and mobile memory/performance not tested in this environment. Background processing and scaling must be evaluated against the original for accuracy. Browser may evict model storage; SDK runtime downloads remain separate.

## v0.6
- 수동 단일/상하 다단/양면/양면 다단 및 다단 자동 추정. 양면은 이미지 중앙 기준, 오른쪽 우선.
- 세로 후리가나 위치 후보 및 본문 열 연결. 기본은 모두 유지; 분리 모드는 검수용이며 원문/좌표는 진단 JSON에 남음. 정확한 글자 단위 연결 및 의미 판별은 미지원.
- 열 간격 기반 누락 의심 표시 (추정), 선택 영역 2배 재인식 비교 (자동 적용 없음).
- 기존 모델 캐시, Reader 내보내기 유지. Gemini 및 WebGPU 추가 없음.
- 기존 진단 JSON으로 구조 분석 단위 테스트 수행. 실제 모바일 OCR 재인식 및 UI는 미검증.

## v0.7
- 기존 PaddleOCR 및 모델 캐시 유지. 새 API 없음.
- 세로쓰기 인식 열의 시작과 끝 주변에서 픽셀 연결 성분의 꺾인 선 모양을 검사. 「」/『』는 사용자가 원본 조각을 보고 선택, 자동 삽입하지 않음. 글꼴에 따라 오검출/누락 가능, 열 내부 인용부호 및 가로쓰기 인용부호 별도 검출은 미지원.
- 문단 추정: 들여쓰기, 짧은 열 끝, 기존 인용부호. 가로쓰기 긴 행의 다음 행 연결 실험.
- 영역 재인식 1~4배, 선택적 반영 및 마지막 영역 수정 취소. 이미지 읽기 순위와 원본 ID 표시.
- 기존 B 이미지 검사에서 후보 6곳(실제 대사 시작 3곳 포함), 닫는 인용부호 미검출. D 진단 JSON에서 打っ/た。 연결 확인. 실제 브라우저 및 모바일 검증 필요.

## v0.8
- Experimental local shape classification across vertical body columns for 「 」 『 』 ♥ ♡, using precomputed binary glyph shape templates, no remote calls or font downloads.
- Conservative similarity and class-margin filter; scores are not calibrated probabilities. Original image crop shown. Missing endpoint pairs can be inserted in bulk only with explicit confirmation. Internal insertion positions remain manual; already recognized marks are conservatively skipped.
- Compact review rows, low-confidence body region list and quotation count warnings. Automatic retry scheduling, fully automatic interior placement and multi-page processing are not implemented yet.
- Existing v0.7 retry/undo, model cache and layout remain. Original recognition data unchanged. Test with symbol fixture on device before using for real novels.

## v0.9
- 기본 전처리 배경 제거, 일본어 세로쓰기 및 1배 기본값 유지. 원본 비교 가능.
- 세로 열의 잉크 분포에서 글자 간격을 추정하고, OCR 문자열과 글자 칸을 동적 정렬하여 내부 인용부호/하트의 삽입 위치 후보 제공. 위치가 불확실하면 여러 후보 또는 직접 수정으로 표시.
- OCR 직후 높은 유사도의 양끝 인용부호 짝 및 설명 가능한 글자 수·정렬 조건을 만족한 내부 하트를 자동 복원 (기본 켜짐, 끄기 가능). 다른 내부 인용부호는 검수 대상으로 남김. 모양 유사도와 위치 추정은 정확도를 보장하지 않음. 다른 누락 문자를 생성하지 않음. 원시 OCR은 그대로 유지; 영역 수정 취소 가능.
- 후리가나를 본문 단어에 연결하는 위치 후보. 일반 독음 생략 또는 특수 독음 괄호 추가를 직접 선택하고 취소 가능. 독음 의미 자동 판단 및 합쳐진 후리가나의 분리는 미지원.
- 이미지 템플릿 스코어 계산 최적화 및 현재 인식 이미지 검사 캐싱. 새 OCR 또는 API 호출 없음. 기존 SDK/모델 캐시 변경 없음.
- 진단 (16) 최초 OCR + 기호 테스트 PNG 재현 검증: 7쌍의 양끝 인용부호 + 내부 ♥ 1개를 올바른 위치에 복원 후보로 확인. 나머지 모호한 내부 기호는 검수로 남음. 반복 적용 시 일괄 후보 중복 없음. 진단 (13) + 후리가나 PNG에서 放課後, 相澤, 明日, 場所, 個性, 希望 연결 후보 확인; 다른 후보는 불확실하거나 잘못 연결될 수 있음.
- 실제 PaddleOCR 재실행, 브라우저 UI 및 스마트폰 속도는 미검증 (현재 환경의 Chromium 실행 파일 없음). 테스트 결과는 기존 진단의 좌표와 PNG를 대상으로 한 로컬 알고리즘 검증. 실제 다른 글꼴/배경의 결과는 반드시 확인.


## v0.10
- Existing PaddleOCR PP-OCRv6 Small model, SDK and independent model cache unchanged. Upload ZIP intact to existing update workflow. Base defaults: Japanese vertical, background removal, 1×.
- Local glyph templates (JIS X 0208 plus kana and common symbols, Noto CJK serif/sans; license in static/FONT-LICENSE.txt) are regular app assets, not new OCR model downloads. Shared character grid and pixel masks; combine conservative shape and gap evidence, two-font sequence alignment, quotation pairing. Weak closing mark acceptance requires geometry, class margin and earlier opening evidence; unmatched new quote sets held for review. Auto restores 「」『』♥♡。、 when both font alignments support positions, retains existing raw OCR; no invented missing kana, no second OCR call.
- Default ruby separate mode prevents pending readings mixing into main text; unresolved readings remain in diagnostics/review and export asks for confirmation. Built-in small reading list (not a complete Japanese dictionary), optional locally stored JSON mapping word to reading array or TSV plain text (word followed by readings). Exact reading match and credible position can be omitted automatically; special readings, unknown names, mixed/low-confidence or split candidates stay in review. Manual annotation by occurrence, independent undo. Splits combined ruby candidates using visible gap; detects likely missed side areas, but does not recognize those automatically or delete mixed text.
- Diagnostic filename source basename + app version + preprocessing + requested scale; metadata includes source/import name, actual/requested scale, dimensions, crop, direction/layout, raw SDK metrics and correction stage timing, unresolved symbol/ruby candidates and reading decisions. Original OCR unchanged. Mobile timings still need measurement.
- v0.10 JavaScript core tested against device diagnostics (17)/(18) and original fixtures: 40/40 target symbols incl. punctuation on symbol fixture; 17/17 target symbols on ruby fixture; 8 ordinary ruby decisions automatically omitted, 6 remaining split/unknown/special/low-confidence readings. Repeat scan no additional edits; precise manual special reading insertion and undo; diagnostic export raw unchanged. Test ran in Node with simulated UI/canvas context and real fixture pixel bytes; actual browser, mobile performance, different fonts/backgrounds and actual PaddleOCR inference not verified in this environment. Timing reported in diagnostics should be used for real-world validation.
- v0.10 does not yet implement batch image/PDF/ZIP upload, page-level project saves, or full dictionary distribution. Existing layout, region retry and Novel Reader JSON export retained.

## v0.11
- Image-based heart restoration (♥/♡) requires whole-cell glyph similarity >= 0.90 in both restoration paths. No size threshold or OCR/model changes. Existing OCR text is preserved.
- Candidate: mobile OCR and deployment verification pending.

## v0.12
- Local vertical heart restoration uses a separate background-removed, binarized image; normal OCR image and non-heart restoration remain unchanged. Reuses original column grids and realigns only columns with viable heart candidates. Existing OCR hearts are preserved; uncertain candidates are not inserted automatically.
- No new model download; model cache unchanged. Diagnostic version and shell cache updated. Mobile OCR and deployment verification pending.

## v0.13
- 일본어 세로쓰기 로컬 PaddleOCR 결과에만 작은 가나 누락·대문자 오인식의 모양/위치 기반 보정 및 보수적 장음 누락 복원을 추가. 모호한 장음은 확인 후보로 표시. 가로쓰기 및 다른 언어/외부 OCR에는 신규 보정 미적용.
- 기존 기호 자동 복원 옵션으로 제어하며 원시 OCR은 그대로 유지. 기존 기호와 수정 위치 충돌 시 신규 보정을 보류. 별도 OCR, 재배열, 모델 변경 또는 사전 다운로드 없음.
- 기존 진단 JSON과 검증 이미지 재생 검증. 실제 스마트폰에서 신규 엔진 추론과 속도는 미검증. 새로운 글꼴이나 대시/세로획에서 오판 가능.

## v0.14 — 일괄 OCR 프로젝트
- 일괄 OCR 탭: 여러 JPEG/PNG/WebP 파일을 OS 파일 선택기로 추가. 인위적인 장수 제한 없음; 자연 정렬, 역순/업로드 순, 페이지 번호 이동/삽입/삭제/교체, 40개씩 목록 표시.
- 선택한 대표 이미지에서 드래그 또는 비율 좌표 입력. 나머지 이미지에는 공통 비율 및 전처리/확대/읽기 방향/레이아웃/후리가나/자동 복원 설정 적용.
- 무료 로컬 PaddleOCR만 일괄 실행. 기존 OCR 경로/모델/자동 보정 그대로, 순차 인식, 성공 즉시 결과 반영, 현재 페이지 완료 뒤 중단, 실패만 재시도, 기존 완료 결과 건너뜀. 한 장씩 디코딩 및 처리 캔버스 해제; 해시는 파일 단위 순차 계산. 실제 수백 장 메모리 성능 미검증.
- 페이지별 텍스트 편집, 진단 JSON, 별도 전체 TXT/작업 백업/Novel Reader 원문 JSON. 자동 연결은 문장부호 기준의 추정이며 연속/페이지 구분 선택 가능. 미완료 구간은 붙이지 않음. 백업에는 원본 이미지·API 키 미포함; 파일 다시 선택하면 SHA-256으로 연결(동일 파일명이지만 내용 다르면 확인). 누락 페이지 삽입 및 해당 페이지만 인식 가능. 백업은 수동 버튼으로 저장; 브라우저 자동 복구/자동 저장은 미포함.
- 단일 OCR에 현재 결과가 있으면 일괄 인식 전 비울 것인지 확인한다. 결과를 먼저 저장할 것. 일괄 프로젝트는 로컬 메모리에 있어 브라우저 종료 전 백업 필수. 별도 Google Drive API 없음.
- 검증: 생산 코드의 모의 DOM+Canvas+OCR 스텁 통합, 기존 이미지/진단 회귀, Reader v31 실제 파서 함수 확인. 실제 모바일 브라우저, Google Drive 다중 선택, 생산 OCR 엔진 대량 실행/PWA 갱신은 아직 미검증.
