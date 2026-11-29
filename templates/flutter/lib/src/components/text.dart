import 'package:flutter/widgets.dart';

import '../tokens.g.dart';

enum UiTextVariant { display, heading, body, label, code, small }

/// text in one of the system's type styles: `variant` picks it (the `text.*` tokens), else it's the text around it
class UiText extends StatelessWidget {
  const UiText(this.text, {super.key, this.variant, this.muted = false, this.color, this.align, this.maxLines, this.overflow});

  final String text;
  final UiTextVariant? variant;
  final bool muted;
  final Color? color;
  final TextAlign? align;
  final int? maxLines;
  final TextOverflow? overflow;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    final style = switch (variant) {
      UiTextVariant.display => ui.textDisplay,
      UiTextVariant.heading => ui.textHeading,
      UiTextVariant.body => ui.textBody,
      UiTextVariant.label => ui.textLabel,
      UiTextVariant.code => ui.textCode,
      UiTextVariant.small => TextStyle(fontSize: ui.fontSizeSm),
      null => const TextStyle(),
    };
    return Text(
      text,
      style: style.copyWith(color: color ?? (muted ? ui.colorTextMuted : null)),
      textAlign: align,
      maxLines: maxLines,
      overflow: overflow,
    );
  }
}
