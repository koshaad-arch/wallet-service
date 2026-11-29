import 'package:flutter/material.dart';

import 'models.dart';
import 'screens/recipe_detail.dart';
import 'state.dart';

const Map<String, String> _categoryEmoji = {
  'Dry Sabzi': '🥔', 'Curry': '🍛', 'Restaurant Curry': '🍛', 'Semi-dry Curry': '🍛', 'Dal': '🥣', 'Sambar': '🥘',
  'Rasam': '🍵', 'Kadhi': '🥛', 'Buttermilk Curry': '🥛', 'Legume Curry': '🫘', 'Sundal': '🫘', 'Pulao': '🍚',
  'Biryani': '🍚', 'Variety Rice': '🍚', 'Khichdi': '🥣', 'Pongal': '🍚', 'Stuffed Paratha': '🫓', 'Paratha': '🫓',
  'Thepla': '🫓', 'Thalipeeth': '🫓', 'Rotti': '🫓', 'Kulcha': '🫓', 'Flatbread': '🫓', 'Puri': '🫓', 'Dosa': '🥞',
  'Uttapam': '🥞', 'Idli': '⚪', 'Upma': '🥣', 'Poha': '🍚', 'Chilla': '🥞', 'Appe / Paniyaram': '🟤', 'Pakora': '🧆',
  'Tikki & Cutlet': '🧆', 'Tikka': '🍢', 'Kebab': '🍢', 'Samosa': '🥟', 'Kachori': '🥟', 'Dhokla': '🟨', 'Khandvi': '🟨',
  'Muthia': '🟩', 'Vada': '🍩', 'Roasted Snack': '🥜', 'Chaat': '🥗', 'Street Food': '🍔', 'Sandwich': '🥪',
  'Roll & Wrap': '🌯', 'Indo-Chinese': '🥡', 'Noodles': '🍜', 'Fried Rice': '🍚', 'Halwa': '🍮', 'Kheer': '🍮',
  'Payasam': '🍮', 'Ladoo': '🟠', 'Barfi': '🍬', 'Chikki': '🥜', 'Shrikhand': '🍨', 'Phirni': '🍮', 'Kulfi': '🍦',
  'Rabdi': '🍮', 'Basundi': '🍮', 'Raita': '🥒', 'Pachadi': '🥒', 'Salad': '🥗', 'Chutney': '🫙', 'Pickle': '🫙',
  'Soup': '🍲', 'Shorba': '🍲', 'Lassi': '🥛', 'Chaas': '🥛', 'Smoothie': '🥤', 'Milkshake': '🥤',
  'Sharbat & Cooler': '🍹', 'Chai': '☕', 'Coffee': '☕', 'Hot Milk': '🥛', 'Kahwa & Kadha': '🍵', 'Vrat / Upvas': '🪔',
};

String emojiFor(String category) => _categoryEmoji[category] ?? '🍽️';

/// Soft, stable background colour for a recipe (no photos in the dataset).
Color tintFor(String seed, BuildContext context) {
  const hues = [20.0, 35.0, 50.0, 95.0, 140.0, 175.0, 200.0, 280.0, 330.0];
  final h = hues[seed.hashCode.abs() % hues.length];
  final dark = Theme.of(context).brightness == Brightness.dark;
  return HSLColor.fromAHSL(1, h, dark ? 0.35 : 0.7, dark ? 0.25 : 0.88).toColor();
}

void openRecipe(BuildContext context, RecipeSummary r) {
  Navigator.of(context).push(MaterialPageRoute(builder: (_) => RecipeDetailScreen(summary: r)));
}

class RecipeAvatar extends StatelessWidget {
  const RecipeAvatar({super.key, required this.recipe, this.size = 56});
  final RecipeSummary recipe;
  final double size;
  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: tintFor(recipe.category, context), borderRadius: BorderRadius.circular(size / 4)),
      alignment: Alignment.center,
      child: Text(emojiFor(recipe.category), style: TextStyle(fontSize: size * 0.5)),
    );
  }
}

class SpiceIndicator extends StatelessWidget {
  const SpiceIndicator(this.level, {super.key});
  final int level;
  @override
  Widget build(BuildContext context) {
    final l = level < 1 ? 1 : (level > 5 ? 5 : level);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(
        5,
        (i) => Icon(Icons.local_fire_department, size: 14, color: i < l ? Colors.deepOrange : Colors.grey.withAlpha(90)),
      ),
    );
  }
}

