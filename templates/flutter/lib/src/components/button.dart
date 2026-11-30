import 'package:flutter/widgets.dart';

import '../icons.g.dart';
import '../tokens.g.dart';
import 'base.dart';
import 'icon.dart';

enum UiButtonKind { primary, secondary, quiet, warning, danger }

/// a button in one of five kinds. `onPressed: null` disables it; `block` fills the width
class UiButton extends StatelessWidget {
  const UiButton({super.key, required this.onPressed, this.kind = UiButtonKind.primary, this.block = false, required this.child});

  final VoidCallback? onPressed;
  final UiButtonKind kind;
  final bool block;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    final (bg, fg) = switch (kind) {
      UiButtonKind.primary => (ui.colorAccentDefault, ui.colorTextOnAccent),
      UiButtonKind.secondary => (ui.colorBgSurface, ui.colorTextDefault),
      UiButtonKind.quiet => (ui.colorBgSurface.withValues(alpha: 0), ui.colorTextDefault),
      UiButtonKind.warning => (ui.colorStatusWarning, ui.colorTextOnWarning),
      UiButtonKind.danger => (ui.colorStatusDanger, ui.colorTextOnAccent),
    };
    return UiPressable(
      onPressed: onPressed,
      radius: ui.radiusMd,
      builder: (context, states) {
        final hover = states.contains(WidgetState.hovered);
        final fill = !hover ? bg : (kind == UiButtonKind.primary ? ui.colorAccentHover : uiMix(bg, ui.colorTextDefault, 0.14));
        return Opacity(
          opacity: onPressed == null ? uiDisabledOpacity : 1,
          child: UiBox(
            padding: EdgeInsets.symmetric(vertical: ui.space2, horizontal: ui.space4),
            decoration: BoxDecoration(
              color: fill,
              border: Border.all(color: kind == UiButtonKind.secondary ? ui.colorBorderStrong : fill.withValues(alpha: 0)),
              borderRadius: BorderRadius.circular(ui.radiusMd),
            ),
            child: DefaultTextStyle.merge(
              style: ui.textLabel.copyWith(color: fg),
              textAlign: TextAlign.center,
              child: Row(
                mainAxisSize: block ? MainAxisSize.max : MainAxisSize.min,
                mainAxisAlignment: MainAxisAlignment.center,
                spacing: ui.space2,
                children: [Flexible(child: child)],
              ),
            ),
          ),
        );
      },
    );
  }
}

/// a button that is only an icon; `label` is its accessible name. `primary` fills it w the accent
class UiIconButton extends StatelessWidget {
  const UiIconButton({super.key, required this.icon, required this.label, required this.onPressed, this.primary = false});

  final UiIcons icon;
  final String label;
  final VoidCallback? onPressed;
  final bool primary;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    final bg = primary ? ui.colorAccentDefault : ui.colorBgSurface.withValues(alpha: 0);
    final radius = primary ? ui.radiusFull : ui.radiusMd;
    return UiPressable(
      onPressed: onPressed,
      label: label,
      radius: radius,
      builder: (context, states) => Opacity(
        opacity: onPressed == null ? uiDisabledOpacity : 1,
        child: UiBox(
          padding: EdgeInsets.all((primary ? ui.space2 : ui.space1) + 1),
          decoration: BoxDecoration(
            color: !states.contains(WidgetState.hovered) ? bg : (primary ? ui.colorAccentHover : uiMix(bg, ui.colorTextDefault, 0.14)),
            borderRadius: BorderRadius.circular(radius),
          ),
          child: UiIcon(icon, color: primary ? ui.colorTextOnAccent : ui.colorTextMuted),
        ),
      ),
    );
  }
}
