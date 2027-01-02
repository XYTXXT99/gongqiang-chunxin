"""Original score for 宫墙春信. No recordings or third-party samples are used.
Render original seamless stereo soundtracks with additive plucked strings,
breathy bamboo flute, bowed low strings and struck bronze. Requires numpy
and ffmpeg. Every melody is written for this game. Reproducible seed.
"""
from pathlib import Path
import math, subprocess, tempfile, wave, sys
import numpy as np

RATE=24000
DEST=Path(__file__).resolve().parents[1]/'game'/'music'
rng=np.random.default_rng(2700)
# Each bar is four beats; tuples are (MIDI pitch, beats), 0 denotes a rest.
DAY=[
[(62,1.5),(64,.5),(66,1),(69,1)],[(71,.75),(69,.25),(66,1.5),(64,1.5)],
[(62,2),(66,.75),(69,.25),(71,1)],[(69,1.5),(66,.5),(64,1),(0,1)],
[(57,1),(62,1),(64,1.5),(66,.5)],[(69,2),(71,.5),(69,.5),(66,1)],
[(76,1),(74,.5),(71,.5),(69,1),(64,1)],[(66,2),(62,1),(0,1)],
[(69,1),(71,.5),(74,.5),(76,2)],[(74,1.5),(71,.5),(69,1),(66,1)],
[(64,1),(66,.5),(69,.5),(71,2)],[(69,1),(64,1),(62,1),(0,1)],
[(57,.75),(62,.25),(66,1),(64,1),(69,1)],[(71,1),(74,1),(76,.75),(74,.25),(71,1)],
[(69,1.5),(66,.5),(64,1),(66,1)],[(62,2.5),(0,1.5)]]
NIGHT=[
[(57,2),(60,1),(62,1)],[(64,2.5),(62,.5),(60,1)],
[(57,1.5),(55,.5),(60,2)],[(62,1),(60,1),(57,2)],
[(64,2),(67,1),(69,1)],[(67,1.5),(64,.5),(62,2)],
[(60,1),(62,.5),(64,.5),(67,2)],[(64,1.5),(60,.5),(57,2)],
[(0,1),(60,1),(62,1),(64,1)],[(69,2),(67,1),(64,1)],
[(62,2),(60,1),(57,1)],[(55,1),(57,2),(0,1)],
[(60,1.5),(64,.5),(67,2)],[(69,1),(67,.5),(64,.5),(62,2)],
[(60,1),(62,1),(64,2)],[(57,3),(0,1)]]
TENSION=[
[(50,1.5),(53,.5),(55,1),(57,1)],[(58,1),(57,1),(53,1),(0,1)],
[(50,.5),(53,.5),(57,1),(60,1),(58,1)],[(57,1.5),(55,.5),(53,2)],
[(53,1),(55,.5),(57,.5),(62,2)],[(60,1),(58,1),(57,1),(0,1)],
[(55,1),(53,.5),(50,.5),(55,1),(57,1)],[(53,2),(50,2)],
[(57,.75),(58,.25),(60,1),(62,1),(65,1)],[(62,1.5),(60,.5),(58,1),(57,1)],
[(55,.5),(57,.5),(53,1),(55,1),(50,1)],[(53,1),(50,2),(0,1)],
[(50,1),(55,1),(57,1),(58,1)],[(60,2),(57,1),(55,1)],
[(53,1.5),(55,.5),(57,1),(53,1)],[(50,3),(0,1)]]

# Two independent melodies for version 0.30, composed for the game rather
# than derived from any recording or pre-existing song.
FEAST=[
[(67,.5),(69,.5),(72,1),(74,.75),(72,.25),(69,1)],
[(67,1),(64,.5),(67,.5),(69,1),(72,1)],
[(74,.5),(76,.5),(79,1.5),(76,.5),(74,1)],
[(72,2),(69,.5),(67,.5),(0,1)],
[(64,.75),(67,.25),(69,1),(72,1.5),(74,.5)],
[(76,1),(74,.5),(72,.5),(69,2)],
[(67,.5),(69,.5),(71,.5),(72,.5),(74,1),(76,1)],
[(74,.75),(72,.25),(69,1),(67,1),(0,1)],
[(76,1.5),(79,.5),(81,1),(79,1)],
[(76,.75),(74,.25),(72,1),(74,.5),(76,.5),(74,1)],
[(69,1),(72,1),(76,1.5),(74,.5)],
[(72,2),(67,1),(0,1)],
[(67,.5),(69,.5),(72,1),(74,1),(72,1)],
[(69,1),(67,.5),(64,.5),(67,1),(69,1)],
[(72,1.5),(74,.5),(69,1),(67,1)],
[(67,2.5),(0,1.5)]]
REFLECT=[
[(60,1.5),(62,.5),(65,2)],[(67,2),(65,.75),(62,.25),(60,1)],
[(57,1),(60,1),(62,2)],[(65,1),(67,1),(62,1),(0,1)],
[(60,2),(65,1),(67,1)],[(69,2.5),(67,.5),(65,1)],
[(62,1.5),(60,.5),(57,2)],[(60,2),(62,1),(0,1)],
[(65,1),(67,.5),(69,.5),(72,2)],[(69,2),(67,1),(65,1)],
[(62,2),(65,1),(67,1)],[(65,.75),(62,.25),(60,2),(0,1)],
[(57,1.5),(60,.5),(62,1),(65,1)],[(67,2),(65,.5),(62,.5),(60,1)],
[(62,1),(65,.5),(62,.5),(60,2)],[(60,3),(0,1)]]

