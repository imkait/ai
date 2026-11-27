"""YOLO26：將偵測模型匯出為 ONNX。"""
from ultralytics import YOLO

# 載入 YOLO26 偵測模型；第一次執行會下載權重。
model = YOLO("yolo26n.pt")
# 匯出成 ONNX，方便在支援 ONNX 的環境使用模型。
output_path = model.export(format="onnx")
print("匯出位置：", output_path)
