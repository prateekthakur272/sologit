import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show Tooltip;
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/layout.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/src/rust/api/git.dart' as rust;
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// Left sidebar: shows only **History** (recent commits) and **Stashes**
/// (push / preview / apply / pop / drop). Repositories and branches live in
/// the top-bar dropdowns.
class RepoSidebar extends StatefulWidget {
  const RepoSidebar({
    super.key,
    required this.commits,
    required this.selectedCommitId,
    required this.stashes,
    required this.hasRepo,
    required this.onSelectCommit,
    required this.onPushStash,
    required this.onSelectStash,
    required this.onApplyStash,
    required this.onPopStash,
    required this.onDropStash,
  });

  final List<rust.GraphRowDto> commits;
  final String? selectedCommitId;
  final List<rust.StashEntryDto> stashes;
  final bool hasRepo;
  final ValueChanged<String> onSelectCommit;
  final VoidCallback onPushStash;
  final ValueChanged<String> onSelectStash;
  final ValueChanged<String> onApplyStash;
  final ValueChanged<String> onPopStash;
  final ValueChanged<String> onDropStash;

  @override
  State<RepoSidebar> createState() => _RepoSidebarState();
}

class _RepoSidebarState extends State<RepoSidebar> {
  bool _stashesOpen = true;
  bool _historyOpen = true;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;

    if (!widget.hasRepo) {
      return Container(
        color: p.panel,
        padding: const EdgeInsets.all(14),
        child: T(
          'Open a repository to view history and stashes.',
          size: 11.5,
          color: p.muted,
        ),
      );
    }

    return Container(
      color: p.panel,
      child: ListView(
        padding: const EdgeInsets.symmetric(vertical: 6),
        children: [
          _CollapsibleHeader(
            title: 'Stashes',
            count: widget.stashes.length,
            open: _stashesOpen,
            onToggle: () => setState(() => _stashesOpen = !_stashesOpen),
            trailing: Tooltip(
              message: 'Stash changes',
              child: IconBtn(
                icon: Ic.add,
                size: 14,
                onClick: widget.onPushStash,
              ),
            ),
          ),
          if (_stashesOpen)
            if (widget.stashes.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 6,
                ),
                child: T('No stashes', size: 11.5, color: p.muted),
              )
            else
              for (final s in widget.stashes)
                HoverBuilder(
                  cursor: SystemMouseCursors.click,
                  onTap: () => widget.onSelectStash(s.reference),
                  builder: (ctx, hov) => Container(
                    height: 32,
                    padding: const EdgeInsets.only(left: 14, right: 8),
                    color: hov ? p.hover : const Color(0x00000000),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      spacing: 6,
                      children: [
                        Ico(Ic.stash, size: 13, tint: p.warn),
                        Expanded(
                          child: T(
                            s.message.isEmpty ? s.reference : s.message,
                            size: 12,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (hov)
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            spacing: 1,
                            children: [
                              Tooltip(
                                message: 'Apply stash',
                                child: IconBtn(
                                  icon: Ic.play,
                                  size: 13,
                                  color: p.accent,
                                  onClick: () =>
                                      widget.onApplyStash(s.reference),
                                ),
                              ),
                              Tooltip(
                                message: 'Pop stash',
                                child: IconBtn(
                                  icon: Ic.upload,
                                  size: 13,
                                  color: p.ok,
                                  onClick: () => widget.onPopStash(s.reference),
                                ),
                              ),
                              Tooltip(
                                message: 'Drop stash',
                                child: IconBtn(
                                  icon: Ic.delete,
                                  size: 13,
                                  color: p.err,
                                  onClick: () =>
                                      widget.onDropStash(s.reference),
                                ),
                              ),
                            ],
                          ),
                      ],
                    ),
                  ),
                ),
          const SizedBox(height: 8),
          _CollapsibleHeader(
            title: 'History',
            count: widget.commits.length,
            open: _historyOpen,
            onToggle: () => setState(() => _historyOpen = !_historyOpen),
          ),
          if (_historyOpen)
            if (widget.commits.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 6,
                ),
                child: T('No commits yet.', size: 11.5, color: p.muted),
              )
            else
              for (final row in widget.commits)
                _HistoryRow(
                  commit: row.commit,
                  selected: row.commit.id == widget.selectedCommitId,
                  onTap: () => widget.onSelectCommit(row.commit.id),
                ),
        ],
      ),
    );
  }
}

class _HistoryRow extends StatelessWidget {
  const _HistoryRow({
    required this.commit,
    required this.selected,
    required this.onTap,
  });

  final rust.CommitSummaryDto commit;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return HoverBuilder(
      cursor: SystemMouseCursors.click,
      onTap: onTap,
      builder: (ctx, hov) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        color: selected
            ? p.selected
            : (hov ? p.hover : const Color(0x00000000)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 1,
          children: [
            Text(
              commit.subject.isEmpty ? '(no message)' : commit.subject,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 12,
                fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
                color: p.text,
                decoration: TextDecoration.none,
              ),
            ),
            Row(
              spacing: 6,
              children: [
                Text(
                  commit.shortId,
                  style: monoStyle(
                    fontSize: 10,
                    color: selected ? p.accent : p.muted,
                  ).copyWith(decoration: TextDecoration.none),
                ),
                Expanded(
                  child: Text(
                    commit.authorName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 10.5,
                      color: p.muted,
                      decoration: TextDecoration.none,
                    ),
                  ),
                ),
                Text(
                  commit.relativeTime,
                  style: TextStyle(
                    fontSize: 10,
                    color: p.muted,
                    decoration: TextDecoration.none,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _CollapsibleHeader extends StatelessWidget {
  const _CollapsibleHeader({
    required this.title,
    required this.count,
    required this.open,
    required this.onToggle,
    this.trailing,
  });

  final String title;
  final int count;
  final bool open;
  final VoidCallback onToggle;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return HoverBuilder(
      cursor: SystemMouseCursors.click,
      onTap: onToggle,
      builder: (ctx, hov) => Container(
        height: 28,
        padding: const EdgeInsets.only(left: 8, right: 8),
        color: hov ? p.hover : const Color(0x00000000),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          spacing: 4,
          children: [
            Chevron(open: open),
            Expanded(child: SectionLabel('${title.toUpperCase()} ($count)')),
            ?trailing,
          ],
        ),
      ),
    );
  }
}
