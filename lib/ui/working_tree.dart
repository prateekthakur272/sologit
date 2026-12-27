import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show Tooltip;
import 'package:path/path.dart' as path_pkg;
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/context_menu.dart';
import 'package:sologit/components/field.dart';
import 'package:sologit/components/layout.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/segmented.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/platform/platform.dart';
import 'package:sologit/src/rust/api/git.dart' as rust;
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// Working tree file list separated into Staged and Unstaged sections
/// with **List** (flat) vs **Tree** (compacted directory hierarchy) modes,
/// Expand/Collapse All, folder-level stage/unstage, and non-UTF-8 badges.
class WorkingTreeView extends StatefulWidget {
  const WorkingTreeView({
    super.key,
    required this.entries,
    required this.selectedPath,
    required this.selectedStaged,
    required this.mutating,
    required this.treeMode,
    required this.onToggleTreeMode,
    required this.onSelectFile,
    required this.onStageFile,
    required this.onUnstageFile,
    required this.onDiscardFile,
    required this.onStageAll,
    required this.onUnstageAll,
    this.repoWorkdir,
    this.onDiscardAll,
    this.onStageFolder,
    this.onUnstageFolder,
    this.onUntrackAndIgnore,
    this.onPurgeFromHistory,
  });

  final List<rust.StatusEntryDto> entries;
  final String? selectedPath;
  final bool selectedStaged;
  final bool mutating;
  final bool treeMode;
  final ValueChanged<bool> onToggleTreeMode;
  final void Function(String path, bool staged) onSelectFile;
  final ValueChanged<String> onStageFile;
  final ValueChanged<String> onUnstageFile;
  final void Function(String path, bool isUntracked) onDiscardFile;
  final VoidCallback onStageAll;
  final VoidCallback onUnstageAll;
  final String? repoWorkdir;
  final VoidCallback? onDiscardAll;
  final ValueChanged<List<String>>? onStageFolder;
  final ValueChanged<List<String>>? onUnstageFolder;
  final ValueChanged<String>? onUntrackAndIgnore;
  final ValueChanged<String>? onPurgeFromHistory;

  @override
  State<WorkingTreeView> createState() => _WorkingTreeViewState();
}

class _WorkingTreeViewState extends State<WorkingTreeView> {
  final Set<String> _collapsedDirs = {};
  String _query = '';

  void _toggleDir(String key) {
    setState(() {
      if (!_collapsedDirs.add(key)) {
        _collapsedDirs.remove(key);
      }
    });
  }

  void _collectDirKeys(_TreeNode node, String prefix, Set<String> out) {
    for (final e in node.dirs.entries) {
      var label = e.key;
      var cur = e.value;
      while (cur.dirs.length == 1 && cur.files.isEmpty) {
        final next = cur.dirs.entries.first;
        label = '$label/${next.key}';
        cur = next.value;
      }
      final key = '$prefix/$label';
      out.add(key);
      _collectDirKeys(cur, key, out);
    }
  }

  void _expandAll() => setState(_collapsedDirs.clear);

