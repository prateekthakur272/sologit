import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:path/path.dart' as p;
import 'package:sologit/app/modal.dart';
import 'package:sologit/core/model/model.dart';
import 'package:sologit/core/storage/storage.dart';

export 'package:sologit/app/modal.dart';

/// Which title-bar menu is open, and where each title and the open panel sit in window coordinates.
class TitleMenuState extends ChangeNotifier {
  String? _open;
  String? get open => _open;
  set open(String? v) {
    if (_open == v) return;
    _open = v;
    if (v == null) panel = null;
    notifyListeners();
  }

  final Map<String, Rect> anchors = {};
  Rect? panel;

  void close() => open = null;
}

/// Application state for the desktop foundation.
class AppState extends ChangeNotifier {
  AppState() {
    _settings = AppStore.loadSettings();
    final saved = AppStore.loadState();
    _sidebarWidth = saved.sidebarWidth;
    _splitFraction = saved.splitFraction;
    _commitFilesFraction = saved.commitFilesFraction;
    _sidebarVisible = saved.sidebarVisible;
    _sidebarTab = saved.sidebarTab ?? 'Changes';
    _repositories = [
      for (final path in saved.repositories)
        RepoRef(path: path, name: p.basename(path)),
    ];
    _profiles = AppStore.loadProfiles();
    _repoProfiles = Map<String, String>.from(saved.repoProfiles);
    _activeRepoPath = saved.activeRepo;
    if (_activeRepoPath == null && _repositories.isNotEmpty) {
      _activeRepoPath = _repositories.first.path;
    }
    titleMenu.addListener(notifyListeners);
  }

  final TitleMenuState titleMenu = TitleMenuState();

  late AppSettings _settings;
  AppSettings get settings => _settings;

  void updateSettings(AppSettings next) {
    _settings = next;
    AppStore.saveSettings(next);
    notifyListeners();
  }

  void zoom(int delta) {
    final next = delta == 0 ? 13 : (_settings.fontSize + delta).clamp(10, 20);
    if (next != _settings.fontSize) {
      updateSettings(_settings.copyWith(fontSize: next));
    }
  }

  void toggleDiffLayout() {
    updateSettings(
      _settings.copyWith(diffSideBySide: !_settings.diffSideBySide),
    );
  }

  Modal? _modal;
  Modal? get modal => _modal;
  set modal(Modal? v) {
    if (_modal == v) return;
    _modal = v;
    notifyListeners();
  }

  String? prefsSection;

  String? _availableUpdate;
  String? get availableUpdate => _availableUpdate;
  set availableUpdate(String? v) {
    if (_availableUpdate == v) return;
    _availableUpdate = v;
    notifyListeners();
  }

  Timer? _persistTimer;

  void _persistSoon() {
    _persistTimer?.cancel();
    _persistTimer = Timer(const Duration(milliseconds: 300), persist);
  }

  bool _sidebarVisible = true;
  bool get sidebarVisible => _sidebarVisible;
  set sidebarVisible(bool v) {
    if (_sidebarVisible == v) return;
    _sidebarVisible = v;
    _persistSoon();
    notifyListeners();
  }

  double _sidebarWidth = 0.22;
  double get sidebarWidth => _sidebarWidth;
  set sidebarWidth(double v) {
    final clamped = v.clamp(0.12, 0.45).toDouble();
    if (_sidebarWidth == clamped) return;
    _sidebarWidth = clamped;
    _persistSoon();
    notifyListeners();
  }

  double _splitFraction = 0.45;
  double get splitFraction => _splitFraction;
  set splitFraction(double v) {
    final clamped = v.clamp(0.15, 0.85).toDouble();
    if (_splitFraction == clamped) return;
    _splitFraction = clamped;
    _persistSoon();
    notifyListeners();
  }

  double _commitFilesFraction = 0.28;
  double get commitFilesFraction => _commitFilesFraction;
  set commitFilesFraction(double v) {
    final clamped = v.clamp(0.15, 0.6).toDouble();
    if (_commitFilesFraction == clamped) return;
    _commitFilesFraction = clamped;
    _persistSoon();
    notifyListeners();
  }

  String _sidebarTab = 'Changes';
  String get sidebarTab => _sidebarTab;
  set sidebarTab(String v) {
    if (_sidebarTab == v) return;
    _sidebarTab = v;
    notifyListeners();
  }

  late List<GitProfile> _profiles;
  List<GitProfile> get profiles => List.unmodifiable(_profiles);

