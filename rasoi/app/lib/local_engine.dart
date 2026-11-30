import 'dart:convert';
import 'dart:io';

import 'package:sqflite/sqflite.dart';

import 'api.dart';
import 'cuisines.dart';
import 'models.dart';

/// Runs the recipe "API" entirely on the phone, against the bundled SQLite file.
/// Mirrors the server endpoints so the rest of the app does not care where data comes from.
class LocalEngine implements RecipeService {
  LocalEngine(this.db);
  final Database db;

  // ------------------------------------------------------------------ helpers
  final Map<int, List<String>> _chunkCache = {};
  final List<int> _chunkOrder = [];
  Set<int>? _pantryIds;

  Future<List<String>> _chunk(int id) async {
    final hit = _chunkCache[id];
    if (hit != null) return hit;
    final rows = await db.rawQuery('SELECT data FROM chunks WHERE id = ?', [id]);
    if (rows.isEmpty) throw ApiException('Recipe data is missing');
    final bytes = rows.first['data'] as List<int>;
    final text = utf8.decode(ZLibDecoder(raw: true).convert(bytes));
    final lines = text.split('\n');
    _chunkCache[id] = lines;
    _chunkOrder.add(id);
    if (_chunkOrder.length > 24) _chunkCache.remove(_chunkOrder.removeAt(0));
    return lines;
  }

  Future<Map<String, dynamic>> _doc(int chunk, int pos) async {
    final lines = await _chunk(chunk);
    return Map<String, dynamic>.from(jsonDecode(lines[pos]) as Map);
  }

  Future<List<Map<String, dynamic>>> _docsFor(List<Map<String, Object?>> rows) async {
    final out = <Map<String, dynamic>>[];
    for (final r in rows) {
      out.add(await _doc(toI(r['chunk']), toI(r['pos'])));
    }
    return out;
  }

  Future<Set<int>> _pantry() async {
    if (_pantryIds != null) return _pantryIds!;
    final rows = await db.rawQuery('SELECT id FROM ingredients WHERE is_pantry = 1');
    _pantryIds = rows.map((r) => toI(r['id'])).toSet();
    return _pantryIds!;
  }

  static List<String> _csv(String? v) =>
      v == null || v.isEmpty ? <String>[] : v.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();

  static int? _int(String? v) => v == null || v.isEmpty ? null : int.tryParse(v);

  static Map<String, dynamic> summary(Map<String, dynamic> d) {
    final time = toMap(d['time']);
    final n = toMap(d['nutrition_per_serving']);
    return {
      'id': d['id'],
      'slug': d['slug'],
      'name': d['name'],
      'english_name': d['english_name'],
      'description': d['description'],
      'cuisine': d['cuisine'],
      'region': d['region'],
      'course': d['course'],
      'category': d['category'],
      'main_ingredient': d['main_ingredient'],
      'total_minutes': time['total_minutes'],
      'difficulty': d['difficulty'],
      'spice_level': d['spice_level'],
      'cooking_method': d['cooking_method'],
      'calories_per_serving': n['kcal'],
      'nutrition_per_serving': n,
      'servings': d['servings'],
      'diet': d['diet'],
      'allergens': d['allergens'],
      'tags': d['tags'],
      'variant': d['variant'],
      'image_url': null,
    };
  }

  // ------------------------------------------------------------------ ingredients
  /// Resolve terms like "aloo", "pyaz", "rice", "potato" to groups of ingredient ids.
  Future<({List<List<int>> groups, List<String> unknown})> _resolve(List<String> terms) async {
    final groups = <List<int>>[];
    final unknown = <String>[];
    for (final raw in terms) {
      final t = raw.toLowerCase().trim();
      if (t.isEmpty) continue;
      final k = t.replaceAll(RegExp(r'[\s-]+'), '_');
      List<int> ids = (await db.rawQuery('SELECT id FROM ingredients WHERE key = ?', [k])).map((r) => toI(r['id'])).toList();
      if (ids.isEmpty) {
        ids = (await db.rawQuery('SELECT ingredient_id id FROM ingredient_aliases WHERE alias = ?', [t])).map((r) => toI(r['id'])).toList();
      }
      if (ids.isEmpty && t.endsWith('s')) {
        ids = (await db.rawQuery('SELECT ingredient_id id FROM ingredient_aliases WHERE alias = ?', [t.substring(0, t.length - 1)]))
            .map((r) => toI(r['id']))
            .toList();
      }
      if (ids.isEmpty) {
        ids = (await db.rawQuery('SELECT id FROM ingredients WHERE LOWER(name) LIKE ? ORDER BY recipe_count DESC LIMIT 1', ['%$t%']))
            .map((r) => toI(r['id']))
            .toList();
      }
      if (ids.isEmpty && t.length >= 3) {
        ids = (await db.rawQuery(
          'SELECT a.ingredient_id id FROM ingredient_aliases a JOIN ingredients i ON i.id = a.ingredient_id WHERE a.alias LIKE ? ORDER BY i.recipe_count DESC LIMIT 1',
          ['$t%'],
        ))
            .map((r) => toI(r['id']))
            .toList();
      }
      if (ids.isEmpty) {
        unknown.add(raw);
      } else {
        groups.add(ids.toSet().toList());
      }
    }
    return (groups: groups, unknown: unknown);
  }

  // ------------------------------------------------------------------ filters
  static const _dietCols = {
    'vegan': 'is_vegan',
    'jain': 'is_jain',
    'no_onion_garlic': 'is_no_onion_garlic',
    'gluten_free': 'is_gluten_free',
    'dairy_free': 'is_dairy_free',
    'nut_free': 'is_nut_free',
    'vrat': 'is_vrat',
  };

