// what the widgets share: the transition type, color mixing, the surface, the focus ring & the pressable.
// a widget reads its tokens off `ui`, always named that: `final ui = Ui.of(context);`. the contract check keys on it.
import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../tokens.g.dart';

/// a `transition` token: how long a change takes, on what curve & after what delay
@immutable
class UiTransition {
  const UiTransition(this.duration, this.curve, [this.delay = Duration.zero]);

  final Duration duration;
  final Curve curve;
  final Duration delay;
}

/// what a disabled control fades to
const double uiDisabledOpacity = 0.45;

List<double> _oklab(Color c) {
  double lin(double x) => x <= 0.04045 ? x / 12.92 : math.pow((x + 0.055) / 1.055, 2.4).toDouble();
  final r = lin(c.r), g = lin(c.g), b = lin(c.b);
  final l = _cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  final m = _cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  final s = _cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

double _cbrt(double x) => x < 0 ? -math.pow(-x, 1 / 3).toDouble() : math.pow(x, 1 / 3).toDouble();

/// css `color-mix(in oklab, a, b t)`: `a` w a share `t` (0 to 1) of `b`, alpha premultiplied
Color uiMix(Color a, Color b, double t) {
  final alpha = a.a * (1 - t) + b.a * t;
  if (alpha <= 0) return const Color(0x00000000);
  final x = _oklab(a), y = _oklab(b), wa = a.a * (1 - t) / alpha, wb = b.a * t / alpha;
  final lab = [for (var i = 0; i < 3; i++) x[i] * wa + y[i] * wb];
  final l = math.pow(lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2], 3).toDouble();
  final m = math.pow(lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2], 3).toDouble();
  final s = math.pow(lab[0] - 0.0894841775 * lab[1] - 1.2914855480 * lab[2], 3).toDouble();
  double gamma(double v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * math.pow(v, 1 / 2.4) - 0.055).clamp(0.0, 1.0);
  return Color.from(
    alpha: alpha,
    red: gamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    green: gamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    blue: gamma(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
  );
}

/// the surface cards, calendars & menus share: its fill, border & corners
BoxDecoration uiSurface(UiTokens ui, {double? radius, List<BoxShadow>? shadow}) => BoxDecoration(
  color: ui.colorBgSurface,
  border: Border.fromBorderSide(ui.borderDefault),
  borderRadius: BorderRadius.circular(radius ?? ui.radiusLg),
  boxShadow: shadow,
);

/// animates its decoration by the `motion.transition.default` token
class UiBox extends StatelessWidget {
  const UiBox({
    super.key,
    required this.decoration,
    this.padding,
    this.width,
    this.height,
    this.constraints,
    this.alignment,
    this.shift,
    this.clip = false,
    this.child,
  });

  final BoxDecoration decoration;
  final EdgeInsetsGeometry? padding;
  final double? width;
  final double? height;
  final BoxConstraints? constraints;
  final AlignmentGeometry? alignment;

  /// how far down it sits off its own place, animated like the rest. null where it never moves
  final double? shift;
  final bool clip;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return AnimatedContainer(
      duration: ui.motionTransitionDefault.duration,
      curve: ui.motionTransitionDefault.curve,
      decoration: decoration,
      padding: padding,
      width: width,
      height: height,
      constraints: constraints,
      alignment: alignment,
      transform: switch (shift) {
        final y? => Matrix4.translationValues(0, y, 0),
        null => null,
      },
      clipBehavior: clip ? Clip.antiAlias : Clip.none,
      child: child,
    );
  }
}

/// the focus ring: the `border.focus` token around its child, `offset` away from its edge. takes no space
class UiFocusRing extends StatelessWidget {
  const UiFocusRing({super.key, required this.show, this.radius = 0, this.offset = 2, required this.child});

  final bool show;
  final double radius;
  final double offset;
  final Widget child;

  @override
  Widget build(BuildContext context) =>
      CustomPaint(foregroundPainter: show ? _FocusRingPainter(Ui.of(context).borderFocus, radius, offset) : null, child: child);
}

