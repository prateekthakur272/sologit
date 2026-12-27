// ignore_for_file: constant_identifier_names
import 'package:sologit/utils/app_config.dart';
import 'package:sologit/utils/app_metadata.dart';

/// How the app chooses between the light and dark palettes.
enum ThemeMode {
  System('system', 'System'),
  Light('light', 'Light'),
  Dark('dark', 'Dark');

  const ThemeMode(this.id, this.label);
  final String id;
  final String label;

  bool isDark(bool systemDark) => switch (this) {
    ThemeMode.System => systemDark,
    ThemeMode.Light => false,
    ThemeMode.Dark => true,
  };

  static ThemeMode? of(String? id) {
    for (final m in values) {
      if (m.id == id) return m;
    }
    return null;
  }
}

/// Persisted user preferences.
class AppSettings {
  const AppSettings({
    this.theme = ThemeMode.System,
    this.fontSize = 13,
    this.autoFetch = false,
    this.diffSideBySide = true,
    this.showLineNumbers = true,
    this.changesTreeMode = false,
    this.showCommitGraph = true,
  });

  final ThemeMode theme;
  final int fontSize;
  final bool autoFetch;
  final bool diffSideBySide;
  final bool showLineNumbers;
  final bool changesTreeMode;
  final bool showCommitGraph;

  static String get defaultUserAgent =>
      '${AppConfig.NAME}/${AppMetadata.version}';

  AppSettings copyWith({
    ThemeMode? theme,
    int? fontSize,
    bool? autoFetch,
    bool? diffSideBySide,
    bool? showLineNumbers,
    bool? changesTreeMode,
    bool? showCommitGraph,
  }) => AppSettings(
    theme: theme ?? this.theme,
    fontSize: fontSize ?? this.fontSize,
    autoFetch: autoFetch ?? this.autoFetch,
    diffSideBySide: diffSideBySide ?? this.diffSideBySide,
    showLineNumbers: showLineNumbers ?? this.showLineNumbers,
    changesTreeMode: changesTreeMode ?? this.changesTreeMode,
    showCommitGraph: showCommitGraph ?? this.showCommitGraph,
  );
}

/// Saved Git identity profile (Personal, Work, OSS, etc.) stored in `~/.sologit/profiles.json`.
class GitProfile {
  const GitProfile({
    required this.id,
    required this.label,
    required this.name,
    required this.email,
    this.sshKeyPath = '',
  });

  final String id;
  final String label;
  final String name;
  final String email;
  final String sshKeyPath;

  Map<String, dynamic> toJson() => {
    'id': id,
    'label': label,
    'name': name,
    'email': email,
    'sshKeyPath': sshKeyPath,
  };

  static GitProfile? fromJson(Map<String, dynamic> m) {
    final label = m['label'];
    final name = m['name'];
    final email = m['email'];
    if (label is! String || name is! String || email is! String) return null;
    final id = m['id'] is String && (m['id'] as String).isNotEmpty
        ? m['id'] as String
        : '${DateTime.now().microsecondsSinceEpoch}';
    return GitProfile(
      id: id,
      label: label,
      name: name,
      email: email,
      sshKeyPath: m['sshKeyPath'] is String ? m['sshKeyPath'] as String : '',
    );
  }
}

/// Lightweight placeholder model for an opened repository entry.
/// Will be expanded when the Git engine layer is built.
class RepoRef {
  const RepoRef({required this.path, required this.name, this.branch = ''});

  final String path;
  final String name;
  final String branch;

  RepoRef copyWith({String? path, String? name, String? branch}) => RepoRef(
    path: path ?? this.path,
    name: name ?? this.name,
    branch: branch ?? this.branch,
  );
}