  void _collapseAll(
    List<rust.StatusEntryDto> staged,
    List<rust.StatusEntryDto> unstaged,
  ) {
    final keys = <String>{};
    _collectDirKeys(_buildTree(staged), 'staged', keys);
    _collectDirKeys(_buildTree(unstaged), 'unstaged', keys);
    setState(() {
      _collapsedDirs
        ..clear()
        ..addAll(keys);
    });
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final q = _query.trim().toLowerCase();
    final filtered = q.isEmpty
        ? widget.entries
        : widget.entries.where((e) {
            return e.path.toLowerCase().contains(q) ||
                (e.stagedStatus?.toLowerCase().contains(q) ?? false) ||
                (e.unstagedStatus?.toLowerCase().contains(q) ?? false);
          }).toList();
    final staged = [
      for (final e in filtered)
        if (e.isStaged) e,
    ];
    final unstaged = [
      for (final e in filtered)
        if (e.isUnstaged) e,
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          color: p.panel,
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          foregroundDecoration: BoxDecoration(
            border: Border(bottom: BorderSide(color: p.border, width: 1)),
          ),
          child: Row(
            spacing: 6,
            children: [
              Expanded(
                child: Field(
                  value: _query,
                  onChange: (v) => setState(() => _query = v),
                  placeholder: 'Filter changes…',
                ),
              ),
              if (_query.isNotEmpty)
                IconBtn(
                  icon: Ic.close,
                  size: 13,
                  onClick: () => setState(() => _query = ''),
                ),
              if (widget.treeMode && widget.entries.isNotEmpty) ...[
                Tooltip(
                  message: 'Expand all folders',
                  child: IconBtn(
                    icon: Ic.expandAll,
                    size: 15,
                    onClick: _expandAll,
                  ),
                ),
                Tooltip(
                  message: 'Collapse all folders',
                  child: IconBtn(
                    icon: Ic.collapseAll,
                    size: 15,
                    onClick: () => _collapseAll(staged, unstaged),
                  ),
                ),
              ],
              Segmented(
                options: const ['List', 'Tree'],
                selected: widget.treeMode ? 'Tree' : 'List',
                onSelect: (v) => widget.onToggleTreeMode(v == 'Tree'),
              ),
            ],
          ),
        ),
        Expanded(
          child: widget.entries.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: T(
                      'Working tree is clean.',
                      color: p.muted,
                      size: 12.5,
                    ),
                  ),
                )
              : (q.isNotEmpty && staged.isEmpty && unstaged.isEmpty)
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: T(
                      'No changes match "$_query".',
                      color: p.muted,
                      size: 12,
                    ),
                  ),
                )
              : ListView(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  children: [
                    _SectionHeader(
                      label: 'STAGED',
                      count: staged.length,
                      actionLabel: staged.isNotEmpty ? 'Unstage All' : null,
                      onAction: widget.mutating ? null : widget.onUnstageAll,
                    ),
                    ..._buildSectionRows(
                      entries: staged,
                      staged: true,
                      sectionKey: 'staged',
                    ),
                    const SizedBox(height: 10),
                    _SectionHeader(
                      label: 'UNSTAGED',
                      count: unstaged.length,
                      secondaryLabel:
                          unstaged.isNotEmpty && widget.onDiscardAll != null
                              ? 'Discard All'
                              : null,
                      onSecondary:
                          widget.mutating ? null : widget.onDiscardAll,
                      actionLabel: unstaged.isNotEmpty ? 'Stage All' : null,
                      onAction: widget.mutating ? null : widget.onStageAll,
                    ),
                    ..._buildSectionRows(
                      entries: unstaged,
                      staged: false,
                      sectionKey: 'unstaged',
                    ),
                  ],
                ),
        ),
      ],
    );
  }

  List<Widget> _buildSectionRows({
    required List<rust.StatusEntryDto> entries,
    required bool staged,
    required String sectionKey,
  }) {
    if (!widget.treeMode) {
      return [
        for (final e in entries)
          _StatusRow(
            entry: e,
            label: e.path,
            depth: 0,
            repoWorkdir: widget.repoWorkdir,
            code: staged
                ? (e.stagedStatus ?? 'M')
                : (e.unstagedStatus ?? '?'),
            staged: staged,
            selected:
                e.path == widget.selectedPath &&
                widget.selectedStaged == staged,
            onTap: () => widget.onSelectFile(e.path, staged),
            onToggle: widget.mutating
                ? null
                : () => staged
                      ? widget.onUnstageFile(e.path)
                      : widget.onStageFile(e.path),
            onDiscard: (staged || widget.mutating)
                ? null
                : () => widget.onDiscardFile(e.path, e.unstagedStatus == '?'),
            onUntrackAndIgnore: widget.onUntrackAndIgnore != null
                ? () => widget.onUntrackAndIgnore!(e.path)
                : null,
            onPurgeFromHistory: widget.onPurgeFromHistory != null
                ? () => widget.onPurgeFromHistory!(e.path)
                : null,
          ),
      ];
    }

    final root = _buildTree(entries);
    final out = <Widget>[];
    _flattenTree(
      node: root,
      depth: 0,
      keyPrefix: sectionKey,
      staged: staged,
      out: out,
    );
    return out;
  }

  void _flattenTree({
    required _TreeNode node,
    required int depth,
    required String keyPrefix,
    required bool staged,
    required List<Widget> out,
  }) {
    final dirKeys = node.dirs.keys.toList()..sort();
    for (final name in dirKeys) {
      // Compact single-child directory chains (e.g. `lib/ui/components`).
      var label = name;
      var cur = node.dirs[name]!;
      while (cur.dirs.length == 1 && cur.files.isEmpty) {
        final next = cur.dirs.entries.first;
        label = '$label/${next.key}';
        cur = next.value;
      }

      final fullKey = '$keyPrefix/$label';
      final isOpen = !_collapsedDirs.contains(fullKey);
      final folderPaths = cur.allPaths;
      final VoidCallback? folderAction;
      if (widget.mutating) {
        folderAction = null;
      } else if (staged && widget.onUnstageFolder != null) {
        folderAction = () => widget.onUnstageFolder!(folderPaths);
      } else if (!staged && widget.onStageFolder != null) {
        folderAction = () => widget.onStageFolder!(folderPaths);
      } else {
        folderAction = null;
      }

      out.add(
        _DirRow(
          name: label,
          count: folderPaths.length,
          depth: depth,
          open: isOpen,
          staged: staged,
          onToggle: () => _toggleDir(fullKey),
          onAction: folderAction,
        ),
      );
      if (isOpen) {
        _flattenTree(
          node: cur,
          depth: depth + 1,
          keyPrefix: fullKey,
          staged: staged,
          out: out,
        );
      }
    }

    final files = List<rust.StatusEntryDto>.from(node.files)
      ..sort((a, b) => a.path.compareTo(b.path));
    for (final e in files) {
      final parts = e.path.split('/').where((s) => s.isNotEmpty).toList();
      final base = parts.isNotEmpty
          ? (e.path.endsWith('/') ? '${parts.last}/' : parts.last)
          : e.path;
      out.add(
        _StatusRow(
          entry: e,
          label: base,
          depth: depth,
          repoWorkdir: widget.repoWorkdir,
          code: staged
              ? (e.stagedStatus ?? 'M')
              : (e.unstagedStatus ?? '?'),
          staged: staged,
          selected:
              e.path == widget.selectedPath && widget.selectedStaged == staged,
          onTap: () => widget.onSelectFile(e.path, staged),
          onToggle: widget.mutating
              ? null
              : () => staged
                    ? widget.onUnstageFile(e.path)
                    : widget.onStageFile(e.path),
          onDiscard: (staged || widget.mutating)
              ? null
              : () => widget.onDiscardFile(e.path, e.unstagedStatus == '?'),
          onUntrackAndIgnore: widget.onUntrackAndIgnore != null
              ? () => widget.onUntrackAndIgnore!(e.path)
              : null,
          onPurgeFromHistory: widget.onPurgeFromHistory != null
              ? () => widget.onPurgeFromHistory!(e.path)
              : null,
        ),
      );
    }
  }
}

