"""YOLO26：即時攝影機物件偵測；按 q 結束。"""
import cv2
from ultralytics import YOLO

# 0 表示電腦的預設攝影機。
model = YOLO("yolo26n.pt")
cap = cv2.VideoCapture(0)
if not cap.isOpened():
    raise RuntimeError("無法開啟攝影機")

try:
    # 每次迴圈讀取一個影格，直到讀不到或按 q。
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        frame = cv2.flip(frame, 1)  # 左右翻轉，畫面像照鏡子。
        # 模型每次只預測目前這個影格。
        result = model.predict(frame, conf=0.5, verbose=False)[0]
        for box in result.boxes:
            print(result.names[int(box.cls[0])])
        cv2.imshow("YOLO26 Detect", result.plot())
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
finally:
    # 無論正常結束或發生錯誤，都釋放攝影機。
    cap.release()
    cv2.destroyAllWindows()
