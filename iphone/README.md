# Daybrush for iPhone

A native app around the same lessons as the website, one folder up.

- `phone.js`: saved sketchbook, camera, daily reminder, share sheet, taps you can feel. The website's `app.js`, `account.js` and `ui.js` use it only when it's there.
- `build.js`: gathers every lesson and picture into `www/`, so the app works with no connection.
- `ios/`: the Xcode project, made with Capacitor.

Build (Node 24, Xcode 26 or later): `npm ci && node build.js && npx cap sync ios`, then open `ios/App/App.xcodeproj`.
Every push to the `iphone` branch builds it on GitHub and runs `AppUITests` on a simulated iPhone.
