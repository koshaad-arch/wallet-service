# Rasoi: Indian vegetarian meal ideas from what is in your kitchen

An Android app (Flutter) with all **100,000 Indian vegetarian recipes built in**. It works fully offline, with no server needed. You can optionally switch to an online server running the Indian Vegetarian Recipes API in Settings.

**How it works:** type, tap or say your ingredients, choose **breakfast, lunch, snack or dinner**, say how many **adults and kids** you are cooking for, and Rasoi suggests complete meals. A lunch might be a sabzi, a dal, a roti or rice, and a raita. Quantities are scaled for your family, and nutrition is shown per adult, per kid and for the whole family.

## Features

| Area | What you get |
|---|---|
| **Cook (home)** | Ingredient input in English or Hindi/regional names (aloo, pyaz, bhindi, palak…) with instant suggestions, **voice input**, one-tap quick-add chips, "My pantry" staples, big meal buttons (picks the right meal for the time of day), adults and kids counters, a mild-for-kids switch, and quick filters (under 30 min, high protein) |
| **Suggestions** | **Complete meals** (thali-style combinations) with family calories, protein, what each dish uses from your kitchen, what is missing, plus *Add to shopping list* and *Add to plan* buttons. A **Single recipes** tab ranks dishes by how few ingredients you are missing, and *More ideas* shuffles the suggestions |
| **Recipe page** | Time, difficulty, spice, cuisine, cooking method, diet badges and allergen warnings. A **family servings changer** rescales the ingredients. **Nutrition** is shown per adult, per kid and for the family. The ingredient checklist pre-ticks what you have, and anything unticked can go to the shopping list. Also: step-by-step method, tips, *goes well with*, **other versions** (Jain, vegan, Instant Pot, air fryer…), share, save and add to plan |
| **Cooking mode** | One big step per screen, the screen stays on, **automatic timers** for steps that mention minutes (with an alarm), and an ingredients sheet |
| **Explore** | Search with autocomplete, today's picks, collections (quick, high protein, kids' lunchbox, Jain, vegan, vrat, festive, millet, under 250 kcal, one-pot, monsoon, street food), dish categories, regional cuisines, and a filter sheet (course, diet, region, difficulty, time, spice, original recipes only) |
| **Planner** | 7-day breakfast, lunch and dinner plan with calories per adult per day. **Auto-plan lunch & dinner** fills the week, and **Shopping list for this week** adds everything you need, scaled for your family and skipping your pantry |
| **Shopping list** | Grouped by recipe, tick off, swipe to delete, add your own items, share on WhatsApp, clear ticked items |
| **Saved** | Favourites (**available offline**), recently viewed, and your cooking history |
| **Settings** | Family size, diet (Jain, vegan, no onion/garlic, gluten-free), allergies, pantry, light/dark theme, server address with a connection test, and the welcome tour |

## 1. (Optional) Run the API

Not needed: the app has the recipes built in. To use a server instead, turn on *Settings → Use an online recipe server*.

In the `indian-veg-recipes-api` project:

```bash
npm install
npm start          # http://localhost:3000
```

The app needs the latest API version, which adds `/meals/suggest`, family scaling and Hindi ingredient names.

## 2. Set up and run the app

Requirements: Flutter 3.22 or newer, Android Studio (or the Android SDK), and an emulator or a phone with USB debugging.

```bash
cd rasoi/api && npm install && node scripts/build-mobile-db.js ../app/assets/recipes.db   # bundles the recipes
cd ../app
setup_android.bat        # Windows   (or ./setup_android.sh on macOS/Linux)
flutter run
```

The setup script runs `flutter create` to generate the Android Gradle files. Your `lib/`, `pubspec.yaml` and `android/app/src/main/AndroidManifest.xml` are kept, because `flutter create` does not overwrite existing files.

**Server address:**
- **Emulator:** the default `http://10.0.2.2:3000/api/v1` works.
- **Real phone on the same Wi-Fi:** open *Settings → Recipe server* in the app and enter `http://<your-PC-IP>:3000/api/v1` (run `ipconfig` on Windows to find the IP), then tap *Test & save*. On Windows, allow Node.js through the firewall when asked.
- **Deployed server:** use your HTTPS URL, and the API key if you set `API_KEYS`.

## 3. Build an APK

```bash
flutter build apk --release
# → build/app/outputs/flutter-apk/app-release.apk  (install it on any Android phone)
```

For the Play Store, build `flutter build appbundle` and set up signing ([Flutter docs](https://docs.flutter.dev/deployment/android)).

## Project structure

```
lib/
  main.dart            app + theme
  state.dart           AppState: profile, pantry, favourites, plan, shopping list (saved on device)
  api.dart             API client
  models.dart          JSON wrappers (recipes, meals, nutrition)
  widgets.dart         shared UI: recipe tiles, counters, nutrition panels
  screens/
    onboarding.dart    welcome → family → diet → pantry
    home_shell.dart    bottom navigation
    cook.dart          ingredients → meal → family → suggest
    results.dart       complete meals + single recipes
    recipe_detail.dart recipe page
    cook_mode.dart     step-by-step cooking with timers
    explore.dart, recipe_list.dart, planner.dart, shopping.dart, saved.dart, settings.dart, pantry.dart
```

## Notes

- All data is stored on the phone (shared_preferences). No account is needed.
- Nutrition values are estimates. A child portion is counted as about 60% of an adult portion.
- Plain-HTTP traffic is allowed (`usesCleartextTraffic`) so the app can reach your local server. Remove it once you deploy over HTTPS.
- Voice input uses the phone's speech recogniser (Google app), set to Indian English (`en_IN`).
- There are no recipe photos in the dataset, so the app uses colourful category emoji tiles.
- To set an app icon, add `flutter_launcher_icons`.
