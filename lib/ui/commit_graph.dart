import 'package:flutter/widgets.dart';
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/context_menu.dart';
import 'package:sologit/components/field.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/platform/platform.dart';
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
    this.onCherryPick,
    this.onRevert,
    this.onCreateTag,
    this.onRebaseOnto,
    this.onTimeTravel,
    this.onBranchFromCommit,
    this.onResetToCommit,
    this.showGraph = true,
  });

  final rust.CommitGraphPageDto? page;
  final String? selectedCommitId;
  final ValueChanged<String> onSelectCommit;
  final VoidCallback? onLoadMore;
  final ValueChanged<String>? onCherryPick;
  final ValueChanged<String>? onRevert;
  final ValueChanged<String>? onCreateTag;
  final ValueChanged<String>? onRebaseOnto;
  final void Function(String commitId, String mode)? onTimeTravel;
  final ValueChanged<String>? onBranchFromCommit;
  final void Function(String commitId, String mode)? onResetToCommit;
  final bool showGraph;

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
    final graphW = widget.showGraph ? (maxLanes * laneW + 10) : 0.0;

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
                  itemExtent: 58,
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

                    return _CommitRowWithMenu(
                      row: row,
                      selected: sel,
                      showGraph: widget.showGraph,
                      graphW: graphW,
                      laneW: laneW,
                      onSelect: () => widget.onSelectCommit(c.id),
                      onCherryPick: widget.onCherryPick != null
                          ? () => widget.onCherryPick!(c.id)
                          : null,
                      onRevert: widget.onRevert != null
                          ? () => widget.onRevert!(c.id)
                          : null,
                      onCreateTag: widget.onCreateTag != null
                          ? () => widget.onCreateTag!(c.id)
                          : null,
                      onRebaseOnto: widget.onRebaseOnto != null
                          ? () => widget.onRebaseOnto!(c.id)
                          : null,
                      onTimeTravel: widget.onTimeTravel != null
                          ? (mode) => widget.onTimeTravel!(c.id, mode)
                          : null,
                      onBranchFromCommit: widget.onBranchFromCommit != null
                          ? () => widget.onBranchFromCommit!(c.id)
                          : null,
                      onResetToCommit: widget.onResetToCommit != null
                          ? (mode) => widget.onResetToCommit!(c.id, mode)
                          : null,
                    );
                  },
                ),
        ),
      ],
    );
  }
}

String _initials(String name) {
  final parts = name.trim().split(RegExp(r'\s+'));
  if (parts.isEmpty || parts.first.isEmpty) return '?';
  if (parts.length == 1) return parts.first[0].toUpperCase();
  return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
}

class _CommitRowWithMenu extends StatefulWidget {
  const _CommitRowWithMenu({
    required this.row,
    required this.selected,
    required this.showGraph,
    required this.graphW,
    required this.laneW,
    required this.onSelect,
    this.onCherryPick,
    this.onRevert,
    this.onCreateTag,
    this.onRebaseOnto,
    this.onTimeTravel,
    this.onBranchFromCommit,
    this.onResetToCommit,
  });

  final rust.GraphRowDto row;
  final bool selected;
  final bool showGraph;
  final double graphW;
  final double laneW;
  final VoidCallback onSelect;
  final VoidCallback? onCherryPick;
  final VoidCallback? onRevert;
  final VoidCallback? onCreateTag;
  final VoidCallback? onRebaseOnto;
  final ValueChanged<String>? onTimeTravel;
  final VoidCallback? onBranchFromCommit;
  final ValueChanged<String>? onResetToCommit;

  @override
  State<_CommitRowWithMenu> createState() => _CommitRowWithMenuState();
}

class _CommitRowWithMenuState extends State<_CommitRowWithMenu> {
  bool _menuOpen = false;
  Offset? _menuPos;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final row = widget.row;
    final c = row.commit;
    final sel = widget.selected;
    final lc = laneColor(row.colorIndex, dark: p.dark);

