# FieldOps Mobile — React Native (Expo)

Alberta Safety Control field operations mobile app.

## Setup

```bash
npm install
npx expo start
```

## Environment Variables
Create `.env` in root:
```
EXPO_PUBLIC_SUPABASE_URL=your_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_key
```

## Build
```bash
eas build --platform android
eas build --platform ios
```

## Stack
- Expo SDK 52 + Expo Router
- NativeWind v4 (Tailwind)
- React Native Maps
- Supabase (same backend as web)
- React Native Reanimated 3
