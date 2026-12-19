from pathlib import Path
import json,os,sys
here=Path(__file__).resolve().parent
import sherpa_onnx as s
import numpy as np
from scipy import signal
import lameenc
d=Path(os.environ.get('KOKORO_DIR',here/'kokoro-multi-lang-v1_1'))
k=s.OfflineTtsKokoroModelConfig(model=str(next(d.glob('*.onnx'))),voices=str(d/'voices.bin'),tokens=str(d/'tokens.txt'),lexicon=str(d/'lexicon-zh.txt'),data_dir=str(d/'espeak-ng-data'),lang='zh')
tts=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(kokoro=k,num_threads=4)))
print('speakers',tts.num_speakers,tts.sample_rate,flush=True)
def speak(t,sid,speed=1):
    a=tts.generate(t,sid=sid,speed=speed)
    y=np.array(a.samples)
    assert a.sample_rate==24000 and np.max(abs(y))>.005
    i=np.where(abs(y)>np.max(abs(y))*.009)[0]
    return y[max(0,i[0]-1300):i[-1]+2200]
def pitch(y):
    a=signal.sosfilt(signal.butter(3,900,fs=24000,output='sos'),y)
    freq=[]
    for start in range(0,len(a)-1200,240):
        x=a[start:start+1200]
        if np.max(abs(x))<.02:continue
        r=signal.correlate(x,x,method='fft')[1199:]
        peaks,prop=signal.find_peaks(r[62:375],height=.38*r[0])
        if len(peaks):freq.append(24000/(62+peaks[np.argmax(prop['peak_heights'])]))
    return np.percentile(freq,[10,50,90]).astype(int).tolist() if freq else []
if 'scan' in sys.argv:
    for sid in [3,6,8,12,19,24,31,40,47,51,56,*range(58,tts.num_speakers)]:
        y=speak('这一步，你接不住。',sid)
        print(sid,round(len(y)/24000,2),pitch(y),flush=True)
    sys.exit()
lines=json.loads((here.parent.parent/'src'/'lines.json').read_text(encoding='utf8'))
profiles=json.loads((here/'profiles.json').read_text(encoding='utf8'))
assert len(set(p[0] for p in profiles))==len(lines)==len(profiles)
dest=here/'clips'
dest.mkdir(exist_ok=True)
def fencheng(y,j,tone):
    # 每句分别调整停连和语势，前半句扬起，末尾放慢下沉。
    cut,gap,contour=[
        (1.76,.18,[(0,.96),(.62,1.04),(1.41,1.085),(1.76,.98),(2.05,1.075),(2.49,1.01),(2.75,1.04),(3.26,.89)]),
        (1.09,.21,[(0,.95),(.74,1.035),(1.04,.93),(1.25,1.075),(1.6,.995),(1.94,.91)]),
        (.65,.11,[(0,1.03),(.52,1.08),(.83,1.02),(1.14,.97),(1.55,1.045),(2.28,1),(2.74,.90)])
    ][j]
    pos=np.arange(len(y))
    x=np.cumsum(1/(tone*np.interp(pos/24000,*zip(*contour))))
    k=int(x[int(cut*24000)])
    a=np.interp(np.arange(int(x[-1])),x,y)
    a[k-120:k]*=np.linspace(1,0,120)
    a[k:k+120]*=np.linspace(0,1,120)
    a=np.insert(a,k,np.zeros(round(gap*24000)))
    a=signal.sosfilt(signal.butter(2,155,'highpass',fs=24000,output='sos'),a)
    return a+.26*signal.sosfilt(signal.butter(2,[1800,4200],'bandpass',fs=24000,output='sos'),a)
