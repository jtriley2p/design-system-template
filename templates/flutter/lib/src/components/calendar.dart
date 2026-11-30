import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../icons.g.dart';
import '../tokens.g.dart';
import 'base.dart';
import 'button.dart';
import 'time.dart';

/// something on the calendar
class UiCalEvent {
  const UiCalEvent({required this.start, required this.end, required this.title});

  final DateTime start;
  final DateTime end;
  final String title;
}

// the calendars are as wide as they're given. `today` is the day to mark, default now; `locale` formats the
// names & times, default the app's

bool _same(DateTime a, DateTime? b) => b != null && a.year == b.year && a.month == b.month && a.day == b.day;
List<UiCalEvent> _on(List<UiCalEvent> events, DateTime day) => events.where((e) => _same(e.start, day)).toList()..sort((a, b) => a.start.compareTo(b.start));
TextStyle _small(UiTokens ui) => TextStyle(color: ui.colorTextMuted, fontSize: ui.fontSizeXs);

// a day to press: its number, circled if it's today, over `below`. `plain` is the small, borderless kind
class _Day extends StatelessWidget {
  const _Day(
    this.day, {
    required this.picked,
    required this.today,
    required this.onPressed,
    this.out = false,
    this.plain = false,
    this.above,
    this.below = const [],
  });

  final DateTime day;
  final bool picked;
  final bool today;
  final bool out;
  final bool plain;
  final VoidCallback? onPressed;
  final Widget? above;
  final List<Widget> below;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    final number = Container(
      width: 24,
      height: 24,
      alignment: Alignment.center,
      decoration: today ? BoxDecoration(color: ui.colorAccentDefault, shape: BoxShape.circle) : null,
      child: Text(
        '${day.day}',
        style: TextStyle(fontSize: ui.fontSizeSm, color: today ? ui.colorTextOnAccent : null),
      ),
    );
    return UiPressable(
      onPressed: out ? null : onPressed,
      selected: picked,
      radius: plain ? ui.radiusMd : 0,
      ringOffset: -2,
      builder: (context, states) => Opacity(
        opacity: out ? 0.4 : 1,
        child: UiBox(
          constraints: BoxConstraints(minHeight: plain ? 40 : 72),
          padding: EdgeInsets.all(ui.space1),
          decoration: BoxDecoration(
            color: picked ? ui.colorAccentSubtle : ui.colorBgMuted.withValues(alpha: states.contains(WidgetState.hovered) ? 1 : 0),
            border: plain ? null : Border(top: ui.borderDefault),
            borderRadius: plain ? BorderRadius.circular(ui.radiusMd) : null,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: plain ? CrossAxisAlignment.center : CrossAxisAlignment.stretch,
            spacing: 2,
            children: [
              ?above,
              plain ? number : Align(alignment: Alignment.centerLeft, child: number),
              ...below,
            ],
          ),
        ),
      ),
    );
  }
}

/// a month of days, weeks starting sunday
class UiCalendar extends StatelessWidget {
  const UiCalendar({
    super.key,
    required this.month,
    this.value,
    this.onChanged,
    this.onMonth,
    this.compact = false,
    this.events = const [],
    this.today,
    this.locale,
    this.prevLabel = 'Previous month',
    this.nextLabel = 'Next month',
  });

  /// any date in the month to show
  final DateTime month;
  final DateTime? value;
  final ValueChanged<DateTime>? onChanged;

  /// the arrows ask for the month before or after
  final ValueChanged<DateTime>? onMonth;

