import assert from "node:assert/strict";
import test from "node:test";
import { removeInternetPermission, verifyOfflineClientAssets } from "./android-offline-guard.mjs";

const manifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:label="@string/app_name"></application>
    <uses-permission android:name="android.permission.INTERNET" />
</manifest>
`;

test("offline guard removes Internet permission and is idempotent", () => {
  const stripped = removeInternetPermission(manifest);

  assert.doesNotMatch(stripped, /android\.permission\.INTERNET/);
  assert.equal(removeInternetPermission(stripped), stripped);
});

test("offline guard rejects unexpected Android permissions", () => {
  assert.throws(
    () =>
      removeInternetPermission(
        manifest.replace(
          "</manifest>",
          '<uses-permission android:name="android.permission.CAMERA" />\n</manifest>',
        ),
      ),
    /Unexpected Android permissions.*CAMERA/,
  );
});

test("offline guard rejects auth, database, and remote service code in the client bundle", () => {
  assert.deepEqual(verifyOfflineClientAssets({ "app.js": "offline-only" }), []);
  assert.deepEqual(verifyOfflineClientAssets({ "app.js": 'fetch("/api/auth/get-session")' }), [
    'app.js: unexpected offline-client marker "/api/auth"',
  ]);
});
