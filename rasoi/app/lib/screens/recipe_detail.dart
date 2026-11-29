import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';

import '../models.dart';
import '../state.dart';
import '../widgets.dart';
import 'cook_mode.dart';
import 'planner.dart';

const Map<String, String> kMethodLabels = {
  'instant_pot': 'Instant Pot',
  'pressure_cooker': 'Pressure cooker',
  'air_fryer': 'Air fryer',
  'low_oil': 'Low oil',
  'baked': 'Baked',
  'appe_pan': 'Appe pan',
  'open_pot': 'Open pot',
  'microwave': 'Microwave',
  'jaggery': 'With jaggery',
  'dates': 'No refined sugar',
};

String variantLabel(RecipeSummary r) {
  final parts = <String>[];
  if (r.dietVariant != null) parts.add(kDietLabels[r.dietVariant!.replaceAll('-', '_')] ?? r.dietVariant!);
  if (r.methodVariant != null) parts.add(kMethodLabels[r.methodVariant!] ?? r.methodVariant!);
  return parts.isEmpty ? 'Original' : parts.join(' · ');
}

class RecipeDetailScreen extends StatefulWidget {
  const RecipeDetailScreen({super.key, required this.summary, this.adults, this.kids});
  final RecipeSummary summary;
  final int? adults;
  final int? kids;

  @override
  State<RecipeDetailScreen> createState() => _RecipeDetailScreenState();
}

class _RecipeDetailScreenState extends State<RecipeDetailScreen> {
  late int adults;
  late int kids;
  late Future<RecipeDetail> future;
  Future<List<RecipeSummary>>? variants;
  final Set<int> haveIdx = {};
  bool checksInitialised = false;
  bool offlineCopy = false;

  AppState get state => AppScope.read(context);

  @override
  void initState() {
    super.initState();
    final s = AppScope.read(context);
    adults = widget.adults ?? s.adults;
    kids = widget.kids ?? s.kids;
    future = _load();
  }

  Future<RecipeDetail> _load() async {
    final s = state;
    try {
      final d = await s.api.recipe(widget.summary.slug.isNotEmpty ? widget.summary.slug : '${widget.summary.id}', adults: adults, kids: kids);
      s.cacheOffline(d);
      s.addRecent(RecipeSummary(d.toStore()));
      offlineCopy = false;
      variants ??= s.api.variants(d.id).catchError((_) => <RecipeSummary>[]);
      return d;
    } catch (e) {
      final cached = s.offline[widget.summary.id];
      if (cached != null) {
        offlineCopy = true;
        return RecipeDetail(cached);
      }
      rethrow;
    }
  }

  void changeFamily(int a, int k) {
    if (a + k == 0) return;
    setState(() {
      adults = a;
      kids = k;
      checksInitialised = false;
      future = _load();
    });
  }

  void initChecks(RecipeDetail d) {
    if (checksInitialised) return;
    checksInitialised = true;
    haveIdx.clear();
    final have = state.haveKeys;
    final ings = d.ingredients;
    for (var i = 0; i < ings.length; i++) {
      if (have.contains(ings[i].key) || state.isPantryStaple(ings[i].key)) haveIdx.add(i);
    }
  }

  String shareText(RecipeDetail d) {
    final b = StringBuffer()
      ..writeln('🍛 ${d.name}')
      ..writeln('${d.cuisine} · ${minutesLabel(d.totalMinutes)} · serves ${d.servings}')
      ..writeln()
      ..writeln('INGREDIENTS');
    for (final i in d.ingredients) {
      b.writeln('• ${i.display}');
    }
    b
      ..writeln()
      ..writeln('METHOD');
    final steps = d.steps;
    for (var i = 0; i < steps.length; i++) {
      b.writeln('${i + 1}. ${steps[i]}');
    }
    b
      ..writeln()
      ..writeln('Shared from Rasoi');
    return b.toString();
  }