def battle_line(script,i,j,sid,speed,tone):
    def phrase(txt,curve,tempo):
        y=speak(txt,sid,speed*tempo)
        pos=np.arange(len(y))
        times=np.cumsum(1/(tone*np.interp(pos,np.linspace(0,len(y),len(curve)),curve)))
        v=np.interp(np.arange(int(times[-1])),times,y)
        v[:180]*=np.linspace(0,1,180)
        v[-480:]*=np.linspace(1,0,480)
        return v/np.sqrt(np.mean(v*v))
    lift={24:1.14,25:1.1,26:1.16}[i]
    if (i,j)==(25,2):
        head=phrase('主公！',[1.0,.88,.93,1.2,1.24,1.2,1.16],.94)
        tail=phrase('快走！',[1.14,1.21,1.15,1.18,1.04,1.07],.95)
        y=np.r_[head*.95,np.zeros(840),tail,np.zeros(5400)]
    elif '，' in script:
        a,b=script.split('，')
        head=phrase(a+'！',[1.02,lift,1.015,.95],.98)
        contour=[1.0,.98,1.08,1.18,1.09,.96,1.12,1.1,1.08] if (i,j)==(24,0) else [1.08,1.02,1.06,lift,.9]
        tail=phrase(b,contour,1.02 if i==26 else .98)
        y=np.r_[head*.91,np.zeros([2600,2050,1800][j] if i==24 else [3600,3050,2700][j]),tail,np.zeros(5400)]
    else:
        curve=[1.08,1.025,1.16,1.09,.94] if i==24 else [1.03,1.11,1.04,1.15,.92]
        y=np.r_[phrase(script,curve,.96),np.zeros(5400)]
    y+=.25*signal.sosfilt(signal.butter(2,[1300,4100],'bandpass',fs=24000,output='sos'),y)
    ir=np.random.default_rng(i).normal(size=7200)*np.exp(-np.arange(7200)/1700)
    ir[:480]=0
    ir/=np.linalg.norm(ir)
    return y+.135*signal.fftconvolve(y,ir)[:len(y)]
for i,(hero,*texts) in enumerate(lines):
    if sys.argv[1:] and str(i) not in sys.argv[1:]:continue
    sid,speed,tone=profiles[i]
    for j,t in enumerate(texts):
        # Avoid ambiguous readings in the single-character Chinese phonetic lexicon.
        script=t.replace('没过','梅过').replace('者为','者围').replace('合为','合围').replace('应局','映局').replace('斗转','抖转').replace('猜不中','猜不众').replace('调和','条和').replace('有还','有环').replace('有间','有见').replace('一子','一紫')
        slow={(0,0):.90,(2,1):.93,(4,0):.92,(8,0):.94,(10,2):.91,(15,0):.94,(15,2):.92,(17,2):.95}
        if i==22:script=script.replace('如真似幻','如真四幻')
        if i==23:script=script.replace('得意','德意')
        if i==24:script=script.replace('还','环')+('？' if j==1 else '！')
        if i==25 and j==0:script=script.replace('一戟','易戟')+'！'
        if i==30:
            # 两句带节奏的快板和一句拖长的怒喊。
            parts=[
              [('药！',.94,[1,1.18,.91]),('药！',.94,[1,1.24,.96]),('切克闹！',.92,[1.09,1.19,1.14,.87])],
              [('一年级的小偷，',1.08,[1,1.08,.98,1.17]),('二年级的贼！',1.08,[1.1,1.17,1.02,.92])],
              [('诸葛村夫！',.93,[1.12,1.28,1.15,.96]),('哇啊啊啊！',.8,[1.24,1.31,1.15,1.04,.83])]
            ][j]
            pieces=[]
            for txt,tempo,curve in parts:
                z=speak(txt,sid,speed*tempo)
                pos=np.arange(len(z))
                tmap=np.cumsum(1/(tone*np.interp(pos,np.linspace(0,len(z),len(curve)),curve)))
                z=np.interp(np.arange(int(tmap[-1])),tmap,z)
                pieces.extend([z/np.sqrt(np.mean(z*z)),np.zeros([1500,900,3200][j])])
            y=np.concatenate(pieces)
        elif i in (24,25,26):
            y=battle_line(script,i,j,sid,speed,tone)
        elif i==20:
            y=fencheng(speak(script,sid,speed*[1,.94,1][j]),j,tone)
        else:
            y=speak(script,sid,speed*[1,1.03,.98][j]*slow.get((i,j),1))
            y=signal.resample_poly(y,100,round(tone*100))
        y=signal.sosfilt(signal.butter(2,75,'highpass',fs=24000,output='sos'),y)
        y=.91*np.tanh(y*.158/np.sqrt(np.mean(y*y)))
        y[:240]*=np.linspace(0,1,240)
        y[-600:]*=np.linspace(1,0,600)
        enc=lameenc.Encoder()
        enc.set_bit_rate(64)
        enc.set_in_sample_rate(24000)
        enc.set_channels(1)
        enc.set_quality(2)
        data=enc.encode((32767*y).astype('<i2').tobytes())+enc.flush()
        (dest/f'{hero}-{j+1:02}-{t}.mp3').write_bytes(data)
        print(i,j,hero,round(len(y)/24000,2),pitch(y),flush=True)
