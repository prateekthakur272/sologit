// ignore_for_file: constant_identifier_names
import 'dart:io';
import 'dart:typed_data';

import 'package:path/path.dart' as p;
import 'package:sologit/core/logging/log.dart';
import 'package:sologit/core/model/model.dart';
import 'package:sologit/utils/json.dart';
import 'package:sologit/utils/paths.dart';

bool _exists(String path) =>
    FileSystemEntity.typeSync(path) != FileSystemEntityType.notFound;

double _f32(double v) => (Float32List(1)..[0] = v)[0];

const Object _unset = Object();

/// Saved UI layout / session state.
class SavedState {
  const SavedState({
    this.repositories = const [],
    this.activeRepo,
    this.sidebarWidth = 0.22,
    this.splitFraction = 0.45,
    this.commitFilesFraction = 0.28,
    this.sidebarVisible = true,
    this.sidebarTab,
    this.repoProfiles = const {},
  });

  final List<String> repositories;
  final String? activeRepo;
  final double sidebarWidth;
  final double splitFraction;
  final double commitFilesFraction;
  final bool sidebarVisible;
  final String? sidebarTab;
  final Map<String, String> repoProfiles;

  SavedState copyWith({
    List<String>? repositories,
    Object? activeRepo = _unset,
    double? sidebarWidth,
    double? splitFraction,
    double? commitFilesFraction,
    bool? sidebarVisible,
    Object? sidebarTab = _unset,
    Map<String, String>? repoProfiles,
  }) => SavedState(
    repositories: repositories ?? this.repositories,
    activeRepo: identical(activeRepo, _unset)
        ? this.activeRepo
        : activeRepo as String?,
    sidebarWidth: sidebarWidth ?? this.sidebarWidth,
    splitFraction: splitFraction ?? this.splitFraction,
    sidebarVisible: sidebarVisible ?? this.sidebarVisible,
    sidebarTab: identical(sidebarTab, _unset)
        ? this.sidebarTab
        : sidebarTab as String?,
    repoProfiles: repoProfiles ?? this.repoProfiles,
  );
}

/// Last window geometry in dp. x / y are null when the position was never saved (the OS picks it).
class WindowGeometry {
  const WindowGeometry(
    this.width,
    this.height, [
    this.x,
    this.y,
    this.maximized = false,
  ]);

  final double width;
  final double height;
  final double? x;
  final double? y;
  final bool maximized;

  WindowGeometry copyWith({bool? maximized}) =>
      WindowGeometry(width, height, x, y, maximized ?? this.maximized);
}

/// App-level persistence (~/.sologit): settings, UI state, flags, window geometry.
class AppStore {
  AppStore._();

  static const String _tag = 'storage';

  /// Override of the data directory; set before first use (tests).
  static String? homeOverride;

  static String? _dirCache;
  static String? _dirCacheKey;

  static String get dir {
    final key = homeOverride ?? '';
    if (_dirCache != null && _dirCacheKey == key) return _dirCache!;
    final d = homeOverride ?? Paths.dataDir;
    Directory(d).createSync(recursive: true);
    Log.writeTo(Paths.logFile(d));
    _dirCache = d;
    _dirCacheKey = key;
    return d;
  }

  static String get _settingsFile => p.join(dir, 'settings.json');
  static String get _stateFile => p.join(dir, 'state.json');
  static String get _prefsFile => p.join(dir, 'prefs.json');
  static String get _windowFile => p.join(dir, 'window.json');
  static String get _profilesFile => p.join(dir, 'profiles.json');

  static List<GitProfile> loadProfiles() {
    try {
      final arr = Json.arr(Json.parse(File(_profilesFile).readAsStringSync()));
      if (arr == null) return const [];
      final out = <GitProfile>[];
      for (final item in arr) {
        final obj = Json.obj(item);
        if (obj != null) {
          final p = GitProfile.fromJson(obj);
          if (p != null) out.add(p);
        }
      }
      return out;
    } catch (_) {
      return const [];
    }
  }

  static void saveProfiles(List<GitProfile> profiles) {
    _writeFile(
      _profilesFile,
      Json.stringify([for (final p in profiles) p.toJson()], pretty: true),
    );
  }

  /// True when nothing has been saved yet.
  static bool isFirstRun() => !_exists(_settingsFile) && !_exists(_stateFile);

  static AppSettings loadSettings() {
    try {
      final m = Json.obj(Json.parse(File(_settingsFile).readAsStringSync()));
      if (m == null) return const AppSettings();
      const d = AppSettings();
      int? i(String k) {
        final v = m[k];
        return v is num ? v.toInt() : null;
      }

      bool? b(String k) {
        final v = m[k];
        return v is bool ? v : null;
      }

      String? s(String k) {
        final v = m[k];
        return v is String ? v : null;
      }

      return AppSettings(
        theme: ThemeMode.of(s('theme')) ?? d.theme,
        fontSize: (i('fontSize') ?? d.fontSize).clamp(10, 20),
        autoFetch: b('autoFetch') ?? d.autoFetch,
        diffSideBySide: b('diffSideBySide') ?? d.diffSideBySide,
        showLineNumbers: b('showLineNumbers') ?? d.showLineNumbers,
        changesTreeMode: b('changesTreeMode') ?? d.changesTreeMode,
        showCommitGraph: b('showCommitGraph') ?? d.showCommitGraph,
      );
    } catch (e, st) {
      if (_exists(_settingsFile)) {
        Log.warning(_tag, 'Cannot read settings.json, using defaults', e, st);
      }
      return const AppSettings();
    }
  }

