const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const createApp = require('../src/app');
const { normalizeAndValidateUrl, buildQrOptions } = require('../src/utils/qrGenerator');

const DATA_FILE = path.join(__dirname, '..', 'data', 'qr-records.json');

function startTestServer() {
  const app = createApp();
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`,
      });
    });
  });
}

test('normalizeAndValidateUrl normalizes protocol and rejects unsafe schemes', () => {
  assert.equal(normalizeAndValidateUrl('example.com/hello'), 'https://example.com/hello');
  assert.equal(normalizeAndValidateUrl('http://localhost:3000/test'), 'http://localhost:3000/test');
  assert.throws(() => normalizeAndValidateUrl('javascript:alert(1)'), /Only http:\/\/ and https:\/\//);
  assert.throws(() => normalizeAndValidateUrl('ftp://example.com/file'), /Only http:\/\/ and https:\/\//);
  assert.throws(() => normalizeAndValidateUrl('   '), /valid URL/);
});

test('buildQrOptions validates hex colors, bounds width and margin', () => {
  const opts = buildQrOptions({
    foregroundColor: '#1D4ED8',
    backgroundColor: 'invalid-color',
    width: 5000,
    margin: -3,
    errorCorrectionLevel: 'h',
  });

  assert.equal(opts.foregroundColor, '#1D4ED8');
  assert.equal(opts.backgroundColor, '#FFFFFF');
  assert.equal(opts.width, 1024);
  assert.equal(opts.margin, 0);
  assert.equal(opts.errorCorrectionLevel, 'H');
});

test('QR API end-to-end link lifecycle (create, list, download PNG/SVG, access redirect, delete)', async () => {
  const backupExists = fs.existsSync(DATA_FILE);
  const backupContent = backupExists ? fs.readFileSync(DATA_FILE, 'utf8') : null;

  const { server, baseUrl } = await startTestServer();
  let createdId = null;

  try {
    const userACookie = 'qr_studio_uid=user_a_session_1234';
    const userBCookie = 'qr_studio_uid=user_b_session_5678';

    // 1. Health check sets cookie when missing
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.match(healthRes.headers.get('set-cookie') || '', /qr_studio_uid=/);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.success, true);
    assert.equal(healthBody.status, 'ok');

    // 2. Create Link QR as User A
    const createRes = await fetch(`${baseUrl}/api/qr/link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: userACookie,
      },
      body: JSON.stringify({
        url: 'openai.com',
        title: 'OpenAI Home',
        foregroundColor: '#1D4ED8',
      }),
    });
    assert.equal(createRes.status, 201);
    const createBody = await createRes.json();
    assert.equal(createBody.success, true);
    assert.equal(createBody.data.type, 'link');
    assert.equal(createBody.data.ownerId, 'user_a_session_1234');
    assert.equal(createBody.data.targetUrl, 'https://openai.com/');
    assert.ok(createBody.data.qrDataUrl.startsWith('data:image/png;base64,'));
    createdId = createBody.data._id;

    // 3. List & search for User A returns record, User B does not see User A's QR
    const listResA = await fetch(`${baseUrl}/api/qr?type=link&search=OpenAI`, {
      headers: { Cookie: userACookie },
    });
    assert.equal(listResA.status, 200);
    const listBodyA = await listResA.json();
    assert.ok(listBodyA.data.some((item) => item._id === createdId));

    const listResB = await fetch(`${baseUrl}/api/qr`, {
      headers: { Cookie: userBCookie },
    });
    assert.equal(listResB.status, 200);
    const listBodyB = await listResB.json();
    assert.equal(listBodyB.data.some((item) => item._id === createdId), false);

    // 4. Download PNG
    const pngRes = await fetch(`${baseUrl}/api/qr/${createdId}/download?format=png&size=320`);
    assert.equal(pngRes.status, 200);
    assert.equal(pngRes.headers.get('content-type'), 'image/png');
    assert.match(pngRes.headers.get('content-disposition'), /attachment; filename=/);
    const pngBytes = new Uint8Array(await pngRes.arrayBuffer());
    assert.equal(pngBytes[0], 0x89);
    assert.equal(pngBytes[1], 0x50); // 'P'

    // 5. Download SVG
    const svgRes = await fetch(`${baseUrl}/api/qr/${createdId}/download?format=svg`);
    assert.equal(svgRes.status, 200);
    assert.match(svgRes.headers.get('content-type'), /image\/svg\+xml/);
    const svgText = await svgRes.text();
    assert.match(svgText, /<svg/);

    // 6. Access redirect & scan count increment
    const accessRes = await fetch(`${baseUrl}/r/${createBody.data.shortCode}`, {
      redirect: 'manual',
    });
    assert.equal(accessRes.status, 302);
    assert.equal(accessRes.headers.get('location'), 'https://openai.com/');

    const detailRes = await fetch(`${baseUrl}/api/qr/${createdId}`);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.data.scanCount, 1);

    // 7. Photo endpoint without file returns 400
    const emptyPhotoRes = await fetch(`${baseUrl}/api/qr/photo`, {
      method: 'POST',
      headers: { Cookie: userACookie },
    });
    assert.equal(emptyPhotoRes.status, 400);

    // 8. User B cannot delete User A's QR, User A can
    const forbiddenDelRes = await fetch(`${baseUrl}/api/qr/${createdId}`, {
      method: 'DELETE',
      headers: { Cookie: userBCookie },
    });
    assert.equal(forbiddenDelRes.status, 403);

    const delRes = await fetch(`${baseUrl}/api/qr/${createdId}`, {
      method: 'DELETE',
      headers: { Cookie: userACookie },
    });
    assert.equal(delRes.status, 200);

    const missingRes = await fetch(`${baseUrl}/api/qr/${createdId}`);
    assert.equal(missingRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (backupExists) {
      fs.writeFileSync(DATA_FILE, backupContent, 'utf8');
    } else if (fs.existsSync(DATA_FILE)) {
      fs.unlinkSync(DATA_FILE);
    }
  }
});
