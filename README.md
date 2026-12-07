# Smart Crochet Hook

Automated stitch counting for crocheters. A smart crochet hook counts stitches
and sends them over BLE to this mobile app, which tracks crochet stitches in real-time,
projects, subprojects, sessions and progress.

## Features
- Live stitch count from the Smart Hook over BLE, with pause/resume and battery level
- Low battery warning (≤ 30%) and automatic handling of disconnects
- Projects and sub-projects (parts) with stitch/row targets
- Session history and analytics dashboard (speed, progress, estimated completion)
- Works offline (local SQLite) with automatic cloud backup and sync between devices
- Email sign-up with OTP verification
- English and French

## Tech stack
- React Native 0.81 with Expo SDK 54 (dev client)
- react-native-ble-plx for Bluetooth Low Energy
- expo-sqlite for local storage, Supabase for auth and cloud backup
- Zustand for app state
- Jest (jest-expo) for tests

## UI

<img width="207" height="448" alt="IMG_2466" src="https://github.com/user-attachments/assets/1cab5a16-2370-40ba-b054-8db573973201" />
<img width="207" height="448" alt="IMG_3730" src="https://github.com/user-attachments/assets/df2ed0cb-a612-4e44-9959-15953532fd89" />
<img width="207" height="448" alt="IMG_3731" src="https://github.com/user-attachments/assets/064c4ce4-2aef-4ebc-aed8-68b238d30e77" />
<img width="207" height="448" alt="IMG_3732" src="https://github.com/user-attachments/assets/07980f9d-2d87-4486-95d0-4742827d1791" />
<img width="207" height="448" alt="IMG_3733" src="https://github.com/user-attachments/assets/e6a3ffc5-58f4-4084-b0a4-792b9ea37fd6" />
<img width="207" height="448" alt="IMG_3741" src="https://github.com/user-attachments/assets/885e7a88-9808-47d0-b46e-ef7eac9d0425" />
<img width="207" height="448" alt="IMG_3734" src="https://github.com/user-attachments/assets/118f7d15-869a-45d9-828e-6e4c18f49463" />
<img width="207" height="448" alt="IMG_3735" src="https://github.com/user-attachments/assets/732dc017-e0b1-4911-a849-649985993696" />

## Getting started
Requires Node.js, and Xcode (iOS).
Bluetooth does not work in Expo Go, so a development build is needed.

```bash
npm install
npx expo run:ios 
npx expo start --dev-client
```

## Running tests
```bash
npm test
```
