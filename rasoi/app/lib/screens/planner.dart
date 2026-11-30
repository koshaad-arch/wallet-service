import 'package:flutter/material.dart';

import '../models.dart';
import '../state.dart';
import '../widgets.dart';

const List<String> kPlanSlots = ['breakfast', 'lunch', 'dinner'];
const List<String> _weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const List<String> _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

String dayLabel(DateTime d) {
  final now = DateTime.now();
  final today = DateTime(now.year, now.month, now.day);
  final diff = DateTime(d.year, d.month, d.day).difference(today).inDays;
  final base = '${_weekdays[d.weekday - 1]} ${d.day} ${_months[d.month - 1]}';
  if (diff == 0) return 'Today · $base';
  if (diff == 1) return 'Tomorrow · $base';
  return base;
}

String _slotFor(String meal) => kPlanSlots.contains(meal) ? meal : 'lunch';

/// Ask which day + meal, then save the entry into the plan.
Future<void> pickDayAndSave(BuildContext context, PlanEntry entry, {String defaultSlot = 'lunch'}) async {
  final state = AppScope.read(context);
  final now = DateTime.now();
  final days = List.generate(14, (i) => DateTime(now.year, now.month, now.day + i));
  var day = days.first;
  var slot = _slotFor(defaultSlot);
  final ok = await showModalBottomSheet<bool>(
    context: context,
    showDragHandle: true,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setSheet) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Add "${entry.title}" to your plan', style: Theme.of(ctx).textTheme.titleLarge),
            const SizedBox(height: 12),
            SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: days
                    .map((d) => Padding(
                          padding: const EdgeInsets.only(right: 6),
                          child: ChoiceChip(
                            label: Text(dayLabel(d).split(' · ').first),
                            selected: d == day,
                            onSelected: (_) => setSheet(() => day = d),
                          ),
                        ))
                    .toList(),
              ),
            ),
            const SizedBox(height: 12),
            SegmentedButton<String>(
              segments: kPlanSlots.map((s) => ButtonSegment(value: s, label: Text(kMealLabel[s]!))).toList(),
              selected: {slot},
              onSelectionChanged: (s) => setSheet(() => slot = s.first),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Save to plan')),
            ),
          ],
        ),
      ),
    ),
  );
  if (ok == true) {
    state.setPlan(AppState.dayKey(day), slot, entry);
    if (context.mounted) showSnack(context, 'Planned for ${kMealLabel[slot]} · ${dayLabel(day)}');
  }
}

class PlannerScreen extends StatefulWidget {
  const PlannerScreen({super.key});
  @override
  State<PlannerScreen> createState() => _PlannerScreenState();
}

class _PlannerScreenState extends State<PlannerScreen> {
  int weekOffset = 0;
  bool busy = false;
  String busyText = '';

  List<DateTime> get days {
    final n = DateTime.now();
    return List.generate(7, (i) => DateTime(n.year, n.month, n.day + weekOffset * 7 + i));
  }

  Future<PlanEntry?> _suggestOne(AppState s, String day, String slot, {String salt = ''}) async {
    final r = await s.api.suggestMeals(
      meal: slot,
      have: s.haveTerms,
      adults: s.adults,
      kids: s.kids,
      kidFriendly: s.kidFriendly,
      filters: {...s.prefFilters, 'home_cuisine': s.homeCuisine, if (s.quickEasy) 'quick': 'true'},
      seed: '$day-$slot$salt',
      count: 1,
    );
    if (r.meals.isEmpty) return null;
    final m = r.meals.first;
    return PlanEntry(title: m.title, items: m.items.map((e) => e.recipe).toList(), kcalPerAdult: m.family.perAdult.kcal);
  }

