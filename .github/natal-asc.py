#!/usr/bin/env python3
"""Natal Synth in App Store Connect (runs in GitHub Actions with the ASC_* secrets).

  natal-asc.py bundle   registers the bundle id
  natal-asc.py iap      creates or completes the one-time purchase: texts, price, availability
  natal-asc.py test     adds the newest build to the internal TestFlight group
  natal-asc.py status   prints where everything stands
"""
import json, os, sys, time, urllib.request, urllib.error
import jwt
KID, ISS, KEY = os.environ["KID"].strip(), os.environ["ISS"].strip(), os.environ["P8"]
API = "https://api.appstoreconnect.apple.com"
BUNDLE, PID = "mx.polarissoundlab.natal", "mx.polarissoundlab.natal.full"


def note(*a):
    m = " ".join(str(x) for x in a)
    print(m); print("::notice title=natal::" + m.replace("\n", " ")[:900])


def call(method, path, body=None, ok=()):
    now = int(time.time())
    tok = jwt.encode({"iss": ISS, "iat": now, "exp": now + 900, "aud": "appstoreconnect-v1"}, KEY, algorithm="ES256", headers={"kid": KID})
    req = urllib.request.Request(path if path.startswith("http") else API + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as r:
            t = r.read(); return json.loads(t) if t else {}
    except urllib.error.HTTPError as e:
        t = e.read().decode()
        if e.code in ok: return {"error": e.code, "text": t}
        note(f"{method} {path.split('?')[0]} -> {e.code}", t[:500]); raise SystemExit(1)


def app_id():
    d = call("GET", f"/v1/apps?filter[bundleId]={BUNDLE}")["data"]
    if not d: note("app record missing"); raise SystemExit(1)
    return d[0]["id"]


def bundle():
    d = [b for b in call("GET", f"/v1/bundleIds?filter[identifier]={BUNDLE}&limit=20")["data"] if b["attributes"]["identifier"] == BUNDLE]
    if d: note("bundle id already registered"); return
    call("POST", "/v1/bundleIds", {"data": {"type": "bundleIds", "attributes": {"identifier": BUNDLE, "name": "Natal Synth", "platform": "IOS"}}})
    note("bundle id registered", BUNDLE)


def iap():
    aid = app_id()
    cur = [x for x in call("GET", f"/v1/apps/{aid}/inAppPurchasesV2?limit=50")["data"] if x["attributes"]["productId"] == PID]
    it = cur[0] if cur else call("POST", "/v2/inAppPurchases", {"data": {"type": "inAppPurchases", "attributes": {
        "name": "Natal Synth Full", "productId": PID, "inAppPurchaseType": "NON_CONSUMABLE",
        "reviewNote": "One-time unlock: full-length pieces (32 and 64 bars), WAV and MIDI export, 30-second video and gift links with the full piece. To see it, tap 32 bars, 64 bars, Download WAV or Export MIDI."},
        "relationships": {"app": {"data": {"type": "apps", "id": aid}}}}})["data"]
    i = it["id"]
    have = {l["attributes"]["locale"] for l in call("GET", f"/v2/inAppPurchases/{i}/inAppPurchaseLocalizations")["data"]}
    for loc, n, d in (("en-US", "Natal Synth Full", "Full pieces, WAV, MIDI, video and gifts"), ("es-MX", "Natal Synth Completo", "Piezas completas, WAV, MIDI, video y regalo")):
        if loc not in have:
            call("POST", "/v1/inAppPurchaseLocalizations", {"data": {"type": "inAppPurchaseLocalizations", "attributes": {"locale": loc, "name": n, "description": d},
                 "relationships": {"inAppPurchaseV2": {"data": {"type": "inAppPurchases", "id": i}}}}})
    sched = call("GET", f"/v2/inAppPurchases/{i}/iapPriceSchedule?include=manualPrices", ok=(404,))
    if not sched.get("included"):
        def point(terr, want):
            u = f"/v2/inAppPurchases/{i}/pricePoints?filter[territory]={terr}&limit=8000"
            while u:
                r = call("GET", u)
                for p in r["data"]:
                    if abs(float(p["attributes"]["customerPrice"]) - want) < .005: return p["id"]
                u = r.get("links", {}).get("next")
            note("no price point", terr, want); raise SystemExit(1)
        us, mx = point("USA", 9.99), point("MEX", 199)
        inc = [{"type": "inAppPurchasePrices", "id": "${%s}" % k, "attributes": {"startDate": None}, "relationships": {
            "inAppPurchaseV2": {"data": {"type": "inAppPurchases", "id": i}}, "inAppPurchasePricePoint": {"data": {"type": "inAppPurchasePricePoints", "id": p}}}} for k, p in (("us", us), ("mx", mx))]
        call("POST", "/v1/inAppPurchasePriceSchedules", {"data": {"type": "inAppPurchasePriceSchedules", "relationships": {
            "inAppPurchase": {"data": {"type": "inAppPurchases", "id": i}}, "baseTerritory": {"data": {"type": "territories", "id": "USA"}},
            "manualPrices": {"data": [{"type": "inAppPurchasePrices", "id": x["id"]} for x in inc]}}}, "included": inc})
        note("price set: 9.99 USD, 199 MXN")
    av = call("GET", f"/v2/inAppPurchases/{i}/inAppPurchaseAvailability", ok=(404,))
    if av.get("error") or not av.get("data"):
        terr = [t["id"] for t in call("GET", "/v1/territories?limit=200")["data"] if t["id"] != "CHN"]
        call("POST", "/v1/inAppPurchaseAvailabilities", {"data": {"type": "inAppPurchaseAvailabilities", "attributes": {"availableInNewTerritories": True},
             "relationships": {"inAppPurchase": {"data": {"type": "inAppPurchases", "id": i}}, "availableTerritories": {"data": [{"type": "territories", "id": t} for t in terr]}}}})
    note("purchase", PID, "state:", call("GET", f"/v2/inAppPurchases/{i}")["data"]["attributes"]["state"])


def test():
    aid = app_id(); want = os.environ.get("BUILD", "")
    for _ in range(50):
        b = [x for x in call("GET", f"/v1/builds?filter[app]={aid}&sort=-uploadedDate&limit=5")["data"] if not want or x["attributes"]["version"] == want]
        if b and b[0]["attributes"]["processingState"] == "VALID": break
        if b and b[0]["attributes"]["processingState"] in ("INVALID", "FAILED"): note("build", b[0]["attributes"]); raise SystemExit(1)
        time.sleep(30)
    else: note("build still processing"); return
    b = b[0]
    gs = call("GET", f"/v1/apps/{aid}/betaGroups?limit=50")["data"]
    g = next((x for x in gs if x["attributes"]["isInternalGroup"]), None) or call("POST", "/v1/betaGroups", {"data": {"type": "betaGroups", "attributes": {
        "name": "Polaris", "isInternalGroup": True, "hasAccessToAllBuilds": True}, "relationships": {"app": {"data": {"type": "apps", "id": aid}}}}})["data"]
    if not call("GET", f"/v1/betaGroups/{g['id']}/betaTesters?limit=10")["data"]:
        for u in call("GET", "/v1/users?limit=20")["data"]:
            if "ACCOUNT_HOLDER" in u["attributes"]["roles"]:
                a = u["attributes"]
                r = call("POST", "/v1/betaTesters", {"data": {"type": "betaTesters", "attributes": {"email": a["username"], "firstName": a["firstName"], "lastName": a["lastName"]},
                    "relationships": {"betaGroups": {"data": [{"type": "betaGroups", "id": g["id"]}]}}}}, ok=(409, 422))
                note("account holder added to the internal group" if not r.get("error") else "tester: " + r["text"][:300])
    loc = call("GET", f"/v1/builds/{b['id']}/betaBuildLocalizations")["data"]
    note("TestFlight build", b["attributes"]["version"], "ready for group", g["attributes"]["name"])


def status():
    aid = app_id()
    for b in call("GET", f"/v1/builds?filter[app]={aid}&sort=-uploadedDate&limit=3")["data"]:
        note("build", b["attributes"]["version"], b["attributes"]["processingState"])
    for x in call("GET", f"/v1/apps/{aid}/inAppPurchasesV2?limit=50")["data"]: note(x["attributes"]["productId"], x["attributes"]["state"])


{"bundle": bundle, "iap": iap, "test": test, "status": status}[sys.argv[1]]()
