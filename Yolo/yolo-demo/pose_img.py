"""YOLO26：找出圖片中的人體關鍵點。"""
import cv2
from ultralytics import YOLO

# 先切換到程式與圖片所在資料夾；姿態模型會找人體關鍵點。
model = YOLO("yolo26n-pose.pt")
result = model.predict("demo05_pose.jpg", verbose=False)[0]

# 先確認有偵測到人，才讀取關鍵點。
if result.keypoints is not None and len(result.keypoints) > 0:
    for person_index, points in enumerate(result.keypoints.xy, start=1):
        nose_x, nose_y = points[0].tolist()  # COCO 關鍵點 0：鼻子
        print(f"人物 {person_index} 的鼻子座標：({nose_x:.0f}, {nose_y:.0f})")
else:
    print("沒有找到人體關鍵點")

# plot() 將關鍵點與骨架畫在原圖上。
cv2.imshow("YOLO26 Pose", result.plot())
cv2.waitKey(0)
cv2.destroyAllWindows()
