// Lightweight wrappers over the API's JSON. The raw maps are kept so they can be
// stored offline (favourites, meal plan) and re-created later.

double toD(dynamic v) => v == null ? 0.0 : (v as num).toDouble();
int toI(dynamic v) => v == null ? 0 : (v as num).toInt();
List<String> toSL(dynamic v) => v == null ? <String>[] : (v as List).map((e) => e.toString()).toList();
Map<String, dynamic> toMap(dynamic v) => v == null ? <String, dynamic>{} : Map<String, dynamic>.from(v as Map);

class Nutrition {
  final double kcal, protein, carbs, fat, fiber;
  const Nutrition({this.kcal = 0, this.protein = 0, this.carbs = 0, this.fat = 0, this.fiber = 0});

  factory Nutrition.fromJson(dynamic m) {
    if (m == null) return const Nutrition();
    final map = toMap(m);
    return Nutrition(
      kcal: toD(map['kcal']),
      protein: toD(map['protein']),
      carbs: toD(map['carbs']),
      fat: toD(map['fat']),
      fiber: toD(map['fiber']),
    );
  }

  Nutrition operator +(Nutrition o) => Nutrition(
        kcal: kcal + o.kcal,
        protein: protein + o.protein,
        carbs: carbs + o.carbs,
        fat: fat + o.fat,
        fiber: fiber + o.fiber,
      );

  Nutrition scale(double f) =>
      Nutrition(kcal: kcal * f, protein: protein * f, carbs: carbs * f, fat: fat * f, fiber: fiber * f);
}

class RecipeSummary {
  final Map<String, dynamic> raw;
  RecipeSummary(this.raw);

  int get id => toI(raw['id']);
  String get slug => (raw['slug'] ?? '').toString();
  String get name => (raw['name'] ?? '').toString();
  String get englishName => (raw['english_name'] ?? '').toString();
  String get description => (raw['description'] ?? '').toString();
  String get cuisine => (raw['cuisine'] ?? '').toString();
  String get course => (raw['course'] ?? '').toString();
  String get category => (raw['category'] ?? '').toString();
  String get mainIngredient => (raw['main_ingredient'] ?? '').toString();
  String get difficulty => (raw['difficulty'] ?? '').toString();
  String get cookingMethod => (raw['cooking_method'] ?? '').toString();
  int get spiceLevel => toI(raw['spice_level']);
  int get totalMinutes =>
      raw['total_minutes'] != null ? toI(raw['total_minutes']) : toI(toMap(raw['time'])['total_minutes']);
  Nutrition get nutrition => Nutrition.fromJson(raw['nutrition_per_serving']);
  int get calories => raw['calories_per_serving'] != null ? toI(raw['calories_per_serving']) : nutrition.kcal.round();
  Map<String, bool> get diet => toMap(raw['diet']).map((k, v) => MapEntry(k, v == true));
  List<String> get allergens => toSL(raw['allergens']);
  List<String> get tags => toSL(raw['tags']);
  Map<String, dynamic> get _variant => toMap(raw['variant']);
  String get kind => (_variant['kind'] ?? 'base').toString();
  int? get baseId => _variant['base_id'] == null ? null : toI(_variant['base_id']);
  String? get dietVariant => _variant['diet_variant']?.toString();
  String? get methodVariant => _variant['method_variant']?.toString();

  /// Compact form for offline storage (drops long fields not needed in lists).
  Map<String, dynamic> toStore() => Map<String, dynamic>.from(raw)
    ..remove('ingredients')
    ..remove('steps')
    ..remove('tips');
}

class IngredientLine {
  final Map<String, dynamic> raw;
  IngredientLine(this.raw);
  String get key => (raw['key'] ?? '').toString();
  String get name => (raw['name'] ?? '').toString();
  String get display => (raw['display'] ?? name).toString();
  String? get note => raw['note']?.toString();
}

class FamilyInfo {
  final Map<String, dynamic> raw;
  FamilyInfo(this.raw);
  int get adults => toI(raw['adults']);
  int get kids => toI(raw['kids']);
  int get servings => toI(raw['servings']);
  Map<String, dynamic> get _n => toMap(raw['nutrition']);
  Nutrition get perAdult => Nutrition.fromJson(_n['per_adult']);
  Nutrition get perKid => Nutrition.fromJson(_n['per_kid']);
  Nutrition get total => Nutrition.fromJson(_n['total']);
}

class RecipeDetail extends RecipeSummary {
  RecipeDetail(super.raw);

