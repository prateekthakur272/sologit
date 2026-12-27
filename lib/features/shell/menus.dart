// ignore_for_file: constant_identifier_names, non_constant_identifier_names, deprecated_member_use
import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart' hide Chip, ThemeMode;
import 'package:sologit/app/app_state.dart';
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/layout.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/core/model/model.dart';
import 'package:sologit/core/storage/storage.dart';
import 'package:sologit/platform/platform.dart';
import 'package:sologit/state/repo_controller.dart';
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';
import 'package:sologit/utils/app_config.dart';
import 'package:sologit/utils/app_metadata.dart';
import 'package:sologit/utils/update_checker.dart';

/// A keyboard shortcut. [primary] is ⌘ on a Mac and Ctrl elsewhere.
class Shortcut {
  const Shortcut(
    this.key, {
    this.primary = true,
    this.shift = false,
    this.control = false,
  });

  final LogicalKeyboardKey key;
  final bool primary;
  final bool shift;
  final bool control;

  SingleActivator toActivator(bool isMac) => SingleActivator(
    key,
    control: control || (primary && !isMac),
    meta: primary && isMac,
    shift: shift,
  );

  String label(bool isMac) {
    String k;
    if (key == LogicalKeyboardKey.enter) {
      k = isMac ? '↵' : 'Enter';
    } else if (key == LogicalKeyboardKey.comma) {
      k = ',';
    } else if (key == LogicalKeyboardKey.equal) {
      k = isMac ? '+' : '=';
    } else if (key == LogicalKeyboardKey.minus) {
      k = '−';
    } else if (key == LogicalKeyboardKey.digit0) {
      k = '0';
    } else if (key == LogicalKeyboardKey.tab) {
      k = isMac ? '⇥' : 'Tab';
    } else {
      final l = key.keyLabel;
      k = (l.length == 1 && RegExp(r'[A-Za-z]').hasMatch(l))
          ? l.toUpperCase()
          : '?';
    }
    if (isMac) {
      return (control ? '⌃' : '') +
          (shift ? '⇧' : '') +
          (primary ? '⌘' : '') +
          k;
    }
    return [if (primary || control) 'Ctrl', if (shift) 'Shift', k].join('+');
  }
}

sealed class MenuEntry {
  const MenuEntry();
}

class MenuSeparator extends MenuEntry {
  const MenuSeparator();
}

class MenuItemSpec extends MenuEntry {
  const MenuItemSpec(
    this.label, {
    this.shortcut,
    this.enabled = true,
    this.checked,
    required this.action,
  });

  final String label;
  final Shortcut? shortcut;
  final bool enabled;
  final bool? checked;
  final VoidCallback action;
}

class SubMenuSpec extends MenuEntry {
  const SubMenuSpec(this.label, this.items, {this.enabled = true});

  final String label;
  final List<MenuEntry> items;
  final bool enabled;
}

class MenuSpec {
  const MenuSpec(this.label, this.items);

  final String label;
  final List<MenuEntry> items;
}

/// The application menu bar as plain data, rendered natively on macOS and inline on Windows / Linux.
class AppMenus {
  AppMenus._();

  static Future<void> openRepo(AppState state) async {
    final dir = await Platform.pickDirectory('Open Git Repository');
    if (dir != null) state.addRepository(dir);
  }

  static Future<void> initRepo(AppState state, RepoController? repo) async {
    if (repo == null) return;
    final dir = await Platform.pickDirectory('Initialize New Git Repository');
    if (dir == null) return;
    final ok = await repo.initRepository(dir);
    if (ok) {
      state.addRepository(dir);
      state.showToast('Initialized repository');
    } else if (repo.error != null) {
      state.showToast(repo.error!);
    }
  }

  static void cloneRepo(AppState state, RepoController? repo) {
    if (repo == null) return;
    state.modal = ModalPrompt(
      title: 'Clone Repository',
      label: 'Repository URL (HTTPS or SSH)',
      initial: '',
      confirm: 'Choose Folder…',
      onOk: (url) async {
        final dest = await Platform.pickDirectory('Clone Destination');
        if (dest == null) return;
        final ok = await repo.cloneRepository(url, dest);
        if (ok) {
          state.addRepository(dest);
          state.showToast('Cloned repository');
        } else if (repo.error != null) {
          state.showToast(repo.error!);
        }
      },
    );
  }