    return Stack(
      children: [
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onSecondaryTapDown: (d) => setState(() {
            _menuPos = d.globalPosition;
            _menuOpen = true;
          }),
          child: HoverBuilder(
            cursor: SystemMouseCursors.click,
            onTap: widget.onSelect,
            builder: (ctx, hov) => Container(
              height: 58,
              padding: EdgeInsets.only(
                left: widget.showGraph ? 0 : 12,
                right: 12,
              ),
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
                  if (widget.showGraph) ...[
                    SizedBox(
                      width: widget.graphW,
                      height: 58,
                      child: CustomPaint(
                        painter: GraphLanePainter(
                          row: row,
                          laneWidth: widget.laneW,
                          dotRadius: 4.5,
                          cutoutColor: sel
                              ? p.selected
                              : (hov ? p.hover : p.bg),
                          dark: p.dark,
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                  ],
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 3,
                      children: [
                        Row(
                          spacing: 6,
                          children: [
                            Expanded(
                              child: Text(
                                c.subject.isEmpty ? '(no message)' : c.subject,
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
                            ),
                            if (c.parentIds.length > 1)
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 4,
                                  vertical: 1.5,
                                ),
                                decoration: BoxDecoration(
                                  color: p.muted.withValues(alpha: 0.16),
                                  borderRadius: BorderRadius.circular(3),
                                ),
                                child: Text(
                                  'MERGE',
                                  style: TextStyle(
                                    fontSize: 8.5,
                                    height: 1.0,
                                    fontWeight: FontWeight.w700,
                                    color: p.muted,
                                    decoration: TextDecoration.none,
                                  ),
                                ),
                              ),
                          ],
                        ),
                        if (c.body.trim().isNotEmpty)
                          Text(
                            c.body.trim().split('\n').first,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 10.5,
                              height: 1.15,
                              color: p.muted.withValues(alpha: 0.85),
                              decoration: TextDecoration.none,
                            ),
                          ),
                        Row(
                          spacing: 5,
                          children: [
                            for (final r in c.refs.take(2))
                              Flexible(
                                flex: 0,
                                child: ConstrainedBox(
                                  constraints: const BoxConstraints(
                                    maxWidth: 96,
                                  ),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 5,
                                      vertical: 1.5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: lc.withValues(
                                        alpha: p.dark ? 0.18 : 0.12,
                                      ),
                                      borderRadius: BorderRadius.circular(3),
                                      border: Border.all(
                                        color: lc.withValues(alpha: 0.45),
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
                                        decoration: TextDecoration.none,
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
                              ).copyWith(decoration: TextDecoration.none),
                            ),
                            Container(
                              width: 15,
                              height: 15,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: lc.withValues(alpha: 0.2),
                              ),
                              child: Text(
                                _initials(c.authorName),
                                style: TextStyle(
                                  fontSize: 7.5,
                                  height: 1.0,
                                  fontWeight: FontWeight.w700,
                                  color: lc,
                                  decoration: TextDecoration.none,
                                ),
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
          ),
        ),
        ContextMenu(
          open: _menuOpen,
          position: _menuPos,
          onDismiss: () => setState(() => _menuOpen = false),
          items: [
            MenuItem(
              'Copy Commit SHA',
              icon: Ic.copy,
              action: () => Platform.copy(c.id),
            ),
            MenuItem(
              'Copy Short SHA (${c.shortId})',
              icon: Ic.code,
              action: () => Platform.copy(c.shortId),
            ),
            MenuItem(
              'Copy Commit Message',
              icon: Ic.edit,
              action: () => Platform.copy(c.subject),
            ),
            if (widget.onCherryPick != null || widget.onRevert != null)
              const MenuItem(null),
            if (widget.onCherryPick != null)
              MenuItem(
                'Cherry-pick Commit',
                icon: Ic.commit,
                action: widget.onCherryPick!,
              ),
            if (widget.onRevert != null)
              MenuItem(
                'Revert Commit',
                icon: Ic.history,
                action: widget.onRevert!,
              ),
            if (widget.onCreateTag != null)
              MenuItem(
                'Create Tag Here…',
                icon: Ic.tag,
                action: widget.onCreateTag!,
              ),
            if (widget.onRebaseOnto != null)
              MenuItem(
                'Rebase Current Branch Here',
                icon: Ic.branch,
                action: widget.onRebaseOnto!,
              ),
            if (widget.onTimeTravel != null ||
                widget.onBranchFromCommit != null ||
                widget.onResetToCommit != null) ...[
              const MenuItem(null),
              MenuItem(
                'Time Travel',
                icon: Ic.history,
                submenu: [
                  if (widget.onTimeTravel != null)
                    MenuItem(
                      'Detach HEAD Here',
                      icon: Ic.history,
                      action: () => widget.onTimeTravel!('detach'),
                    ),
                  if (widget.onBranchFromCommit != null)
                    MenuItem(
                      'Branch from Here…',
                      icon: Ic.branch,
                      action: widget.onBranchFromCommit!,
                    ),
                  if (widget.onTimeTravel != null)
                    MenuItem(
                      'Keep Reset Here',
                      icon: Ic.history,
                      action: () => widget.onTimeTravel!('keep'),
                    ),
                  if (widget.onResetToCommit != null &&
                      (widget.onTimeTravel != null ||
                          widget.onBranchFromCommit != null))
                    const MenuItem(null),
                  if (widget.onResetToCommit != null) ...[
                    MenuItem(
                      'Reset Branch (Soft)',
                      icon: Ic.history,
                      action: () => widget.onResetToCommit!('soft'),
                    ),
                    MenuItem(
                      'Reset Branch (Mixed)',
                      icon: Ic.history,
                      action: () => widget.onResetToCommit!('mixed'),
                    ),
                    MenuItem(
                      'Reset Branch (Hard)…',
                      icon: Ic.warning,
                      danger: true,
                      action: () => widget.onResetToCommit!('hard'),
                    ),
                  ],
                ],
              ),
            ],
          ],
        ),
      ],
    );
  }
}
