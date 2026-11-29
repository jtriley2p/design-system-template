// the template's widgets w sample content. the same samples as the react preview's primitives.tsx.
import 'package:flutter/widgets.dart';
import 'package:ui/ui.dart';

/// a named sample: its name, the least width it needs & its content
typedef Section = (String name, double minWidth, WidgetBuilder build);

// --- demo layout ---------------------------------------------------------------------

class Caption extends StatelessWidget {
  const Caption(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    return Text(text, style: ui.textLabel.copyWith(color: ui.colorTextMuted));
  }
}

/// a sample under its caption. `stretch` gives it the figure's whole width, `width` fixes that
class Figure extends StatelessWidget {
  const Figure(this.caption, {super.key, this.width, this.stretch = false, required this.child});

  final String caption;
  final double? width;
  final bool stretch;
  final Widget child;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: width,
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: stretch || width != null ? CrossAxisAlignment.stretch : CrossAxisAlignment.start,
      spacing: Ui.of(context).space2,
      children: [Caption(caption), child],
    ),
  );
}

/// keeps a value for a sample that needs one
class Hold<T> extends StatefulWidget {
  const Hold(this.initial, this.builder, {super.key});

  final T initial;
  final Widget Function(T value, ValueChanged<T> set) builder;

  @override
  State<Hold<T>> createState() => _HoldState<T>();
}

class _HoldState<T> extends State<Hold<T>> {
  late T _value = widget.initial;

  @override
  Widget build(BuildContext context) => widget.builder(_value, (v) => setState(() => _value = v));
}

// rows of cells in columns as wide as their widest cell
class _Matrix extends StatelessWidget {
  const _Matrix(this.rows);

  final List<List<Widget>> rows;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    // a table given more width than it needs spreads its columns: the Align keeps them tight
    return Align(
      alignment: Alignment.topLeft,
      child: Table(
        defaultColumnWidth: const IntrinsicColumnWidth(),
        children: [
          for (final row in rows)
            TableRow(
              children: [
                for (final cell in row)
                  Padding(
                    padding: EdgeInsets.only(right: ui.space6, bottom: ui.space4),
                    child: Align(alignment: Alignment.topLeft, child: cell),
                  ),
              ],
            ),
        ],
      ),
    );
  }
}

// --- temporal sample: one fixed month, so the preview never shifts under you ---------

/// a day of november 2026, at an hour of it (10.5 is 10:30)
DateTime at(int day, [double hour = 0]) => DateTime(2026, 11, day, hour.floor(), ((hour % 1) * 60).round());
final today = at(27);
final _week = [for (var d = 22; d <= 28; d++) at(d)];
const _sample = [
  (3, 10.0, 1.0, 'Kickoff'),
  (9, 9.0, 1.0, 'Standup'),
  (9, 14.0, 1.0, 'Interview'),
  (12, 11.0, 2.0, 'Offsite'),
  (18, 15.0, 1.0, 'Retro'),
  (23, 9.0, 1.0, 'Standup'),
  (23, 13.0, 1.5, 'Design review'),
  (24, 10.0, 2.0, 'Workshop'),
  (25, 9.0, 1.0, 'Standup'),
  (25, 15.0, 1.0, '1:1'),
  (26, 11.0, 1.5, 'Lunch & learn'),
  (27, 9.0, 1.0, 'Standup'),
  (27, 10.5, 1.5, 'Roadmap'),
  (27, 14.0, 2.0, 'Focus time'),
];
final events = [for (final (day, start, hours, title) in _sample) UiCalEvent(start: at(day, start), end: at(day, start + hours), title: title)];
String dateLabel(DateTime d) => uiFormatDate('MMMEd', d);

// --- sections ------------------------------------------------------------------------

