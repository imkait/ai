# Yolo 教學網頁

提供高中生初學者閱讀的 YOLO 圖文教學網站，主題是使用 Python 與 Ultralytics 完成入門實作。

網站使用純 HTML、CSS 與 JavaScript，包含基礎教材與 YOLO26 範例庫；教材範例使用 Python。開發前請先閱讀 [AGENTS.md](AGENTS.md) 與 [handoff.md](handoff.md)。

線上網站：[https://imkait.github.io/yolo/](https://imkait.github.io/yolo/)；原始碼：[GitHub 儲存庫](https://github.com/imkait/yolo)。

## 瀏覽網站

開啟 [index.html](index.html)，先讀 [基礎知識](knowledge.html)中的 YOLO、IoU、mAP、NMS 與 YOLO26 效能圖，再依序閱讀環境準備、圖片偵測、結果判讀與練習任務。[YOLO26 範例庫](demos.html)分七個主題，提供 14 支可複製、下載的程式，以及 5 張圖片與 6 段影片的預覽和下載。[資料集與類別對照](faq.html#datasets)整理 COCO 80 類與 ImageNet-1k 1,000 類的中英文名稱、來源與 CSV 清單。網站使用分開的 CSS、JavaScript 檔案。

執行 `node scripts/check-site.mjs` 可檢查站內連結、錨點、範例與素材；執行 `node --check assets/js/site.js` 與 `node --check assets/js/datasets.js` 可檢查 JavaScript 語法。更新 `yolo-demo/*.py` 後，執行 `node scripts/build-demo-pages.mjs` 重新產生範例頁；更新類別對照後，執行 `node scripts/build-dataset-page.mjs`。網站瀏覽不需要建置。

教材中的 Python 範例使用 uv 建立獨立專案，以 `uv add ultralytics` 加入依賴、`uv run python` 執行程式。進階範例另需 `uv add opencv-python numpy`。YOLO26 模型權重首次執行時由 Ultralytics 下載；既有 YOLO11 權重不供新範例使用。正式教學環境與版本仍待教師確認；網站展示教學程式碼，不會在網頁中執行模型。

`yolo-demo/` 的 14 支 Python 程式均已更新為 YOLO26，並沿用原檔名；原有圖片與影片仍可下載。下載程式及其素材後，請放在同一資料夾，先在終端機切換到該資料夾，再執行 `uv run python 檔名.py`。圖片與影片範例直接使用相對檔名讀取素材。

教材規劃中的分級練習見 [docs/practice-exercises.md](docs/practice-exercises.md)。

初學者實作時可查閱 [常用參數與語法](parameters.html) 與 [常見問題](faq.html)，了解參數調整、Python 符號、影片流程及排錯步驟。網站現有 17 頁。
