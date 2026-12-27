import 'package:flutter/widgets.dart';
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// A menu entry; a null [label] is a divider.
/// If [submenu] is non-empty, hovering or clicking opens a cascading submenu.
class MenuItem {
  const MenuItem(
    this.label, {
    this.icon,
    this.shortcut,
    this.danger = false,
    this.submenu,
    this.action = _noop,
  });

  final String? label;
  final IconData? icon;
  final String? shortcut;
  final bool danger;
  final List<MenuItem>? submenu;
  final VoidCallback action;

  bool get hasSubmenu => submenu != null && submenu!.isNotEmpty;
}

void _noop() {}

/// Declarative popup menu styled after DevSpace's crisp desktop context menu,
/// with cascading submenu support.
/// Opens at [position] (global cursor offset) when provided, otherwise anchors
/// to the parent widget inside a `Stack`.
class ContextMenu extends StatefulWidget {
  const ContextMenu({
    super.key,
    required this.open,
    required this.onDismiss,
    required this.items,
    this.position,
  });

  final bool open;
  final VoidCallback onDismiss;
  final List<MenuItem> items;
  final Offset? position;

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
    final pos = widget.position ?? box.localToGlobal(Offset.zero);
    final items = widget.items;
    final nav = Navigator.of(context, rootNavigator: true);
    final picked = await nav.push<VoidCallback>(
      _ContextMenuRoute(
        position: pos,
        items: items,
        pal: context.pal,
        themes: InheritedTheme.capture(from: context, to: nav.context),
      ),
    );
    _showing = false;
    widget.onDismiss();
    if (picked != null) picked();
  }

  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}

class _ContextMenuLayout extends SingleChildLayoutDelegate {
  _ContextMenuLayout(this.position, {this.anchorWidth = 0});
  final Offset position;
  final double anchorWidth;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) =>
      BoxConstraints(
        minWidth: 170,
        maxWidth: 280,
        maxHeight: constraints.maxHeight - 24,
      );

  @override
  Offset getPositionForChild(Size size, Size childSize) {
    var x = position.dx;
    if (x + childSize.width > size.width - 10) {
      if (anchorWidth > 0) {
        final left = position.dx - anchorWidth - childSize.width + 4;
        x = left >= 10
            ? left
            : (size.width - childSize.width - 10).clamp(10.0, double.infinity);
      } else {
        x = (size.width - childSize.width - 10).clamp(10.0, double.infinity);
      }
    }
    if (x < 10) x = 10;

    var y = position.dy;
    if (y + childSize.height > size.height - 10) {
      final above = position.dy - childSize.height;
      y = above >= 10
          ? above
          : (size.height - childSize.height - 10).clamp(10.0, double.infinity);
    }
    if (y < 10) y = 10;
    return Offset(x, y);
  }

  @override
  bool shouldRelayout(_ContextMenuLayout old) =>
      old.position != position || old.anchorWidth != anchorWidth;
}

class _ContextMenuRoute extends PopupRoute<VoidCallback> {
  _ContextMenuRoute({
    required this.position,
    required this.items,
    required this.pal,
    required this.themes,
  });

  final Offset position;
  final List<MenuItem> items;
  final Pal pal;
  final CapturedThemes themes;

  @override
  Color? get barrierColor => const Color(0x00000000);

  @override
  bool get barrierDismissible => true;

  @override
  String? get barrierLabel => 'Dismiss';

  @override
  Duration get transitionDuration => const Duration(milliseconds: 90);

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) {
    return themes.wrap(
      PalScope(
        pal: pal,
        child: FadeTransition(
          opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
          child: _ContextMenuOverlay(
            position: position,
            items: items,
            onPick: (action) => Navigator.of(context).pop(action),
          ),
        ),
      ),
    );
  }
}

class _ContextMenuOverlay extends StatefulWidget {
  const _ContextMenuOverlay({
    required this.position,
    required this.items,
    required this.onPick,
  });

  final Offset position;
  final List<MenuItem> items;
  final ValueChanged<VoidCallback> onPick;

  @override
  State<_ContextMenuOverlay> createState() => _ContextMenuOverlayState();
}

class _ContextMenuOverlayState extends State<_ContextMenuOverlay> {
  int? _openSubIndex;
  Offset? _subAnchor;
  double _subAnchorWidth = 0;

  void _openSub(int index, Rect rowRect) {
    if (_openSubIndex == index) return;
    setState(() {
      _openSubIndex = index;
      _subAnchor = Offset(rowRect.right - 2, rowRect.top - 5);
      _subAnchorWidth = rowRect.width;
    });
  }

