"""YOLO26：以雙手腕關鍵點計算距離；按 q 結束。"""
import cv2
from ultralytics import YOLO

# 讀取攝影機，找出第一個人的左右手腕。
model = YOLO("yolo26n-pose.pt")
cap = cv2.VideoCapture(0)
if not cap.isOpened():
    raise RuntimeError("無法開啟攝影機")

try:
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        frame = cv2.flip(frame, 1)
        result = model.predict(frame, verbose=False)[0]
        # 先拿到原畫面，稍後自行畫手腕連線與距離。
        image = result.plot(kpt_line=False, kpt_radius=0, boxes=False)
        points = result.keypoints

        # COCO 姿態關鍵點：9 是左手腕、10 是右手腕。
        if points is not None and len(points) > 0:
            left = points.xy[0][9].tolist()
            right = points.xy[0][10].tolist()
            # 缺少任一手腕座標時不計算距離。
            if all(value > 0 for value in left + right):
                x1, y1 = map(int, left)
                x2, y2 = map(int, right)
                # 用兩點距離公式計算像素距離。
                distance = int(((x1 - x2) ** 2 + (y1 - y2) ** 2) ** 0.5)
                cv2.line(image, (x1, y1), (x2, y2), (0, 0, 255), 3)
                cv2.putText(image, f"{distance} px", (20, 40),
                            cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)

        cv2.imshow("YOLO26 Wrist Distance", image)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
finally:
    # 程式結束時釋放攝影機並關閉視窗。
    cap.release()
    cv2.destroyAllWindows()
