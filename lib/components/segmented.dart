import 'package:flutter/widgets.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/theme/theme.dart';

/// A bordered segmented selector: one option is filled with the accent colour.
class Segmented extends StatelessWidget {
  const Segmented({
    super.key,
    required this.options,
    required this.selected,
    required this.onSelect,
    this.itemKey,
  });

  final List<String> options;
  final String selected;
  final ValueChanged<String> onSelect;
  final Key? Function(String option)? itemKey;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return Container(
      padding: const EdgeInsets.all(2),
      decoration: BoxDecoration(
        color: p.bg,
        borderRadius: BorderRadius.circular(6),
      ),
      foregroundDecoration: BoxDecoration(
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: p.border, width: 1),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 2,
        children: [
          for (final o in options)
            Clickable(
              key: itemKey?.call(o),
              onClick: () => onSelect(o),
              cursor: SystemMouseCursors.click,
              borderRadius: BorderRadius.circular(4),
              child: Container(
                height: 24,
                padding: const EdgeInsets.symmetric(horizontal: 8),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: o == selected ? p.accent : const Color(0x00000000),
                  borderRadius: BorderRadius.circular(4),
                ),
                child: Text(
                  o,
                  style: TextStyle(
                    color: o == selected
                        ? (p.dark
                              ? const Color(0xFF000000)
                              : const Color(0xFFFFFFFF))
                        : p.text,
                    fontSize: 11.5,
                    height: 1.0,
                    fontWeight: FontWeight.w500,
                    decoration: TextDecoration.none,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