  static void newBranch(AppState state, RepoController? repo) {
    if (repo == null || repo.activePath == null) return;
    state.modal = ModalPrompt(
      title: 'New Branch',
      label: 'Branch name',
      initial: '',
      confirm: 'Create & Switch',
      onOk: (name) async {
        final ok = await repo.createBranch(name, checkout: true);
        state.showToast(
          ok ? 'Switched to $name' : (repo.error ?? 'Failed to create branch'),
        );
      },
    );
  }

  static void stashChanges(AppState state, RepoController? repo) {
    if (repo == null || repo.activePath == null) return;
    state.modal = ModalPrompt(
      title: 'Stash Changes',
      label: 'Stash message (optional)',
      initial: '',
      confirm: 'Stash',
      onOk: (msg) async {
        final ok = await repo.pushStash(message: msg.trim());
        state.showToast(
          ok ? 'Changes stashed' : (repo.error ?? 'Stash failed'),
        );
      },
    );
  }

  static void addWorktree(AppState state, RepoController? repo) {
    if (repo == null || repo.activePath == null) return;
    state.modal = ModalPrompt(
      title: 'Add Worktree',
      label: 'Existing branch name',
      initial: '',
      confirm: 'Choose Folder…',
      onOk: (branch) async {
        final dest = await Platform.pickDirectory('Worktree Folder');
        if (dest == null) return;
        final ok = await repo.createWorktree(dest, branch);
        state.showToast(
          ok
              ? 'Added worktree for $branch'
              : (repo.error ?? 'Failed to add worktree'),
        );
      },
    );
  }

  static void discardAll(AppState state, RepoController? repo) {
    if (repo == null || repo.activePath == null) return;
    state.modal = ModalConfirm(
      title: 'Discard All Changes',
      message:
          'Permanently discard all unstaged modifications and untracked files in this repository?',
      confirm: 'Discard All',
      onOk: () => unawaited(repo.discardAll()),
    );
  }

  static void undoLastCommit(AppState state, RepoController? repo) {
    if (repo == null || repo.activePath == null) return;
    unawaited(() async {
      final ok = await repo.undoLastCommit();
      state.showToast(
        ok
            ? 'Undid last commit (changes staged)'
            : (repo.error ?? 'Nothing to undo'),
      );
    }());
  }

  static Future<void> pushWithPublishPrompt(
    AppState state,
    RepoController? repo,
  ) async {
    if (repo == null || repo.activePath == null) return;
    final res = await repo.push();
    if (res != null) {
      state.showToast('Pushed to remote');
      return;
    }
    final err = repo.error ?? '';
    if (err.contains('no upstream')) {
      final branch = repo.snapshot?.info.headName ?? 'HEAD';
      state.modal = ModalConfirm(
        title: 'Publish Branch',
        message: 'Branch "$branch" has no upstream tracking branch. Publish it to origin?',
        confirm: 'Publish',
        onOk: () async {
          final ok = await repo.push(setUpstream: true);
          state.showToast(
            ok != null ? 'Published $branch' : (repo.error ?? 'Push failed'),
          );
        },
      );
    } else if (err.isNotEmpty) {
      state.showToast(err);
    }
  }

