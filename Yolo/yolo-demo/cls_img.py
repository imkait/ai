"""YOLO26：將整張圖片分類。"""
import cv2
from ultralytics import YOLO

# 先切換到程式與圖片所在資料夾；分類模型判斷整張圖的類別。
model = YOLO("yolo26n-cls.pt")
result = model.predict("demo04.jpg", imgsz=224, verbose=False)[0]

# 有分類分數時，top1 是最高分的類別編號。
if result.probs is not None:
    class_id = result.probs.top1
    print("預測類別：", result.names[class_id])
    print("信心分數：", f"{float(result.probs.top1conf):.2f}")

# 在視窗顯示分類結果，按任意鍵關閉。
cv2.imshow("YOLO26 Classify", result.plot())
cv2.waitKey(0)
cv2.destroyAllWindows()
