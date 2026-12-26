#if DEBUG
import AVFoundation
import UIKit
import WebKit

/// Only in debug builds: drives the real page on the simulator and prints what it finds.
extension Studio {
    func selfTest() {
        guard ProcessInfo.processInfo.environment["NATAL_TEST"] != nil else { return }
        Task {
            func say(_ s: String) { print("NATAL|" + s); fflush(stdout) }
            func js(_ s: String) async -> String { do { return "\(try await web.callAsyncJavaScript(s, contentWorld: .page) ?? "nil")" } catch { return "ERROR \(error)" } }
            say("start " + (web.url?.absoluteString ?? "no url") + " loading=\(web.isLoading) p=\(web.estimatedProgress)"); try? await Task.sleep(for: .seconds(8)); say("after 8s loading=\(web.isLoading) p=\(web.estimatedProgress) title=" + (web.title ?? ""))
            for _ in 0..<90 { if await js("return !!(window.NatalPause)&&typeof song!=='undefined'&&!!song&&!working?1:0") == "1" { break }; try? await Task.sleep(for: .seconds(1)) }
            say("ready " + (await js("return JSON.stringify({secure:isSecureContext,ve:typeof VideoEncoder,ae:typeof AudioEncoder,utc:song?.root,full:FULL,price,lang:document.documentElement.lang,font:document.fonts.check('900 20px Montserrat'),inset:getComputedStyle(document.querySelector('.top')).paddingTop,over:document.documentElement.scrollWidth-innerWidth})")))
            say("SHOT home"); try? await Task.sleep(for: .seconds(6))
            say("play " + (await js("await toggle();await new Promise(r=>setTimeout(r,2500));return JSON.stringify([ctx.state,now()])")))
            say("duo " + (await js("document.querySelector('[name=duo][value=\"1\"]').checked=true;$('title').value='Luna & Mateo';$('dateb').value='1994-07-09';$('timeb').value='03:20';PB.choose(find('guadalajara')[0]);$('speed').value=82;document.querySelector('[name=style][value=\"3\"]').checked=true;changed();await generate();await new Promise(r=>setTimeout(r,1200));await toggle();await new Promise(r=>setTimeout(r,3500));return JSON.stringify([song.events.length,!!song.p2,$('msg').textContent])")))
            say("SHOT duet"); try? await Task.sleep(for: .seconds(5))
            say("SHOT gift " + (await js("halt();$('gift').click();$('gto').value='Ana';$('gfrom').value='Ramón';$('gmsg').value='Así sonaba el cielo cuando llegaste.';await new Promise(r=>setTimeout(r,2500));let R=$('giftbox').getBoundingClientRect();return JSON.stringify([$('giftbox').open,R.x,R.y,R.width,R.height,innerWidth,innerHeight])"))); try? await Task.sleep(for: .seconds(5))
            say("video " + (await js("$('giftbox').close();let t=performance.now(),b=await makeVideo(view(),song.plan[0][1]*4*song.beat,3,()=>{});await send(b,'t.mp4');await send(wavBlob(song,song.plan[0][1]*4*song.beat,3),'audio.wav');await nat('mux',{name:'t.mp4',audio:'audio.wav'});return JSON.stringify([b.size,Math.round(performance.now()-t)])")))
            let v = AVURLAsset(url: file("t.mp4"))
            if let d = try? await v.load(.duration), let n = try? await v.load(.tracks) { say("mp4 \(d.seconds) s, tracks: " + n.map { $0.mediaType.rawValue }.joined(separator: "+")) } else { say("mp4 unreadable") }
            say("full " + (await js("FULL=true;changed();document.querySelector('[name=bars][value=\"64\"]').checked=true;changed();let t=performance.now();await generate();let w=wavBlob(song);return JSON.stringify([song.len,Math.round(performance.now()-t),w.size,$('msg').textContent])")))
            say("SHOT list " + (await js("$('legend').open=true;$('legend').scrollIntoView();return 1"))); try? await Task.sleep(for: .seconds(5))
            say("SHOT studio " + (await js("$('legend').open=false;$('studio').open=true;bank.motor='hybrid';secs=new Set(['beat']);await apply(true);await ensure();$('studio').scrollIntoView();return JSON.stringify([Object.keys(layers),peakOf(mixed().L,mixed().R)])"))); try? await Task.sleep(for: .seconds(5))
            say("store " + (await js("return JSON.stringify(await nat('store'))")))
            say("SHOT offer " + (await js("FULL=false;changed();buy();return 1"))); try? await Task.sleep(for: .seconds(5))
            say("SHOT guide " + (await js("$('buy').close();$('info').click();await new Promise(r=>setTimeout(r,2000));let R=$('guide').getBoundingClientRect();return JSON.stringify([$('guide').open,R.x,R.y,R.width,R.height])"))); try? await Task.sleep(for: .seconds(4))
            say("END")
        }
    }
}
#endif
