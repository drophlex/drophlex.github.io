#!/usr/bin/env python3
"""App Store Connect helper for Polaris apps (runs in GitHub Actions with the ASC_* secrets).

  asc.py status  <bundle-id>                      versions, review state and latest builds
  asc.py submit  <bundle-id> <version> [notes_en] [notes_es]
        puts the newest processed build of <version> on that App Store version
        (creating the version if needed), sets "What's New" and sends it to App Review.
"""
import json, os, sys, time, urllib.request, urllib.error
import jwt

KID, ISS = os.environ["KID"].strip(), os.environ["ISS"].strip()
KEY = os.environ["P8"]
API = "https://api.appstoreconnect.apple.com/v1"


def tok():
    now = int(time.time())
    return jwt.encode({"iss": ISS, "iat": now, "exp": now + 1100, "aud": "appstoreconnect-v1"}, KEY, algorithm="ES256", headers={"kid": KID})


def call(method, path, body=None):
    url = path if path.startswith("http") else API + path
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"Authorization": "Bearer " + tok(), "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as r:
            t = r.read()
            return json.loads(t) if t else {}
    except urllib.error.HTTPError as e:
        print(f"!! {method} {path} -> {e.code}: {e.read().decode()[:1500]}")
        raise


def app_id(bundle):
    return call("GET", f"/apps?filter[bundleId]={bundle}")["data"][0]["id"]


def versions(aid):
    return call("GET", f"/apps/{aid}/appStoreVersions?filter[platform]=IOS&limit=10")["data"]


def builds(aid, ver=None):
    q = f"/builds?filter[app]={aid}&sort=-uploadedDate&limit=10&include=preReleaseVersion"
    if ver:
        q += f"&filter[preReleaseVersion.version]={ver}"
    return call("GET", q)["data"]


def status(bundle):
    aid = app_id(bundle)
    print("APP", aid)
    for v in versions(aid):
        a = v["attributes"]
        print(f"VERSION {a['versionString']:8} state={a.get('appStoreState')} / {a.get('appVersionState')} id={v['id']}")
    for b in builds(aid):
        a = b["attributes"]
        print(f"BUILD {a['version']:6} processing={a['processingState']} uploaded={a['uploadedDate']} expired={a['expired']} id={b['id']}")
    for s in call("GET", f"/reviewSubmissions?filter[app]={aid}&limit=5")["data"]:
        print("REVIEW-SUBMISSION", s["attributes"].get("state"), s["attributes"].get("submittedDate"), s["id"])


def submit(bundle, ver, notes_en, notes_es):
    aid = app_id(bundle)
    # newest processed build of this marketing version
    for _ in range(40):
        want = os.environ.get("BUILD", "").strip()
        bl = [b for b in builds(aid, ver) if b["attributes"]["processingState"] == "VALID" and not b["attributes"]["expired"] and (not want or b["attributes"]["version"] == want)]
        if bl:
            break
        print("waiting for the build to finish processing…"); time.sleep(30)
    else:
        sys.exit("no processed build of " + ver)
    build = bl[0]
    print("using build", build["attributes"]["version"])
    v = next((x for x in versions(aid) if x["attributes"]["versionString"] == ver), None)
    if v is None:
        v = call("POST", "/appStoreVersions", {"data": {"type": "appStoreVersions", "attributes": {"platform": "IOS", "versionString": ver},
                                                    "relationships": {"app": {"data": {"type": "apps", "id": aid}}}}})["data"]
        print("created version", ver)
    state = v["attributes"].get("appStoreState")
    print("version state", state)
    if state in ("WAITING_FOR_REVIEW", "IN_REVIEW"):
        # pull the version back so the new build can go on it (it is resubmitted right after)
        for s in call("GET", f"/reviewSubmissions?filter[app]={aid}&filter[state]=WAITING_FOR_REVIEW,IN_REVIEW")["data"]:
            call("PATCH", f"/reviewSubmissions/{s['id']}", {"data": {"type": "reviewSubmissions", "id": s["id"], "attributes": {"canceled": True}}})
            print("cancelled submission", s["id"])
        for _ in range(30):
            time.sleep(10)
            st = call("GET", f"/appStoreVersions/{v['id']}")["data"]["attributes"]["appStoreState"]
            if st not in ("WAITING_FOR_REVIEW", "IN_REVIEW"):
                break
    call("PATCH", f"/appStoreVersions/{v['id']}/relationships/build", {"data": {"type": "builds", "id": build["id"]}})
    print("build attached")
    # export compliance (no custom encryption)
    try:
        call("PATCH", f"/builds/{build['id']}", {"data": {"type": "builds", "id": build["id"], "attributes": {"usesNonExemptEncryption": False}}})
    except urllib.error.HTTPError:
        pass
    for loc in call("GET", f"/appStoreVersions/{v['id']}/appStoreVersionLocalizations")["data"]:
        lang = loc["attributes"]["locale"]
        text = notes_es if lang.startswith("es") else notes_en
        if text:
            try:
                call("PATCH", f"/appStoreVersionLocalizations/{loc['id']}", {"data": {"type": "appStoreVersionLocalizations", "id": loc["id"], "attributes": {"whatsNew": text}}})
                print("what's new set for", lang)
            except urllib.error.HTTPError:
                print("could not set what's new for", lang)
    sub = call("POST", "/reviewSubmissions", {"data": {"type": "reviewSubmissions", "attributes": {"platform": "IOS"},
                                                       "relationships": {"app": {"data": {"type": "apps", "id": aid}}}}})["data"]
    call("POST", "/reviewSubmissionItems", {"data": {"type": "reviewSubmissionItems", "relationships": {
        "reviewSubmission": {"data": {"type": "reviewSubmissions", "id": sub["id"]}},
        "appStoreVersion": {"data": {"type": "appStoreVersions", "id": v["id"]}}}}})
    call("PATCH", f"/reviewSubmissions/{sub['id']}", {"data": {"type": "reviewSubmissions", "id": sub["id"], "attributes": {"submitted": True}}})
    print("SUBMITTED for review:", ver, "build", build["attributes"]["version"])


if __name__ == "__main__":
    cmd, bundle = sys.argv[1], sys.argv[2]
    if cmd == "status":
        status(bundle)
    else:
        submit(bundle, sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else "", sys.argv[5] if len(sys.argv) > 5 else "")
