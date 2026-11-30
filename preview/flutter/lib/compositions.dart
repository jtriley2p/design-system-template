// compositions: the widgets working together. sample content only, the same as the react preview's compositions.tsx.
import 'package:flutter/widgets.dart';
import 'package:ui/ui.dart';

import 'primitives.dart';

// --- chrome the samples share --------------------------------------------------------

class _Avatar extends StatelessWidget {
  const _Avatar(this.initials);

  final String initials;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), outline = ui.componentBadgeBorderWidth;
    return Container(
      width: 32,
      height: 32,
      alignment: Alignment.center,
      // outlined like a badge, when the system outlines those
      decoration: BoxDecoration(
        color: ui.colorAccentSubtle,
        border: outline > 0 ? Border.all(color: ui.colorAccentDefault, width: outline) : null,
        shape: BoxShape.circle,
      ),
      child: Text(initials, style: ui.textLabel),
    );
  }
}

// a page to go to, in a sidebar or a tab bar
class _NavButton extends StatelessWidget {
  const _NavButton(this.label, {required this.current, required this.onPressed, this.center = false});

  final String label;
  final bool current;
  final bool center;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return UiPressable(
      onPressed: onPressed,
      selected: current,
      radius: ui.radiusMd,
      builder: (context, states) => UiBox(
        padding: EdgeInsets.symmetric(vertical: ui.space2, horizontal: ui.space3),
        decoration: BoxDecoration(
          color: current ? ui.colorAccentSubtle : ui.colorBgMuted.withValues(alpha: states.contains(WidgetState.hovered) ? 1 : 0),
          borderRadius: BorderRadius.circular(ui.radiusMd),
        ),
        child: Text(
          label,
          textAlign: center ? TextAlign.center : TextAlign.start,
          style: ui.textLabel.copyWith(color: current ? ui.colorTextDefault : ui.colorTextMuted),
        ),
      ),
    );
  }
}

// a label over a figure, in a card
Widget _stat(UiTokens ui, double padding, List<Widget> children) => UiCard(
  fluid: true,
  flush: true,
  children: [
    Padding(
      padding: EdgeInsets.all(padding),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: ui.space1, children: children),
    ),
  ],
);

// a bar of a screen: the surface, w a rule on one side
Widget _bar(UiTokens ui, {required EdgeInsets padding, bool top = false, double? height, required Widget child}) => Container(
  height: height,
  padding: padding,
  decoration: BoxDecoration(
    color: ui.colorBgSurface,
    border: top ? Border(top: ui.borderDefault) : Border(bottom: ui.borderDefault),
  ),
  child: child,
);

// --- form ----------------------------------------------------------------------------

Widget _signIn(BuildContext context) => UiCard(
  header: const Text('Sign in'),
  children: [
    const UiField(
      label: 'Email',
      child: UiInput(placeholder: 'you@example.com', keyboardType: TextInputType.emailAddress),
    ),
    const UiField(label: 'Password', hint: 'At least 12 characters', child: UiInput(obscure: true)),
    Hold(true, (v, set) => UiCheckbox(value: v, onChanged: set, label: 'Keep me signed in')),
    UiButton(block: true, onPressed: () {}, child: const Text('Sign in')),
    UiButton(kind: UiButtonKind.quiet, block: true, onPressed: () {}, child: const Text('Forgot password?')),
  ],
);

Widget _basicInfo(BuildContext context) => UiCard(
  width: 352,
  header: const Row(
    children: [
      Expanded(child: Text('About you')),
      UiText('Step 1 of 3', variant: UiTextVariant.small, muted: true),
    ],
  ),
  footer: [
    UiButton(kind: UiButtonKind.quiet, onPressed: () {}, child: const Text('Back')),
    UiButton(onPressed: () {}, child: const Text('Continue')),
  ],
  children: [
    const UiField(
      label: 'Full name',
      child: UiInput(initialValue: 'Ada Lovelace'),
    ),
    UiField(
      label: 'Role',
      child: Hold('Design', (v, set) => UiSelect(items: const ['Design', 'Engineering', 'Product', 'Other'], value: v, onChanged: set)),
    ),
    UiField(
      label: 'Team size',
      child: Hold(
        '2 to 10',
        (v, set) => UiRow(
          gap: Ui.of(context).space4,
          children: [
            for (final size in const ['Just me', '2 to 10', '11 to 50', '51+']) UiRadio(value: size, group: v, onChanged: set, label: size),
          ],
        ),
      ),
    ),
    const UiField(label: 'What are you building?', hint: 'A sentence is plenty', child: UiInput(lines: 2)),
    Hold(false, (v, set) => UiToggle(value: v, onChanged: set, label: 'Email me product updates')),
  ],
);

