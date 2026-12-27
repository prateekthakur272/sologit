// ignore_for_file: constant_identifier_names, non_constant_identifier_names, deprecated_member_use
import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show Tooltip;
import 'package:sologit/app/app_state.dart';
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/field.dart';
import 'package:sologit/components/layout.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/overlay.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/features/shell/menus.dart';
import 'package:sologit/features/shell/modals.dart';
import 'package:sologit/features/shell/title_menus.dart';
import 'package:sologit/features/shell/window_chrome.dart';
import 'package:sologit/platform/platform.dart';
import 'package:sologit/state/repo_controller.dart';
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';
import 'package:sologit/ui/commit_graph.dart';
import 'package:sologit/ui/commit_panel.dart';
import 'package:sologit/ui/conflict_resolver.dart';
import 'package:sologit/ui/diff_viewer.dart';
import 'package:sologit/ui/top_selectors.dart';
import 'package:sologit/ui/working_tree.dart';
import 'package:sologit/ui/worktree_tabs.dart';
import 'package:sologit/utils/app_config.dart';
import 'package:sologit/utils/issue_report.dart';

bool closeTitleMenu(AppState state) {
  if (state.titleMenu.open == null) return false;
  state.titleMenu.close();
  return true;
}

bool handleKey(AppState state, KeyEvent e, {RepoController? repo}) {
  if (e is KeyUpEvent) return false;
  final k = e.logicalKey;
  if (k == LogicalKeyboardKey.escape && closeTitleMenu(state)) return true;
  final kb = HardwareKeyboard.instance;
  final mod = kb.isMetaPressed || kb.isControlPressed;
  if (!mod) return false;

  if (k == LogicalKeyboardKey.keyK || k == LogicalKeyboardKey.keyP) {
    state.modal = state.modal is ModalPalette ? null : const ModalPalette();
    return true;
  }
  if (k == LogicalKeyboardKey.keyB) {
    state.sidebarVisible = !state.sidebarVisible;
    return true;
  }
  if (k == LogicalKeyboardKey.keyR && repo != null && repo.activePath != null) {
    unawaited(repo.refresh());
    return true;
  }
  if (repo != null && repo.activePath != null) {
    if (k == LogicalKeyboardKey.digit1) {
      repo.setCenterTab('Changes');
      return true;
    }
    if (k == LogicalKeyboardKey.digit2) {
      repo.setCenterTab('History');
      return true;
    }
    if (k == LogicalKeyboardKey.digit3) {
      repo.setCenterTab('Stashes');
      return true;
    }
    if (k == LogicalKeyboardKey.digit4) {
      repo.setCenterTab('Conflicts');
      return true;
    }
    if (k == LogicalKeyboardKey.digit5) {
      repo.setCenterTab('Reflog');
      return true;
    }
  }
  if (k == LogicalKeyboardKey.keyO) {
    unawaited(() async {
      final dir = await Platform.pickDirectory('Open Git Repository');
      if (dir != null) state.addRepository(dir);
    }());
    return true;
  }
  if (k == LogicalKeyboardKey.keyW) {
    final repo = state.activeRepo;
    if (repo != null) {
      state.removeRepository(repo.path);
      return true;
    }
    return false;
  }
  if (k == LogicalKeyboardKey.comma) {
    state.modal = const ModalSettings();
    return true;
  }
  if (k == LogicalKeyboardKey.equal ||
      k == LogicalKeyboardKey.add ||
      k == LogicalKeyboardKey.numpadAdd) {
    state.zoom(1);
    return true;
  }
  if (k == LogicalKeyboardKey.minus || k == LogicalKeyboardKey.numpadSubtract) {
    state.zoom(-1);
    return true;
  }
  if (k == LogicalKeyboardKey.digit0 || k == LogicalKeyboardKey.numpad0) {
    state.zoom(0);
    return true;
  }
  return false;
}

const double TITLE_BAR_HEIGHT = 30;

/// Main desktop shell wired directly to `RepoController` (Rust/FRB backend).
class SoloGitApp extends StatefulWidget {
  const SoloGitApp({
    super.key,
    required this.state,
    required this.repo,
    this.chrome = WindowChrome.none,
  });

  final AppState state;
  final RepoController repo;
  final WindowChrome chrome;

  @override
  State<SoloGitApp> createState() => _SoloGitAppState();
}

class _SoloGitAppState extends State<SoloGitApp> {
  final MenuOverlay menuOverlay = MenuOverlay();
  List<Object?> _layout = const [];
  Timer? _layoutTimer;
  String? _lastSyncedRepo;

  void _onStateChanged() {
    final now = widget.state.layoutSnapshot();
    if (!_listEq(now, _layout)) {
      _layout = now;
      _layoutTimer?.cancel();
      _layoutTimer = Timer(
        const Duration(milliseconds: 500),
        () => widget.state.persist(),
      );
    }

    final target = widget.state.activeRepoPath;
    if (target != _lastSyncedRepo) {
      _lastSyncedRepo = target;
      if (target != null) {
        unawaited(widget.repo.openRepository(target));
      } else {
        widget.repo.clearRepository();
      }
    }
  }

