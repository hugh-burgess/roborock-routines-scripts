
const userData = JSON.parse(Keychain.get("roborock.userData"));
const clientId = Keychain.get("roborock.clientId");

if (!userData || !userData.rriot || !clientId) {
  throw new Error("Saved Roborock credentials are missing.");
}

const rriot = userData.rriot;
const baseUrl = rriot.r.a;

// MD5 implementation (ASCII input is sufficient for API paths).
function md5cycle(x, k) {
  let [a, b, c, d] = x;

  function add(a, b) { return (a + b) | 0; }
  function rol(n, c) { return (n << c) | (n >>> (32 - c)); }
  function cmn(q, a, b, x, s, t) {
    return add(rol(add(add(a, q), add(x, t)), s), b);
  }
  function ff(a,b,c,d,x,s,t) {
    return cmn((b & c) | (~b & d),a,b,x,s,t);
  }
  function gg(a,b,c,d,x,s,t) {
    return cmn((b & d) | (c & ~d),a,b,x,s,t);
  }
  function hh(a,b,c,d,x,s,t) {
    return cmn(b ^ c ^ d,a,b,x,s,t);
  }
  function ii(a,b,c,d,x,s,t) {
    return cmn(c ^ (b | ~d),a,b,x,s,t);
  }

  a=ff(a,b,c,d,k[0],7,-680876936);
  d=ff(d,a,b,c,k[1],12,-389564586);
  c=ff(c,d,a,b,k[2],17,606105819);
  b=ff(b,c,d,a,k[3],22,-1044525330);
  a=ff(a,b,c,d,k[4],7,-176418897);
  d=ff(d,a,b,c,k[5],12,1200080426);
  c=ff(c,d,a,b,k[6],17,-1473231341);
  b=ff(b,c,d,a,k[7],22,-45705983);
  a=ff(a,b,c,d,k[8],7,1770035416);
  d=ff(d,a,b,c,k[9],12,-1958414417);
  c=ff(c,d,a,b,k[10],17,-42063);
  b=ff(b,c,d,a,k[11],22,-1990404162);
  a=ff(a,b,c,d,k[12],7,1804603682);
  d=ff(d,a,b,c,k[13],12,-40341101);
  c=ff(c,d,a,b,k[14],17,-1502002290);
  b=ff(b,c,d,a,k[15],22,1236535329);

  a=gg(a,b,c,d,k[1],5,-165796510);
  d=gg(d,a,b,c,k[6],9,-1069501632);
  c=gg(c,d,a,b,k[11],14,643717713);
  b=gg(b,c,d,a,k[0],20,-373897302);
  a=gg(a,b,c,d,k[5],5,-701558691);
  d=gg(d,a,b,c,k[10],9,38016083);
  c=gg(c,d,a,b,k[15],14,-660478335);
  b=gg(b,c,d,a,k[4],20,-405537848);
  a=gg(a,b,c,d,k[9],5,568446438);
  d=gg(d,a,b,c,k[14],9,-1019803690);
  c=gg(c,d,a,b,k[3],14,-187363961);
  b=gg(b,c,d,a,k[8],20,1163531501);
  a=gg(a,b,c,d,k[13],5,-1444681467);
  d=gg(d,a,b,c,k[2],9,-51403784);
  c=gg(c,d,a,b,k[7],14,1735328473);
  b=gg(b,c,d,a,k[12],20,-1926607734);

  a=hh(a,b,c,d,k[5],4,-378558);
  d=hh(d,a,b,c,k[8],11,-2022574463);
  c=hh(c,d,a,b,k[11],16,1839030562);
  b=hh(b,c,d,a,k[14],23,-35309556);
  a=hh(a,b,c,d,k[1],4,-1530992060);
  d=hh(d,a,b,c,k[4],11,1272893353);
  c=hh(c,d,a,b,k[7],16,-155497632);
  b=hh(b,c,d,a,k[10],23,-1094730640);
  a=hh(a,b,c,d,k[13],4,681279174);
  d=hh(d,a,b,c,k[0],11,-358537222);
  c=hh(c,d,a,b,k[3],16,-722521979);
  b=hh(b,c,d,a,k[6],23,76029189);
  a=hh(a,b,c,d,k[9],4,-640364487);
  d=hh(d,a,b,c,k[12],11,-421815835);
  c=hh(c,d,a,b,k[15],16,530742520);
  b=hh(b,c,d,a,k[2],23,-995338651);

  a=ii(a,b,c,d,k[0],6,-198630844);
  d=ii(d,a,b,c,k[7],10,1126891415);
  c=ii(c,d,a,b,k[14],15,-1416354905);
  b=ii(b,c,d,a,k[5],21,-57434055);
  a=ii(a,b,c,d,k[12],6,1700485571);
  d=ii(d,a,b,c,k[3],10,-1894986606);
  c=ii(c,d,a,b,k[10],15,-1051523);
  b=ii(b,c,d,a,k[1],21,-2054922799);
  a=ii(a,b,c,d,k[8],6,1873313359);
  d=ii(d,a,b,c,k[15],10,-30611744);
  c=ii(c,d,a,b,k[6],15,-1560198380);
  b=ii(b,c,d,a,k[13],21,1309151649);
  a=ii(a,b,c,d,k[4],6,-145523070);
  d=ii(d,a,b,c,k[11],10,-1120210379);
  c=ii(c,d,a,b,k[2],15,718787259);
  b=ii(b,c,d,a,k[9],21,-343485551);

  x[0]=add(a,x[0]);
  x[1]=add(b,x[1]);
  x[2]=add(c,x[2]);
  x[3]=add(d,x[3]);
}

