import 'dart:math';

import 'package:flutter/material.dart';

import '../cuisines.dart';
import '../models.dart';
import '../state.dart';
import '../widgets.dart';
import 'planner.dart';
import 'recipe_detail.dart';

class ResultsScreen extends StatefulWidget {
  const ResultsScreen({super.key, required this.meal, required this.adults, required this.kids, required this.filters});
  final String meal;
  final int adults;
  final int kids;
  final Map<String, String> filters;

  @override
  State<ResultsScreen> createState() => _ResultsScreenState();
}

class _ResultsScreenState extends State<ResultsScreen> {
  late String seed;
  Future<({List<MealOption> meals, List<String> unrecognized, int servings})>? mealsFuture;

  // single recipes tab
  final List<RecipeSummary> singles = [];
  final List<Map<String, dynamic>> singleMatches = [];
  int singlesPage = 0;
  int singlesTotal = -1;
  bool singlesLoading = false;
  Object? singlesError;
  int maxMissing = 2;

  @override
  void initState() {
    super.initState();
    seed = Random().nextInt(1 << 30).toString();
    mealsFuture = _fetchMeals();
    WidgetsBinding.instance.addPostFrameCallback((_) => loadSingles(reset: true));
  }

  AppState get state => AppScope.read(context);

  Future<({List<MealOption> meals, List<String> unrecognized, int servings})> _fetchMeals() => state.api.suggestMeals(
        meal: widget.meal,
        have: state.haveTerms,
        adults: widget.adults,
        kids: widget.kids,
        kidFriendly: state.kidFriendly,
        filters: widget.filters,
        seed: seed,
      );

  void loadMeals() => setState(() {
        mealsFuture = _fetchMeals();
      });

  Future<void> loadSingles({bool reset = false}) async {
    if (state.haveTerms.isEmpty) return;
    if (reset) {
      singles.clear();
      singleMatches.clear();
      singlesPage = 0;
      singlesTotal = -1;
    }
    if (singlesLoading || (singlesTotal >= 0 && singles.length >= singlesTotal)) return;
    setState(() {
      singlesLoading = true;
      singlesError = null;
    });
    try {
      const courses = {
        'breakfast': 'Breakfast',
        'lunch': 'Main Course',
        'dinner': 'Main Course',
        'snack': 'Snack,Starter',
      };
      final r = await state.api.byIngredients(
        have: state.haveTerms,
        maxMissing: maxMissing,
        filters: {
          ...widget.filters,
          'course': courses[widget.meal]!,
          if (widget.kids > 0 && state.kidFriendly) 'spice_max': '2',
          if (cuisineById(widget.filters['home_cuisine']).cuisines.isNotEmpty)
            'cuisine': cuisineById(widget.filters['home_cuisine']).cuisines.join(','),
        },
        page: singlesPage + 1,
      );
      singles.addAll(r.items);
      singleMatches.addAll(r.matches);
      singlesTotal = r.total;
      singlesPage++;
    } catch (e) {
      singlesError = e;
    }
    if (mounted) setState(() => singlesLoading = false);
  }

  void shuffle() {
    seed = Random().nextInt(1 << 30).toString();
    loadMeals();
  }

  @override
  Widget build(BuildContext context) {
    final hasIngredients = AppScope.of(context).haveTerms.isNotEmpty;
    return DefaultTabController(
      length: hasIngredients ? 2 : 1,
      child: Scaffold(
        appBar: AppBar(
          title: Text(
            '${kMealEmoji[widget.meal]} ${cuisineById(widget.filters['home_cuisine']).id == 'any' ? '' : '${cuisineById(widget.filters['home_cuisine']).label} '}${kMealLabel[widget.meal]} · ${familyLabel(widget.adults, widget.kids)}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          bottom: hasIngredients
              ? const TabBar(tabs: [Tab(text: 'Complete meals'), Tab(text: 'Single recipes')])
              : null,
        ),
        body: hasIngredients
            ? TabBarView(children: [_mealsTab(), _singlesTab()])
            : _mealsTab(),
        floatingActionButton: FloatingActionButton.extended(
          onPressed: shuffle,
          icon: const Icon(Icons.shuffle),
          label: const Text('More ideas'),
        ),
      ),
    );
  }

  Widget _mealsTab() {
    return FutureBuilder(
      future: mealsFuture,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
        if (snap.hasError) return ErrorView(error: snap.error!, onRetry: loadMeals);
        final data = snap.data!;
        if (data.meals.isEmpty) {
          return const EmptyState(
            emoji: '🤔',
            title: 'No meals found',
            message: 'Try removing a filter or diet preference, or add a few more ingredients.',
          );
        }
        return ListView(
          padding: const EdgeInsets.only(bottom: 96, top: 8),
          children: [
            if (data.unrecognized.isNotEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                child: Card(
                  color: Theme.of(context).colorScheme.errorContainer,
                  child: ListTile(
                    leading: const Icon(Icons.help_outline),
                    title: Text('We did not recognise: ${data.unrecognized.join(', ')}'),
                    subtitle: const Text('Try another name, e.g. "bhindi" or "okra".'),
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 4),
              child: Text('Quantities are for ${data.servings} serving${data.servings == 1 ? '' : 's'} '
                  '(kids count as smaller portions).'),
            ),
            ...data.meals.map((m) => MealCard(meal: m, adults: widget.adults, kids: widget.kids)),
          ],
        );
      },
    );
  }

  Widget _singlesTab() {
    if (singles.isEmpty && singlesLoading) return const Center(child: CircularProgressIndicator());
    if (singles.isEmpty && singlesError != null) return ErrorView(error: singlesError!, onRetry: () => loadSingles(reset: true));
    return NotificationListener<ScrollNotification>(
      onNotification: (n) {
        if (n.metrics.pixels > n.metrics.maxScrollExtent - 400) loadSingles();
        return false;
      },
      child: ListView.builder(
        padding: const EdgeInsets.only(bottom: 96, top: 4),
        itemCount: singles.length + 2,
        itemBuilder: (context, i) {
          if (i == 0) {
            return Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
              child: Row(
                children: [
                  Expanded(child: Text(singlesTotal < 0 ? '' : '$singlesTotal recipes you can make')),
                  const Text('Missing up to '),
                  DropdownButton<int>(
                    value: maxMissing,
                    items: const [0, 1, 2, 3, 4].map((v) => DropdownMenuItem(value: v, child: Text('$v'))).toList(),
                    onChanged: (v) {
                      if (v == null) return;
                      setState(() => maxMissing = v);
                      loadSingles(reset: true);
                    },
                  ),
                ],
              ),
            );
          }
          if (i == singles.length + 1) {
            if (singlesLoading) return const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator()));
            if (singles.isEmpty) {
              return const EmptyState(emoji: '🥕', title: 'No exact matches', message: 'Allow more missing ingredients above.');
            }
            return const SizedBox.shrink();
          }
          final r = singles[i - 1];
          final m = singleMatches[i - 1];
          final missing = toSL(m['missing']);
          return RecipeTile(
            recipe: r,
            subtitle: Text(
              missing.isEmpty ? '✅ You have everything' : '🛒 Need: ${missing.join(', ')}',
              style: TextStyle(color: missing.isEmpty ? Colors.green.shade700 : null),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
            onTap: () => Navigator.of(context).push(MaterialPageRoute(
              builder: (_) => RecipeDetailScreen(summary: r, adults: widget.adults, kids: widget.kids),
            )),
          );
        },
      ),
    );
  }
}

