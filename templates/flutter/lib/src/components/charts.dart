// charts, painted. all color comes from the tokens.
import 'dart:math' as math;

import 'package:flutter/widgets.dart';
import 'package:intl/intl.dart' show NumberFormat;

import '../tokens.g.dart';

/// labelled values, in order
typedef UiSeries = List<(String label, num value)>;

final _number = NumberFormat('#,##0.#', 'en_US');
String _short(num v) => v >= 10000 ? '${_number.format((v / 100).round() / 10)}K' : _number.format(v);
double _top(UiSeries data, num? max) => max != null && max > 0 ? max.toDouble() : data.fold(1.0, (m, d) => math.max(m, d.$2.toDouble()));

const _l = 36.0, _r = 12.0, _t = 18.0, _b = 22.0;

// a chart drawn in its own `w` by `h` units & scaled to the width it's given, up to `w`. `paint` gets the
// pointer, in those units, while it hovers
class _Chart extends StatefulWidget {
  const _Chart({required this.title, required this.w, required this.h, required this.paint});

  final String title;
  final double w;
  final double h;
  final void Function(_Pen pen, Offset? pointer) paint;

  @override
  State<_Chart> createState() => _ChartState();
}

class _ChartState extends State<_Chart> {
  Offset? _pointer;

  @override
  Widget build(BuildContext context) => Semantics(
    image: true,
    label: widget.title,
    // loosens a tight width, so the chart never grows past `w`
    child: Align(
      alignment: AlignmentDirectional.topStart,
      widthFactor: 1,
      heightFactor: 1,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: widget.w),
        child: AspectRatio(
          aspectRatio: widget.w / widget.h,
          child: Builder(
            builder: (context) => MouseRegion(
              onHover: (e) => setState(() => _pointer = e.localPosition * (widget.w / (context.size?.width ?? widget.w))),
              onExit: (_) => setState(() => _pointer = null),
              child: CustomPaint(painter: _Painter(Ui.of(context), DefaultTextStyle.of(context).style, widget.w, _pointer, widget.paint)),
            ),
          ),
        ),
      ),
    ),
  );
}

class _Painter extends CustomPainter {
  const _Painter(this.ui, this.font, this.w, this.pointer, this.draw);

  final UiTokens ui;
  final TextStyle font;
  final double w;
  final Offset? pointer;
  final void Function(_Pen pen, Offset? pointer) draw;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / w);
    draw(_Pen(canvas, ui, font), pointer);
  }

  @override
  bool shouldRepaint(_Painter old) => true;
}

// the canvas w the marks the charts share
class _Pen {
  _Pen(this.canvas, this.ui, this.font);

  final Canvas canvas;
  final UiTokens ui;
  final TextStyle font;

  Paint fill(Color color) => Paint()..color = color;

  /// its caps & joins are round, or square where `component.chart.round` is 0
  Paint stroke(Color color, [double width = 1]) => Paint()
    ..color = color
    ..style = PaintingStyle.stroke
    ..strokeWidth = width
    ..strokeCap = ui.componentChartRound == 0 ? StrokeCap.butt : StrokeCap.round
    ..strokeJoin = ui.componentChartRound == 0 ? StrokeJoin.miter : StrokeJoin.round;

  /// text w its baseline at `at`, or its middle w `middle`. `anchor` 0 starts it there, 0.5 centers it, 1 ends it
  void text(String text, Offset at, {double anchor = 0, bool middle = false, bool value = false}) {
    final style = font.copyWith(
      color: value ? ui.colorTextDefault : ui.colorTextMuted,
      fontSize: ui.fontSizeXs,
      fontWeight: value ? ui.fontWeightMedium : null,
      fontFeatures: const [FontFeature.tabularFigures()],
      height: 1,
    );
    final painter = TextPainter(
      text: TextSpan(text: text, style: style),
      textDirection: TextDirection.ltr,
    )..layout();
    final baseline = painter.computeDistanceToActualBaseline(TextBaseline.alphabetic);
    painter.paint(canvas, Offset(at.dx - painter.width * anchor, at.dy - baseline + (middle ? ui.fontSizeXs * 0.32 : 0)));
    painter.dispose();
  }

  void ticks(double max, double right, double Function(double v) y, String Function(num v) format) {
    for (final v in [0.0, max / 2, max]) {
      canvas.drawLine(Offset(_l, y(v)), Offset(right, y(v)), stroke(ui.colorBorderDefault));
      text(format(v), Offset(_l - 6, y(v)), anchor: 1, middle: true);
    }
  }

  void dot(Offset at, double radius, Color color) {
    canvas.drawCircle(at, radius, fill(color));
    canvas.drawCircle(at, radius, stroke(ui.colorBgSurface, 2));
  }
}

