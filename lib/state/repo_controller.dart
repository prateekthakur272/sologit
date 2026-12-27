import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart'
    show AnyhowException;
import 'package:sologit/src/rust/api/git.dart' as rust;

/// Lightweight controller wrapping `sologit-bridge` calls and the debounced file watcher stream.
class RepoController extends ChangeNotifier {
  RepoController({this.bridgeReady = true});

  final bool bridgeReady;

  String? gitVersion;
  bool missingGit = false;
  bool loading = false;
  bool mutating = false;
  String? error;
  String? commitError;

  String? activePath;
  rust.RepoSnapshotDto? snapshot;
  List<rust.StatusEntryDto> status = const [];
  List<rust.StashEntryDto> stashes = const [];
  List<rust.ReflogEntryDto> reflog = const [];
  List<String> conflictedFiles = const [];
  rust.RepoIdentityDto? identity;
  rust.ConflictFileDto? selectedConflictFile;
  rust.SignatureInfoDto? selectedCommitSignature;
  rust.CommitGraphPageDto? graph;
  String? remoteStatus;

  String centerTab = 'Changes'; // 'Changes' | 'Graph'
  String? selectedFilePath;
  bool selectedFileStaged = false;
  String? selectedCommitId;
  List<rust.CommitFileEntryDto> commitFiles = const [];
  String? selectedCommitFilePath;
  rust.DiffResultDto? currentDiff;
  bool diffLoading = false;

  int _watchSeq = 0;
  BigInt? _activeWatchId;
  StreamSubscription<rust.WatchEventDto>? _watchSub;

  String _formatError(Object e) {
    if (e is rust.BridgeError) {
      if (e.kind == 'missing_git') missingGit = true;
      return e.message;
    }
    if (e is AnyhowException) return e.message;
    return e.toString();
  }

  Future<void> init() async {
    if (!bridgeReady) return;
    try {
      gitVersion = await rust.checkGitAvailable();
      missingGit = false;
    } catch (e) {
      error = _formatError(e);
    }
    notifyListeners();
  }

