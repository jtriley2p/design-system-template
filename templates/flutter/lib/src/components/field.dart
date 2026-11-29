import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

import '../icons.g.dart';
import '../tokens.g.dart';
import 'base.dart';
import 'icon.dart';

/// a control w its `label` & a `hint`; `error` replaces the hint & draws the controls inside invalid
class UiField extends StatelessWidget {
  const UiField({super.key, this.label, this.hint, this.error, required this.child});

  final String? label;
  final String? hint;
  final String? error;
  final Widget child;

  /// whether a field above has an error
  static bool invalidOf(BuildContext context) => context.dependOnInheritedWidgetOfExactType<_Invalid>()?.invalid ?? false;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), note = error ?? hint;
    return _Invalid(
      invalid: error != null,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: ui.space1,
        children: [
          if (label case final label?) Text(label, style: ui.textLabel),
          child,
          if (note != null)
            Text(
              note,
              style: TextStyle(color: error != null ? ui.colorStatusDanger : ui.colorTextMuted, fontSize: ui.fontSizeSm),
            ),
        ],
      ),
    );
  }
}

class _Invalid extends InheritedWidget {
  const _Invalid({required this.invalid, required super.child});

  final bool invalid;

  @override
  bool updateShouldNotify(_Invalid old) => invalid != old.invalid;
}

/// an input's frame around any `child`: `icon` ahead of it, `trailing` after. it fills the width it's given
class UiInputBox extends StatelessWidget {
  const UiInputBox({super.key, this.icon, this.trailing, this.focused = false, this.enabled = true, required this.child});