class _TreeNode {
  final Map<String, _TreeNode> dirs = {};
  final List<rust.StatusEntryDto> files = [];

  List<String> get allPaths {
    final out = <String>[for (final f in files) f.path];
    for (final d in dirs.values) {
      out.addAll(d.allPaths);
    }
    return out;
  }
}

_TreeNode _buildTree(List<rust.StatusEntryDto> entries) {
  final root = _TreeNode();
  for (final e in entries) {
    final parts = e.path.split('/').where((s) => s.isNotEmpty).toList();
    if (parts.length <= 1) {
      root.files.add(e);
      continue;
    }
    var cur = root;
    for (var i = 0; i < parts.length - 1; i++) {
      cur = cur.dirs.putIfAbsent(parts[i], () => _TreeNode());
    }
    cur.files.add(e);
  }
  return root;
}

class _DirRow extends StatelessWidget {
  const _DirRow({
    required this.name,
    required this.count,
    required this.depth,
    required this.open,
    required this.staged,
    required this.onToggle,
    this.onAction,
  });

  final String name;
  final int count;
  final int depth;
  final bool open;
  final bool staged;
  final VoidCallback onToggle;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return HoverBuilder(
      cursor: SystemMouseCursors.click,
      onTap: onToggle,
      builder: (ctx, hov) => Container(
        height: 32,
        padding: EdgeInsets.only(
          left: 10.0 + depth * 14.0,
          right: 8,
        ),
        color: hov ? p.hover : const Color(0x00000000),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          spacing: 5,
          children: [
            Chevron(open: open),
            Ico(
              open ? Ic.folderOpen : Ic.folder,
              size: 14,
              tint: p.accent.withValues(alpha: 0.85),
            ),
            Expanded(
              child: T(
                name,
                size: 12,
                weight: FontWeight.w600,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            T('$count', size: 10.5, color: p.muted, mono: true),
            SizedBox(
              width: 26,
              height: 26,
              child: (hov && onAction != null)
                  ? Tooltip(
                      message: staged ? 'Unstage folder' : 'Stage folder',
                      child: IconBtn(
                        icon: staged ? Ic.dash : Ic.add,
                        size: 13,
                        color: staged ? p.warn : p.ok,
                        onClick: onAction!,
                      ),
                    )
                  : null,
            ),
          ],
        ),
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.label,
    required this.count,
    this.actionLabel,
    this.onAction,
    this.secondaryLabel,
    this.onSecondary,
  });

  final String label;
  final int count;
  final String? actionLabel;
  final VoidCallback? onAction;
  final String? secondaryLabel;
  final VoidCallback? onSecondary;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final isStaged = label == 'STAGED';
    final badgeColor = isStaged ? p.ok : p.warn;
    return Padding(
      padding: const EdgeInsets.only(left: 12, right: 12, top: 4, bottom: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        spacing: 6,
        children: [
          SectionLabel(label),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
            decoration: BoxDecoration(
              color: count > 0
                  ? badgeColor.withValues(alpha: 0.16)
                  : p.border.withValues(alpha: 0.5),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(
              '$count',
              style: monoStyle(
                fontSize: 9.5,
                height: 1.0,
                fontWeight: FontWeight.w700,
                color: count > 0 ? badgeColor : p.muted,
              ).copyWith(decoration: TextDecoration.none),
            ),
          ),
          const Spacer(),
          if (secondaryLabel != null && onSecondary != null)
            Clickable(
              onClick: onSecondary,
              cursor: SystemMouseCursors.click,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 2),
                child: T(secondaryLabel!, size: 11, color: p.err),
              ),
            ),
          if (actionLabel != null && onAction != null)
            Clickable(
              onClick: onAction,
              cursor: SystemMouseCursors.click,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 2),
                child: T(actionLabel!, size: 11, color: p.accent),
              ),
            ),
        ],
      ),
    );
  }
}

