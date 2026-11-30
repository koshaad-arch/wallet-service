import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api.dart';
import 'local_db.dart';
import 'local_engine.dart';
import 'models.dart';

/// Default server: 10.0.2.2 is your computer when running in the Android emulator.
/// On a real phone use your computer's Wi-Fi IP (e.g. http://192.168.1.20:3000/api/v1)
/// or your deployed server URL.
const String kDefaultApi = 'http://10.0.2.2:3000/api/v1';

const Map<String, String> kDietLabels = {
  'jain': 'Jain',
  'vegan': 'Vegan',
  'no_onion_garlic': 'No onion & garlic',
  'gluten_free': 'Gluten-free',
};

const Map<String, String> kAllergyLabels = {
  'dairy': 'Dairy',
  'gluten': 'Gluten',
  'peanut': 'Peanuts',
  'tree_nuts': 'Tree nuts',
  'sesame': 'Sesame',
  'soy': 'Soy',
};

/// Common staples offered during onboarding / in the pantry editor.
const List<IngredientPick> kStaples = [
  IngredientPick('basmati_rice', 'Rice'),
  IngredientPick('wheat_flour', 'Atta'),
  IngredientPick('toor_dal', 'Toor dal'),
  IngredientPick('moong_dal', 'Moong dal'),
  IngredientPick('besan', 'Besan'),
  IngredientPick('semolina', 'Sooji / Rava'),
  IngredientPick('poha', 'Poha'),
  IngredientPick('milk', 'Milk'),
  IngredientPick('curd', 'Curd'),
  IngredientPick('onion', 'Onion'),
  IngredientPick('tomato', 'Tomato'),
  IngredientPick('potato', 'Potato'),
  IngredientPick('peanuts', 'Peanuts'),
  IngredientPick('coconut', 'Coconut'),
  IngredientPick('ghee', 'Ghee'),
];

int _clampInt(int v, int lo, int hi) => v < lo ? lo : (v > hi ? hi : v);

class AppState extends ChangeNotifier {
  late SharedPreferences _prefs;
  late RecipeService api;
  late LocalEngine local;
  bool useServer = false; // false = recipes built into the app (works offline)

  // Settings & profile
  String apiBase = kDefaultApi;
  String apiKey = '';
  bool onboarded = false;
  int adults = 2;
  int kids = 0;
  bool kidFriendly = true;
  String homeCuisine = 'gujarati'; // see cuisines.dart
  bool quickEasy = true; // everyday dishes ready in 30 minutes, no overnight soaking
  Set<String> diets = {};
  Set<String> allergies = {};
  ThemeMode themeMode = ThemeMode.system;

  // Kitchen
  List<IngredientPick> current = []; // what the user typed on the Cook screen
  List<IngredientPick> pantry = []; // things they always have
  bool usePantry = true;
  List<Ingredient> ingredientCatalog = [];

  // Collections
  Map<int, Map<String, dynamic>> favourites = {}; // id -> summary
  Map<int, Map<String, dynamic>> offline = {}; // id -> full recipe (for favourites)
  List<Map<String, dynamic>> recent = [];
  List<Map<String, dynamic>> cooked = []; // {recipe: summary, at: iso}
  List<ShoppingItem> shopping = [];
  Map<String, Map<String, PlanEntry>> plan = {}; // 'yyyy-mm-dd' -> slot -> entry

