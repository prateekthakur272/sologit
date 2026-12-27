import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show Material, MaterialType, Tooltip;
import 'package:sologit/app/app_state.dart';
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/context_menu.dart';
import 'package:sologit/components/field.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/core/model/model.dart';
import 'package:sologit/features/shell/menus.dart';
import 'package:sologit/platform/platform.dart';
import 'package:sologit/state/repo_controller.dart';
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// Opens a full-height slide-over modal sidepane anchored to the left edge
/// (optionally offset by [leftOffset] to dock neatly beside another sidepane).
Future<void> _showSidePaneModal(
  BuildContext context, {
  required String title,
  required Widget Function(BuildContext ctx, VoidCallback close) builder,
  double width = 360,
  double leftOffset = 0,
}) {
  final nav = Navigator.of(context, rootNavigator: true);
  final themes = InheritedTheme.capture(from: context, to: nav.context);
  final p = context.pal;

  return nav.push<void>(
    PageRouteBuilder<void>(
      opaque: false,
      barrierDismissible: false,
      barrierLabel: 'Close $title',
      barrierColor: const Color(0x00000000),
      transitionDuration: const Duration(milliseconds: 180),
      reverseTransitionDuration: const Duration(milliseconds: 140),
      pageBuilder: (ctx, anim, secondary) {
        void close() => nav.pop();
        final fade = CurvedAnimation(parent: anim, curve: Curves.easeOut);
        return themes.wrap(
          Stack(
            fit: StackFit.expand,
            children: [
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: close,
                child: FadeTransition(
                  opacity: fade,
                  child: Container(
                    color: const Color(0xFF000000).withValues(alpha: 0.42),
                  ),
                ),
              ),
              Align(
                alignment: Alignment.centerLeft,
                child: Padding(
                  padding: EdgeInsets.only(left: leftOffset),
                  child: SlideTransition(
                    position: Tween<Offset>(
                      begin: const Offset(-1, 0),
                      end: Offset.zero,
                    ).animate(
                      CurvedAnimation(parent: anim, curve: Curves.easeOutCubic),
                    ),
                    child: Material(
                      type: MaterialType.transparency,
                      child: Container(
                        width: width,
                        height: double.infinity,
                        decoration: BoxDecoration(
                          color: p.panel,
                          border: Border(
                            left: leftOffset > 0
                                ? BorderSide(color: p.border, width: 1)
                                : BorderSide.none,
                            right: BorderSide(color: p.border, width: 1),
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: const Color(0xFF000000)
                                  .withValues(alpha: 0.35),
                              blurRadius: 24,
                              offset: const Offset(4, 0),
                            ),
                          ],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (Platform.isMac) const SizedBox(height: 28),
                            Container(
                              height: 44,
                              padding: const EdgeInsets.only(
                                left: 14,
                                right: 8,
                              ),
                              decoration: BoxDecoration(
                                border: Border(
                                  bottom: BorderSide(
                                    color: p.border,
                                    width: 1,
                                  ),
                                ),
                              ),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      title,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 13.5,
                                        fontWeight: FontWeight.w700,
                                        color: p.text,
                                        decoration: TextDecoration.none,
                                      ),
                                    ),
                                  ),
                                  IconBtn(
                                    icon: Ic.close,
                                    size: 15,
                                    onClick: close,
                                  ),
                                ],
                              ),
                            ),
                            Expanded(child: builder(ctx, close)),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    ),
  );
}

/// GitHub Desktop–style "Current Repository" dropdown button + searchable popover.
class RepoDropdown extends StatelessWidget {
  const RepoDropdown({
    super.key,
    required this.state,
    required this.repo,
  });

  final AppState state;
  final RepoController repo;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final info = repo.snapshot?.info;
    final name = info?.name ?? state.activeRepo?.name ?? 'Select Repository';

    return Builder(
      builder: (anchorCtx) => HoverBuilder(
        cursor: SystemMouseCursors.click,
        onTap: () {
          _showSidePaneModal(
            anchorCtx,
            title: 'Repositories',
            builder: (ctx, close) => _RepoPopover(
              state: state,
              repo: repo,
              onClose: close,
            ),
          );
        },
        builder: (ctx, hov) => Container(
          height: 48,
          constraints: const BoxConstraints(minWidth: 170, maxWidth: 260),
          padding: const EdgeInsets.symmetric(horizontal: 14),
          color: hov ? p.hover : const Color(0x00000000),
          child: Row(
            children: [
              Ico(Ic.folder, size: 16, tint: p.accent),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Current Repository',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w400,
                        height: 1.2,
                        color: p.muted,
                        decoration: TextDecoration.none,
                      ),
                    ),
                    Text(
                      name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        height: 1.25,
                        color: p.text,
                        decoration: TextDecoration.none,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Ico(Ic.dropDown, size: 16, tint: p.muted),
            ],
          ),
        ),
      ),
    );
  }
}

class _RepoPopover extends StatefulWidget {
  const _RepoPopover({
    required this.state,
    required this.repo,
    required this.onClose,
  });

  final AppState state;
  final RepoController repo;
  final VoidCallback onClose;

  @override
  State<_RepoPopover> createState() => _RepoPopoverState();
}

class _RepoPopoverState extends State<_RepoPopover> {
  String _query = '';
  final FocusNode _focus = FocusNode();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _focus.requestFocus();
    });
  }

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final state = widget.state;
    final q = _query.trim().toLowerCase();
    final filtered = state.repositories
        .where(
          (r) =>
              q.isEmpty ||
              r.name.toLowerCase().contains(q) ||
              r.path.toLowerCase().contains(q),
        )
        .toList();

    final byProfile = <String, List<RepoRef>>{};
    final unassigned = <RepoRef>[];
    for (final r in filtered) {
      final pid = state.profileIdForRepo(r.path);
      if (pid != null && state.profiles.any((x) => x.id == pid)) {
        byProfile.putIfAbsent(pid, () => []).add(r);
      } else {
        unassigned.add(r);
      }
    }

    Widget repoRow(RepoRef r) {
      final active = r.path == widget.repo.activePath;
      return HoverBuilder(
        cursor: SystemMouseCursors.click,
        onTap: () {
          widget.onClose();
          state.selectRepository(r.path);
        },
        builder: (ctx, hov) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
          color: active ? p.selected : (hov ? p.hover : const Color(0x00000000)),
          child: Row(
            spacing: 8,
            children: [
              Ico(Ic.folder, size: 14, tint: active ? p.accent : p.muted),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      r.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: active ? FontWeight.w600 : FontWeight.w500,
                        color: p.text,
                        decoration: TextDecoration.none,
                      ),
                    ),
                    Text(
                      r.path,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 10.5,
                        color: p.muted,
                        decoration: TextDecoration.none,
                      ),
                    ),
                  ],
                ),
              ),
              if (hov)
                Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 1,
                  children: [
                    Tooltip(
                      message: Platform.isMac
                          ? 'Reveal in Finder'
                          : 'Show in File Manager',
                      child: IconBtn(
                        icon: Ic.reveal,
                        size: 13,
                        color: p.muted,
                        onClick: () {
                          widget.onClose();
                          Platform.reveal(r.path);
                        },
                      ),
                    ),
                    Tooltip(
                      message: 'Remove from SoloGit',
                      child: IconBtn(
                        icon: Ic.delete,
                        size: 13,
                        color: p.err,
                        onClick: () {
                          widget.onClose();
                          state.modal = ModalConfirm(
                            title: 'Remove Repository',
                            message:
                                'Remove "${r.name}" from SoloGit? Files on disk will not be deleted.',
                            confirm: 'Remove',
                            onOk: () {
                              state.removeRepository(r.path);
                              state.showToast('Removed ${r.name}');
                            },
                          );
                        },
                      ),
                    ),
                  ],
                )
              else if (active)
                Ico(Ic.check, size: 14, tint: p.accent),
            ],
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
          child: Field(
            value: _query,
            onChange: (v) => setState(() => _query = v),
            placeholder: 'Filter repositories…',
            focusRequester: _focus,
          ),
        ),
        Container(height: 1, color: p.border),
        Expanded(
          child: filtered.isEmpty
              ? Padding(
                  padding: const EdgeInsets.all(14),
                  child: T('No matching repositories.', size: 12, color: p.muted),
                )
              : SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (state.profiles.isEmpty)
                        for (final r in filtered) repoRow(r)
                      else ...[
                        for (final prof in state.profiles)
                          if ((byProfile[prof.id] ?? const []).isNotEmpty) ...[
                            Padding(
                              padding: const EdgeInsets.fromLTRB(12, 8, 12, 2),
                              child: T(
                                prof.label.toUpperCase(),
                                size: 9.5,
                                weight: FontWeight.w700,
                                color: p.muted,
                              ),
                            ),
                            for (final r in byProfile[prof.id]!) repoRow(r),
                          ],
                        if (unassigned.isNotEmpty) ...[
                          Padding(
                            padding: const EdgeInsets.fromLTRB(12, 8, 12, 2),
                            child: T(
                              'UNASSIGNED',
                              size: 9.5,
                              weight: FontWeight.w700,
                              color: p.muted,
                            ),
                          ),
                          for (final r in unassigned) repoRow(r),
                        ],
                      ],
                    ],
                  ),
                ),
        ),
        Container(height: 1, color: p.border),
        Padding(
          padding: const EdgeInsets.all(10),
          child: Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              Btn(
                label: 'Open…',
                icon: Ic.folderOpen,
                onClick: () {
                  widget.onClose();
                  unawaited(AppMenus.openRepo(state));
                },
              ),
              Btn(
                label: 'Init',
                icon: Ic.newFolder,
                onClick: () {
                  widget.onClose();
                  unawaited(AppMenus.initRepo(state, widget.repo));
                },
              ),
              Btn(
                label: 'Clone…',
                icon: Ic.download,
                onClick: () {
                  widget.onClose();
                  AppMenus.cloneRepo(state, widget.repo);
                },
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// GitHub Desktop–style "Current Branch" dropdown button + searchable popover.
class BranchDropdown extends StatelessWidget {
  const BranchDropdown({
    super.key,
    required this.state,
    required this.repo,
  });

  final AppState state;
  final RepoController repo;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final snap = repo.snapshot;
    final info = snap?.info;
    if (info == null) return const SizedBox.shrink();

    final ahead = snap?.ahead ?? 0;
    final behind = snap?.behind ?? 0;

    return Builder(
      builder: (anchorCtx) => HoverBuilder(
        cursor: SystemMouseCursors.click,
        onTap: () {
          _showSidePaneModal(
            anchorCtx,
            title: 'Branches',
            builder: (ctx, close) => _BranchPopover(
              state: state,
              repo: repo,
              onClose: close,
            ),
          );
        },
        builder: (ctx, hov) => Container(
          height: 48,
          constraints: const BoxConstraints(minWidth: 160, maxWidth: 260),
          padding: const EdgeInsets.symmetric(horizontal: 14),
          color: hov ? p.hover : const Color(0x00000000),
          child: Row(
            children: [
              Ico(
                info.isWorktree ? Ic.folderOpen : Ic.branch,
                size: 16,
                tint: info.isDetached ? p.warn : p.accent,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      spacing: 5,
                      children: [
                        Text(
                          info.isDetached ? 'Detached HEAD' : 'Current Branch',
                          maxLines: 1,
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w400,
                            height: 1.2,
                            color: info.isDetached ? p.warn : p.muted,
                            decoration: TextDecoration.none,
                          ),
                        ),
                        if (ahead > 0 || behind > 0)
                          Text(
                            '↑$ahead ↓$behind',
                            style: monoStyle(
                              fontSize: 9.5,
                              color: p.muted,
                              height: 1.0,
                            ).copyWith(decoration: TextDecoration.none),
                          ),
                      ],
                    ),
                    Text(
                      info.headName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: p.text,
                        height: 1.25,
                        decoration: TextDecoration.none,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Ico(Ic.dropDown, size: 16, tint: p.muted),
            ],
          ),
        ),
      ),
    );
  }
}

class _BranchPopover extends StatefulWidget {
  const _BranchPopover({
    required this.state,
    required this.repo,
    required this.onClose,
  });

  final AppState state;
  final RepoController repo;
  final VoidCallback onClose;

  @override
  State<_BranchPopover> createState() => _BranchPopoverState();
}

class _BranchPopoverState extends State<_BranchPopover> {
  String _query = '';
  final FocusNode _focus = FocusNode();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _focus.requestFocus();
    });
  }

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  bool _mergeMode = false;
  String? _openMenuBranch;
  Offset? _menuPos;

  void _confirmMerge(String name, String currentBranch) {
    widget.onClose();
    widget.state.modal = ModalConfirm(
      title: 'Merge Branch',
      message: 'Merge "$name" into "$currentBranch"?',
      confirm: 'Merge',
      onOk: () {
        unawaited(
          widget.repo.mergeBranch(name).then((msg) {
            if (msg != null) {
              widget.state.showToast(msg);
            } else if (widget.repo.conflictedFiles.isNotEmpty) {
              widget.state.showToast(
                'Merge conflicts in ${widget.repo.conflictedFiles.length} file(s)',
                actions: [
                  ToastAction(
                    label: 'Resolve Conflicts',
                    primary: true,
                    onTap: () => widget.repo.setCenterTab('Conflicts'),
                  ),
                ],
              );
            }
          }),
        );
      },
    );
  }

  void _confirmDelete(String name) {
    final repo = widget.repo;
    widget.onClose();
    widget.state.modal = ModalConfirm(
      title: 'Delete Branch',
      message: 'Delete local branch "$name"?',
      confirm: 'Delete',
      onOk: () {
        unawaited(
          repo.deleteBranch(name).then((ok) {
            if (ok) {
              widget.state.showToast('Deleted branch $name');
            } else if (repo.error != null) {
              widget.state.modal = ModalConfirm(
                title: 'Force Delete Branch',
                message:
                    'Branch "$name" may not be fully merged. Force delete it?',
                confirm: 'Force Delete',
                onOk: () {
                  unawaited(
                    repo.deleteBranch(name, force: true).then((ok2) {
                      if (ok2) {
                        widget.state.showToast('Force-deleted $name');
                      }
                    }),
                  );
                },
              );
            }
          }),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final repo = widget.repo;
    final currentName = repo.snapshot?.info.headName ?? 'HEAD';
    final q = _query.trim().toLowerCase();
    final branches = repo.snapshot?.branches ?? const [];
    final allLocal = branches.where((b) => !b.isRemote).toList();
    final defaultBranch = allLocal
        .where(
          (b) =>
              b.name == 'main' || b.name == 'master' || b.name == 'develop',
        )
        .firstOrNull;
    final showDefault =
        defaultBranch != null &&
        (q.isEmpty || defaultBranch.name.toLowerCase().contains(q));
    final local = allLocal
        .where(
          (b) =>
              (!showDefault || b.name != defaultBranch.name) &&
              (q.isEmpty || b.name.toLowerCase().contains(q)),
        )
        .toList();
    final remote = branches
        .where(
          (b) => b.isRemote && (q.isEmpty || b.name.toLowerCase().contains(q)),
        )
        .toList();

    Widget branchRow({
      required String name,
      required bool isCurrent,
      required bool isRemote,
    }) {
      return Stack(
        children: [
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onSecondaryTapDown: (d) => setState(() {
              _menuPos = d.globalPosition;
              _openMenuBranch = name;
            }),
            child: HoverBuilder(
              cursor: SystemMouseCursors.click,
              onTap: () {
                if (_mergeMode) {
                  if (!isCurrent) _confirmMerge(name, currentName);
                  return;
                }
                widget.onClose();
                if (!isCurrent && !isRemote) {
                  unawaited(repo.switchBranch(name));
                }
              },
              builder: (ctx, hov) => Container(
                height: 32,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                color: isCurrent
                    ? p.selected
                    : (hov ? p.hover : const Color(0x00000000)),
                child: Row(
                  spacing: 7,
                  children: [
                    Ico(
                      isRemote ? Ic.remote : Ic.branch,
                      size: 13,
                      tint: isCurrent ? p.accent : p.muted,
                    ),
                    Expanded(
                      child: Text(
                        name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: monoStyle(
                          fontSize: 12,
                          fontWeight: isCurrent
                              ? FontWeight.w600
                              : FontWeight.w400,
                          color: isCurrent
                              ? p.text
                              : (isRemote ? p.muted : p.text),
                        ).copyWith(decoration: TextDecoration.none),
                      ),
                    ),
                    if (_mergeMode && !isCurrent)
                      Text(
                        'Merge',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w600,
                          color: p.accent,
                          decoration: TextDecoration.none,
                        ),
                      )
                    else if (hov && !isCurrent && !isRemote)
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        spacing: 1,
                        children: [
                          Tooltip(
                            message: 'Merge into $currentName',
                            child: IconBtn(
                              icon: Ic.commit,
                              size: 13,
                              color: p.accent,
                              onClick: () => _confirmMerge(name, currentName),
                            ),
                          ),
                          Tooltip(
                            message: 'Delete branch',
                            child: IconBtn(
                              icon: Ic.delete,
                              size: 13,
                              color: p.err,
                              onClick: () => _confirmDelete(name),
                            ),
                          ),
                        ],
                      )
                    else if (isCurrent)
                      Ico(Ic.check, size: 14, tint: p.accent),
                  ],
                ),
              ),
            ),
          ),
          ContextMenu(
            open: _openMenuBranch == name,
            position: _menuPos,
            onDismiss: () => setState(() => _openMenuBranch = null),
            items: [
              if (!isCurrent && !isRemote)
                MenuItem(
                  'Switch to "$name"',
                  icon: Ic.branch,
                  action: () {
                    widget.onClose();
                    unawaited(repo.switchBranch(name));
                  },
                ),
              if (!isRemote)
                MenuItem(
                  'Rename Branch…',
                  icon: Ic.rename,
                  action: () {
                    widget.onClose();
                    AppMenus.renameBranch(widget.state, repo, branch: name);
                  },
                ),
              if (!isCurrent) ...[
                MenuItem(
                  'Merge into "$currentName"',
                  icon: Ic.commit,
                  action: () => _confirmMerge(name, currentName),
                ),
                MenuItem(
                  'Squash Merge into "$currentName"',
                  icon: Ic.compare,
                  action: () {
                    widget.onClose();
                    unawaited(
                      repo.mergeSquash(name).then((msg) {
                        if (msg != null) {
                          widget.state.showToast(
                            'Squash-merged "$name" into staging',
                          );
                        } else if (repo.error != null) {
                          widget.state.showToast(repo.error!);
                        }
                      }),
                    );
                  },
                ),
                MenuItem(
                  'Rebase "$currentName" onto "$name"',
                  icon: Ic.history,
                  action: () {
                    widget.onClose();
                    widget.state.modal = ModalConfirm(
                      title: 'Rebase Branch',
                      message:
                          'Rebase "$currentName" onto "$name"? This rewrites commits on "$currentName".',
                      confirm: 'Rebase',
                      onOk: () => unawaited(
                        repo.startRebase(name).then((msg) {
                          if (msg != null) {
                            widget.state.showToast(
                              'Rebased "$currentName" onto "$name"',
                            );
                          } else if (repo.conflictedFiles.isNotEmpty) {
                            widget.state.showToast(
                              'Rebase paused with ${repo.conflictedFiles.length} conflict(s)',
                              actions: [
                                ToastAction(
                                  label: 'Resolve Conflicts',
                                  onTap: () => repo.setCenterTab('Conflicts'),
                                ),
                              ],
                            );
                          } else if (repo.error != null) {
                            widget.state.showToast(repo.error!);
                          }
                        }),
                      ),
                    );
                  },
                ),
              ],
              MenuItem(
                'Copy Branch Name',
                icon: Ic.copy,
                action: () {
                  Platform.copy(name);
                  widget.state.showToast('Copied "$name"');
                },
              ),
              if (!isCurrent && !isRemote) ...[
                const MenuItem(null),
                MenuItem(
                  'Delete Branch…',
                  icon: Ic.delete,
                  danger: true,
                  action: () => _confirmDelete(name),
                ),
              ],
            ],
          ),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
          child: Row(
            spacing: 6,
            children: [
              Expanded(
                child: Field(
                  value: _query,
                  onChange: (v) => setState(() => _query = v),
                  placeholder: _mergeMode
                      ? 'Filter branch to merge…'
                      : 'Filter branches…',
                  focusRequester: _focus,
                ),
              ),
              Btn(
                label: 'New Branch',
                icon: Ic.add,
                primary: true,
                onClick: () {
                  widget.onClose();
                  AppMenus.newBranch(widget.state, repo);
                },
              ),
            ],
          ),
        ),
        if (_mergeMode)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
            decoration: BoxDecoration(
              color: p.accent.withValues(alpha: 0.14),
              border: Border(
                top: BorderSide(color: p.accent.withValues(alpha: 0.35)),
                bottom: BorderSide(color: p.accent.withValues(alpha: 0.35)),
              ),
            ),
            child: Row(
              spacing: 8,
              children: [
                Ico(Ic.commit, size: 13, tint: p.accent),
                Expanded(
                  child: Text(
                    'Select a branch to merge into $currentName',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: p.accent,
                      decoration: TextDecoration.none,
                    ),
                  ),
                ),
                Clickable(
                  onClick: () => setState(() => _mergeMode = false),
                  cursor: SystemMouseCursors.click,
                  child: T('Cancel', size: 11, color: p.text),
                ),
              ],
            ),
          )
        else
          Container(height: 1, color: p.border),
        Expanded(
          child: (!showDefault && local.isEmpty && remote.isEmpty)
              ? Padding(
                  padding: const EdgeInsets.all(14),
                  child: T('No matching branches.', size: 12, color: p.muted),
                )
              : SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (showDefault) ...[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(12, 8, 12, 2),
                          child: T(
                            'DEFAULT BRANCH',
                            size: 9.5,
                            weight: FontWeight.w700,
                            color: p.muted,
                          ),
                        ),
                        branchRow(
                          name: defaultBranch.name,
                          isCurrent: defaultBranch.isCurrent,
                          isRemote: false,
                        ),
                      ],
                      if (local.isNotEmpty) ...[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(12, 8, 12, 2),
                          child: T(
                            'RECENT BRANCHES (${local.length})',
                            size: 9.5,
                            weight: FontWeight.w700,
                            color: p.muted,
                          ),
                        ),
                        for (final b in local)
                          branchRow(
                            name: b.name,
                            isCurrent: b.isCurrent,
                            isRemote: false,
                          ),
                      ],
                      if (remote.isNotEmpty) ...[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(12, 8, 12, 2),
                          child: T(
                            'OTHER BRANCHES (${remote.length})',
                            size: 9.5,
                            weight: FontWeight.w700,
                            color: p.muted,
                          ),
                        ),
                        for (final b in remote)
                          branchRow(
                            name: b.name,
                            isCurrent: false,
                            isRemote: true,
                          ),
                      ],
                    ],
                  ),
                ),
        ),
        if (repo.snapshot?.info case final info?) ...[
          Container(height: 1, color: p.border),
          Padding(
            padding: const EdgeInsets.all(10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 6,
              children: [
                Btn(
                  label: 'Choose a branch to merge into ${info.headName}',
                  icon: Ic.branch,
                  onClick: () {
                    _showSidePaneModal(
                      context,
                      title: 'Merge into ${info.headName}',
                      leftOffset: 360,
                      width: 340,
                      builder: (ctx, closeMerge) => _MergeBranchPicker(
                        state: widget.state,
                        repo: repo,
                        currentBranch: info.headName,
                        onClose: () {
                          closeMerge();
                          widget.onClose();
                        },
                      ),
                    );
                  },
                ),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    Btn(
                      label: 'Copy Branch',
                      icon: Ic.copy,
                      onClick: () {
                        widget.onClose();
                        Platform.copy(info.headName);
                        widget.state.showToast('Copied "${info.headName}"');
                      },
                    ),
                    Btn(
                      label: 'Add Worktree…',
                      icon: Ic.folderOpen,
                      onClick: () {
                        widget.onClose();
                        AppMenus.addWorktree(widget.state, repo);
                      },
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

class _MergeBranchPicker extends StatefulWidget {
  const _MergeBranchPicker({
    required this.state,
    required this.repo,
    required this.currentBranch,
    required this.onClose,
  });

  final AppState state;
  final RepoController repo;
  final String currentBranch;
  final VoidCallback onClose;

  @override
  State<_MergeBranchPicker> createState() => _MergeBranchPickerState();
}

class _MergeBranchPickerState extends State<_MergeBranchPicker> {
  String _query = '';
  final FocusNode _focus = FocusNode();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _focus.requestFocus();
    });
  }

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  void _confirmMerge(String name) {
    final currentBranch = widget.currentBranch;
    widget.onClose();
    widget.state.modal = ModalConfirm(
      title: 'Merge Branch',
      message: 'Merge "$name" into "$currentBranch"?',
      confirm: 'Merge',
      onOk: () {
        unawaited(
          widget.repo.mergeBranch(name).then((msg) {
            if (msg != null) {
              widget.state.showToast(msg);
            } else if (widget.repo.conflictedFiles.isNotEmpty) {
              widget.state.showToast(
                'Merge conflicts in ${widget.repo.conflictedFiles.length} file(s)',
                actions: [
                  ToastAction(
                    label: 'Resolve Conflicts',
                    primary: true,
                    onTap: () => widget.repo.setCenterTab('Conflicts'),
                  ),
                ],
              );
            }
          }),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final q = _query.trim().toLowerCase();
    final branches = (widget.repo.snapshot?.branches ?? const [])
        .where(
          (b) => !b.isCurrent && (q.isEmpty || b.name.toLowerCase().contains(q)),
        )
        .toList();
    final local = branches.where((b) => !b.isRemote).toList();
    final remote = branches.where((b) => b.isRemote).toList();

    Widget row(String name, bool isRemote) => HoverBuilder(
      cursor: SystemMouseCursors.click,
      onTap: () => _confirmMerge(name),
      builder: (ctx, hov) => Container(
        height: 32,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        color: hov ? p.hover : const Color(0x00000000),
        child: Row(
          spacing: 7,
          children: [
            Ico(
              isRemote ? Ic.remote : Ic.branch,
              size: 13,
              tint: isRemote ? p.muted : p.accent,
            ),
            Expanded(
              child: Text(
                name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: monoStyle(
                  fontSize: 12,
                  color: isRemote ? p.muted : p.text,
                ).copyWith(decoration: TextDecoration.none),
              ),
            ),
            if (hov)
              Text(
                'Merge',
                style: TextStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w600,
                  color: p.accent,
                  decoration: TextDecoration.none,
                ),
              ),
          ],
        ),
      ),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
          child: Field(
            value: _query,
            onChange: (v) => setState(() => _query = v),
            placeholder: 'Filter branch to merge…',
            focusRequester: _focus,
          ),
        ),
        Container(height: 1, color: p.border),
        Expanded(
          child: (local.isEmpty && remote.isEmpty)
              ? Padding(
                  padding: const EdgeInsets.all(14),
                  child: T(
                    'No branches available to merge.',
                    size: 12,
                    color: p.muted,
                  ),
                )
              : SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (local.isNotEmpty) ...[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(12, 8, 12, 2),
                          child: T(
                            'LOCAL BRANCHES (${local.length})',
                            size: 9.5,
                            weight: FontWeight.w700,
                            color: p.muted,
                          ),
                        ),
                        for (final b in local) row(b.name, false),
                      ],
                      if (remote.isNotEmpty) ...[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(12, 8, 12, 2),
                          child: T(
                            'REMOTE BRANCHES (${remote.length})',
                            size: 9.5,
                            weight: FontWeight.w700,
                            color: p.muted,
                          ),
                        ),
                        for (final b in remote) row(b.name, true),
                      ],
                    ],
                  ),
                ),
        ),
      ],
    );
  }
}
