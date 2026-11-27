"""YOLO26：即時攝影機人體姿態估計；按 q 結束。"""
import cv2
from ultralytics import YOLO

# 0 是預設攝影機；姿態模型會找出畫面中的人體關鍵點。
model = YOLO("yolo26n-pose.pt")
cap = cv2.VideoCapture(0)
if not cap.isOpened():
    raise RuntimeError("無法開啟攝影機")

try:
    while True:
        # 每次讀取一個影格，讀不到就停止。
        ok, frame = cap.read()
        if not ok:
            break
        frame = cv2.flip(frame, 1)
        result = model.predict(frame, verbose=False)[0]
        # 無人入鏡時 keypoints 可能是 None。
        count = 0 if result.keypoints is None else len(result.keypoints)
        print("偵測到的人數：", count)
        cv2.imshow("YOLO26 Pose", result.plot())
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
finally:
    # 用完攝影機一定要釋放，避免其他程式無法使用。
    cap.release()
    cv2.destroyAllWindows()
