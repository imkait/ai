"""YOLO26：追蹤物件並畫出移動軌跡；按 q 結束。"""
from collections import defaultdict

import cv2
import numpy as np
from ultralytics import YOLO

# 先切換到程式與影片所在資料夾，再追蹤影片中的物件。
model = YOLO("yolo26n.pt")
cap = cv2.VideoCapture("video01.mp4")
if not cap.isOpened():
    raise FileNotFoundError("無法開啟影片：video01.mp4")

# 將每個追蹤 ID 的歷史座標分開保存。
track_history = defaultdict(list)
try:
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        # persist=True 讓追蹤 ID 延續到下一個影格。
        result = model.track(frame, persist=True, tracker="botsort.yaml", verbose=False)[0]
        image = result.plot()

        # 沒有有效追蹤 ID 時只顯示原本的偵測結果。
        if result.boxes is not None and result.boxes.is_track:
            # xywh 的前兩個數字是每個偵測框的中心座標。
            centers = result.boxes.xywh.cpu().tolist()
            track_ids = result.boxes.id.int().cpu().tolist()
            for (x, y, _, _), track_id in zip(centers, track_ids):
                history = track_history[track_id]
                history.append((int(x), int(y)))
                # 只留下最近 90 個點，避免軌跡無限增長。
                if len(history) > 90:
                    history.pop(0)
                # 至少兩個點才能連成一條線。
                if len(history) >= 2:
                    points = np.array(history, dtype=np.int32).reshape(-1, 1, 2)
                    cv2.polylines(image, [points], isClosed=False,
                                  color=(230, 230, 0), thickness=3)

        cv2.imshow("YOLO26 Track Trail", image)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
finally:
    # 關閉影片檔與所有 OpenCV 視窗。
    cap.release()
    cv2.destroyAllWindows()
