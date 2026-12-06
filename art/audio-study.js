// Original Lantern Garden composition, ChatGPT, 2026-12-05.
// Study only: no timers, audio context, storage or network access.
// Events: [beat, MIDI pitch, duration in beats, relative gain].
const melody = [ [0,72,1.5],[2,76,1],[3,79,1],[4,81,1.5],[6,79,1],[7,76,1],
[8,74,1.5],[10,76,1],[11,79,1],[12,76,2],[15,74,1],
[16,72,1.5],[18,76,1],[19,79,1],[20,84,1.5],[22,81,1],[23,79,1],
[24,76,1.5],[26,74,1],[27,72,1],[28,69,1.5],[30,72,1] ];
const bass = [48,48,55,55,45,45,48,48].map((pitch,i)=>[i*4,pitch,3,.022]);
const events = [...melody.map(([beat,pitch,duration])=>[beat,pitch,duration,.035]),...bass].sort((a,b)=>a[0]-b[0]);
const study = { bpm:72, loopBeats:32, events, frequency: midi=>440*2**((midi-69)/12) };