/// One complete meal suggestion.
class MealCard extends StatelessWidget {
  const MealCard({super.key, required this.meal, required this.adults, required this.kids});
  final MealOption meal;
  final int adults;
  final int kids;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final theme = Theme.of(context);
    final fam = meal.family;
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 12, 14, 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(child: Text(meal.title, style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold))),
                const Icon(Icons.schedule, size: 16),
                const SizedBox(width: 4),
                Text('~${minutesLabel(meal.totalMinutes)}'),
              ],
            ),
            const SizedBox(height: 8),
            ...meal.items.map((it) => InkWell(
                  onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => RecipeDetailScreen(summary: it.recipe, adults: adults, kids: kids),
                  )),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(
                      children: [
                        RecipeAvatar(recipe: it.recipe, size: 44),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(it.role.toUpperCase(), style: theme.textTheme.labelSmall?.copyWith(color: theme.colorScheme.primary)),
                              Text(it.recipe.name, style: theme.textTheme.titleSmall),
                              if (it.usesYour.isNotEmpty)
                                Text('Uses your ${it.usesYour.take(3).map((e) => e.replaceAll(RegExp(r'\s*\(.*?\)'), '').toLowerCase()).join(', ')}',
                                    style: theme.textTheme.bodySmall, maxLines: 1, overflow: TextOverflow.ellipsis),
                            ],
                          ),
                        ),
                        const Icon(Icons.chevron_right),
                      ],
                    ),
                  ),
                )),
            const Divider(),
            Row(
              children: [
                _kcal(context, 'Per adult', fam.perAdult.kcal),
                if (kids > 0) _kcal(context, 'Per kid', fam.perKid.kcal),
                _kcal(context, 'Family', fam.total.kcal),
                _kcal(context, 'Protein/adult', fam.perAdult.protein, unit: 'g'),
              ],
            ),
            if (meal.missingIngredients.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text('🛒 You may need: ${meal.missingIngredients.map((e) => e.replaceAll(RegExp(r'\s*\(.*?\)'), '')).join(', ')}',
                  style: theme.textTheme.bodyMedium),
            ] else
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text('✅ You have everything you need', style: TextStyle(color: Colors.green.shade700)),
              ),
            Wrap(
              spacing: 4,
              children: [
                if (meal.missingIngredients.isNotEmpty)
                  TextButton.icon(
                    onPressed: () {
                      state.addShopping(meal.missingIngredients, recipe: meal.title);
                      showSnack(context, 'Added ${meal.missingIngredients.length} items to your shopping list');
                    },
                    icon: const Icon(Icons.add_shopping_cart),
                    label: const Text('Add to list'),
                  ),
                TextButton.icon(
                  onPressed: () => pickDayAndSave(
                    context,
                    PlanEntry(title: meal.title, items: meal.items.map((e) => e.recipe).toList(), kcalPerAdult: fam.perAdult.kcal),
                    defaultSlot: meal.meal,
                  ),
                  icon: const Icon(Icons.event),
                  label: const Text('Add to plan'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _kcal(BuildContext context, String label, double v, {String unit = 'kcal'}) => Expanded(
        child: Column(
          children: [
            Text('${v.round()}', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
            Text('$unit · $label', style: Theme.of(context).textTheme.labelSmall, textAlign: TextAlign.center),
          ],
        ),
      );
}
