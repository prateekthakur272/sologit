import 'dart:io' as io;

import 'package:path/path.dart' as p;
import 'package:sologit/utils/app_config.dart';

/// Where the app keeps things on disk. Every path the app derives from the user's home folder is built here,
/// so the folder names and the home-folder rule exist exactly once.
final class Paths {
  const Paths._();

  /// `sologit`: the app name in lower case, used for the data folder, log file and temp files.
  static String get _slug => AppConfig.NAME.toLowerCase();

  /// The user's home folder: `USERPROFILE` first on Windows, `HOME` first elsewhere; empty when neither is set.
  static String get home {
    final env = io.Platform.environment;
    return io.Platform.isWindows
        ? (env['USERPROFILE'] ?? env['HOME'] ?? '')
        : (env['HOME'] ?? env['USERPROFILE'] ?? '');
  }

  /// `~/.sologit`: settings, saved state and the log.
  static String get dataDir => p.join(home, '.$_slug');

  /// `~/.sologit/sologit.log`, or the log inside [dir] when the data folder is overridden (tests).
  static String logFile([String? dir]) => p.join(dir ?? dataDir, '$_slug.log');

  /// A unique file path in the system temp folder.
  static String tempFile(String ext) => p.join(
    io.Directory.systemTemp.path,
    '$_slug-${DateTime.now().microsecondsSinceEpoch}$ext',
  );
}