  /// Builds a WHERE clause (table alias `r`) from API-style query parameters.
  Future<({String where, List<Object?> args})> _filters(
    Map<String, String?> q, {
    List<String>? categories,
    List<String>? courses,
    List<String>? names,
    String? zone,
    List<String>? cuisines,
  }) async {
    final w = <String>[];
    final a = <Object?>[];
    void inList(String col, List<String> vals, {bool nocase = true}) {
      if (vals.isEmpty) return;
      w.add('$col${nocase ? ' COLLATE NOCASE' : ''} IN (${List.filled(vals.length, '?').join(',')})');
      a.addAll(vals);
    }

    inList('r.course', _csv(q['course']));
    inList('r.category', _csv(q['category']));
    inList('r.cuisine', _csv(q['cuisine']));
    inList('r.zone', _csv(q['zone']));
    inList('r.cooking_method', _csv(q['cooking_method']));
    inList('r.difficulty', _csv(q['difficulty']));
    if (categories != null) inList('r.category', categories, nocase: false);
    if (courses != null) inList('r.course', courses, nocase: false);
    if (names != null) inList('r.name', names, nocase: false);
    if (cuisines != null && cuisines.isNotEmpty) inList('r.cuisine', cuisines, nocase: false);
    if (zone != null) {
      w.add('r.zone = ?');
      a.add(zone);
    }
    for (final d in _csv(q['diet'])) {
      final col = _dietCols[d.toLowerCase()];
      if (col != null) w.add('r.$col = 1');
    }
    for (final al in _csv(q['exclude_allergens'])) {
      if (al == 'dairy') w.add('r.is_dairy_free = 1');
      if (al == 'gluten') w.add('r.is_gluten_free = 1');
      if (al == 'tree_nuts' || al == 'peanut') w.add('r.is_nut_free = 1');
      if (al == 'sesame' || al == 'soy') {
        final keys = al == 'sesame' ? ['sesame', 'sesame_oil', 'goda_masala', 'kolhapuri_masala'] : ['tofu', 'soya_chunks', 'soy_sauce'];
        w.add('r.id NOT IN (SELECT ri.recipe_id FROM recipe_ingredients ri JOIN ingredients i ON i.id = ri.ingredient_id WHERE i.key IN (${List.filled(keys.length, '?').join(',')}))');
        a.addAll(keys);
      }
    }
    void numFilter(String key, String sql) {
      final v = _int(q[key]);
      if (v != null) {
        w.add(sql);
        a.add(v);
      }
    }

    numFilter('max_time', 'r.total_time <= ?');
    numFilter('max_calories', 'r.calories <= ?');
    numFilter('min_calories', 'r.calories >= ?');
    numFilter('min_protein', 'r.protein >= ?');
    numFilter('spice_max', 'r.spice_level <= ?');
    numFilter('spice_min', 'r.spice_level >= ?');
    numFilter('max_ingredients', 'r.ingredient_count <= ?');
    if (q['no_soaking'] == 'true') w.add('r.no_wait = 1');
    if (q['quick'] == 'true') w.add('r.total_time <= 30 AND r.no_wait = 1');
    if (q['kind'] == 'base') w.add('r.kind = 0');
    if (q['kind'] == 'variant') w.add('r.kind = 1');
    if (_csv(q['include_ingredients']).isNotEmpty) {
      final res = await _resolve(_csv(q['include_ingredients']));
      for (final g in res.groups) {
        w.add('r.id IN (SELECT recipe_id FROM recipe_ingredients WHERE ingredient_id IN (${g.join(',')}))');
      }
    }
    if (_csv(q['exclude_ingredients']).isNotEmpty) {
      final res = await _resolve(_csv(q['exclude_ingredients']));
      final ids = res.groups.expand((e) => e).toList();
      if (ids.isNotEmpty) w.add('r.id NOT IN (SELECT recipe_id FROM recipe_ingredients WHERE ingredient_id IN (${ids.join(',')}))');
    }
    for (final t in _csv(q['tags'])) {
      w.add('r.id IN (SELECT rt.recipe_id FROM recipe_tags rt JOIN tags t ON t.id = rt.tag_id WHERE t.tag = ?)');
      a.add(t.toLowerCase());
    }
    final terms = (q['q'] ?? '').toLowerCase().split(RegExp(r'\s+')).where((e) => e.isNotEmpty).take(6).toList();
    for (final t in terms) {
      w.add('r.search LIKE ?');
      a.add('%$t%');
    }
    return (where: w.isEmpty ? '' : 'WHERE ${w.join(' AND ')}', args: a);
  }

  static const _sorts = {
    'id': 'r.id',
    'name': 'r.name',
    'total_time': 'r.total_time',
    'calories': 'r.calories',
    'protein': 'r.protein',
    'spice_level': 'r.spice_level',
    'ingredient_count': 'r.ingredient_count',
  };

  // ------------------------------------------------------------------ RecipeService
  @override
  Future<bool> ping() async => true;

  @override
  Future<({List<RecipeSummary> items, int total})> search(Map<String, String?> params, {int page = 1}) async {
    final f = await _filters(params);
    final total = toI((await db.rawQuery('SELECT COUNT(*) c FROM recipes r ${f.where}', f.args)).first['c']);
    final q = (params['q'] ?? '').trim().toLowerCase();
    final sort = params['sort'];
    final desc = (params['order'] ?? (sort == 'protein' ? 'desc' : 'asc')).toLowerCase() == 'desc';
    String order;
    final args = [...f.args];
    if ((sort == null || sort == 'relevance') && q.isNotEmpty) {
      order = 'ORDER BY (LOWER(r.name) LIKE ?) DESC, (LOWER(r.name) LIKE ?) DESC, r.kind, LENGTH(r.name), r.id';
      args.addAll(['$q%', '%$q%']);
    } else {
      order = 'ORDER BY ${_sorts[sort] ?? 'r.id'} ${desc ? 'DESC' : 'ASC'}, r.id';
    }
    final rows = await db.rawQuery('SELECT r.chunk, r.pos FROM recipes r ${f.where} $order LIMIT 20 OFFSET ?', [...args, (page - 1) * 20]);
    final docs = await _docsFor(rows);
    return (items: docs.map((d) => RecipeSummary(summary(d))).toList(), total: total);
  }

  Future<Map<String, Object?>?> _row(String idOrSlug) async {
    final isId = RegExp(r'^\d+$').hasMatch(idOrSlug);
    final rows = await db.rawQuery(
      'SELECT id, chunk, pos, base_id FROM recipes WHERE ${isId ? 'id' : 'slug'} = ?',
      [isId ? int.parse(idOrSlug) : idOrSlug],
    );
    return rows.isEmpty ? null : rows.first;
  }

  @override
  Future<RecipeDetail> recipe(String idOrSlug, {int? adults, int? kids}) async {
    final row = await _row(idOrSlug);
    if (row == null) throw ApiException('Recipe not found');
    var doc = await _doc(toI(row['chunk']), toI(row['pos']));
    if (adults != null || kids != null) {
      final a = adults ?? 0;
      final k = kids ?? 0;
      final servings = familyServings(a, k);
      doc = scaleDoc(doc, servings);
      doc['family'] = {
        'adults': a,
        'kids': k,
        'servings': servings,
        'kid_portion': kKidPortion,
        'nutrition': familyNutrition(Nutrition.fromJson(doc['nutrition_per_serving']), a, k),
      };
    }
    return RecipeDetail(doc);
  }

  @override
  Future<List<RecipeSummary>> variants(int id) async {
    final row = await _row('$id');
    if (row == null) return [];
    final base = row['base_id'] == null ? id : toI(row['base_id']);
    final rows = await db.rawQuery('SELECT chunk, pos FROM recipes WHERE id = ? OR base_id = ? ORDER BY id', [base, base]);
    return (await _docsFor(rows)).map((d) => RecipeSummary(summary(d))).toList();
  }

  static int _seedOf(String s) {
    var a = 7;
    for (final c in s.codeUnits) {
      a = (a * 31 + c) & 0xFFFFFFFF;
    }
    return a == 0 ? 1 : a;
  }

  @override
  Future<List<RecipeSummary>> random({String? seed, int count = 1, Map<String, String> filters = const {}}) async {
    final f = await _filters(filters);
    final total = toI((await db.rawQuery('SELECT COUNT(*) c FROM recipes r ${f.where}', f.args)).first['c']);
    if (total == 0) return [];
    var s = seed == null ? DateTime.now().microsecondsSinceEpoch & 0xFFFFFFFF : _seedOf(seed);
    double next() {
      s = (s * 1664525 + 1013904223) & 0xFFFFFFFF;
      return s / 4294967296.0;
    }

    final picks = <int>{};
    final want = count < total ? count : total;
    while (picks.length < want) {
      picks.add((next() * total).floor());
    }
    final out = <RecipeSummary>[];
    for (final off in picks) {
      final rows = await db.rawQuery('SELECT r.chunk, r.pos FROM recipes r ${f.where} ORDER BY r.id LIMIT 1 OFFSET ?', [...f.args, off]);
      if (rows.isNotEmpty) out.add(RecipeSummary(summary(await _doc(toI(rows.first['chunk']), toI(rows.first['pos'])))));
    }
    return out;
  }