String minutesLabel(int m) {
  if (m < 60) return '$m min';
  final h = m ~/ 60;
  final r = m % 60;
  return r == 0 ? '$h hr' : '$h hr $r min';
}

/// The standard recipe row used everywhere.
class RecipeTile extends StatelessWidget {
  const RecipeTile({super.key, required this.recipe, this.subtitle, this.trailing, this.onTap});
  final RecipeSummary recipe;
  final Widget? subtitle;
  final Widget? trailing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final theme = Theme.of(context);
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap ?? () => openRecipe(context, recipe),
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              RecipeAvatar(recipe: recipe),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(recipe.name, style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600)),
                    const SizedBox(height: 2),
                    Text(
                      '${recipe.cuisine} · ${recipe.category}',
                      style: theme.textTheme.bodySmall,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 4),
                    Wrap(
                      spacing: 10,
                      runSpacing: 2,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        _Meta(Icons.schedule, minutesLabel(recipe.totalMinutes)),
                        _Meta(Icons.bolt, '${recipe.calories} kcal'),
                        SpiceIndicator(recipe.spiceLevel),
                      ],
                    ),
                    if (subtitle != null) ...[const SizedBox(height: 4), subtitle!],
                  ],
                ),
              ),
              trailing ??
                  IconButton(
                    tooltip: 'Save',
                    icon: Icon(state.isFavourite(recipe.id) ? Icons.favorite : Icons.favorite_border,
                        color: state.isFavourite(recipe.id) ? Colors.red : null),
                    onPressed: () => state.toggleFavourite(recipe),
                  ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Meta extends StatelessWidget {
  const _Meta(this.icon, this.text);
  final IconData icon;
  final String text;
  @override
  Widget build(BuildContext context) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [Icon(icon, size: 14), const SizedBox(width: 3), Text(text, style: Theme.of(context).textTheme.bodySmall)],
      );
}

/// Big, thumb-friendly −/+ counter.
class CounterRow extends StatelessWidget {
  const CounterRow({
    super.key,
    required this.label,
    required this.value,
    required this.onChanged,
    this.icon,
    this.min = 0,
    this.max = 20,
    this.hint,
  });
  final String label;
  final String? hint;
  final int value;
  final int min;
  final int max;
  final IconData? icon;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          if (icon != null) ...[Icon(icon, size: 28, color: theme.colorScheme.primary), const SizedBox(width: 12)],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: theme.textTheme.titleMedium),
                if (hint != null) Text(hint!, style: theme.textTheme.bodySmall),
              ],
            ),
          ),
          IconButton.filledTonal(
            iconSize: 26,
            onPressed: value > min ? () => onChanged(value - 1) : null,
            icon: const Icon(Icons.remove),
          ),
          SizedBox(
            width: 44,
            child: Text('$value', textAlign: TextAlign.center, style: theme.textTheme.headlineSmall),
          ),
          IconButton.filledTonal(
            iconSize: 26,
            onPressed: value < max ? () => onChanged(value + 1) : null,
            icon: const Icon(Icons.add),
          ),
        ],
      ),
    );
  }
}

/// kcal + macro bars.
class NutritionPanel extends StatelessWidget {
  const NutritionPanel({super.key, required this.n, this.title});
  final Nutrition n;
  final String? title;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    // rough daily reference values for an adult
    Widget bar(String label, double v, double ref, Color c, String unit) {
      final frac = ref <= 0 ? 0.0 : (v / ref).clamp(0.0, 1.0).toDouble();
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(
          children: [
            SizedBox(width: 64, child: Text(label, style: theme.textTheme.bodyMedium)),
            Expanded(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(6),
                child: LinearProgressIndicator(value: frac, minHeight: 9, color: c, backgroundColor: c.withAlpha(40)),
              ),
            ),
            SizedBox(width: 64, child: Text('${v.toStringAsFixed(v >= 100 ? 0 : 1)} $unit', textAlign: TextAlign.right)),
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (title != null) Text(title!, style: theme.textTheme.labelLarge),
        Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(n.kcal.round().toString(), style: theme.textTheme.displaySmall?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(width: 6),
            Padding(padding: const EdgeInsets.only(bottom: 8), child: Text('kcal', style: theme.textTheme.titleMedium)),
          ],
        ),
        const SizedBox(height: 6),
        bar('Protein', n.protein, 55, Colors.teal, 'g'),
        bar('Carbs', n.carbs, 300, Colors.amber.shade700, 'g'),
        bar('Fat', n.fat, 65, Colors.deepOrange, 'g'),
        bar('Fibre', n.fiber, 30, Colors.green, 'g'),
      ],
    );
  }
}

