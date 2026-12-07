from PIL import Image
import glob, os
base=r"D:\TUGAS SEMESTER 7\TUGAS SEMESTER 7\E-COMMERCE\TUGAS AKHIR\public\assets\photos"
for p in sorted(glob.glob(base+'/**/*.webp', recursive=True)):
    im=Image.open(p)
    print(os.path.relpath(p,base), im.size, round(os.path.getsize(p)/1024),'KB')
