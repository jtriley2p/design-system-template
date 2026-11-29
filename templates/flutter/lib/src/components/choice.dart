import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../tokens.g.dart';
import 'base.dart';
import 'field.dart';

enum _Mark { check, radio, toggle }

// the box, its label beside it, & the press that flips it
class _Choice extends StatelessWidget {
  const _Choice(this.mark, {required this.on, required this.label, required this.onPressed});

  final _Mark mark;
  final bool on;
  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), toggle = mark == _Mark.toggle;
    final radius = mark == _Mark.check ? ui.radiusSm : ui.radiusFull;
    final edge = on ? ui.colorAccentDefault : (UiField.invalidOf(context) ? ui.colorStatusDanger : ui.borderStrong.color);
    final fill = on ? ui.colorAccentDefault : (toggle ? ui.colorBorderStrong : ui.colorBgSurface);
    final move = ui.motionTransitionDefault;
    return UiPressable(
      onPressed: onPressed,
      button: false,
      checked: toggle ? null : on,
      toggled: toggle ? on : null,
      radius: ui.radiusSm,
      builder: (context, states) => Opacity(
        opacity: onPressed == null ? uiDisabledOpacity : 1,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          spacing: ui.space2,
          children: [
            UiBox(
              width: toggle ? 36 : 18,
              height: toggle ? 20 : 18,
              padding: toggle ? const EdgeInsets.symmetric(horizontal: 2) : null,
              decoration: BoxDecoration(
                color: fill,
                border: Border.fromBorderSide(ui.borderStrong.copyWith(color: edge)),
                borderRadius: BorderRadius.circular(radius),
              ),
              child: switch (mark) {
                _Mark.toggle => AnimatedAlign(
                  alignment: on ? Alignment.centerRight : Alignment.centerLeft,
                  duration: move.duration,
                  curve: move.curve,
                  child: _dot(14, ui.colorTextOnAccent),
                ),
                _Mark.radio => Center(child: on ? _dot(8, ui.colorTextOnAccent) : null),
                _Mark.check => Center(
                  child: on ? CustomPaint(size: const Size.square(10), painter: _Tick(ui.colorTextOnAccent)) : null,
                ),
              },
            ),
            Flexible(child: Text(label)),
          ],
        ),
      ),
    );
  }
}

Widget _dot(double size, Color color) => Container(
  width: size,
  height: size,
  decoration: BoxDecoration(color: color, shape: BoxShape.circle),
);

class _Tick extends CustomPainter {
  const _Tick(this.color);

  final Color color;
  static const _shape = [(0.14, 0.44), (0.0, 0.65), (0.44, 1.0), (1.0, 0.16), (0.82, 0.0), (0.40, 0.62)];

  @override
  void paint(Canvas canvas, Size size) =>
      canvas.drawPath(Path()..addPolygon([for (final (x, y) in _shape) Offset(x * size.width, y * size.height)], true), Paint()..color = color);

  @override
  bool shouldRepaint(_Tick old) => color != old.color;
}

/// a checkbox w its label. `onChanged: null` disables it
class UiCheckbox extends StatelessWidget {
  const UiCheckbox({super.key, required this.value, required this.onChanged, required this.label});

  final bool value;
  final ValueChanged<bool>? onChanged;
  final String label;

  @override
  Widget build(BuildContext context) => _Choice(_Mark.check, on: value, label: label, onPressed: onChanged == null ? null : () => onChanged!(!value));
}

/// a checkbox drawn as a switch
class UiToggle extends StatelessWidget {
  const UiToggle({super.key, required this.value, required this.onChanged, required this.label});

  final bool value;
  final ValueChanged<bool>? onChanged;
  final String label;

  @override
  Widget build(BuildContext context) => _Choice(_Mark.toggle, on: value, label: label, onPressed: onChanged == null ? null : () => onChanged!(!value));
}

/// one of a set of radios: it is picked when its `value` is the `group`'s
class UiRadio<T> extends StatelessWidget {
  const UiRadio({super.key, required this.value, required this.group, required this.onChanged, required this.label});

  final T value;
  final T? group;
  final ValueChanged<T>? onChanged;
  final String label;