  int get servings => toI(raw['servings']);
  Map<String, dynamic> get time => toMap(raw['time']);
  int get prepMinutes => toI(time['prep_minutes']);
  int get cookMinutes => toI(time['cook_minutes']);
  int get waitMinutes =>
      toI(time['soak_minutes']) + toI(time['marinate_minutes']) + toI(time['ferment_minutes']);
  List<IngredientLine> get ingredients =>
      ((raw['ingredients'] as List?) ?? const []).map((e) => IngredientLine(toMap(e))).toList();
  List<String> get steps =>
      ((raw['steps'] as List?) ?? const []).map((e) => (toMap(e)['text'] ?? '').toString()).toList();
  List<String> get tips => toSL(raw['tips']);
  List<String> get pairsWith => toSL(raw['pairs_with']);
  FamilyInfo? get family => raw['family'] == null ? null : FamilyInfo(toMap(raw['family']));
}

class MealItem {
  final Map<String, dynamic> raw;
  MealItem(this.raw);
  String get role => (raw['role'] ?? '').toString();
  RecipeSummary get recipe => RecipeSummary(toMap(raw['recipe']));
  List<String> get missing => toSL(raw['missing']);
  List<String> get usesYour => toSL(raw['uses_your']);
}

class MealOption {
  final Map<String, dynamic> raw;
  MealOption(this.raw);
  String get title => (raw['title'] ?? '').toString();
  String get meal => (raw['meal'] ?? '').toString();
  List<MealItem> get items => ((raw['items'] as List?) ?? const []).map((e) => MealItem(toMap(e))).toList();
  int get totalMinutes => toI(raw['total_minutes_estimate']);
  FamilyInfo get family => FamilyInfo(toMap(raw['family']));
  List<String> get missingIngredients => toSL(raw['missing_ingredients']);
}

class Ingredient {
  final String key;
  final String name;
  final String category;
  final List<String> aliases;
  final bool isPantry;
  final int recipeCount;
  Ingredient({
    required this.key,
    required this.name,
    required this.category,
    required this.aliases,
    required this.isPantry,
    required this.recipeCount,
  });

  factory Ingredient.fromJson(Map<String, dynamic> m) => Ingredient(
        key: (m['key'] ?? '').toString(),
        name: (m['name'] ?? '').toString(),
        category: (m['category'] ?? '').toString(),
        aliases: toSL(m['aliases']),
        isPantry: m['is_pantry'] == true,
        recipeCount: toI(m['recipe_count']),
      );

  Map<String, dynamic> toJson() => {
        'key': key,
        'name': name,
        'category': category,
        'aliases': aliases,
        'is_pantry': isPantry,
        'recipe_count': recipeCount,
      };

  /// "Potato" from "Potato", "Okra" from "Okra (bhindi)".
  String get shortName => name.replaceAll(RegExp(r'\s*\(.*?\)'), '').trim();
}

/// A chosen ingredient: what we send to the API (`term`) and what we show (`label`).
class IngredientPick {
  final String term;
  final String label;
  const IngredientPick(this.term, this.label);
  Map<String, dynamic> toJson() => {'term': term, 'label': label};
  factory IngredientPick.fromJson(Map<String, dynamic> m) =>
      IngredientPick((m['term'] ?? '').toString(), (m['label'] ?? '').toString());
  @override
  bool operator ==(Object other) => other is IngredientPick && other.term == term;
  @override
  int get hashCode => term.hashCode;
}

class ShoppingItem {
  final String id;
  final String text;
  final String? recipe;
  bool done;
  ShoppingItem({required this.id, required this.text, this.recipe, this.done = false});
  Map<String, dynamic> toJson() => {'id': id, 'text': text, 'recipe': recipe, 'done': done};
  factory ShoppingItem.fromJson(Map<String, dynamic> m) => ShoppingItem(
        id: (m['id'] ?? '').toString(),
        text: (m['text'] ?? '').toString(),
        recipe: m['recipe']?.toString(),
        done: m['done'] == true,
      );
}

/// One planned meal slot (can hold a full meal with several dishes).
class PlanEntry {
  final String title;
  final List<RecipeSummary> items;
  final double kcalPerAdult;
  PlanEntry({required this.title, required this.items, required this.kcalPerAdult});
  Map<String, dynamic> toJson() => {
        'title': title,
        'items': items.map((e) => e.toStore()).toList(),
        'kcal': kcalPerAdult,
      };
  factory PlanEntry.fromJson(Map<String, dynamic> m) => PlanEntry(
        title: (m['title'] ?? '').toString(),
        items: ((m['items'] as List?) ?? const []).map((e) => RecipeSummary(toMap(e))).toList(),
        kcalPerAdult: toD(m['kcal']),
      );
}