Widget _cards(BuildContext context) => UiRow(
  children: [
    const UiCard(children: [UiText('A card holds one idea. This one is body only.', muted: true)]),
    const UiCard(header: Text('Weekly summary'), children: [UiText('A header names what the body is about.', muted: true)]),
    UiCard(
      header: const Text('Invite teammates'),
      footer: [
        UiButton(kind: UiButtonKind.quiet, onPressed: () {}, child: const Text('Cancel')),
        UiButton(onPressed: () {}, child: const Text('Send invites')),
      ],
      children: const [UiText('A footer carries the actions for the card.', muted: true)],
    ),
  ],
);

const _buttons = [
  (UiButtonKind.primary, 'primary', 'Save changes'),
  (UiButtonKind.secondary, 'secondary', 'Export'),
  (UiButtonKind.quiet, 'de-emphasized', 'Skip for now'),
  (UiButtonKind.warning, 'warning', 'Override limit'),
  (UiButtonKind.danger, 'destructive', 'Delete project'),
];
Widget _buttonKinds(BuildContext context) => _Matrix([
  [for (final (_, name, _) in _buttons) Caption(name)],
  [for (final (kind, _, label) in _buttons) UiButton(kind: kind, onPressed: () {}, child: Text(label))],
  [for (final (kind, _, label) in _buttons) UiButton(kind: kind, onPressed: null, child: Text(label))],
]);

// a control in each state: as it is, disabled (`off`) & w an error (`bad`)
typedef _Control = (String name, Widget Function(bool off, bool bad) build);
Widget _states(List<_Control> controls) => _Matrix([
  [const SizedBox.shrink(), for (final (name, _) in controls) Caption(name)],
  for (final state in const ['default', 'disabled', 'error'])
    [Caption(state), for (final (_, build) in controls) SizedBox(width: 200, child: build(state == 'disabled', state == 'error'))],
]);

Widget _inputs(BuildContext context) => _states([
  (
    'text',
    (off, bad) => UiField(
      label: 'Name',
      error: bad ? 'Enter your name' : null,
      child: UiInput(placeholder: 'Full name', initialValue: bad ? '' : 'Ada Lovelace', enabled: !off),
    ),
  ),
  (
    'textfield',
    (off, bad) => UiField(
      label: 'Notes',
      error: bad ? 'Keep it under 80 characters' : null,
      child: UiInput(lines: 2, initialValue: 'Ships Friday.', enabled: !off),
    ),
  ),
  (
    'number',
    (off, bad) => UiField(
      label: 'Seats',
      error: bad ? 'At least 1 seat' : null,
      child: UiInput(keyboardType: TextInputType.number, initialValue: bad ? '0' : '5', enabled: !off),
    ),
  ),
]);

Widget _interactive(BuildContext context) => _states([
  (
    'checkbox',
    (off, bad) => UiField(
      error: bad ? 'Accept to continue' : null,
      child: Hold(!bad, (v, set) => UiCheckbox(value: v, onChanged: off ? null : set, label: 'Accept terms')),
    ),
  ),
  (
    'radio',
    (off, bad) => UiField(
      error: bad ? 'Pick a plan' : null,
      child: Hold<String?>(
        bad ? null : 'Monthly',
        (v, set) => UiStack(
          gap: Ui.of(context).space1,
          align: CrossAxisAlignment.start,
          children: [
            for (final plan in const ['Monthly', 'Yearly']) UiRadio(value: plan, group: v, onChanged: off ? null : set, label: plan),
          ],
        ),
      ),
    ),
  ),
  (
    'range slider',
    (off, bad) => UiField(
      label: 'Volume',
      error: bad ? 'Too loud for this room' : null,
      child: Hold<double>(bad ? 95 : 60, (v, set) => UiRange(value: v, onChanged: off ? null : set)),
    ),
  ),
  (
    'toggle',
    (off, bad) => UiField(
      error: bad ? 'Required for alerts' : null,
      child: Hold(!bad, (v, set) => UiToggle(value: v, onChanged: off ? null : set, label: 'Notifications')),
    ),
  ),
]);

