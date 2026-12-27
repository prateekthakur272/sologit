import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:sologit/app/app_state.dart';
import 'package:sologit/components/field.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/core/model/model.dart';
import 'package:sologit/core/storage/storage.dart';
import 'package:sologit/features/shell/menus.dart';
import 'package:sologit/platform/platform.dart';
import 'package:sologit/state/repo_controller.dart';
import 'package:sologit/theme/theme.dart';

class _Cmd {
  const _Cmd({
    required this.title,
    this.sub = '',
    this.badge,
    this.badgeColor,
    required this.group,
    required this.run,
  });
  final String title;
  final String sub;
  final String? badge;
  final Color? badgeColor;
  final String group;
  final VoidCallback run;
}

int _fuzzy(String q, String t) {
  if (q.isEmpty) return 0;
  final ql = q.toLowerCase();
  final tl = t.toLowerCase();
  var qi = 0, score = 0, last = -2;
  for (var i = 0; i < tl.length; i++) {
    if (qi < ql.length && tl[i] == ql[qi]) {
      score += i == last + 1 ? 6 : 1;
      if (i == 0 || ' /-_.:'.contains(tl[i - 1])) score += 4;
      last = i;
      qi++;
    }
  }
  return qi == ql.length ? score - t.length ~/ 25 : -1;
}

/// Command palette for jumping to repositories, branches, profiles, and Git actions.
class Palette extends StatefulWidget {
  const Palette({super.key, required this.state, this.repo});
  final AppState state;
  final RepoController? repo;

  @override
  State<Palette> createState() => _PaletteState();
}

class _PaletteState extends State<Palette> {
  String q = '';
  int sel = 0;
  final FocusNode fr = FocusNode();
  final ScrollController scroll = ScrollController();

