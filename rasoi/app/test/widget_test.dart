import 'package:flutter_test/flutter_test.dart';
import 'package:rasoi_app/models.dart';
import 'package:rasoi_app/widgets.dart';

void main() {
  test('minutesLabel formats durations', () {
    expect(minutesLabel(25), '25 min');
    expect(minutesLabel(60), '1 hr');
    expect(minutesLabel(95), '1 hr 35 min');
  });

  test('Nutrition adds and scales', () {
    const a = Nutrition(kcal: 100, protein: 5);
    final b = (a + a).scale(0.5);
    expect(b.kcal, 100);
    expect(b.protein, 5);
  });

  test('MealOption parses API JSON', () {
    final m = MealOption({
      'title': 'Sabzi, Dal & Roti Thali',
      'meal': 'lunch',
      'total_minutes_estimate': 45,
      'items': [
        {'role': 'Sabzi', 'recipe': {'id': 1, 'name': 'Aloo Gobi', 'calories_per_serving': 180}, 'missing': [], 'uses_your': ['Potato']}
      ],
      'family': {
        'adults': 2,
        'kids': 1,
        'servings': 3,
        'nutrition': {'per_adult': {'kcal': 500}, 'per_kid': {'kcal': 300}, 'total': {'kcal': 1300}}
      },
      'missing_ingredients': ['Cauliflower'],
    });
    expect(m.items.single.recipe.name, 'Aloo Gobi');
    expect(m.family.total.kcal, 1300);
    expect(m.family.servings, 3);
  });
}
