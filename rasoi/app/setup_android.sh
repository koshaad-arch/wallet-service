#!/usr/bin/env bash
# Generates the Android/Gradle files Flutter needs (keeps lib/, pubspec.yaml and the provided AndroidManifest.xml)
set -e
flutter create --org com.koshagandhi --project-name rasoi_app --platforms android .
flutter pub get
echo "Done. Start the recipe API, then run:  flutter run"
