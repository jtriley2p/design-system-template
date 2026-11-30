import 'package:flutter/widgets.dart';

import '../tokens.g.dart';
import 'card.dart';

/// a column's heading; `numeric` right-aligns it in tabular figures
class UiColumn {
  const UiColumn(this.label, {this.numeric = false});

  final String label;
  final bool numeric;
}

/// `rows` of cells under `columns`, as wide as it's given
class UiTable extends StatefulWidget {
  const UiTable({super.key, required this.columns, required this.rows});

  final List<UiColumn> columns;
  final List<List<Widget>> rows;

  @override
  State<UiTable> createState() => _UiTableState();
}

class _UiTableState extends State<UiTable> {
  int? _hover;

  @override
  Widget build(BuildContext context) {
    final ui = Ui.of(context), n = widget.columns.length;
    // in a card, the outer cells line up w its header
    final edge = context.findAncestorWidgetOfExactType<UiCard>() != null ? ui.space4 : ui.space3;
    Widget cell(int row, int col, Widget child) {
      final numeric = widget.columns[col].numeric;
      return MouseRegion(
        onEnter: (_) => setState(() => _hover = row),
        onExit: (_) => setState(() => _hover = _hover == row ? null : _hover),
        child: Container(
          padding: EdgeInsets.fromLTRB(col == 0 ? edge : ui.space3, ui.space2, col == n - 1 ? edge : ui.space3, ui.space2),
          alignment: numeric ? Alignment.centerRight : Alignment.centerLeft,
          child: DefaultTextStyle.merge(
            softWrap: false,
            style: numeric ? const TextStyle(fontFeatures: [FontFeature.tabularFigures()]) : null,
            child: child,
          ),
        ),
      );
    }

    return DefaultTextStyle.merge(
      style: TextStyle(fontSize: ui.fontSizeSm),
      child: Table(
        defaultColumnWidth: const IntrinsicColumnWidth(flex: 1),
        defaultVerticalAlignment: TableCellVerticalAlignment.middle,
        children: [
          TableRow(
            decoration: BoxDecoration(
              color: ui.componentTableHeaderBg,
              border: Border(bottom: ui.borderStrong),
            ),
            children: [
              for (final (j, column) in widget.columns.indexed)
                cell(-1, j, Text(column.label, style: ui.textLabel.copyWith(color: ui.componentTableHeaderText))),
            ],
          ),
          for (final (i, row) in widget.rows.indexed)
            TableRow(
              decoration: BoxDecoration(
                color: _hover == i ? ui.colorBgMuted : null,
                border: i == widget.rows.length - 1 ? null : Border(bottom: ui.borderDefault),
              ),
              children: [for (var j = 0; j < n; j++) cell(i, j, j < row.length ? row[j] : const SizedBox.shrink())],
            ),
        ],
      ),
    );
  }
}
