"""Sign an unsigned Xcode archive for the App Store and upload it to TestFlight.

Uses only the App Store Connect API key. Each run makes a short-lived
distribution certificate and App Store profile, signs every framework and
the app, uploads the IPA, then revokes the certificate and deletes the profile.

usage: ios-sign-upload.py <archive> <bundle id>
env:   KID, ISS, TEAM, RUNNER_TEMP; key file at ~/.appstoreconnect/private_keys/AuthKey_<KID>.p8
"""
import base64, glob, json, os, plistlib, shutil, subprocess, sys, time, urllib.request, urllib.error
import jwt
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID

archive, bundle = sys.argv[1], sys.argv[2]
KID, ISS, TEAM = (os.environ[k].strip() for k in ("KID", "ISS", "TEAM"))
TMP = os.environ.get("RUNNER_TEMP", "/tmp")
KEY = open(os.path.expanduser(f"~/.appstoreconnect/private_keys/AuthKey_{KID}.p8")).read()
API = "https://api.appstoreconnect.apple.com/v1"


def call(method, path, body=None):
    tok = jwt.encode({"iss": ISS, "iat": int(time.time()), "exp": int(time.time()) + 900,
                      "aud": "appstoreconnect-v1"}, KEY, algorithm="ES256", headers={"kid": KID})
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raise SystemExit(f"App Store Connect {method} {path}: {e.code} {e.read().decode()[:600]}")


def run(*cmd, **kw):
    print("+", " ".join(c if len(c) < 80 else c[:77] + "..." for c in cmd))
    return subprocess.run(cmd, check=True, **kw)


cert_id = profile_id = None
keychain = os.path.join(TMP, "ci.keychain-db")
try:
    # 1. short-lived Apple Distribution certificate
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    csr = (x509.CertificateSigningRequestBuilder()
           .subject_name(x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "Polaris CI")]))
           .sign(key, hashes.SHA256()))
    csr_pem = csr.public_bytes(serialization.Encoding.PEM).decode()
    cert = None
    for ctype in ("DISTRIBUTION", "IOS_DISTRIBUTION"):
        try:
            cert = call("POST", "/certificates", {"data": {"type": "certificates", "attributes": {
                "certificateType": ctype, "csrContent": csr_pem}}})["data"]
            break
        except SystemExit as e:
            print(e)
    if not cert:
        raise SystemExit("could not create a distribution certificate (the team may be at its limit)")
    cert_id = cert["id"]
    der = base64.b64decode(cert["attributes"]["certificateContent"])
    x = x509.load_der_x509_certificate(der)
    sha1 = x.fingerprint(hashes.SHA1()).hex().upper()
    p12 = os.path.join(TMP, "ci.p12")
    open(p12, "wb").write(pkcs12.serialize_key_and_certificates(
        b"ci", key, x, None, serialization.PrivateFormat.PKCS12.encryption_builder()
        .kdf_rounds(2048).key_cert_algorithm(pkcs12.PBES.PBESv1SHA1And3KeyTripleDESCBC)
        .hmac_hash(hashes.SHA1()).build(b"ci")))

    run("security", "create-keychain", "-p", "ci", keychain)
    run("security", "set-keychain-settings", "-lut", "3600", keychain)
    run("security", "unlock-keychain", "-p", "ci", keychain)
    run("security", "import", p12, "-k", keychain, "-P", "ci", "-T", "/usr/bin/codesign")
    run("security", "set-key-partition-list", "-S", "apple-tool:,apple:,codesign:", "-s", "-k", "ci", keychain,
        stdout=subprocess.DEVNULL)
    existing = subprocess.run(["security", "list-keychains", "-d", "user"], capture_output=True, text=True).stdout
    run("security", "list-keychains", "-d", "user", "-s", keychain,
        *[k.strip().strip('"') for k in existing.split()])
    # Apple WWDR intermediate so the identity is valid
    wwdr = os.path.join(TMP, "wwdr.cer")
    urllib.request.urlretrieve("https://www.apple.com/certificateauthority/AppleWWDRCAG3.cer", wwdr)
    subprocess.run(["security", "import", wwdr, "-k", keychain], check=False)

    # 2. App Store profile for this bundle id
    bid = [b for b in call("GET", f"/bundleIds?filter[identifier]={bundle}&limit=20")["data"]
           if b["attributes"]["identifier"] == bundle]
    if not bid:  # first build of a new app: register its bundle id
        bid = [call("POST", "/bundleIds", {"data": {"type": "bundleIds", "attributes": {
            "identifier": bundle, "name": os.environ.get("APP_NAME", bundle).replace(".", " "), "platform": "IOS"}}})["data"]]
        print("registered bundle id", bundle)
    bid = bid[0]["id"]
    prof = call("POST", "/profiles", {"data": {"type": "profiles", "attributes": {
        "name": f"Polaris CI {bundle} {int(time.time())}", "profileType": "IOS_APP_STORE"},
        "relationships": {"bundleId": {"data": {"type": "bundleIds", "id": bid}},
                          "certificates": {"data": [{"type": "certificates", "id": cert_id}]}}}})["data"]
    profile_id = prof["id"]
    prof_bytes = base64.b64decode(prof["attributes"]["profileContent"])
    prof_path = os.path.join(TMP, "ci.mobileprovision")
    open(prof_path, "wb").write(prof_bytes)
    decoded = subprocess.run(["security", "cms", "-D", "-i", prof_path], capture_output=True, check=True).stdout
    ents = plistlib.loads(decoded)["Entitlements"]
    ents["get-task-allow"] = False
    ent_path = os.path.join(TMP, "ci.entitlements")
    plistlib.dump(ents, open(ent_path, "wb"))

    # 3. sign everything inside-out
    app = glob.glob(os.path.join(archive, "Products/Applications/*.app"))[0]
    pay = os.path.join(TMP, "ipa", "Payload")
    shutil.rmtree(os.path.dirname(pay), ignore_errors=True)
    os.makedirs(pay)
    dst = os.path.join(pay, os.path.basename(app))
    shutil.copytree(app, dst, symlinks=True)
    shutil.copy(prof_path, os.path.join(dst, "embedded.mobileprovision"))
    sign = ["codesign", "--force", "--keychain", keychain, "--sign", sha1, "--timestamp=none"]
    for fw in sorted(glob.glob(os.path.join(dst, "Frameworks", "*"))):
        run(*sign, "--preserve-metadata=identifier", fw)
    run(*sign, "--entitlements", ent_path, "--generate-entitlement-der", dst)
    run("codesign", "--verify", "--deep", "--strict", dst)

    ipa = os.path.join(TMP, "App.ipa")
    run("/usr/bin/ditto", "-c", "-k", "--keepParent", "--sequesterRsrc", pay, ipa)

    # 4. upload to App Store Connect / TestFlight
    run("xcrun", "altool", "--upload-app", "-f", ipa, "-t", "ios", "--apiKey", KID, "--apiIssuer", ISS)
    print("UPLOADED to App Store Connect")
finally:
    if profile_id:
        try: call("DELETE", f"/profiles/{profile_id}")
        except SystemExit as e: print(e)
    if cert_id:
        try: call("DELETE", f"/certificates/{cert_id}")
        except SystemExit as e: print(e)
    subprocess.run(["security", "delete-keychain", keychain], check=False)
