
const userData = JSON.parse(Keychain.get("roborock.userData"));
const devicesData = JSON.parse(Keychain.get("roborock.devices"));

const devices = Array.isArray(devicesData)
  ? devicesData
  : Array.isArray(devicesData.devices)
    ? devicesData.devices
    : [devicesData];

const device = devices[0];

if (!device?.duid) {
  throw new Error("No device DUID found.");
}

const baseUrl = userData.rriot.r.a.replace(/\/$/, "");
const path = `/user/scene/device/${device.duid}`;
const url = baseUrl + path;

function md5(input) {
  // MD5 implementation for ASCII strings
  function rotateLeft(x, n) {
    return (x << n) | (x >>> (32 - n));
  }

  const bytes = Array.from(input).map(c => c.charCodeAt(0));
  const bitLength = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);

  const low = bitLength >>> 0;
  const high = Math.floor(bitLength / 0x100000000);
  for (let i = 0; i < 4; i++) bytes.push((low >>> (8 * i)) & 255);
  for (let i = 0; i < 4; i++) bytes.push((high >>> (8 * i)) & 255);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const shifts = [
    7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
    5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
    4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
    6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21
  ];
  const K = Array.from({length:64}, (_,i) =>
    Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0
  );

  for (let offset = 0; offset < bytes.length; offset += 64) {
    const M = [];
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      M[i] = (bytes[j] | (bytes[j+1]<<8) |
        (bytes[j+2]<<16) | (bytes[j+3]<<24)) >>> 0;
    }

    let A = a0, B = b0, C = c0, D = d0;

    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) {
        F = (B & C) | (~B & D); g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C); g = (5*i+1)%16;
      } else if (i < 48) {
        F = B ^ C ^ D; g = (3*i+5)%16;
      } else {
        F = C ^ (B | ~D); g = (7*i)%16;
      }

      const temp = D;
      D = C;
      C = B;
      B = (B + rotateLeft(
        (A + F + K[i] + M[g]) >>> 0,
        shifts[i]
      )) >>> 0;
      A = temp;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  return [a0,b0,c0,d0].map(n =>
    [0,8,16,24].map(s =>
      ((n >>> s) & 255).toString(16).padStart(2,"0")
    ).join("")
  ).join("");
}

function processValues(values = {}) {
  const keys = Object.keys(values).sort();
  const text = keys.map(k => `${k}=${values[k]}`).join("&");
  return md5(text);
}


async function makeHawk(path) {
  const r = userData.rriot;
  const timestamp = Math.floor(Date.now() / 1000);
  const nonce = Math.random().toString(36).slice(2, 12);

  const prestr = [
  r.u,
  r.s,
  nonce,
  String(timestamp),
  md5(path),
  "",
  ""
].join(":");

  const webView = new WebView();
  await webView.loadURL("https://example.com");

  const script = `
    (async () => {
      try {
        const raw = Uint8Array.from(
          atob("${btoa(r.h)}"),
          c => c.charCodeAt(0)
        );

        const cryptoKey = await crypto.subtle.importKey(
          "raw",
          raw,
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["sign"]
        );

        const signature = await crypto.subtle.sign(
          "HMAC",
          cryptoKey,
          new TextEncoder().encode(${JSON.stringify(prestr)})
        );

        const result = btoa(
          String.fromCharCode(...new Uint8Array(signature))
        );

        completion(result);
      } catch (error) {
        completion("ERROR: " + error.message);
      }
    })();
  `;

  const result = await webView.evaluateJavaScript(
  `void (async () => {
    try {
      const raw = Uint8Array.from(
        atob("${btoa(r.h)}"),
        c => c.charCodeAt(0)
      );

      const cryptoKey = await crypto.subtle.importKey(
        "raw",
        raw,
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      );

      const signature = await crypto.subtle.sign(
        "HMAC",
        cryptoKey,
        new TextEncoder().encode(${JSON.stringify(prestr)})
      );

      completion(btoa(
        String.fromCharCode(...new Uint8Array(signature))
      ));
    } catch (error) {
      completion("ERROR: " + error.message);
    }
  })();`,
  true
);

  if (typeof result !== "string" || result.startsWith("ERROR:")) {
    throw new Error("Hawk signing failed: " + String(result));
  }

  return `Hawk id="${r.u}",s="${r.s}",ts="${timestamp}",nonce="${nonce}",mac="${result}"`;
}

console.log("API host:", baseUrl);
console.log("Region:", userData.region);
console.log("Hawk user present:", Boolean(userData.rriot.u));
console.log("Hawk secret present:", Boolean(userData.rriot.h));
console.log("Hawk salt present:", Boolean(userData.rriot.s));


const headers = {
  Authorization: await makeHawk(path),
  "Content-Type": "application/json"
};

const request = new Request(url);
request.method = "GET";
request.headers = headers;

const response = await request.loadJSON();

QuickLook.present(response);
