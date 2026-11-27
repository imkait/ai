"""YOLO26：對單張圖片做實例分割。"""
import cv2
from ultralytics import YOLO

# 先切換到程式與圖片所在資料夾；分割模型會畫出物件輪廓。
model = YOLO("yolo26n-seg.pt")
result = model.predict("demo02.jpg", verbose=False)[0]

# 沒有分割結果時 masks 可能是 None，先檢查再計數。
count = 0 if result.masks is None else len(result.masks.data)
print(f"分割出 {count} 個物件")
for box in result.boxes:
    print(result.names[int(box.cls[0])])

# plot() 把分割輪廓與類別畫在圖片上。
cv2.imshow("YOLO26 Segment", result.plot())
cv2.waitKey(0)
cv2.destroyAllWindows()
