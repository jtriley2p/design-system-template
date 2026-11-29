import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../icons.g.dart';
import '../tokens.g.dart';

/// an icon by role, drawn in `color`, default the color of the text around it
class UiIcon extends StatelessWidget {
  const UiIcon(this.icon, {super.key, this.size = 16, this.color});

  final UiIcons icon;
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final color = this.color ?? DefaultTextStyle.of(context).style.color ?? Ui.of(context).colorTextDefault;
    return SizedBox.square(
      dimension: size,
      child: SvgPicture.string(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="${icon.viewBox}">${icon.body}</svg>',
        width: size,
        height: size,
        theme: SvgTheme(currentColor: color),
        excludeFromSemantics: true,
      ),
    );
  }
}
