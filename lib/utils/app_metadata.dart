import 'package:flutter/foundation.dart' show visibleForTesting;
import 'package:package_info_plus/package_info_plus.dart';
import 'package:sologit/core/logging/log.dart';

/// What the running app reports about itself, read from the platform at startup instead of being written down a
/// second time. Add new runtime-read fields here.
///
/// Call [load] once at startup, before anything shows these values.
final class AppMetadata {
  const AppMetadata._();

  /// Shown when the version could not be read (and in tests that did not load one).
  static const String unknown = 'dev';

  /// The id the app is built with (macOS PRODUCT_BUNDLE_IDENTIFIER, Linux APPLICATION_ID).
  static const String fallbackBundleId = 'io.github.prateekthakur272.sologit';

  static String _version = unknown;
  static String _build = '';
  static String _bundleId = fallbackBundleId;

  /// Reads the metadata from the platform. Never throws: on failure the fallbacks stay.
  static Future<void> load() async {
    try {
      final info = await PackageInfo.fromPlatform();
      if (info.version.trim().isNotEmpty) _version = info.version.trim();
      _build = info.buildNumber.trim();
      _bundleId = _resolveBundleId(info.packageName);
    } catch (e, st) {
      Log.warning('app', 'Cannot read the app metadata', e, st);
    }
  }

  /// Only a reverse-domain value is a bundle id; anything else falls back to [fallbackBundleId].
  static String _resolveBundleId(String platformValue) {
    final v = platformValue.trim();
    return RegExp(r'^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)+$').hasMatch(v)
        ? v
        : fallbackBundleId;
  }

  static String get version => _version;
  static String get build => _build;
  static String get full => _build.isEmpty ? _version : '$_version+$_build';
  static String get bundleId => _bundleId;

  @visibleForTesting
  static void reset() {
    _version = unknown;
    _build = '';
    _bundleId = fallbackBundleId;
  }
}
