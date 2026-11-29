import 'dart:async';

import 'package:flutter/material.dart';

import '../models.dart';
import '../state.dart';
import '../widgets.dart';
import 'recipe_list.dart';

class ExploreScreen extends StatefulWidget {
  const ExploreScreen({super.key});
  @override
  State<ExploreScreen> createState() => _ExploreScreenState();
}

const List<(String, String, Map<String, String>)> kCollections = [
  ('⚡', 'Quick (under 20 min)', {'max_time': '20', 'kind': 'base'}),
  ('💪', 'High protein', {'min_protein': '15', 'sort': 'protein', 'order': 'desc'}),
  ('🧒', 'Kids lunchbox', {'tags': 'lunchbox', 'spice_max': '2', 'kind': 'base'}),
  ('🕉️', 'Jain recipes', {'diet': 'jain', 'kind': 'base'}),
  ('🌱', 'Vegan', {'diet': 'vegan', 'kind': 'base'}),
  ('🪔', 'Vrat / fasting', {'diet': 'vrat'}),
  ('🎉', 'Festive & party', {'tags': 'festive'}),
  ('🌾', 'Millet recipes', {'tags': 'millet'}),
  ('🥗', 'Under 250 kcal', {'max_calories': '250', 'kind': 'base'}),
  ('🍲', 'One-pot meals', {'tags': 'one-pot'}),
  ('🌧️', 'Monsoon snacks', {'tags': 'monsoon'}),
  ('🍽️', 'Street food', {'tags': 'street-food'}),
];

const List<String> kTopCategories = [
  'Dal', 'Curry', 'Dry Sabzi', 'Biryani', 'Pulao', 'Khichdi', 'Dosa', 'Idli', 'Poha', 'Upma', 'Stuffed Paratha', 'Chilla',
  'Pakora', 'Chaat', 'Indo-Chinese', 'Sandwich', 'Halwa', 'Kheer', 'Ladoo', 'Raita', 'Soup', 'Lassi', 'Chai', 'Chutney',
];