  static List<MenuSpec> build(
    AppState state, {
    RepoController? repo,
    required bool isMac,
    VoidCallback? quit,
    VoidCallback? minimize,
  }) {
    final quit_ = quit ?? () {};
    final minimize_ = minimize ?? () {};
    Shortcut key(LogicalKeyboardKey k, {bool shift = false}) =>
        Shortcut(k, shift: shift);
    MenuItemSpec item(
      String label,
      VoidCallback action, {
      Shortcut? shortcut,
      bool enabled = true,
    }) => MenuItemSpec(
      label,
      shortcut: shortcut,
      enabled: enabled,
      action: action,
    );
    MenuItemSpec check(
      String label,
      bool checked,
      VoidCallback action, {
      Shortcut? shortcut,
      bool enabled = true,
    }) => MenuItemSpec(
      label,
      shortcut: shortcut,
      enabled: enabled,
      checked: checked,
      action: action,
    );

    final activeRepo = state.activeRepo;
    final s = state.settings;
    final hasRepo = repo != null && repo.activePath != null;
    final snap = repo?.snapshot;
    final localBranches =
        snap?.branches.where((b) => !b.isRemote).toList() ?? const [];
    final otherBranches = localBranches.where((b) => !b.isCurrent).toList();
    final hasStaged = (snap?.stagedCount ?? 0) > 0;
    final hasUnstaged = (snap?.unstagedCount ?? 0) > 0;
    final hasConflicts = repo?.conflictedFiles.isNotEmpty ?? false;
    final hasStashes = repo?.stashes.isNotEmpty ?? false;
    final isBusy = repo?.mutating ?? false;

    final file = MenuSpec('File', [
      item(
        'Open Repository…',
        () => unawaited(openRepo(state)),
        shortcut: key(LogicalKeyboardKey.keyO),
      ),
      item(
        'Init Repository…',
        () => unawaited(initRepo(state, repo)),
        enabled: repo != null,
      ),
      item(
        'Clone Repository…',
        () => cloneRepo(state, repo),
        enabled: repo != null,
      ),
      const MenuSeparator(),
      item(
        'Close Repository',
        () {
          if (activeRepo != null) state.removeRepository(activeRepo.path);
        },
        shortcut: key(LogicalKeyboardKey.keyW),
        enabled: activeRepo != null,
      ),
      if (!isMac) ...[
        const MenuSeparator(),
        item(
          'Preferences…',
          () => state.modal = const ModalSettings(),
          shortcut: key(LogicalKeyboardKey.comma),
        ),
        const MenuSeparator(),
        item('Exit', quit_, shortcut: key(LogicalKeyboardKey.keyQ)),
      ],
    ]);

    final repository = MenuSpec('Repository', [
      item(
        'Refresh',
        () => unawaited(repo!.refresh()),
        shortcut: key(LogicalKeyboardKey.keyR),
        enabled: hasRepo && !isBusy,
      ),
      item(
        'Fetch All',
        () => unawaited(repo!.fetch()),
        shortcut: key(LogicalKeyboardKey.keyF, shift: true),
        enabled: hasRepo && !isBusy,
      ),
      item(
        'Pull',
        () => unawaited(repo!.pull()),
        shortcut: key(LogicalKeyboardKey.keyL, shift: true),
        enabled: hasRepo && !isBusy,
      ),
      item(
        'Push',
        () => unawaited(pushWithPublishPrompt(state, repo)),
        shortcut: key(LogicalKeyboardKey.keyP, shift: true),
        enabled: hasRepo && !isBusy,
      ),
      const MenuSeparator(),
      item(
        'Stage All',
        () => unawaited(repo!.stageAll()),
        enabled: hasRepo && hasUnstaged && !isBusy,
      ),
      item(
        'Unstage All',
        () => unawaited(repo!.unstageAll()),
        enabled: hasRepo && hasStaged && !isBusy,
      ),
      item(
        'Discard All Changes…',
        () => discardAll(state, repo),
        enabled: hasRepo && hasUnstaged && !isBusy,
      ),
      item(
        'Undo Last Commit',
        () => undoLastCommit(state, repo),
        enabled: hasRepo && !(snap?.info.isEmpty ?? true) && !isBusy,
      ),
      const MenuSeparator(),
      item(
        'Stash Changes…',
        () => stashChanges(state, repo),
        enabled: hasRepo && (hasStaged || hasUnstaged) && !isBusy,
      ),
      item(
        'Pop Latest Stash',
        () => unawaited(repo!.popStash(repo.stashes.first.reference)),
        enabled: hasRepo && hasStashes && !isBusy,
      ),
      if (hasConflicts) ...[
        const MenuSeparator(),
        SubMenuSpec('Auto-Resolve Conflicts', [
          item(
            'Smart',
            () => unawaited(repo!.autoResolveAll('smart')),
            enabled: !isBusy,
          ),
          item(
            'All Ours',
            () => unawaited(repo!.autoResolveAll('ours')),
            enabled: !isBusy,
          ),
          item(
            'All Theirs',
            () => unawaited(repo!.autoResolveAll('theirs')),
            enabled: !isBusy,
          ),
          item(
            'Keep Both',
            () => unawaited(repo!.autoResolveAll('both_ours_first')),
            enabled: !isBusy,
          ),
        ]),
        item(
          'Abort Merge',
          () => unawaited(repo!.abortMerge()),
          enabled: !isBusy,
        ),
        item(
          'Continue Rebase',
          () => unawaited(repo!.continueRebase()),
          enabled: !isBusy,
        ),
        item(
          'Abort Rebase',
          () => unawaited(repo!.abortRebase()),
          enabled: !isBusy,
        ),
      ],
      const MenuSeparator(),
      item(
        isMac ? 'Reveal in Finder' : 'Show in File Manager',
        () => Platform.reveal(repo!.activePath!),
        enabled: hasRepo,
      ),
    ]);

    final branch = MenuSpec('Branch', [
      item(
        'New Branch…',
        () => newBranch(state, repo),
        shortcut: key(LogicalKeyboardKey.keyN, shift: true),
        enabled: hasRepo && !isBusy,
      ),
      SubMenuSpec(
        'Switch Branch',
        [
          for (final b in localBranches)
            check(
              b.name,
              b.isCurrent,
              () => unawaited(repo!.switchBranch(b.name)),
              enabled: !b.isCurrent && !isBusy,
            ),
        ],
        enabled: hasRepo && localBranches.isNotEmpty,
      ),
      SubMenuSpec(
        'Merge into Current',
        [
          for (final b in otherBranches)
            item(
              b.name,
              () => unawaited(repo!.mergeBranch(b.name)),
              enabled: !isBusy,
            ),
        ],
        enabled: hasRepo && otherBranches.isNotEmpty,
      ),
      SubMenuSpec(
        'Delete Branch',
        [
          for (final b in otherBranches)
            item(
              b.name,
              () {
                state.modal = ModalConfirm(
                  title: 'Delete Branch',
                  message: 'Delete local branch "${b.name}"?',
                  confirm: 'Delete',
                  onOk: () => unawaited(repo!.deleteBranch(b.name)),
                );
              },
              enabled: !isBusy,
            ),
        ],
        enabled: hasRepo && otherBranches.isNotEmpty,
      ),
      item(
        'Copy Branch Name',
        () {
          final name = snap?.info.headName;
          if (name != null) {
            Platform.copy(name);
            state.showToast('Copied "$name"');
          }
        },
        enabled: hasRepo,
      ),
      const MenuSeparator(),
      item(
        'Add Worktree…',
        () => addWorktree(state, repo),
        enabled: hasRepo && !isBusy,
      ),
    ]);

    final view = MenuSpec('View', [
      item(
        'Command Palette…',
        () => state.modal = state.modal is ModalPalette
            ? null
            : const ModalPalette(),
        shortcut: key(LogicalKeyboardKey.keyK),
      ),
      const MenuSeparator(),
      check(
        'Changes',
        repo?.centerTab == 'Changes',
        () => repo?.setCenterTab('Changes'),
        shortcut: key(LogicalKeyboardKey.digit1),
        enabled: hasRepo,
      ),
      check(
        'History (Commits)',
        repo?.centerTab == 'History' || repo?.centerTab == 'Graph',
        () => repo?.setCenterTab('History'),
        shortcut: key(LogicalKeyboardKey.digit2),
        enabled: hasRepo,
      ),
      check(
        'Stashes',
        repo?.centerTab == 'Stashes',
        () => repo?.setCenterTab('Stashes'),
        shortcut: key(LogicalKeyboardKey.digit3),
        enabled: hasRepo,
      ),
      check(
        'Conflicts',
        repo?.centerTab == 'Conflicts',
        () => repo?.setCenterTab('Conflicts'),
        shortcut: key(LogicalKeyboardKey.digit4),
        enabled: hasRepo,
      ),
      check(
        'History (Time Travel / Reflog)',
        repo?.centerTab == 'Reflog',
        () => repo?.setCenterTab('Reflog'),
        shortcut: key(LogicalKeyboardKey.digit5),
        enabled: hasRepo,
      ),
      const MenuSeparator(),
      check(
        'Show Sidebar',
        state.sidebarVisible,
        () => state.sidebarVisible = !state.sidebarVisible,
        shortcut: key(LogicalKeyboardKey.keyB),
      ),
      check(
        'Tree View in Changes',
        s.changesTreeMode,
        () => state.updateSettings(
          s.copyWith(changesTreeMode: !s.changesTreeMode),
        ),
      ),
      check(
        'Side-by-Side Diff',
        s.diffSideBySide,
        () => state.toggleDiffLayout(),
      ),
      check(
        'Show Line Numbers',
        s.showLineNumbers,
        () => state.updateSettings(
          s.copyWith(showLineNumbers: !s.showLineNumbers),
        ),
      ),
      SubMenuSpec('Theme', [
        for (final m in ThemeMode.values)
          check(
            m.label,
            s.theme == m,
            () => state.updateSettings(s.copyWith(theme: m)),
          ),
      ]),
      const MenuSeparator(),
      item(
        'Zoom In',
        () => state.zoom(1),
        shortcut: key(LogicalKeyboardKey.equal),
        enabled: s.fontSize < 20,
      ),
      item(
        'Zoom Out',
        () => state.zoom(-1),
        shortcut: key(LogicalKeyboardKey.minus),
        enabled: s.fontSize > 10,
      ),
      item(
        'Actual Size',
        () => state.zoom(0),
        shortcut: key(LogicalKeyboardKey.digit0),
        enabled: s.fontSize != 13,
      ),
    ]);

    final window = MenuSpec('Window', [
      item(
        'Minimize',
        minimize_,
        shortcut: isMac ? key(LogicalKeyboardKey.keyM) : null,
      ),
    ]);

    final help = MenuSpec('Help', [
      item('Welcome Guide…', () => state.modal = const ModalOnboarding()),
      item('Keyboard Shortcuts', () {
        state.prefsSection = 'Shortcuts';
        state.modal = const ModalSettings();
      }),
      item('Developer…', () => state.modal = const ModalDeveloper()),
      item('Show Data Folder', () => Platform.reveal(AppStore.dir)),
      const MenuSeparator(),
      item('Check for Updates…', () => checkForUpdates(state)),
      if (!isMac) ...[
        const MenuSeparator(),
        item('About ${AppConfig.NAME}', () => state.modal = const ModalAbout()),
      ],
    ]);

    return [file, repository, branch, view, window, help];
  }
}

