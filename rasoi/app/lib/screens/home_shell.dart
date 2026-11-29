import 'package:flutter/material.dart';

import '../state.dart';
import 'cook.dart';
import 'explore.dart';
import 'planner.dart';
import 'saved.dart';
import 'shopping.dart';

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int index = 0;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final open = state.shoppingOpen;
    return Scaffold(
      body: IndexedStack(
        index: index,
        children: const [CookScreen(), ExploreScreen(), PlannerScreen(), ShoppingScreen(), SavedScreen()],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (i) => setState(() => index = i),
        destinations: [
          const NavigationDestination(icon: Icon(Icons.soup_kitchen_outlined), selectedIcon: Icon(Icons.soup_kitchen), label: 'Cook'),
          const NavigationDestination(icon: Icon(Icons.explore_outlined), selectedIcon: Icon(Icons.explore), label: 'Explore'),
          const NavigationDestination(icon: Icon(Icons.calendar_month_outlined), selectedIcon: Icon(Icons.calendar_month), label: 'Planner'),
          NavigationDestination(
            icon: Badge(isLabelVisible: open > 0, label: Text('$open'), child: const Icon(Icons.shopping_cart_outlined)),
            selectedIcon: Badge(isLabelVisible: open > 0, label: Text('$open'), child: const Icon(Icons.shopping_cart)),
            label: 'List',
          ),
          const NavigationDestination(icon: Icon(Icons.favorite_border), selectedIcon: Icon(Icons.favorite), label: 'Saved'),
        ],
      ),
    );
  }
}
