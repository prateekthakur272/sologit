// ignore_for_file: constant_identifier_names
import 'package:material_ui/material_ui.dart';

/// Colour palette for the light and dark themes.
class Pal {
  const Pal({
    required this.dark,
    required this.bg,
    required this.panel,
    required this.field,
    required this.border,
    required this.text,
    required this.muted,
    required this.accent,
    required this.ok,
    required this.err,
    required this.warn,
    required this.hover,
    required this.selected,
    required this.diffAdd,
    required this.diffDel,
    required this.syntaxKey,
    required this.syntaxString,
    required this.syntaxNumber,
    required this.syntaxKeyword,
    required this.syntaxComment,
  });

  final bool dark;
  final Color bg;
  final Color panel;
  final Color field;
  final Color border;
  final Color text;
  final Color muted;
  final Color accent;
  final Color ok;
  final Color err;
  final Color warn;
  final Color hover;
  final Color selected;
  final Color diffAdd;
  final Color diffDel;
  final Color syntaxKey;
  final Color syntaxString;
  final Color syntaxNumber;
  final Color syntaxKeyword;
  final Color syntaxComment;

  /// The palette in effect for [context] (dark palette when no [PalScope] is above).
  static Pal of(BuildContext context) {
    final s = context.dependOnInheritedWidgetOfExactType<PalScope>();
    return s?.pal ?? DarkPal;
  }
}

extension PalContext on BuildContext {
  Pal get pal => Pal.of(this);
}

const DarkPal = Pal(
  dark: true,
  bg: Color(0xFF14161A),
  panel: Color(0xFF1B1E24),
  field: Color(0xFF111317),
  border: Color(0xFF2A2F38),
  text: Color(0xFFE6EAF0),
  muted: Color(0xFF86909E),
  accent: Color(0xFF6EE7B7),
  ok: Color(0xFF4CC38A),
  err: Color(0xFFEF5B5B),
  warn: Color(0xFFF0A04B),
  hover: Color(0xFF242830),
  selected: Color(0xFF2A2F3A),
  diffAdd: Color(0xFF143222),
  diffDel: Color(0xFF3B1B20),
  syntaxKey: Color(0xFF7CB7FF),
  syntaxString: Color(0xFF9FD98F),
  syntaxNumber: Color(0xFFF2A65A),
  syntaxKeyword: Color(0xFFC792EA),
  syntaxComment: Color(0xFF6B7380),
);

const LightPal = Pal(
  dark: false,
  bg: Color(0xFFF6F7F9),
  panel: Color(0xFFFFFFFF),
  field: Color(0xFFFFFFFF),
  border: Color(0xFFD9DDE3),
  text: Color(0xFF1F2328),
  muted: Color(0xFF6B7280),
  accent: Color(0xFF059669),
  ok: Color(0xFF15935B),
  err: Color(0xFFD13438),
  warn: Color(0xFFC2650A),
  hover: Color(0xFFEEF0F3),
  selected: Color(0xFFE4E8EE),
  diffAdd: Color(0xFFE6FFEC),
  diffDel: Color(0xFFFFEBE9),
  syntaxKey: Color(0xFF0B63CE),
  syntaxString: Color(0xFF1A7F37),
  syntaxNumber: Color(0xFFB45309),
  syntaxKeyword: Color(0xFF8250DF),
  syntaxComment: Color(0xFF8C959F),
);

/// Provides the active palette to descendants. An [InheritedTheme] so popups/dialogs capture it too.
class PalScope extends InheritedTheme {
  const PalScope({super.key, required this.pal, required super.child});
  final Pal pal;

  @override
  bool updateShouldNotify(PalScope oldWidget) => pal != oldWidget.pal;

  @override
  Widget wrap(BuildContext context, Widget child) =>
      PalScope(pal: pal, child: child);
}

/// Colour used for a git file status letter (A/M/D/?/R/C/U).
Color gitStatusColor(String status, Pal p) {
  switch (status.toUpperCase()) {
    case 'A':
      return p.ok;
    case 'M':
      return p.warn;
    case 'D':
      return p.err;
    case '?':
      return p.dark ? const Color(0xFF5EA8FF) : const Color(0xFF2563EB);
    case 'R':
    case 'C':
      return p.dark ? const Color(0xFFB392F0) : const Color(0xFF7C3AED);
    case 'U':
      return p.dark ? const Color(0xFFF97316) : const Color(0xFFEA580C);
    default:
      return p.muted;
  }
}

/// Material theme with the app colour-scheme mapping plus the [Pal] for descendants.
class SoloGitTheme extends StatelessWidget {
  const SoloGitTheme({super.key, required this.dark, required this.child});

  final bool dark;
  final Widget child;

  static Pal palFor(bool dark) => dark ? DarkPal : LightPal;

  static ColorScheme colorScheme(bool dark) {
    final p = palFor(dark);
    return dark
        ? ColorScheme(
            brightness: Brightness.dark,
            primary: p.accent,
            onPrimary: const Color(0xFF000000),
            secondary: const Color(0xFFCCC2DC),
            onSecondary: const Color(0xFF332D41),
            error: const Color(0xFFF2B8B5),
            onError: const Color(0xFF601410),
            surface: p.panel,
            onSurface: p.text,
            surfaceContainer: p.panel,
            surfaceContainerHigh: p.panel,
            surfaceContainerHighest: p.panel,
            onSurfaceVariant: p.muted,
            outline: p.border,
          )
        : ColorScheme(
            brightness: Brightness.light,
            primary: p.accent,
            onPrimary: const Color(0xFFFFFFFF),
            secondary: const Color(0xFF625B71),
            onSecondary: const Color(0xFFFFFFFF),
            error: const Color(0xFFB3261E),
            onError: const Color(0xFFFFFFFF),
            surface: p.panel,
            onSurface: p.text,
            surfaceContainer: p.panel,
            surfaceContainerHigh: p.panel,
            surfaceContainerHighest: p.panel,
            onSurfaceVariant: p.muted,
            outline: p.border,
          );
  }

  static ThemeData data(bool dark) {
    final p = palFor(dark);
    return ThemeData(
      useMaterial3: true,
      brightness: dark ? Brightness.dark : Brightness.light,
      colorScheme: colorScheme(dark),
      scaffoldBackgroundColor: p.bg,
      canvasColor: p.bg,
      splashFactory: NoSplash.splashFactory,
      highlightColor: const Color(0x00000000),
      hoverColor: const Color(0x00000000),
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: p.accent,
        selectionColor: p.accent.withValues(alpha: 0.4),
        selectionHandleColor: p.accent,
      ),
      scrollbarTheme: ScrollbarThemeData(
        thumbColor: WidgetStatePropertyAll(p.muted.withValues(alpha: 0.45)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Theme(
    data: data(dark),
    child: PalScope(pal: palFor(dark), child: child),
  );
}