  Future<void> autoPlan() async {
    final s = AppScope.read(context);
    setState(() {
      busy = true;
      busyText = 'Planning your week…';
    });
    var n = 0;
    try {
      for (final d in days) {
        final key = AppState.dayKey(d);
        for (final slot in const ['lunch', 'dinner']) {
          if (s.planFor(key, slot) != null) continue;
          final e = await _suggestOne(s, key, slot);
          if (e != null) {
            s.setPlan(key, slot, e);
            n++;
          }
        }
      }
      if (mounted) showSnack(context, n == 0 ? 'Your week is already planned' : 'Added $n meals to your plan');
    } catch (e) {
      if (mounted) showSnack(context, e.toString());
    }
    if (mounted) setState(() => busy = false);
  }

  Future<void> weekShopping() async {
    final s = AppScope.read(context);
    final entries = <PlanEntry>[];
    for (final d in days) {
      for (final slot in kPlanSlots) {
        final e = s.planFor(AppState.dayKey(d), slot);
        if (e != null) entries.add(e);
      }
    }
    if (entries.isEmpty) {
      showSnack(context, 'Plan some meals first');
      return;
    }
    setState(() {
      busy = true;
      busyText = 'Building your shopping list…';
    });
    var added = 0;
    try {
      final have = s.haveKeys;
      final seen = <int>{};
      for (final e in entries) {
        for (final r in e.items) {
          if (!seen.add(r.id)) continue;
          final d = await s.api.recipe(r.slug.isNotEmpty ? r.slug : '${r.id}', adults: s.adults, kids: s.kids);
          final need = d.ingredients.where((i) => !s.isPantryStaple(i.key) && !have.contains(i.key)).map((i) => i.display).toList();
          final before = s.shopping.length;
          s.addShopping(need, recipe: d.name);
          added += s.shopping.length - before;
        }
      }
      if (mounted) showSnack(context, 'Added $added items to your shopping list');
    } catch (e) {
      if (mounted) showSnack(context, e.toString());
    }
    if (mounted) setState(() => busy = false);
  }

