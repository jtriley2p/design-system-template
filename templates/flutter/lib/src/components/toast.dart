import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../icons.g.dart';
import '../tokens.g.dart';
import 'base.dart';
import 'button.dart';
import 'icon.dart';

enum UiTone { info, success, warning, error }

Color _tone(UiTokens ui, UiTone? tone, Color none) => switch (tone) {
  UiTone.warning => ui.colorStatusWarning,
  UiTone.error => ui.colorStatusDanger,
  UiTone.success => ui.colorStatusSuccess,
  UiTone.info || null => none,
};

/// a short message w an icon for its `tone`. `onClose` adds the dismiss button
class UiToast extends StatelessWidget {
  const UiToast({super.key, this.tone = UiTone.info, required this.title, this.body, this.onClose, this.closeLabel = 'Dismiss', this.width = 320});

  final UiTone tone;
  final String title;
  final String? body;
  final VoidCallback? onClose;
  final String closeLabel;
  final double width;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), color = _tone(ui, tone, ui.colorAccentDefault);
    // the stripe takes the leading border's place, as wide as `component.toast.accent-width`
    final edge = ui.borderDefault.width, stripe = math.max(0.0, ui.componentToastAccentWidth);
    final icon = switch (tone) {
      UiTone.warning => UiIcons.warning,
      UiTone.error => UiIcons.error,
      UiTone.info || UiTone.success => UiIcons.info,
    };
    return Semantics(
      container: true,
      liveRegion: true,
      child: Container(
        width: width,
        decoration: uiSurface(ui, radius: ui.radiusMd, shadow: ui.shadowMd),
        clipBehavior: Clip.antiAlias,
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Padding(
              padding: EdgeInsets.all(ui.space3).copyWith(left: ui.space3 + math.max(0.0, stripe - edge)),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: ui.space3,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(top: 2),
                    child: UiIcon(icon, color: color),
                  ),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(title, style: ui.textLabel),
                        if (body case final body?)
                          Text(
                            body,
                            style: TextStyle(color: ui.colorTextMuted, fontSize: ui.fontSizeSm),
                          ),
                      ],
                    ),
                  ),
                  if (onClose != null) UiIconButton(icon: UiIcons.close, label: closeLabel, onPressed: onClose),
                ],
              ),
            ),
            Positioned(
              left: -edge,
              top: -edge,
              bottom: -edge,
              width: stripe,
              child: ColoredBox(color: color),
            ),
          ],
        ),
      ),
    );
  }
}

/// a status pill w a dot in its `tone`
class UiBadge extends StatelessWidget {
  const UiBadge(this.label, {super.key, this.tone});

  final String label;
  final UiTone? tone;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), color = _tone(ui, tone, ui.colorTextMuted), outline = ui.componentBadgeBorderWidth;
    return Container(
      padding: EdgeInsets.symmetric(vertical: math.max(0.0, ui.componentBadgePaddingY), horizontal: ui.space2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: (color.a * ui.componentBadgeFillOpacity).clamp(0.0, 1.0)),
        border: outline > 0 ? Border.all(color: color, width: outline) : null,
        borderRadius: BorderRadius.circular(ui.radiusFull),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: ui.space1,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          Text(label, softWrap: false, style: TextStyle(fontSize: ui.fontSizeXs)),
        ],
      ),
    );
  }
}