class _Scheduler extends StatefulWidget {
  const _Scheduler();

  @override
  State<_Scheduler> createState() => _SchedulerState();
}

class _SchedulerState extends State<_Scheduler> {
  DateTime _day = today, _month = at(1);
  int _slot = 630;

  @override
  Widget build(BuildContext context) => UiCard(
    width: 544,
    header: const Row(
      children: [
        Expanded(child: Text('Book a session')),
        UiText('30 min', variant: UiTextVariant.small, muted: true),
      ],
    ),
    footer: [
      Expanded(child: UiText('${dateLabel(_day)} at ${uiFormatTime(_slot)}', variant: UiTextVariant.small, muted: true)),
      UiButton(onPressed: () {}, child: const Text('Confirm')),
    ],
    children: [
      UiGrid(
        children: [
          UiCalendar(
            compact: true,
            month: _month,
            onMonth: (m) => setState(() => _month = m),
            value: _day,
            onChanged: (d) => setState(() => _day = d),
            events: events,
            today: today,
          ),
          UiStack(
            children: [
              UiText(dateLabel(_day), variant: UiTextVariant.label),
              // 9:00 to 12:30
              UiTimeSlots(slots: [for (var i = 0; i < 8; i++) 540 + i * 30], value: _slot, onChanged: (s) => setState(() => _slot = s)),
            ],
          ),
        ],
      ),
    ],
  );
}

Widget _form(BuildContext context) => UiRow(
  children: [
    Figure('email + password', child: _signIn(context)),
    Figure('basic info', child: _basicInfo(context)),
    const Figure('scheduler', child: _Scheduler()),
  ],
);

// --- dashboard -----------------------------------------------------------------------

const _stats = [
  ('Revenue', r'$41.2K', '▲ 13.2% vs Oct', true),
  ('Signups', '375', '▲ 4.1% vs last week', true),
  ('Churn', '2.4%', '▲ 0.3 pts vs Oct', false),
  ('Open tickets', '18', '▼ 6 vs last week', true),
];

