import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show SelectionArea;
import 'package:sologit/components/layout.dart';
import 'package:sologit/components/segmented.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/src/rust/api/git.dart' as rust;
import 'package:sologit/theme/theme.dart';

class _FlatRow {
  const _FlatRow.hunk(this.header)
    : kind = 'header',
      left = null,
      right = null;
  const _FlatRow.line(this.kind, this.left, this.right) : header = null;

  final String? header;
  final String kind;
  final rust.DiffLineDto? left;
  final rust.DiffLineDto? right;
}

/// Virtualized diff viewer supporting Unified and Side-by-Side modes.
class DiffViewer extends StatelessWidget {
  const DiffViewer({
    super.key,
    required this.diff,
    required this.loading,
    required this.sideBySide,
    required this.showLineNumbers,
    required this.onToggleSideBySide,
  });

  final rust.DiffResultDto? diff;
  final bool loading;
  final bool sideBySide;
  final bool showLineNumbers;
  final ValueChanged<bool> onToggleSideBySide;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final d = diff;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PanelHeader(
          title: d == null ? 'Diff' : d.path,
          trailing: [
            if (d != null && !d.isBinary && !d.isTooLarge) ...[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: p.ok.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(4),
                  border: Border.all(color: p.ok.withValues(alpha: 0.3)),
                ),
                child: Text(
                  '+${d.additions}',
                  style: monoStyle(
                    fontSize: 10.5,
                    height: 1.0,
                    fontWeight: FontWeight.w600,
                    color: p.ok,
                  ).copyWith(decoration: TextDecoration.none),
                ),
              ),
              const SizedBox(width: 5),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: p.err.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(4),
                  border: Border.all(color: p.err.withValues(alpha: 0.3)),
                ),
                child: Text(
                  '−${d.deletions}',
                  style: monoStyle(
                    fontSize: 10.5,
                    height: 1.0,
                    fontWeight: FontWeight.w600,
                    color: p.err,
                  ).copyWith(decoration: TextDecoration.none),
                ),
              ),
              const SizedBox(width: 10),
            ],
            Segmented(
              options: const ['Unified', 'Side by Side'],
              selected: sideBySide ? 'Side by Side' : 'Unified',
              onSelect: (v) => onToggleSideBySide(v == 'Side by Side'),
            ),
          ],
        ),
        Expanded(child: _body(context, p, d)),
      ],
    );
  }

  Widget _body(BuildContext context, Pal p, rust.DiffResultDto? d) {
    if (loading) {
      return Center(child: T('Loading diff…', color: p.muted, size: 12.5));
    }
    if (d == null) {
      return Center(
        child: T(
          'Select a file or commit to inspect its diff.',
          color: p.muted,
          size: 12.5,
        ),
      );
    }
    if (d.isBinary) {
      return Center(
        child: T(
          'Binary file — diff preview unavailable.',
          color: p.muted,
          size: 12.5,
        ),
      );
    }
    if (d.isTooLarge) {
      return Center(
        child: T(
          'Diff is too large to render (>1 MB or >5,000 lines).',
          color: p.warn,
          size: 12.5,
        ),
      );
    }
    if (d.hunks.isEmpty) {
      return Center(
        child: T('No textual differences.', color: p.muted, size: 12.5),
      );
    }

    final rows = sideBySide ? _flattenSideBySide(d) : _flattenUnified(d);

    return SelectionArea(
      child: ListView.builder(
        itemCount: rows.length,
        itemBuilder: (context, i) {
          final r = rows[i];
          if (r.header != null) {
            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
              color: p.panel,
              child: T(r.header!, mono: true, size: 11.5, color: p.syntaxKey),
            );
          }
          if (sideBySide) {
            return Row(
              children: [
                Expanded(child: _diffCell(p, r.left, isLeft: true)),
                Container(width: 1, height: 22, color: p.border),
                Expanded(child: _diffCell(p, r.right, isLeft: false)),
              ],
            );
          }
          return _unifiedLine(p, r.left!);
        },
      ),
    );
  }

  List<_FlatRow> _flattenUnified(rust.DiffResultDto d) {
    final out = <_FlatRow>[];
    for (final h in d.hunks) {
      out.add(_FlatRow.hunk(h.header));
      for (final l in h.lines) {
        out.add(_FlatRow.line(l.kind, l, null));
      }
    }
    return out;
  }

  List<_FlatRow> _flattenSideBySide(rust.DiffResultDto d) {
    final out = <_FlatRow>[];
    for (final h in d.hunks) {
      out.add(_FlatRow.hunk(h.header));
      final lines = h.lines;
      var i = 0;
      while (i < lines.length) {
        final l = lines[i];
        if (l.kind == 'context' || l.kind == 'header') {
          out.add(_FlatRow.line(l.kind, l, l));
          i++;
        } else if (l.kind == 'deleted') {
          final next = i + 1 < lines.length ? lines[i + 1] : null;
          if (next != null && next.kind == 'added') {
            out.add(_FlatRow.line('pair', l, next));
            i += 2;
          } else {
            out.add(_FlatRow.line('deleted', l, null));
            i++;
          }
        } else {
          out.add(_FlatRow.line('added', null, l));
          i++;
        }
      }
    }
    return out;
  }

  Widget _unifiedLine(Pal p, rust.DiffLineDto l) {
    final bg = switch (l.kind) {
      'added' => p.diffAdd,
      'deleted' => p.diffDel,
      _ => const Color(0x00000000),
    };
    final prefix = switch (l.kind) {
      'added' => '+',
      'deleted' => '-',
      _ => ' ',
    };
    final fg = switch (l.kind) {
      'added' => p.ok,
      'deleted' => p.err,
      _ => p.text,
    };
    return Container(
      color: bg,
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 1),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (showLineNumbers) ...[
            SizedBox(
              width: 38,
              child: Text(
                l.oldLine?.toString() ?? '',
                textAlign: TextAlign.right,
                style: monoStyle(fontSize: 11, color: p.muted),
              ),
            ),
            const SizedBox(width: 6),
            SizedBox(
              width: 38,
              child: Text(
                l.newLine?.toString() ?? '',
                textAlign: TextAlign.right,
                style: monoStyle(fontSize: 11, color: p.muted),
              ),
            ),
            const SizedBox(width: 8),
          ],
          Text(prefix, style: monoStyle(fontSize: 12, color: fg)),
          const SizedBox(width: 4),
          Expanded(
            child: Text(
              l.content,
              style: monoStyle(fontSize: 12, color: p.text),
            ),
          ),
        ],
      ),
    );
  }

  Widget _diffCell(Pal p, rust.DiffLineDto? l, {required bool isLeft}) {
    if (l == null) {
      return Container(
        height: 22,
        color: p.field.withValues(alpha: 0.4),
      );
    }
    final bg = switch (l.kind) {
      'added' => p.diffAdd,
      'deleted' => p.diffDel,
      _ => const Color(0x00000000),
    };
    final ln = isLeft ? l.oldLine : l.newLine;
    return Container(
      color: bg,
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
      child: Row(
        children: [
          if (showLineNumbers) ...[
            SizedBox(
              width: 34,
              child: Text(
                ln?.toString() ?? '',
                textAlign: TextAlign.right,
                style: monoStyle(fontSize: 11, color: p.muted),
              ),
            ),
            const SizedBox(width: 6),
          ],
          Expanded(
            child: Text(
              l.content,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: monoStyle(fontSize: 12, color: p.text),
            ),
          ),
        ],
      ),
    );
  }
}
