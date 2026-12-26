// Periodos sidéreos en años julianos, https://ssd.jpl.nasa.gov/planets/phys_par.html
const years=[0.2408467,0.61519726,1.0000174,1.8808476,11.862615,29.447498,84.016846,164.79132]
const originalDays=[87.969,224.701,365.256,686.98,4332.59,10759.22,30685,60189]
export function tuning(days){
 if(!Number.isFinite(days)||days<=0)throw new RangeError("Periodo inválido")
 const seconds=days*86400, octaves=Math.ceil(Math.log2(130*seconds)), hz=2**octaves/seconds
 const fractional=69+12*Math.log2(hz/440), midi=Math.round(fractional), cents=(fractional-midi)*100
 const note=['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','La♭','La','Si♭','Si'][midi%12]+(Math.floor(midi/12)-1)
 return {days,octaves,hz,midi,note,cents,temperedHz:440*2**((midi-69)/12)}
}
export const planets=['Mercurio','Venus','Tierra','Marte','Júpiter','Saturno','Urano','Neptuno'].map((planet,i)=>({planet,years:years[i],jpl:tuning(years[i]*365.25),original:tuning(originalDays[i])}))