Widget _dashboard(BuildContext context) {
  final ui = Ui.of(context);
  return Container(
    decoration: BoxDecoration(
      border: Border.fromBorderSide(ui.borderDefault),
      borderRadius: BorderRadius.circular(ui.radiusLg),
      boxShadow: ui.shadowLg,
      color: ui.colorBgCanvas,
    ),
    clipBehavior: Clip.antiAlias,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _bar(
          ui,
          height: 52,
          padding: EdgeInsets.symmetric(horizontal: ui.space4),
          child: Row(
            spacing: ui.space4,
            children: [
              const UiText('Acme', variant: UiTextVariant.label),
              const SizedBox(
                width: 256,
                child: UiInput(icon: UiIcons.search, placeholder: 'Search', label: 'Search'),
              ),
              const Spacer(),
              UiButton(kind: UiButtonKind.secondary, onPressed: () {}, child: const Text('Export')),
              const _Avatar('AL'),
            ],
          ),
        ),
        Stack(
          children: [
            // the sidebar's surface, as tall as the page beside it
            Positioned(
              left: 0,
              top: 0,
              bottom: 0,
              width: 192,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: ui.colorBgSurface,
                  border: Border(right: ui.borderDefault),
                ),
              ),
            ),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 192,
                  padding: EdgeInsets.all(ui.space3),
                  child: Hold(
                    'Overview',
                    (page, go) => UiStack(
                      gap: ui.space1,
                      children: [
                        for (final p in const ['Overview', 'Reports', 'Customers', 'Settings']) _NavButton(p, current: p == page, onPressed: () => go(p)),
                      ],
                    ),
                  ),
                ),
                Expanded(
                  child: Padding(
                    padding: EdgeInsets.all(ui.space6),
                    child: UiStack(
                      children: [
                        UiGrid(
                          cols: 4,
                          children: [
                            for (final (label, value, delta, good) in _stats)
                              _stat(ui, ui.space4, [
                                UiText(label, variant: UiTextVariant.small, muted: true),
                                UiText(value, variant: UiTextVariant.heading),
                                UiText(delta, variant: UiTextVariant.small, color: good ? ui.colorStatusSuccess : ui.colorStatusDanger),
                              ]),
                          ],
                        ),
                        const UiGrid(
                          children: [
                            UiCard(
                              fluid: true,
                              header: Text('Revenue, last 12 months'),
                              children: [UiLineChart(title: 'Revenue, last 12 months', data: revenue, max: 50000, unit: ' USD', w: 440)],
                            ),
                            UiCard(
                              fluid: true,
                              header: Text('Signups by weekday'),
                              children: [UiBarChart(title: 'Signups by weekday', data: signups, max: 100, w: 440)],
                            ),
                          ],
                        ),
                        UiCard(fluid: true, flush: true, header: const Text('Recent orders'), children: [orders()]),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ],
    ),
  );
}

// --- mobile --------------------------------------------------------------------------

// a phone's screen: a header, what scrolls, & a bar along the bottom
Widget _phone(UiTokens ui, {required List<Widget> header, required Widget body, required Widget footer}) => Container(
  width: 320,
  height: 640,
  decoration: BoxDecoration(
    color: ui.colorBgCanvas,
    border: Border.fromBorderSide(ui.borderStrong),
    borderRadius: BorderRadius.circular(32),
    boxShadow: ui.shadowLg,
  ),
  clipBehavior: Clip.antiAlias,
  child: Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      _bar(
        ui,
        padding: EdgeInsets.fromLTRB(ui.space4, ui.space6, ui.space4, ui.space3),
        child: Row(spacing: ui.space3, children: header),
      ),
      Expanded(child: body),
      _bar(ui, top: true, padding: EdgeInsets.fromLTRB(ui.space3, ui.space2, ui.space3, ui.space4), child: footer),
    ],
  ),
);

Widget _titles(String title, String under, {UiTextVariant variant = UiTextVariant.label}) => Column(
  crossAxisAlignment: CrossAxisAlignment.start,
  children: [
    UiText(title, variant: variant),
    UiText(under, variant: UiTextVariant.small, muted: true),
  ],
);

const UiSeries _stepsWalked = [('M', 8200), ('T', 6400), ('W', 9100), ('T', 7300), ('F', 7482), ('S', 0), ('S', 0)];
const _activities = [('Morning run', '5.2 km', '31 min'), ('Cycling', '12.4 km', '42 min'), ('Yoga', 'Flexibility', '20 min')];

