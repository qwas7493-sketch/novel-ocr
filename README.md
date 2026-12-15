# Novel OCR Test v0.5

GitHub Pages update package. Upload `novel-ocr-v0.5-update.zip` without extracting. Existing workflow applies it.

- Existing PP-OCRv6 Small model cache (`novel-ocr-models-ppocrv6-small-1`) and model asset URLs unchanged. No automatic model download.
- 1–4× recognition scaling, capped at 4096 pixels per side and 8 megapixels. Preprocess before enlargement. Actual dimensions displayed.
- Original/processed preview toggle, improved experimental light-background normalization, numeric crop adjustment.
- Up to six successful OCR results for the current image in memory, with settings and side-by-side comparison. No automatic extra OCR calls.
- Limited rule-based warnings for selected missing small kana/long-vowel marks, similar kanji and unbalanced quotation marks. No automatic text changes; not a full Japanese grammar or punctuation checker.
- Existing PaddleOCR JSON import, text reordering, Google Vision option and Novel Reader export retained. Google Vision requires active billing and has only local request guard.

Validation: JavaScript syntax, desktop Chromium DOM test with original image (upload, 2× scale, background processing, preview toggle, crop coordinates, warning output). Real PaddleOCR inference and mobile memory/performance not tested in this environment. Background processing and scaling must be evaluated against the original for accuracy. Browser may evict model storage; SDK runtime downloads remain separate.