  @override
  Future<List<Map<String, dynamic>>> suggest(String q) async {
    final t = q.trim().toLowerCase();
    if (t.length < 2) return [];
    final rows = await db.rawQuery(
      "SELECT id, slug, name, course FROM recipes WHERE LOWER(name) LIKE ? OR LOWER(name) LIKE ? "
      'ORDER BY (LOWER(name) LIKE ?) DESC, kind, LENGTH(name) LIMIT 8',
      ['$t%', '% $t%', '$t%'],
    );
    return rows.map((r) => Map<String, dynamic>.from(r)).toList();
  }

  @override
  Future<List<Ingredient>> ingredients() async {
    final rows = await db.rawQuery('SELECT key, name, category, aliases, is_pantry, recipe_count FROM ingredients ORDER BY recipe_count DESC');
    return rows
        .map((r) => Ingredient.fromJson({
              'key': r['key'],
              'name': r['name'],
              'category': r['category'],
              'aliases': jsonDecode((r['aliases'] ?? '[]') as String),
              'is_pantry': toI(r['is_pantry']) == 1,
              'recipe_count': r['recipe_count'],
            }))
        .toList();
  }

  @override
  Future<Map<String, dynamic>> taxonomy() async {
    Future<List<Map<String, dynamic>>> facet(String col) async => (await db.rawQuery(
          'SELECT $col AS value, COUNT(*) AS count FROM recipes WHERE $col IS NOT NULL GROUP BY $col ORDER BY count DESC',
        ))
            .map((r) => Map<String, dynamic>.from(r))
            .toList();
    return {
      'courses': await facet('course'),
      'categories': await facet('category'),
      'cuisines': await facet('cuisine'),
      'zones': await facet('zone'),
    };
  }

  @override
  Future<({List<RecipeSummary> items, List<Map<String, dynamic>> matches, int total})> byIngredients({
    required List<String> have,
    int maxMissing = 2,
    Map<String, String> filters = const {},
    int page = 1,
  }) async {
    final res = await _resolve(have);
    final ids = res.groups.expand((e) => e).toSet().toList();
    if (ids.isEmpty) {
      throw ApiException(res.unknown.isEmpty ? 'Add some ingredients first' : 'Could not recognise: ${res.unknown.join(', ')}');
    }
    final f = await _filters(filters);
    final base = 'FROM (SELECT recipe_id, COUNT(*) matched FROM recipe_ingredients WHERE ingredient_id IN (${ids.join(',')}) '
        'AND ingredient_id NOT IN (SELECT id FROM ingredients WHERE is_pantry = 1) GROUP BY recipe_id) m '
        'JOIN recipes r ON r.id = m.recipe_id ${f.where.isEmpty ? 'WHERE' : '${f.where} AND'} (r.core_count - m.matched) <= ?';
    final total = toI((await db.rawQuery('SELECT COUNT(*) c $base', [...f.args, maxMissing])).first['c']);
    final rows = await db.rawQuery(
      'SELECT r.chunk, r.pos, m.matched, r.core_count $base ORDER BY (r.home_role IS NULL), (r.core_count - m.matched), r.kind, m.matched DESC, r.id LIMIT 20 OFFSET ?',
      [...f.args, maxMissing, (page - 1) * 20],
    );
    final pantry = await _pantry();
    final pantryKeys = await _keysFor(pantry);
    final haveKeys = await _keysFor(ids.toSet());
    final items = <RecipeSummary>[];
    final matches = <Map<String, dynamic>>[];
    for (final r in rows) {
      final d = await _doc(toI(r['chunk']), toI(r['pos']));
      final ings = ((d['ingredients'] as List?) ?? const []).map((e) => toMap(e)).toList();
      final missing = ings
          .where((i) => !pantryKeys.contains(i['key']) && !haveKeys.contains(i['key']))
          .map((i) => i['name'].toString())
          .toSet()
          .toList();
      items.add(RecipeSummary(summary(d)));
      matches.add({'matched_core_ingredients': r['matched'], 'core_ingredients': r['core_count'], 'missing': missing});
    }
    return (items: items, matches: matches, total: total);
  }

  final Map<String, Set<String>> _keyCache = {};
  Future<Set<String>> _keysFor(Set<int> ids) async {
    if (ids.isEmpty) return {};
    final cacheKey = (ids.toList()..sort()).join(',');
    final hit = _keyCache[cacheKey];
    if (hit != null) return hit;
    final rows = await db.rawQuery('SELECT key FROM ingredients WHERE id IN ($cacheKey)');
    final s = rows.map((r) => r['key'].toString()).toSet();
    _keyCache[cacheKey] = s;
    return s;
  }

  // ------------------------------------------------------------------ meals
  static const _rotiRice = ['Phulka', 'Ghee Phulka', 'Jowar Bhakri', 'Bajra Rotla', 'Missi Roti', 'Tandoori Roti', 'Ragi Rotti', 'Jeera Rice', 'Makki Ki Roti'];
  static const _roti = ['Phulka', 'Ghee Phulka', 'Jowar Bhakri', 'Bajra Rotla', 'Missi Roti', 'Ragi Rotti', 'Makki Ki Roti', 'Tandoori Roti'];

  static final Map<String, List<_Template>> _templates = {
    'lunch': [
      _Template('Sabzi, Dal & Roti Thali', [
        _Slot('Sabzi', categories: ['Dry Sabzi', 'Curry'], match: true),
        _Slot('Dal', categories: ['Dal', 'Kadhi', 'Legume Curry'], match: true),
        _Slot('Roti / Rice', names: _rotiRice),
        _Slot('Side', categories: ['Raita', 'Salad']),
      ]),
      _Template('Curry & Pulao', [
        _Slot('Curry', categories: ['Restaurant Curry', 'Curry', 'Legume Curry'], match: true),
        _Slot('Rice', categories: ['Pulao'], match: true),
        _Slot('Side', categories: ['Raita', 'Salad']),
      ]),
      _Template('South Indian Meals', [
        _Slot('Sambar / Rasam', categories: ['Sambar', 'Rasam'], match: true),
        _Slot('Poriyal', categories: ['Dry Sabzi'], zone: 'South', match: true),
        _Slot('Rice', categories: ['Variety Rice']),
        _Slot('Side', categories: ['Pachadi', 'Raita']),
      ]),
      _Template('Biryani Lunch', [
        _Slot('Biryani', categories: ['Biryani'], match: true),
        _Slot('Raita', categories: ['Raita']),
      ]),
    ],
    'dinner': [
      _Template('Light Sabzi & Roti', [
        _Slot('Sabzi', categories: ['Dry Sabzi', 'Curry', 'Restaurant Curry'], match: true),
        _Slot('Roti', names: _roti),
        _Slot('Dal / Soup', categories: ['Dal', 'Soup', 'Shorba']),
      ]),
      _Template('One-Pot Comfort', [
        _Slot('One-pot', categories: ['Khichdi', 'Pulao'], match: true),
        _Slot('Side', categories: ['Raita', 'Kadhi', 'Soup']),
      ]),
      _Template('Paratha Night', [
        _Slot('Paratha', categories: ['Stuffed Paratha', 'Paratha', 'Thepla'], match: true),
        _Slot('Side', categories: ['Raita', 'Chutney', 'Pickle']),
      ]),
      _Template('Dosa / Idli Night', [
        _Slot('Tiffin', categories: ['Dosa', 'Uttapam', 'Idli'], match: true),
        _Slot('Sambar', categories: ['Sambar']),
        _Slot('Chutney', categories: ['Chutney']),
      ]),
    ],
    'breakfast': [
      _Template('Breakfast & a Drink', [
        _Slot('Breakfast', courses: ['Breakfast'], match: true),
        _Slot('Drink', categories: ['Chai', 'Coffee', 'Lassi', 'Smoothie', 'Milkshake', 'Hot Milk']),
      ]),
    ],
    'snack': [
      _Template('Evening Snack & Chai', [
        _Slot('Snack', courses: ['Snack', 'Starter'], match: true),
        _Slot('Drink', categories: ['Chai', 'Coffee', 'Sharbat & Cooler', 'Lassi']),
      ]),
    ],
  };