/// columns: capped at 24 wide, rounded at the data end, square on the baseline, the peak labelled.
/// a hovered column shows its value w `unit`
class UiBarChart extends StatelessWidget {
  const UiBarChart({super.key, required this.title, required this.data, this.max, this.w = 340, this.h = 200, this.unit = '', this.format});

  /// the accessible name
  final String title;
  final UiSeries data;

  /// top of the scale, default the largest value
  final num? max;
  final double w;
  final double h;
  final String unit;
  final String Function(num value)? format;

  @override
  Widget build(BuildContext context) => _Chart(
    title: title,
    w: w,
    h: h,
    paint: (pen, pointer) {
      final ui = pen.ui, format = this.format ?? _short, max = _top(data, this.max);
      final band = (w - _l - _r) / math.max(1, data.length), bw = math.min(24.0, band * 0.6);
      double y(double v) => _t + (h - _t - _b) * (1 - v / max);
      final peak = data.fold<num>(double.negativeInfinity, (m, d) => math.max(m, d.$2));
      pen.ticks(max, w - _r, y, format);
      for (final (i, (label, v)) in data.indexed) {
        final x = _l + band * i + (band - bw) / 2, top = y(v.toDouble()), corner = Radius.circular((y(0) - top).clamp(0.0, 4.0));
        final over = pointer != null && Rect.fromLTWH(_l + band * i, _t, band, h - _t - _b).contains(pointer);
        pen.canvas.drawRRect(
          RRect.fromLTRBAndCorners(x, top, x + bw, y(0), topLeft: corner, topRight: corner),
          pen.fill(over ? ui.colorAccentHover : ui.colorAccentDefault),
        );
        if (over || v == peak) pen.text('${format(v)}${over ? unit : ''}', Offset(x + bw / 2, top - 6), anchor: 0.5, value: true);
        pen.text(label, Offset(x + bw / 2, h - 6), anchor: 0.5);
      }
    },
  );
}

/// one series: a line over a wash, its end dotted & labelled. a hovered point shows its value w `unit`
class UiLineChart extends StatelessWidget {
  const UiLineChart({super.key, required this.title, required this.data, this.max, this.w = 340, this.h = 200, this.unit = '', this.format});

  /// the accessible name
  final String title;
  final UiSeries data;

  /// top of the scale, default the largest value
  final num? max;
  final double w;
  final double h;
  final String unit;
  final String Function(num value)? format;

  @override
  Widget build(BuildContext context) => _Chart(
    title: title,
    w: w,
    h: h,
    paint: (pen, pointer) {
      const r = 44.0;
      final ui = pen.ui, format = this.format ?? _short, max = _top(data, this.max), n = data.length;
      final step = (w - _l - r) / math.max(1, n - 1), every = math.max(1, (n / 4).ceil());
      double y(double v) => _t + (h - _t - _b) * (1 - v / max);
      Offset at(int i) => Offset(_l + step * i, y(data[i].$2.toDouble()));
      pen.ticks(max, w - r, y, format);
      if (n == 0) return;
      final line = Path()..addPolygon([for (var i = 0; i < n; i++) at(i)], false);
      final area = Path.from(line)
        ..lineTo(at(n - 1).dx, y(0))
        ..lineTo(_l, y(0))
        ..close();
      pen.canvas.drawPath(area, pen.fill(ui.colorAccentDefault.withValues(alpha: (ui.colorAccentDefault.a * ui.componentChartAreaOpacity).clamp(0.0, 1.0))));
      pen.canvas.drawPath(line, pen.stroke(ui.colorAccentDefault, math.max(0.0, ui.componentChartStrokeWidth)));
      pen.dot(at(n - 1), 5, ui.colorAccentDefault);
      pen.text(format(data[n - 1].$2), at(n - 1) + const Offset(9, 0), middle: true, value: true);
      for (var i = 0; i < n; i++) {
        if (i % every == 0) pen.text(data[i].$1, Offset(at(i).dx, h - 6), anchor: 0.5);
        if (pointer == null || !Rect.fromLTWH(at(i).dx - step / 2, _t, step, h - _t - _b).contains(pointer)) continue;
        pen.canvas.drawLine(Offset(at(i).dx, _t), Offset(at(i).dx, y(0)), pen.stroke(ui.colorBorderStrong));
        pen.dot(at(i), 5, ui.colorAccentDefault);
        if (i < n - 1) pen.text('${format(data[i].$2)}$unit', at(i) - const Offset(0, 10), anchor: 0.5, value: true);
      }
    },
  );
}

/// a progress ring: the unfilled track is the accent's own subtle step
class UiRing extends StatelessWidget {
  const UiRing({super.key, required this.title, required this.value, required this.max, this.size = 168});

  /// the accessible name
  final String title;
  final num value;
  final num max;
  final double size;

