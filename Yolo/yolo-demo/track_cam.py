"""YOLO26：追蹤影片中的物件並顯示 ID；按 q 結束。"""
import cv2
from ultralytics import YOLO

# 先切換到程式與影片所在資料夾，再追蹤影片中的物件。
model = YOLO("yolo26n.pt")
cap = cv2.VideoCapture("video01.mp4")
if not cap.isOpened():
    raise FileNotFoundError("無法開啟影片：video01.mp4")

try:
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        # persist=True 保留上一個影格的追蹤狀態。
        result = model.track(frame, persist=True, verbose=False)[0]
        # 只有取得追蹤 ID 時，才讀取 box.id。
        if result.boxes is not None and result.boxes.is_track:
            for box in result.boxes:
                print("追蹤 ID：", int(box.id[0]), result.names[int(box.cls[0])])
        cv2.imshow("YOLO26 Track", result.plot())
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
finally:
    # 程式結束時釋放影片檔。
    cap.release()
    cv2.destroyAllWindows()
