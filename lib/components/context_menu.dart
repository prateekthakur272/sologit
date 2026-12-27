import 'package:flutter/widgets.dart';
import 'package:sologit/components/overlay.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// A menu entry; a null [label] is a divider.
class MenuItem {
  const MenuItem(
    this.label, {
    this.icon,
    this.danger = false,
    this.action = _noop,
  });

  final String? label;
  final IconData? icon;
  final bool danger;
  final VoidCallback action;
}

void _noop() {}

/// Declarative popup menu: place it as a (non-positioned) child of the `Stack` wrapping the anchoring widget.
class ContextMenu extends StatefulWidget {
  const ContextMenu({
    super.key,
    required this.open,
    required this.onDismiss,
    required this.items,
  });

  final bool open;
  final VoidCallback onDismiss;
  final List<MenuItem> items;

  @override
  State<ContextMenu> createState() => _ContextMenuState();
}

class _ContextMenuState extends State<ContextMenu> {
  bool _showing = false;

  @override
  void initState() {
    super.initState();
    _sync();
  }

  @override
  void didUpdateWidget(ContextMenu old) {
    super.didUpdateWidget(old);
    _sync();
  }

  void _sync() {
    if (widget.open && !_showing) {
      _showing = true;
      WidgetsBinding.instance.addPostFrameCallback((_) => _show());
    }
  }

  Future<void> _show() async {
    if (!mounted) return;
    final ro = context.findRenderObject() as RenderBox?;
    final parent = ro?.parent;
    final box = (parent is RenderBox && parent.hasSize) ? parent : ro;
    if (box == null || !box.hasSize) {
      _showing = false;
      widget.onDismiss();
      return;
    }
    final anchor = box.localToGlobal(Offset.zero) & box.size;
    final items = widget.items;
    final p = context.pal;
    final picked = await showAnchoredPopup<int>(
      context,
      anchor: anchor,
      builder: (ctx, close) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < items.length; i++)
            if (items[i].label == null)
              Container(
                margin: const EdgeInsets.symmetric(vertical: 3),
                height: 1,
                color: p.border,
              )
            else
              PopupRow(
                onClick: () => close(i),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 10,
                  children: [
                    Ico(
                      items[i].icon ?? Ic.command,
                      tint: items[i].danger ? p.err : p.muted,
                      size: 16,
                    ),
                    Flexible(
                      child: T(
                        items[i].label!,
                        color: items[i].danger ? p.err : p.text,
                      ),
                    ),
                  ],
                ),
              ),
        ],
      ),
    );
    _showing = false;
    widget.onDismiss();
    if (picked != null) items[picked].action();
  }

  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}