  static bool _listEq(List<Object?> a, List<Object?> b) {
    if (a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i] != b[i]) return false;
    }
    return true;
  }

  @override
  void initState() {
    super.initState();
    _layout = widget.state.layoutSnapshot();
    _lastSyncedRepo = widget.state.activeRepoPath;
    widget.state.addListener(_onStateChanged);
    if (_lastSyncedRepo != null && widget.repo.bridgeReady) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && widget.state.activeRepoPath != null) {
          unawaited(widget.repo.openRepository(widget.state.activeRepoPath!));
        }
      });
    }
  }

  @override
  void dispose() {
    _layoutTimer?.cancel();
    widget.state.removeListener(_onStateChanged);
    menuOverlay.dispose();
    super.dispose();
  }

  void _pointerDown(PointerDownEvent e) {
    final tm = widget.state.titleMenu;
    if (tm.open != null) {
      final pos = e.position;
      final inPanel = tm.panel?.contains(pos) == true;
      final inAnchor = tm.anchors.values.any((r) => r.contains(pos));
      if (!inPanel && !inAnchor) tm.close();
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = widget.state;
    final repo = widget.repo;
    return ListenableBuilder(
      listenable: Listenable.merge([state, repo]),
      builder: (context, _) {
        final p = context.pal;
        return LocalMenuOverlay(
          value: menuOverlay,
          child: Listener(
            behavior: HitTestBehavior.translucent,
            onPointerDown: _pointerDown,
            child: Container(
              color: p.bg,
              child: Stack(
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _TitleBar(state: state, repo: repo, chrome: widget.chrome),
                      _TopBar(state: state, repo: repo),
                      if (repo.snapshot != null)
                        WorktreeTabs(
                          worktrees: repo.snapshot!.worktrees,
                          activePath: repo.snapshot!.info.workdir,
                          onSelectWorktree: (path) => state.addRepository(path),
                          onAddWorktree: () {
                            state.modal = ModalPrompt(
                              title: 'Add Worktree',
                              initial: '',
                              label: 'Existing branch name',
                              confirm: 'Choose Folder…',
                              onOk: (branch) {
                                unawaited(() async {
                                  final dir = await Platform.pickDirectory(
                                    'Choose Worktree Folder',
                                  );
                                  if (dir != null) {
                                    final ok =
                                        await repo.createWorktree(dir, branch);
                                    if (ok) {
                                      state.showToast(
                                        'Added worktree for $branch',
                                      );
                                    }
                                  }
                                }());
                              },
                            );
                          },
                          onRemoveWorktree: (path) {
                            state.modal = ModalConfirm(
                              title: 'Remove Worktree',
                              message: 'Remove linked worktree at "$path"?',
                              confirm: 'Remove',
                              onOk: () {
                                unawaited(repo.removeWorktree(path).then((ok) {
                                  if (ok) state.showToast('Removed worktree');
                                }));
                              },
                            );
                          },
                        ),
                      if (repo.missingGit)
                        Container(
                          color: p.warn.withValues(alpha: 0.16),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 6,
                          ),
                          child: Row(
                            spacing: 8,
                            children: [
                              Ico(Ic.warning, tint: p.warn, size: 15),
                              Expanded(
                                child: T(
                                  'Git executable was not found on PATH. Install Git to enable mutations and status.',
                                  color: p.warn,
                                  size: 12,
                                ),
                              ),
                              Btn(
                                label: 'Install Git…',
                                onClick: () =>
                                    state.modal = const ModalInstallGit(),
                              ),
                            ],
                          ),
                        ),
                      if (repo.error != null)
                        Container(
                          color: p.err.withValues(alpha: 0.14),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 6,
                          ),
                          child: Row(
                            spacing: 8,
                            children: [
                              Ico(Ic.error, tint: p.err, size: 15),
                              Expanded(
                                child: T(
                                  repo.error!,
                                  color: p.err,
                                  size: 12,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              IconBtn(
                                icon: Ic.close,
                                size: 14,
                                onClick: () {
                                  repo.error = null;
                                  repo.refresh();
                                },
                              ),
                            ],
                          ),
                        ),
                      Expanded(child: _Body(state: state, repo: repo)),
                      _StatusBar(state: state, repo: repo),
                    ],
                  ),
                  Modals(
                    state: state,
                    repo: repo,
                    onRecheckGit: () async {
                      await repo.init();
                      return !repo.missingGit;
                    },
                  ),
                  MenuOverlayHost(overlay: menuOverlay),
                  if (state.toast case final msg?)
                    Positioned(
                      right: 14,
                      bottom: 32,
                      child: _ToastBanner(
                        key: ValueKey(msg),
                        message: msg,
                        actions: state.toastActions,
                        onDismiss: () => state.toast = null,
                      ),
                    ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _ToastBanner extends StatelessWidget {
  const _ToastBanner({
    super.key,
    required this.message,
    required this.actions,
    required this.onDismiss,
  });

  final String message;
  final List<ToastAction> actions;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final lower = message.toLowerCase();
    final isErr =
        lower.contains('fail') ||
        lower.contains('error') ||
        lower.contains('couldn\'t') ||
        lower.contains('not found');
    final isWarn =
        !isErr && (lower.contains('warning') || lower.contains('conflict'));
    final isOk =
        !isErr &&
        !isWarn &&
        (lower.contains('committed') ||
            lower.contains('pushed') ||
            lower.contains('pulled') ||
            lower.contains('published') ||
            lower.contains('applied') ||
            lower.contains('popped') ||
            lower.contains('dropped') ||
            lower.contains('deleted') ||
            lower.contains('copied') ||
            lower.contains('saved') ||
            lower.contains('detected') ||
            lower.contains('switched') ||
            lower.contains('undid') ||
            lower.contains('resolved') ||
            lower.contains('up to date') ||
            lower.contains('initialized') ||
            lower.contains('cloned') ||
            lower.contains('stashed') ||
            lower.contains('moved head'));

    final (Color accent, IconData icon) = isErr
        ? (p.err, Ic.error)
        : isWarn
        ? (p.warn, Ic.warning)
        : isOk
        ? (p.ok, Ic.checkCircle)
        : (p.accent, Ic.info);

    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 160),
      curve: Curves.easeOutCubic,
      builder: (ctx, t, child) => Opacity(
        opacity: t,
        child: Transform.translate(
          offset: Offset((1 - t) * 18, 0),
          child: child,
        ),
      ),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minWidth: 300, maxWidth: 420),
        child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: p.panel,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: p.border, width: 1),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF000000)
                    .withValues(alpha: p.dark ? 0.5 : 0.18),
                blurRadius: 16,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: IntrinsicHeight(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(width: 3, color: accent),
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Padding(
                        padding: const EdgeInsets.fromLTRB(10, 9, 6, 9),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 8,
                          children: [
                            Padding(
                              padding: const EdgeInsets.only(top: 1),
                              child: Ico(icon, size: 15, tint: accent),
                            ),
                            Expanded(
                              child: Text(
                                message,
                                maxLines: 4,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12,
                                  height: 1.35,
                                  fontWeight: FontWeight.w400,
                                  color: p.text,
                                  decoration: TextDecoration.none,
                                ),
                              ),
                            ),
                            IconBtn(
                              icon: Ic.close,
                              size: 13,
                              color: p.muted,
                              onClick: onDismiss,
                            ),
                          ],
                        ),
                      ),
                      if (actions.isNotEmpty)
                        Container(
                          padding: const EdgeInsets.fromLTRB(10, 6, 10, 8),
                          decoration: BoxDecoration(
                            border: Border(
                              top: BorderSide(
                                color: p.border.withValues(alpha: 0.6),
                              ),
                            ),
                          ),
                          child: Wrap(
                            alignment: WrapAlignment.end,
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              for (final a in actions)
                                Btn(
                                  label: a.label,
                                  primary: a.primary,
                                  onClick: () {
                                    onDismiss();
                                    a.onTap();
                                  },
                                ),
                            ],
                          ),
                        ),
                    ],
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

class _TitleBar extends StatelessWidget {
  const _TitleBar({
    required this.state,
    required this.repo,
    required this.chrome,
  });
  final AppState state;
  final RepoController repo;
  final WindowChrome chrome;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final info = repo.snapshot?.info;
    final title = info != null
        ? '${AppConfig.NAME} — ${info.name}'
        : '${AppConfig.NAME} — a desktop Git client';

    final onAccent = p.dark
        ? const Color(0xFF0A1410)
        : const Color(0xFFFFFFFF);

    return chrome.dragArea(
      Container(
        height: TITLE_BAR_HEIGHT,
        color: p.accent,
        child: DrawBottomBorder(
          color: p.dark
              ? const Color(0xFF000000).withValues(alpha: 0.18)
              : const Color(0xFF000000).withValues(alpha: 0.14),
          child: TitleBarDoubleClick(
            chrome: chrome,
            child: LayoutBuilder(
              builder: (context, c) => Stack(
                children: [
                  Positioned.fill(
                    child: Padding(
                      padding: const EdgeInsets.only(left: 10),
                      child: Row(
                        spacing: 6,
                        children: [
                          if (chrome.leftInset > 0)
                            SizedBox(width: chrome.leftInset),
                          if (chrome.inlineMenus) ...[
                            Ico(Ic.logo, tint: onAccent, size: 16),
                            TitleMenus(
                              menus: AppMenus.build(
                                state,
                                repo: repo,
                                isMac: false,
                                quit: chrome.onQuit,
                                minimize: chrome.onMinimize,
                              ),
                              tm: state.titleMenu,
                            ),
                          ],
                          const Spacer(),
                          if (chrome.controls != null) chrome.controls!,
                        ],
                      ),
                    ),
                  ),
                  if (!chrome.inlineMenus || c.maxWidth >= 900)
                    Positioned.fill(
                      child: IgnorePointer(
                        child: Center(
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 420),
                            child: T(
                              title,
                              color: onAccent.withValues(alpha: 0.9),
                              size: 12,
                              weight: FontWeight.w600,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _TopBar extends StatelessWidget {
  const _TopBar({required this.state, required this.repo});
  final AppState state;
  final RepoController repo;

  Future<void> _openPicker() async {
    final dir = await Platform.pickDirectory('Open Git Repository');
    if (dir != null) state.addRepository(dir);
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final info = repo.snapshot?.info;

    return Container(
      height: 48,
      color: p.panel,
      child: DrawBottomBorder(
        color: p.border,
        child: Row(
          children: [
            const SizedBox(width: 12),
            Container(
              width: 26,
              height: 26,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: p.accent.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(6),
                border: Border.all(color: p.accent.withValues(alpha: 0.3)),
              ),
              child: Ico(Ic.logo, tint: p.accent, size: 16),
            ),
            const SizedBox(width: 8),
            const T(AppConfig.NAME, weight: FontWeight.w700, size: 14),
            const SizedBox(width: 12),
            if (info != null) ...[
              Container(width: 1, height: 48, color: p.border),
              Expanded(
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Flexible(child: RepoDropdown(state: state, repo: repo)),
                      Container(width: 1, height: 48, color: p.border),
                      Flexible(child: BranchDropdown(state: state, repo: repo)),
                      Container(width: 1, height: 48, color: p.border),
                      _SyncButton(state: state, repo: repo),
                      Container(width: 1, height: 48, color: p.border),
                      if (repo.conflictedFiles.isNotEmpty) ...[
                        Padding(
                          padding: const EdgeInsets.only(left: 10),
                          child: Clickable(
                            onClick: () => repo.setCenterTab(
                              repo.centerTab == 'Conflicts'
                                  ? 'Changes'
                                  : 'Conflicts',
                            ),
                            cursor: SystemMouseCursors.click,
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: p.err.withValues(alpha: 0.16),
                                borderRadius: BorderRadius.circular(5),
                                border: Border.all(
                                  color: p.err.withValues(alpha: 0.45),
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                spacing: 4,
                                children: [
                                  Ico(Ic.warning, size: 13, tint: p.err),
                                  Text(
                                    'Conflicts (${repo.conflictedFiles.length})',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                      height: 1.0,
                                      color: p.err,
                                      decoration: TextDecoration.none,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ] else
              const Spacer(),
            if (repo.loading || repo.mutating) ...[
              T(
                repo.remoteStatus ?? (repo.loading ? 'refreshing…' : 'working…'),
                size: 11,
                color: p.accent,
              ),
              const SizedBox(width: 10),
            ],
            if (info == null)
              Btn(
                label: 'Open Repo',
                icon: Ic.folderOpen,
                onClick: () => unawaited(_openPicker()),
              ),
            const SizedBox(width: 12),
          ],
        ),
      ),
    );
  }
}

class _SyncButton extends StatefulWidget {
  const _SyncButton({required this.state, required this.repo});
  final AppState state;
  final RepoController repo;

  @override
  State<_SyncButton> createState() => _SyncButtonState();
}

class _SyncButtonState extends State<_SyncButton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _anim = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
  );
  bool _syncing = false;
  String? _activeKind; // 'fetch' | 'pull' | 'push' | 'sync'

  @override
  void dispose() {
    _anim.dispose();
    super.dispose();
  }

  Future<void> _run(String kind, Future<void> Function() fn) async {
    if (_syncing) return;
    setState(() {
      _syncing = true;
      _activeKind = kind;
    });
    _anim.repeat();
    try {
      await fn();
    } finally {
      if (mounted) {
        _anim
          ..stop()
          ..reset();
        setState(() {
          _syncing = false;
          _activeKind = null;
        });
      }
    }
  }

  Future<void> _push() async {
    final msg = await widget.repo.push();
    if (msg != null) {
      widget.state.showToast(msg);
    } else if (widget.repo.error != null &&
        widget.repo.error!.toLowerCase().contains('no upstream')) {
      final branch = widget.repo.snapshot?.info.headName;
      if (branch != null && branch.isNotEmpty) {
        widget.state.modal = ModalConfirm(
          title: 'Publish Branch',
          message:
              'Branch "$branch" has no upstream. Publish it to origin/$branch?',
          confirm: 'Publish',
          onOk: () {
            unawaited(
              _run('push', () async {
                final m = await widget.repo.push(setUpstream: true);
                if (m != null) widget.state.showToast(m);
              }),
            );
          },
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final repo = widget.repo;
    final state = widget.state;
    final snap = repo.snapshot;
    final ahead = snap?.ahead ?? 0;
    final behind = snap?.behind ?? 0;
    final busy = _syncing || repo.loading || repo.mutating;

    final IconData icon;
    final String label;
    final String subtitle;
    final String tooltip;
    final bool highlight;
    final String kind;
    final Future<void> Function() action;

    if (behind > 0 && ahead > 0) {
      icon = Ic.fetch;
      label = _activeKind == 'sync' ? 'Syncing…' : 'Pull & Push';
      subtitle = _activeKind == 'sync'
          ? 'Updating with origin…'
          : '$behind behind · $ahead ahead';
      tooltip = 'Pull $behind commit(s) then push $ahead commit(s)';
      highlight = true;
      kind = 'sync';
      action = () async {
        final msg = await repo.pull();
        if (msg != null) {
          await _push();
        }
      };
    } else if (behind > 0) {
      icon = Ic.pull;
      label = _activeKind == 'pull' ? 'Pulling…' : 'Pull origin';
      subtitle = _activeKind == 'pull'
          ? 'Receiving commits…'
          : '$behind commit${behind == 1 ? '' : 's'} behind';
      tooltip = 'Pull $behind commit(s) from remote (fast-forward only)';
      highlight = true;
      kind = 'pull';
      action = () async {
        final msg = await repo.pull();
        if (msg != null) state.showToast(msg);
      };
    } else if (ahead > 0) {
      icon = Ic.push;
      label = _activeKind == 'push' ? 'Pushing…' : 'Push origin';
      subtitle = _activeKind == 'push'
          ? 'Uploading commits…'
          : '$ahead commit${ahead == 1 ? '' : 's'} ahead';
      tooltip = 'Push $ahead commit(s) to remote';
      highlight = true;
      kind = 'push';
      action = _push;
    } else {
      icon = Ic.fetch;
      label = _activeKind == 'fetch' ? 'Fetching…' : 'Fetch origin';
      subtitle = _activeKind == 'fetch'
          ? 'Checking remotes…'
          : 'Check remotes for updates';
      tooltip = 'Fetch latest changes from remotes';
      highlight = false;
      kind = 'fetch';
      action = () async {
        final msg = await repo.fetch();
        if (msg != null) state.showToast(msg);
      };
    }

    Widget buildIcon(Color tint) {
      final base = Ico(icon, size: 16, tint: tint);
      if (!_syncing) return base;
      if (_activeKind == 'pull') {
        return AnimatedBuilder(
          animation: _anim,
          builder: (ctx, child) {
            final t = (_anim.value < 0.5 ? _anim.value : 1 - _anim.value) * 2;
            return Transform.translate(
              offset: Offset(0, -1.5 + t * 4.5),
              child: child,
            );
          },
          child: base,
        );
      }
      if (_activeKind == 'push') {
        return AnimatedBuilder(
          animation: _anim,
          builder: (ctx, child) {
            final t = (_anim.value < 0.5 ? _anim.value : 1 - _anim.value) * 2;
            return Transform.translate(
              offset: Offset(0, 1.5 - t * 4.5),
              child: child,
            );
          },
          child: base,
        );
      }
      return RotationTransition(turns: _anim, child: base);
    }

    return Tooltip(
      message: tooltip,
      child: HoverBuilder(
        cursor: busy ? SystemMouseCursors.basic : SystemMouseCursors.click,
        onTap: busy ? null : () => unawaited(_run(kind, action)),
        builder: (ctx, hov) => Opacity(
          opacity: (!busy || _syncing) ? 1.0 : 0.55,
          child: Container(
            height: 48,
            constraints: const BoxConstraints(minWidth: 175),
            padding: const EdgeInsets.symmetric(horizontal: 14),
            color: hov ? p.hover : const Color(0x00000000),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: 10,
              children: [
                buildIcon(
                  (_syncing || highlight)
                      ? p.accent
                      : p.accent.withValues(alpha: hov ? 1.0 : 0.78),
                ),
                Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      maxLines: 1,
                      style: TextStyle(
                        fontSize: 12.5,
                        height: 1.2,
                        fontWeight: FontWeight.w600,
                        color: (_syncing || highlight) ? p.accent : p.text,
                        decoration: TextDecoration.none,
                      ),
                    ),
                    Text(
                      subtitle,
                      maxLines: 1,
                      style: TextStyle(
                        fontSize: 10.5,
                        height: 1.2,
                        color: p.muted,
                        decoration: TextDecoration.none,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Body extends StatelessWidget {
  const _Body({required this.state, required this.repo});
  final AppState state;
  final RepoController repo;

  Future<void> _openPicker() async {
    final dir = await Platform.pickDirectory('Open Git Repository');
    if (dir != null) state.addRepository(dir);
  }

  @override
  Widget build(BuildContext context) {
    if (state.activeRepoPath == null) {
      return _Welcome(
        state: state,
        repo: repo,
        onOpenRepo: () => unawaited(_openPicker()),
      );
    }
    return _Workspace(state: state, repo: repo);
  }
}

class _Workspace extends StatelessWidget {
  const _Workspace({required this.state, required this.repo});
  final AppState state;
  final RepoController repo;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final stagedCount = repo.status.where((e) => e.isStaged).length;
    final unstagedCount = repo.status.where((e) => e.isUnstaged).length;

    final isHistoryTab =
        repo.centerTab == 'History' ||
        repo.centerTab == 'Graph' ||
        repo.centerTab == 'Reflog';
    final isStashesTab = repo.centerTab == 'Stashes';

    final center = Container(
      color: p.bg,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            color: p.panel,
            child: Tabs(
              items: const ['Changes', 'History', 'Stashes'],
              selected: isHistoryTab
                  ? 'History'
                  : (isStashesTab ? 'Stashes' : 'Changes'),
              badge: (tab) => switch (tab) {
                'Changes' => '${stagedCount + unstagedCount}',
                'Stashes' => '${repo.stashes.length}',
                _ => '${repo.graph?.rows.length ?? 0}',
              },
              onSelect: repo.setCenterTab,
            ),
          ),
          Expanded(
            child: isStashesTab
                ? _StashesTab(state: state, repo: repo)
                : isHistoryTab
                ? _HistoryTab(state: state, repo: repo)
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(
                        child: WorkingTreeView(
                          entries: repo.status,
                          selectedPath: repo.selectedFilePath,
                          selectedStaged: repo.selectedFileStaged,
                          mutating: repo.mutating,
                          repoWorkdir: repo.snapshot?.info.workdir,
                          treeMode: state.settings.changesTreeMode,
                          onUntrackAndIgnore: (path) => unawaited(
                            repo.untrackAndIgnore(path).then((ok) {
                              state.showToast(
                                ok
                                    ? 'Untracked & ignored "$path"'
                                    : (repo.error ?? 'Failed to ignore'),
                              );
                            }),
                          ),
                          onPurgeFromHistory: (path) =>
                              AppMenus.purgePathFromHistory(
                                state,
                                repo,
                                initialPath: path,
                              ),
                          onToggleTreeMode: (v) => state.updateSettings(
                            state.settings.copyWith(changesTreeMode: v),
                          ),
                          onSelectFile: (path, staged) => unawaited(
                            repo.selectFile(path, staged: staged),
                          ),
                          onStageFile: (path) =>
                              unawaited(repo.stageFile(path)),
                          onUnstageFile: (path) =>
                              unawaited(repo.unstageFile(path)),
                          onStageFolder: (paths) =>
                              unawaited(repo.stageFolder(paths)),
                          onUnstageFolder: (paths) =>
                              unawaited(repo.unstageFolder(paths)),
                          onDiscardAll: () {
                            state.modal = ModalConfirm(
                              title: 'Discard All Changes',
                              message:
                                  'Discard all unstaged tracked changes and delete untracked files?',
                              confirm: 'Discard All',
                              onOk: () => unawaited(repo.discardAll()),
                            );
                          },
                          onDiscardFile: (path, isUntracked) {
                            state.modal = ModalConfirm(
                              title: 'Discard Changes',
                              message: isUntracked
                                  ? 'Delete untracked file "$path"?'
                                  : 'Discard all unstaged changes in "$path"?',
                              confirm: 'Discard',
                              onOk: () {
                                unawaited(
                                  repo.discardFile(
                                    path,
                                    isUntracked: isUntracked,
                                  ),
                                );
                              },
                            );
                          },
                          onStageAll: () => unawaited(repo.stageAll()),
                          onUnstageAll: () => unawaited(repo.unstageAll()),
                        ),
                      ),
                      CommitPanel(
                        stagedCount: stagedCount,
                        mutating: repo.mutating,
                        error: repo.commitError,
                        onCommit: repo.commit,
                        onUndoLastCommit: (repo.snapshot?.info.isEmpty ?? true)
                            ? null
                            : () {
                                state.modal = ModalConfirm(
                                  title: 'Undo Last Commit',
                                  message:
                                      'Soft-reset HEAD~1? Your committed changes will remain staged.',
                                  confirm: 'Undo',
                                  onOk: () {
                                    unawaited(
                                      repo.undoLastCommit().then((ok) {
                                        if (ok) {
                                          state.showToast('Undid last commit');
                                        }
                                      }),
                                    );
                                  },
                                );
                              },
                      ),
                    ],
                  ),
          ),
        ],
      ),
    );

    final Widget right;
    if (repo.centerTab == 'Conflicts') {
      right = Container(
        color: p.bg,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _RightPaneHeader(
              title: 'CONFLICTS (${repo.conflictedFiles.length})',
              onBack: () => repo.setCenterTab('Changes'),
            ),
            Expanded(
              child: ConflictResolverView(
                conflictedFiles: repo.conflictedFiles,
                selectedFile: repo.selectedConflictFile,
                mutating: repo.mutating,
                onSelectFile: (path) =>
                    unawaited(repo.selectConflictFile(path)),
                onAutoResolveAll: (strategy) {
                  unawaited(repo.autoResolveAll(strategy).then((r) {
                    if (r != null) {
                      state.showToast(
                        'Resolved ${r.blocksResolved} conflict(s); ${r.remainingFiles.length} file(s) remaining',
                      );
                    }
                  }));
                },
                onResolveBlock: (path, idx, choice) => unawaited(
                  repo.resolveConflictBlock(path, idx, choice),
                ),
                onAbortMerge: () => unawaited(repo.abortMerge()),
                onContinueRebase: () => unawaited(repo.continueRebase()),
                onAbortRebase: () => unawaited(repo.abortRebase()),
              ),
            ),
          ],
        ),
      );
    } else {
      final showCommitFiles = isHistoryTab &&
          repo.selectedCommitId != null &&
          repo.commitFiles.isNotEmpty;
      right = Container(
        color: p.bg,
        child: showCommitFiles
            ? _CommitDiffSplit(state: state, repo: repo)
            : DiffViewer(
                diff: repo.currentDiff,
                loading: repo.diffLoading,
                sideBySide: state.settings.diffSideBySide,
                showLineNumbers: state.settings.showLineNumbers,
                onToggleSideBySide: (v) => state.updateSettings(
                  state.settings.copyWith(diffSideBySide: v),
                ),
              ),
      );
    }

    if (!state.sidebarVisible) return right;
    return SplitPane(
      vertical: false,
      fraction: state.splitFraction,
      onFraction: (f) => state.splitFraction = f,
      first: center,
      second: right,
    );
  }
}

class _HistoryTab extends StatelessWidget {
  const _HistoryTab({required this.state, required this.repo});
  final AppState state;
  final RepoController repo;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          height: 36,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            color: p.panel,
            border: Border(bottom: BorderSide(color: p.border, width: 1)),
          ),
          child: Row(
            children: [
              SectionLabel('COMMITS (${repo.graph?.rows.length ?? 0})'),
              const Spacer(),
              HoverBuilder(
                cursor: SystemMouseCursors.click,
                onTap: () => state.updateSettings(
                  state.settings.copyWith(
                    showCommitGraph: !state.settings.showCommitGraph,
                  ),
                ),
                builder: (ctx, hov) {
                  final on = state.settings.showCommitGraph;
                  return Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: hov ? p.hover : const Color(0x00000000),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      spacing: 5,
                      children: [
                        Container(
                          width: 13,
                          height: 13,
                          decoration: BoxDecoration(
                            color: on ? p.accent : const Color(0x00000000),
                            borderRadius: BorderRadius.circular(3),
                            border: Border.all(
                              color: on ? p.accent : p.muted,
                              width: 1.2,
                            ),
                          ),
                          child: on
                              ? Icon(
                                  Ic.check,
                                  size: 10,
                                  color: p.dark
                                      ? const Color(0xFF0A1410)
                                      : const Color(0xFFFFFFFF),
                                )
                              : null,
                        ),
                        Text(
                          'Graph',
                          style: TextStyle(
                            fontSize: 11.5,
                            height: 1.0,
                            fontWeight: FontWeight.w500,
                            color: on ? p.text : p.muted,
                            decoration: TextDecoration.none,
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ],
          ),
        ),
        Expanded(
          child: CommitGraphView(
            page: repo.graph,
            selectedCommitId: repo.selectedCommitId,
            showGraph: state.settings.showCommitGraph,
            onSelectCommit: (id) => unawaited(repo.selectCommit(id)),
            onLoadMore: () => unawaited(repo.loadMoreCommits()),
            onCherryPick: (id) {
              unawaited(
                repo.cherryPickCommit(id).then((ok) {
                  if (ok) state.showToast('Cherry-picked commit');
                }),
              );
            },
            onRevert: (id) {
              unawaited(
                repo.revertCommit(id).then((ok) {
                  if (ok) state.showToast('Reverted commit');
                }),
              );
            },
            onCreateTag: (id) => AppMenus.createTag(state, repo, target: id),
            onRebaseOnto: (id) =>
                AppMenus.startRebase(state, repo, target: id),
            onTimeTravel: (id, mode) {
              final shortId = id.length > 7 ? id.substring(0, 7) : id;
              final desc = mode == 'detach'
                  ? 'Detach HEAD at $shortId to inspect this snapshot without moving your branch?'
                  : 'Keep-reset HEAD to $shortId (aborts safely if local changes conflict)?';
              state.modal = ModalConfirm(
                title: 'Time Travel ($mode)',
                message: desc,
                confirm: 'Time Travel',
                onOk: () => unawaited(
                  repo.timeTravelTo(id, mode).then((ok) {
                    state.showToast(
                      ok
                          ? 'Moved HEAD to $shortId ($mode)'
                          : (repo.error ?? 'Time travel failed'),
                    );
                  }),
                ),
              );
            },
            onBranchFromCommit: (id) {
              final shortId = id.length > 7 ? id.substring(0, 7) : id;
              state.modal = ModalPrompt(
                title: 'Branch from Commit',
                label: 'New branch name starting at $shortId',
                initial: '',
                confirm: 'Create & Switch',
                onOk: (name) async {
                  final trimmed = name.trim();
                  if (trimmed.isEmpty) return;
                  final ok = await repo.createBranch(
                    trimmed,
                    startPoint: id,
                    checkout: true,
                  );
                  state.showToast(
                    ok
                        ? 'Switched to "$trimmed" at $shortId'
                        : (repo.error ?? 'Failed to create branch'),
                  );
                },
              );
            },
            onResetToCommit: (id, mode) {
              final shortId = id.length > 7 ? id.substring(0, 7) : id;
              if (mode == 'hard') {
                state.modal = ModalConfirm(
                  title: 'Hard Reset',
                  message:
                      'Hard reset current branch to $shortId? All uncommitted and staged changes will be permanently discarded.',
                  confirm: 'Reset Hard',
                  onOk: () => unawaited(
                    repo.resetToCommit(id, mode).then((ok) {
                      state.showToast(
                        ok
                            ? 'Hard reset to $shortId'
                            : (repo.error ?? 'Reset failed'),
                      );
                    }),
                  ),
                );
              } else {
                unawaited(
                  repo.resetToCommit(id, mode).then((ok) {
                    state.showToast(
                      ok
                          ? 'Reset ($mode) to $shortId'
                          : (repo.error ?? 'Reset failed'),
                    );
                  }),
                );
              }
            },
          ),
        ),
      ],
    );
  }
}

class _RightPaneHeader extends StatelessWidget {
  const _RightPaneHeader({required this.title, required this.onBack});
  final String title;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return Container(
      height: 36,
      padding: const EdgeInsets.symmetric(horizontal: 12),
      decoration: BoxDecoration(
        color: p.panel,
        border: Border(bottom: BorderSide(color: p.border, width: 1)),
      ),
      child: Row(
        spacing: 8,
        children: [
          SectionLabel(title),
          const Spacer(),
          Btn(label: 'Back to Diff', icon: Ic.close, onClick: onBack),
        ],
      ),
    );
  }
}

class _CommitDiffSplit extends StatelessWidget {
  const _CommitDiffSplit({required this.state, required this.repo});
  final AppState state;
  final RepoController repo;

  @override
  Widget build(BuildContext context) => SplitPane(
    vertical: true,
    fraction: state.commitFilesFraction,
    onFraction: (f) => state.commitFilesFraction = f,
    first: _CommitFilesPanel(state: state, repo: repo),
    second: DiffViewer(
      diff: repo.currentDiff,
      loading: repo.diffLoading,
      sideBySide: state.settings.diffSideBySide,
      showLineNumbers: state.settings.showLineNumbers,
      onToggleSideBySide: (v) => state.updateSettings(
        state.settings.copyWith(diffSideBySide: v),
      ),
    ),
  );
}

class _CommitFilesPanel extends StatefulWidget {
  const _CommitFilesPanel({required this.state, required this.repo});
  final AppState state;
  final RepoController repo;

  @override
  State<_CommitFilesPanel> createState() => _CommitFilesPanelState();
}

class _CommitFilesPanelState extends State<_CommitFilesPanel> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final state = widget.state;
    final repo = widget.repo;
    final cid = repo.selectedCommitId;
    if (cid == null) return const SizedBox.shrink();

    final commit = repo.graph?.rows
        .where((r) => r.commit.id == cid)
        .map((r) => r.commit)
        .firstOrNull;
    final q = _query.trim().toLowerCase();
    final files = q.isEmpty
        ? repo.commitFiles
        : repo.commitFiles
              .where(
                (f) =>
                    f.path.toLowerCase().contains(q) ||
                    f.status.toLowerCase().contains(q),
              )
              .toList();

    return Container(
      color: p.panel,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 7),
            decoration: BoxDecoration(
              border: Border(
                bottom: BorderSide(color: p.border.withValues(alpha: 0.7)),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 4,
              children: [
                Row(
                  spacing: 6,
                  children: [
                    SectionLabel('FILES (${repo.commitFiles.length})'),
                    if (commit != null)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 5,
                          vertical: 1.5,
                        ),
                        decoration: BoxDecoration(
                          color: p.accent.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(3),
                        ),
                        child: Text(
                          commit.shortId,
                          style: monoStyle(
                            fontSize: 9.5,
                            height: 1.0,
                            fontWeight: FontWeight.w600,
                            color: p.accent,
                          ).copyWith(decoration: TextDecoration.none),
                        ),
                      ),
                    const Spacer(),
                    if (repo.selectedCommitSignature case final sig?)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 5,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: (sig.status == 'Good'
                                  ? p.ok
                                  : sig.status == 'Bad'
                                  ? p.err
                                  : p.muted)
                              .withValues(alpha: 0.16),
                          borderRadius: BorderRadius.circular(3),
                        ),
                        child: Text(
                          sig.status,
                          style: monoStyle(
                            fontSize: 9.5,
                            height: 1.0,
                            color: sig.status == 'Good'
                                ? p.ok
                                : sig.status == 'Bad'
                                ? p.err
                                : p.muted,
                          ).copyWith(decoration: TextDecoration.none),
                        ),
                      ),
                  ],
                ),
                if (commit != null)
                  Text(
                    commit.subject.isEmpty ? '(no message)' : commit.subject,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: p.text,
                      height: 1.2,
                      decoration: TextDecoration.none,
                    ),
                  ),
                const SizedBox(height: 2),
                Row(
                  spacing: 6,
                  children: [
                    Expanded(
                      child: Field(
                        value: _query,
                        onChange: (v) => setState(() => _query = v),
                        placeholder: 'Filter files…',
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
              ],
            ),
          ),
          Expanded(
            child: files.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: T(
                        'No files match "$_query".',
                        color: p.muted,
                        size: 11.5,
                      ),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    itemCount: files.length,
                    itemBuilder: (ctx, i) {
                      final f = files[i];
                final sel = f.path == repo.selectedCommitFilePath;
                final bc = gitStatusColor(f.status, p);
                final slash = f.path.lastIndexOf('/');
                final fileName = slash >= 0 ? f.path.substring(slash + 1) : f.path;
                final dirName = slash >= 0 ? f.path.substring(0, slash + 1) : '';
                return Tooltip(
                  message: f.path,
                  child: HoverBuilder(
                    cursor: SystemMouseCursors.click,
                    onTap: () => unawaited(repo.selectCommitFile(f.path)),
                    builder: (c, hov) => Container(
                      height: 30,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      color: sel
                          ? p.selected
                          : (hov ? p.hover : const Color(0x00000000)),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        spacing: 8,
                        children: [
                          Container(
                            width: 17,
                            height: 17,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: bc.withValues(alpha: 0.16),
                              borderRadius: BorderRadius.circular(3),
                            ),
                            child: Text(
                              f.status,
                              textAlign: TextAlign.center,
                              textHeightBehavior: const TextHeightBehavior(
                                applyHeightToFirstAscent: false,
                                applyHeightToLastDescent: false,
                              ),
                              style: monoStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: bc,
                                height: 1.0,
                              ).copyWith(decoration: TextDecoration.none),
                            ),
                          ),
                          Expanded(
                            child: Text.rich(
                              TextSpan(
                                children: [
                                  TextSpan(
                                    text: fileName,
                                    style: monoStyle(
                                      fontSize: 11.5,
                                      fontWeight: sel
                                          ? FontWeight.w600
                                          : FontWeight.w500,
                                      color: p.text,
                                    ),
                                  ),
                                  if (dirName.isNotEmpty)
                                    TextSpan(
                                      text: '  $dirName',
                                      style: monoStyle(
                                        fontSize: 10.5,
                                        color: p.muted,
                                      ),
                                    ),
                                ],
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                decoration: TextDecoration.none,
                              ),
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
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              border: Border(
                top: BorderSide(color: p.border.withValues(alpha: 0.6)),
              ),
            ),
            child: Wrap(
              spacing: 6,
              runSpacing: 4,
              children: [
                Btn(
                  label: 'Cherry-pick',
                  icon: Ic.commit,
                  onClick: () {
                    unawaited(repo.cherryPickCommit(cid).then((ok) {
                      if (ok) state.showToast('Cherry-picked commit');
                    }));
                  },
                ),
                Btn(
                  label: 'Revert',
                  icon: Ic.history,
                  onClick: () {
                    unawaited(repo.revertCommit(cid).then((ok) {
                      if (ok) state.showToast('Reverted commit');
                    }));
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StashesTab extends StatelessWidget {
  const _StashesTab({required this.state, required this.repo});
  final AppState state;
  final RepoController repo;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final stashes = repo.stashes;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          height: 40,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(
            color: p.panel,
            border: Border(bottom: BorderSide(color: p.border, width: 1)),
          ),
          child: Row(
            children: [
              SectionLabel('STASHES (${stashes.length})'),
              const Spacer(),
              Btn(
                label: 'New Stash',
                icon: Ic.add,
                primary: true,
                onClick: () => AppMenus.stashChanges(state, repo),
              ),
            ],
          ),
        ),
        Expanded(
          child: stashes.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: T(
                      'No stashes yet. Save work-in-progress changes anytime.',
                      color: p.muted,
                      size: 12.5,
                      textAlign: TextAlign.center,
                    ),
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  itemCount: stashes.length,
                  itemBuilder: (ctx, i) {
                    final s = stashes[i];
                    return HoverBuilder(
                      cursor: SystemMouseCursors.click,
                      onTap: () => unawaited(repo.selectStash(s.reference)),
                      builder: (c, hov) => Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: hov ? p.hover : const Color(0x00000000),
                          border: Border(
                            bottom: BorderSide(
                              color: p.border.withValues(alpha: 0.4),
                            ),
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 6,
                          children: [
                            Row(
                              spacing: 6,
                              children: [
                                Ico(Ic.stash, size: 13, tint: p.warn),
                                Expanded(
                                  child: Text(
                                    s.message.isEmpty ? s.reference : s.message,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w500,
                                      color: p.text,
                                      decoration: TextDecoration.none,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            Row(
                              spacing: 6,
                              children: [
                                Text(
                                  s.reference,
                                  style: monoStyle(
                                    fontSize: 10.5,
                                    color: p.muted,
                                    height: 1.0,
                                  ).copyWith(decoration: TextDecoration.none),
                                ),
                                const Spacer(),
                                Btn(
                                  label: 'Branch',
                                  onClick: () => AppMenus.stashToBranch(
                                    state,
                                    repo,
                                    s.reference,
                                  ),
                                ),
                                Btn(
                                  label: 'Apply',
                                  onClick: () => unawaited(
                                    repo.applyStash(s.reference).then((ok) {
                                      if (ok) {
                                        state.showToast(
                                          'Applied ${s.reference}',
                                        );
                                      }
                                    }),
                                  ),
                                ),
                                Btn(
                                  label: 'Pop',
                                  primary: true,
                                  onClick: () => unawaited(
                                    repo.popStash(s.reference).then((ok) {
                                      if (ok) {
                                        state.showToast(
                                          'Popped ${s.reference}',
                                        );
                                      }
                                    }),
                                  ),
                                ),
                                Tooltip(
                                  message: 'Drop stash',
                                  child: IconBtn(
                                    icon: Ic.delete,
                                    size: 14,
                                    color: p.err,
                                    onClick: () {
                                      state.modal = ModalConfirm(
                                        title: 'Drop Stash',
                                        message:
                                            'Permanently drop ${s.reference}?',
                                        confirm: 'Drop',
                                        onOk: () => unawaited(
                                          repo
                                              .dropStash(s.reference)
                                              .then((ok) {
                                                if (ok) {
                                                  state.showToast(
                                                    'Dropped ${s.reference}',
                                                  );
                                                }
                                              }),
                                        ),
                                      );
                                    },
                                  ),
                                ),
                              ],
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

class _StatusBar extends StatelessWidget {
  const _StatusBar({required this.state, required this.repo});
  final AppState state;
  final RepoController repo;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final info = repo.snapshot?.info;
    return Container(
      height: 24,
      color: p.panel,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      child: CustomPaint(
        painter: _TopBorderPainter(p.border),
        child: Row(
          spacing: 12,
          children: [
            Row(
              spacing: 2,
              children: [
                IconBtn(
                  icon: Ic.sidebar,
                  onClick: () => state.sidebarVisible = !state.sidebarVisible,
                  color: state.sidebarVisible ? p.accent : p.muted,
                  size: 15,
                ),
                IconBtn(
                  icon: Ic.settings,
                  onClick: () => state.modal = const ModalSettings(),
                  color: p.muted,
                  size: 15,
                ),
                if (state.availableUpdate != null)
                  Tooltip(
                    message:
                        'Update available: ${state.availableUpdate} — click to download',
                    child: IconBtn(
                      icon: Ic.download,
                      onClick: () => state.modal = ModalUpdateAvailable(
                        version: state.availableUpdate!,
                      ),
                      color: p.accent,
                      size: 15,
                    ),
                  ),
                IconBtn(
                  icon: Ic.gitHub,
                  onClick: () => state.modal = const ModalDeveloper(),
                  color: p.muted,
                  size: 15,
                ),
                Tooltip(
                  message: 'Report an issue',
                  child: IconBtn(
                    key: const ValueKey('report-issue'),
                    icon: Ic.bug,
                    onClick: () =>
                        Platform.openUrl(IssueReport.url().toString()),
                    color: p.muted,
                    size: 15,
                  ),
                ),
              ],
            ),
            if (info != null) ...[
              Tooltip(
                message: 'Show working tree changes (⌘1)',
                child: Clickable(
                  cursor: SystemMouseCursors.click,
                  onClick: () => repo.setCenterTab('Changes'),
                  child: T(
                    '${repo.snapshot?.stagedCount ?? 0} staged · ${repo.snapshot?.unstagedCount ?? 0} unstaged',
                    size: 11,
                    color: p.muted,
                  ),
                ),
              ),
              Expanded(
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Builder(
                    builder: (anchorCtx) {
                      final id = repo.identity;
                      final label = (id != null && id.email.isNotEmpty)
                          ? '${id.name} <${id.email}>'
                          : 'No identity';
                      return Tooltip(
                        message: 'Switch local repo profile (.git/config)',
                        child: Clickable(
                          cursor: SystemMouseCursors.click,
                          onClick: () async {
                            if (state.profiles.isEmpty) {
                              state.prefsSection = 'Profiles';
                              state.modal = const ModalSettings();
                              return;
                            }
                            final picked = await showAnchoredPopup<String>(
                              anchorCtx,
                              anchor: anchorRectOf(anchorCtx),
                              builder: (ctx, close) => Column(
                                mainAxisSize: MainAxisSize.min,
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  for (final prof in state.profiles)
                                    PopupRow(
                                      onClick: () => close(prof.id),
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          T(
                                            prof.label,
                                            size: 12,
                                            weight: FontWeight.w600,
                                          ),
                                          T(
                                            '${prof.name} <${prof.email}>',
                                            size: 11,
                                            color: p.muted,
                                          ),
                                        ],
                                      ),
                                    ),
                                  PopupRow(
                                    onClick: () => close('__manage__'),
                                    child: T(
                                      'Manage Profiles…',
                                      size: 11.5,
                                      color: p.accent,
                                    ),
                                  ),
                                ],
                              ),
                            );
                            if (picked == '__manage__') {
                              state.prefsSection = 'Profiles';
                              state.modal = const ModalSettings();
                            } else if (picked != null) {
                              final prof = state.profiles.firstWhere(
                                (x) => x.id == picked,
                              );
                              final ok = await repo.applyIdentity(
                                name: prof.name,
                                email: prof.email,
                                sshKeyPath: prof.sshKeyPath,
                              );
                              if (ok) {
                                state.assignProfileToRepo(
                                  repo.activePath!,
                                  prof.id,
                                );
                                state.showToast(
                                  'Applied profile "${prof.label}" to repo',
                                );
                              }
                            }
                          },
                          child: T(
                            label,
                            size: 11,
                            color: p.accent,
                            mono: true,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
            ] else ...[
              if (repo.gitVersion != null)
                T(repo.gitVersion!, size: 11, color: p.muted, mono: true),
              const Spacer(),
            ],
            Clickable(
              onClick: () => state.modal = const ModalPalette(),
              cursor: SystemMouseCursors.click,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: p.accent.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(4),
                  border: Border.all(color: p.accent.withValues(alpha: 0.3)),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 4,
                  children: [
                    Text(
                      '⌘K',
                      style: monoStyle(
                        fontSize: 10,
                        height: 1.0,
                        fontWeight: FontWeight.w700,
                        color: p.accent,
                      ).copyWith(decoration: TextDecoration.none),
                    ),
                    Text(
                      'commands',
                      style: TextStyle(
                        fontSize: 10.5,
                        height: 1.0,
                        color: p.text.withValues(alpha: 0.85),
                        decoration: TextDecoration.none,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TopBorderPainter extends CustomPainter {
  _TopBorderPainter(this.color);
  final Color color;
  @override
  void paint(Canvas canvas, Size size) => canvas.drawLine(
    const Offset(0, 0.5),
    Offset(size.width, 0.5),
    Paint()
      ..color = color
      ..strokeWidth = 1,
  );
  @override
  bool shouldRepaint(_TopBorderPainter o) => o.color != color;
}

class _Welcome extends StatelessWidget {
  const _Welcome({
    required this.state,
    required this.repo,
    required this.onOpenRepo,
  });
  final AppState state;
  final RepoController repo;
  final VoidCallback onOpenRepo;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return Padding(
      padding: const EdgeInsets.all(40),
      child: Center(
        child: SingleChildScrollView(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.center,
            mainAxisSize: MainAxisSize.min,
            children: [
              Ico(Ic.logo, tint: p.accent, size: 52),
              const SizedBox(height: 8),
              const T(AppConfig.NAME, size: 26, weight: FontWeight.w700),
              const SizedBox(height: 4),
              T(
                'An independent, local-first desktop Git client.',
                color: p.muted,
                size: 13,
              ),
              const SizedBox(height: 22),
              Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 10,
                children: [
                  Btn(
                    label: 'Open Repository',
                    onClick: onOpenRepo,
                    primary: true,
                    icon: Ic.folderOpen,
                  ),
                  Btn(
                    label: 'Init Repo',
                    icon: Ic.newFolder,
                    onClick: () {
                      unawaited(() async {
                        final dir = await Platform.pickDirectory(
                          'Initialize New Git Repository',
                        );
                        if (dir != null) {
                          final ok = await repo.initRepository(dir);
                          if (ok) state.addRepository(dir);
                        }
                      }());
                    },
                  ),
                  Btn(
                    label: 'Clone Repo',
                    icon: Ic.download,
                    onClick: () {
                      state.modal = ModalPrompt(
                        title: 'Clone Repository',
                        initial: '',
                        label: 'Repository URL (HTTPS or SSH)',
                        confirm: 'Choose Destination…',
                        onOk: (url) {
                          unawaited(() async {
                            final dir = await Platform.pickDirectory(
                              'Select Clone Destination Folder',
                            );
                            if (dir != null) {
                              final ok = await repo.cloneRepository(url, dir);
                              if (ok) {
                                state.addRepository(dir);
                                state.showToast('Cloned repository');
                              }
                            }
                          }());
                        },
                      );
                    },
                  ),
                  Btn(
                    label: 'Preferences',
                    onClick: () => state.modal = const ModalSettings(),
                    icon: Ic.settings,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
