// pubspec.yaml: dependencies: http: ^1.2.0
import 'dart:convert';
import 'package:http/http.dart' as http;

class RecipesApi {
  RecipesApi(this.baseUrl, {this.apiKey});
  final String baseUrl; // e.g. http://10.0.2.2:3000/api/v1 on the Android emulator
  final String? apiKey;

  Map<String, String> get _headers => {if (apiKey != null) 'x-api-key': apiKey!};

  Future<Map<String, dynamic>> _get(String path, [Map<String, String>? query]) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: query);
    final res = await http.get(uri, headers: _headers);
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) throw Exception(body['error']?['message'] ?? 'HTTP ${res.statusCode}');
    return body;
  }

  Future<List<dynamic>> search({String? q, String? diet, String? course, int page = 1}) async {
    final body = await _get('/recipes', {
      if (q != null) 'q': q,
      if (diet != null) 'diet': diet,
      if (course != null) 'course': course,
      'page': '$page',
    });
    return body['data'] as List<dynamic>;
  }

  Future<Map<String, dynamic>> recipe(String idOrSlug, {int? servings}) async =>
      (await _get('/recipes/$idOrSlug', {if (servings != null) 'servings': '$servings'}))['data'];

  Future<List<dynamic>> whatCanICook(List<String> have, {int maxMissing = 2}) async =>
      (await _get('/recipes/by-ingredients', {'have': have.join(','), 'max_missing': '$maxMissing'}))['data'];
}