function md5(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    bytes.push(str.charCodeAt(i));
  }

  const originalLength = bytes.length;
  bytes.push(128);

  while (bytes.length % 64 !== 56) bytes.push(0);

  const bitLength = originalLength * 8;
  for (let i = 0; i < 8; i++) {
    bytes.push(i < 4
      ? (bitLength >>> (i * 8)) & 255
      : 0);
  }

  const state = [1732584193, -271733879, -1732584194, 271733878];

  for (let offset = 0; offset < bytes.length; offset += 64) {
    const block = [];
    for (let i = 0; i < 16; i++) {
      const p = offset + i * 4;
      block[i] = (
        bytes[p] |
        (bytes[p+1] << 8) |
        (bytes[p+2] << 16) |
        (bytes[p+3] << 24)
      );
    }
    md5cycle(state, block);
  }

  return state.map(n =>
    [0,8,16,24].map(shift =>
      ((n >>> shift) & 255).toString(16).padStart(2,"0")
    ).join("")
  ).join("");
}

function makeNonce() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

async function makeHawk(path) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = makeNonce();

  const normalized = [
    rriot.u,
    rriot.s,
    nonce,
    timestamp,
    md5(path),
    "",
    ""
  ].join(":");

  const webView = new WebView();
await webView.loadURL("https://example.com");


  const payload = JSON.stringify({
    key: rriot.h,
    message: normalized
  });

  const script = `
    void (async () => {
      try {
        const input = JSON.parse(${JSON.stringify(payload)});
        const encoder = new TextEncoder();

        const key = await crypto.subtle.importKey(
          "raw",
          encoder.encode(input.key),
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["sign"]
        );

        const signature = await crypto.subtle.sign(
          "HMAC",
          key,
          encoder.encode(input.message)
        );

        const bytes = new Uint8Array(signature);
        let binary = "";
        for (const byte of bytes) binary += String.fromCharCode(byte);

        completion(btoa(binary));
      } catch (error) {
        completion("ERROR: " + String(error));
      }
    })();
  `;

  const mac = await webView.evaluateJavaScript(script, true);

  if (String(mac).startsWith("ERROR:")) {
    throw new Error(String(mac));
  }

  return `Hawk id="${rriot.u}",s="${rriot.s}",ts="${timestamp}",nonce="${nonce}",mac="${mac}"`;
}

async function main() {
  // Retrieve home ID using the existing login session.
  const homeRequest = new Request(
    "https://euiot.roborock.com/api/v1/getHomeDetail"
  );

  homeRequest.headers = {
    Authorization: userData.token,
    header_clientid: clientId
  };

  const homeResponse = await homeRequest.loadJSON();

  if (homeResponse.code !== 200) {
    throw new Error(`Home lookup failed: ${homeResponse.code}`);
  }

  const homeId = String(homeResponse.data.rrHomeId);
  const path = `/v3/user/homes/${homeId}`;

  // Sign and retrieve home data.
  const authorization = await makeHawk(path);
  const request = new Request(baseUrl + path);

  request.method = "GET";
  request.headers = {
    Authorization: authorization
  };

  const response = await request.loadJSON();

  if (!response.success || !response.result) {
    throw new Error(
      `Device lookup failed: ${response.msg || response.code || "Unknown response"}`
    );
  }

  const devices = response.result.devices || [];

  if (!devices.length) {
    throw new Error("No devices were returned for this home.");
  }

  // Keep device identifiers in Keychain.
  const savedDevices = devices.map(device => ({
    name: device.name || "Roborock device",
    model: device.model || "",
    duid: device.duid
  }));

  Keychain.set(
    "roborock.devices",
    JSON.stringify(savedDevices)
  );

  const alert = new Alert();
  alert.title = "Roborock devices found";
  alert.message = savedDevices.map(device =>
    `${device.name}\nModel: ${device.model || "Unknown"}`
  ).join("\n\n");

  alert.addAction("OK");
  await alert.present();
}

try {
  await main();
} catch (error) {
  const alert = new Alert();
  alert.title = "Roborock error";
  alert.message = String(error);
  alert.addAction("OK");
  await alert.present();
}