  @override
  Widget build(BuildContext context) => SizedBox.square(
    dimension: size,
    child: _Chart(
      title: title,
      w: size,
      h: size,
      paint: (pen, pointer) {
        final center = Offset(size / 2, size / 2), part = max > 0 ? (value / max).clamp(0.0, 1.0) : 0.0;
        pen.canvas.drawCircle(center, size / 2 - 8, pen.stroke(pen.ui.colorAccentSubtle, 12));
        if (part <= 0) return;
        pen.canvas.drawArc(
          Rect.fromCircle(center: center, radius: size / 2 - 8),
          -math.pi / 2,
          2 * math.pi * part,
          false,
          pen.stroke(pen.ui.colorAccentDefault, 12),
        );
      },
    ),
  );
}

/// a node of a [UiGraph]. a `hub` is drawn larger & labelled
class UiGraphNode {
  const UiGraphNode(this.name, {this.hub = false});

  final String name;
  final bool hub;
}

/// repulsion + link springs + gravity, cooled over a fixed number of steps. no randomness, so it never moves
List<Offset> _layout(int n, List<(int, int)> links, double w, double h) {
  final x = [for (var i = 0; i < n; i++) w / 2 + math.cos(i * 2.4) * (20 + i * 6)];
  final y = [for (var i = 0; i < n; i++) h / 2 + math.sin(i * 2.4) * (20 + i * 6)];
  final fx = List.filled(n, 0.0), fy = List.filled(n, 0.0);
  for (var step = 0; step < 400; step++) {
    for (var i = 0; i < n; i++) {
      fx[i] = (w / 2 - x[i]) * 0.05;
      fy[i] = (h / 2 - y[i]) * 0.1;
    }
    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        final dx = x[j] - x[i], dy = y[j] - y[i], f = 120 / math.max(dx * dx + dy * dy, 1);
        fx[i] -= dx * f;
        fy[i] -= dy * f;
        fx[j] += dx * f;
        fy[j] += dy * f;
      }
    }
    for (final (i, j) in links) {
      if (i < 0 || j < 0 || i >= n || j >= n) continue;
      final dx = x[j] - x[i], dy = y[j] - y[i], d = math.sqrt(dx * dx + dy * dy), f = d == 0 ? 0.0 : (d - 30) / d * 0.15;
      fx[i] += dx * f;
      fy[i] += dy * f;
      fx[j] -= dx * f;
      fy[j] -= dy * f;
    }
    final cool = 1 - step / 400;
    for (var i = 0; i < n; i++) {
      x[i] = (x[i] + fx[i] * cool).clamp(12.0, math.max(12.0, w - 12));
      y[i] = (y[i] + fy[i] * cool).clamp(12.0, math.max(12.0, h - 12));
    }
  }
  return [for (var i = 0; i < n; i++) Offset(x[i], y[i])];
}

/// a force-directed graph, laid out once per set of `links` (pairs of indexes into `nodes`)
class UiGraph extends StatefulWidget {
  const UiGraph({super.key, required this.title, required this.nodes, required this.links, this.w = 340, this.h = 200});

  /// the accessible name
  final String title;
  final List<UiGraphNode> nodes;
  final List<(int from, int to)> links;
  final double w;
  final double h;

  @override
  State<UiGraph> createState() => _UiGraphState();
}

class _UiGraphState extends State<UiGraph> {
  late List<Offset> _at = _layout(widget.nodes.length, widget.links, widget.w, widget.h);

  @override
  void didUpdateWidget(UiGraph old) {
    super.didUpdateWidget(old);
    if (old.nodes.length != widget.nodes.length || old.links != widget.links || old.w != widget.w || old.h != widget.h) {
      _at = _layout(widget.nodes.length, widget.links, widget.w, widget.h);
    }
  }

  @override
  Widget build(BuildContext context) => _Chart(
    title: widget.title,
    w: widget.w,
    h: widget.h,
    paint: (pen, pointer) {
      final ui = pen.ui, n = math.min(_at.length, widget.nodes.length);
      for (final (a, b) in widget.links) {
        if (a >= 0 && b >= 0 && a < n && b < n) pen.canvas.drawLine(_at[a], _at[b], pen.stroke(ui.colorBorderStrong));
      }
      for (var i = 0; i < n; i++) {
        final node = widget.nodes[i], radius = node.hub ? 8.0 : 5.0;
        final over = pointer != null && (pointer - _at[i]).distance <= radius + 1;
        pen.dot(_at[i], radius, over ? ui.colorAccentHover : (node.hub ? ui.colorAccentDefault : ui.colorTextMuted));
        if (node.hub || over) pen.text(node.name, _at[i] + const Offset(12, 0), middle: true, value: true);
      }
    },
  );
}
