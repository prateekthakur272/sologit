import 'package:flutter/widgets.dart';
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/field.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/src/rust/api/git.dart' as rust;
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

const List<Color> kLaneColorsDark = [
  Color(0xFF6EE7B7), // Graphite Mint
  Color(0xFF60A5FA), // Sky Blue
  Color(0xFFC084FC), // Violet
  Color(0xFFFBBF24), // Amber
  Color(0xFFF87171), // Coral
  Color(0xFF22D3EE), // Cyan
  Color(0xFFF472B6), // Pink
  Color(0xFFA3E635), // Lime
  Color(0xFFFB923C), // Orange
  Color(0xFF34D399), // Emerald
];

const List<Color> kLaneColorsLight = [
  Color(0xFF059669), // Emerald
  Color(0xFF2563EB), // Royal Blue
  Color(0xFF7C3AED), // Purple
  Color(0xFFD97706), // Amber
  Color(0xFFDC2626), // Crimson
  Color(0xFF0891B2), // Teal
  Color(0xFFDB2777), // Magenta
  Color(0xFF65A30D), // Olive
  Color(0xFFEA580C), // Burnt Orange
  Color(0xFF0D9488), // Sea Green
];

Color laneColor(int index, {bool dark = true}) {
  final palette = dark ? kLaneColorsDark : kLaneColorsLight;
  return palette[index.abs() % palette.length];
}

/// Draws color-coded parallel rails, smooth merge curves, and commit nodes.
class GraphLanePainter extends CustomPainter {
  const GraphLanePainter({
    required this.row,
    required this.laneWidth,
    required this.dotRadius,
    required this.cutoutColor,
    this.dark = true,
  });

  final rust.GraphRowDto row;
  final double laneWidth;
  final double dotRadius;
  final Color cutoutColor;
  final bool dark;

  double _laneX(int lane) => lane * laneWidth + laneWidth * 0.5;

  @override
  void paint(Canvas canvas, Size size) {
    final cy = size.height * 0.5;

    for (final e in row.edges) {
      final paint = Paint()
        ..color = laneColor(e.colorIndex, dark: dark)
        ..strokeWidth = 2.1
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round;

      final xFrom = _laneX(e.fromLane);
      final xTo = _laneX(e.toLane);

      if (e.isPassThrough) {
        canvas.drawLine(Offset(xFrom, 0), Offset(xFrom, size.height), paint);
      } else if (e.isIncoming) {
        if (e.fromLane == e.toLane) {
          canvas.drawLine(Offset(xFrom, 0), Offset(xTo, cy), paint);
        } else {
          final path = Path()
            ..moveTo(xFrom, 0)
            ..cubicTo(xFrom, cy * 0.55, xTo, cy * 0.45, xTo, cy);
          canvas.drawPath(path, paint);
        }
      } else if (e.isOutgoing) {
        if (e.fromLane == e.toLane) {
          canvas.drawLine(Offset(xFrom, cy), Offset(xTo, size.height), paint);
        } else {
          final path = Path()
            ..moveTo(xFrom, cy)
            ..cubicTo(
              xFrom,
              cy + (size.height - cy) * 0.45,
              xTo,
              cy + (size.height - cy) * 0.55,
              xTo,
              size.height,
            );
          canvas.drawPath(path, paint);
        }
      }
    }

    final dotX = _laneX(row.lane);
    final c = laneColor(row.colorIndex, dark: dark);
    final isHead = row.commit.refs.any((r) => r.startsWith('HEAD'));
    final isMerge = row.commit.parentIds.length > 1;

    if (isHead) {
      // Soft halo around HEAD commit node.
      canvas.drawCircle(
        Offset(dotX, cy),
        dotRadius + 3.0,
        Paint()..color = c.withValues(alpha: 0.22),
      );
      canvas.drawCircle(Offset(dotX, cy), dotRadius + 0.5, Paint()..color = c);
      canvas.drawCircle(
        Offset(dotX, cy),
        dotRadius - 1.8,
        Paint()..color = cutoutColor,
      );
      canvas.drawCircle(Offset(dotX, cy), dotRadius - 2.6, Paint()..color = c);
    } else if (isMerge) {
      // Hollow double-ring for merge commits.
      canvas.drawCircle(Offset(dotX, cy), dotRadius + 0.5, Paint()..color = c);
      canvas.drawCircle(
        Offset(dotX, cy),
        dotRadius - 1.5,
        Paint()..color = cutoutColor,
      );
    } else {
      // Crisp solid commit node with thin background cutout ring.
      canvas.drawCircle(
        Offset(dotX, cy),
        dotRadius + 1.2,
        Paint()..color = cutoutColor,
      );
      canvas.drawCircle(Offset(dotX, cy), dotRadius, Paint()..color = c);
    }
  }

  @override
  bool shouldRepaint(GraphLanePainter old) =>
      old.row != row ||
      old.laneWidth != laneWidth ||
      old.cutoutColor != cutoutColor ||
      old.dark != dark;
}

/// Virtualized commit log paired with a `CustomPainter` lane column,
/// color-coded branch badges, live filter, and pagination.
class CommitGraphView extends StatefulWidget {
  const CommitGraphView({
    super.key,
    required this.page,
    required this.selectedCommitId,
    required this.onSelectCommit,
    this.onLoadMore,
  });

  final rust.CommitGraphPageDto? page;
  final String? selectedCommitId;
  final ValueChanged<String> onSelectCommit;
  final VoidCallback? onLoadMore;

  @override
  State<CommitGraphView> createState() => _CommitGraphViewState();
}