  /// a small grid: dots instead of event titles
  final bool compact;
  final List<UiCalEvent> events;
  final DateTime? today;
  final String? locale;
  final String prevLabel;
  final String nextLabel;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), y = month.year, m = month.month, today = this.today ?? DateTime.now();
    final lead = DateTime(y, m, 1).weekday % 7, cells = ((lead + DateTime(y, m + 1, 0).day) / 7).ceil() * 7;
    final days = [for (var i = 0; i < cells; i++) DateTime(y, m, i + 1 - lead)];
    final stripe = ui.componentCalendarEventAccentWidth;
    Widget day(DateTime d) {
      final out = d.month != m, picked = _same(d, value), list = out ? const <UiCalEvent>[] : _on(events, d);
      return _Day(
        d,
        picked: picked,
        today: _same(d, today),
        out: out,
        plain: compact,
        onPressed: () => onChanged?.call(d),
        below: [
          if (compact && list.isNotEmpty)
            Container(
              width: 4,
              height: 4,
              decoration: BoxDecoration(color: ui.colorAccentDefault, shape: BoxShape.circle),
            ),
          if (!compact)
            for (final e in list.take(2))
              Container(
                padding: EdgeInsets.symmetric(horizontal: ui.space1),
                decoration: BoxDecoration(
                  color: picked ? ui.colorBgSurface : ui.colorAccentSubtle,
                  border: stripe > 0
                      ? Border(
                          left: BorderSide(color: ui.colorAccentDefault, width: stripe),
                        )
                      : null,
                  borderRadius: BorderRadius.circular(ui.radiusSm),
                ),
                child: Text(
                  e.title,
                  maxLines: 1,
                  softWrap: false,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: ui.fontSizeXs),
                ),
              ),
        ],
      );
    }

    return Container(
      padding: EdgeInsets.all(ui.space3),
      decoration: uiSurface(ui),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: EdgeInsets.only(left: ui.space1, bottom: ui.space2),
            child: Row(
              children: [
                Expanded(child: Text(uiFormatDate('yMMMM', month, locale), style: ui.textLabel)),
                UiIconButton(icon: UiIcons.left, label: prevLabel, onPressed: () => onMonth?.call(DateTime(y, m - 1, 1))),
                UiIconButton(icon: UiIcons.right, label: nextLabel, onPressed: () => onMonth?.call(DateTime(y, m + 1, 1))),
              ],
            ),
          ),
          Row(
            children: [
              for (final d in days.take(7))
                Expanded(
                  child: Padding(
                    padding: EdgeInsets.all(ui.space1),
                    child: Text(uiFormatDate(compact ? 'EEEEE' : 'E', d, locale), textAlign: TextAlign.center, softWrap: false, style: _small(ui)),
                  ),
                ),
            ],
          ),
          for (var i = 0; i < cells; i += 7)
            IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [for (final d in days.skip(i).take(7)) Expanded(child: day(d))],
              ),
            ),
        ],
      ),
    );
  }
}

/// `days` as columns against the hours `from` to `to`, events placed by their start & end: cut off at either edge, & left out when wholly outside
class UiTimeGrid extends StatelessWidget {
  const UiTimeGrid({super.key, required this.days, this.from = 8, this.to = 18, this.events = const [], this.today, this.locale});

  final List<DateTime> days;
  final int from;
  final int to;
  final List<UiCalEvent> events;
  final DateTime? today;
  final String? locale;