  final UiIcons? icon;
  final Widget? trailing;
  final bool focused;
  final bool enabled;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    final border = UiField.invalidOf(context) ? ui.borderStrong.copyWith(color: ui.colorStatusDanger) : ui.borderStrong;
    return Opacity(
      opacity: enabled ? 1 : uiDisabledOpacity,
      child: UiFocusRing(
        show: focused,
        radius: ui.radiusMd,
        offset: -1,
        child: Container(
          padding: EdgeInsets.symmetric(vertical: ui.space2, horizontal: ui.space3),
          decoration: BoxDecoration(
            color: enabled ? ui.colorBgSurface : ui.colorBgMuted,
            border: Border.fromBorderSide(border),
            borderRadius: BorderRadius.circular(ui.radiusMd),
          ),
          child: DefaultTextStyle(
            style: ui.textBody.copyWith(color: ui.colorTextDefault),
            child: Row(
              spacing: ui.space2,
              children: [
                if (icon case final icon?) UiIcon(icon),
                Expanded(child: child),
                ?trailing,
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// a text input, as wide as it's given. `icon` puts one inside, ahead of the text; `lines` above 1 makes it a
/// text area that grows. it keeps its own text from `initialValue` unless it has a `controller`
class UiInput extends StatefulWidget {
  const UiInput({
    super.key,
    this.controller,
    this.focusNode,
    this.initialValue,
    this.placeholder,
    this.icon,
    this.lines = 1,
    this.enabled = true,
    this.obscure = false,
    this.keyboardType,
    this.onChanged,
    this.onSubmitted,
    this.label,
  });

  final TextEditingController? controller;
  final FocusNode? focusNode;
  final String? initialValue;
  final String? placeholder;
  final UiIcons? icon;
  final int lines;
  final bool enabled;
  final bool obscure;
  final TextInputType? keyboardType;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;

  /// its accessible name, when no visible label names it
  final String? label;

  @override
  State<UiInput> createState() => _UiInputState();
}

class _UiInputState extends State<UiInput> implements TextSelectionGestureDetectorBuilderDelegate {
  late final _ownController = TextEditingController(text: widget.initialValue);
  late final _ownFocus = FocusNode();
  late final _gestures = TextSelectionGestureDetectorBuilder(delegate: this);
  FocusNode? _watched;
  bool _handles = false;

  @override
  final editableTextKey = GlobalKey<EditableTextState>();
  @override
  bool get forcePressEnabled => false;
  @override
  bool get selectionEnabled => widget.enabled;

  TextEditingController get _controller => widget.controller ?? _ownController;
  FocusNode get _focus => widget.focusNode ?? _ownFocus;
  void _refocused() => setState(() {});

  // touch selections get handles; the keyboard's & an empty field's don't
  void _selected(TextSelection selection, SelectionChangedCause? cause) {
    final show =
        _gestures.shouldShowSelectionHandles &&
        cause != SelectionChangedCause.keyboard &&
        (cause == SelectionChangedCause.longPress || _controller.text.isNotEmpty);
    if (show != _handles) setState(() => _handles = show);
  }

  // cut, copy & paste over the selection, in the tokens of where the input sits
  Widget _toolbar(BuildContext context, EditableTextState text) {
    final ui = Ui.of(this.context), words = WidgetsLocalizations.of(context), anchors = text.contextMenuAnchors;
    final items = [
      for (final item in text.contextMenuButtonItems)
        if (switch (item.type) {
              ContextMenuButtonType.cut => words.cutButtonLabel,
              ContextMenuButtonType.copy => words.copyButtonLabel,
              ContextMenuButtonType.paste => words.pasteButtonLabel,
              ContextMenuButtonType.selectAll => words.selectAllButtonLabel,
              _ => item.label,
            }
            case final label?)
          UiOption(label: label, onPressed: item.onPressed),
    ];
    return InheritedTheme.captureAll(
      this.context,
      CustomSingleChildLayout(
        delegate: TextSelectionToolbarLayoutDelegate(
          anchorAbove: anchors.primaryAnchor - Offset(0, ui.space2),
          anchorBelow: (anchors.secondaryAnchor ?? anchors.primaryAnchor) + Offset(0, ui.space2),
        ),
        child: Container(
          padding: EdgeInsets.all(ui.space1),
          decoration: uiSurface(ui, radius: ui.radiusMd, shadow: ui.shadowMd),
          child: Row(mainAxisSize: MainAxisSize.min, children: items),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _watched?.removeListener(_refocused);
    _ownController.dispose();
    _ownFocus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_watched != _focus) {
      _watched?.removeListener(_refocused);
      _watched = _focus..addListener(_refocused);
    }
    final ui = Ui.of(context), many = widget.lines > 1 && !widget.obscure;
    final style = ui.textBody.copyWith(color: ui.colorTextDefault);
    final text = EditableText(
      key: editableTextKey,
      controller: _controller,
      focusNode: _focus,
      readOnly: !widget.enabled,
      obscureText: widget.obscure,
      keyboardType: widget.keyboardType ?? (many ? TextInputType.multiline : TextInputType.text),
      minLines: many ? widget.lines : 1,
      maxLines: many ? null : 1,
      style: style,
      cursorColor: ui.colorAccentDefault,
      backgroundCursorColor: ui.colorTextMuted,
      selectionColor: ui.colorAccentDefault.withValues(alpha: 0.3),
      selectionControls: _Handles(ui.colorAccentDefault),
      showSelectionHandles: _handles,
      rendererIgnoresPointer: true,
      onSelectionChanged: _selected,
      contextMenuBuilder: _toolbar,
      onChanged: widget.onChanged,
      onSubmitted: widget.onSubmitted,
    );
    return Semantics(
      label: widget.label,
      hint: widget.placeholder,
      child: IgnorePointer(
        ignoring: !widget.enabled,
        child: ExcludeFocus(
          excluding: !widget.enabled,
          child: MouseRegion(
            cursor: SystemMouseCursors.text,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              excludeFromSemantics: true,
              onTap: _focus.requestFocus,
              child: UiInputBox(
                icon: widget.icon,
                enabled: widget.enabled,
                focused: _focus.hasFocus,
                child: _gestures.buildGestureDetector(
                  behavior: HitTestBehavior.translucent,
                  child: Stack(
                    children: [
                      if (widget.placeholder case final placeholder?)
                        ExcludeSemantics(
                          child: ListenableBuilder(
                            listenable: _controller,
                            builder: (context, _) => Text(
                              _controller.text.isEmpty ? placeholder : '',
                              style: style.copyWith(color: ui.colorTextMuted),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ),
                      text,
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// the drag handles of a touch selection: a drop in the accent, pointing at the text
class _Handles extends TextSelectionControls {
  _Handles(this.color);

  final Color color;
  static const _size = 20.0;

  @override
  Size getHandleSize(double textLineHeight) => const Size.square(_size);

  @override
  Offset getHandleAnchor(TextSelectionHandleType type, double textLineHeight) => switch (type) {
    TextSelectionHandleType.collapsed => const Offset(_size / 2, -4),
    TextSelectionHandleType.left => const Offset(_size, 0),
    TextSelectionHandleType.right => Offset.zero,
  };

  @override
  Widget buildHandle(BuildContext context, TextSelectionHandleType type, double textLineHeight, [VoidCallback? onTap]) {
    const round = Radius.circular(_size / 2);
    final drop = GestureDetector(
      onTap: onTap,
      child: Container(
        width: _size,
        height: _size,
        decoration: BoxDecoration(
          color: color,
          borderRadius: const BorderRadius.only(topRight: round, bottomLeft: round, bottomRight: round),
        ),
      ),
    );
    return switch (type) {
      TextSelectionHandleType.left => Transform.rotate(angle: math.pi / 2, child: drop),
      TextSelectionHandleType.right => drop,
      TextSelectionHandleType.collapsed => Transform.rotate(angle: math.pi / 4, child: drop),
    };
  }

  // superseded by EditableText.contextMenuBuilder, but still abstract
  @override
  Widget buildToolbar(
    BuildContext context,
    Rect globalEditableRegion,
    double textLineHeight,
    Offset selectionMidpoint,
    List<TextSelectionPoint> endpoints,
    TextSelectionDelegate delegate,
    ValueListenable<ClipboardStatus>? clipboardStatus,
    Offset? lastSecondaryTapDownPosition,
  ) => const SizedBox.shrink();
}

/// a list of options to pick from, scrolling past `maxHeight`
class UiMenu extends StatelessWidget {
  const UiMenu({super.key, this.label, this.maxHeight = 184, required this.children});

  final String? label;
  final double maxHeight;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return Semantics(
      container: true,
      label: label,
      child: Container(
        constraints: BoxConstraints(maxHeight: maxHeight),
        decoration: uiSurface(ui, radius: ui.radiusMd, shadow: ui.shadowMd),
        clipBehavior: Clip.antiAlias,
        child: SingleChildScrollView(
          padding: EdgeInsets.all(ui.space1),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
        ),
      ),
    );
  }
}

/// one option of a [UiMenu]
class UiOption extends StatelessWidget {
  const UiOption({super.key, required this.label, this.selected = false, required this.onPressed});

  final String label;
  final bool selected;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return UiPressable(
      onPressed: onPressed,
      selected: selected,
      radius: ui.radiusSm,
      ringOffset: -2,
      builder: (context, states) => UiBox(
        padding: EdgeInsets.symmetric(vertical: ui.space1, horizontal: ui.space2),
        decoration: BoxDecoration(
          color: selected
              ? ui.colorAccentSubtle
              : states.contains(WidgetState.hovered)
              ? ui.colorBgMuted
              : ui.colorBgMuted.withValues(alpha: 0),
          borderRadius: BorderRadius.circular(ui.radiusSm),
        ),
        child: Text(
          label,
          style: TextStyle(fontWeight: selected ? ui.fontWeightMedium : null, fontFeatures: const [FontFeature.tabularFigures()]),
        ),
      ),
    );
  }
}

/// picks one of `items` from a menu that opens under it. `show` names an item, default its `toString`.
/// `onChanged: null` disables it
class UiSelect<T> extends StatefulWidget {
  const UiSelect({super.key, required this.items, this.value, required this.onChanged, this.show, this.placeholder = ''});

  final List<T> items;
  final T? value;
  final ValueChanged<T>? onChanged;
  final String Function(T item)? show;
  final String placeholder;

  @override
  State<UiSelect<T>> createState() => _UiSelectState<T>();
}

class _UiSelectState<T> extends State<UiSelect<T>> {
  final _menu = MenuController();

  String _show(T item) => widget.show?.call(item) ?? '$item';

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), value = widget.value, on = widget.onChanged != null;
    return RawMenuAnchor(
      controller: _menu,
      overlayBuilder: (context, info) => Positioned(
        left: info.anchorRect.left,
        top: info.anchorRect.bottom + ui.space1,
        width: info.anchorRect.width,
        child: TapRegion(
          groupId: info.tapRegionGroupId,
          onTapOutside: (_) => _menu.close(),
          child: DefaultTextStyle(
            style: ui.textBody.copyWith(color: ui.colorTextDefault),
            child: UiMenu(
              children: [
                for (final item in widget.items)
                  UiOption(
                    label: _show(item),
                    selected: item == value,
                    onPressed: () {
                      _menu.close();
                      widget.onChanged?.call(item);
                    },
                  ),
              ],
            ),
          ),
        ),
      ),
      child: UiPressable(
        onPressed: on ? () => _menu.isOpen ? _menu.close() : _menu.open() : null,
        radius: ui.radiusMd,
        ringOffset: -1,
        builder: (context, states) => UiInputBox(
          enabled: on,
          trailing: const UiChevron(open: true),
          child: value == null
              ? Text(
                  widget.placeholder,
                  style: TextStyle(color: ui.colorTextMuted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                )
              : Text(_show(value), maxLines: 1, overflow: TextOverflow.ellipsis),
        ),
      ),
    );
  }
}
