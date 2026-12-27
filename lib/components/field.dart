import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart' hide Chip;
import 'package:sologit/components/layout.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/theme/theme.dart';

/// Single-line text field matching the app's design language.
class Field extends StatefulWidget {
  const Field({
    super.key,
    required this.value,
    required this.onChange,
    this.placeholder = '',
    this.mono = false,
    this.password = false,
    this.bordered = true,
    this.onEnter,
    this.focusRequester,
  });

  final String value;
  final ValueChanged<String> onChange;
  final String placeholder;
  final bool mono;
  final bool password;
  final bool bordered;
  final VoidCallback? onEnter;
  final FocusNode? focusRequester;

  @override
  State<Field> createState() => _FieldState();
}

class _FieldState extends State<Field> {
  final TextEditingController _ctl = TextEditingController();
  FocusNode? _ownFocus;
  FocusNode get _focus => widget.focusRequester ?? (_ownFocus ??= FocusNode());
  bool _syncing = false;
  String _lastText = '';

  @override
  void initState() {
    super.initState();
    _ctl.text = widget.value;
    _lastText = widget.value;
    _ctl.addListener(_onCtl);
  }

  void _onCtl() {
    if (_syncing || !mounted) return;
    final t = _ctl.text;
    if (t != _lastText) {
      _lastText = t;
      if (t != widget.value) widget.onChange(t);
    }
  }

  @override
  void didUpdateWidget(Field old) {
    super.didUpdateWidget(old);
    if (_ctl.text != widget.value) {
      _syncing = true;
      _ctl.value = TextEditingValue(
        text: widget.value,
        selection: TextSelection.collapsed(offset: widget.value.length),
      );
      _lastText = widget.value;
      _syncing = false;
    }
  }

  @override
  void dispose() {
    _ownFocus?.dispose();
    _ctl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final style = TextStyle(
      color: p.text,
      fontSize: 13,
      height: 18 / 13,
      fontFamily: widget.mono ? monoFamily : null,
      fontFamilyFallback: widget.mono ? monoFallback : null,
    );

    return Focus(
      canRequestFocus: false,
      skipTraversal: true,
      onKeyEvent: (node, e) {
        if (widget.onEnter != null &&
            e is KeyDownEvent &&
            (e.logicalKey == LogicalKeyboardKey.enter ||
                e.logicalKey == LogicalKeyboardKey.numpadEnter) &&
            !HardwareKeyboard.instance.isMetaPressed &&
            !HardwareKeyboard.instance.isControlPressed) {
          widget.onEnter!();
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      },
      child: Container(
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: widget.bordered ? p.field : const Color(0x00000000),
          borderRadius: BorderRadius.circular(5),
        ),
        foregroundDecoration: widget.bordered
            ? BoxDecoration(
                borderRadius: BorderRadius.circular(5),
                border: Border.all(color: p.border, width: 1),
              )
            : null,
        constraints: const BoxConstraints(minHeight: CONTROL_H),
        padding: const EdgeInsets.symmetric(horizontal: 8),
        alignment: Alignment.centerLeft,
        child: TextField(
          controller: _ctl,
          focusNode: _focus,
          style: style,
          cursorColor: p.accent,
          cursorRadius: Radius.zero,
          cursorOpacityAnimates: false,
          maxLines: 1,
          obscureText: widget.password,
          autocorrect: false,
          enableSuggestions: false,
          onTapOutside: (_) {},
          decoration: InputDecoration(
            isCollapsed: true,
            border: InputBorder.none,
            enabledBorder: InputBorder.none,
            focusedBorder: InputBorder.none,
            filled: false,
            contentPadding: EdgeInsets.zero,
            hintText: widget.placeholder,
            hintStyle: style.copyWith(
              color: p.muted.withValues(alpha: 0.7),
              letterSpacing: bodyLetterSpacing,
              leadingDistribution: TextLeadingDistribution.even,
            ),
          ),
        ),
      ),
    );
  }
}