  Future<void> addToSlot(String day, String slot) async {
    final s = AppScope.read(context);
    final choice = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(leading: const Icon(Icons.auto_awesome), title: const Text('Suggest a meal for me'), onTap: () => Navigator.pop(ctx, 'suggest')),
            ListTile(
              leading: const Icon(Icons.favorite),
              title: const Text('Choose from saved recipes'),
              enabled: s.favourites.isNotEmpty,
              onTap: () => Navigator.pop(ctx, 'saved'),
            ),
          ],
        ),
      ),
    );
    if (!mounted || choice == null) return;
    if (choice == 'suggest') {
      setState(() {
        busy = true;
        busyText = 'Finding a meal…';
      });
      try {
        final e = await _suggestOne(s, day, slot, salt: DateTime.now().millisecondsSinceEpoch.toString());
        if (e != null) s.setPlan(day, slot, e);
      } catch (e) {
        if (mounted) showSnack(context, e.toString());
      }
      if (mounted) setState(() => busy = false);
    } else {
      final picked = await showModalBottomSheet<RecipeSummary>(
        context: context,
        showDragHandle: true,
        isScrollControlled: true,
        builder: (ctx) => DraggableScrollableSheet(
          expand: false,
          builder: (ctx, c) => ListView(
            controller: c,
            children: s.favourites.values
                .map((m) => RecipeSummary(m))
                .map((r) => ListTile(
                      leading: RecipeAvatar(recipe: r, size: 40),
                      title: Text(r.name),
                      subtitle: Text('${r.calories} kcal · ${minutesLabel(r.totalMinutes)}'),
                      onTap: () => Navigator.pop(ctx, r),
                    ))
                .toList(),
          ),
        ),
      );
      if (picked != null) s.setPlan(day, slot, PlanEntry(title: picked.name, items: [picked], kcalPerAdult: picked.calories.toDouble()));
    }
  }

  void openEntry(PlanEntry e) {
    if (e.items.length == 1) {
      openRecipe(context, e.items.first);
      return;
    }
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(e.title, style: Theme.of(ctx).textTheme.titleLarge),
            ...e.items.map((r) => ListTile(
                  leading: RecipeAvatar(recipe: r, size: 40),
                  title: Text(r.name),
                  subtitle: Text(r.category),
                  onTap: () {
                    Navigator.pop(ctx);
                    openRecipe(context, r);
                  },
                )),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Meal planner'),
        actions: [
          IconButton(tooltip: 'Shopping list for this week', icon: const Icon(Icons.playlist_add), onPressed: busy ? null : weekShopping),
        ],
      ),
      body: Stack(
        children: [
          ListView(
            padding: const EdgeInsets.only(bottom: 100),
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                child: Row(
                  children: [
                    IconButton(onPressed: weekOffset > 0 ? () => setState(() => weekOffset--) : null, icon: const Icon(Icons.chevron_left)),
                    Expanded(
                      child: Text(
                        weekOffset == 0 ? 'Next 7 days' : '${dayLabel(days.first)} – ${dayLabel(days.last)}',
                        textAlign: TextAlign.center,
                        style: theme.textTheme.titleMedium,
                      ),
                    ),
                    IconButton(onPressed: weekOffset < 3 ? () => setState(() => weekOffset++) : null, icon: const Icon(Icons.chevron_right)),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Text('Planning for ${familyLabel(s.adults, s.kids)}. Calories shown per adult.', style: theme.textTheme.bodySmall),
              ),
              ...days.map((d) {
                final key = AppState.dayKey(d);
                final total = kPlanSlots.fold<double>(0, (sum, slot) => sum + (s.planFor(key, slot)?.kcalPerAdult ?? 0));
                return Card(
                  margin: const EdgeInsets.fromLTRB(12, 10, 12, 0),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Column(
                      children: [
                        ListTile(
                          dense: true,
                          title: Text(dayLabel(d), style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
                          trailing: total > 0 ? Text('${total.round()} kcal') : null,
                        ),
                        ...kPlanSlots.map((slot) {
                          final e = s.planFor(key, slot);
                          if (e == null) {
                            return ListTile(
                              dense: true,
                              leading: Text(kMealEmoji[slot]!, style: const TextStyle(fontSize: 22)),
                              title: Text(kMealLabel[slot]!, style: TextStyle(color: theme.colorScheme.outline)),
                              trailing: TextButton.icon(onPressed: busy ? null : () => addToSlot(key, slot), icon: const Icon(Icons.add), label: const Text('Add')),
                            );
                          }
                          return ListTile(
                            leading: Text(kMealEmoji[slot]!, style: const TextStyle(fontSize: 22)),
                            title: Text(e.items.length > 1 ? e.title : e.items.first.name),
                            subtitle: Text(
                              e.items.length > 1 ? e.items.map((r) => r.name).join(' · ') : '${kMealLabel[slot]} · ${e.kcalPerAdult.round()} kcal',
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                            onTap: () => openEntry(e),
                            trailing: PopupMenuButton<String>(
                              onSelected: (v) {
                                if (v == 'remove') s.setPlan(key, slot, null);
                                if (v == 'swap') {
                                  s.setPlan(key, slot, null);
                                  addToSlot(key, slot);
                                }
                              },
                              itemBuilder: (_) => const [
                                PopupMenuItem(value: 'swap', child: Text('Replace')),
                                PopupMenuItem(value: 'remove', child: Text('Remove')),
                              ],
                            ),
                          );
                        }),
                      ],
                    ),
                  ),
                );
              }),
            ],
          ),
          if (busy)
            Container(
              color: Colors.black26,
              alignment: Alignment.center,
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(mainAxisSize: MainAxisSize.min, children: [const CircularProgressIndicator(), const SizedBox(height: 12), Text(busyText)]),
                ),
              ),
            ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: busy ? null : autoPlan,
        icon: const Icon(Icons.auto_awesome),
        label: const Text('Auto-plan lunch & dinner'),
      ),
    );
  }
}