def tone(pitch,dur,kind):
    f=440*2**((pitch-69)/12)
    t=np.arange(max(1,int(dur*RATE)))/RATE
    if kind=='pluck':
        # Bright attack; individual overtones decay at different speeds.
        z=np.zeros_like(t)
        for k in range(1,10):
            z+=np.sin(2*np.pi*f*k*(1+0.00012*k*k)*t+rng.uniform(-.2,.2))/(k**1.35)*np.exp(-t*(1.4+.48*k))
        z+=.035*rng.normal(size=len(t))*np.exp(-t*120)
        z*=np.minimum(1,t/.012)
    elif kind=='flute':
        phase=2*np.pi*f*t+.35*np.sin(2*np.pi*4.8*t)*(1-np.exp(-t*3))
        z=np.sin(phase)+.18*np.sin(2*phase)+.07*np.sin(3*phase)+.04*np.sin(5*phase)
        z+=rng.normal(size=len(t))*.018
        z*=np.minimum(1,t/.09)*np.minimum(1,(dur-t)/.18)*(.83+.17*np.sin(2*np.pi*1.5*t))
    elif kind=='bow':
        ph=2*np.pi*f*t+.23*np.sin(t*2*np.pi*4.1)
        z=(np.sin(ph)+.27*np.sin(2*ph)+.12*np.sin(3*ph)+.07*np.sin(4*ph))*np.minimum(1,t/.35)*np.minimum(1,(dur-t)/.4)
    else:
        z=sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(2+k*.6))/k for k in [1,2.01,2.74,4.11])
        z*=np.minimum(1,t/.024)
    return z*np.minimum(1,np.maximum(0,(dur-t)/.032))

def render(title,melody,bpm,roots,style):
    beat=60/bpm; length=round(16*4*beat*RATE)
    mix=np.zeros((length,2))
    def add(at,pitch,dur,kind,amp,pan):
        if not pitch:return
        signal=tone(pitch,dur,kind)*amp
        idx=(round(at*RATE)+np.arange(len(signal)))%length
        mix[idx,0]+=signal*np.sqrt((1-pan)/2)
        mix[idx,1]+=signal*np.sqrt((1+pan)/2)
    for b,notes in enumerate(melody):
        start=b*4*beat; root=roots[b]
        offset=0
        for j,(pitch,beats) in enumerate(notes):
            if pitch:
                kind='pluck' if style in ('tension','feast') and (style=='tension' or b%4!=2) or b in (0,1,2,3,12,13,14,15) else 'flute'
                freqshift=(12 if kind=='flute' and style=='night' else 0)
                add(start+offset*beat+float(rng.uniform(.005,.021)),pitch+freqshift,
                    min(2.8,beats*beat+.4) if kind=='pluck' else beats*beat*.94+.08,kind,
                    (.16 if style=='reflect' else .19 if kind=='pluck' else .16)*float(rng.uniform(.87,1.06)),-.14)
                if kind=='flute' and j==0:
                    add(start+offset*beat,pitch,1.35,'pluck',.07,.30)
            offset+=beats
        # Sparse zither accompaniment and bowed pedal; vary rhythm in each section.
        add(start,root,beat*3.9,'bow',.045 if style=='feast' else .064 if style!='tension' else .09,.12)
        fifth=root+7
        rhythm=[(0,root+12),(.75,fifth),(1.75,root+12),(2.75,fifth)] if style=='feast' else [(0,root+12),(2.5,fifth)] if style=='reflect' else [(0,root+12),(1.5,fifth),(2.75,root+12)] if style!='tension' else [(0,root+12),(1,fifth),(2.5,root+12),(3.25,fifth)]
        for at,pitch in rhythm:
            add(start+at*beat,pitch,1.8,'pluck',.095 if style!='tension' else .12,.43)
        if b%4==0 or style=='feast' and b%4==2:
            add(start,root-12,2.6,'bell',.028 if style!='tension' else .058,-.30)
        if b%4==3 and style!='tension':
            add(start+3*beat,root+19,1.8,'pluck',.045,.4)
    # Circular stereo room reflections preserve tails across the loop seam.
    dry=mix.copy()
    for seconds,g in [(0.041,.12),(.082,.10),(.13,.09),(.18,.075),(.29,.045),(.41,.024),(.58,.013)]:
        mix+=np.roll(dry[:,::-1],int(seconds*RATE),axis=0)*g
    mix=np.tanh(mix*1.8)
    mix*=0.68/max(.68,np.max(np.abs(mix)))
    with tempfile.TemporaryDirectory() as temp:
        path=Path(temp)/'score.wav'
        with wave.open(str(path),'wb') as w:
            w.setnchannels(2);w.setsampwidth(2);w.setframerate(RATE)
            w.writeframes((mix*32767).astype('<i2').tobytes())
        out=DEST/(title+'.mp3')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(path),'-codec:a','libmp3lame','-b:a','64k','-write_xing','1','-metadata','title='+title,str(out)],check=True)
        print(title,round(length/RATE,2),out.stat().st_size,'peak',round(float(np.max(np.abs(mix))),3),'RMS',round(float(np.sqrt(np.mean(mix**2))),3))
DEST.mkdir(parents=True,exist_ok=True)
if '--new-only' not in sys.argv:
    render('spring-courtyard',DAY,72,[38,35,38,31,38,35,36,38,43,35,36,38,38,35,36,38],'day')
    render('lantern-whispers',NIGHT,64,[33,36,33,31,36,33,31,33,33,36,31,33,36,33,31,33],'night')
    render('hidden-currents',TENSION,84,[38,34,38,36,38,34,36,38,38,34,36,38,38,34,36,38],'tension')
rng=np.random.default_rng(3000)
render('palace-festival',FEAST,92,[43,40,43,36,40,43,40,43,40,36,43,36,43,40,36,43],'feast')
render('years-in-ink',REFLECT,66,[36,36,33,36,36,41,33,36,41,36,38,36,33,41,38,36],'reflect')
