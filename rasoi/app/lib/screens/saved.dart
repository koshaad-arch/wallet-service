import 'package:flutter/material.dart';

import '../models.dart';
import '../state.dart';
import '../widgets.dart';

class SavedScreen extends StatelessWidget {
  const SavedScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    final favs = s.favourites.values.map((m) => RecipeSummary(m)).toList().reversed.toList();
    final recent = s.recent.map((m) => RecipeSummary(m)).toList();
    return DefaultTabController(
      length: 3,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Saved'),
          bottom: TabBar(tabs: [
            Tab(text: 'Favourites (${favs.length})'),
            const Tab(text: 'Recent'),
            Tab(text: 'Cooked (${s.cooked.length})'),
          ]),
        ),
        body: TabBarView(
          children: [
            favs.isEmpty
                ? const EmptyState(emoji: '❤️', title: 'No favourites yet', message: 'Tap the heart on any recipe. Saved recipes also work offline.')
                : ListView(padding: const EdgeInsets.symmetric(vertical: 8), children: favs.map((r) => RecipeTile(recipe: r)).toList()),
            recent.isEmpty
                ? const EmptyState(emoji: '🕒', title: 'Nothing viewed yet')
                : ListView(padding: const EdgeInsets.symmetric(vertical: 8), children: recent.map((r) => RecipeTile(recipe: r)).toList()),
            s.cooked.isEmpty
                ? const EmptyState(emoji: '👩‍🍳', title: 'No cooking history yet', message: 'Finish a recipe in cooking mode to log it here.')
                : ListView(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    children: s.cooked.map((c) {
                      final r = RecipeSummary(toMap(c['recipe']));
                      final at = DateTime.tryParse(c['at']?.toString() ?? '');
                      return RecipeTile(
                        recipe: r,
                        subtitle: at == null ? null : Text('Cooked on ${at.day}/${at.month}/${at.year}'),
                      );
                    }).toList(),
                  ),
          ],
        ),
      ),
    );
  }
}