  Future<void> openRepository(String path) async {
    if (!bridgeReady) return;
    loading = true;
    error = null;
    commitError = null;
    selectedFilePath = null;
    selectedCommitId = null;
    commitFiles = const [];
    selectedCommitFilePath = null;
    currentDiff = null;
    activePath = path;
    notifyListeners();

    await _stopWatcher();

    try {
      final snap = await rust.openRepo(path: path);
      snapshot = snap;
      final st = await rust.loadStatus(repoPath: path);
      status = st;
      final sh = await rust.listStashes(repoPath: path);
      stashes = sh;
      final rl = await rust.loadReflog(repoPath: path, maxCount: 100);
      reflog = rl;
      identity = await rust.readRepoIdentity(repoPath: path);
      final cf = await rust.loadConflictedFiles(repoPath: path);
      conflictedFiles = cf;
      if (cf.isNotEmpty) {
        selectedConflictFile = await rust.loadConflictFile(
          repoPath: path,
          path: cf.first,
        );
      } else {
        selectedConflictFile = null;
      }
      final gr = await rust.loadCommitGraph(
        repoPath: path,
        maxCount: 250,
        skip: 0,
      );
      graph = gr;
      _startWatcher(path);

      // Auto-select first changed file if any.
      final first = st.firstOrNull;
      if (first != null) {
        await selectFile(first.path, staged: first.isStaged && !first.isUnstaged);
      } else if (gr.rows.isNotEmpty) {
        await selectCommit(gr.rows.first.commit.id);
      }
    } catch (e) {
      error = _formatError(e);
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<void> refresh() async {
    final path = activePath;
    if (!bridgeReady || path == null || loading) return;
    loading = true;
    error = null;
    notifyListeners();

    try {
      final snap = await rust.openRepo(path: path);
      final st = await rust.loadStatus(repoPath: path);
      final sh = await rust.listStashes(repoPath: path);
      final rl = await rust.loadReflog(repoPath: path, maxCount: 100);
      final id = await rust.readRepoIdentity(repoPath: path);
      final cf = await rust.loadConflictedFiles(repoPath: path);
      final gr = await rust.loadCommitGraph(
        repoPath: path,
        maxCount: 250,
        skip: 0,
      );
      snapshot = snap;
      status = st;
      stashes = sh;
      reflog = rl;
      identity = id;
      conflictedFiles = cf;
      if (cf.isNotEmpty) {
        final target = cf.contains(selectedConflictFile?.path)
            ? selectedConflictFile!.path
            : cf.first;
        selectedConflictFile = await rust.loadConflictFile(
          repoPath: path,
          path: target,
        );
      } else {
        selectedConflictFile = null;
      }
      graph = gr;
      if (selectedFilePath != null) {
        final stillThere = st.any((e) => e.path == selectedFilePath);
        if (stillThere) {
          currentDiff = await rust.loadDiff(
            repoPath: path,
            path: selectedFilePath!,
            staged: selectedFileStaged,
          );
        } else {
          selectedFilePath = null;
          currentDiff = null;
        }
      }
    } catch (e) {
      error = _formatError(e);
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  void clearRepository() {
    unawaited(_stopWatcher());
    activePath = null;
    snapshot = null;
    status = const [];
    stashes = const [];
    graph = null;
    remoteStatus = null;
    selectedFilePath = null;
    selectedCommitId = null;
    commitFiles = const [];
    selectedCommitFilePath = null;
    currentDiff = null;
    error = null;
    commitError = null;
    notifyListeners();
  }

  void setCenterTab(String tab) {
    if (centerTab == tab) return;
    centerTab = tab;
    notifyListeners();
  }

  Future<void> selectFile(String path, {required bool staged}) async {
    final repo = activePath;
    if (!bridgeReady || repo == null) return;
    selectedFilePath = path;
    selectedFileStaged = staged;
    selectedCommitId = null;
    commitFiles = const [];
    selectedCommitFilePath = null;
    diffLoading = true;
    notifyListeners();

    try {
      currentDiff = await rust.loadDiff(
        repoPath: repo,
        path: path,
        staged: staged,
      );
    } catch (e) {
      error = _formatError(e);
      currentDiff = null;
    } finally {
      diffLoading = false;
      notifyListeners();
    }
  }

  Future<void> selectCommit(String commitId) async {
    final repo = activePath;
    if (!bridgeReady || repo == null) return;
    selectedCommitId = commitId;
    selectedFilePath = null;
    selectedCommitFilePath = null;
    commitFiles = const [];
    diffLoading = true;
    notifyListeners();

    try {
      final files = await rust.loadCommitFiles(
        repoPath: repo,
        commitId: commitId,
      );
      commitFiles = files;
      selectedCommitSignature = await rust.loadCommitSignature(
        repoPath: repo,
        commitId: commitId,
      );
      if (files.isNotEmpty) {
        selectedCommitFilePath = files.first.path;
        currentDiff = await rust.loadCommitFileDiff(
          repoPath: repo,
          commitId: commitId,
          path: files.first.path,
        );
      } else {
        currentDiff = await rust.loadCommitDiff(
          repoPath: repo,
          commitId: commitId,
        );
      }
    } catch (e) {
      error = _formatError(e);
      currentDiff = null;
    } finally {
      diffLoading = false;
      notifyListeners();
    }
  }

  Future<void> selectCommitFile(String path) async {
    final repo = activePath;
    final cid = selectedCommitId;
    if (!bridgeReady || repo == null || cid == null) return;
    selectedCommitFilePath = path;
    diffLoading = true;
    notifyListeners();
    try {
      currentDiff = await rust.loadCommitFileDiff(
        repoPath: repo,
        commitId: cid,
        path: path,
      );
    } catch (e) {
      error = _formatError(e);
      currentDiff = null;
    } finally {
      diffLoading = false;
      notifyListeners();
    }
  }

  Future<void> discardAll() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    notifyListeners();
    try {
      await rust.discardAll(repoPath: repo);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> initRepository(String path) async {
    if (!bridgeReady || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.initRepo(path: path);
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> cloneRepository(String url, String destination) async {
    if (!bridgeReady || mutating) return false;
    mutating = true;
    error = null;
    remoteStatus = 'Cloning…';
    notifyListeners();
    try {
      await rust.cloneRepo(url: url, destination: destination);
      remoteStatus = null;
      return true;
    } catch (e) {
      error = _formatError(e);
      remoteStatus = null;
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> mergeBranch(String name) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final msg = await rust.mergeBranch(repoPath: repo, name: name);
      await refresh();
      return msg.isEmpty ? 'Merged $name' : msg;
    } catch (e) {
      error = _formatError(e);
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> cherryPickCommit(String commitId) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.cherryPickCommit(repoPath: repo, commitId: commitId);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> revertCommit(String commitId) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.revertCommit(repoPath: repo, commitId: commitId);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> createWorktree(String targetPath, String branch) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.createWorktree(
        repoPath: repo,
        targetPath: targetPath,
        branch: branch,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> removeWorktree(String targetPath, {bool force = false}) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.removeWorktree(
        repoPath: repo,
        targetPath: targetPath,
        force: force,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> selectStash(String reference) async {
    final repo = activePath;
    if (!bridgeReady || repo == null) return;
    selectedCommitId = null;
    selectedFilePath = null;
    selectedCommitFilePath = null;
    commitFiles = const [];
    diffLoading = true;
    notifyListeners();

    try {
      currentDiff = await rust.loadStashDiff(
        repoPath: repo,
        reference: reference,
      );
    } catch (e) {
      error = _formatError(e);
      currentDiff = null;
    } finally {
      diffLoading = false;
      notifyListeners();
    }
  }

  Future<void> loadMoreCommits() async {
    final repo = activePath;
    final current = graph;
    if (!bridgeReady || repo == null || current == null || !current.hasMore || loading) {
      return;
    }
    loading = true;
    notifyListeners();
    try {
      final next = await rust.loadCommitGraph(
        repoPath: repo,
        maxCount: 250,
        skip: current.rows.length,
      );
      graph = rust.CommitGraphPageDto(
        rows: [...current.rows, ...next.rows],
        maxLanes: next.maxLanes > current.maxLanes
            ? next.maxLanes
            : current.maxLanes,
        hasMore: next.hasMore,
      );
    } catch (e) {
      error = _formatError(e);
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<void> stageFolder(List<String> paths) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating || paths.isEmpty) return;
    mutating = true;
    notifyListeners();
    try {
      await rust.stageFiles(repoPath: repo, paths: paths);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> unstageFolder(List<String> paths) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating || paths.isEmpty) return;
    mutating = true;
    notifyListeners();
    try {
      await rust.unstageFiles(repoPath: repo, paths: paths);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> undoLastCommit() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    commitError = null;
    notifyListeners();
    try {
      await rust.undoLastCommit(repoPath: repo);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> stageFile(String path) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    notifyListeners();
    try {
      await rust.stageFile(repoPath: repo, path: path);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> unstageFile(String path) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    notifyListeners();
    try {
      await rust.unstageFile(repoPath: repo, path: path);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> stageAll() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    notifyListeners();
    try {
      await rust.stageAll(repoPath: repo);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> unstageAll() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    notifyListeners();
    try {
      await rust.unstageAll(repoPath: repo);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> commit({
    required String subject,
    required String body,
    required bool amend,
  }) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    final trimmed = subject.trim();
    if (trimmed.isEmpty) {
      commitError = 'Commit subject cannot be empty.';
      notifyListeners();
      return false;
    }

    mutating = true;
    commitError = null;
    notifyListeners();
    try {
      await rust.commitChanges(
        repoPath: repo,
        subject: trimmed,
        body: body,
        amend: amend,
      );
      await refresh();
      return true;
    } catch (e) {
      commitError = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> discardFile(String path, {required bool isUntracked}) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    notifyListeners();
    try {
      await rust.discardFile(
        repoPath: repo,
        path: path,
        isUntracked: isUntracked,
      );
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> createBranch(
    String name, {
    String? startPoint,
    bool checkout = true,
  }) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.createBranch(
        repoPath: repo,
        name: name,
        startPoint: startPoint,
        checkout: checkout,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> switchBranch(String name) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.switchBranch(repoPath: repo, name: name);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> deleteBranch(String name, {bool force = false}) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.deleteBranch(repoPath: repo, name: name, force: force);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> pushStash({String? message, bool includeUntracked = true}) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.pushStash(
        repoPath: repo,
        message: message,
        includeUntracked: includeUntracked,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> applyStash(String reference) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.applyStash(repoPath: repo, reference: reference);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> popStash(String reference) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.popStash(repoPath: repo, reference: reference);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> dropStash(String reference) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.dropStash(repoPath: repo, reference: reference);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> fetch() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    remoteStatus = 'Fetching…';
    notifyListeners();
    try {
      final msg = await rust.fetchRemote(repoPath: repo, remote: null);
      remoteStatus = msg;
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      remoteStatus = null;
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> pull() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    remoteStatus = 'Pulling…';
    notifyListeners();
    try {
      final msg = await rust.pullRemote(repoPath: repo);
      remoteStatus = msg;
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      remoteStatus = null;
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> push({bool setUpstream = false}) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    remoteStatus = 'Pushing…';
    notifyListeners();
    try {
      final branch = snapshot?.info.headName;
      final msg = await rust.pushRemote(
        repoPath: repo,
        setUpstream: setUpstream,
        branch: branch,
      );
      remoteStatus = msg;
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      remoteStatus = null;
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> selectConflictFile(String path) async {
    final repo = activePath;
    if (!bridgeReady || repo == null) return;
    try {
      selectedConflictFile = await rust.loadConflictFile(
        repoPath: repo,
        path: path,
      );
    } catch (e) {
      error = _formatError(e);
    }
    notifyListeners();
  }

  Future<void> resolveConflictBlock(
    String path,
    int blockIndex,
    String choice,
  ) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.resolveConflictBlock(
        repoPath: repo,
        path: path,
        blockIndex: blockIndex,
        choice: choice,
      );
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<rust.AutoResolveReportDto?> autoResolveAll(String strategy) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final report = await rust.autoResolveConflicts(
        repoPath: repo,
        strategy: strategy,
      );
      await refresh();
      return report;
    } catch (e) {
      error = _formatError(e);
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> abortMerge() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.abortMerge(repoPath: repo);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> continueRebase() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.continueRebase(repoPath: repo);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<void> abortRebase() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.abortRebase(repoPath: repo);
      await refresh();
    } catch (e) {
      error = _formatError(e);
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> timeTravelTo(String commitId, String mode) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.timeTravelTo(
        repoPath: repo,
        commitId: commitId,
        mode: mode,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> applyIdentity({
    required String name,
    required String email,
    String? sshKeyPath,
  }) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.applyRepoIdentity(
        repoPath: repo,
        name: name,
        email: email,
        sshKeyPath: (sshKeyPath != null && sshKeyPath.trim().isNotEmpty)
            ? sshKeyPath.trim()
            : null,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> renameBranch(String oldName, String newName) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.renameBranch(
        repoPath: repo,
        oldName: oldName,
        newName: newName,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> mergeSquash(String branchName) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final msg = await rust.mergeSquash(repoPath: repo, name: branchName);
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      await refresh();
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> startRebase(String targetRef) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final msg = await rust.startRebase(repoPath: repo, targetRef: targetRef);
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      await refresh();
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> skipRebase() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final msg = await rust.skipRebase(repoPath: repo);
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      await refresh();
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> abortCherryPick() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.abortCherryPick(repoPath: repo);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> abortRevert() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.abortRevert(repoPath: repo);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> createTag(
    String name, {
    String? target,
    String? message,
  }) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.createTag(
        repoPath: repo,
        name: name,
        target: target,
        message: message,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> deleteTag(String name) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.deleteTag(repoPath: repo, name: name);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> pushTag(String name) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final msg = await rust.pushTag(repoPath: repo, name: name);
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> resetToCommit(String commitId, String mode) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.resetToCommit(
        repoPath: repo,
        commitId: commitId,
        mode: mode,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> pushForceWithLease({String? branch}) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final msg = await rust.pushForceWithLease(
        repoPath: repo,
        branch: branch,
      );
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> stashToBranch(String branchName, String reference) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.stashToBranch(
        repoPath: repo,
        branchName: branchName,
        reference: reference,
      );
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      await refresh();
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<bool> untrackAndIgnore(String path) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return false;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      await rust.untrackAndIgnore(repoPath: repo, path: path);
      await refresh();
      return true;
    } catch (e) {
      error = _formatError(e);
      return false;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> purgePathFromHistory(
    String path, {
    bool addToGitignore = true,
  }) async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final msg = await rust.purgePathFromHistory(
        repoPath: repo,
        path: path,
        addToGitignore: addToGitignore,
      );
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<rust.OptimizeReportDto?> optimizeRepo() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final report = await rust.optimizeRepo(repoPath: repo);
      await refresh();
      return report;
    } catch (e) {
      error = _formatError(e);
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<List<rust.LargeFileEntryDto>> findLargeFiles({int limit = 20}) async {
    final repo = activePath;
    if (!bridgeReady || repo == null) return const [];
    try {
      return await rust.findLargeFiles(repoPath: repo, limit: limit);
    } catch (e) {
      error = _formatError(e);
      notifyListeners();
      return const [];
    }
  }

  Future<List<String>> cleanUntrackedDryRun() async {
    final repo = activePath;
    if (!bridgeReady || repo == null) return const [];
    try {
      return await rust.cleanUntrackedDryRun(repoPath: repo);
    } catch (e) {
      error = _formatError(e);
      notifyListeners();
      return const [];
    }
  }

  Future<String?> cleanUntracked() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final msg = await rust.cleanUntracked(repoPath: repo);
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  Future<String?> pruneRemoteBranches() async {
    final repo = activePath;
    if (!bridgeReady || repo == null || mutating) return null;
    mutating = true;
    error = null;
    notifyListeners();
    try {
      final msg = await rust.pruneRemoteBranches(repoPath: repo);
      await refresh();
      return msg;
    } catch (e) {
      error = _formatError(e);
      return null;
    } finally {
      mutating = false;
      notifyListeners();
    }
  }

  void _startWatcher(String path) {
    final id = BigInt.from(++_watchSeq);
    _activeWatchId = id;
    _watchSub = rust
        .watchRepo(repoPath: path, watchId: id)
        .listen(
          (_) {
            if (activePath == path) unawaited(refresh());
          },
          onError: (_) {},
        );
  }

  Future<void> _stopWatcher() async {
    final id = _activeWatchId;
    _activeWatchId = null;
    if (id != null && bridgeReady) {
      try {
        await rust.stopWatch(watchId: id);
      } catch (_) {}
    }
    await _watchSub?.cancel();
    _watchSub = null;
  }

  @override
  void dispose() {
    unawaited(_stopWatcher());
    super.dispose();
  }
}
