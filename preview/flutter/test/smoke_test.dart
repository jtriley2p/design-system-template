// the whole preview lays out & paints w/o an error: wide & narrow, in every context of every modifier.
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ui/ui.dart';
import 'package:ui_preview/main.dart';

Future<void> show(WidgetTester tester, {double width = 1440, Map<String, String> contexts = const {}}) async {
  tester.view.physicalSize = Size(width, 900);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(Preview(contexts: contexts));
  await tester.pump(const Duration(seconds: 1));
}

void main() {
  final cases = [
    <String, String>{},
    for (final MapEntry(key: modifier, value: contexts) in UiTokens.modifiers.entries)
      for (final c in contexts) {modifier: c},
  ];
  for (final width in [1440.0, 480.0]) {
    for (final contexts in cases) {
      testWidgets('renders at $width w $contexts', (tester) async {
        await show(tester, width: width, contexts: contexts);
        expect(tester.takeException(), isNull);
        expect(find.text('Save changes'), findsWidgets);
      });
    }
  }

  testWidgets('the controls respond', (tester) async {
    await show(tester);
    Future<void> tap(Finder target) async {
      await tester.ensureVisible(target);
      await tester.pump();
      await tester.tap(target);
      await tester.pump(const Duration(seconds: 1));
    }

    expect(find.text('Every edit, newest first.'), findsNothing);
    await tap(find.text('Activity').first);
    expect(find.text('Every edit, newest first.'), findsOneWidget);

    await tap(find.text('Design'));
    await tap(find.text('Engineering'));
    expect(find.text('Design'), findsNothing);

    final message = find.ancestor(of: find.text('Message'), matching: find.byType(UiInput));
    await tester.ensureVisible(message);
    await tester.enterText(find.descendant(of: message, matching: find.byType(EditableText)), 'On my way');
    await tap(find.bySemanticsLabel('Send'));
    expect(find.text('On my way'), findsOneWidget);

    for (final modifier in UiTokens.modifiers.entries) {
      for (final c in modifier.value) {
        await tap(find.text(c).first);
      }
    }
    expect(tester.takeException(), isNull);
  });
}
