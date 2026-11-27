# 高雄市立楠梓高中 AI學習太空站

這座互動式 3D 太空站是楠梓高中 AI 課程的共同入口。學生可以從人工智慧概念出發，動手訓練影像分類模型，再探索電腦視覺與物件偵測。[進入 AI 學習太空站](https://imkait.github.io/ai/)

![太空站首頁，左側為課程選單，右側為可旋轉的四座課程艙](課程艙首頁預覽.png)

## 選擇課程

| 課程艙 | 適合的學習目標 |
| --- | --- |
| 01　[AI人工智慧概論](https://imkait.github.io/ML/) | 從這裡開始認識人工智慧與機器學習。 |
| 02　[TeachableMachine影像辨識初心者](https://imkait.github.io/ai/TeachableMachine/) | 練習蒐集樣本、訓練影像分類模型，並用新樣本測試效果。 |
| 03　[OpenCV電腦視覺](https://imkait.github.io/ai/OpenCV/) | 透過影像處理與比對範例，探索程式如何分析畫面。 |
| 04　[Yolo物件偵測](https://imkait.github.io/ai/Yolo/) | 搭配示範影片與 Python 範例，練習辨識、定位與追蹤物件。 |

拖曳太空站可改變觀察角度。點選艙體、艙號或選單中的課程名稱即可進入教材。鍵盤使用者可用 Tab 選取課程，再按 Enter 開啟。畫面上的「暫停動態」與「重設視角」可以控制場景。使用手機或無法載入 WebGL 時，也可以直接使用文字選單。

## 在本機預覽

網站使用 HTML、CSS、JavaScript 與 Three.js，首頁的 3D 引擎隨專案提供。若已安裝 Git 與 Python 3，可在終端機執行下列指令。

```sh
git clone https://github.com/imkait/ai.git
cd ai
python -m http.server 8000
```

接著用瀏覽器開啟[本機首頁](http://localhost:8000/)。AI人工智慧概論連至獨立的課程網站，其餘三門課由本專案的同名資料夾提供。

## 維護與發佈

| 要調整的內容 | 對應檔案 |
| --- | --- |
| 課程名稱、順序與網址 | `index.html`。艙體與編號會讀取課程選單的連結。 |
| 桌機與手機版面 | `styles.css` |
| 艙體外觀、位置與選取燈號 | `station-model.js` |
| 拖曳、動畫、艙體選取與靜態備援 | `station.js` |
| 教材與示範素材 | `TeachableMachine/`、`OpenCV/`、`Yolo/` |

GitHub Pages 從 `main` 分支的根目錄發佈。更新教材時請保留相對路徑與資料夾名稱的大小寫。新增實體課程艙時，請一併新增選單連結及模型，並確認兩者順序一致。

專案隨附的 Three.js 採用 MIT 授權，授權條款見 [Three.js LICENSE](vendor/three-LICENSE.txt)。