  static const _rotli = ['Phulka', 'Ghee Phulka'];
  static const _rotla = ['Bajra Rotla', 'Jowar Bhakri'];
  static const _bhaat = ['Jeera Rice'];
  static const _chapatiBhakri = ['Phulka', 'Ghee Phulka', 'Jowar Bhakri', 'Rice Bhakri'];
  static const _farsan = ['Dhokla', 'Khandvi', 'Muthia'];
  static const _chai = ['Chai'];
  static const _pChai = ['Masala Chai', 'Adrak Chai', 'Elaichi Chai'];
  static const _pChaas = ['Masala Chaas', 'Jeera Chaas'];
  static const _pFarsan = ['Khaman Dhokla', 'Methi Muthia', 'Dudhi Muthia', 'Khandvi', 'White Dhokla%'];
  static const _pThepla = ['Methi Thepla', 'Dudhi Thepla', 'Palak Thepla'];
  static const _pGujDal = ['%Khatti Meethi Toor Dal', '%Khatti Meethi Tamatar Toor Dal', '%Toor Dal%'];
  static const _pKadhi = ['Gujarati Kadhi', 'Gujarati Pakora Kadhi', 'Gujarati Bhindi Kadhi'];
  static const _pKhichdi = ['%Vaghareli Moong Dal Khichdi', '%Vaghareli Toor Dal Khichdi', '%Moong Dal Khichdi'];
  static const _pPoha = ['Gujarati Bataka Poha', 'Gujarati Bataka Tomato Poha', 'Kanda Poha', 'Batata Poha', 'Kanda Matar Poha'];
  static const _pStreet = ['Vada Pav', 'Kutchi Dabeli', 'Sev Puri', 'Bhel Puri', 'Pav Bhaji', 'Puneri Misal Pav', 'Dahi Puri', 'Ragda Pattice'];
  static const _pPavNight = ['Pav Bhaji', 'Puneri Misal Pav', 'Usal Pav', 'Ragda Pav', 'Khada Pav Bhaji'];
  static const _pRaita = ['%Kheera%', '%Boondi%', '%Kakdi%'];
  static const _pAmti = ['%Toor Dal Amti', 'Varan%', '%Amti'];

  // ── Everyday home cooking: hand-written Gujarati & Mumbai recipes ──
  static const _gujC = ['Gujarati', 'Kathiawadi', 'Surti', 'Kutchi'];
  static const _gujMumbai = ['Gujarati', 'Kathiawadi', 'Surti', 'Kutchi', 'Mumbai'];
  static const _westNasto = ['Gujarati', 'Kathiawadi', 'Surti', 'Kutchi', 'Mumbai', 'Maharashtrian'];
  static const _mahC = ['Maharashtrian', 'Mumbai'];
  static const _chaas = ['Chaas (Gujarati Buttermilk)'];
  static const _chaiH = ['Adrak Elaichi Chai'];
  static const _papad = ['Roasted Papad'];
  static const _gShaak = _Slot('Shaak', home: ['shaak'], cuisines: _gujC, match: true);

