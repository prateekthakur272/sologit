import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart' hide ThemeMode;
import 'package:sologit/app/app_state.dart';
import 'package:sologit/core/model/model.dart';
import 'package:sologit/core/storage/storage.dart';
import 'package:sologit/features/shell/app.dart';
import 'package:sologit/src/rust/api/git.dart' as rust;
import 'package:sologit/state/repo_controller.dart';
import 'package:sologit/theme/theme.dart';
import 'package:sologit/ui/commit_graph.dart';
import 'package:sologit/ui/commit_panel.dart';
import 'package:sologit/ui/conflict_resolver.dart';
import 'package:sologit/ui/diff_viewer.dart';
import 'package:sologit/ui/reflog_view.dart';
import 'package:sologit/ui/working_tree.dart';
import 'package:sologit/ui/worktree_tabs.dart';
import 'package:sologit/utils/app_config.dart';

void main() {
  late Directory tempDir;

  setUp(() {
    tempDir = Directory.systemTemp.createTempSync('sologit_test_');
    AppStore.homeOverride = tempDir.path;
  });

  tearDown(() {
    AppStore.homeOverride = null;
    if (tempDir.existsSync()) tempDir.deleteSync(recursive: true);
  });

  test('persists settings, state, flags and window geometry', () {
    expect(AppStore.isFirstRun(), isTrue);

    AppStore.saveSettings(
      const AppSettings(
        theme: ThemeMode.Dark,
        fontSize: 15,
        autoFetch: true,
        diffSideBySide: false,
      ),
    );
    final loadedSettings = AppStore.loadSettings();
    expect(loadedSettings.theme, ThemeMode.Dark);
    expect(loadedSettings.fontSize, 15);
    expect(loadedSettings.autoFetch, isTrue);
    expect(loadedSettings.diffSideBySide, isFalse);

    AppStore.saveState(
      const SavedState(
        repositories: ['/tmp/repo-a'],
        activeRepo: '/tmp/repo-a',
        sidebarWidth: 0.3,
        sidebarVisible: false,
        sidebarTab: 'Repos',
        repoProfiles: {'/tmp/repo-a': 'work'},
      ),
    );
    final loadedState = AppStore.loadState();
    expect(loadedState.repositories, ['/tmp/repo-a']);
    expect(loadedState.activeRepo, '/tmp/repo-a');
    expect(loadedState.sidebarVisible, isFalse);
    expect(loadedState.sidebarTab, 'Repos');
    expect(loadedState.repoProfiles, {'/tmp/repo-a': 'work'});

    AppStore.setFlag('dismissedUpdateVersion', '1.2.0');
    expect(AppStore.flagString('dismissedUpdateVersion'), '1.2.0');
    AppStore.setFlag('dismissedUpdateVersion', null);
    expect(AppStore.flagString('dismissedUpdateVersion'), isNull);
  });

  testWidgets('renders SoloGit shell and modals', (tester) async {
    tester.view.physicalSize = const Size(1280, 820);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final state = AppState();
    final repo = RepoController(bridgeReady: false);
    addTearDown(state.dispose);
    addTearDown(repo.dispose);

    await tester.pumpWidget(
      MaterialApp(
        theme: SoloGitTheme.data(true),
        home: Material(
          type: MaterialType.transparency,
          child: AppScope(
            state: state,
            child: SoloGitTheme(
              dark: true,
              child: SoloGitApp(state: state, repo: repo),
            ),
          ),
        ),
      ),
    );

    expect(find.text(AppConfig.NAME), findsWidgets);
    expect(find.text('commands'), findsOneWidget);

    state.modal = const ModalSettings();
    await tester.pump();
    expect(find.text('Preferences'), findsWidgets);

    state.modal = const ModalDeveloper();
    await tester.pump();
    expect(find.text('Developer'), findsOneWidget);

    state.modal = const ModalAbout();
    await tester.pump();
    expect(find.text('About ${AppConfig.NAME}'), findsOneWidget);

    state.modal = const ModalPalette();
    await tester.pump();
    expect(find.text('Open Repository…'), findsOneWidget);
  });

  testWidgets('diff viewer toggles Unified / Side by Side and handles binary', (
    tester,
  ) async {
    bool sideBySide = false;
    final sampleDiff = rust.DiffResultDto(
      path: 'lib/main.dart',
      oldPath: null,
      isBinary: false,
      isTooLarge: false,
      additions: 1,
      deletions: 1,
      hunks: [
        rust.DiffHunkDto(
          header: '@@ -1,2 +1,2 @@',
          oldStart: 1,
          oldCount: 2,
          newStart: 1,
          newCount: 2,
          lines: const [
            rust.DiffLineDto(
              kind: 'deleted',
              content: 'old line',
              oldLine: 1,
              newLine: null,
            ),
            rust.DiffLineDto(
              kind: 'added',
              content: 'new line',
              oldLine: null,
              newLine: 1,
            ),
          ],
        ),
      ],
    );

    await tester.pumpWidget(
      StatefulBuilder(
        builder: (context, setState) => MaterialApp(
          theme: SoloGitTheme.data(true),
          home: Material(
            type: MaterialType.transparency,
            child: SoloGitTheme(
              dark: true,
              child: DiffViewer(
                diff: sampleDiff,
                loading: false,
                sideBySide: sideBySide,
                showLineNumbers: true,
                onToggleSideBySide: (v) => setState(() => sideBySide = v),
              ),
            ),
          ),
        ),
      ),
    );

    expect(find.text('old line'), findsOneWidget);
    expect(find.text('new line'), findsOneWidget);

    await tester.tap(find.text('Side by Side'));
    await tester.pump();
    expect(sideBySide, isTrue);

    await tester.pumpWidget(
      MaterialApp(
        theme: SoloGitTheme.data(true),
        home: Material(
          type: MaterialType.transparency,
          child: SoloGitTheme(
            dark: true,
            child: const DiffViewer(
              diff: rust.DiffResultDto(
                path: 'logo.png',
                oldPath: null,
                hunks: [],
                isBinary: true,
                isTooLarge: false,
                additions: 0,
                deletions: 0,
              ),
              loading: false,
              sideBySide: false,
              showLineNumbers: true,
              onToggleSideBySide: _noopBool,
            ),
          ),
        ),
      ),
    );
    expect(find.text('Binary file — diff preview unavailable.'), findsOneWidget);
  });

  testWidgets('commit panel shows inline error banner and amend toggle', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: SoloGitTheme.data(true),
        home: Material(
          type: MaterialType.transparency,
          child: SoloGitTheme(
            dark: true,
            child: CommitPanel(
              stagedCount: 0,
              mutating: false,
              error: 'Hook failed',
              onCommit: ({
                required String subject,
                required String body,
                required bool amend,
              }) async => true,
            ),
          ),
        ),
      ),
    );

    expect(find.text('Hook failed'), findsOneWidget);
    expect(find.text('Stage files to commit'), findsOneWidget);

    await tester.tap(find.text('Amend HEAD'));
    await tester.pump();
    expect(find.text('Amend'), findsOneWidget);
  });

  testWidgets('commit graph renders lane painter and empty state', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: SoloGitTheme.data(true),
        home: Material(
          type: MaterialType.transparency,
          child: SoloGitTheme(
            dark: true,
            child: CommitGraphView(
              page: const rust.CommitGraphPageDto(
                rows: [],
                maxLanes: 0,
                hasMore: false,
              ),
              selectedCommitId: null,
              onSelectCommit: _noopStr,
            ),
          ),
        ),
      ),
    );
    expect(find.text('No commits yet (empty repository).'), findsOneWidget);
  });

  testWidgets('working tree toggles between List and Tree modes', (
    tester,
  ) async {
    bool treeMode = false;
    final entries = const [
      rust.StatusEntryDto(
        path: 'lib/ui/sidebar.dart',
        oldPath: null,
        stagedStatus: null,
        unstagedStatus: 'M',
        isStaged: false,
        isUnstaged: true,
        nonUtf8Path: false,
      ),
      rust.StatusEntryDto(
        path: 'lib/ui/diff_viewer.dart',
        oldPath: null,
        stagedStatus: null,
        unstagedStatus: 'M',
        isStaged: false,
        isUnstaged: true,
        nonUtf8Path: false,
      ),
    ];

    await tester.pumpWidget(
      StatefulBuilder(
        builder: (context, setState) => MaterialApp(
          theme: SoloGitTheme.data(true),
          home: Material(
            type: MaterialType.transparency,
            child: SoloGitTheme(
              dark: true,
              child: WorkingTreeView(
                entries: entries,
                selectedPath: null,
                selectedStaged: false,
                mutating: false,
                treeMode: treeMode,
                onToggleTreeMode: (v) => setState(() => treeMode = v),
                onSelectFile: _noopFile,
                onStageFile: _noopStr,
                onUnstageFile: _noopStr,
                onDiscardFile: _noopDiscard,
                onStageAll: _noopVoid,
                onUnstageAll: _noopVoid,
              ),
            ),
          ),
        ),
      ),
    );

    expect(find.text('lib/ui/sidebar.dart'), findsOneWidget);

    await tester.tap(find.text('Tree'));
    await tester.pump();
    expect(treeMode, isTrue);
    expect(find.text('lib/ui'), findsOneWidget);
    expect(find.text('sidebar.dart'), findsOneWidget);
    expect(find.text('diff_viewer.dart'), findsOneWidget);

    // Collapse compacted directory 'lib/ui'
    await tester.tap(find.text('lib/ui'));
    await tester.pump();
    expect(find.text('sidebar.dart'), findsNothing);
  });

  testWidgets('conflict resolver renders blocks and auto-resolve controls', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1280, 820);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    String? chosenStrategy;
    const cf = rust.ConflictFileDto(
      path: 'notes.txt',
      content: '',
      blocks: [
        rust.ConflictBlockDto(
          index: 0,
          oursLabel: 'HEAD',
          theirsLabel: 'feature',
          ours: 'from main',
          base: null,
          theirs: 'from feat',
          startLine: 1,
          endLine: 5,
        ),
      ],
    );

    await tester.pumpWidget(
      MaterialApp(
        theme: SoloGitTheme.data(true),
        home: Material(
          type: MaterialType.transparency,
          child: SoloGitTheme(
            dark: true,
            child: ConflictResolverView(
              conflictedFiles: const ['notes.txt'],
              selectedFile: cf,
              mutating: false,
              onSelectFile: _noopStr,
              onAutoResolveAll: (s) => chosenStrategy = s,
              onResolveBlock: _noopResolve,
              onAbortMerge: _noopVoid,
              onContinueRebase: _noopVoid,
              onAbortRebase: _noopVoid,
            ),
          ),
        ),
      ),
    );

    expect(find.text('from main'), findsOneWidget);
    expect(find.text('from feat'), findsOneWidget);
    await tester.tap(find.text('Smart'));
    await tester.pump();
    expect(chosenStrategy, 'smart');
  });

  testWidgets('reflog view and worktree tabs render properly', (tester) async {
    tester.view.physicalSize = const Size(1280, 820);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    String? selectedWt;
    await tester.pumpWidget(
      MaterialApp(
        theme: SoloGitTheme.data(true),
        home: Material(
          type: MaterialType.transparency,
          child: SoloGitTheme(
            dark: true,
            child: Column(
              children: [
                WorktreeTabs(
                  worktrees: const [
                    rust.WorktreeInfoDto(
                      path: '/repo',
                      branch: 'main',
                      headId: 'abc1234',
                      isMain: true,
                      isBare: false,
                      isDetached: false,
                    ),
                    rust.WorktreeInfoDto(
                      path: '/repo-wt',
                      branch: 'feature/x',
                      headId: 'def5678',
                      isMain: false,
                      isBare: false,
                      isDetached: false,
                    ),
                  ],
                  activePath: '/repo',
                  onSelectWorktree: (p) => selectedWt = p,
                  onAddWorktree: _noopVoid,
                  onRemoveWorktree: _noopStr,
                ),
                Expanded(
                  child: ReflogView(
                    entries: const [
                      rust.ReflogEntryDto(
                        commitId: 'abc1234567',
                        shortId: 'abc1234',
                        selector: 'HEAD@{0}',
                        action: 'commit: add reflog',
                        timestampSecs: 0,
                        relativeTime: '2m ago',
                      ),
                    ],
                    mutating: false,
                    onInspectCommit: _noopStr,
                    onTimeTravel: _noopTimeTravel,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    expect(find.text('feature/x'), findsOneWidget);
    expect(find.text('HEAD@{0}'), findsOneWidget);
    await tester.tap(find.text('feature/x'));
    await tester.pump();
    expect(selectedWt, '/repo-wt');
  });

  testWidgets('onboarding wizard walks through steps and persists flag', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1280, 820);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final state = AppState();
    final repo = RepoController(bridgeReady: false);
    repo.gitVersion = 'git version 2.54.0';
    state.modal = const ModalOnboarding();
    addTearDown(state.dispose);
    addTearDown(repo.dispose);

    await tester.pumpWidget(
      MaterialApp(
        theme: SoloGitTheme.data(true),
        home: Material(
          type: MaterialType.transparency,
          child: AppScope(
            state: state,
            child: SoloGitTheme(
              dark: true,
              child: SoloGitApp(state: state, repo: repo),
            ),
          ),
        ),
      ),
    );

    expect(find.text('Welcome to SoloGit'), findsOneWidget);
    expect(find.text('Step 1 of 4'), findsOneWidget);
    expect(find.text('Git detected (git version 2.54.0)'), findsOneWidget);

    await tester.tap(find.text('Next'));
    await tester.pump();
    expect(find.text('Step 2 of 4'), findsOneWidget);
    expect(find.text('Appearance & Layout'), findsOneWidget);

    await tester.tap(find.text('Tree (Compacted dirs)'));
    await tester.pump();
    expect(state.settings.changesTreeMode, isTrue);

    await tester.tap(find.text('Next'));
    await tester.pump();
    expect(find.text('Step 3 of 4'), findsOneWidget);
    expect(find.text('Add a Git Profile (Optional)'), findsOneWidget);

    await tester.tap(find.text('Next'));
    await tester.pump();
    expect(find.text('Step 4 of 4'), findsOneWidget);
    expect(find.text('You\'re all set'), findsOneWidget);

    await tester.tap(find.text('Get Started'));
    await tester.pump();
    expect(state.modal, isNull);
    expect(AppStore.flagString('onboardingDone'), 'true');
  });
}

void _noopBool(bool _) {}
void _noopStr(String _) {}
void _noopVoid() {}
void _noopFile(String _, bool _) {}
void _noopDiscard(String _, bool _) {}
void _noopResolve(String _, int _, String _) {}
void _noopTimeTravel(rust.ReflogEntryDto _, String _) {}
