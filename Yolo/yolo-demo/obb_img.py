"""YOLO26：偵測圖片中的旋轉邊界框。"""
import cv2
from ultralytics import YOLO

# 先切換到程式與圖片所在資料夾；旋轉框適合傾斜的物件。
model = YOLO("yolo26n-obb.pt")
result = model.predict("demo03.jpg", verbose=False)[0]

# 沒有偵測到旋轉框時 obb 可能是 None。
if result.obb is not None:
    for box in result.obb:
        # xyxyxyxy 依序提供旋轉框四個角的座標。
        print(result.names[int(box.cls[0])], box.xyxyxyxy[0].tolist())
else:
    print("沒有找到旋轉邊界框")

# 將旋轉框畫在圖片上。
cv2.imshow("YOLO26 OBB", result.plot())
cv2.waitKey(0)
cv2.destroyAllWindows()