class _ExploreScreenState extends State<ExploreScreen> {
  final search = TextEditingController();
  Timer? debounce;
  List<Map<String, dynamic>> suggestions = [];
  Future<List<RecipeSummary>>? rotd;
  List<String> cuisines = [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _loadHome());
  }

  void _loadHome() {
    final s = AppScope.read(context);
    final today = AppState.dayKey(DateTime.now());
    setState(() {
      rotd = s.api.random(seed: today, count: 3, filters: {'kind': 'base', 'course': 'Main Course,Breakfast', ...s.prefFilters});
    });
    s.api.taxonomy().then((t) {
      if (!mounted) return;
      final list = ((t['cuisines'] as List?) ?? const []).map((e) => toMap(e)['value'].toString()).take(24).toList();
      setState(() => cuisines = list);
    }).catchError((_) {});
  }

  @override
  void dispose() {
    debounce?.cancel();
    search.dispose();
    super.dispose();
  }

  void onChanged(String q) {
    debounce?.cancel();
    debounce = Timer(const Duration(milliseconds: 250), () async {
      if (q.trim().length < 2) {
        if (mounted) setState(() => suggestions = []);
        return;
      }
      try {
        final r = await AppScope.read(context).api.suggest(q);
        if (mounted) setState(() => suggestions = r);
      } catch (_) {}
    });
  }

  void openList(String title, Map<String, String> params) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => RecipeListScreen(title: title, params: params)));
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Explore 100,000 recipes')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
            child: TextField(
              controller: search,
              onChanged: onChanged,
              textInputAction: TextInputAction.search,
              onSubmitted: (q) {
                if (q.trim().isEmpty) return;
                setState(() => suggestions = []);
                openList('“${q.trim()}”', {'q': q.trim()});
              },
              decoration: InputDecoration(
                hintText: 'Search dishes, e.g. paneer, dosa, rajma…',
                prefixIcon: const Icon(Icons.search),
                filled: true,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(28), borderSide: BorderSide.none),
                suffixIcon: search.text.isEmpty
                    ? null
                    : IconButton(
                        icon: const Icon(Icons.clear),
                        onPressed: () {
                          search.clear();
                          setState(() => suggestions = []);
                        },
                      ),
              ),
            ),
          ),
          if (suggestions.isNotEmpty)
            Card(
              margin: const EdgeInsets.fromLTRB(16, 6, 16, 0),
              child: Column(
                children: suggestions
                    .map((s) => ListTile(
                          dense: true,
                          leading: const Icon(Icons.restaurant),
                          title: Text(s['name'].toString()),
                          subtitle: Text(s['course'].toString()),
                          onTap: () {
                            setState(() => suggestions = []);
                            openRecipe(context, RecipeSummary(s));
                          },
                        ))
                    .toList(),
              ),
            ),
          _header(theme, '🌟 Today\'s picks'),
          SizedBox(
            height: 150,
            child: FutureBuilder<List<RecipeSummary>>(
              future: rotd,
              builder: (context, snap) {
                if (snap.hasError) {
                  return Center(child: TextButton.icon(onPressed: _loadHome, icon: const Icon(Icons.refresh), label: const Text('Could not load. Retry')));
                }
                if (!snap.hasData) return const Center(child: CircularProgressIndicator());
                return ListView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  children: snap.data!.map((r) => _PickCard(recipe: r)).toList(),
                );
              },
            ),
          ),
          _header(theme, 'Collections'),
          SizedBox(
            height: 92,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              children: kCollections
                  .map((c) => Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(16),
                          onTap: () => openList(c.$2, c.$3),
                          child: Container(
                            width: 118,
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(color: tintFor(c.$2, context), borderRadius: BorderRadius.circular(16)),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(c.$1, style: const TextStyle(fontSize: 26)),
                                const Spacer(),
                                Text(c.$2, style: theme.textTheme.labelLarge, maxLines: 2),
                              ],
                            ),
                          ),
                        ),
                      ))
                  .toList(),
            ),
          ),
          _header(theme, 'Browse by dish'),
          GridView.count(
            crossAxisCount: 4,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            padding: const EdgeInsets.symmetric(horizontal: 12),
            childAspectRatio: 0.9,
            children: kTopCategories
                .map((c) => InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () => openList(c, {'category': c, 'kind': 'base'}),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          CircleAvatar(radius: 26, backgroundColor: tintFor(c, context), child: Text(emojiFor(c), style: const TextStyle(fontSize: 24))),
                          const SizedBox(height: 4),
                          Text(c, style: theme.textTheme.labelMedium, textAlign: TextAlign.center, maxLines: 2),
                        ],
                      ),
                    ))
                .toList(),
          ),
          if (cuisines.isNotEmpty) ...[
            _header(theme, 'Regional cuisines'),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Wrap(
                spacing: 8,
                runSpacing: 6,
                children: cuisines.map((c) => ActionChip(label: Text(c), onPressed: () => openList(c, {'cuisine': c}))).toList(),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _header(ThemeData theme, String t) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 22, 16, 10),
        child: Text(t, style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
      );
}

class _PickCard extends StatelessWidget {
  const _PickCard({required this.recipe});
  final RecipeSummary recipe;
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => openRecipe(context, recipe),
        child: Container(
          width: 230,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: tintFor(recipe.name, context), borderRadius: BorderRadius.circular(18)),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(emojiFor(recipe.category), style: const TextStyle(fontSize: 34)),
              const Spacer(),
              Text(recipe.name, style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold), maxLines: 2, overflow: TextOverflow.ellipsis),
              Text('${recipe.cuisine} · ${minutesLabel(recipe.totalMinutes)}', style: theme.textTheme.bodySmall, maxLines: 1),
            ],
          ),
        ),
      ),
    );
  }
}