class _FocusRingPainter extends CustomPainter {
  const _FocusRingPainter(this.side, this.radius, this.offset);

  final BorderSide side;
  final double radius;
  final double offset;

  @override
  void paint(Canvas canvas, Size size) {
    final grow = offset + side.width / 2;
    final corner = Radius.circular(math.max(0, math.min(radius, size.shortestSide / 2) + grow));
    canvas.drawRRect(RRect.fromRectAndRadius((Offset.zero & size).inflate(grow), corner), side.toPaint());
  }

  @override
  bool shouldRepaint(_FocusRingPainter old) => side != old.side || radius != old.radius || offset != old.offset;
}

/// anything you can press: hover, focus & press states for `builder`, the pointer, the keyboard (enter & space),
/// the focus ring & its semantics. `onPressed: null` disables it
class UiPressable extends StatefulWidget {
  const UiPressable({
    super.key,
    required this.onPressed,
    required this.builder,
    this.radius = 0,
    this.ringOffset = 2,
    this.label,
    this.selected,
    this.checked,
    this.toggled,
    this.button = true,
  });

  final VoidCallback? onPressed;
  final Widget Function(BuildContext context, Set<WidgetState> states) builder;

  /// the focus ring's corners & its distance from the edge
  final double radius;
  final double ringOffset;

  /// semantics: its name when the child has no text, & its state
  final String? label;
  final bool? selected;
  final bool? checked;
  final bool? toggled;
  final bool button;

  @override
  State<UiPressable> createState() => _UiPressableState();
}

class _UiPressableState extends State<UiPressable> {
  final _states = <WidgetState>{};

  void _set(WidgetState state, bool on) {
    if (on == _states.contains(state) || !mounted) return;
    setState(() => on ? _states.add(state) : _states.remove(state));
  }

  @override
  Widget build(BuildContext context) {
    final on = widget.onPressed != null;
    final states = {...on ? _states : const <WidgetState>{}, if (!on) WidgetState.disabled};
    return Semantics(
      container: true,
      button: widget.button,
      enabled: on,
      label: widget.label,
      selected: widget.selected,
      checked: widget.checked,
      toggled: widget.toggled,
      onTap: widget.onPressed,
      child: FocusableActionDetector(
        enabled: on,
        mouseCursor: on ? SystemMouseCursors.click : SystemMouseCursors.forbidden,
        onShowHoverHighlight: (v) => _set(WidgetState.hovered, v),
        onShowFocusHighlight: (v) => _set(WidgetState.focused, v),
        actions: {ActivateIntent: CallbackAction<ActivateIntent>(onInvoke: (_) => widget.onPressed?.call())},
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onTap: widget.onPressed,
          onTapDown: on ? (_) => _set(WidgetState.pressed, true) : null,
          onTapUp: on ? (_) => _set(WidgetState.pressed, false) : null,
          onTapCancel: on ? () => _set(WidgetState.pressed, false) : null,
          child: UiFocusRing(
            show: states.contains(WidgetState.focused),
            radius: widget.radius,
            offset: widget.ringOffset,
            child: widget.builder(context, states),
          ),
        ),
      ),
    );
  }
}

/// the small arrow of a disclosure or a select: points right, or down when `open`
class UiChevron extends StatelessWidget {
  const UiChevron({super.key, this.open = false});

  final bool open;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return AnimatedRotation(
      turns: open ? 0.125 : -0.125,
      duration: ui.motionTransitionDefault.duration,
      curve: ui.motionTransitionDefault.curve,
      child: SizedBox.square(
        dimension: 6,
        child: DecoratedBox(
          decoration: BoxDecoration(
            border: Border(
              right: BorderSide(color: ui.colorTextMuted, width: 1.5),
              bottom: BorderSide(color: ui.colorTextMuted, width: 1.5),
            ),
          ),
        ),
      ),
    );
  }
}
