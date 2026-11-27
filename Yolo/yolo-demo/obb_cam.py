"""YOLO26：對影片做旋轉框偵測；按 q 結束。"""
import cv2
from ultralytics import YOLO

# 先切換到程式與影片所在資料夾，逐幀尋找傾斜的物件。
model = YOLO("yolo26n-obb.pt")
cap = cv2.VideoCapture("video06.mp4")
if not cap.isOpened():
    raise FileNotFoundError("無法開啟影片：video06.mp4")

try:
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        result = model.predict(frame, verbose=False)[0]
        # 有旋轉框時才逐一讀取類別名稱。
        if result.obb is not None:
            for box in result.obb:
                print(result.names[int(box.cls[0])])
        cv2.imshow("YOLO26 OBB", result.plot())
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
finally:
    # 關閉影片檔與顯示視窗。
    cap.release()
    cv2.destroyAllWindows()
