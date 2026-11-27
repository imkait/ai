"""YOLO26：即時攝影機影像分類；按 q 結束。"""
import cv2
from ultralytics import YOLO

# 以攝影機畫面作為輸入，對每個影格分類。
model = YOLO("yolo26n-cls.pt")
cap = cv2.VideoCapture(0)
if not cap.isOpened():
    raise RuntimeError("無法開啟攝影機")

try:
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        frame = cv2.flip(frame, 1)
        result = model.predict(frame, imgsz=224, verbose=False)[0]
        # top1 是目前畫面最高分的類別編號。
        if result.probs is not None:
            print(result.names[result.probs.top1])
        cv2.imshow("YOLO26 Classify", result.plot())
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
finally:
    # 即使中途出錯，也要釋放攝影機。
    cap.release()
    cv2.destroyAllWindows()