class _CommitGraphViewState extends State<CommitGraphView> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final allRows = widget.page?.rows ?? const [];
    final hasMore = widget.page?.hasMore ?? false;
    if (allRows.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: T(
            'No commits yet (empty repository).',
            color: p.muted,
            size: 12.5,
          ),
        ),
      );
    }

    final q = _query.trim().toLowerCase();
    final rows = q.isEmpty
        ? allRows
        : allRows.where((r) {
            final c = r.commit;
            return c.subject.toLowerCase().contains(q) ||
                c.authorName.toLowerCase().contains(q) ||
                c.shortId.toLowerCase().contains(q) ||
                c.refs.any((ref) => ref.toLowerCase().contains(q));
          }).toList();

    final maxLanes = (widget.page?.maxLanes ?? 1).clamp(1, 12);
    const laneW = 15.0;
    final graphW = maxLanes * laneW + 10;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.fromLTRB(10, 6, 10, 6),
          decoration: BoxDecoration(
            color: p.panel,
            border: Border(bottom: BorderSide(color: p.border)),
          ),
          child: Row(
            spacing: 6,
            children: [
              Expanded(
                child: Field(
                  value: _query,
                  onChange: (v) => setState(() => _query = v),
                  placeholder: 'Filter commits…',
                ),
              ),
              if (_query.isNotEmpty)
                IconBtn(
                  icon: Ic.close,
                  size: 13,
                  onClick: () => setState(() => _query = ''),
                ),
            ],
          ),
        ),
        Expanded(
          child: rows.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: T(
                      'No commits match "$_query".',
                      color: p.muted,
                      size: 12,
                    ),
                  ),
                )
              : ListView.builder(
                  itemCount: rows.length +
                      (q.isEmpty && hasMore && widget.onLoadMore != null
                          ? 1
                          : 0),
                  itemExtent: 46,
                  itemBuilder: (context, idx) {
                    if (idx >= rows.length) {
                      return Center(
                        child: Btn(
                          label: 'Load more commits',
                          onClick: widget.onLoadMore!,
                        ),
                      );
                    }
                    final row = rows[idx];
                    final c = row.commit;
                    final sel = c.id == widget.selectedCommitId;
                    final lc = laneColor(row.colorIndex, dark: p.dark);

                    return HoverBuilder(
                      cursor: SystemMouseCursors.click,
                      onTap: () => widget.onSelectCommit(c.id),
                      builder: (ctx, hov) => Container(
                        height: 46,
                        padding: const EdgeInsets.only(right: 10),
                        decoration: BoxDecoration(
                          color: sel
                              ? p.selected
                              : (hov ? p.hover : const Color(0x00000000)),
                          border: Border(
                            left: BorderSide(
                              color: sel ? lc : const Color(0x00000000),
                              width: 2.5,
                            ),
                            bottom: BorderSide(
                              color: p.border.withValues(alpha: 0.35),
                              width: 1,
                            ),
                          ),
                        ),
                        child: Row(
                          children: [
                            SizedBox(
                              width: graphW,
                              height: 46,
                              child: CustomPaint(
                                painter: GraphLanePainter(
                                  row: row,
                                  laneWidth: laneW,
                                  dotRadius: 4.5,
                                  cutoutColor: sel
                                      ? p.selected
                                      : (hov ? p.hover : p.bg),
                                  dark: p.dark,
                                ),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                spacing: 2,
                                children: [
                                  Text(
                                    c.subject.isEmpty
                                        ? '(no message)'
                                        : c.subject,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 12.2,
                                      height: 1.2,
                                      fontWeight: sel
                                          ? FontWeight.w600
                                          : FontWeight.w500,
                                      color: p.text,
                                      decoration: TextDecoration.none,
                                    ),
                                  ),
                                  Row(
                                    spacing: 6,
                                    children: [
                                      for (final r in c.refs.take(2))
                                        Flexible(
                                          flex: 0,
                                          child: ConstrainedBox(
                                            constraints: const BoxConstraints(
                                              maxWidth: 96,
                                            ),
                                            child: Container(
                                              padding:
                                                  const EdgeInsets.symmetric(
                                                    horizontal: 5,
                                                    vertical: 1.5,
                                                  ),
                                              decoration: BoxDecoration(
                                                color: lc.withValues(
                                                  alpha: p.dark ? 0.18 : 0.12,
                                                ),
                                                borderRadius:
                                                    BorderRadius.circular(3),
                                                border: Border.all(
                                                  color: lc.withValues(
                                                    alpha: 0.45,
                                                  ),
                                                  width: 0.8,
                                                ),
                                              ),
                                              child: Text(
                                                r,
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: TextStyle(
                                                  fontSize: 9.5,
                                                  height: 1.0,
                                                  fontWeight: FontWeight.w600,
                                                  color: lc,
                                                  decoration:
                                                      TextDecoration.none,
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                      Text(
                                        c.shortId,
                                        style: monoStyle(
                                          fontSize: 10,
                                          height: 1.0,
                                          color: p.muted,
                                        ).copyWith(
                                          decoration: TextDecoration.none,
                                        ),
                                      ),
                                      Expanded(
                                        child: Text(
                                          c.authorName,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: TextStyle(
                                            fontSize: 10.5,
                                            height: 1.0,
                                            color: p.muted,
                                            decoration: TextDecoration.none,
                                          ),
                                        ),
                                      ),
                                      Text(
                                        c.relativeTime,
                                        maxLines: 1,
                                        style: TextStyle(
                                          fontSize: 10,
                                          height: 1.0,
                                          color: p.muted,
                                          decoration: TextDecoration.none,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}
