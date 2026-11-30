// the flutter preview: the template's widgets (templates/flutter) w sample content, in every modifier context.
// `bun dev:flutter` serves it & hot-reloads it on any save under design-system/ or the template.
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:ui/ui.dart';

import 'compositions.dart';
import 'primitives.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await _fonts();
  } catch (e) {
    debugPrint("can't load the fonts, so the fallbacks show: $e");
  }
  runApp(const Preview());
}

/// the system's fonts, from fonts/, by family. the tokens name a font the package bundles `packages/<name>/<Family>`
/// then `<Family>`: here the template stands in for that package, so the second is what's found
Future<void> _fonts() async {
  final file = RegExp(r'^fonts/(.+?)(?:-(?:1000|[1-9]\d{0,2})-(?:1000|[1-9]\d{0,2})|-[1-9]00)?(?:-italic)?\.(?:ttf|otf)$', caseSensitive: false);
  final loaders = <String, FontLoader>{};
  for (final key in (await AssetManifest.loadFromAssetBundle(rootBundle)).listAssets()) {
    final family = file.firstMatch(key)?.group(1);
    if (family != null) (loaders[family] ??= FontLoader(family)).addFont(rootBundle.load(key));
  }
  await Future.wait([for (final l in loaders.values) l.load()]);
}

final _groups = [('primitives', primitives), ('compositions', compositions), ('details', details)];

class Preview extends StatefulWidget {
  const Preview({super.key, this.contexts = const {}});

  /// modifier → the context to start it in, over the defaults
  final Map<String, String> contexts;

  @override
  State<Preview> createState() => _PreviewState();
}

class _PreviewState extends State<Preview> {
  late var _picked = {...UiTokens.defaults, ...widget.contexts};

  @override
  Widget build(BuildContext context) {
    var tokens = UiTokens.base;
    for (final MapEntry(:key, :value) in _picked.entries) {
      tokens = tokens.within(key, value);
    }
    return WidgetsApp(
      title: 'flutter preview',
      color: tokens.colorAccentDefault,
      debugShowCheckedModeBanner: false,
      pageRouteBuilder: <T>(settings, builder) => PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
      builder: (context, child) => Ui(
        tokens: tokens,
        child: UiRoot(child: child!),
      ),
      home: _Page(picked: _picked, onPick: (modifier, to) => setState(() => _picked = {..._picked, modifier: to})),
    );
  }
}

class _Page extends StatelessWidget {
  const _Page({required this.picked, required this.onPick});

  final Map<String, String> picked;
  final void Function(String modifier, String context) onPick;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return SingleChildScrollView(
      padding: EdgeInsets.all(ui.space6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: ui.space6,
        children: [
          UiRow(
            gap: ui.space4,
            align: WrapCrossAlignment.center,
            children: [
              const UiText('flutter preview', variant: UiTextVariant.heading),
              for (final MapEntry(key: modifier, value: contexts) in UiTokens.modifiers.entries) ...[
                Caption(modifier),
                UiRow(
                  gap: ui.space1,
                  children: [
                    for (final c in contexts)
                      UiButton(
                        kind: picked[modifier] == c ? UiButtonKind.primary : UiButtonKind.secondary,
                        onPressed: () => onPick(modifier, c),
                        child: Text(c),
                      ),
                  ],
                ),
              ],
            ],
          ),
          for (final (group, sections) in _groups)
            UiDisclosure(
              initiallyOpen: true,
              summary: UiText(group, variant: UiTextVariant.heading),
              child: Padding(
                padding: EdgeInsets.only(top: ui.space4),
                child: UiStack(gap: ui.space6, children: [for (final (name, minWidth, build) in sections) _Frame(name, minWidth, build)]),
              ),
            ),
        ],
      ),
    );
  }
}

// a named sample in its own frame. one that needs more room than there is scrolls sideways
class _Frame extends StatelessWidget {
  const _Frame(this.name, this.minWidth, this.builder);

  final String name;
  final double minWidth;
  final WidgetBuilder builder;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return Figure(
      name,
      stretch: true,
      child: Container(
        decoration: BoxDecoration(border: Border.fromBorderSide(ui.borderDefault), borderRadius: BorderRadius.circular(ui.radiusLg)),
        clipBehavior: Clip.antiAlias,
        // its own canvas, as each group has in the react preview: the dot grid, if the system has one, starts at its corner
        child: UiRoot(
          child: LayoutBuilder(
            builder: (context, box) {
              final room = box.maxWidth - ui.space6 * 2;
              return SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                padding: EdgeInsets.all(ui.space6),
                child: SizedBox(
                  width: room > minWidth ? room : minWidth,
                  child: Builder(builder: builder),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