  void _closeSub() {
    if (_openSubIndex == null) return;
    setState(() {
      _openSubIndex = null;
      _subAnchor = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final openSub = _openSubIndex;
    final subItems = (openSub != null && openSub < widget.items.length)
        ? widget.items[openSub].submenu
        : null;

    return Stack(
      children: [
        CustomSingleChildLayout(
          delegate: _ContextMenuLayout(widget.position),
          child: _MenuCard(
            items: widget.items,
            activeSubIndex: _openSubIndex,
            onHoverItem: (index, rowRect) {
              if (index == null) return;
              final item = widget.items[index];
              if (item.hasSubmenu) {
                _openSub(index, rowRect);
              } else {
                _closeSub();
              }
            },
            onPick: (item, rowRect, index) {
              if (item.hasSubmenu) {
                _openSub(index, rowRect);
              } else {
                widget.onPick(item.action);
              }
            },
          ),
        ),
        if (subItems != null && subItems.isNotEmpty && _subAnchor != null)
          CustomSingleChildLayout(
            delegate: _ContextMenuLayout(
              _subAnchor!,
              anchorWidth: _subAnchorWidth,
            ),
            child: _MenuCard(
              items: subItems,
              onHoverItem: (_, _) {},
              onPick: (item, _, _) {
                if (!item.hasSubmenu) {
                  widget.onPick(item.action);
                }
              },
            ),
          ),
      ],
    );
  }
}

class _MenuCard extends StatelessWidget {
  const _MenuCard({
    required this.items,
    required this.onHoverItem,
    required this.onPick,
    this.activeSubIndex,
  });

  final List<MenuItem> items;
  final void Function(int? index, Rect rowRect) onHoverItem;
  final void Function(MenuItem item, Rect rowRect, int index) onPick;
  final int? activeSubIndex;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final anyHasIcon = items.any((i) => i.icon != null);
    return Container(
      decoration: BoxDecoration(
        color: p.panel,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: p.border.withValues(alpha: 0.9),
          width: 1.0,
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF000000)
                .withValues(alpha: p.dark ? 0.38 : 0.14),
            blurRadius: 18,
            offset: const Offset(0, 6),
          ),
          BoxShadow(
            color: const Color(0xFF000000)
                .withValues(alpha: p.dark ? 0.12 : 0.06),
            blurRadius: 4,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      padding: const EdgeInsets.symmetric(vertical: 5, horizontal: 4),
      child: IntrinsicWidth(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (var i = 0; i < items.length; i++)
              if (items[i].label == null)
                Container(
                  margin: const EdgeInsets.symmetric(
                    vertical: 4,
                    horizontal: 4,
                  ),
                  height: 1,
                  color: p.border.withValues(alpha: 0.6),
                )
              else
                _ContextRow(
                  item: items[i],
                  showIconGutter: anyHasIcon,
                  forceHover: activeSubIndex == i,
                  onHover: (rect) => onHoverItem(i, rect),
                  onClick: (rect) => onPick(items[i], rect, i),
                ),
          ],
        ),
      ),
    );
  }
}

class _ContextRow extends StatefulWidget {
  const _ContextRow({
    required this.item,
    required this.showIconGutter,
    required this.onHover,
    required this.onClick,
    this.forceHover = false,
  });

  final MenuItem item;
  final bool showIconGutter;
  final bool forceHover;
  final ValueChanged<Rect> onHover;
  final ValueChanged<Rect> onClick;

  @override
  State<_ContextRow> createState() => _ContextRowState();
}

class _ContextRowState extends State<_ContextRow> {
  bool _hovered = false;

  Rect _globalRect() {
    final ro = context.findRenderObject() as RenderBox?;
    if (ro == null || !ro.hasSize) return Rect.zero;
    return ro.localToGlobal(Offset.zero) & ro.size;
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final p = context.pal;
    final isDanger = item.danger;
    final active = _hovered || widget.forceHover;

    final bg = active
        ? (isDanger ? p.err.withValues(alpha: 0.15) : p.hover)
        : const Color(0x00000000);
    final textColor = isDanger ? p.err : p.text;
    final iconColor = isDanger ? p.err : (active ? p.accent : p.muted);

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) {
        setState(() => _hovered = true);
        widget.onHover(_globalRect());
      },
      onExit: (_) => setState(() => _hovered = false),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => widget.onClick(_globalRect()),
        child: Container(
          height: 28,
          margin: const EdgeInsets.symmetric(vertical: 1),
          padding: const EdgeInsets.symmetric(horizontal: 8),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(5),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (widget.showIconGutter) ...[
                SizedBox(
                  width: 18,
                  child: item.icon != null
                      ? Icon(item.icon, size: 13.5, color: iconColor)
                      : null,
                ),
                const SizedBox(width: 8),
              ],
              Expanded(
                child: Text(
                  item.label!,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 12.5,
                    height: 1.0,
                    fontWeight: FontWeight.w400,
                    color: textColor,
                    decoration: TextDecoration.none,
                  ),
                ),
              ),
              if (item.hasSubmenu) ...[
                const SizedBox(width: 14),
                Icon(Ic.chevronRight, size: 14, color: p.muted),
              ] else if (item.shortcut != null) ...[
                const SizedBox(width: 14),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 4,
                    vertical: 1.5,
                  ),
                  decoration: BoxDecoration(
                    color: p.field,
                    borderRadius: BorderRadius.circular(3),
                  ),
                  child: Text(
                    item.shortcut!,
                    style: TextStyle(
                      fontFamily: 'Menlo',
                      fontSize: 10,
                      height: 1.0,
                      color: p.muted,
                      decoration: TextDecoration.none,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
