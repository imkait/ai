"""YOLO26：偵測單張圖片中的物件。"""
import cv2
from ultralytics import YOLO

# 先在終端機切換到程式與圖片所在資料夾，再讀取圖片。
image = cv2.imread("demo01.jpg")
# 讀取失敗時先停止，避免後面使用空圖片。
if image is None:
    raise FileNotFoundError("找不到圖片：demo01.jpg")

height, width = image.shape[:2]
# 保持原本的長寬比例，只把圖片寬度改成 800 像素。
image = cv2.resize(image, (800, round(height * 800 / width)))
# 載入 YOLO26 偵測模型；第一次執行會下載權重。
model = YOLO("yolo26n.pt")
# conf 是最低信心門檻；[0] 取出這張圖片的結果。
result = model.predict(image, conf=0.5, verbose=False)[0]

print(f"偵測到 {len(result.boxes)} 個物件")
for box in result.boxes:
    # 類別編號對照模型的名稱表，再讀出信心分數。
    name = result.names[int(box.cls[0])]
    print(name, f"信心分數：{float(box.conf[0]):.2f}")

# plot() 把方框與標籤畫在圖片上；按任意鍵關閉視窗。
cv2.imshow("YOLO26 Detect", result.plot())
cv2.waitKey(0)
cv2.destroyAllWindows()
