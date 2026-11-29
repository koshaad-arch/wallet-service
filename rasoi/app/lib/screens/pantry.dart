import 'package:flutter/material.dart';

import '../models.dart';
import '../state.dart';

/// Staples the user always has; sent along with the typed ingredients.
class PantryScreen extends StatefulWidget {
  const PantryScreen({super.key});
  @override
  State<PantryScreen> createState() => _PantryScreenState();
}

class _PantryScreenState extends State<PantryScreen> {
  final text = TextEditingController();

  @override
  void initState() {
    super.initState();
    text.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final theme = Theme.of(context);
    final results = state.searchIngredients(text.text, limit: 8);
    final extra = state.pantry.where((p) => !kStaples.contains(p)).toList();
    return Scaffold(
      appBar: AppBar(title: const Text('My pantry')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Things you almost always have. They are counted as available when we suggest recipes.', style: theme.textTheme.bodyMedium),
          const SizedBox(height: 16),
          Text('Common staples', style: theme.textTheme.titleMedium),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: kStaples
                .map((p) => FilterChip(label: Text(p.label), selected: state.pantry.contains(p), onSelected: (_) => state.togglePantry(p)))
                .toList(),
          ),
          if (extra.isNotEmpty) ...[
            const SizedBox(height: 16),
            Text('Also in my pantry', style: theme.textTheme.titleMedium),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: extra.map((p) => InputChip(label: Text(p.label), onDeleted: () => state.togglePantry(p))).toList(),
            ),
          ],
          const SizedBox(height: 20),
          TextField(
            controller: text,
            decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Add anything else (e.g. ghee, kaju)', border: OutlineInputBorder()),
          ),
          ...results.map((r) => ListTile(
                leading: const Icon(Icons.add),
                title: Text(state.labelFor(r.ing, r.matched)),
                onTap: () {
                  final p = IngredientPick(r.ing.key, state.labelFor(r.ing, r.matched));
                  if (!state.pantry.contains(p)) state.togglePantry(p);
                  text.clear();
                },
              )),
          const SizedBox(height: 12),
          Text('Salt, spices, oil, water, chillies, ginger, garlic, fresh herbs, sugar, jaggery, lemon and tamarind are always assumed.',
              style: theme.textTheme.bodySmall),
        ],
      ),
    );
  }
}
