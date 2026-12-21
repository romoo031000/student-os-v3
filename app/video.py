import cv2
import numpy as np

video = cv2.VideoWriter("hasil.mp4", cv2.VideoWriter_fourcc(*"mp4v"), 30, (1280, 720))
for i in range(150):  # 150 frame / 30 fps = 5 detik
    frame = np.zeros((720, 1280, 3), dtype=np.uint8)  # latar hitam
    cv2.putText(frame, "Halo, ini video gw!", (i * 3, 360),
                cv2.FONT_HERSHEY_SIMPLEX, 2, (255, 255, 255), 3)
    video.write(frame)
video.release()