Widget _fitness(BuildContext context) {
  final ui = Ui.of(context);
  return _phone(
    ui,
    header: [
      Expanded(child: _titles('Today', dateLabel(today))),
      const _Avatar('AL'),
    ],
    body: SingleChildScrollView(
      padding: EdgeInsets.all(ui.space4),
      child: UiStack(
        children: [
          const Center(
            child: Stack(
              alignment: Alignment.center,
              children: [
                UiRing(title: '7,482 of 10,000 steps', value: 7482, max: 10000),
                Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    UiText('7,482', variant: UiTextVariant.display),
                    UiText('of 10,000 steps', variant: UiTextVariant.small, muted: true),
                  ],
                ),
              ],
            ),
          ),
          UiGrid(
            cols: 3,
            gap: ui.space2,
            children: [
              for (final (label, value) in const [('Energy', '412 kcal'), ('Distance', '5.6 km'), ('Active', '48 min')])
                _stat(ui, ui.space3, [UiText(label, variant: UiTextVariant.small, muted: true), Text(value)]),
            ],
          ),
          const UiCard(
            fluid: true,
            header: Text('Steps this week'),
            children: [UiBarChart(title: 'Steps this week', data: _stepsWalked, max: 10000, w: 256, h: 150, unit: ' steps')],
          ),
          UiCard(
            fluid: true,
            flush: true,
            header: const Text('Recent'),
            children: [
              for (final (i, (name, detail, time)) in _activities.indexed)
                Container(
                  margin: EdgeInsets.symmetric(horizontal: ui.space4),
                  padding: EdgeInsets.symmetric(vertical: ui.space2),
                  decoration: BoxDecoration(border: i == 0 ? null : Border(top: ui.borderDefault)),
                  child: Row(
                    spacing: ui.space3,
                    children: [
                      Expanded(child: _titles(name, detail, variant: UiTextVariant.body)),
                      UiText(time, variant: UiTextVariant.small, muted: true),
                    ],
                  ),
                ),
            ],
          ),
        ],
      ),
    ),
    footer: Hold(
      'Today',
      (tab, go) => Row(
        spacing: ui.space2,
        children: [
          for (final t in const ['Today', 'Activity', 'Profile'])
            Expanded(
              child: _NavButton(t, current: t == tab, center: true, onPressed: () => go(t)),
            ),
        ],
      ),
    ),
  );
}

class _Messenger extends StatefulWidget {
  const _Messenger();

  @override
  State<_Messenger> createState() => _MessengerState();
}

class _MessengerState extends State<_Messenger> {
  final _draft = TextEditingController();
  var _thread = [
    (false, 'Are we still on for the review at 2?'),
    (true, 'Yes. I just pushed the new tokens.'),
    (false, 'Nice, the dark theme looks much calmer.'),
    (true, 'Agreed. Shadows still need a pass though.'),
  ];

  void _send() {
    final text = _draft.text.trim();
    if (text.isEmpty) return;
    setState(() => _thread = [..._thread, (true, text)]);
    _draft.clear();
  }

  @override
  void dispose() {
    _draft.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return _phone(
      ui,
      header: [
        const _Avatar('GH'),
        Expanded(child: _titles('Grace Hopper', 'Active now')),
      ],
      // newest at the bottom, & that's where it starts
      body: SingleChildScrollView(
        reverse: true,
        padding: EdgeInsets.all(ui.space4),
        child: UiStack(
          gap: ui.space2,
          children: [
            Center(
              child: Text(
                'Today, 1:42 PM',
                style: TextStyle(color: ui.colorTextMuted, fontSize: ui.fontSizeXs),
              ),
            ),
            for (final (me, text) in _thread)
              Align(
                alignment: me ? Alignment.centerRight : Alignment.centerLeft,
                child: FractionallySizedBox(
                  widthFactor: 0.78,
                  alignment: me ? Alignment.centerRight : Alignment.centerLeft,
                  child: Align(
                    alignment: me ? Alignment.centerRight : Alignment.centerLeft,
                    child: Container(
                      padding: EdgeInsets.symmetric(vertical: ui.space2, horizontal: ui.space3),
                      decoration: BoxDecoration(
                        color: me ? ui.colorAccentDefault : ui.colorBgSurface,
                        border: me ? null : Border.fromBorderSide(ui.borderDefault),
                        borderRadius: BorderRadius.circular(ui.radiusLg),
                        boxShadow: me ? ui.componentButtonShadow : null,
                      ),
                      child: Text(text, style: TextStyle(color: me ? ui.colorTextOnAccent : null)),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
      footer: Row(
        spacing: ui.space2,
        children: [
          Expanded(
            child: UiInput(controller: _draft, placeholder: 'Message', label: 'Message', onSubmitted: (_) => _send()),
          ),
          UiIconButton(icon: UiIcons.send, label: 'Send', primary: true, onPressed: _send),
        ],
      ),
    );
  }
}

Widget _mobile(BuildContext context) => UiRow(
  children: [
    Figure('fitness tracker', child: _fitness(context)),
    const Figure('messenger', child: _Messenger()),
  ],
);

final List<Section> compositions = [('form', 0, _form), ('dashboard', 928, _dashboard), ('mobile', 0, _mobile)];