  static final Map<String, Map<String, List<_Template>>> _homeTemplates = {
    'gujarati': {
      'lunch': [
        _Template('Dal, Bhaat, Shaak & Rotli', [
          _gShaak,
          _Slot('Dal', home: ['dal'], cuisines: _gujC),
          _Slot('Bhaat', home: ['rice'], cuisines: _gujC),
          _Slot('Rotli', home: ['rotli'], cuisines: _gujC),
        ]),
        _Template('Shaak, Rotli & Chaas', [
          _gShaak,
          _Slot('Rotli', home: ['rotli'], cuisines: _gujC),
          _Slot('Chaas', home: ['drink'], names: _chaas),
          _Slot('Salad', home: ['side'], names: ['Kachumber']),
        ]),
        _Template('Kadhi, Khichdi & Shaak', [
          _gShaak,
          _Slot('Khichdi', home: ['khichdi'], cuisines: _gujC),
          _Slot('Kadhi', home: ['kadhi'], cuisines: _gujC),
          _Slot('Papad', home: ['side'], names: _papad),
        ]),
        _Template('Rotlo / Bhakhri, Shaak & Chaas', [
          _gShaak,
          _Slot('Rotlo / Bhakhri', home: ['bhakri'], cuisines: _gujC),
          _Slot('Chaas', home: ['drink'], names: _chaas),
        ]),
        _Template('One-pot Lunch', [
          _Slot('One-pot', home: ['onepot'], cuisines: _gujMumbai, match: true),
          _Slot('Side', home: ['side', 'drink'], names: ['Kachumber', 'Kakdi Nu Raitu', 'Roasted Papad', 'Chaas (Gujarati Buttermilk)']),
        ]),
      ],
      'dinner': [
        _Template('Khichdi, Kadhi & Shaak', [
          _gShaak,
          _Slot('Khichdi', home: ['khichdi'], cuisines: _gujC),
          _Slot('Kadhi', home: ['kadhi'], cuisines: _gujC),
          _Slot('Papad', home: ['side'], names: _papad),
        ]),
        _Template('Thepla, Shaak & Raitu', [
          _gShaak,
          _Slot('Thepla', home: ['thepla'], cuisines: _gujC),
          _Slot('Raitu', home: ['side'], names: ['Kakdi Nu Raitu']),
        ]),
        _Template('One-pot Dinner', [
          _Slot('One-pot', home: ['onepot'], cuisines: _gujMumbai, match: true),
          _Slot('Side', home: ['side'], names: ['Kachumber', 'Kakdi Nu Raitu', 'Roasted Papad']),
        ]),
        _Template('Bhakhri, Shaak & Chaas', [
          _gShaak,
          _Slot('Bhakhri / Rotlo', home: ['bhakri'], cuisines: _gujC),
          _Slot('Chaas', home: ['drink'], names: _chaas),
        ]),
        _Template('Light Dinner', [
          _Slot('Nasto', home: ['nasto'], cuisines: _westNasto, match: true),
          _Slot('Chaas', home: ['drink'], names: _chaas),
        ]),
      ],
      'breakfast': [
        _Template('Nasto & Chai', [
          _Slot('Nasto', home: ['nasto'], cuisines: _westNasto, match: true),
          _Slot('Chai', home: ['drink'], names: _chaiH),
        ]),
        _Template('Thepla & Chai', [
          _Slot('Thepla', home: ['thepla'], cuisines: _gujC, match: true),
          _Slot('Chai', home: ['drink'], names: _chaiH),
        ]),
        _Template('Farsan & Chai', [
          _Slot('Farsan', home: ['farsan'], cuisines: _gujC, match: true),
          _Slot('Chai', home: ['drink'], names: _chaiH),
        ]),
      ],
      'snack': [
        _Template('Farsan & Chai', [
          _Slot('Farsan', home: ['farsan'], cuisines: _gujC, match: true),
          _Slot('Chai', home: ['drink'], names: _chaiH),
        ]),
        _Template('Mumbai Snack', [
          _Slot('Snack', home: ['nasto', 'chaat'], cuisines: ['Mumbai'], match: true),
          _Slot('Chai', home: ['drink'], names: _chaiH),
        ]),
      ],
    },
    'maharashtrian': {
      'lunch': [
        _Template('Varan, Bhaat, Bhaji & Chapati', [
          _Slot('Bhaji', home: ['shaak'], cuisines: _mahC, categories: ['Dry Sabzi'], match: true),
          _Slot('Varan', home: ['dal'], names: ['Varan']),
          _Slot('Bhaat', home: ['rice'], names: ['Bhaat (Plain Rice)']),
          _Slot('Chapati', home: ['rotli'], cuisines: _mahC),
        ]),
        _Template('Pithla Bhakri', [
          _Slot('Pithla', home: ['dal'], names: ['Pithla']),
          _Slot('Bhakri', home: ['bhakri'], cuisines: _mahC),
          _Slot('Salad', home: ['side'], names: ['Kachumber']),
        ]),
        _Template('Usal & Chapati', [
          _Slot('Usal', home: ['dal'], names: ['Matki Usal']),
          _Slot('Chapati', home: ['rotli'], cuisines: _mahC),
          _Slot('Salad', home: ['side'], names: ['Kachumber']),
        ]),
        _Template('Mumbai One-pot', [
          _Slot('One-pot', home: ['onepot'], cuisines: ['Mumbai'], match: true),
          _Slot('Side', home: ['side'], names: ['Kachumber', 'Roasted Papad']),
        ]),
      ],
      'dinner': [
        _Template('Zunka Bhakri', [
          _Slot('Zunka', home: ['shaak'], names: ['Zunka']),
          _Slot('Bhakri', home: ['bhakri'], cuisines: _mahC),
          _Slot('Salad', home: ['side'], names: ['Kachumber']),
        ]),
        _Template('Pithla Bhaat', [
          _Slot('Pithla', home: ['dal'], names: ['Pithla']),
          _Slot('Bhaat', home: ['rice'], names: ['Bhaat (Plain Rice)']),
          _Slot('Papad', home: ['side'], names: _papad),
        ]),
        _Template('Mumbai One-pot', [
          _Slot('One-pot', home: ['onepot'], cuisines: ['Mumbai'], match: true),
          _Slot('Side', home: ['side'], names: ['Kachumber', 'Roasted Papad']),
        ]),
        _Template('Light Dinner', [
          _Slot('Nasto', home: ['nasto'], cuisines: _mahC, match: true),
          _Slot('Chai', home: ['drink'], names: _chaiH),
        ]),
      ],
      'breakfast': [
        _Template('Nashta & Chai', [
          _Slot('Nashta', home: ['nasto'], cuisines: _mahC, match: true),
          _Slot('Chai', home: ['drink'], names: _chaiH),
        ]),
      ],
      'snack': [
        _Template('Mumbai Snack & Chai', [
          _Slot('Snack', home: ['nasto', 'chaat'], cuisines: ['Mumbai'], match: true),
          _Slot('Chai', home: ['drink'], names: _chaiH),
        ]),
      ],
    },
  };

  /// Home-style meal patterns for specific cuisines. `local: true` keeps a dish within the chosen cuisine.
  static final Map<String, Map<String, List<_Template>>> _regional = {
    'gujarati': {
      'lunch': [
        _Template('Gujarati Thali', [
          _Slot('Shaak', categories: ['Dry Sabzi', 'Curry'], local: true, match: true),
          _Slot('Dal', categories: ['Dal'], local: true, match: true, prefer: _pGujDal),
          _Slot('Rotli', names: _rotli),
          _Slot('Farsan', categories: _farsan, prefer: _pFarsan),
          _Slot('Chaas', categories: ['Chaas'], prefer: _pChaas),
        ]),
        _Template('Rotli, Shaak, Kadhi & Bhaat', [
          _Slot('Shaak', categories: ['Dry Sabzi', 'Curry'], local: true, match: true),
          _Slot('Kadhi', categories: ['Kadhi'], local: true, prefer: _pKadhi),
          _Slot('Rotli', names: _rotli),
          _Slot('Bhaat', names: _bhaat),
        ]),
        _Template('Kathiawadi Thali', [
          _Slot('Shaak', categories: ['Dry Sabzi', 'Curry'], cuisines: ['Kathiawadi', 'Gujarati'], match: true),
          _Slot('Rotla / Bhakri', names: _rotla),
          _Slot('Khichdi', categories: ['Khichdi'], local: true, prefer: _pKhichdi),
          _Slot('Chaas', categories: ['Chaas'], prefer: _pChaas),
        ]),
        _Template('Kadhi, Khichdi & Shaak', [
          _Slot('Khichdi', categories: ['Khichdi'], local: true, match: true, prefer: _pKhichdi),
          _Slot('Kadhi', categories: ['Kadhi'], local: true, prefer: _pKadhi),
          _Slot('Shaak', categories: ['Dry Sabzi'], local: true, match: true),
        ]),
      ],
      'dinner': [
        _Template('Khichdi & Kadhi', [
          _Slot('Khichdi', categories: ['Khichdi'], local: true, match: true, prefer: _pKhichdi),
          _Slot('Kadhi', categories: ['Kadhi'], local: true, prefer: _pKadhi),
          _Slot('Athanu (pickle)', categories: ['Pickle'], local: true),
        ]),
        _Template('Thepla & Shaak', [
          _Slot('Thepla', categories: ['Thepla'], local: true, match: true, prefer: _pThepla),
          _Slot('Shaak', categories: ['Dry Sabzi'], local: true, match: true),
          _Slot('Raita', categories: ['Raita'], local: true, prefer: _pRaita),
        ]),
        _Template('Rotla & Shaak', [
          _Slot('Shaak', categories: ['Dry Sabzi', 'Curry'], local: true, match: true),
          _Slot('Rotla / Bhakri', names: _rotla),
          _Slot('Chaas', categories: ['Chaas'], prefer: _pChaas),
        ]),
        _Template('Light Farsan Dinner', [
          _Slot('Farsan', categories: _farsan, match: true, prefer: _pFarsan),
          _Slot('Kadhi', categories: ['Kadhi'], local: true, prefer: _pKadhi),
        ]),
      ],
      'breakfast': [
        _Template('Thepla & Chai', [
          _Slot('Thepla', categories: ['Thepla'], local: true, match: true, prefer: _pThepla),
          _Slot('Chai', categories: _chai, prefer: _pChai),
        ]),
        _Template('Bataka Poha & Chai', [
          _Slot('Poha', categories: ['Poha'], local: true, match: true, prefer: _pPoha),
          _Slot('Chai', categories: _chai, prefer: _pChai),
        ]),
        _Template('Khaman / Muthia & Chai', [
          _Slot('Farsan', categories: _farsan, match: true, prefer: _pFarsan),
          _Slot('Chai', categories: _chai, prefer: _pChai),
        ]),
      ],
      'snack': [
        _Template('Farsan & Chai', [
          _Slot('Farsan', categories: _farsan, match: true, prefer: _pFarsan),
          _Slot('Chai', categories: _chai, prefer: _pChai),
        ]),
        _Template('Mumbai Street Snack', [
          _Slot('Street food', categories: ['Street Food', 'Chaat'], match: true, prefer: _pStreet),
          _Slot('Chai / Chaas', categories: ['Chai', 'Chaas'], prefer: [..._pChai, ..._pChaas]),
        ]),
      ],
    },
    'maharashtrian': {
      'lunch': [
        _Template('Maharashtrian Thali', [
          _Slot('Bhaji', categories: ['Dry Sabzi'], local: true, match: true),
          _Slot('Amti / Varan', categories: ['Dal'], local: true, match: true, prefer: _pAmti),
          _Slot('Chapati / Bhakri', names: _chapatiBhakri),
          _Slot('Koshimbir', categories: ['Salad', 'Raita'], local: true),
        ]),
        _Template('Usal & Bhakri', [
          _Slot('Usal', categories: ['Legume Curry'], local: true, match: true),
          _Slot('Bhakri', names: ['Jowar Bhakri', 'Rice Bhakri']),
          _Slot('Koshimbir', categories: ['Salad', 'Raita'], local: true),
        ]),
        _Template('Rassa & Bhaat', [
          _Slot('Rassa', categories: ['Curry'], local: true, match: true),
          _Slot('Bhaat', names: _bhaat),
          _Slot('Koshimbir', categories: ['Salad', 'Raita'], local: true),
        ]),
      ],
      'dinner': [
        _Template('Varan Bhaat & Bhaji', [
          _Slot('Bhaji', categories: ['Dry Sabzi'], local: true, match: true),
          _Slot('Varan / Amti', categories: ['Dal'], local: true, prefer: _pAmti),
          _Slot('Bhaat', names: _bhaat),
        ]),
        _Template('Mumbai Pav Night', [
          _Slot('Pav dish', categories: ['Street Food'], local: true, match: true, prefer: _pPavNight),
          _Slot('Chaas', categories: ['Chaas'], prefer: _pChaas),
        ]),
        _Template('Thalipeeth Dinner', [
          _Slot('Thalipeeth', categories: ['Thalipeeth'], match: true),
          _Slot('Dahi / Koshimbir', categories: ['Raita', 'Salad'], local: true),
        ]),
      ],
      'breakfast': [
        _Template('Poha & Chai', [
          _Slot('Poha', categories: ['Poha'], local: true, match: true, prefer: _pPoha),
          _Slot('Chai', categories: _chai, prefer: _pChai),
        ]),
        _Template('Thalipeeth & Chai', [
          _Slot('Thalipeeth', categories: ['Thalipeeth'], match: true),
          _Slot('Chai', categories: _chai, prefer: _pChai),
        ]),
      ],
      'snack': [
        _Template('Mumbai Street Snack', [
          _Slot('Street food', categories: ['Street Food', 'Chaat', 'Vada'], match: true, prefer: _pStreet),
          _Slot('Chai', categories: _chai, prefer: _pChai),
        ]),
      ],
    },
  };

