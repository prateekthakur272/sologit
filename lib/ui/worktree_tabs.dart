import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show Tooltip;
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/platform/platform.dart';
import 'package:sologit/src/rust/api/git.dart' as rust;
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// First-class horizontal bar for switching between the main and linked
/// `git worktree` lanes, plus quick Reveal / Copy Path / New Worktree actions.
class WorktreeTabs extends StatelessWidget {
  const WorktreeTabs({
    super.key,
    required this.worktrees,
    required this.activePath,
    required this.onSelectWorktree,
    required this.onAddWorktree,
    required this.onRemoveWorktree,
  });

  final List<rust.WorktreeInfoDto> worktrees;
  final String? activePath;
  final ValueChanged<String> onSelectWorktree;
  final VoidCallback onAddWorktree;
  final ValueChanged<String> onRemoveWorktree;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    if (worktrees.isEmpty) return const SizedBox.shrink();

    final currentPath = activePath;

    return Container(
      height: 32,
      color: p.panel,
      foregroundDecoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: p.border, width: 1)),
      ),
      child: Row(
        children: [
          Padding(
            padding: const EdgeInsets.only(left: 10, right: 6),
            child: T(
              'WORKTREES',
              size: 9.5,
              weight: FontWeight.w700,
              color: p.muted,
            ),
          ),
          Expanded(
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: worktrees.length,
              separatorBuilder: (context, index) =>
                  Container(width: 1, height: 16, color: p.border),
              itemBuilder: (context, i) {
                final w = worktrees[i];
                final active = currentPath != null &&
                    w.path.replaceAll('\\', '/') ==
                        currentPath.replaceAll('\\', '/');
                final label = w.branch ??
                    (w.isDetached ? 'detached' : w.path.split('/').last);
                final showPrimaryTag = w.isMain && label != 'main';
                return Tooltip(
                  message: w.path,
                  child: HoverBuilder(
                    cursor: SystemMouseCursors.click,
                    onTap: () => onSelectWorktree(w.path),
                    builder: (ctx, hov) => Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      alignment: Alignment.center,
                      color: active
                          ? p.bg
                          : (hov ? p.hover : const Color(0x00000000)),
                      foregroundDecoration: active
                          ? BoxDecoration(
                              border: Border(
                                bottom: BorderSide(color: p.accent, width: 2),
                              ),
                            )
                          : null,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        spacing: 5,
                        children: [
                          Ico(
                            w.isMain ? Ic.branch : Ic.folderOpen,
                            size: 12.5,
                            tint: active ? p.accent : p.muted,
                          ),
                          T(
                            label,
                            size: 11.5,
                            mono: true,
                            weight: active ? FontWeight.w600 : null,
                            color: active ? p.text : p.muted,
                          ),
                          if (showPrimaryTag)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 4,
                                vertical: 1,
                              ),
                              decoration: BoxDecoration(
                                color: p.border.withValues(alpha: 0.6),
                                borderRadius: BorderRadius.circular(3),
                              ),
                              child: Text(
                                'primary',
                                style: TextStyle(
                                  fontSize: 9,
                                  height: 1.0,
                                  fontWeight: FontWeight.w600,
                                  color: p.muted,
                                  decoration: TextDecoration.none,
                                ),
                              ),
                            ),
                          if (!w.isMain && hov)
                            Tooltip(
                              message: 'Remove worktree',
                              child: IconBtn(
                                icon: Ic.close,
                                size: 12,
                                color: p.err,
                                onClick: () => onRemoveWorktree(w.path),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          Container(width: 1, height: 18, color: p.border),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: 4,
              children: [
                if (currentPath != null) ...[
                  _MiniAction(
                    icon: Ic.copy,
                    label: 'Copy Path',
                    tooltip: 'Copy active worktree path',
                    onTap: () => Platform.copy(currentPath),
                  ),
                  _MiniAction(
                    icon: Ic.reveal,
                    label: Platform.isMac ? 'Finder' : 'Folder',
                    tooltip: Platform.isMac
                        ? 'Reveal active worktree in Finder'
                        : 'Open active worktree folder',
                    onTap: () => Platform.reveal(currentPath),
                  ),
                ],
                _MiniAction(
                  icon: Ic.add,
                  label: 'Worktree',
                  tooltip: 'Add linked worktree',
                  accent: true,
                  onTap: onAddWorktree,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _MiniAction extends StatelessWidget {
  const _MiniAction({
    required this.icon,
    required this.label,
    required this.tooltip,
    required this.onTap,
    this.accent = false,
  });

  final IconData icon;
  final String label;
  final String tooltip;
  final VoidCallback onTap;
  final bool accent;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final fg = accent ? p.accent : p.muted;
    return Tooltip(
      message: tooltip,
      child: HoverBuilder(
        cursor: SystemMouseCursors.click,
        onTap: onTap,
        builder: (ctx, hov) => Container(
          height: 22,
          padding: const EdgeInsets.symmetric(horizontal: 7),
          decoration: BoxDecoration(
            color: hov ? p.hover : p.field,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(
              color: accent
                  ? p.accent.withValues(alpha: 0.45)
                  : p.border,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 4,
            children: [
              Ico(icon, size: 11.5, tint: hov ? p.text : fg),
              Text(
                label,
                maxLines: 1,
                style: TextStyle(
                  fontSize: 10.5,
                  height: 1.0,
                  fontWeight: accent ? FontWeight.w600 : FontWeight.w500,
                  color: hov ? p.text : fg,
                  decoration: TextDecoration.none,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
