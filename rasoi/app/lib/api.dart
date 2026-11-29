import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;

import 'models.dart';

class ApiException implements Exception {
  final String message;
  ApiException(this.message);
  @override
  String toString() => message;
}

/// Thin client for the Indian Vegetarian Recipes API.
class ApiClient {
  ApiClient(this.baseUrl, {this.apiKey});
  String baseUrl; // e.g. http://10.0.2.2:3000/api/v1
  String? apiKey;

  Future<Map<String, dynamic>> _get(String path, [Map<String, String?> params = const {}]) async {
    final clean = <String, String>{};
    params.forEach((k, v) {
      if (v != null && v.isNotEmpty) clean[k] = v;
    });
    final base = baseUrl.endsWith('/') ? baseUrl.substring(0, baseUrl.length - 1) : baseUrl;
    final uri = Uri.parse('$base$path').replace(queryParameters: clean.isEmpty ? null : clean);
    try {
      final res = await http.get(uri, headers: {
        'accept': 'application/json',
        if (apiKey != null && apiKey!.isNotEmpty) 'x-api-key': apiKey!,
      }).timeout(const Duration(seconds: 20));
      final body = jsonDecode(utf8.decode(res.bodyBytes));
      if (res.statusCode != 200) {
        final msg = body is Map && body['error'] is Map ? body['error']['message'] : 'Server error ${res.statusCode}';
        throw ApiException(msg.toString());
      }
      return Map<String, dynamic>.from(body as Map);
    } on SocketException {
      throw ApiException('Cannot reach the recipe server. Check your internet or the server address in Settings.');
    } on TimeoutException {
      throw ApiException('The server took too long to respond. Please try again.');
    } on FormatException {
      throw ApiException('Unexpected response from the server. Is the server address correct?');
    } on http.ClientException {
      throw ApiException('Cannot reach the recipe server. Check the server address in Settings.');
    }
  }

  Future<bool> ping() async {
    final r = await _get('/stats');
    return r['data'] != null;
  }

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
    final r = await _get('/meals/suggest', {
      'meal': meal,
      'have': have.join(','),
      'adults': '$adults',
      'kids': '$kids',
      'kid_friendly': kidFriendly ? 'true' : 'false',
      'count': '$count',
      'seed': seed,
      ...filters,
    });
    final meta = toMap(r['meta']);
    return (
      meals: ((r['data'] as List?) ?? const []).map((e) => MealOption(toMap(e))).toList(),
      unrecognized: toSL(meta['unrecognized']),
      servings: toI(meta['servings']),
    );
  }

  Future<({List<RecipeSummary> items, List<Map<String, dynamic>> matches, int total})> byIngredients({
    required List<String> have,
    int maxMissing = 2,
    Map<String, String> filters = const {},
    int page = 1,
  }) async {
    final r = await _get('/recipes/by-ingredients', {
      'have': have.join(','),
      'max_missing': '$maxMissing',
      'page': '$page',
      'limit': '20',
      ...filters,
    });
    final list = (r['data'] as List?) ?? const [];
    return (
      items: list.map((e) => RecipeSummary(toMap(e))).toList(),
      matches: list.map((e) => toMap(toMap(e)['match'])).toList(),
      total: toI(toMap(r['meta'])['total']),
    );
  }

  Future<({List<RecipeSummary> items, int total})> search(Map<String, String?> params, {int page = 1}) async {
    final r = await _get('/recipes', {...params, 'page': '$page', 'limit': '20'});
    return (
      items: ((r['data'] as List?) ?? const []).map((e) => RecipeSummary(toMap(e))).toList(),
      total: toI(toMap(r['meta'])['total']),
    );
  }

  Future<RecipeDetail> recipe(String idOrSlug, {int? adults, int? kids}) async {
    final r = await _get('/recipes/$idOrSlug', {
      'adults': adults?.toString(),
      'kids': kids?.toString(),
    });
    return RecipeDetail(toMap(r['data']));
  }

  Future<List<RecipeSummary>> variants(int id) async {
    final r = await _get('/recipes/$id/variants');
    return ((r['data'] as List?) ?? const []).map((e) => RecipeSummary(toMap(e))).toList();
  }

  Future<List<RecipeSummary>> random({String? seed, int count = 1, Map<String, String> filters = const {}}) async {
    final r = await _get('/recipes/random', {'seed': seed, 'count': '$count', ...filters});
    return ((r['data'] as List?) ?? const []).map((e) => RecipeSummary(toMap(e))).toList();
  }

  Future<List<Map<String, dynamic>>> suggest(String q) async {
    final r = await _get('/search/suggest', {'q': q, 'limit': '8'});
    return ((r['data'] as List?) ?? const []).map((e) => toMap(e)).toList();
  }

  Future<List<Ingredient>> ingredients() async {
    final r = await _get('/ingredients');
    return ((r['data'] as List?) ?? const []).map((e) => Ingredient.fromJson(toMap(e))).toList();
  }

  Future<Map<String, dynamic>> taxonomy() => _get('/taxonomy');
}