  Future<void> load() async {
    _prefs = await SharedPreferences.getInstance();
    apiBase = _prefs.getString('apiBase') ?? kDefaultApi;
    apiKey = _prefs.getString('apiKey') ?? '';
    useServer = _prefs.getBool('useServer') ?? false;
    local = LocalEngine(await openBundledDb(_prefs));
    api = useServer ? ApiClient(apiBase, apiKey: apiKey) : local;
    onboarded = _prefs.getBool('onboarded') ?? false;
    adults = _prefs.getInt('adults') ?? 2;
    kids = _prefs.getInt('kids') ?? 0;
    kidFriendly = _prefs.getBool('kidFriendly') ?? true;
    homeCuisine = _prefs.getString('homeCuisine') ?? 'gujarati';
    quickEasy = _prefs.getBool('quickEasy') ?? true;
    usePantry = _prefs.getBool('usePantry') ?? true;
    diets = (_prefs.getStringList('diets') ?? []).toSet();
    allergies = (_prefs.getStringList('allergies') ?? []).toSet();
    final tm = _prefs.getInt('themeMode') ?? 0;
    themeMode = ThemeMode.values[tm < 0 || tm > 2 ? 0 : tm];
    current = _list('current').map(IngredientPick.fromJson).toList();
    pantry = _list('pantry').map(IngredientPick.fromJson).toList();
    ingredientCatalog = _list('catalog').map(Ingredient.fromJson).toList();
    favourites = {for (final m in _list('favourites')) toI(m['id']): m};
    offline = {for (final m in _list('offline')) toI(m['id']): m};
    recent = _list('recent');
    cooked = _list('cooked');
    shopping = _list('shopping').map(ShoppingItem.fromJson).toList();
    final planRaw = _prefs.getString('plan');
    if (planRaw != null) {
      final m = toMap(jsonDecode(planRaw));
      plan = m.map((day, slots) => MapEntry(
            day,
            toMap(slots).map((slot, e) => MapEntry(slot, PlanEntry.fromJson(toMap(e)))),
          ));
    }
    refreshCatalog(); // fire and forget
  }

  List<Map<String, dynamic>> _list(String key) {
    final s = _prefs.getString(key);
    if (s == null) return [];
    try {
      return ((jsonDecode(s) as List?) ?? const []).map((e) => toMap(e)).toList();
    } catch (_) {
      return [];
    }
  }

  void _saveList(String key, List<dynamic> list) => _prefs.setString(key, jsonEncode(list));

  void _changed() => notifyListeners();

  // ---------------- profile & settings ----------------
  Future<void> completeOnboarding() async {
    onboarded = true;
    await _prefs.setBool('onboarded', true);
    _changed();
  }

  Future<void> resetOnboarding() async {
    onboarded = false;
    await _prefs.setBool('onboarded', false);
    _changed();
  }

  void setFamily(int a, int k) {
    adults = _clampInt(a, 0, 30);
    kids = _clampInt(k, 0, 30);
    if (adults + kids == 0) adults = 1;
    _prefs.setInt('adults', adults);
    _prefs.setInt('kids', kids);
    _changed();
  }

  void setHomeCuisine(String id) {
    homeCuisine = id;
    _prefs.setString('homeCuisine', id);
    _changed();
  }

  void setQuickEasy(bool v) {
    quickEasy = v;
    _prefs.setBool('quickEasy', v);
    _changed();
  }

  void setKidFriendly(bool v) {
    kidFriendly = v;
    _prefs.setBool('kidFriendly', v);
    _changed();
  }

  void toggleDiet(String d) {
    diets.contains(d) ? diets.remove(d) : diets.add(d);
    _prefs.setStringList('diets', diets.toList());
    _changed();
  }

  void toggleAllergy(String a) {
    allergies.contains(a) ? allergies.remove(a) : allergies.add(a);
    _prefs.setStringList('allergies', allergies.toList());
    _changed();
  }

  void setTheme(ThemeMode m) {
    themeMode = m;
    _prefs.setInt('themeMode', m.index);
    _changed();
  }

  Future<void> setServer(String base, String key) async {
    apiBase = base.trim();
    apiKey = key.trim();
    if (useServer) api = ApiClient(apiBase, apiKey: apiKey);
    await _prefs.setString('apiBase', apiBase);
    await _prefs.setString('apiKey', apiKey);
    _changed();
    refreshCatalog();
  }

  Future<void> setUseServer(bool v) async {
    useServer = v;
    api = v ? ApiClient(apiBase, apiKey: apiKey) : local;
    await _prefs.setBool('useServer', v);
    _changed();
    refreshCatalog();
  }

  /// Diet & allergy filters to send with every search.
  Map<String, String> get prefFilters => {
        if (diets.isNotEmpty) 'diet': diets.join(','),
        if (allergies.isNotEmpty) 'exclude_allergens': allergies.join(','),
      };

