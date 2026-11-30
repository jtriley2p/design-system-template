import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../tokens.g.dart';
import 'base.dart';

/// a tab or an accordion row: its `label` & what it shows
class UiListItem {
  const UiListItem(this.label, this.content);

  final String label;
  final Widget content;
}

// what a tab or an accordion row shows: quieter, smaller text
Widget _panel(UiTokens ui, Widget child) => Padding(
  padding: EdgeInsets.symmetric(vertical: ui.space3, horizontal: ui.space1),
  child: DefaultTextStyle.merge(
    style: TextStyle(color: ui.colorTextMuted, fontSize: ui.fontSizeSm),
    child: child,
  ),
);

/// one panel at a time, picked from a row of tabs. controlled w `value` (an index), else it keeps its own
class UiTabs extends StatefulWidget {
  const UiTabs({super.key, required this.items, this.value, this.onChanged});

  final List<UiListItem> items;
  final int? value;
  final ValueChanged<int>? onChanged;

  @override
  State<UiTabs> createState() => _UiTabsState();
}

class _UiTabsState extends State<UiTabs> {
  int _own = 0;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), at = widget.value ?? _own;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Stack(
          children: [
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              height: ui.borderDefault.width,
              child: ColoredBox(color: ui.borderDefault.color),
            ),
            // more tabs than fit scroll sideways
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                spacing: ui.space1,
                children: [
                  for (final (i, item) in widget.items.indexed)
                    UiPressable(
                      selected: i == at,
                      ringOffset: -2,
                      onPressed: () {
                        setState(() => _own = i);
                        widget.onChanged?.call(i);
                      },
                      builder: (context, states) => UiBox(
                        padding: EdgeInsets.symmetric(vertical: ui.space2, horizontal: ui.space3),
                        decoration: BoxDecoration(
                          border: Border(
                            bottom: BorderSide(
                              width: math.max(0.0, ui.componentTabIndicatorWidth),
                              color: ui.colorAccentDefault.withValues(alpha: i == at ? 1 : 0),
                            ),
                          ),
                        ),
                        child: Text(item.label, style: ui.textLabel.copyWith(color: i == at ? ui.colorTextDefault : ui.colorTextMuted)),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
        if (at >= 0 && at < widget.items.length) _panel(ui, widget.items[at].content),
      ],
    );
  }
}

/// `summary` toggles what's inside. it keeps its own state from `initiallyOpen`, unless `open` controls it
class UiDisclosure extends StatefulWidget {
  const UiDisclosure({super.key, required this.summary, this.initiallyOpen = false, this.open, this.onChanged, this.padding, required this.child});

  final Widget summary;
  final bool initiallyOpen;
  final bool? open;
  final ValueChanged<bool>? onChanged;

  /// around the summary
  final EdgeInsetsGeometry? padding;
  final Widget child;

  @override
  State<UiDisclosure> createState() => _UiDisclosureState();
}

class _UiDisclosureState extends State<UiDisclosure> {
  late bool _own = widget.initiallyOpen;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), open = widget.open ?? _own;
    // inside a list, what it shows sits a step below its summary
    final nested = context.findAncestorWidgetOfExactType<UiList>() != null;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: nested ? ui.space1 : 0,
      children: [
        UiPressable(
          ringOffset: -2,
          onPressed: () {
            setState(() => _own = !open);
            widget.onChanged?.call(!open);
          },
          builder: (context, states) => Padding(
            padding: widget.padding ?? EdgeInsets.zero,
            child: Row(
              children: [
                Padding(
                  padding: EdgeInsets.only(left: 2, right: ui.space2 + 2),
                  child: UiChevron(open: open),
                ),
                Expanded(child: widget.summary),
              ],
            ),
          ),
        ),
        if (open) widget.child,
      ],
    );
  }
}

/// stacked disclosures, one open at a time; `open` is the index that starts open
class UiAccordion extends StatefulWidget {
  const UiAccordion({super.key, required this.items, this.open = 0});

  final List<UiListItem> items;
  final int open;

  @override
  State<UiAccordion> createState() => _UiAccordionState();
}

class _UiAccordionState extends State<UiAccordion> {
  late int _open = widget.open;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (i, item) in widget.items.indexed)
          DecoratedBox(
            decoration: BoxDecoration(border: Border(bottom: ui.borderDefault)),
            child: UiDisclosure(
              open: i == _open,
              onChanged: (open) => setState(() => _open = open ? i : -1),
              padding: EdgeInsets.symmetric(vertical: ui.space2, horizontal: ui.space1),
              summary: Text(item.label, style: ui.textLabel),
              child: _panel(ui, item.content),
            ),
          ),
      ],
    );
  }
}

/// a bulleted list, or a numbered one w `ordered`
class UiList extends StatelessWidget {
  const UiList({super.key, this.ordered = false, required this.children});

  final bool ordered;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ui.space1,
      children: [
        for (final (i, child) in children.indexed)
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: ui.space6,
                child: Padding(
                  padding: EdgeInsets.only(right: ui.space2),
                  child: Text(
                    ordered ? '${i + 1}.' : '•',
                    textAlign: TextAlign.end,
                    style: TextStyle(color: ui.colorTextMuted),
                  ),
                ),
              ),
              Expanded(child: child),
            ],
          ),
      ],
    );
  }
}