Widget _toasts(BuildContext context) => UiRow(
  children: [
    UiToast(tone: UiTone.info, title: 'Changes saved', body: 'Your profile is up to date.', onClose: () {}),
    UiToast(tone: UiTone.warning, title: 'Storage almost full', body: 'You have used 92% of your plan.', onClose: () {}),
    UiToast(tone: UiTone.error, title: 'Upload failed', body: 'The file is larger than 25 MB.', onClose: () {}),
  ],
);

const _tabs = [
  UiListItem('Overview', Text('A summary of what changed this week.')),
  UiListItem('Activity', Text('Every edit, newest first.')),
  UiListItem('Settings', Text('Who can see and change this project.')),
];
const _steps = [
  ('Create a workspace', ['Name it', 'Pick a region']),
  ('Invite your team', ['Add emails', 'Set roles']),
  ('Connect a repo', ['Authorize', 'Choose a branch']),
];
Widget _lists(BuildContext context) {
  Widget flat(bool ordered) => UiList(ordered: ordered, children: [for (final (step, _) in _steps) Text(step)]);
  Widget nested(bool ordered) => UiList(
    ordered: ordered,
    children: [
      for (final (i, (step, subs)) in _steps.indexed)
        UiDisclosure(
          summary: Text(step),
          initiallyOpen: i == 0,
          child: UiList(ordered: ordered, children: [for (final s in subs) Text(s)]),
        ),
    ],
  );
  return UiStack(
    children: [
      UiRow(
        children: [
          const Figure('tabs', width: 256, child: UiTabs(items: _tabs)),
          Figure('ordered', width: 256, child: flat(true)),
          Figure('unordered', width: 256, child: flat(false)),
        ],
      ),
      UiRow(
        children: [
          const Figure('tabs, collapsible', width: 256, child: UiAccordion(items: _tabs)),
          Figure('ordered, collapsible', width: 256, child: nested(true)),
          Figure('unordered, collapsible', width: 256, child: nested(false)),
        ],
      ),
    ],
  );
}

class _Temporal extends StatefulWidget {
  const _Temporal();

  @override
  State<_Temporal> createState() => _TemporalState();
}

class _TemporalState extends State<_Temporal> {
  DateTime _day = today, _month = at(1);
  int _menu = 570, _wheel = 570;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context);
    Widget pair(String name, Widget desktop, Widget mobile, {bool stretch = true}) => Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: ui.space6,
      children: [
        Expanded(
          child: Figure('$name, desktop', stretch: stretch, child: desktop),
        ),
        Figure(
          '$name, mobile',
          width: 280,
          child: stretch ? mobile : Align(alignment: Alignment.topLeft, child: mobile),
        ),
      ],
    );
    Widget calendar({required bool compact}) => UiCalendar(
      compact: compact,
      month: _month,
      onMonth: (m) => setState(() => _month = m),
      value: _day,
      onChanged: (d) => setState(() => _day = d),
      events: events,
      today: today,
    );
    return UiStack(
      children: [
        pair('monthly', calendar(compact: false), calendar(compact: true)),
        pair(
          'weekly',
          UiTimeGrid(days: _week, events: events, today: today),
          UiAgenda(days: _week, value: _day, onChanged: (d) => setState(() => _day = d), events: events, today: today),
        ),
        pair('daily', UiTimeGrid(days: [today], events: events, today: today), UiAgenda(days: _week, value: today, events: events, today: today)),
        pair(
          'time picker',
          stretch: false,
          UiTimeMenu(label: 'Start time', value: _menu, onChanged: (v) => setState(() => _menu = v)),
          UiTimeWheel(value: _wheel, onChanged: (v) => setState(() => _wheel = v)),
        ),
      ],
    );
  }
}

