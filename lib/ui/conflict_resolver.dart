import 'package:flutter/widgets.dart';
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/src/rust/api/git.dart' as rust;
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// Conflict resolver with **Auto-Resolve All** strategies (`smart`, `ours`, `theirs`, `both_ours_first`),
/// per-block 3-way cards (Ours / Base / Theirs), and merge/rebase recovery actions.
class ConflictResolverView extends StatelessWidget {
  const ConflictResolverView({
    super.key,
    required this.conflictedFiles,
    required this.selectedFile,
    required this.mutating,
    required this.onSelectFile,
    required this.onAutoResolveAll,
    required this.onResolveBlock,
    required this.onAbortMerge,
    required this.onContinueRebase,
    required this.onAbortRebase,
  });

  final List<String> conflictedFiles;
  final rust.ConflictFileDto? selectedFile;
  final bool mutating;
  final ValueChanged<String> onSelectFile;
  final ValueChanged<String> onAutoResolveAll;
  final void Function(String path, int blockIndex, String choice)
  onResolveBlock;
  final VoidCallback onAbortMerge;
  final VoidCallback onContinueRebase;
  final VoidCallback onAbortRebase;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;

    if (conflictedFiles.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            spacing: 8,
            children: [
              Ico(Ic.checkCircle, tint: p.ok, size: 32),
              T('No merge conflicts.', color: p.muted, size: 12.5),
            ],
          ),
        ),
      );
    }

    final file = selectedFile;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          color: p.panel,
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          foregroundDecoration: BoxDecoration(
            border: Border(bottom: BorderSide(color: p.border, width: 1)),
          ),
          child: Wrap(
            spacing: 6,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              const SectionLabel('AUTO-RESOLVE'),
              Btn(
                label: 'Smart',
                primary: true,
                enabled: !mutating,
                onClick: () => onAutoResolveAll('smart'),
              ),
              Btn(
                label: 'All Ours',
                enabled: !mutating,
                onClick: () => onAutoResolveAll('ours'),
              ),
              Btn(
                label: 'All Theirs',
                enabled: !mutating,
                onClick: () => onAutoResolveAll('theirs'),
              ),
              Btn(
                label: 'Keep Both',
                enabled: !mutating,
                onClick: () => onAutoResolveAll('both_ours_first'),
              ),
              const SizedBox(width: 8),
              Btn(
                label: 'Abort Merge',
                danger: true,
                enabled: !mutating,
                onClick: onAbortMerge,
              ),
              Btn(
                label: 'Continue Rebase',
                enabled: !mutating,
                onClick: onContinueRebase,
              ),
              Btn(
                label: 'Abort Rebase',
                danger: true,
                enabled: !mutating,
                onClick: onAbortRebase,
              ),
            ],
          ),
        ),
        SizedBox(
          height: 36,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            itemCount: conflictedFiles.length,
            separatorBuilder: (context, index) => const SizedBox(width: 6),
            itemBuilder: (context, i) {
              final path = conflictedFiles[i];
              final sel = file?.path == path;
              return Clickable(
                onClick: () => onSelectFile(path),
                cursor: SystemMouseCursors.click,
                borderRadius: BorderRadius.circular(5),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: sel ? p.err.withValues(alpha: 0.2) : p.field,
                    borderRadius: BorderRadius.circular(5),
                    border: Border.all(color: sel ? p.err : p.border),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 5,
                    children: [
                      Ico(Ic.warning, tint: p.err, size: 12),
                      T(
                        path.split('/').last,
                        size: 11.5,
                        mono: true,
                        color: sel ? p.err : p.text,
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
        Expanded(
          child: file == null
              ? Center(
                  child: T(
                    'Select a conflicted file above to resolve.',
                    color: p.muted,
                    size: 12.5,
                  ),
                )
              : file.blocks.isEmpty
              ? Center(
                  child: T(
                    'No conflict markers found in ${file.path}.',
                    color: p.muted,
                    size: 12.5,
                  ),
                )
              : ListView.separated(
                  padding: const EdgeInsets.all(10),
                  itemCount: file.blocks.length,
                  separatorBuilder: (context, index) =>
                      const SizedBox(height: 10),
                  itemBuilder: (context, i) {
                    final b = file.blocks[i];
                    return Container(
                      decoration: BoxDecoration(
                        color: p.panel,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: p.border),
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 6,
                            ),
                            color: p.field,
                            child: Wrap(
                              spacing: 6,
                              runSpacing: 6,
                              alignment: WrapAlignment.spaceBetween,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: [
                                T(
                                  'Conflict #${b.index + 1} (L${b.startLine}–L${b.endLine})',
                                  size: 11.5,
                                  weight: FontWeight.w600,
                                  mono: true,
                                ),
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 4,
                                  children: [
                                    Btn(
                                      label: 'Accept Ours',
                                      enabled: !mutating,
                                      onClick: () => onResolveBlock(
                                        file.path,
                                        b.index,
                                        'ours',
                                      ),
                                    ),
                                    Btn(
                                      label: 'Accept Theirs',
                                      enabled: !mutating,
                                      onClick: () => onResolveBlock(
                                        file.path,
                                        b.index,
                                        'theirs',
                                      ),
                                    ),
                                    Btn(
                                      label: 'Keep Both',
                                      enabled: !mutating,
                                      onClick: () => onResolveBlock(
                                        file.path,
                                        b.index,
                                        'both_ours_first',
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: _SidePane(
                                  label: 'OURS (${b.oursLabel})',
                                  text: b.ours,
                                  bg: p.diffAdd,
                                  labelColor: p.ok,
                                ),
                              ),
                              if (b.base != null) ...[
                                Container(width: 1, height: 80, color: p.border),
                                Expanded(
                                  child: _SidePane(
                                    label: 'BASE',
                                    text: b.base!,
                                    bg: p.field,
                                    labelColor: p.muted,
                                  ),
                                ),
                              ],
                              Container(width: 1, height: 80, color: p.border),
                              Expanded(
                                child: _SidePane(
                                  label: 'THEIRS (${b.theirsLabel})',
                                  text: b.theirs,
                                  bg: p.diffDel,
                                  labelColor: p.err,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}

class _SidePane extends StatelessWidget {
  const _SidePane({
    required this.label,
    required this.text,
    required this.bg,
    required this.labelColor,
  });

  final String label;
  final String text;
  final Color bg;
  final Color labelColor;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return Container(
      color: bg,
      padding: const EdgeInsets.all(8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 4,
        children: [
          T(label, size: 10, weight: FontWeight.w700, color: labelColor),
          Text(
            text.isEmpty ? '(empty)' : text,
            style: monoStyle(
              fontSize: 12,
              color: text.isEmpty ? p.muted : p.text,
            ),
          ),
        ],
      ),
    );
  }
}