  // ---------------- ingredients ----------------
  Future<void> refreshCatalog() async {
    try {
      final list = await api.ingredients();
      if (list.isNotEmpty) {
        ingredientCatalog = list;
        _saveList('catalog', list.map((e) => e.toJson()).toList());
        _changed();
      }
    } catch (_) {
      // offline: keep cached catalog
    }
  }

  Ingredient? ingredientByKey(String key) {
    for (final i in ingredientCatalog) {
      if (i.key == key) return i;
    }
    return null;
  }

  bool isPantryStaple(String key) => ingredientByKey(key)?.isPantry ?? false;

  /// Local, instant ingredient search over names and Hindi/regional aliases.
  List<({Ingredient ing, String matched})> searchIngredients(String query, {int limit = 8}) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty) return [];
    final scored = <({Ingredient ing, String matched, int score})>[];
    for (final i in ingredientCatalog) {
      int best = 0;
      String matched = i.shortName;
      void check(String text, bool isAlias) {
        final t = text.toLowerCase();
        int s = 0;
        if (t == q) {
          s = 100;
        } else if (t.startsWith(q)) {
          s = 70;
        } else if (t.contains(q)) {
          s = 40;
        }
        if (s > best) {
          best = s;
          matched = isAlias ? text : i.shortName;
        }
      }

      check(i.shortName, false);
      check(i.name, false);
      for (final a in i.aliases) {
        check(a, true);
      }
      if (best > 0) {
        final bonus = (i.isPantry ? 0 : 10) + (i.recipeCount > 1000 ? 5 : 0);
        scored.add((ing: i, matched: matched, score: best + bonus));
      }
    }
    scored.sort((a, b) => b.score.compareTo(a.score));
    return scored.take(limit).map((e) => (ing: e.ing, matched: e.matched)).toList();
  }

  /// Friendly chip label: "Aloo (Potato)" when the user typed a regional name.
  String labelFor(Ingredient ing, String matched) {
    final m = matched.trim();
    if (m.isEmpty || m.toLowerCase() == ing.shortName.toLowerCase()) return ing.shortName;
    final cap = m[0].toUpperCase() + m.substring(1);
    return '$cap (${ing.shortName})';
  }

  /// Turn free text / voice ("aloo, pyaz aur tamatar") into ingredient picks.
  List<IngredientPick> parseSpoken(String text) {
    final parts = text
        .toLowerCase()
        .replaceAll(RegExp(r'\b(and|aur|with|also|some|i have|we have|have)\b'), ',')
        .split(RegExp(r'[,.;\n]+'))
        .map((e) => e.trim())
        .where((e) => e.isNotEmpty);
    final out = <IngredientPick>[];
    for (final p in parts) {
      final exact = searchIngredients(p, limit: 1);
      if (exact.isNotEmpty && exact.first.matched.toLowerCase() == p) {
        out.add(IngredientPick(exact.first.ing.key, labelFor(exact.first.ing, exact.first.matched)));
        continue;
      }
      // try word by word ("aloo pyaz tamatar")
      var any = false;
      for (final w in p.split(RegExp(r'\s+'))) {
        if (w.length < 3) continue;
        final r = searchIngredients(w, limit: 1);
        if (r.isNotEmpty) {
          out.add(IngredientPick(r.first.ing.key, labelFor(r.first.ing, r.first.matched)));
          any = true;
        }
      }
      if (!any && exact.isNotEmpty) {
        out.add(IngredientPick(exact.first.ing.key, labelFor(exact.first.ing, exact.first.matched)));
      }
    }
    return out;
  }

  void addCurrent(IngredientPick p) {
    if (!current.contains(p)) current.add(p);
    _saveList('current', current.map((e) => e.toJson()).toList());
    _changed();
  }

  void removeCurrent(IngredientPick p) {
    current.remove(p);
    _saveList('current', current.map((e) => e.toJson()).toList());
    _changed();
  }

  void clearCurrent() {
    current.clear();
    _saveList('current', []);
    _changed();
  }

  void togglePantry(IngredientPick p) {
    pantry.contains(p) ? pantry.remove(p) : pantry.add(p);
    _saveList('pantry', pantry.map((e) => e.toJson()).toList());
    _changed();
  }

  void setUsePantry(bool v) {
    usePantry = v;
    _prefs.setBool('usePantry', v);
    _changed();
  }

  /// Everything we tell the API the user has.
  List<String> get haveTerms {
    final s = <String>{...current.map((e) => e.term)};
    if (usePantry) s.addAll(pantry.map((e) => e.term));
    return s.toList();
  }

  Set<String> get haveKeys => haveTerms.toSet();

  // ---------------- favourites, recent, cooked ----------------
  bool isFavourite(int id) => favourites.containsKey(id);

  void toggleFavourite(RecipeSummary r, {RecipeDetail? full}) {
    if (favourites.containsKey(r.id)) {
      favourites.remove(r.id);
      offline.remove(r.id);
    } else {
      favourites[r.id] = r.toStore();
      if (full != null) offline[r.id] = full.raw;
    }
    _saveList('favourites', favourites.values.toList());
    _saveList('offline', offline.values.toList());
    _changed();
  }

  void cacheOffline(RecipeDetail d) {
    if (!favourites.containsKey(d.id)) return;
    offline[d.id] = d.raw;
    _saveList('offline', offline.values.toList());
  }

  void addRecent(RecipeSummary r) {
    recent.removeWhere((m) => toI(m['id']) == r.id);
    recent.insert(0, r.toStore());
    if (recent.length > 40) recent = recent.sublist(0, 40);
    _saveList('recent', recent);
    _changed();
  }

  void markCooked(RecipeSummary r) {
    cooked.insert(0, {'recipe': r.toStore(), 'at': DateTime.now().toIso8601String()});
    if (cooked.length > 100) cooked = cooked.sublist(0, 100);
    _saveList('cooked', cooked);
    _changed();
  }

  // ---------------- shopping list ----------------
  int get shoppingOpen => shopping.where((e) => !e.done).length;

  void addShopping(Iterable<String> texts, {String? recipe}) {
    final existing = shopping.map((e) => e.text.toLowerCase()).toSet();
    var n = 0;
    for (final t in texts) {
      final txt = t.trim();
      if (txt.isEmpty || existing.contains(txt.toLowerCase())) continue;
      shopping.add(ShoppingItem(id: '${DateTime.now().microsecondsSinceEpoch}-$n', text: txt, recipe: recipe));
      existing.add(txt.toLowerCase());
      n++;
    }
    _saveShopping();
  }

  void toggleShopping(ShoppingItem i) {
    i.done = !i.done;
    _saveShopping();
  }

  void removeShopping(ShoppingItem i) {
    shopping.remove(i);
    _saveShopping();
  }

  void clearDoneShopping() {
    shopping.removeWhere((e) => e.done);
    _saveShopping();
  }

  void clearAllShopping() {
    shopping.clear();
    _saveShopping();
  }

  void _saveShopping() {
    _saveList('shopping', shopping.map((e) => e.toJson()).toList());
    _changed();
  }

  // ---------------- meal plan ----------------
  static String dayKey(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  PlanEntry? planFor(String day, String slot) => plan[day]?[slot];

  void setPlan(String day, String slot, PlanEntry? e) {
    if (e == null) {
      plan[day]?.remove(slot);
      if (plan[day]?.isEmpty ?? false) plan.remove(day);
    } else {
      plan.putIfAbsent(day, () => {})[slot] = e;
    }
    _prefs.setString(
      'plan',
      jsonEncode(plan.map((d, slots) => MapEntry(d, slots.map((s, v) => MapEntry(s, v.toJson()))))),
    );
    _changed();
  }
}

/// Makes [AppState] available to the widget tree.
class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child}) : super(notifier: state);

  /// Watch: rebuilds the caller when state changes.
  static AppState of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;

  /// Read once without subscribing (use inside callbacks).
  static AppState read(BuildContext context) =>
      context.getInheritedWidgetOfExactType<AppScope>()!.notifier!;
}
