"""bake a seamless loop: the last `cf` seconds are crossfaded into the start"""
import subprocess, sys, numpy as np
src, dst, cf = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1.5
SR = 44100
x = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
n = int(cf*SR)
head, body, tail = x[:n], x[n:-n], x[-n:]
t = np.linspace(0,1,n)[:,None]
mixed = tail*np.cos(t*np.pi/2) + head*np.sin(t*np.pi/2)
y = np.concatenate([body, mixed]); y *= 0.89/np.abs(y).max()
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','96k',dst],input=y.astype('<f4').tobytes(),check=True)
print(dst, round(len(y)/SR,2))