class _StatusRow extends StatefulWidget {
  const _StatusRow({
    required this.entry,
    required this.label,
    required this.depth,
    required this.repoWorkdir,
    required this.code,
    required this.staged,
    required this.selected,
    required this.onTap,
    required this.onToggle,
    required this.onDiscard,
    this.onUntrackAndIgnore,
    this.onPurgeFromHistory,
  });

  final rust.StatusEntryDto entry;
  final String label;
  final int depth;
  final String? repoWorkdir;
  final String code;
  final bool staged;
  final bool selected;
  final VoidCallback onTap;
  final VoidCallback? onToggle;
  final VoidCallback? onDiscard;
  final VoidCallback? onUntrackAndIgnore;
  final VoidCallback? onPurgeFromHistory;

  @override
  State<_StatusRow> createState() => _StatusRowState();
}

class _StatusRowState extends State<_StatusRow> {
  bool _menuOpen = false;
  Offset? _menuPos;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final badgeColor = gitStatusColor(widget.code, p);
    final absPath = widget.repoWorkdir != null
        ? path_pkg.join(widget.repoWorkdir!, widget.entry.path)
        : widget.entry.path;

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
            onTap: widget.onTap,
            builder: (ctx, hov) => Container(
              height: 32,
              padding: EdgeInsets.only(
                left: 12.0 + widget.depth * 14.0,
                right: 8,
              ),
              color: widget.selected
                  ? p.selected
                  : (hov ? p.hover : const Color(0x00000000)),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                spacing: 8,
                children: [
                  Container(
                    width: 18,
                    height: 18,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: badgeColor.withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(3),
                    ),
                    child: Text(
                      widget.code,
                      textAlign: TextAlign.center,
                      textHeightBehavior: const TextHeightBehavior(
                        applyHeightToFirstAscent: false,
                        applyHeightToLastDescent: false,
                      ),
                      style: monoStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        color: badgeColor,
                        height: 1.0,
                      ).copyWith(decoration: TextDecoration.none),
                    ),
                  ),
                  Expanded(
                    child: Tooltip(
                      message: widget.entry.path,
                      child: T(
                        widget.label,
                        size: 12.5,
                        mono: true,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        color: widget.selected
                            ? p.text
                            : p.text.withValues(alpha: 0.9),
                      ),
                    ),
                  ),
                  if (widget.entry.nonUtf8Path)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 4,
                        vertical: 1,
                      ),
                      decoration: BoxDecoration(
                        color: p.warn.withValues(alpha: 0.18),
                        borderRadius: BorderRadius.circular(3),
                      ),
                      child: T(
                        'non-UTF8',
                        size: 9.5,
                        color: p.warn,
                        mono: true,
                      ),
                    ),
                  if (widget.onDiscard != null || widget.onToggle != null)
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.center,
                      spacing: 2,
                      children: [
                        if (widget.onDiscard != null)
                          Tooltip(
                            message: 'Discard changes',
                            child: IconBtn(
                              icon: Ic.delete,
                              size: 14,
                              color: p.err,
                              onClick: widget.onDiscard!,
                            ),
                          ),
                        if (widget.onToggle != null)
                          Tooltip(
                            message: widget.staged
                                ? 'Unstage file'
                                : 'Stage file',
                            child: IconBtn(
                              icon: widget.staged ? Ic.dash : Ic.add,
                              size: 14,
                              color: widget.staged ? p.warn : p.ok,
                              onClick: widget.onToggle!,
                            ),
                          ),
                      ],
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
            if (widget.onToggle != null)
              MenuItem(
                widget.staged ? 'Unstage File' : 'Stage File',
                icon: widget.staged ? Ic.dash : Ic.add,
                action: widget.onToggle!,
              ),
            if (widget.onDiscard != null)
              MenuItem(
                'Discard Changes',
                icon: Ic.delete,
                danger: true,
                action: widget.onDiscard!,
              ),
            const MenuItem(null),
            MenuItem(
              'Copy Relative Path',
              icon: Ic.copy,
              action: () => Platform.copy(widget.entry.path),
            ),
            if (widget.repoWorkdir != null)
              MenuItem(
                Platform.revealLabel,
                icon: Ic.reveal,
                action: () => Platform.reveal(absPath),
              ),
            if (widget.onUntrackAndIgnore != null ||
                widget.onPurgeFromHistory != null)
              const MenuItem(null),
            if (widget.onUntrackAndIgnore != null)
              MenuItem(
                'Untrack & Add to .gitignore',
                icon: Ic.cancel,
                action: widget.onUntrackAndIgnore!,
              ),
            if (widget.onPurgeFromHistory != null)
              MenuItem(
                'Purge from History…',
                icon: Ic.warning,
                danger: true,
                action: widget.onPurgeFromHistory!,
              ),
          ],
        ),
      ],
    );
  }
}
