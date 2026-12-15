# Novel OCR Test v0.5

GitHub Pages update package. Upload `novel-ocr-v0.5-update.zip` without extracting. Existing workflow applies it.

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