  static const _hour = 36.0;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), today = this.today ?? DateTime.now(), hours = to > from ? to - from : 0;
    Widget? block(UiCalEvent e) {
      final start = e.start.hour + e.start.minute / 60 - from, end = start + e.end.difference(e.start).inMinutes / 60;
      if (end <= 0 || start >= hours) return null;
      final top = _hour * start.clamp(0, hours), height = _hour * end.clamp(0, hours) - top - 2;
      return Positioned(
        top: top + 1,
        left: 2,
        right: 2,
        height: height < 0 ? 0 : height,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(ui.radiusSm),
          child: Container(
            padding: EdgeInsets.fromLTRB(ui.space1, 2, ui.space1, 2),
            decoration: BoxDecoration(
              color: ui.colorAccentSubtle,
              border: Border(
                left: BorderSide(color: ui.colorAccentDefault, width: math.max(0.0, ui.componentCalendarBlockAccentWidth)),
              ),
            ),
            // a short block cuts its text off rather than overflow
            child: SingleChildScrollView(
              physics: const NeverScrollableScrollPhysics(),
              child: DefaultTextStyle.merge(
                maxLines: 1,
                softWrap: false,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: ui.fontSizeXs),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(e.title, style: TextStyle(fontWeight: ui.fontWeightBold)),
                    Text(uiFormatDate('jm', e.start, locale), style: TextStyle(color: ui.colorTextMuted)),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    }

    return Container(
      padding: EdgeInsets.all(ui.space3),
      decoration: uiSurface(ui),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const SizedBox(width: 48),
              for (final d in days)
                Expanded(
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(ui.space1, ui.space1, ui.space1, ui.space3),
                    child: Text(
                      '${uiFormatDate('E', d, locale)} ${d.day}',
                      textAlign: TextAlign.center,
                      softWrap: false,
                      style: _same(d, today) ? _small(ui).copyWith(color: ui.colorAccentDefault, fontWeight: ui.fontWeightBold) : _small(ui),
                    ),
                  ),
                ),
            ],
          ),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: 48,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // each label sits on its hour's line
                    for (var h = from; h < to; h++)
                      SizedBox(
                        height: _hour,
                        child: Align(
                          alignment: Alignment.topLeft,
                          child: FractionalTranslation(
                            translation: const Offset(0, -0.5),
                            child: Text(uiFormatDate('j', DateTime(2000, 1, 1, h), locale), softWrap: false, style: _small(ui).copyWith(height: 1)),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              for (final d in days)
                Expanded(
                  child: Container(
                    height: _hour * hours,
                    decoration: BoxDecoration(border: Border(left: ui.borderDefault)),
                    child: CustomPaint(
                      painter: _HourLines(ui.colorBorderDefault, _hour),
                      child: Stack(children: [for (final e in _on(events, d)) ?block(e)]),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _HourLines extends CustomPainter {
  const _HourLines(this.color, this.every);

  final Color color;
  final double every;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = color;
    for (var y = 0.0; y < size.height; y += every) {
      canvas.drawRect(Rect.fromLTWH(0, y, size.width, 1), paint);
    }
  }

  @override
  bool shouldRepaint(_HourLines old) => color != old.color || every != old.every;
}

/// a strip of `days` to pick from, then the picked day's events as a list
class UiAgenda extends StatelessWidget {
  const UiAgenda({
    super.key,
    required this.days,
    this.value,
    this.onChanged,
    this.empty = 'Nothing scheduled',
    this.events = const [],
    this.today,
    this.locale,
  });

  final List<DateTime> days;
  final DateTime? value;
  final ValueChanged<DateTime>? onChanged;
  final String empty;
  final List<UiCalEvent> events;
  final DateTime? today;
  final String? locale;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), today = this.today ?? DateTime.now(), value = this.value;
    final list = value == null ? const <UiCalEvent>[] : _on(events, value);
    final row = EdgeInsets.symmetric(vertical: ui.space2, horizontal: ui.space1);
    final quiet = TextStyle(color: ui.colorTextMuted, fontSize: ui.fontSizeSm);
    return Container(
      padding: EdgeInsets.all(ui.space3),
      decoration: uiSurface(ui),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: EdgeInsets.only(bottom: ui.space2),
            decoration: BoxDecoration(border: Border(bottom: ui.borderDefault)),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (final d in days)
                  Expanded(
                    child: _Day(
                      d,
                      picked: _same(d, value),
                      today: _same(d, today),
                      plain: true,
                      onPressed: () => onChanged?.call(d),
                      above: Padding(
                        padding: EdgeInsets.all(ui.space1),
                        child: Text(uiFormatDate('EEEEE', d, locale), softWrap: false, style: _small(ui)),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          SizedBox(height: ui.space2),
          for (final (i, e) in list.indexed)
            Padding(
              padding: row.copyWith(top: ui.space2 + (i == 0 ? 0 : ui.space1)),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: ui.space3,
                children: [
                  SizedBox(width: 72, child: Text(uiFormatDate('jm', e.start, locale), style: quiet)),
                  Expanded(
                    child: Text(e.title, style: TextStyle(fontSize: ui.fontSizeSm)),
                  ),
                ],
              ),
            ),
          if (list.isEmpty)
            Padding(
              padding: row,
              child: Text(empty, style: quiet),
            ),
        ],
      ),
    );
  }
}
