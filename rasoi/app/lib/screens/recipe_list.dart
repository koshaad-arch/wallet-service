import 'package:flutter/material.dart';

import '../models.dart';
import '../state.dart';
import '../widgets.dart';

/// Paginated recipe list for any set of API filters, with a filter sheet.
class RecipeListScreen extends StatefulWidget {
  const RecipeListScreen({super.key, required this.title, required this.params});
  final String title;
  final Map<String, String> params;
  @override
  State<RecipeListScreen> createState() => _RecipeListScreenState();
}

class _RecipeListScreenState extends State<RecipeListScreen> {
  final List<RecipeSummary> items = [];
  int page = 0;
  int total = -1;
  bool loading = false;
  Object? error;
  late Map<String, String> filters;
  bool useMyDiet = true;

  @override
  void initState() {
    super.initState();
    filters = {...widget.params};
    WidgetsBinding.instance.addPostFrameCallback((_) => load(reset: true));
  }

  Map<String, String> get effective {
    final s = AppScope.read(context);
    final m = <String, String>{...filters};
    if (useMyDiet) {
      s.prefFilters.forEach((k, v) {
        m[k] = m.containsKey(k) ? '${m[k]},$v' : v;
      });
    }
    return m;
  }

  Future<void> load({bool reset = false}) async {
    if (reset) {
      items.clear();
      page = 0;
      total = -1;
      error = null;
    }
    if (loading || (total >= 0 && items.length >= total)) return;
    setState(() => loading = true);
    try {
      final r = await AppScope.read(context).api.search(effective, page: page + 1);
      items.addAll(r.items);
      total = r.total;
      page++;
    } catch (e) {
      error = e;
    }
    if (mounted) setState(() => loading = false);
  }

  Future<void> openFilters() async {
    final res = await showModalBottomSheet<Map<String, String>>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (_) => FilterSheet(initial: filters),
    );
    if (res != null) {
      filters = res;
      load(reset: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.title),
        actions: [IconButton(tooltip: 'Filters', icon: const Icon(Icons.tune), onPressed: openFilters)],
      ),
      body: Column(
        children: [
          if (s.prefFilters.isNotEmpty)
            SwitchListTile(
              dense: true,
              title: const Text('Apply my diet & allergy preferences'),
              value: useMyDiet,
              onChanged: (v) {
                setState(() => useMyDiet = v);
                load(reset: true);
              },
            ),
          Expanded(child: _list()),
        ],
      ),
    );
  }

  Widget _list() {
    if (items.isEmpty && loading) return const Center(child: CircularProgressIndicator());
    if (items.isEmpty && error != null) return ErrorView(error: error!, onRetry: () => load(reset: true));
    if (items.isEmpty && total == 0) {
      return const EmptyState(emoji: '🔍', title: 'No recipes found', message: 'Try fewer filters.');
    }
    return NotificationListener<ScrollNotification>(
      onNotification: (n) {
        if (n.metrics.pixels > n.metrics.maxScrollExtent - 400) load();
        return false;
      },
      child: ListView.builder(
        itemCount: items.length + 2,
        itemBuilder: (context, i) {
          if (i == 0) {
            return Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
              child: Text(total < 0 ? '' : '$total recipes', style: Theme.of(context).textTheme.labelLarge),
            );
          }
          if (i == items.length + 1) {
            return loading ? const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator())) : const SizedBox(height: 24);
          }
          return RecipeTile(recipe: items[i - 1]);
        },
      ),
    );
  }
}

class FilterSheet extends StatefulWidget {
  const FilterSheet({super.key, required this.initial});
  final Map<String, String> initial;
  @override
  State<FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends State<FilterSheet> {
  late Map<String, String> f;
  @override
  void initState() {
    super.initState();
    f = {...widget.initial};
  }

  Set<String> _set(String k) => (f[k] ?? '').split(',').where((e) => e.isNotEmpty).toSet();
  void _toggle(String k, String v) {
    final s = _set(k);
    s.contains(v) ? s.remove(v) : s.add(v);
    setState(() => s.isEmpty ? f.remove(k) : f[k] = s.join(','));
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    Widget group(String title, String key, Map<String, String> options) => Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: theme.textTheme.titleMedium),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: options.entries
                    .map((e) => FilterChip(label: Text(e.value), selected: _set(key).contains(e.key), onSelected: (_) => _toggle(key, e.key)))
                    .toList(),
              ),
            ],
          ),
        );
    final maxTime = int.tryParse(f['max_time'] ?? '') ?? 0;
    final spice = int.tryParse(f['spice_max'] ?? '') ?? 5;
    return SafeArea(
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(16, 0, 16, MediaQuery.of(context).viewInsets.bottom + 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Filters', style: theme.textTheme.headlineSmall),
            const SizedBox(height: 12),
            group('Course', 'course', const {
              'Breakfast': 'Breakfast', 'Main Course': 'Main', 'Snack': 'Snack', 'Starter': 'Starter', 'Dessert': 'Dessert',
              'Soup': 'Soup', 'Side Dish': 'Side', 'Beverage': 'Drinks', 'Bread': 'Bread',
            }),
            group('Diet', 'diet', kDietLabels),
            group('Region', 'zone', const {'North': 'North', 'South': 'South', 'East': 'East', 'West': 'West', 'Pan-India': 'Pan-India'}),
            group('Difficulty', 'difficulty', const {'Easy': 'Easy', 'Medium': 'Medium', 'Hard': 'Hard'}),
            Text('Ready in: ${maxTime == 0 ? 'any time' : 'under ${minutesLabel(maxTime)}'}', style: theme.textTheme.titleMedium),
            Slider(
              value: (maxTime == 0 ? 120 : maxTime).toDouble(),
              min: 15,
              max: 120,
              divisions: 7,
              label: maxTime == 0 ? 'Any' : minutesLabel(maxTime),
              onChanged: (v) => setState(() => v >= 120 ? f.remove('max_time') : f['max_time'] = v.round().toString()),
            ),
            Text('Max spice: $spice / 5', style: theme.textTheme.titleMedium),
            Slider(
              value: spice.toDouble(),
              min: 1,
              max: 5,
              divisions: 4,
              label: '$spice',
              onChanged: (v) => setState(() => v >= 5 ? f.remove('spice_max') : f['spice_max'] = v.round().toString()),
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Original recipes only (hide variants)'),
              value: f['kind'] == 'base',
              onChanged: (v) => setState(() => v ? f['kind'] = 'base' : f.remove('kind')),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                TextButton(onPressed: () => setState(() => f.removeWhere((k, _) => k != 'q' && k != 'category' && k != 'tags' && k != 'cuisine')), child: const Text('Reset')),
                const Spacer(),
                FilledButton(onPressed: () => Navigator.pop(context, f), child: const Text('Show recipes')),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
