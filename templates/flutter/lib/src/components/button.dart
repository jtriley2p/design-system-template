import 'package:flutter/widgets.dart';

import '../icons.g.dart';
import '../tokens.g.dart';
import 'base.dart';
import 'icon.dart';

enum UiButtonKind { primary, secondary, quiet, warning, danger }

// what a filled button casts & how far down it sits, by state: `component.button.hover-shift` while hovered, the
// other way while pressed. no shift at all where the token is 0
(List<BoxShadow>, double?) _raise(UiTokens ui, Set<WidgetState> states) {
  final hover = states.contains(WidgetState.hovered), pressed = states.contains(WidgetState.pressed);
  final shift = ui.componentButtonHoverShift;
  return (hover && !pressed ? ui.componentButtonShadowHover : ui.componentButtonShadow, shift == 0 ? null : (pressed ? -shift : (hover ? shift : 0)));
}

/// a button in one of five kinds. `onPressed: null` disables it; `block` fills the width
class UiButton extends StatelessWidget {
  const UiButton({super.key, required this.onPressed, this.kind = UiButtonKind.primary, this.block = false, required this.child});

  final VoidCallback? onPressed;
  final UiButtonKind kind;
  final bool block;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), side = ui.componentButtonBorderSecondary;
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
        // a quiet button has no fill, so nothing to cast a shadow or lift
        final (shadow, shift) = kind == UiButtonKind.quiet ? (null, null) : _raise(ui, states);
        return Opacity(
          opacity: onPressed == null ? uiDisabledOpacity : 1,
          child: UiBox(
            padding: EdgeInsets.symmetric(vertical: ui.space2, horizontal: ui.space4),
            shift: shift,
            decoration: BoxDecoration(
              color: fill,
              // every kind is as wide a border as the secondary's, so they're one size
              border: Border.fromBorderSide(kind == UiButtonKind.secondary ? side : side.copyWith(color: fill.withValues(alpha: 0))),
              borderRadius: BorderRadius.circular(ui.radiusMd),
              boxShadow: shadow,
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
      builder: (context, states) {
        final (shadow, shift) = primary ? _raise(ui, states) : (null, null);
        return Opacity(
          opacity: onPressed == null ? uiDisabledOpacity : 1,
          child: UiBox(
            // the room a button's border takes, though this one draws none
            padding: EdgeInsets.all((primary ? ui.space2 : ui.space1) + ui.componentButtonBorderSecondary.width),
            shift: shift,
            decoration: BoxDecoration(
              color: !states.contains(WidgetState.hovered) ? bg : (primary ? ui.colorAccentHover : uiMix(bg, ui.colorTextDefault, 0.14)),
              borderRadius: BorderRadius.circular(radius),
              boxShadow: shadow,
            ),
            child: UiIcon(icon, color: primary ? ui.colorTextOnAccent : ui.colorTextMuted),
          ),
        );
      },
    );
  }
}
