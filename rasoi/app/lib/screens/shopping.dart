import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';

import '../models.dart';
import '../state.dart';
import '../widgets.dart';

class ShoppingScreen extends StatefulWidget {
  const ShoppingScreen({super.key});
  @override
  State<ShoppingScreen> createState() => _ShoppingScreenState();
}

class _ShoppingScreenState extends State<ShoppingScreen> {
  final text = TextEditingController();
  bool byRecipe = true;

  @override
  void dispose() {
    text.dispose();
    super.dispose();
  }

  void add(AppState s) {
    final t = text.text.trim();
    if (t.isEmpty) return;
    s.addShopping([t]);
    text.clear();
  }

  String shareText(AppState s) {
    final b = StringBuffer('🛒 Shopping list\n');
    for (final i in s.shopping.where((e) => !e.done)) {
      b.writeln('☐ ${i.text}');
    }
    return b.toString();
  }

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    final theme = Theme.of(context);
    final open = s.shopping.where((e) => !e.done).toList();
    final done = s.shopping.where((e) => e.done).toList();

    final groups = <String, List<ShoppingItem>>{};
    for (final i in open) {
      groups.putIfAbsent(byRecipe ? (i.recipe ?? 'Added by you') : 'To buy', () => []).add(i);
    }

    Widget tile(ShoppingItem i) => Dismissible(
          key: ValueKey(i.id),
          background: Container(color: Colors.red, alignment: Alignment.centerRight, padding: const EdgeInsets.only(right: 20), child: const Icon(Icons.delete, color: Colors.white)),
          direction: DismissDirection.endToStart,
          onDismissed: (_) => s.removeShopping(i),
          child: CheckboxListTile(
            value: i.done,
            onChanged: (_) => s.toggleShopping(i),
            controlAffinity: ListTileControlAffinity.leading,
            title: Text(i.text, style: i.done ? TextStyle(decoration: TextDecoration.lineThrough, color: theme.colorScheme.outline) : null),
          ),
        );

    return Scaffold(
      appBar: AppBar(
        title: const Text('Shopping list'),
        actions: [
          IconButton(
            tooltip: byRecipe ? 'Show as one list' : 'Group by recipe',
            icon: Icon(byRecipe ? Icons.view_list : Icons.view_agenda),
            onPressed: () => setState(() => byRecipe = !byRecipe),
          ),
          IconButton(
            tooltip: 'Share',
            icon: const Icon(Icons.share),
            onPressed: open.isEmpty ? null : () => Share.share(shareText(s), subject: 'Shopping list'),
          ),
          PopupMenuButton<String>(
            onSelected: (v) {
              if (v == 'done') {
                s.clearDoneShopping();
              } else {
                s.clearAllShopping();
              }
            },
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'done', child: Text('Clear ticked items')),
              PopupMenuItem(value: 'all', child: Text('Clear everything')),
            ],
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
            child: TextField(
              controller: text,
              onSubmitted: (_) => add(s),
              decoration: InputDecoration(
                hintText: 'Add an item (e.g. 1 kg tomatoes)',
                prefixIcon: const Icon(Icons.add),
                suffixIcon: IconButton(icon: const Icon(Icons.check), onPressed: () => add(s)),
                border: const OutlineInputBorder(),
              ),
            ),
          ),
          Expanded(
            child: s.shopping.isEmpty
                ? const EmptyState(
                    emoji: '🛒',
                    title: 'Your list is empty',
                    message: 'Add missing ingredients from any recipe or meal, or build a list from your weekly plan.',
                  )
                : ListView(
                    padding: const EdgeInsets.only(bottom: 24),
                    children: [
                      for (final g in groups.entries) ...[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                          child: Text(g.key, style: theme.textTheme.titleSmall?.copyWith(color: theme.colorScheme.primary)),
                        ),
                        ...g.value.map(tile),
                      ],
                      if (done.isNotEmpty) ...[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                          child: Text('In the basket (${done.length})', style: theme.textTheme.titleSmall),
                        ),
                        ...done.map(tile),
                      ],
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}