  static const _exotic = "(r.name LIKE '%Millet%' OR r.name LIKE '%Quinoa%' OR r.name LIKE '%Brown%' OR r.name LIKE '%Dalia %' "
      "OR r.name LIKE '%Samak%' OR r.name LIKE '%Multigrain%' OR r.name LIKE 'Ragi %' OR r.name LIKE 'Oats %' "
      "OR (r.name LIKE 'Missi %' AND r.name != 'Missi Roti') OR (r.name LIKE 'Jowar %' AND r.name != 'Jowar Bhakri') "
      "OR (r.name LIKE 'Bajra %' AND r.name != 'Bajra Rotla') OR r.name LIKE 'Rice Flour %' OR r.name LIKE 'Red Rice %' OR r.name LIKE 'Millet %')";

  static final _exoticRe = RegExp(r'Millet|Quinoa|Brown|Dalia |Samak|Multigrain|^Ragi |^Oats |^Rice Flour |^Red Rice ');
  static bool _isExotic(String n) {
    if (_exoticRe.hasMatch(n)) return true;
    if (n.startsWith('Missi ') && n != 'Missi Roti') return true;
    if (n.startsWith('Jowar ') && n != 'Jowar Bhakri') return true;
    if (n.startsWith('Bajra ') && n != 'Bajra Rotla') return true;
    return false;
  }

  /// Hand-written everyday dishes for a slot, best ingredient match first, then a seeded shuffle.
  Future<List<({Map<String, dynamic> doc, int matched})>> _homePool(
      _Slot slot, List<int> have, Map<String, String?> filters, int seed) async {
    // home dishes are cooked to the family's taste: spice and calorie caps do not apply
    final q = <String, String?>{...filters}
      ..remove('spice_max')
      ..remove('max_calories')
      ..remove('kind');
    final f = await _filters(q, names: slot.names, cuisines: slot.names == null ? slot.cuisines : null);
    final roles = slot.home!;
    final roleSql = 'r.home_role IN (${List.filled(roles.length, '?').join(',')})';
    final where = f.where.isEmpty ? 'WHERE $roleSql' : '${f.where} AND $roleSql';
    final mult = (seed % 9973) + 7;
    final join = have.isEmpty
        ? ''
        : 'LEFT JOIN (SELECT recipe_id, COUNT(*) matched FROM recipe_ingredients WHERE ingredient_id IN (${have.join(',')}) '
            'AND ingredient_id NOT IN (SELECT id FROM ingredients WHERE is_pantry = 1) GROUP BY recipe_id) m ON m.recipe_id = r.id';
    final matched = have.isEmpty ? '(r.id * 0)' : 'COALESCE(m.matched, 0)';
    final rows = await db.rawQuery(
      'SELECT r.chunk, r.pos, $matched matched FROM recipes r $join $where '
      'ORDER BY $matched DESC, ((r.id * $mult) % 10007) LIMIT 60',
      [...f.args, ...roles],
    );
    final out = <({Map<String, dynamic> doc, int matched})>[];
    for (final r in rows) {
      out.add((doc: await _doc(toI(r['chunk']), toI(r['pos'])), matched: toI(r['matched'])));
    }
    return out;
  }

  static const _roleCategories = {
    'shaak': ['Dry Sabzi', 'Curry'], 'dal': ['Dal'], 'kadhi': ['Kadhi'], 'rice': ['Rice', 'Pulao'], 'khichdi': ['Khichdi'],
    'rotli': ['Flatbread'], 'bhakri': ['Flatbread'], 'thepla': ['Thepla', 'Paratha'], 'onepot': ['Khichdi', 'Pulao'],
    'nasto': ['Poha', 'Upma'], 'farsan': ['Dhokla', 'Muthia', 'Khandvi'], 'side': ['Raita', 'Salad'], 'drink': ['Chaas', 'Chai'], 'sweet': ['Halwa'],
  };

  static bool _isHome(Map<String, dynamic> doc) => ((doc['tags'] as List?) ?? const []).contains('home-classic');