/// Dialog with application information.
class AboutDialog extends StatelessWidget {
  const AboutDialog({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return ModalBox(
      title: 'About ${AppConfig.NAME}',
      onClose: () => state.modal = null,
      width: 440,
      actions: [
        Btn(label: 'Close', onClick: () => state.modal = null, primary: true),
      ],
      content: [
        SizedBox(
          width: double.infinity,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.center,
              spacing: 6,
              children: [
                Ico(Ic.logo, tint: p.accent, size: 56),
                T(AppConfig.NAME, size: 22, weight: FontWeight.w700),
                T('Version ${AppMetadata.version}', color: p.muted, size: 12),
                if (AppConfig.VENDOR.trim().isNotEmpty)
                  T('by ${AppConfig.VENDOR}', color: p.muted, size: 12),
                const SizedBox(height: 6),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: T(
                    AppConfig.TAGLINE,
                    color: p.muted,
                    size: 12,
                    textAlign: TextAlign.center,
                  ),
                ),
                const SizedBox(height: 6),
                T(
                  'Data stored locally in ${AppStore.dir}',
                  color: p.muted,
                  size: 11,
                  mono: true,
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// Triggers a manual update check from the Help menu.
void checkForUpdates(AppState state) {
  unawaited(_doCheckForUpdates(state));
}

Future<void> _doCheckForUpdates(AppState state) async {
  await UpdateChecker.clearDismissed();
  final result = await UpdateChecker.check(AppMetadata.version);
  if (result.failed) {
    state.toast = "Couldn't check for updates: ${result.error}";
  } else if (result.hasUpdate) {
    state.availableUpdate = result.version;
    state.modal = ModalUpdateAvailable(version: result.version!);
  } else {
    state.availableUpdate = null;
    state.toast = '${AppConfig.NAME} is up to date (${AppMetadata.version})';
  }
}

/// Dialog shown when a newer GitHub release is detected.
class UpdateAvailableDialog extends StatelessWidget {
  const UpdateAvailableDialog({
    super.key,
    required this.state,
    required this.version,
  });

  final AppState state;
  final String version;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return ModalBox(
      title: 'Update Available',
      onClose: _dismiss,
      width: 420,
      actions: [
        Btn(label: 'Later', onClick: _dismiss),
        Btn(
          label: 'Download $version',
          primary: true,
          onClick: () {
            state.modal = null;
            state.availableUpdate = null;
            unawaited(Platform.openUrl(AppConfig.RELEASES_URL));
          },
        ),
      ],
      content: [
        Row(
          spacing: 10,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Ico(Ic.logo, tint: p.accent, size: 32),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 6,
                children: [
                  T(
                    'Version $version is now available',
                    weight: FontWeight.w600,
                  ),
                  T(
                    'You are running ${AppMetadata.version}. '
                    'Visit the GitHub releases page to download the latest build.',
                    color: p.muted,
                    size: 12,
                  ),
                ],
              ),
            ),
          ],
        ),
      ],
    );
  }

  void _dismiss() {
    state.modal = null;
    unawaited(UpdateChecker.dismissVersion(version));
  }
}
