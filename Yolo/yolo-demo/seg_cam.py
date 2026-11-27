"""YOLO26：對影片做實例分割；按 q 結束。"""
import cv2
from ultralytics import YOLO

# 先切換到程式與影片所在資料夾，再逐幀處理影片。
model = YOLO("yolo26n-seg.pt")
cap = cv2.VideoCapture("video06.mp4")
if not cap.isOpened():
    raise FileNotFoundError("無法開啟影片：video06.mp4")

try:
    while True:
        # 影片結束時 ok 會是 False，迴圈就停止。
        ok, frame = cap.read()
        if not ok:
            break
        result = model.predict(frame, verbose=False)[0]
        # 畫面可能沒有可分割物件，避免直接存取空的 masks。
        count = 0 if result.masks is None else len(result.masks.data)
        print("分割物件數：", count)
        cv2.imshow("YOLO26 Segment", result.plot())
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
finally:
    # 關閉影片檔與顯示視窗。
    cap.release()
    cv2.destroyAllWindows()