  Future<List<({Map<String, dynamic> doc, int matched})>> _pool(
    _Slot slot,
    List<int> have,
    Map<String, String?> filters,
    int seed, {
    bool requireMatch = false,
    List<String>? cuisines,
  }) async {
    final f = await _filters(filters,
        categories: slot.categories, courses: slot.courses, names: slot.names, zone: slot.zone, cuisines: cuisines);
    final mult = (seed % 9973) + 7;
    final exoticOk = (await _keysFor(have.toSet())).any((k) => RegExp('millet|quinoa|brown_rice|dalia|samak|ragi|oats|jowar|bajra').hasMatch(k));
    final join = have.isEmpty
        ? ''
        : 'LEFT JOIN (SELECT recipe_id, COUNT(*) matched FROM recipe_ingredients WHERE ingredient_id IN (${have.join(',')}) '
            'AND ingredient_id NOT IN (SELECT id FROM ingredients WHERE is_pantry = 1) GROUP BY recipe_id) m ON m.recipe_id = r.id';
    final matched = have.isEmpty ? '(r.id * 0)' : 'COALESCE(m.matched, 0)';
    var where = f.where;
    if (requireMatch && have.isNotEmpty) where = where.isEmpty ? 'WHERE m.matched >= 1' : '$where AND m.matched >= 1';
    final prefer = slot.prefer ?? const <String>[];
    final preferExpr = prefer.isEmpty ? '(r.id * 0)' : '(${prefer.map((_) => 'r.name LIKE ?').join(' OR ')})';
    final missingExpr = '(r.core_count - $matched)';
    // main dishes: fewest missing ingredients first; sides: everyday favourites first
    final exoticExpr = exoticOk ? '(r.id * 0)' : _exotic;
    final head = slot.match ? '$missingExpr, $exoticExpr, $preferExpr DESC' : '$exoticExpr, $preferExpr DESC, $missingExpr';
    final rows = await db.rawQuery(
      'SELECT r.chunk, r.pos, $matched matched FROM recipes r $join $where '
      'ORDER BY $head, r.kind, $matched DESC, ((r.id * $mult) % 10007) LIMIT 40',
      [...f.args, ...prefer],
    );
    final out = <({Map<String, dynamic> doc, int matched})>[];
    for (final r in rows) {
      out.add((doc: await _doc(toI(r['chunk']), toI(r['pos'])), matched: toI(r['matched'])));
    }
    return out;
  }

  @override
  Future<({List<MealOption> meals, List<String> unrecognized, int servings})> suggestMeals({
    required String meal,
    required List<String> have,
    required int adults,
    required int kids,
    bool kidFriendly = true,
    Map<String, String> filters = const {},
    String? seed,
    int count = 6,
  }) async {
    final group = cuisineById(filters['home_cuisine']);
    final regional = _homeTemplates[group.id]?[meal] ?? _regional[group.id]?[meal];
    final templates = regional ?? _templates[meal] ?? _templates['lunch']!;
    List<String>? cuisinesFor(_Slot slot) {
      if (slot.cuisines != null) return slot.cuisines;
      if (group.cuisines.isEmpty) return null;
      // regional templates mark local dishes explicitly; generic ones keep the main dishes in the cuisine
      return (regional != null ? slot.local : slot.match) ? group.cuisines : null;
    }

    final res = await _resolve(have);
    final haveIds = res.groups.expand((e) => e).toSet().toList();
    final haveKeys = await _keysFor(haveIds.toSet());
    final exoticOk = haveKeys.any((k) => RegExp('millet|quinoa|brown_rice|dalia|samak|ragi|oats|jowar|bajra').hasMatch(k));
    final pantryKeys = await _keysFor(await _pantry());
    final servings = familyServings(adults, kids);
    final f = <String, String?>{...filters}
      ..remove('home_cuisine')
      ..remove('quick');
    final quick = filters['quick'] == 'true';
    if (quick) {
      f['max_time'] ??= '30';
      f['no_soaking'] = 'true';
    }
    if (kidFriendly && kids > 0) {
      final cur = _int(f['spice_max']) ?? 5;
      f['spice_max'] = '${cur < 2 ? cur : 2}';
    }
    if (meal == 'dinner' && f['max_calories'] == null) f['max_calories'] = '550';
    f['kind'] ??= 'base';
    final s0 = _seedOf(seed ?? '${DateTime.now().microsecondsSinceEpoch}');
    var rnd = s0;
    double next() {
      rnd = (rnd * 1664525 + 1013904223) & 0xFFFFFFFF;
      return rnd / 4294967296.0;
    }

    final pools = <String, List<({Map<String, dynamic> doc, int matched})>>{};
    final used = <int>{};
    final meals = <MealOption>[];
    for (var i = 0; i < count * 3 && meals.length < count; i++) {
      final t = templates[(i + s0 % templates.length) % templates.length];
      final items = <({Map<String, dynamic> doc, _Slot slot})>[];
      var ok = true;
      for (final slot in t.slots) {
        final key = '${t.title}|${slot.role}';
        if (!pools.containsKey(key)) {
          final req = slot.match && haveIds.isNotEmpty;
          final cz = cuisinesFor(slot);
          if (slot.home != null) {
            var hp = await _homePool(slot, haveIds, f, s0 + i);
            if (hp.isEmpty && quick) hp = await _homePool(slot, haveIds, {...f, 'max_time': null, 'no_soaking': null}, s0 + i);
            if (hp.isEmpty && slot.categories == null) {
              // e.g. a Jain filter removed every home dish: use generated dishes of the same kind
              final cats = _roleCategories[slot.home!.first];
              if (cats != null) {
                hp = await _pool(_Slot(slot.role, categories: cats, match: slot.match), haveIds, f, s0 + i,
                    requireMatch: req, cuisines: slot.names == null ? slot.cuisines : null);
                if (hp.isEmpty) hp = await _pool(_Slot(slot.role, categories: cats, match: slot.match), haveIds, f, s0 + i);
              }
            }
            if (slot.categories != null && hp.length < 3) {
              // too few home dishes: top up with generated everyday ones, ranked after them
              hp = [...hp, ...await _pool(slot, haveIds, f, s0 + i, requireMatch: req, cuisines: slot.cuisines ?? cz)];
            }
            pools[key] = hp;
          } else {
            var p = await _pool(slot, haveIds, f, s0 + i, requireMatch: req, cuisines: cz);
            if (p.isEmpty && f['kind'] == 'base') {
              p = await _pool(slot, haveIds, {...f, 'kind': null}, s0 + i, requireMatch: req, cuisines: cz);
            }
            if (p.isEmpty && req) p = await _pool(slot, haveIds, f, s0 + i, cuisines: cz);
            if (p.isEmpty && cz != null) p = await _pool(slot, haveIds, f, s0 + i, requireMatch: req);
            if (p.isEmpty && cz != null) p = await _pool(slot, haveIds, {...f, 'spice_max': null, 'max_calories': null}, s0 + i);
            pools[key] = p;
          }
        }
        var p = pools[key]!.where((c) => !used.contains(toI(c.doc['id']))).toList();
        if (!exoticOk) {
          final plain = p.where((c) => _isHome(c.doc) || !_isExotic(c.doc['name']?.toString() ?? '')).toList();
          if (plain.isNotEmpty) p = plain;
        }
        if (slot.home != null) {
          final homeOnly = p.where((c) => _isHome(c.doc)).toList();
          if (homeOnly.isNotEmpty) {
            // best ingredient match among home dishes, otherwise any of them
            // weight by how much of the dish is made of what the family has (bhinda → Bhinda Nu Shaak, not a dish with one tomato)
            double share(Map<String, dynamic> d) {
              var tot = 0.0, mine = 0.0;
              for (final g in ((d['ingredients'] as List?) ?? const []).map((e) => toMap(e))) {
                final gr = toI(g['approx_grams'] ?? g['grams']).toDouble();
                if (g['key'] == 'water' || g['key'] == 'oil' || g['key'] == 'salt') continue;
                tot += gr;
                if (haveKeys.contains(g['key'])) mine += gr;
              }
              return tot == 0 ? 0 : mine / tot;
            }
            final scored = homeOnly.map((c) => (c: c, s: share(c.doc))).toList();
            final best = scored.map((e) => e.s).fold<double>(0, (a, b) => a > b ? a : b);
            final top = slot.match && best >= 0.15 ? scored.where((e) => e.s >= best * 0.75).map((e) => e.c).toList() : homeOnly;
            if (p.isNotEmpty) {
              items.add((doc: top[(next() * top.length).floor()].doc, slot: slot));
              continue;
            }
          }
        }
        if (p.isEmpty) {
          if (slot.match) {
            ok = false;
            break;
          }
          continue;
        }
        final topN = haveIds.isNotEmpty ? (p.length < (slot.match ? 4 : 6) ? p.length : (slot.match ? 4 : 6)) : (p.length < 12 ? p.length : 12);
        items.add((doc: p[(next() * topN).floor()].doc, slot: slot));
      }
      if (!ok || items.isEmpty) continue;
      for (final it in items) {
        if (it.slot.match) used.add(toI(it.doc['id']));
      }
      var per = const Nutrition();
      final missing = <String>{};
      for (final it in items) {
        per = per + Nutrition.fromJson(it.doc['nutrition_per_serving']);
      }
      List<Map<String, dynamic>> ingsOf(Map<String, dynamic> d) => ((d['ingredients'] as List?) ?? const []).map((e) => toMap(e)).toList();
      final itemMaps = items.map((it) {
        final ings = ingsOf(it.doc);
        final miss = ings.where((g) => !pantryKeys.contains(g['key']) && !haveKeys.contains(g['key'])).map((g) => g['name'].toString()).toSet().toList();
        missing.addAll(miss);
        final uses = ings.where((g) => haveKeys.contains(g['key'])).map((g) => g['name'].toString()).toSet().toList();
        return {'role': it.slot.role, 'recipe': summary(it.doc), 'servings': servings, 'missing': miss, 'uses_your': uses};
      }).toList();
      final maxTime = items.map((it) => toI(toMap(it.doc['time'])['total_minutes'])).fold<int>(0, (a, b) => a > b ? a : b);
      meals.add(MealOption({
        'id': '$meal-${i + 1}',
        'title': t.title,
        'meal': meal,
        'items': itemMaps,
        'total_minutes_estimate': maxTime + (items.length > 1 ? 10 : 0),
        'family': {'adults': adults, 'kids': kids, 'servings': servings, 'nutrition': familyNutrition(per, adults, kids)},
        'missing_ingredients': missing.toList(),
      }));
    }
    return (meals: meals, unrecognized: res.unknown, servings: servings);
  }
}

