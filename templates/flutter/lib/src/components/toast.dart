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
          children: [
            Padding(
              padding: EdgeInsets.all(ui.space3).copyWith(left: ui.space3 + 2),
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
            Positioned(left: 0, top: 0, bottom: 0, width: 2, child: ColoredBox(color: color)),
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
    final ui = Ui.of(context), color = _tone(ui, tone, ui.colorTextMuted);
    return Container(
      padding: EdgeInsets.symmetric(horizontal: ui.space2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: color.a * 0.14),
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
