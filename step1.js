
const KEY_EMAIL = "roborock.email";
const KEY_DEVICE = "roborock.deviceIdentifier";
const KEY_USER = "roborock.userData";

// ---------- Encoding helpers ----------

function utf8Bytes(str) {
  const result = [];

  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);

    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1);
      if (next >= 0xDC00 && next <= 0xDFFF) {
        c = 0x10000 + ((c - 0xD800) << 10) + (next - 0xDC00);
        i++;
      }
    }

    if (c < 0x80) {
      result.push(c);
    } else if (c < 0x800) {
      result.push(0xC0 | (c >> 6));
      result.push(0x80 | (c & 63));
    } else if (c < 0x10000) {
      result.push(0xE0 | (c >> 12));
      result.push(0x80 | ((c >> 6) & 63));
      result.push(0x80 | (c & 63));
    } else {
      result.push(0xF0 | (c >> 18));
      result.push(0x80 | ((c >> 12) & 63));
      result.push(0x80 | ((c >> 6) & 63));
      result.push(0x80 | (c & 63));
    }
  }

  return result;
}

function base64(bytes) {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

  let output = "";

  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;

    output += chars[a >> 2];
    output += chars[((a & 3) << 4) | (b >> 4)];
    output += i + 1 < bytes.length
      ? chars[((b & 15) << 2) | (c >> 6)]
      : "=";
    output += i + 2 < bytes.length
      ? chars[c & 63]
      : "=";
  }

  return output;
}

// ---------- MD5 implementation ----------

function md5(input) {
  const bytes = utf8Bytes(input);
  const originalLength = bytes.length;
  const bitLength = originalLength * 8;

  bytes.push(128);

  while (bytes.length % 64 !== 56) {
    bytes.push(0);
  }

  const low = bitLength >>> 0;
  const high = Math.floor(bitLength / 4294967296);

  for (let i = 0; i < 4; i++) {
    bytes.push((low >>> (i * 8)) & 255);
  }

  for (let i = 0; i < 4; i++) {
    bytes.push((high >>> (i * 8)) & 255);
  }

  const shifts = [
    7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
    5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
    4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
    6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21
  ];

  const K = [];
  for (let i = 0; i < 64; i++) {
    K.push(Math.floor(
      Math.abs(Math.sin(i + 1)) * 4294967296
    ) >>> 0);
  }

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < bytes.length; offset += 64) {
    const M = [];

    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      M[i] = (
        bytes[j] |
        (bytes[j + 1] << 8) |
        (bytes[j + 2] << 16) |
        (bytes[j + 3] << 24)
      ) >>> 0;
    }

    let A = a0, B = b0, C = c0, D = d0;

    for (let i = 0; i < 64; i++) {
      let F, g;

      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }

      const sum = (A + F + K[i] + M[g]) >>> 0;
      const shift = shifts[i];

      const rotated = (
        (sum << shift) |
        (sum >>> (32 - shift))
      ) >>> 0;

      const nextB = (B + rotated) >>> 0;

      A = D;
      D = C;
      C = B;
      B = nextB;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const result = [];

  for (const word of [a0, b0, c0, d0]) {
    result.push(word & 255);
    result.push((word >>> 8) & 255);
    result.push((word >>> 16) & 255);
    result.push((word >>> 24) & 255);
  }

  return result;
}

// ---------- Roborock identifiers ----------

function randomDeviceId() {
  const bytes = [];

  for (let i = 0; i < 16; i++) {
    bytes.push(Math.floor(Math.random() * 256));
  }

  return base64(bytes)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

function getClientId(email, deviceId) {
  return base64(md5(email + deviceId));
}

// ---------- UI helpers ----------

async function showMessage(title, message) {
  const alert = new Alert();
  alert.title = title;
  alert.message = message;
  alert.addAction("OK");
  await alert.present();
}

// ---------- Main ----------

const menu = new Alert();
menu.title = "Roborock authentication";
menu.message = "Choose an action.";
menu.addAction("Request email code");
menu.addAction("Login with email code");
menu.addCancelAction("Cancel");

const choice = await menu.present();
if (choice === -1) return;

try {
  if (choice === 0) {
    const input = new Alert();
    input.title = "Roborock email";
    input.addTextField("Email address");
    input.addAction("Send code");
    input.addCancelAction("Cancel");

    if (await input.present() === -1) return;

    const email = input.textFieldValue(0).trim().toLowerCase();

    if (!email || !email.includes("@")) {
      throw new Error("Invalid email address.");
    }

    // Reuse the same device identifier on every run.
    const deviceId = Keychain.contains(KEY_DEVICE)
      ? Keychain.get(KEY_DEVICE)
      : randomDeviceId();

    const clientId = getClientId(email, deviceId);
    Keychain.set("roborock.clientId", clientId);

    const url =
      "https://euiot.roborock.com/api/v1/sendEmailCode" +
      "?username=" + encodeURIComponent(email) +
      "&type=auth";

    const request = new Request(url);
    request.method = "POST";
    request.headers = {
      "header_clientid": clientId
    };

    const response = await request.loadJSON();

    if (response.code !== 200) {
      throw new Error(
        (response.msg || "Request failed") +
        " (code " + response.code + ")"
      );
    }

    Keychain.set(KEY_EMAIL, email);
    Keychain.set(KEY_DEVICE, deviceId);

    await showMessage(
      "Code sent",
      "Check your Roborock email. Your device identifier is saved."
    );

  } else {
    if (
      !Keychain.contains(KEY_EMAIL) ||
      !Keychain.contains(KEY_DEVICE)
    ) {
      throw new Error("Request an email code first.");
    }

    const email = Keychain.get(KEY_EMAIL);
    const deviceId = Keychain.get(KEY_DEVICE);

    const input = new Alert();
    input.title = "Roborock verification";
    input.addSecureTextField("Verification code");
    input.addAction("Login");
    input.addCancelAction("Cancel");

    if (await input.present() === -1) return;

    const code = input.textFieldValue(0).trim();

    if (!code) throw new Error("No code entered.");

    const clientId = getClientId(email, deviceId);

    const url =
      "https://euiot.roborock.com/api/v1/loginWithCode" +
      "?username=" + encodeURIComponent(email) +
      "&verifycode=" + encodeURIComponent(code) +
      "&verifycodetype=AUTH_EMAIL_CODE";

    const request = new Request(url);
    request.method = "POST";
    request.headers = {
      "header_clientid": clientId
    };

    const response = await request.loadJSON();

    if (response.code !== 200) {
      throw new Error(
        (response.msg || "Login failed") +
        " (code " + response.code + ")"
      );
    }

    if (!response.data) {
      throw new Error("Login response contained no account data.");
    }

    Keychain.set(KEY_USER, JSON.stringify(response.data));

    await showMessage(
      "Login successful",
      "Roborock account data saved locally in Keychain."
    );

    // Only show field names, never credential values.
    console.log(
      "Returned account fields:",
      Object.keys(response.data).join(", ")
    );
  }

} catch (error) {
  await showMessage("Roborock error", String(error));
}
