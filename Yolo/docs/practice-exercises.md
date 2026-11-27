# YOLO × Python 練習題庫（高中初學者）

本題庫供教學網頁製作時選用。每題先請學生預測結果，再執行程式、比較實際輸出，最後用一句話解釋差異。建議一堂課完成第 1–3 題；其餘可當進階或分組練習。

## 課前準備

- 先具備 Python 的變數、`for` 迴圈與 `print()` 基礎。若學生尚未學過，網頁需提供簡短補充說明。
- 依網站的環境準備頁使用 uv 建立練習專案，執行 `uv add ultralytics`。將每題程式存成 `practice.py`，在專案資料夾用 `uv run python practice.py` 執行；教師應在課堂前確認 Python、套件與模型版本。
- 以下以官方預訓練模型 `yolo26n.pt`、官方範例圖片 `https://ultralytics.com/images/bus.jpg` 示範。首次執行需下載模型與圖片；正式教材應另備可合法使用的本機圖片，避免課堂網路不穩。
- 執行範例程式時，建立 `practice.py`，每個有程式碼的題目以該題程式取代上一題內容；要求修改前一題的題目則沿用前一題。圖片辨識結果可能隨模型或套件版本改變，因此檢查重點是操作與解釋，不預設固定框數。
- 練習圖片不得包含學生個資；拍攝或使用他人照片前先取得適當同意。

## 基礎：看見與改變預測結果

### 1. 第一張圖片的物件偵測

**目標**：執行第一次圖片偵測，辨認輸出的框、類別與信心分數。

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
results = model.predict("https://ultralytics.com/images/bus.jpg")
results[0].save(filename="practice1.jpg")
print("已儲存 practice1.jpg")
```

**觀察**：打開 `practice1.jpg`，記下兩種看見的物件類別。回答「框」與「信心分數」各表示什麼。若某物件沒有被框起來，也記錄下來。

### 2. 只計算偵測框數

**目標**：從 `Results` 讀取 `boxes`。

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
result = model.predict("https://ultralytics.com/images/bus.jpg")[0]
print("偵測框數：", len(result.boxes))
```

**觀察**：程式印出的框數，是否與標註圖片中的框數相同？若不同，先確認是否使用同一張圖片與同一個模型。

### 3. 列出每個物件的名稱

**目標**：把類別編號轉換成名稱。

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
result = model.predict("https://ultralytics.com/images/bus.jpg")[0]
for box in result.boxes:
    class_id = int(box.cls[0])
    print(result.names[class_id])
```

**觀察**：同一類別可能出現多次嗎？請說明「類別種類數」與「偵測框數」的差別。

## 應用：比較參數與讀取數值

### 4. 信心門檻實驗

**目標**：比較 `conf` 對輸出的影響。

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
source = "https://ultralytics.com/images/bus.jpg"
for threshold in [0.25, 0.5, 0.75]:
    result = model.predict(source, conf=threshold)[0]
    print(threshold, len(result.boxes))
```

**觀察**：先猜哪個門檻會留下最多框，再執行驗證。解釋「門檻提高」對低信心偵測結果的影響；不可直接把高信心當成一定正確。

### 5. 只找人

**目標**：使用 `classes` 過濾類別。官方 COCO 類別中 `person` 的編號為 `0`。

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
result = model.predict("https://ultralytics.com/images/bus.jpg", classes=[0])[0]
result.save(filename="people_only.jpg")
print("人物框數：", len(result.boxes))
```

**觀察**：與第 1 題比較，哪些框消失？請分辨「被過濾」與「模型沒有偵測到」。

### 6. 印出名稱與信心分數

**目標**：讀取 `box.conf`，練習格式化輸出。

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
result = model.predict("https://ultralytics.com/images/bus.jpg")[0]
for box in result.boxes:
    name = result.names[int(box.cls[0])]
    confidence = float(box.conf[0])
    print(f"{name}: {confidence:.2f}")
```

**觀察**：找出最高與最低的信心分數，對照圖片判斷是否合理。說明信心分數是模型輸出，不等於實際正確率。

### 7. 讀取框的位置

**目標**：認識 `xyxy` 四個座標的意思。

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
result = model.predict("https://ultralytics.com/images/bus.jpg")[0]
for box in result.boxes:
    x1, y1, x2, y2 = box.xyxy[0].tolist()
    name = result.names[int(box.cls[0])]
    print(name, round(x1), round(y1), round(x2), round(y2))
```

**觀察**：挑一個框，指出左上角 `(x1, y1)` 與右下角 `(x2, y2)`。思考圖片放大後，座標數字會不會改變。

## 挑戰：整理發現與解釋限制

### 8. 兩張圖片比較

**目標**：一次處理多張圖片，整理比較表。

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
sources = [
    "https://ultralytics.com/images/bus.jpg",
    "https://ultralytics.com/images/zidane.jpg",
]
for result in model.predict(sources):
    print(result.path, len(result.boxes))
```

**觀察**：記下每張圖片的框數、主要類別，以及一個可能的誤判或漏判。圖片不同，框數沒有「應該一樣」的標準答案。

### 9. 小型偵測報告

**目標**：把程式輸出轉成可讀的觀察報告。

選一張可合法使用且不含個資的圖片，分別以 `conf=0.25` 與 `conf=0.5` 執行預測。交付兩張標註結果與一段 100–150 字說明，回答：偵測到什麼、門檻改變後有何差異、模型哪裡可能出錯。這題以解釋與證據為重點，不以框數多寡評分。

## 教師檢查點

- 學生能指出輸入圖片、模型、輸出圖片三者的關係。
- 學生能區分偵測框數、類別名稱與信心分數。
- 學生能根據畫面指出至少一個模型限制，而非只報告程式成功執行。
- 程式、圖片與教材文字在固定版本的教學環境中實際驗證後，才能放入正式網頁。

## 官方參考

- [Ultralytics 安裝與快速入門](https://docs.ultralytics.com/quickstart)
- [uv 安裝與專案管理](https://docs.astral.sh/uv/guides/projects/)
- [Python 使用指南](https://docs.ultralytics.com/usage/python)
- [預測模式、參數與結果物件](https://docs.ultralytics.com/modes/predict)