const _orders = [
  ('#1042', 'Ada Lovelace', 'Paid', r'$1,280.00'),
  ('#1041', 'Grace Hopper', 'Pending', r'$420.00'),
  ('#1040', 'Alan Turing', 'Paid', r'$96.50'),
  ('#1039', 'Katherine Johnson', 'Paid', r'$2,310.00'),
];
Widget orders() => UiTable(
  columns: const [UiColumn('Order'), UiColumn('Customer'), UiColumn('Status'), UiColumn('Amount', numeric: true)],
  rows: [
    for (final (id, customer, status, amount) in _orders)
      [Text(id), Text(customer), UiBadge(status, tone: status == 'Paid' ? UiTone.success : null), Text(amount)],
  ],
);
const UiSeries signups = [('Mon', 42), ('Tue', 58), ('Wed', 71), ('Thu', 64), ('Fri', 86), ('Sat', 30), ('Sun', 24)];
const UiSeries revenue = [
  ('Dec', 21400),
  ('Jan', 19800),
  ('Feb', 23100),
  ('Mar', 26500),
  ('Apr', 25200),
  ('May', 29800),
  ('Jun', 31200),
  ('Jul', 30100),
  ('Aug', 34600),
  ('Sep', 37900),
  ('Oct', 36400),
  ('Nov', 41200),
];
const _hubs = {0: 'api', 6: 'db', 11: 'web'};
final _services = [for (var i = 0; i < 16; i++) UiGraphNode(_hubs[i] ?? 'service $i', hub: _hubs.containsKey(i))];
const _depends = [
  (0, 1),
  (0, 2),
  (0, 3),
  (0, 4),
  (0, 5),
  (6, 7),
  (6, 8),
  (6, 9),
  (6, 10),
  (11, 12),
  (11, 13),
  (11, 14),
  (11, 15),
  (0, 6),
  (6, 11),
  (0, 11),
  (3, 8),
  (13, 9),
];

Widget _data(BuildContext context) {
  Widget chart(String caption, String title, Widget child) => Expanded(
    child: Figure(
      caption,
      stretch: true,
      child: UiCard(fluid: true, header: Text(title), children: [child]),
    ),
  );
  return UiStack(
    children: [
      Figure('table', stretch: true, child: UiCard(fluid: true, flush: true, children: [orders()])),
      Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: Ui.of(context).space6,
        children: [
          chart('bar chart', 'Signups by weekday', const UiBarChart(title: 'Signups by weekday', data: signups, max: 100)),
          chart('line chart', 'Revenue, last 12 months', const UiLineChart(title: 'Revenue, last 12 months', data: revenue, max: 50000, unit: ' USD')),
          chart('force-directed graph', 'Service dependencies', UiGraph(title: 'Service dependencies', nodes: _services, links: _depends)),
        ],
      ),
    ],
  );
}

final List<Section> primitives = [
  ('cards', 0, _cards),
  ('buttons', 0, _buttonKinds),
  ('inputs', 0, _inputs),
  ('interactive', 0, _interactive),
  ('toast', 0, _toasts),
  ('lists', 0, _lists),
  ('temporal', 760, (_) => const _Temporal()),
  ('data', 760, _data),
];

// --- details -------------------------------------------------------------------------

Widget _surfaces(BuildContext context) {
  final ui = Ui.of(context);
  return UiRow(
    children: [
      for (final (name, shadow) in [('flat', null), ('sm', ui.shadowSm), ('md', ui.shadowMd), ('lg', ui.shadowLg)])
        Figure(
          name,
          child: Container(width: 160, height: 96, decoration: uiSurface(ui, shadow: shadow)),
        ),
    ],
  );
}

// every resolved icon, incl. roles no widget uses yet
Widget _icons(BuildContext context) => UiRow(
  children: [
    for (final icon in UiIcons.values) Column(mainAxisSize: MainAxisSize.min, spacing: Ui.of(context).space2, children: [UiIcon(icon), Caption(icon.name)]),
  ],
);

final List<Section> details = [('surfaces', 0, _surfaces), ('icons', 0, _icons)];
