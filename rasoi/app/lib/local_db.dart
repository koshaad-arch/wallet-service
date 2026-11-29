import 'dart:io';

import 'package:flutter/services.dart';
import 'package:path/path.dart' as p;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:sqflite/sqflite.dart';

/// Copies the bundled recipe database out of the APK on first launch (or after an app update
/// that ships new data) and opens it read-only.
Future<Database> openBundledDb(SharedPreferences prefs) async {
  final dir = await getDatabasesPath();
  final path = p.join(dir, 'recipes.db');
  final version = (await rootBundle.loadString('assets/recipes.version')).trim();
  final exists = await databaseExists(path);
  if (!exists || prefs.getString('dbVersion') != version) {
    await Directory(dir).create(recursive: true);
    final data = await rootBundle.load('assets/recipes.db');
    await File(path).writeAsBytes(data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes), flush: true);
    await prefs.setString('dbVersion', version);
  }
  return openDatabase(path, readOnly: true, singleInstance: true);
}
