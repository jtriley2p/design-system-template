// `UiTimeGrid` cuts an event to the hours shown & doesn't draw one outside them.
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ui/ui.dart';

void main() {
  testWidgets('events stay inside the grid', (tester) async {
    final day = DateTime(2026, 1, 5);
    UiCalEvent at(int from, int to, String title) => UiCalEvent(start: DateTime(2026, 1, 5, from), end: DateTime(2026, 1, 5, to), title: title);
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: Align(
          alignment: Alignment.topLeft,
          child: SizedBox(
            width: 320,
            child: UiTimeGrid(
              days: [day],
              today: day,
              events: [at(6, 7, 'before'), at(7, 9, 'early'), at(12, 13, 'noon'), at(17, 19, 'late'), at(19, 20, 'after')],
            ),
          ),
        ),
      ),
    );
    final grid = tester.getRect(find.descendant(of: find.byType(UiTimeGrid), matching: find.byType(Stack)));
    Rect block(String title) => tester.getRect(find.ancestor(of: find.text(title), matching: find.byType(ClipRRect)));

    expect(find.text('before'), findsNothing);
    expect(find.text('after'), findsNothing);
    // 8 to 18, an hour 36 high, a block inset by 1
    expect((block('early').top, block('early').bottom), (grid.top + 1, grid.top + 35));
    expect((block('noon').top, block('noon').bottom), (grid.top + 145, grid.top + 179));
    expect((block('late').top, block('late').bottom), (grid.bottom - 35, grid.bottom - 1));
  });
}
