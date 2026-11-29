import 'package:flutter/widgets.dart';
import 'package:intl/intl.dart';

import '../icons.g.dart';
import '../tokens.g.dart';
import 'base.dart';
import 'field.dart';
import 'layout.dart';

// times are minutes since midnight: 570 is 9:30 AM

/// a date in an intl skeleton (`jm`, `yMMMM`, `E`), in the `locale`'s own format. a locale whose date symbols
/// aren't loaded falls back to the default one
String uiFormatDate(String skeleton, DateTime date, [String? locale]) {
  try {
    return DateFormat(skeleton, locale).format(date);
  } catch (_) {
    try {
      return DateFormat(skeleton).format(date);
    } catch (_) {
      return '$date';
    }
  }
}

/// 570 → "9:30 AM", in the `locale`'s own format
String uiFormatTime(int minutes, [String? locale]) => uiFormatDate('jm', DateTime(2000, 1, 1, 0, minutes), locale);

/// a field showing the picked time over a list of every `step` minutes, `from` up to `to`
class UiTimeMenu extends StatelessWidget {
  const UiTimeMenu({
    super.key,
    required this.label,
    this.value,
    this.onChanged,
    this.from = 480,
    this.to = 1080,
    this.step = 30,
    this.locale,
    this.width = 192,
  });

  final String label;
  final int? value;
  final ValueChanged<int>? onChanged;
  final int from;
  final int to;
  final int step;
  final String? locale;
  final double width;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), by = step > 0 ? step : 30, value = this.value;
    return SizedBox(
      width: width,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: ui.space1,
        children: [
          UiField(
            label: label,
            child: UiInputBox(icon: UiIcons.clock, child: Text(value == null ? '' : uiFormatTime(value, locale))),
          ),
          UiMenu(
            label: label,
            children: [for (var s = from; s < to; s += by) UiOption(label: uiFormatTime(s, locale), selected: s == value, onPressed: () => onChanged?.call(s))],
          ),
        ],
      ),
    );
  }
}

/// a grid of times to pick one from, as wide as it's given
class UiTimeSlots extends StatelessWidget {
  const UiTimeSlots({super.key, required this.slots, this.value, this.onChanged, this.locale});

  final List<int> slots;
  final int? value;
  final ValueChanged<int>? onChanged;
  final String? locale;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return UiGrid(
      gap: ui.space2,
      children: [
        for (final s in slots)
          UiPressable(
            selected: s == value,
            radius: ui.radiusMd,
            onPressed: () => onChanged?.call(s),
            builder: (context, states) => UiBox(
              padding: EdgeInsets.all(ui.space2),
              decoration: BoxDecoration(
                color: s == value ? ui.colorAccentSubtle : ui.colorBgMuted.withValues(alpha: states.contains(WidgetState.hovered) ? 1 : 0),
                border: Border.fromBorderSide(s == value ? ui.borderDefault.copyWith(color: ui.colorAccentDefault) : ui.borderDefault),
                borderRadius: BorderRadius.circular(ui.radiusMd),
              ),
              child: Text(
                uiFormatTime(s, locale),
                textAlign: TextAlign.center,
                style: TextStyle(fontWeight: s == value ? ui.fontWeightMedium : null, fontFeatures: const [FontFeature.tabularFigures()]),
              ),
            ),
          ),
      ],
    );
  }
}

// a window of 5 around the pick; tap a neighbour to roll to it. short lists show whole
class _Wheel<T> extends StatelessWidget {
  const _Wheel({required this.label, required this.items, required this.value, required this.onPick, this.show});

  final String label;
  final List<T> items;
  final T value;
  final ValueChanged<T> onPick;
  final String Function(T item)? show;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), n = items.length, found = items.indexOf(value), at = found < 0 ? 0 : found;
    final offsets = n < 5 ? [for (var i = 0; i < n; i++) i - at] : const [-2, -1, 0, 1, 2];
    return Semantics(
      container: true,
      label: label,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: 2,
        children: [
          for (final o in offsets)
            Opacity(
              opacity: n >= 5 && o.abs() == 2 ? 0.4 : 1,
              child: UiPressable(
                selected: o == 0,
                radius: ui.radiusSm,
                onPressed: () => onPick(items[(at + o + n) % n]),
                builder: (context, states) => UiBox(
                  constraints: const BoxConstraints(minWidth: 56),
                  padding: EdgeInsets.all(ui.space2),
                  decoration: BoxDecoration(
                    color: ui.colorAccentSubtle.withValues(alpha: o == 0 ? 1 : 0),
                    borderRadius: BorderRadius.circular(ui.radiusSm),
                  ),
                  child: Text(
                    show?.call(items[(at + o + n) % n]) ?? '${items[(at + o + n) % n]}',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: o == 0 ? ui.colorTextDefault : ui.colorTextMuted,
                      fontSize: ui.fontSizeLg,
                      fontWeight: o == 0 ? ui.fontWeightMedium : null,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// hour, minute & AM/PM wheels (12-hour). minutes roll in `step`s
class UiTimeWheel extends StatelessWidget {
  const UiTimeWheel({super.key, this.value = 0, this.onChanged, this.step = 5});

  final int value;
  final ValueChanged<int>? onChanged;
  final int step;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), by = step > 0 && step <= 60 ? step : 5;
    final pm = value >= 720, h = (value ~/ 60) % 12 == 0 ? 12 : (value ~/ 60) % 12, m = value % 60 - (value % 60) % by;
    void set(int h, int m, bool pm) => onChanged?.call((h % 12 + (pm ? 12 : 0)) * 60 + m);
    return Container(
      padding: EdgeInsets.all(ui.space3),
      decoration: uiSurface(ui),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: ui.space2,
        children: [
          _Wheel(label: 'hour', items: const [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], value: h, onPick: (v) => set(v, m, pm)),
          Text(':', style: TextStyle(fontWeight: ui.fontWeightBold)),
          _Wheel(label: 'minute', items: [for (var i = 0; i < 60; i += by) i], value: m, onPick: (v) => set(h, v, pm), show: (v) => '$v'.padLeft(2, '0')),
          _Wheel(label: 'period', items: const ['AM', 'PM'], value: pm ? 'PM' : 'AM', onPick: (v) => set(h, m, v == 'PM')),
        ],
      ),
    );
  }
}