class _Slot {
  const _Slot(this.role,
      {this.categories, this.courses, this.names, this.zone, this.match = false, this.local = false, this.cuisines, this.prefer, this.home});
  final String role;
  /// Hand-written everyday home dishes with these meal roles (shaak, dal, rotli …) are used first.
  final List<String>? home;
  /// LIKE patterns for everyday favourites, ranked first (e.g. 'Methi Thepla', '%Toor Dal%').
  final List<String>? prefer;
  final bool local;
  final List<String>? cuisines;
  final List<String>? categories;
  final List<String>? courses;
  final List<String>? names;
  final String? zone;
  final bool match;
}

class _Template {
  const _Template(this.title, this.slots);
  final String title;
  final List<_Slot> slots;
}

// -------------------------------------------------------------------- family scaling
const double kKidPortion = 0.6;

int familyServings(int adults, int kids) {
  final s = (adults + kids * kKidPortion).ceil();
  return s < 1 ? 1 : s;
}

Map<String, dynamic> familyNutrition(Nutrition per, int adults, int kids) {
  Map<String, double> f(double m) {
    double r(double v) => (v * m * 10).roundToDouble() / 10;
    return {'kcal': r(per.kcal), 'protein': r(per.protein), 'carbs': r(per.carbs), 'fat': r(per.fat), 'fiber': r(per.fiber)};
  }

  return {'per_adult': f(1), 'per_kid': f(kKidPortion), 'total': f(adults + kids * kKidPortion), 'estimated': true};
}

const Map<int, String> _fractions = {25: '¼', 50: '½', 75: '¾', 33: '⅓', 67: '⅔'}; // hundredths

String fmtQty(double q) {
  final whole = q.floor();
  final f = _fractions[((q - whole) * 100).round()];
  if (f != null) return whole > 0 ? '$whole$f' : f;
  final r = (q * 100).round() / 100;
  return r == r.roundToDouble() ? r.toInt().toString() : r.toString();
}

const Map<String, String> _plurals = {
  'Bay leaf': 'Bay leaves',
  'Green cardamom': 'Green cardamom pods',
  'Black cardamom': 'Black cardamom pods',
};

String pluralName(String name) {
  final p = _plurals[name];
  if (p != null) return p;
  final m = RegExp(r'^([^(,]+?)(\s*\(.*)?$').firstMatch(name);
  if (m == null) return name;
  var w = m.group(1)!;
  final rest = m.group(2) ?? '';
  if (w.endsWith('s')) return name;
  if (w.endsWith('o')) {
    w = '${w}es';
  } else if (RegExp(r'[^aeiou]y$').hasMatch(w)) {
    w = '${w.substring(0, w.length - 1)}ies';
  } else {
    w = '${w}s';
  }
  return w + rest;
}

/// Scale ingredient quantities to [servings], like the server's ?servings=.
Map<String, dynamic> scaleDoc(Map<String, dynamic> doc, int servings) {
  final from = toI(doc['servings']);
  if (from <= 0 || from == servings) return doc;
  final f = servings / from;
  double round(double q, String? unit) {
    if (unit == 'pcs' || unit == 'sprig' || unit == 'pinch') {
      final v = (q * 2).round() / 2;
      return v < 0.5 ? 0.5 : v;
    }
    if (unit == 'g' || unit == 'ml') {
      final v = (q / 5).round() * 5.0;
      return v == 0 ? 5 : v;
    }
    final v = (q * 4).round() / 4;
    return v == 0 ? 0.25 : v;
  }

  final ings = ((doc['ingredients'] as List?) ?? const []).map((e) {
    final i = toMap(e);
    if (i['quantity'] == null) return i;
    final unit = i['unit']?.toString();
    final qn = round(toD(i['quantity']) * f, unit);
    final name = i['name'].toString();
    final nm = unit == 'pcs' && qn > 1 ? pluralName(name) : name;
    final note = i['note'];
    return {
      ...i,
      'quantity': qn,
      'approx_grams': (toD(i['approx_grams']) * f).round(),
      'display': '${fmtQty(qn)}${unit != null && unit != 'pcs' ? ' $unit' : ''} $nm${note != null ? ', $note' : ''}',
    };
  }).toList();
  return {...doc, 'servings': servings, 'scaled_from_servings': from, 'ingredients': ings};
}