  @override
  Widget build(BuildContext context) {
    final appState = AppScope.of(context);
    return FutureBuilder<RecipeDetail>(
      future: future,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) {
          return Scaffold(appBar: AppBar(title: Text(widget.summary.name)), body: const Center(child: CircularProgressIndicator()));
        }
        if (snap.hasError) {
          return Scaffold(
            appBar: AppBar(title: Text(widget.summary.name)),
            body: ErrorView(
              error: snap.error!,
              onRetry: () => setState(() {
                future = _load();
              }),
            ),
          );
        }
        final d = snap.data!;
        initChecks(d);
        return Scaffold(
          body: CustomScrollView(
            slivers: [
              SliverAppBar(
                pinned: true,
                expandedHeight: 190,
                actions: [
                  IconButton(
                    tooltip: 'Save',
                    icon: Icon(appState.isFavourite(d.id) ? Icons.favorite : Icons.favorite_border,
                        color: appState.isFavourite(d.id) ? Colors.red : null),
                    onPressed: () {
                      appState.toggleFavourite(d, full: d);
                      showSnack(context, appState.isFavourite(d.id) ? 'Saved — available offline' : 'Removed from saved');
                    },
                  ),
                  IconButton(tooltip: 'Share', icon: const Icon(Icons.share), onPressed: () => Share.share(shareText(d), subject: d.name)),
                  IconButton(
                    tooltip: 'Add to plan',
                    icon: const Icon(Icons.event),
                    onPressed: () => pickDayAndSave(
                      context,
                      PlanEntry(title: d.name, items: [RecipeSummary(d.toStore())], kcalPerAdult: d.nutrition.kcal),
                      defaultSlot: d.course == 'Breakfast' ? 'breakfast' : 'lunch',
                    ),
                  ),
                ],
                flexibleSpace: FlexibleSpaceBar(
                  title: Text(d.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16)),
                  titlePadding: const EdgeInsetsDirectional.only(start: 56, bottom: 14, end: 120),
                  background: Container(
                    color: tintFor(d.category, context),
                    alignment: Alignment.center,
                    child: Text(emojiFor(d.category), style: const TextStyle(fontSize: 84)),
                  ),
                ),
              ),
              SliverToBoxAdapter(child: _body(context, d)),
            ],
          ),
          floatingActionButton: FloatingActionButton.extended(
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => CookModeScreen(recipe: d))),
            icon: const Icon(Icons.play_arrow),
            label: const Text('Start cooking'),
          ),
        );
      },
    );
  }

  Widget _body(BuildContext context, RecipeDetail d) {
    final theme = Theme.of(context);
    final appState = AppScope.of(context);
    final ings = d.ingredients;
    final missing = [for (var i = 0; i < ings.length; i++) if (!haveIdx.contains(i)) ings[i]];
    final fam = d.family;

    Widget section(String title, Widget child, {Widget? trailing}) => Padding(
          padding: const EdgeInsets.fromLTRB(16, 18, 16, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [Expanded(child: Text(title, style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold))), if (trailing != null) trailing]),
              const SizedBox(height: 8),
              child,
            ],
          ),
        );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (offlineCopy)
          const MaterialBanner(
            content: Text('You are offline — showing your saved copy.'),
            leading: Icon(Icons.cloud_off),
            actions: [SizedBox.shrink()],
          ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (d.englishName.isNotEmpty) Text(d.englishName, style: theme.textTheme.titleMedium),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  _InfoChip(Icons.schedule, minutesLabel(d.totalMinutes)),
                  _InfoChip(Icons.signal_cellular_alt, d.difficulty),
                  _InfoChip(Icons.public, d.cuisine),
                  _InfoChip(Icons.local_fire_department, 'Spice ${d.spiceLevel}/5'),
                  _InfoChip(Icons.outdoor_grill, d.cookingMethod),
                ],
              ),
              if (d.waitMinutes > 0)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text('⏳ Plan ahead: needs ${minutesLabel(d.waitMinutes)} of soaking / resting / fermenting.',
                      style: theme.textTheme.bodyMedium?.copyWith(color: theme.colorScheme.error)),
                ),
              const SizedBox(height: 10),
              Text(d.description, style: theme.textTheme.bodyMedium),
              const SizedBox(height: 8),
              DietBadges(diet: d.diet),
              if (d.allergens.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text('⚠️ Contains: ${d.allergens.map((a) => kAllergyLabels[a] ?? a).join(', ')}', style: theme.textTheme.bodyMedium),
                ),
            ],
          ),
        ),
        section(
          'Cooking for',
          Card(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              child: Column(
                children: [
                  CounterRow(label: 'Adults', icon: Icons.person, value: adults, onChanged: (v) => changeFamily(v, kids)),
                  CounterRow(label: 'Kids', icon: Icons.child_care, value: kids, onChanged: (v) => changeFamily(adults, v)),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text('Ingredients below make ${d.servings} serving${d.servings == 1 ? '' : 's'}.', style: theme.textTheme.bodySmall),
                  ),
                ],
              ),
            ),
          ),
        ),
        section(
          'Nutrition',
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: fam != null
                  ? FamilyNutrition(perAdult: fam.perAdult, perKid: fam.perKid, total: fam.total, adults: fam.adults, kids: fam.kids)
                  : NutritionPanel(n: d.nutrition, title: 'Per serving'),
            ),
          ),
        ),
        FutureBuilder<List<RecipeSummary>>(
          future: variants,
          builder: (context, snap) {
            final list = (snap.data ?? const <RecipeSummary>[]).where((v) => v.id != d.id).toList();
            if (list.isEmpty) return const SizedBox.shrink();
            return section(
              'Other versions',
              SizedBox(
                height: 44,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: list
                      .map((v) => Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: ActionChip(
                              avatar: const Icon(Icons.swap_horiz, size: 18),
                              label: Text(variantLabel(v)),
                              onPressed: () => Navigator.of(context).pushReplacement(MaterialPageRoute(
                                builder: (_) => RecipeDetailScreen(summary: v, adults: adults, kids: kids),
                              )),
                            ),
                          ))
                      .toList(),
                ),
              ),
            );
          },
        ),
        section(
          'Ingredients',
          Column(
            children: [
              for (var i = 0; i < ings.length; i++)
                CheckboxListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  value: haveIdx.contains(i),
                  onChanged: (v) => setState(() => v == true ? haveIdx.add(i) : haveIdx.remove(i)),
                  title: Text(ings[i].display, style: haveIdx.contains(i) ? TextStyle(color: theme.colorScheme.outline) : null),
                ),
              if (missing.isNotEmpty)
                Align(
                  alignment: Alignment.centerLeft,
                  child: FilledButton.tonalIcon(
                    onPressed: () {
                      appState.addShopping(missing.map((e) => e.display), recipe: d.name);
                      showSnack(context, 'Added ${missing.length} items to your shopping list');
                    },
                    icon: const Icon(Icons.add_shopping_cart),
                    label: Text('Add ${missing.length} unticked to shopping list'),
                  ),
                ),
            ],
          ),
          trailing: Text('Tick what you have', style: theme.textTheme.bodySmall),
        ),
        section(
          'Method',
          Column(
            children: [
              for (var i = 0; i < d.steps.length; i++)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      CircleAvatar(radius: 14, child: Text('${i + 1}', style: const TextStyle(fontSize: 13))),
                      const SizedBox(width: 12),
                      Expanded(child: Text(d.steps[i], style: theme.textTheme.bodyLarge)),
                    ],
                  ),
                ),
            ],
          ),
        ),
        if (d.tips.isNotEmpty)
          section(
            'Tips',
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: d.tips
                  .map((t) => Padding(
                        padding: const EdgeInsets.only(bottom: 6),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [const Text('💡 '), Expanded(child: Text(t))],
                        ),
                      ))
                  .toList(),
            ),
          ),
        if (d.pairsWith.isNotEmpty)
          section('Goes well with', Wrap(spacing: 8, runSpacing: 8, children: d.pairsWith.map((p) => Chip(label: Text(p))).toList())),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 20, 16, 100),
          child: Text('Nutrition values are estimates. Recipes are generated from a curated recipe database — use your judgement for spice and salt.',
              style: theme.textTheme.bodySmall),
        ),
      ],
    );
  }
}

class _InfoChip extends StatelessWidget {
  const _InfoChip(this.icon, this.text);
  final IconData icon;
  final String text;
  @override
  Widget build(BuildContext context) => Chip(avatar: Icon(icon, size: 16), label: Text(text), visualDensity: VisualDensity.compact);
}
