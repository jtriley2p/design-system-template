import 'package:flutter/widgets.dart';

import '../tokens.g.dart';
import 'base.dart';

/// a raised surface: optional `header` & `footer` around a padded column of `children`. `fluid` fills the width
/// instead of `width`; `flush` drops the body's padding & gaps, for content that runs edge to edge (a table)
class UiCard extends StatelessWidget {
  const UiCard({super.key, this.header, this.footer = const [], this.fluid = false, this.flush = false, this.width = 288, required this.children});

  final Widget? header;
  final List<Widget> footer;
  final bool fluid;
  final bool flush;
  final double width;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    final edge = EdgeInsets.symmetric(vertical: ui.space3, horizontal: ui.space4);
    final body = Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, spacing: flush ? 0 : ui.space4, children: children);
    return Container(
      width: fluid ? double.infinity : width,
      decoration: uiSurface(ui, shadow: ui.shadowSm),
      clipBehavior: Clip.antiAlias,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (header case final header?)
            Container(
              padding: edge,
              decoration: BoxDecoration(
                color: ui.componentCardHeaderBg,
                border: Border(bottom: ui.componentCardHeaderBorder),
              ),
              child: DefaultTextStyle.merge(style: ui.textLabel, child: header),
            ),
          flush ? body : Padding(padding: EdgeInsets.all(ui.space4), child: body),
          if (footer.isNotEmpty)
            Container(
              padding: edge,
              decoration: BoxDecoration(border: Border(top: ui.borderDefault)),
              // what doesn't flex already may shrink, so a long label wraps rather than overflow
              child: Row(
                mainAxisAlignment: MainAxisAlignment.end,
                spacing: ui.space2,
                children: [for (final child in footer) child is Flexible ? child : Flexible(child: child)],
              ),
            ),
        ],
      ),
    );
  }
}