  AppState get state => widget.state;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) fr.requestFocus();
    });
  }

  @override
  void dispose() {
    fr.dispose();
    scroll.dispose();
    super.dispose();
  }

  void close() => state.modal = null;
  VoidCallback go(VoidCallback f) => () {
    close();
    f();
  };

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final repo = widget.repo;
    final hasRepo = repo != null && repo.activePath != null;
    final snap = repo?.snapshot;
    final all = <_Cmd>[];
    for (final r in state.repositories) {
      final prof = state.profileForRepo(r.path);
      all.add(
        _Cmd(
          title: r.name,
          sub: prof != null ? '${prof.label} · ${r.path}' : r.path,
          badge: 'REPO',
          badgeColor: p.accent,
          group: 'Repositories',
          run: go(() => state.selectRepository(r.path)),
        ),
      );
    }

    if (hasRepo && snap != null) {
      for (final b in snap.branches.where((b) => !b.isRemote)) {
        all.add(
          _Cmd(
            title: b.name,
            sub: b.isCurrent ? 'current branch' : 'switch branch',
            badge: b.isCurrent ? 'HEAD' : 'BR',
            badgeColor: b.isCurrent ? p.accent : p.ok,
            group: 'Branches',
            run: go(() {
              if (!b.isCurrent) unawaited(repo.switchBranch(b.name));
            }),
          ),
        );
      }
    }

    void act(
      String t,
      VoidCallback f, {
      String sub = '',
      String group = 'Commands',
      String badge = '›',
      Color? badgeColor,
    }) => all.add(
      _Cmd(
        title: t,
        sub: sub,
        badge: badge,
        badgeColor: badgeColor ?? p.muted,
        group: group,
        run: go(f),
      ),
    );

    if (hasRepo) {
      act(
        'Refresh Repository',
        () => unawaited(repo.refresh()),
        sub: '⌘R',
        group: 'Git',
        badge: 'GIT',
        badgeColor: p.accent,
      );
      act(
        'Fetch All Remotes',
        () => unawaited(repo.fetch()),
        sub: '⇧⌘F',
        group: 'Git',
        badge: 'GIT',
      );
      act(
        'Pull (Fast-Forward)',
        () => unawaited(repo.pull()),
        sub: '⇧⌘L',
        group: 'Git',
        badge: 'GIT',
      );
      act(
        'Push',
        () => unawaited(AppMenus.pushWithPublishPrompt(state, repo)),
        sub: '⇧⌘P',
        group: 'Git',
        badge: 'GIT',
      );
      act(
        'Stage All Changes',
        () => unawaited(repo.stageAll()),
        group: 'Git',
        badge: 'GIT',
      );
      act(
        'Unstage All Changes',
        () => unawaited(repo.unstageAll()),
        group: 'Git',
        badge: 'GIT',
      );
      act(
        'Discard All Changes…',
        () => AppMenus.discardAll(state, repo),
        group: 'Git',
        badge: 'GIT',
        badgeColor: p.err,
      );
      act(
        'Undo Last Commit',
        () => AppMenus.undoLastCommit(state, repo),
        sub: 'reset --soft HEAD~1',
        group: 'Git',
        badge: 'GIT',
      );
      act(
        'New Branch…',
        () => AppMenus.newBranch(state, repo),
        sub: '⇧⌘N',
        group: 'Git',
        badge: 'GIT',
      );
      act(
        'Stash Changes…',
        () => AppMenus.stashChanges(state, repo),
        group: 'Git',
        badge: 'GIT',
      );
      if (repo.stashes.isNotEmpty) {
        act(
          'Pop Latest Stash',
          () => unawaited(repo.popStash(repo.stashes.first.reference)),
          sub: repo.stashes.first.message,
          group: 'Git',
          badge: 'GIT',
        );
      }
      if (repo.conflictedFiles.isNotEmpty) {
        act(
          'Auto-Resolve Conflicts (Smart)',
          () => unawaited(repo.autoResolveAll('smart')),
          group: 'Git',
          badge: 'FIX',
          badgeColor: p.warn,
        );
        act(
          'Abort Merge',
          () => unawaited(repo.abortMerge()),
          group: 'Git',
          badge: 'FIX',
          badgeColor: p.err,
        );
        act(
          'Continue Rebase',
          () => unawaited(repo.continueRebase()),
          group: 'Git',
          badge: 'FIX',
          badgeColor: p.warn,
        );
        act(
          'Skip Rebase Commit',
          () => unawaited(repo.skipRebase()),
          group: 'Git',
          badge: 'FIX',
          badgeColor: p.warn,
        );
        act(
          'Abort Rebase',
          () => unawaited(repo.abortRebase()),
          group: 'Git',
          badge: 'FIX',
          badgeColor: p.err,
        );
        act(
          'Abort Cherry-pick',
          () => unawaited(repo.abortCherryPick()),
          group: 'Git',
          badge: 'FIX',
          badgeColor: p.err,
        );
        act(
          'Abort Revert',
          () => unawaited(repo.abortRevert()),
          group: 'Git',
          badge: 'FIX',
          badgeColor: p.err,
        );
      }
      act(
        'Rename Current Branch…',
        () => AppMenus.renameBranch(state, repo),
        group: 'Git',
        badge: 'GIT',
      );
      act(
        'Rebase Current Branch…',
        () => AppMenus.startRebase(state, repo),
        group: 'Git',
        badge: 'GIT',
      );
      act(
        'Create Tag…',
        () => AppMenus.createTag(state, repo),
        group: 'Git',
        badge: 'TAG',
      );
      act(
        'Delete Tag…',
        () => AppMenus.deleteTag(state, repo),
        group: 'Git',
        badge: 'TAG',
      );
      act(
        'Push Tag…',
        () => AppMenus.pushTag(state, repo),
        group: 'Git',
        badge: 'TAG',
      );
      act(
        'Force Push (with lease)…',
        () => AppMenus.forcePushWithLease(state, repo),
        group: 'Git',
        badge: 'PUSH',
        badgeColor: p.warn,
      );
      act(
        'Purge Path from History…',
        () => AppMenus.purgePathFromHistory(state, repo),
        group: 'Maintenance',
        badge: 'MAINT',
        badgeColor: p.err,
      );
      act(
        'Find Large Files in History…',
        () => state.modal = const ModalLargeFiles(),
        group: 'Maintenance',
        badge: 'MAINT',
      );
      act(
        'Optimize Repository (GC)',
        () => AppMenus.optimizeRepository(state, repo),
        group: 'Maintenance',
        badge: 'MAINT',
      );
      act(
        'Clean Untracked Files…',
        () => AppMenus.cleanUntrackedWithPreview(state, repo),
        group: 'Maintenance',
        badge: 'MAINT',
        badgeColor: p.warn,
      );
      act(
        'Prune Stale Remote Branches',
        () => AppMenus.pruneRemoteBranches(state, repo),
        group: 'Maintenance',
        badge: 'MAINT',
      );
      act(
        'Add Worktree…',
        () => AppMenus.addWorktree(state, repo),
        group: 'Git',
        badge: 'GIT',
      );
      act(
        Platform.isMac
            ? 'Reveal Repository in Finder'
            : 'Show Repository in File Manager',
        () => Platform.reveal(repo.activePath!),
        group: 'Git',
        badge: 'GIT',
      );
    }

    if (hasRepo && state.profiles.isNotEmpty) {
      for (final prof in state.profiles) {
        act(
          'Use Profile: ${prof.label}',
          () => unawaited(() async {
            final ok = await repo.applyIdentity(
              name: prof.name,
              email: prof.email,
              sshKeyPath: prof.sshKeyPath.trim().isEmpty
                  ? null
                  : prof.sshKeyPath.trim(),
            );
            if (ok) {
              state.assignProfileToRepo(repo.activePath!, prof.id);
              state.showToast('Switched to ${prof.label}');
            } else if (repo.error != null) {
              state.showToast(repo.error!);
            }
          }()),
          sub: '${prof.name} <${prof.email}>',
          group: 'Profiles',
          badge: 'ID',
          badgeColor: p.accent,
        );
      }
    }

    if (hasRepo) {
      act(
        'View: Changes',
        () => repo.setCenterTab('Changes'),
        sub: '⌘1',
        group: 'View',
      );
      act(
        'View: History (Commits)',
        () => repo.setCenterTab('History'),
        sub: '⌘2',
        group: 'View',
      );
      act(
        'View: Stashes',
        () => repo.setCenterTab('Stashes'),
        sub: '⌘3',
        group: 'View',
      );
      act(
        'View: Conflicts',
        () => repo.setCenterTab('Conflicts'),
        sub: '⌘4',
        group: 'View',
      );
      act(
        'View: History (Time Travel / Reflog)',
        () => repo.setCenterTab('Reflog'),
        sub: '⌘5',
        group: 'View',
      );
    }
    act(
      'Toggle Sidebar',
      () => state.sidebarVisible = !state.sidebarVisible,
      sub: '⌘B',
      group: 'View',
    );
    act(
      'Toggle Tree / List View in Changes',
      () => state.updateSettings(
        state.settings.copyWith(changesTreeMode: !state.settings.changesTreeMode),
      ),
      group: 'View',
    );
    act(
      'Toggle Diff Layout',
      () => state.toggleDiffLayout(),
      group: 'View',
    );
    act(
      'Toggle Line Numbers in Diff',
      () => state.updateSettings(
        state.settings.copyWith(showLineNumbers: !state.settings.showLineNumbers),
      ),
      group: 'View',
    );
    for (final m in ThemeMode.values.where((m) => m != state.settings.theme)) {
      act(
        'Theme: ${m.label}',
        () => state.updateSettings(state.settings.copyWith(theme: m)),
        group: 'View',
      );
    }
    act('Zoom In', () => state.zoom(1), sub: '⌘+', group: 'View');
    act('Zoom Out', () => state.zoom(-1), sub: '⌘−', group: 'View');
    act('Reset Zoom', () => state.zoom(0), sub: '⌘0', group: 'View');

    act(
      'Open Repository…',
      () => unawaited(AppMenus.openRepo(state)),
      sub: '⌘O',
    );
    if (repo != null) {
      act('Init Repository…', () => unawaited(AppMenus.initRepo(state, repo)));
      act('Clone Repository…', () => AppMenus.cloneRepo(state, repo));
    }
    act('Preferences…', () => state.modal = const ModalSettings(), sub: '⌘,');
    act('Welcome Guide…', () => state.modal = const ModalOnboarding());
    act('Developer Info…', () => state.modal = const ModalDeveloper());
    act('Show Data Folder', () => Platform.reveal(AppStore.dir));
    act('About SoloGit', () => state.modal = const ModalAbout());
    act('Check for Updates…', () => checkForUpdates(state));

    List<_Cmd> results;
    if (q.trim().isEmpty) {
      results = all.take(40).toList();
    } else {
      final scored = [
        for (final c in all) (c, _fuzzy(q.trim(), '${c.title} ${c.sub}')),
      ].where((e) => e.$2 >= 0).toList();
      scored.sort((a, b) => b.$2.compareTo(a.$2));
      results = scored.map((e) => e.$1).toList();
    }
    final index = results.isEmpty ? 0 : sel.clamp(0, results.length - 1);

    return ClickableNoRipple(
      onClick: close,
      child: Container(
        color: const Color(0xFF000000).withValues(alpha: 0.45),
        alignment: Alignment.topCenter,
        padding: const EdgeInsets.only(top: 80),
        child: Align(
          alignment: Alignment.topCenter,
          child: ClickableNoRipple(
            child: Focus(
              onKeyEvent: (n, e) {
                if (e is KeyUpEvent) return KeyEventResult.ignored;
                final k = e.logicalKey;
                if (k == LogicalKeyboardKey.arrowDown) {
                  setState(
                    () => sel = (index + 1).clamp(
                      0,
                      results.isEmpty ? 0 : results.length - 1,
                    ),
                  );
                  return KeyEventResult.handled;
                }
                if (k == LogicalKeyboardKey.arrowUp) {
                  setState(() => sel = (index - 1) < 0 ? 0 : index - 1);
                  return KeyEventResult.handled;
                }
                if (k == LogicalKeyboardKey.enter ||
                    k == LogicalKeyboardKey.numpadEnter) {
                  if (index < results.length) results[index].run();
                  return KeyEventResult.handled;
                }
                if (k == LogicalKeyboardKey.escape) {
                  close();
                  return KeyEventResult.handled;
                }
                return KeyEventResult.ignored;
              },
              child: Container(
                width: 640,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: p.panel,
                  borderRadius: BorderRadius.circular(12),
                ),
                foregroundDecoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: p.border, width: 1),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Padding(
                      padding: const EdgeInsets.all(12),
                      child: Row(
                        spacing: 10,
                        children: [
                          T(
                            '⌘K',
                            color: p.accent,
                            mono: true,
                            weight: FontWeight.w700,
                          ),
                          Expanded(
                            child: Field(
                              value: q,
                              onChange: (v) => setState(() {
                                q = v;
                                sel = 0;
                              }),
                              placeholder: 'Search repositories or commands…',
                              bordered: false,
                              focusRequester: fr,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(height: 1, color: p.border),
                    if (results.isEmpty)
                      Padding(
                        padding: const EdgeInsets.all(16),
                        child: T('No matches', color: p.muted),
                      )
                    else
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxHeight: 380),
                        child: SingleChildScrollView(
                          controller: scroll,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              for (var i = 0; i < results.length; i++)
                                ..._row(p, results, i, index),
                            ],
                          ),
                        ),
                      ),
                    Container(height: 1, color: p.border),
                    Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 6,
                      ),
                      child: Row(
                        spacing: 16,
                        children: [
                          T('↑↓ navigate', color: p.muted, size: 11),
                          T('↵ run', color: p.muted, size: 11),
                          T('esc close', color: p.muted, size: 11),
                          const Spacer(),
                          T(
                            '${results.length} results',
                            color: p.muted,
                            size: 11,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  List<Widget> _row(Pal p, List<_Cmd> results, int i, int index) {
    final c = results[i];
    final prevGroup = i > 0 ? results[i - 1].group : null;
    return [
      if (c.group != prevGroup)
        Padding(
          padding: const EdgeInsets.only(left: 14, top: 8, bottom: 2),
          child: SectionLabel(c.group.toUpperCase()),
        ),
      Clickable(
        onClick: c.run,
        cursor: SystemMouseCursors.basic,
        child: Container(
          color: i == index ? p.selected : const Color(0x00000000),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
          child: Row(
            spacing: 10,
            children: [
              if (c.badge != null)
                SizedBox(
                  width: 44,
                  child: T(
                    c.badge!,
                    color: c.badgeColor ?? p.muted,
                    size: 11,
                    weight: FontWeight.w700,
                  ),
                ),
              Flexible(
                child: T(c.title, maxLines: 1, overflow: TextOverflow.ellipsis),
              ),
              if (c.sub.isNotEmpty)
                Flexible(
                  child: T(
                    c.sub,
                    color: p.muted,
                    size: 12,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
            ],
          ),
        ),
      ),
    ];
  }
}