  @override
  Widget build(BuildContext context) => _Choice(_Mark.radio, on: value == group, label: label, onPressed: onChanged == null ? null : () => onChanged!(value));
}

/// a slider from `min` to `max`; its track fills up to the thumb. drag it, tap it, or use the arrow keys
class UiRange extends StatefulWidget {
  const UiRange({super.key, required this.value, required this.onChanged, this.min = 0, this.max = 100, this.width = 144});

  final double value;
  final ValueChanged<double>? onChanged;
  final double min;
  final double max;
  final double width;

  @override
  State<UiRange> createState() => _UiRangeState();
}

class _UiRangeState extends State<UiRange> {
  bool _focused = false;

  double get _span => widget.max - widget.min == 0 ? 1 : widget.max - widget.min;
  void _to(double value) => widget.onChanged?.call(value.clamp(widget.min, widget.max).toDouble());
  // the thumb's center runs from 8 in to 8 short of the end
  void _at(double x) => _to(widget.min + ((x - 8) / (widget.width - 16)) * _span);

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    final by = switch (event.logicalKey) {
      LogicalKeyboardKey.arrowRight || LogicalKeyboardKey.arrowUp => 1,
      LogicalKeyboardKey.arrowLeft || LogicalKeyboardKey.arrowDown => -1,
      _ => 0,
    };
    if (by == 0) return KeyEventResult.ignored;
    _to(widget.value + by * _span / 100);
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), on = widget.onChanged != null;
    final part = ((widget.value - widget.min) / _span).clamp(0.0, 1.0).toDouble();
    final tone = UiField.invalidOf(context) ? ui.colorStatusDanger : ui.colorAccentDefault;
    // loosens a tight width, so the track stays `width` wide
    return Align(
      alignment: AlignmentDirectional.centerStart,
      widthFactor: 1,
      heightFactor: 1,
      child: Semantics(
        slider: true,
        enabled: on,
        value: '${widget.value.round()}',
        increasedValue: '${(widget.value + _span / 10).clamp(widget.min, widget.max).round()}',
        decreasedValue: '${(widget.value - _span / 10).clamp(widget.min, widget.max).round()}',
        onIncrease: on ? () => _to(widget.value + _span / 10) : null,
        onDecrease: on ? () => _to(widget.value - _span / 10) : null,
        child: Focus(
          canRequestFocus: on,
          onFocusChange: (v) => setState(() => _focused = v),
          onKeyEvent: on ? _key : null,
          child: MouseRegion(
            cursor: on ? SystemMouseCursors.click : SystemMouseCursors.forbidden,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTapDown: on ? (d) => _at(d.localPosition.dx) : null,
              onHorizontalDragUpdate: on ? (d) => _at(d.localPosition.dx) : null,
              child: Opacity(
                opacity: on ? 1 : uiDisabledOpacity,
                child: UiFocusRing(
                  show: _focused,
                  radius: ui.radiusFull,
                  child: CustomPaint(
                    size: Size(widget.width, 4 + ui.space2 * 2),
                    painter: _Track(part, tone, ui.colorBorderStrong, ui.colorBgSurface, ui.shadowSm),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Track extends CustomPainter {
  const _Track(this.part, this.tone, this.rest, this.rim, this.shadow);

  final double part;
  final Color tone;
  final Color rest;
  final Color rim;
  final List<BoxShadow> shadow;

  @override
  void paint(Canvas canvas, Size size) {
    final y = size.height / 2, x = 8 + (size.width - 16) * part;
    RRect bar(double from, double to) => RRect.fromLTRBR(from, y - 2, to, y + 2, const Radius.circular(2));
    canvas.drawRRect(bar(0, size.width), Paint()..color = rest);
    canvas.drawRRect(bar(0, x), Paint()..color = tone);
    final thumb = Rect.fromCircle(center: Offset(x, y), radius: 8);
    for (final s in shadow) {
      canvas.drawOval(thumb.shift(s.offset).inflate(s.spreadRadius), s.toPaint());
    }
    canvas.drawOval(thumb, Paint()..color = rim);
    canvas.drawOval(thumb.deflate(2), Paint()..color = tone);
  }

  @override
  bool shouldRepaint(_Track old) => part != old.part || tone != old.tone || rest != old.rest || rim != old.rim || shadow != old.shadow;
}
