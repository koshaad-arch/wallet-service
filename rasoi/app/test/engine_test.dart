// Runs the on-device recipe engine against the real bundled database (built in CI).
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:rasoi_app/local_engine.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  late LocalEngine engine;
  final dbFile = File('assets/recipes.db');

  setUpAll(() async {
    sqfliteFfiInit();
    final db = await databaseFactoryFfi.openDatabase(dbFile.absolute.path, options: OpenDatabaseOptions(readOnly: true));
    engine = LocalEngine(db);
  });

  test('database has 100,000 recipes', () async {
    final r = await engine.search({}, page: 1);
    expect(r.total, 100000);
    expect(r.items.length, 20);
  }, skip: !dbFile.existsSync());

  test('text search and filters', () async {
    final r = await engine.search({'q': 'dosa', 'diet': 'jain'});
    expect(r.total, greaterThan(10));
    expect(r.items.every((e) => e.diet['jain'] == true), isTrue);
  }, skip: !dbFile.existsSync());

  test('recipe scaled for a family', () async {
    final d = await engine.recipe('masala-dosa', adults: 2, kids: 2);
    expect(d.name, 'Masala Dosa');
    expect(d.servings, 4);
    expect(d.ingredients, isNotEmpty);
    expect(d.steps, isNotEmpty);
    expect(d.family!.total.kcal, greaterThan(d.family!.perAdult.kcal));
  }, skip: !dbFile.existsSync());

  test('variants, random and suggest', () async {
    final d = await engine.recipe('punjabi-aloo-sabzi');
    final v = await engine.variants(d.id);
    expect(v.length, greaterThan(1));
    final a = await engine.random(seed: 'x', count: 3);
    final b = await engine.random(seed: 'x', count: 3);
    expect(a.map((e) => e.id).toList(), b.map((e) => e.id).toList());
    final s = await engine.suggest('pav bh');
    expect(s.any((m) => m['name'].toString().contains('Pav Bhaji')), isTrue);
  }, skip: !dbFile.existsSync());

  test('what can I cook, with Hindi names', () async {
    final r = await engine.byIngredients(have: ['aloo', 'pyaz', 'tamatar', 'matar'], maxMissing: 0);
    expect(r.total, greaterThan(0));
    expect(r.matches.first['missing'], isEmpty);
  }, skip: !dbFile.existsSync());

  test('meal suggestions for lunch and dinner', () async {
    for (final meal in ['breakfast', 'lunch', 'snack', 'dinner']) {
      final r = await engine.suggestMeals(meal: meal, have: ['aloo', 'paneer', 'tamatar'], adults: 2, kids: 1, seed: 's', count: 3);
      expect(r.meals, isNotEmpty, reason: meal);
      expect(r.servings, 3);
      expect(r.meals.first.items, isNotEmpty);
    }
  }, skip: !dbFile.existsSync());

  test('Gujarati family gets Gujarati home-style meals', () async {
    const guj = ['Gujarati', 'Kathiawadi', 'Surti', 'Kutchi'];
    for (final meal in ['lunch', 'dinner']) {
      final r = await engine.suggestMeals(
        meal: meal,
        have: ['aloo', 'tamatar', 'dahi', 'pyaz'],
        adults: 2,
        kids: 1,
        seed: 'gujarati-$meal',
        count: 4,
        filters: {'home_cuisine': 'gujarati'},
      );
      expect(r.meals, isNotEmpty, reason: meal);
      for (final m in r.meals) {
        final shaak = m.items.where((i) => i.role == 'Shaak' || i.role == 'Dal' || i.role == 'Khichdi' || i.role == 'Thepla');
        for (final i in shaak) {
          expect(guj.contains(i.recipe.cuisine), isTrue, reason: '${m.title}: ${i.recipe.name} (${i.recipe.cuisine})');
        }
        // everyday versions, not millet / multigrain experiments
        expect(m.items.any((i) => RegExp('Millet|Quinoa|Multigrain').hasMatch(i.recipe.name)), isFalse, reason: m.title);
      }
      // ignore: avoid_print
      print('$meal: ${r.meals.map((m) => '${m.title} = ${m.items.map((i) => i.recipe.name).join(' + ')}').join('  ||  ')}');
    }
  }, skip: !dbFile.existsSync());

  test('ingredients and taxonomy', () async {
    final ings = await engine.ingredients();
    expect(ings.length, greaterThan(200));
    expect(ings.any((i) => i.aliases.contains('aloo')), isTrue);
    final t = await engine.taxonomy();
    expect((t['cuisines'] as List).length, greaterThan(20));
  }, skip: !dbFile.existsSync());

  test('quantity formatting', () {
    expect(fmtQty(1.5), '1½');
    expect(fmtQty(0.25), '¼');
    expect(fmtQty(3), '3');
    expect(pluralName('Tomato'), 'Tomatoes');
  });
}