  void addProfile(GitProfile profile) {
    _profiles = [..._profiles, profile];
    AppStore.saveProfiles(_profiles);
    notifyListeners();
  }

  void removeProfile(String id) {
    _profiles = _profiles.where((p) => p.id != id).toList();
    _repoProfiles.removeWhere((_, pid) => pid == id);
    AppStore.saveProfiles(_profiles);
    persist();
    notifyListeners();
  }

  late Map<String, String> _repoProfiles;
  Map<String, String> get repoProfiles => Map.unmodifiable(_repoProfiles);

  String? profileIdForRepo(String path) => _repoProfiles[path];

  GitProfile? profileForRepo(String path) {
    final pid = _repoProfiles[path];
    if (pid == null) return null;
    for (final p in _profiles) {
      if (p.id == pid) return p;
    }
    return null;
  }

  void assignProfileToRepo(String repoPath, String? profileId) {
    if (profileId == null || profileId.isEmpty) {
      _repoProfiles.remove(repoPath);
    } else {
      _repoProfiles[repoPath] = profileId;
    }
    persist();
    notifyListeners();
  }

  late List<RepoRef> _repositories;
  List<RepoRef> get repositories => List.unmodifiable(_repositories);

  String? _activeRepoPath;
  String? get activeRepoPath => _activeRepoPath;

  RepoRef? get activeRepo {
    final path = _activeRepoPath;
    if (path == null) return null;
    for (final r in _repositories) {
      if (r.path == path) return r;
    }
    return null;
  }

  void addRepository(String path) {
    final existing = _repositories.indexWhere((r) => r.path == path);
    if (existing < 0) {
      _repositories.add(RepoRef(path: path, name: p.basename(path)));
    }
    _activeRepoPath = path;
    persist();
    notifyListeners();
  }

  void selectRepository(String path) {
    if (_activeRepoPath == path) return;
    _activeRepoPath = path;
    persist();
    notifyListeners();
  }

  void removeRepository(String path) {
    _repositories.removeWhere((r) => r.path == path);
    if (_activeRepoPath == path) {
      _activeRepoPath = _repositories.isNotEmpty
          ? _repositories.first.path
          : null;
    }
    persist();
    notifyListeners();
  }

  // Toast notification (VS Code–style, with optional action buttons)
  String? _toast;
  List<ToastAction> _toastActions = const [];
  Timer? _toastTimer;
  String? get toast => _toast;
  List<ToastAction> get toastActions => _toastActions;
  set toast(String? msg) => showToast(msg);

  void showToast(
    String? msg, {
    Duration? duration,
    List<ToastAction> actions = const [],
  }) {
    _toastTimer?.cancel();
    _toast = msg;
    _toastActions = msg == null ? const [] : List.unmodifiable(actions);
    notifyListeners();
    if (msg != null) {
      final d = duration ??
          (actions.isNotEmpty
              ? const Duration(seconds: 6)
              : const Duration(seconds: 3));
      _toastTimer = Timer(d, () {
        _toast = null;
        _toastActions = const [];
        notifyListeners();
      });
    }
  }

  List<Object?> layoutSnapshot() => [
    _sidebarVisible,
    _sidebarWidth,
    _splitFraction,
    _sidebarTab,
    _activeRepoPath,
    for (final r in _repositories) r.path,
  ];

  void persist() {
    AppStore.saveState(
      SavedState(
        repositories: [for (final r in _repositories) r.path],
        activeRepo: _activeRepoPath,
        sidebarWidth: _sidebarWidth,
        splitFraction: _splitFraction,
        commitFilesFraction: _commitFilesFraction,
        sidebarVisible: _sidebarVisible,
        sidebarTab: _sidebarTab,
        repoProfiles: _repoProfiles,
      ),
    );
  }

  @override
  void dispose() {
    _persistTimer?.cancel();
    _toastTimer?.cancel();
    titleMenu.removeListener(notifyListeners);
    titleMenu.dispose();
    super.dispose();
  }
}

/// Action button displayed inside a VS Code–style notification toast.
class ToastAction {
  const ToastAction({
    required this.label,
    required this.onTap,
    this.primary = false,
  });

  final String label;
  final VoidCallback onTap;
  final bool primary;
}

/// Inherited accessor for [AppState].
class AppScope extends InheritedWidget {
  const AppScope({super.key, required this.state, required super.child});
  final AppState state;

  static AppState of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<AppScope>()!.state;

  @override
  bool updateShouldNotify(AppScope old) => state != old.state;
}
