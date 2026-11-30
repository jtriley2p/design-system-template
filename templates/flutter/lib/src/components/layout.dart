import 'dart:ui' show PointMode;

import 'package:flutter/widgets.dart';

import '../tokens.g.dart';

/// canvas background, text color & body type for everything inside. put a modifier around it: `Ui(theme: …, child: UiRoot(…))`.
/// the canvas gets a dot grid once `color.bg.pattern` has an alpha: `space.pattern.dot` dots, `space.pattern.step` apart
class UiRoot extends StatelessWidget {
  const UiRoot({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    // a step under a pixel is no grid, & more dots than there's any use painting
    final dots = ui.colorBgPattern.a > 0 && ui.spacePatternDot > 0 && ui.spacePatternStep >= 1;
    return ColoredBox(
      color: ui.colorBgCanvas,
      child: CustomPaint(
        painter: dots ? _DotGrid(ui.colorBgPattern, ui.spacePatternStep, ui.spacePatternDot) : null,
        child: DefaultTextStyle(
          style: ui.textBody.copyWith(color: ui.colorTextDefault),
          child: child,
        ),
      ),
    );
  }
}

// a dot in the middle of every `step` square, from the top left: css's `background-size` tiles
class _DotGrid extends CustomPainter {
  const _DotGrid(this.color, this.step, this.dot);

  final Color color;
  final double step;
  final double dot;

  @override
  void paint(Canvas canvas, Size size) {
    if (!size.isFinite) return;
    final paint = Paint()
      ..color = color
      ..strokeWidth = dot * 2
      ..strokeCap = StrokeCap.round;
    canvas.clipRect(Offset.zero & size);
    canvas.drawPoints(PointMode.points, [
      for (var y = step / 2; y - dot < size.height; y += step)
        for (var x = step / 2; x - dot < size.width; x += step) Offset(x, y),
    ], paint);
  }

  @override
  bool shouldRepaint(_DotGrid old) => color != old.color || step != old.step || dot != old.dot;
}

/// children side by side, wrapping. `gap` is a `space` token, default `space.6`
class UiRow extends StatelessWidget {
  const UiRow({super.key, this.gap, this.align = WrapCrossAlignment.start, required this.children});

  final double? gap;
  final WrapCrossAlignment align;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final gap = this.gap ?? Ui.of(context).space6;
    return Wrap(spacing: gap, runSpacing: gap, crossAxisAlignment: align, children: children);
  }
}

/// children top to bottom, each as wide as the stack: it needs a bounded width. `gap` defaults to `space.4`
class UiStack extends StatelessWidget {
  const UiStack({super.key, this.gap, this.align = CrossAxisAlignment.stretch, required this.children});

  final double? gap;
  final CrossAxisAlignment align;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) =>
      Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: align, spacing: gap ?? Ui.of(context).space4, children: children);
}

/// `cols` equal columns, filled row by row: it needs a bounded width. `gap` defaults to `space.4`
class UiGrid extends StatelessWidget {
  const UiGrid({super.key, this.cols = 2, this.gap, required this.children});

  final int cols;
  final double? gap;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final gap = this.gap ?? Ui.of(context).space4, n = cols < 1 ? 1 : cols;
    return Column(
      mainAxisSize: MainAxisSize.min,
      spacing: gap,
      children: [
        for (var i = 0; i < children.length; i += n)
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: gap,
            children: [for (var j = i; j < i + n; j++) Expanded(child: j < children.length ? children[j] : const SizedBox.shrink())],
          ),
      ],
    );
  }
}