  static void saveSettings(AppSettings s) {
    final m = <String, dynamic>{
      'theme': s.theme.id,
      'fontSize': s.fontSize,
      'autoFetch': s.autoFetch,
      'diffSideBySide': s.diffSideBySide,
      'showLineNumbers': s.showLineNumbers,
      'changesTreeMode': s.changesTreeMode,
      'showCommitGraph': s.showCommitGraph,
    };
    _writeFile(_settingsFile, Json.stringify(m, pretty: true));
  }

  static SavedState loadState() {
    try {
      final m = Json.obj(Json.parse(File(_stateFile).readAsStringSync()))!;
      List<String> strs(dynamic v) =>
          Json.arr(v)?.whereType<String>().toList() ?? <String>[];
      final sw = m['sidebarWidth'];
      final sf = m['splitFraction'];
      final cff = m['commitFilesFraction'];
      final sv = m['sidebarVisible'];
      final rpObj = Json.obj(m['repoProfiles']);
      return SavedState(
        repositories: strs(m['repositories']),
        activeRepo: m['activeRepo'] is String
            ? m['activeRepo'] as String
            : null,
        sidebarWidth: sw is num ? _f32(sw.toDouble()) : 0.22,
        splitFraction: sf is num ? _f32(sf.toDouble()) : 0.45,
        commitFilesFraction: cff is num ? _f32(cff.toDouble()) : 0.28,
        sidebarVisible: sv is bool ? sv : true,
        sidebarTab: m['sidebarTab'] is String
            ? m['sidebarTab'] as String
            : null,
        repoProfiles: rpObj == null
            ? const {}
            : {
                for (final e in rpObj.entries)
                  if (e.value is String) e.key: e.value as String,
              },
      );
    } catch (e, st) {
      if (_exists(_stateFile)) {
        Log.warning(_tag, 'Cannot read state.json, starting empty', e, st);
      }
      return const SavedState();
    }
  }

  static void saveState(SavedState s) {
    _writeFile(
      _stateFile,
      Json.stringify(<String, dynamic>{
        'repositories': s.repositories,
        'activeRepo': s.activeRepo,
        'sidebarWidth': _f32(s.sidebarWidth),
        'splitFraction': _f32(s.splitFraction),
        'commitFilesFraction': _f32(s.commitFilesFraction),
        'sidebarVisible': s.sidebarVisible,
        'sidebarTab': s.sidebarTab,
        'repoProfiles': s.repoProfiles,
      }, pretty: true),
    );
  }

  static Map<String, dynamic> _loadFlags() {
    try {
      return Map<String, dynamic>.of(
        Json.obj(Json.parse(File(_prefsFile).readAsStringSync())) ??
            const <String, dynamic>{},
      );
    } catch (_) {
      if (_exists(_prefsFile)) {
        Log.warning(_tag, 'Cannot read prefs.json, starting empty');
      }
      return <String, dynamic>{};
    }
  }

  /// A small named value that is neither a user setting nor window / session state (e.g. dismissed update version).
  static Object? flag(String key) => _loadFlags()[key];

  static String? flagString(String key) {
    final v = flag(key);
    return v is String ? v : null;
  }

  static void setFlag(String key, Object? value) {
    final m = _loadFlags();
    if (value == null) {
      if (m.remove(key) == null && !_exists(_prefsFile)) return;
    } else {
      m[key] = value;
    }
    _writeFile(_prefsFile, Json.stringify(m, pretty: true));
  }

  static WindowGeometry? loadWindow() {
    try {
      final m = Json.obj(Json.parse(File(_windowFile).readAsStringSync()))!;
      final w = _f32((m['width'] as num).toDouble());
      final h = _f32((m['height'] as num).toDouble());
      if (w < 200 || h < 150) return null;
      return WindowGeometry(
        w,
        h,
        m['x'] is num ? _f32((m['x'] as num).toDouble()) : null,
        m['y'] is num ? _f32((m['y'] as num).toDouble()) : null,
        m['maximized'] is bool ? m['maximized'] as bool : false,
      );
    } catch (e, st) {
      if (_exists(_windowFile)) {
        Log.warning(
          _tag,
          'Cannot read window.json, using the default size',
          e,
          st,
        );
      }
      return null;
    }
  }

  static void saveWindow(WindowGeometry g) {
    final m = <String, dynamic>{
      'width': g.width,
      'height': g.height,
      'maximized': g.maximized,
    };
    if (g.x != null) m['x'] = g.x;
    if (g.y != null) m['y'] = g.y;
    _writeFile(_windowFile, Json.stringify(m, pretty: true));
  }

  static void _writeFile(String file, String text) {
    try {
      File(file).writeAsStringSync(text);
    } catch (e, st) {
      Log.error(_tag, 'Cannot write ${p.basename(file)}', e, st);
    }
  }
}
