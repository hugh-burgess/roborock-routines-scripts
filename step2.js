const userData = JSON.parse(Keychain.get("roborock.userData"));
const email = Keychain.get("roborock.email");
const deviceId = Keychain.get("roborock.deviceIdentifier");

const request = new Request(
  "https://euiot.roborock.com/api/v1/getHomeDetail"
);

request.method = "GET";
request.headers = {
  "Authorization": userData.token,
"header_clientid": Keychain.get("roborock.clientId")
};

try {
  const response = await request.loadJSON();

  if (response.code !== 200) {
    throw new Error(
      `Roborock API error: ${response.code} — ${response.msg || "Unknown error"}`
    );
  }

  const homeId = response.data.rrHomeId;

  const alert = new Alert();
  alert.title = "Roborock Home ID";
  alert.message = `Home ID retrieved successfully:\n\n${homeId}`;
  alert.addAction("OK");
  await alert.present();

} catch (error) {
  const alert = new Alert();
  alert.title = "Request failed";
  alert.message = String(error);
  alert.addAction("OK");
  await alert.present();
}