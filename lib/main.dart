// ignore_for_file: constant_identifier_names, non_constant_identifier_names, deprecated_member_use
import 'dart:async';
import 'dart:ui' show PlatformDispatcher;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart' hide Chip, ThemeMode;
import 'package:sologit/app/app_state.dart';
import 'package:sologit/core/logging/log.dart';
import 'package:sologit/core/storage/storage.dart';
import 'package:sologit/features/shell/app.dart';
import 'package:sologit/features/shell/menus.dart';
import 'package:sologit/features/shell/window_chrome.dart';
import 'package:sologit/platform/platform.dart';
import 'package:sologit/src/rust/frb_generated.dart';
import 'package:sologit/state/repo_controller.dart';
import 'package:sologit/theme/theme.dart';
import 'package:sologit/utils/app_config.dart';
import 'package:sologit/utils/app_metadata.dart';
import 'package:sologit/utils/update_checker.dart';
import 'package:window_manager/legacy.dart' as wm;

bool _onScreen(double x, double y, double w, double h) {
  try {
    final probe = Offset(x + 40, y + 20);
    for (final d in PlatformDispatcher.instance.displays) {
      final dw = d.size.width / d.devicePixelRatio;
      final dh = d.size.height / d.devicePixelRatio;
      if (probe.dx > -dw &&
          probe.dx < 2 * dw &&
          probe.dy >= -dh &&
          probe.dy < 2 * dh) {
        return true;
      }
    }
  } catch (_) {}
  return false;
}

bool _positionVisible(WindowGeometry? g) =>
    g != null &&
    g.x != null &&
    g.y != null &&
    _onScreen(g.x!, g.y!, g.width, g.height);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await RustLib.init();
  await AppMetadata.load();
  final isMac = Platform.isMac;
  await Platform.init();
  await wm.windowManager.ensureInitialized();

  final saved = AppStore.loadWindow();
  final placed = _positionVisible(saved);
  await wm.windowManager.waitUntilReadyToShow(
    wm.WindowOptions(
      size: saved != null
          ? Size(saved.width, saved.height)
          : const Size(1320, 840),
      minimumSize: const Size(820, 520),
      center: !placed,
      title: AppConfig.NAME,
      titleBarStyle: wm.TitleBarStyle.hidden,
      windowButtonVisibility: isMac,
    ),
    () async {
      if (saved != null && placed) {
        await wm.windowManager.setPosition(Offset(saved.x!, saved.y!));
      }
      if (saved != null && saved.maximized) await wm.windowManager.maximize();
    },
  );
  await wm.windowManager.setPreventClose(true);
  runApp(const SoloGitRoot());
  WidgetsBinding.instance.addPostFrameCallback((_) async {
    await wm.windowManager.setOpacity(1);
    await wm.windowManager.show();
    await wm.windowManager.focus();
  });
}

class _DesktopScrollBehavior extends MaterialScrollBehavior {
  const _DesktopScrollBehavior();

  @override
  Widget buildScrollbar(
    BuildContext context,
    Widget child,
    ScrollableDetails details,
  ) => child;

  @override
  Widget buildOverscrollIndicator(
    BuildContext context,
    Widget child,
    ScrollableDetails details,
  ) => child;

  @override
  ScrollPhysics getScrollPhysics(BuildContext context) =>
      const ClampingScrollPhysics();
}

class SoloGitRoot extends StatefulWidget {
  const SoloGitRoot({super.key});

  @override
  State<SoloGitRoot> createState() => _SoloGitRootState();
}

