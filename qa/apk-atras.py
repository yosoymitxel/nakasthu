"""Prueba temporal: atrás en el APK pausa en vez de cerrar."""
import subprocess, time, base64, re
sh=lambda c: subprocess.run("adb shell "+c,shell=True,capture_output=True,text=True).stdout
def shot(n):
    d=subprocess.run("adb exec-out screencap -p",shell=True,capture_output=True).stdout
    print("@@PNG",n); print(base64.b64encode(d).decode()); print("@@END")
def front():
    return "io.github.yosoymitxel.nakasthu" in "".join(l for l in sh("dumpsys activity activities").splitlines() if "ResumedActivity" in l)
w,h=map(int,re.search(r"(\d+)x(\d+)",sh("wm size")).groups())
print("ABIERTO",front())
sh("uiautomator dump /sdcard/u.xml"); x=sh("cat /sdcard/u.xml")
m=re.search(r'text="Iniciar Juego"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x) or re.search(r'Iniciar Juego[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x)
print("BOTON",bool(m))
cx,cy=((int(m[1])+int(m[3]))//2,(int(m[2])+int(m[4]))//2) if m else (w//2,h//2)
sh(f"input tap {cx} {cy}"); time.sleep(6); shot("apk-1-cine.png")
sh("input keyevent 4"); time.sleep(3); print("TRAS ATRAS 1 (pausa)",front()); shot("apk-2-pausa.png")
sh("input keyevent 4"); time.sleep(3); print("TRAS ATRAS 2 (reanuda)",front()); shot("apk-3-reanuda.png")
