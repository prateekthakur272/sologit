import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show Tooltip;
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/src/rust/api/git.dart' as rust;
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// Virtualized Time-Travel / Reflog timeline backed by `git reflog`.
class ReflogView extends StatelessWidget {
  const ReflogView({
    super.key,
    required this.entries,
    required this.mutating,
    required this.onTimeTravel,
    required this.onInspectCommit,
  });

  final List<rust.ReflogEntryDto> entries;
  final bool mutating;
  final void Function(rust.ReflogEntryDto entry, String mode) onTimeTravel;
  final ValueChanged<String> onInspectCommit;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    if (entries.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: T('No reflog entries yet.', color: p.muted, size: 12.5),
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.symmetric(vertical: 8),
      itemCount: entries.length,
      itemBuilder: (context, i) {
        final e = entries[i];
        final isHead = i == 0;
        final isFirstUndo = i == 1;
        final isLast = i == entries.length - 1;
        final badgeColor = isHead ? p.accent : p.ok;

        return IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Subtle vertical timeline rail + node dot
              SizedBox(
                width: 28,
                child: Column(
                  children: [
                    Container(
                      width: 1.5,
                      height: 12,
                      color: i == 0
                          ? const Color(0x00000000)
                          : p.border.withValues(alpha: 0.9),
                    ),
                    Container(
                      width: 10,
                      height: 10,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: isHead ? p.accent : p.bg,
                        border: Border.all(
                          color: isHead ? p.accent : p.muted,
                          width: isHead ? 2 : 1.5,
                        ),
                      ),
                    ),
                    Expanded(
                      child: Container(
                        width: 1.5,
                        color: isLast
                            ? const Color(0x00000000)
                            : p.border.withValues(alpha: 0.9),
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: HoverBuilder(
                  cursor: SystemMouseCursors.click,
                  onTap: () => onInspectCommit(e.commitId),
                  builder: (ctx, hov) => Container(
                    margin: const EdgeInsets.only(right: 10, bottom: 8),
                    padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
                    decoration: BoxDecoration(
                      color: hov
                          ? p.hover
                          : (isHead
                                ? p.accent.withValues(alpha: 0.06)
                                : p.panel),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(
                        color: isHead
                            ? p.accent.withValues(alpha: 0.35)
                            : p.border,
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 6,
                      children: [
                        // Header: HEAD@{n} pill + short SHA + relative time
                        Row(
                          spacing: 6,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 6,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                color: badgeColor.withValues(alpha: 0.16),
                                borderRadius: BorderRadius.circular(4),
                              ),
                              child: Text(
                                e.selector,
                                maxLines: 1,
                                style: monoStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w700,
                                  color: badgeColor,
                                  height: 1.0,
                                ).copyWith(decoration: TextDecoration.none),
                              ),
                            ),
                            Text(
                              e.shortId,
                              maxLines: 1,
                              style: monoStyle(
                                fontSize: 10.5,
                                color: p.muted,
                                height: 1.0,
                              ).copyWith(decoration: TextDecoration.none),
                            ),
                            const Spacer(),
                            Text(
                              e.relativeTime,
                              maxLines: 1,
                              style: TextStyle(
                                fontSize: 10.5,
                                color: p.muted,
                                height: 1.0,
                                decoration: TextDecoration.none,
                              ),
                            ),
                          ],
                        ),
                        // Full-width readable action message (up to 2 lines)
                        Text(
                          e.action,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12,
                            height: 1.35,
                            color: p.text,
                            fontWeight:
                                isHead ? FontWeight.w600 : FontWeight.w400,
                            decoration: TextDecoration.none,
                          ),
                        ),
                        // Compact wrapped action toolbar
                        Wrap(
                          spacing: 6,
                          runSpacing: 4,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            _ActionPill(
                              icon: Ic.compare,
                              label: 'Diff',
                              tooltip: 'Inspect commit diff',
                              enabled: true,
                              onTap: () => onInspectCommit(e.commitId),
                            ),
                            _ActionPill(
                              label: 'Detach',
                              tooltip: 'Checkout detached HEAD here',
                              enabled: !mutating,
                              onTap: () => onTimeTravel(e, 'detach'),
                            ),
                            _ActionPill(
                              label: 'Soft',
                              tooltip: 'Soft-reset HEAD here (keep staged)',
                              enabled: !mutating,
                              onTap: () => onTimeTravel(e, 'soft'),
                            ),
                            _ActionPill(
                              label: 'Keep',
                              tooltip: 'Mixed-reset HEAD here (keep working tree)',
                              primary: isFirstUndo,
                              enabled: !mutating,
                              onTap: () => onTimeTravel(e, 'keep'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _ActionPill extends StatelessWidget {
  const _ActionPill({
    this.icon,
    required this.label,
    required this.tooltip,
    required this.enabled,
    required this.onTap,
    this.primary = false,
  });

  final IconData? icon;
  final String label;
  final String tooltip;
  final bool enabled;
  final VoidCallback onTap;
  final bool primary;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final fg = primary ? (p.dark ? const Color(0xFF0B1410) : const Color(0xFFFFFFFF)) : p.text;
    return Tooltip(
      message: tooltip,
      child: HoverBuilder(
        cursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
        onTap: enabled ? onTap : null,
        builder: (ctx, hov) => Opacity(
          opacity: enabled ? 1.0 : 0.45,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: primary
                  ? p.accent
                  : (hov ? p.selected : p.field),
              borderRadius: BorderRadius.circular(5),
              border: Border.all(
                color: primary ? p.accent : p.border,
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: 4,
              children: [
                if (icon != null) Ico(icon!, size: 11.5, tint: fg),
                Text(
                  label,
                  maxLines: 1,
                  style: TextStyle(
                    fontSize: 11,
                    height: 1.0,
                    fontWeight: primary ? FontWeight.w600 : FontWeight.w500,
                    color: fg,
                    decoration: TextDecoration.none,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