/// Per adult / per kid / whole family switcher.
class FamilyNutrition extends StatefulWidget {
  const FamilyNutrition({super.key, required this.perAdult, required this.perKid, required this.total, required this.adults, required this.kids});
  final Nutrition perAdult;
  final Nutrition perKid;
  final Nutrition total;
  final int adults;
  final int kids;
  @override
  State<FamilyNutrition> createState() => _FamilyNutritionState();
}

class _FamilyNutritionState extends State<FamilyNutrition> {
  String view = 'adult';
  @override
  Widget build(BuildContext context) {
    final n = view == 'adult' ? widget.perAdult : view == 'kid' ? widget.perKid : widget.total;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SegmentedButton<String>(
          showSelectedIcon: false,
          segments: [
            if (widget.adults > 0) const ButtonSegment(value: 'adult', label: Text('Per adult'), icon: Icon(Icons.person)),
            if (widget.kids > 0) const ButtonSegment(value: 'kid', label: Text('Per kid'), icon: Icon(Icons.child_care)),
            const ButtonSegment(value: 'total', label: Text('Family'), icon: Icon(Icons.groups)),
          ],
          selected: {widget.adults == 0 && view == 'adult' ? 'total' : view},
          onSelectionChanged: (s) => setState(() => view = s.first),
        ),
        const SizedBox(height: 12),
        NutritionPanel(n: n),
        const SizedBox(height: 4),
        Text('Estimated values. A child portion is counted as about 60% of an adult portion.',
            style: Theme.of(context).textTheme.bodySmall),
      ],
    );
  }
}

class DietBadges extends StatelessWidget {
  const DietBadges({super.key, required this.diet});
  final Map<String, bool> diet;
  @override
  Widget build(BuildContext context) {
    const labels = {
      'jain': 'Jain',
      'vegan': 'Vegan',
      'no_onion_garlic': 'No onion/garlic',
      'gluten_free': 'Gluten-free',
      'nut_free': 'Nut-free',
      'vrat_friendly': 'Vrat',
    };
    final chips = labels.entries.where((e) => diet[e.key] == true).toList();
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      children: chips
          .map((e) => Chip(
                visualDensity: VisualDensity.compact,
                avatar: const Icon(Icons.check_circle, size: 16, color: Colors.green),
                label: Text(e.value),
              ))
          .toList(),
    );
  }
}

class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.emoji, required this.title, this.message, this.action});
  final String emoji;
  final String title;
  final String? message;
  final Widget? action;
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(emoji, style: const TextStyle(fontSize: 56)),
            const SizedBox(height: 12),
            Text(title, style: Theme.of(context).textTheme.titleLarge, textAlign: TextAlign.center),
            if (message != null) ...[
              const SizedBox(height: 8),
              Text(message!, textAlign: TextAlign.center, style: Theme.of(context).textTheme.bodyMedium),
            ],
            if (action != null) ...[const SizedBox(height: 16), action!],
          ],
        ),
      ),
    );
  }
}

class ErrorView extends StatelessWidget {
  const ErrorView({super.key, required this.error, required this.onRetry});
  final Object error;
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) => EmptyState(
        emoji: '😕',
        title: 'Something went wrong',
        message: error.toString(),
        action: FilledButton.icon(onPressed: onRetry, icon: const Icon(Icons.refresh), label: const Text('Try again')),
      );
}

void showSnack(BuildContext context, String text, {String? actionLabel, VoidCallback? onAction}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(
      content: Text(text),
      behavior: SnackBarBehavior.floating,
      action: actionLabel == null ? null : SnackBarAction(label: actionLabel, onPressed: onAction ?? () {}),
    ));
}

String familyLabel(int adults, int kids) {
  final parts = <String>[];
  if (adults > 0) parts.add('$adults adult${adults == 1 ? '' : 's'}');
  if (kids > 0) parts.add('$kids kid${kids == 1 ? '' : 's'}');
  return parts.join(' + ');
}

const Map<String, String> kMealEmoji = {'breakfast': '🌅', 'lunch': '🍛', 'snack': '☕', 'dinner': '🌙'};
const Map<String, String> kMealLabel = {'breakfast': 'Breakfast', 'lunch': 'Lunch', 'snack': 'Snack', 'dinner': 'Dinner'};

String mealForNow() {
  final h = DateTime.now().hour;
  if (h < 11) return 'breakfast';
  if (h < 16) return 'lunch';
  if (h < 19) return 'snack';
  return 'dinner';
}