class _SoloGitRootState extends State<SoloGitRoot>
    with WidgetsBindingObserver, wm.WindowListener {
  late final AppState state;
  late final RepoController repo;
  bool maximized = false;
  late bool dark;

  bool get isMac => Platform.isMac;

  bool _computeDark() => state.settings.theme.isDark(
    WidgetsBinding.instance.platformDispatcher.platformBrightness ==
        Brightness.dark,
  );

  @override
  void initState() {
    super.initState();
    state = AppState();
    repo = RepoController(bridgeReady: true);
    dark = _computeDark();
    state.addListener(_onState);
    WidgetsBinding.instance.addObserver(this);
    HardwareKeyboard.instance.addHandler(_onKey);
    wm.windowManager.addListener(this);
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await repo.init();
      if (!mounted) return;
      if (AppStore.flagString('onboardingDone') != 'true' &&
          state.modal == null) {
        state.modal = const ModalOnboarding();
      } else if (repo.missingGit && state.modal == null) {
        state.modal = const ModalInstallGit();
      }
      if (mounted) unawaited(_checkForUpdateOnce());
    });
  }

  Future<void> _checkForUpdateOnce() async {
    final result = await UpdateChecker.check(AppMetadata.version);
    if (!mounted) return;
    if (result.hasUpdate) {
      state.availableUpdate = result.version;
      if (result.shouldShowDialog && state.modal == null) {
        state.modal = ModalUpdateAvailable(version: result.version!);
      }
    }
  }

  @override
  void dispose() {
    _boundsTimer?.cancel();
    wm.windowManager.removeListener(this);
    HardwareKeyboard.instance.removeHandler(_onKey);
    WidgetsBinding.instance.removeObserver(this);
    state.removeListener(_onState);
    repo.dispose();
    state.dispose();
    super.dispose();
  }

  Timer? _boundsTimer;
  WindowGeometry? _floating = AppStore.loadWindow();

  void _saveBoundsSoon() {
    _boundsTimer?.cancel();
    _boundsTimer = Timer(const Duration(milliseconds: 400), _saveBounds);
  }

  Future<void> _saveBounds() async {
    try {
      final max = await wm.windowManager.isMaximized();
      if (!max &&
          !await wm.windowManager.isFullScreen() &&
          !await wm.windowManager.isMinimized()) {
        final r = await wm.windowManager.getBounds();
        _floating = WindowGeometry(r.width, r.height, r.left, r.top);
      }
      final f = _floating;
      if (f != null) AppStore.saveWindow(f.copyWith(maximized: max));
    } catch (e, st) {
      Log.warning('window', 'Cannot save the window geometry', e, st);
    }
  }

  @override
  void onWindowResized() => _saveBoundsSoon();

  @override
  void onWindowMoved() => _saveBoundsSoon();

  void _onState() {
    final d = _computeDark();
    if (d != dark) setState(() => dark = d);
  }

  @override
  void didChangePlatformBrightness() => _onState();

  bool _onKey(KeyEvent e) {
    if (e is KeyDownEvent &&
        !isMac &&
        HardwareKeyboard.instance.isControlPressed &&
        e.logicalKey == LogicalKeyboardKey.keyQ) {
      quit();
      return true;
    }
    return handleKey(state, e, repo: repo);
  }

  void quit() {
    _boundsTimer?.cancel();
    state.persist();
    repo.dispose();
    unawaited(_saveBounds().whenComplete(wm.windowManager.destroy));
  }

  void minimize() => unawaited(wm.windowManager.minimize());

  Future<void> toggleMaximize() async {
    if (await wm.windowManager.isMaximized()) {
      await wm.windowManager.unmaximize();
    } else {
      await wm.windowManager.maximize();
    }
  }

  @override
  void onWindowClose() => quit();

  @override
  void onWindowMaximize() {
    setState(() => maximized = true);
    _saveBoundsSoon();
  }

  @override
  void onWindowUnmaximize() {
    setState(() => maximized = false);
    _saveBoundsSoon();
  }

  WindowChrome get chrome => WindowChrome.desktop(
    isMac: isMac,
    maximized: maximized,
    onMinimize: minimize,
    onToggleMaximize: () => unawaited(toggleMaximize()),
    onClose: quit,
    onDragStart: () => unawaited(wm.windowManager.startDragging()),
    onContextMenu: () => unawaited(wm.windowManager.popUpWindowMenu()),
  );

  List<PlatformMenuItem> _macMenus() {
    PlatformMenuItem item(MenuItemSpec e) => PlatformMenuItem(
      label: e.checked == true ? '✓ ${e.label}' : e.label,
      shortcut: e.shortcut?.toActivator(true),
      onSelected: e.enabled ? e.action : null,
    );

    List<PlatformMenuItem> groups(
      List<MenuEntry> items, {
      bool enabled = true,
    }) {
      final out = <PlatformMenuItem>[];
      var cur = <PlatformMenuItem>[];
      void flush() {
        if (cur.isNotEmpty) out.add(PlatformMenuItemGroup(members: cur));
        cur = <PlatformMenuItem>[];
      }

      for (final e in items) {
        switch (e) {
          case MenuSeparator():
            flush();
          case SubMenuSpec():
            cur.add(
              PlatformMenu(
                label: e.label,
                menus: groups(e.items, enabled: e.enabled && enabled),
              ),
            );
          case MenuItemSpec():
            cur.add(
              item(
                enabled
                    ? e
                    : MenuItemSpec(
                        e.label,
                        shortcut: e.shortcut,
                        enabled: false,
                        checked: e.checked,
                        action: e.action,
                      ),
              ),
            );
        }
      }
      flush();
      return out;
    }

    final app = PlatformMenu(
      label: AppConfig.NAME,
      menus: [
        PlatformMenuItemGroup(
          members: [
            PlatformMenuItem(
              label: 'About ${AppConfig.NAME}',
              onSelected: () => state.modal = const ModalAbout(),
            ),
          ],
        ),
        PlatformMenuItemGroup(
          members: [
            PlatformMenuItem(
              label: 'Preferences…',
              shortcut: const SingleActivator(
                LogicalKeyboardKey.comma,
                meta: true,
              ),
              onSelected: () => state.modal = const ModalSettings(),
            ),
          ],
        ),
        const PlatformMenuItemGroup(
          members: [
            PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.servicesSubmenu,
            ),
          ],
        ),
        const PlatformMenuItemGroup(
          members: [
            PlatformProvidedMenuItem(type: PlatformProvidedMenuItemType.hide),
            PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.hideOtherApplications,
            ),
            PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.showAllApplications,
            ),
          ],
        ),
        PlatformMenuItemGroup(
          members: [
            PlatformMenuItem(
              label: 'Quit ${AppConfig.NAME}',
              shortcut: const SingleActivator(
                LogicalKeyboardKey.keyQ,
                meta: true,
              ),
              onSelected: quit,
            ),
          ],
        ),
      ],
    );
    return [
      app,
      for (final m in AppMenus.build(
        state,
        repo: repo,
        isMac: true,
        quit: quit,
        minimize: minimize,
      ))
        PlatformMenu(label: m.label, menus: groups(m.items)),
    ];
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: AppConfig.NAME,
      theme: SoloGitTheme.data(dark),
      scrollBehavior: const _DesktopScrollBehavior(),
      builder: (context, child) => AppScope(
        state: state,
        child: ListenableBuilder(
          listenable: state,
          builder: (context, _) => MediaQuery(
            data: MediaQuery.of(context).copyWith(
              textScaler: TextScaler.linear(state.settings.fontSize / 13),
            ),
            child: SoloGitTheme(dark: dark, child: child!),
          ),
        ),
      ),
      home: Material(
        type: MaterialType.transparency,
        child: Builder(
          builder: (context) {
            final Widget body = Stack(
              fit: StackFit.expand,
              children: [
                SoloGitApp(state: state, repo: repo, chrome: chrome),
                if (!isMac && !maximized) const ResizeEdges(),
              ],
            );
            if (!isMac) return body;
            return ListenableBuilder(
              listenable: Listenable.merge([state, repo]),
              builder: (context, _) =>
                  PlatformMenuBar(menus: _macMenus(), child: body),
            );
          },
        ),
      ),
    );
  }
}
